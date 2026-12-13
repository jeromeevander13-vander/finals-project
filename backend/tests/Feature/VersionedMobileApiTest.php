<?php

namespace Tests\Feature;

use App\Models\InventoryLog;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Models\Voucher;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class VersionedMobileApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_versioned_auth_registers_logs_in_and_revokes_a_sanctum_token(): void
    {
        Notification::fake();

        $this->postJson('/api/v1/register', [
            'name' => 'Mobile Customer',
            'email' => 'mobile@example.test',
            'phone' => '+639171234567',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertAccepted()
            ->assertJsonMissingPath('token');

        $user = User::query()->where('email', 'mobile@example.test')->firstOrFail();
        $this->assertSame(User::ROLE_CUSTOMER, $user->role);
        $this->assertSame('+639171234567', $user->phone);

        $verifiedUser = User::factory()->create([
            'email' => 'verified@example.test',
            'password' => 'password123',
        ]);
        $login = $this->postJson('/api/v1/login', [
            'email' => 'verified@example.test',
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('user.id', $verifiedUser->id)
            ->assertJsonStructure(['token', 'user']);

        $token = $login->json('token');

        $this->withToken($token)
            ->getJson('/api/v1/me')
            ->assertOk()
            ->assertJsonPath('user.id', $verifiedUser->id);

        $this->withToken($token)
            ->postJson('/api/v1/logout')
            ->assertOk();

        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $verifiedUser->id,
            'name' => 'mobile-app',
        ]);

        Auth::forgetGuards();
        $this->withToken($token)
            ->getJson('/api/v1/me')
            ->assertUnauthorized();
    }

    public function test_catalog_filters_and_paginates_products_without_exposing_cost_price(): void
    {
        $this->seed(DatabaseSeeder::class);
        $product = Product::query()->firstOrFail();
        $product->update(['cost_price' => 80]);

        $response = $this->getJson('/api/v1/products?search=bottle&category_id='.$product->category_id.'&per_page=1')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('data.0.id', $product->id)
            ->assertJsonMissingPath('data.0.cost_price');

        $this->assertSame(1, count($response->json('data')));

        $this->getJson('/api/v1/products/'.$product->id)
            ->assertOk()
            ->assertJsonPath('data.id', $product->id)
            ->assertJsonMissingPath('data.cost_price');

        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonPath('data.0.id', $product->category_id);
    }

    public function test_order_creation_recalculates_totals_and_atomically_decrements_stock(): void
    {
        $this->seed(DatabaseSeeder::class);

        $user = User::factory()->create();
        $product = Product::query()->where('stock_qty', '>', 2)->firstOrFail();
        $initialStock = $product->stock_qty;
        $voucher = Voucher::query()->create([
            'code' => 'SAVE10',
            'name' => 'Save 10 percent',
            'discount_type' => Voucher::DISCOUNT_PERCENTAGE,
            'discount_value' => 10,
            'minimum_order_amount' => 0,
            'maximum_discount_amount' => 100,
            'usage_limit' => 5,
            'used_count' => 0,
            'starts_at' => now()->subDay(),
            'expires_at' => now()->addDay(),
            'is_active' => true,
        ]);

        $items = [['product_id' => $product->id, 'quantity' => 2]];
        $this->postJson('/api/v1/vouchers/validate', [
            'code' => 'save10',
            'items' => $items,
        ])->assertOk()
            ->assertJsonPath('data.code', 'SAVE10')
            ->assertJsonPath('data.discount_amount', '69.80');

        $orderResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/orders', [
                'items' => $items,
                'voucher_code' => 'SAVE10',
                'payment_method' => 'cash_on_delivery',
                'shipping_address' => '12 Mango Avenue, Cebu City',
            ])->assertCreated()
            ->assertJsonPath('data.order_status', Order::STATUS_PENDING)
            ->assertJsonPath('data.discount_amount', '69.80');

        $orderId = $orderResponse->json('data.id');
        $product->refresh();
        $this->assertSame($initialStock - 2, $product->stock_qty);
        $this->assertSame($initialStock - 2, $product->stock);
        $this->assertDatabaseCount('order_items', 1);
        $this->assertDatabaseHas('inventory_logs', [
            'product_id' => $product->id,
            'user_id' => $user->id,
            'change_type' => InventoryLog::TYPE_SALE,
            'quantity_change' => -2,
            'quantity_before' => $initialStock,
            'quantity_after' => $initialStock - 2,
            'reference_type' => 'order',
            'reference_id' => $orderId,
        ]);
        $this->assertSame(1, $voucher->fresh()->used_count);

        $this->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('data.0.id', $orderId);

        $otherUser = User::factory()->create();
        $this->actingAs($otherUser, 'sanctum')
            ->getJson('/api/v1/orders/'.$orderId)
            ->assertNotFound();
    }

    public function test_insufficient_stock_rolls_back_order_inventory_and_stock_changes(): void
    {
        $this->seed(DatabaseSeeder::class);

        $user = User::factory()->create();
        $product = Product::query()->firstOrFail();
        $initialStock = $product->stock_qty;

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/orders', [
                'items' => [['product_id' => $product->id, 'quantity' => 99]],
                'payment_method' => 'cash_on_delivery',
                'shipping_address' => '12 Mango Avenue, Cebu City',
            ])->assertUnprocessable()
            ->assertJsonValidationErrors('items.0.quantity');

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('order_items', 0);
        $this->assertDatabaseCount('inventory_logs', 0);
        $this->assertSame($initialStock, $product->fresh()->stock_qty);
    }
}
