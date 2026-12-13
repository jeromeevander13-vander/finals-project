<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 32)->nullable();
            $table->boolean('is_banned')->default(false);
            $table->string('role')->default('customer')->change();
        });

        DB::table('users')
            ->where('role', 'client')
            ->update(['role' => 'customer']);

        Schema::table('products', function (Blueprint $table) {
            $table->decimal('cost_price', 10, 2)->nullable();
            $table->unsignedInteger('stock_qty')->default(0);
            $table->unsignedInteger('low_stock_threshold')->default(5);
        });

        DB::table('products')->update([
            'stock_qty' => DB::raw('stock'),
        ]);

        Schema::table('orders', function (Blueprint $table) {
            $table->string('order_number', 40)->nullable();
            $table->foreignId('rider_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('voucher_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->string('order_status', 32)->default('pending')->index();
            $table->text('notes')->nullable();
        });

        DB::table('orders')
            ->select(['id', 'status', 'total'])
            ->orderBy('id')
            ->chunkById(200, function ($orders): void {
                foreach ($orders as $order) {
                    DB::table('orders')
                        ->where('id', $order->id)
                        ->update([
                            'order_number' => sprintf('GRB-%08d', $order->id),
                            'order_status' => $order->status,
                            'total_amount' => $order->total,
                        ]);
                }
            });

        Schema::table('orders', function (Blueprint $table) {
            $table->unique('order_number');
        });
    }

    public function down(): void
    {
        DB::table('users')
            ->where('role', 'customer')
            ->update(['role' => 'client']);

        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('client')->change();
            $table->dropColumn(['phone', 'is_banned']);
        });

        DB::table('products')->update([
            'stock' => DB::raw('stock_qty'),
        ]);

        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['cost_price', 'stock_qty', 'low_stock_threshold']);
        });

        DB::table('orders')->update([
            'status' => DB::raw('order_status'),
            'total' => DB::raw('total_amount'),
        ]);

        Schema::table('orders', function (Blueprint $table) {
            $table->dropForeign(['rider_id']);
            $table->dropForeign(['voucher_id']);
            $table->dropUnique(['order_number']);
            $table->dropIndex(['order_status']);
            $table->dropColumn([
                'order_number',
                'rider_id',
                'voucher_id',
                'discount_amount',
                'total_amount',
                'order_status',
                'notes',
            ]);
        });
    }
};
