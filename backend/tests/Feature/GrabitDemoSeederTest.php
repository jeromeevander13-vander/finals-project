<?php

namespace Tests\Feature;

use App\Models\InventoryLog;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\GrabitDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GrabitDemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_seeder_creates_repeatable_orders_and_supporting_records(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(GrabitDemoSeeder::class);

        $this->assertDatabaseCount('vouchers', 3);
        $this->assertDatabaseCount('orders', 90);
        $this->assertDatabaseCount('payments', 90);
        $this->assertDatabaseCount('inventory_logs', Product::query()->count());
        $this->assertDatabaseHas('users', [
            'email' => 'rider1@grabit.test',
            'role' => 'rider',
        ]);
        $this->assertDatabaseHas('users', [
            'email' => 'customer08@grabit.test',
            'role' => 'customer',
        ]);
        $this->assertEqualsCanonicalizing(
            Order::STATUSES,
            Order::query()->distinct()->orderBy('order_status')->pluck('order_status')->all(),
        );
        $this->assertGreaterThan(0, Order::query()->whereHas('items')->count());
        $this->assertGreaterThan(0, Payment::query()->whereNotNull('payment_reference')->count());

        $firstCounts = [
            Order::query()->count(),
            OrderItem::query()->count(),
            Payment::query()->count(),
            InventoryLog::query()->count(),
        ];

        $this->seed(GrabitDemoSeeder::class);

        $this->assertSame($firstCounts, [
            Order::query()->count(),
            OrderItem::query()->count(),
            Payment::query()->count(),
            InventoryLog::query()->count(),
        ]);
    }

    public function test_legacy_inventory_fields_stay_synchronized(): void
    {
        $this->seed(DatabaseSeeder::class);
        $product = Product::query()->firstOrFail();

        $product->stock_qty = 12;
        $product->save();
        $this->assertSame(12, $product->fresh()->stock);

        $product->stock = 7;
        $product->save();
        $this->assertSame(7, $product->fresh()->stock_qty);
    }

    public function test_legacy_order_fields_stay_synchronized(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(GrabitDemoSeeder::class);
        $order = Order::query()->firstOrFail();

        $order->status = Order::STATUS_DELIVERED;
        $order->total = 123.45;
        $order->save();
        $order->refresh();

        $this->assertSame(Order::STATUS_DELIVERED, $order->order_status);
        $this->assertSame('123.45', $order->total_amount);
    }
}
