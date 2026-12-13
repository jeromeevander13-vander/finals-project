<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\InventoryLog;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_categories_with_unique_slugs_and_filter_products(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $existing = Category::query()->create([
            'name' => 'Green Tea Existing',
            'slug' => 'green-tea',
            'is_active' => true,
        ]);
        $product = Product::query()->firstOrFail();

        $created = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/categories', [
                'name' => 'Green Tea',
                'image_url' => 'https://example.test/green-tea.png',
            ])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'green-tea-2')
            ->assertJsonPath('data.image_url', 'https://example.test/green-tea.png')
            ->assertJsonPath('data.is_active', true);
        $categoryId = $created->json('data.id');

        $product->update(['category_id' => $categoryId]);

        $this->getJson('/api/v1/admin/categories')
            ->assertOk()
            ->assertJsonFragment(['id' => $categoryId, 'name' => 'Green Tea']);
        $this->getJson('/api/v1/admin/products?category_id='.$categoryId)
            ->assertOk()
            ->assertJsonPath('data.0.id', $product->id)
            ->assertJsonPath('data.0.category_id', $categoryId);
        $this->assertDatabaseHas('categories', [
            'id' => $existing->id,
            'slug' => 'green-tea',
        ]);

        $this->postJson('/api/v1/admin/categories', [
            'name' => 'Green Tea',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/v1/admin/categories', ['name' => 'Customer Category'])
            ->assertForbidden();
    }

    public function test_admin_can_create_and_edit_products_with_inventory_history(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $category = Category::query()->firstOrFail();
        $payload = [
            'category_id' => $category->id,
            'name' => 'Organic Honey',
            'description' => 'Local raw honey.',
            'base_price' => 189.5,
            'cost_price' => 110,
            'stock_qty' => 8,
            'low_stock_threshold' => 3,
            'image_url' => 'https://example.test/organic-honey.png',
            'is_active' => true,
        ];

        $created = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/products', $payload)
            ->assertCreated()
            ->assertJsonPath('data.slug', 'organic-honey')
            ->assertJsonPath('data.price', '189.50')
            ->assertJsonPath('data.cost_price', '110.00')
            ->assertJsonPath('data.stock_qty', 8);
        $productId = $created->json('data.id');

        $this->assertDatabaseHas('products', [
            'id' => $productId,
            'stock' => 8,
            'stock_qty' => 8,
        ]);
        $this->assertDatabaseHas('inventory_logs', [
            'product_id' => $productId,
            'user_id' => $admin->id,
            'change_type' => InventoryLog::TYPE_RESTOCK,
            'quantity_change' => 8,
            'quantity_before' => 0,
            'quantity_after' => 8,
            'reference_type' => 'product_creation',
            'reference_id' => $productId,
        ]);

        $secondProduct = $this->postJson('/api/v1/admin/products', array_merge($payload, [
            'name' => 'Organic-Honey',
        ]))->assertCreated()
            ->assertJsonPath('data.slug', 'organic-honey-2');
        $this->putJson('/api/v1/admin/products/'.$secondProduct->json('data.id'), array_merge($payload, [
            'name' => 'Organic Honey',
        ]))->assertOk()
            ->assertJsonPath('data.slug', 'organic-honey-2');

        $this->putJson('/api/v1/admin/products/'.$productId, array_merge($payload, [
            'name' => 'Premium Honey',
            'base_price' => 205,
            'stock_qty' => 5,
            'is_active' => false,
        ]))->assertOk()
            ->assertJsonPath('data.slug', 'premium-honey')
            ->assertJsonPath('data.price', '205.00')
            ->assertJsonPath('data.stock_qty', 5)
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseHas('inventory_logs', [
            'product_id' => $productId,
            'user_id' => $admin->id,
            'change_type' => InventoryLog::TYPE_ADJUSTMENT,
            'quantity_change' => -3,
            'quantity_before' => 8,
            'quantity_after' => 5,
            'reference_type' => 'product_update',
        ]);

        $this->putJson('/api/v1/admin/products/'.$productId, array_merge($payload, [
            'base_price' => -1,
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors('base_price');

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/v1/admin/products', $payload)
            ->assertForbidden();
    }

    public function test_admin_dashboard_reports_revenue_profit_and_low_stock(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $customer = User::factory()->create();
        $product = Product::query()->firstOrFail();
        $product->update([
            'cost_price' => 100,
            'stock_qty' => 2,
            'low_stock_threshold' => 5,
        ]);
        $order = $this->createOrder($customer, Order::STATUS_DELIVERED, (float) $product->price * 2);
        $order->items()->create([
            'product_id' => $product->id,
            'product_name' => $product->name,
            'quantity' => 2,
            'unit_price' => $product->price,
            'line_total' => (float) $product->price * 2,
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.metrics.total_orders', 1)
            ->assertJsonPath('data.metrics.low_stock_alerts', 1)
            ->assertJsonPath('data.low_stock_products.0.id', $product->id);
        $this->assertEquals(
            round((float) $product->price * 2 - 200, 2),
            (float) $response->json('data.metrics.net_profit'),
        );

        $this->actingAs($customer, 'sanctum')
            ->getJson('/api/v1/admin/dashboard')
            ->assertForbidden();
    }

    public function test_admin_can_update_order_status_and_assign_only_a_rider(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $customer = User::factory()->create();
        $rider = User::factory()->create(['role' => User::ROLE_RIDER]);
        $order = $this->createOrder($customer, Order::STATUS_PENDING);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/orders/'.$order->id, [
                'order_status' => Order::STATUS_OUT_FOR_DELIVERY,
                'rider_id' => $rider->id,
            ])->assertOk()
            ->assertJsonPath('data.order_status', Order::STATUS_OUT_FOR_DELIVERY)
            ->assertJsonPath('data.rider.id', $rider->id);

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => Order::STATUS_OUT_FOR_DELIVERY,
            'order_status' => Order::STATUS_OUT_FOR_DELIVERY,
            'rider_id' => $rider->id,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/riders')
            ->assertOk()
            ->assertJsonFragment(['id' => $rider->id, 'name' => $rider->name]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/orders/'.$order->id, [
                'rider_id' => $customer->id,
            ])->assertUnprocessable()
            ->assertJsonValidationErrors('rider_id');
    }

    public function test_admin_stock_adjustments_are_logged_and_cannot_make_stock_negative(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $product = Product::query()->firstOrFail();
        $initialStock = $product->stock_qty;

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/products?search=Hydro')
            ->assertOk()
            ->assertJsonPath('data.0.id', $product->id);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/products/'.$product->id.'/stock', [
                'quantity_change' => -3,
                'reason' => 'Damaged units',
            ])->assertOk()
            ->assertJsonPath('data.stock_qty', $initialStock - 3);

        $this->assertDatabaseHas('inventory_logs', [
            'product_id' => $product->id,
            'user_id' => $admin->id,
            'change_type' => InventoryLog::TYPE_ADJUSTMENT,
            'quantity_change' => -3,
            'quantity_before' => $initialStock,
            'quantity_after' => $initialStock - 3,
            'notes' => 'Damaged units',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/products/'.$product->id.'/stock', [
                'quantity_change' => -$initialStock,
                'reason' => 'This would bring stock below zero',
            ])->assertUnprocessable()
            ->assertJsonValidationErrors('quantity_change');

        $this->assertSame($initialStock - 3, $product->fresh()->stock);
        $this->assertSame($initialStock - 3, $product->fresh()->stock_qty);
        $this->assertDatabaseCount('inventory_logs', 1);
    }

    private function createOrder(User $customer, string $status, float $subtotal = 100): Order
    {
        return Order::query()->create([
            'user_id' => $customer->id,
            'order_status' => $status,
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'unpaid',
            'subtotal' => $subtotal,
            'delivery_fee' => 49,
            'discount_amount' => 0,
            'total_amount' => $subtotal + 49,
            'shipping_address' => '12 Mango Avenue, Cebu City',
        ]);
    }
}
