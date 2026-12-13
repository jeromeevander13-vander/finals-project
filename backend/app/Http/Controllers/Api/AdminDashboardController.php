<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminProductResource;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $deliveredOrders = Order::query()
            ->where('order_status', Order::STATUS_DELIVERED)
            ->get(['subtotal', 'discount_amount']);
        $netRevenue = $deliveredOrders->sum(
            fn (Order $order): float => max(0, (float) $order->subtotal - (float) $order->discount_amount),
        );
        $deliveredItems = OrderItem::query()
            ->whereHas('order', fn ($query) => $query->where('order_status', Order::STATUS_DELIVERED))
            ->with('product:id,cost_price')
            ->get();
        $unpricedItems = $deliveredItems->filter(
            fn (OrderItem $item): bool => $item->product === null || $item->product->cost_price === null,
        )->count();
        $costOfGoods = $deliveredItems->sum(
            fn (OrderItem $item): float => (float) ($item->product?->cost_price ?? 0) * $item->quantity,
        );
        $lowStockQuery = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->whereColumn('stock_qty', '<=', 'low_stock_threshold');

        return response()->json([
            'data' => [
                'metrics' => [
                    'net_revenue' => round($netRevenue, 2),
                    'total_orders' => Order::query()->count(),
                    'net_profit' => $unpricedItems > 0 ? null : round($netRevenue - $costOfGoods, 2),
                    'cost_tracking_missing' => $unpricedItems,
                    'low_stock_alerts' => (clone $lowStockQuery)->count(),
                    'pending_orders' => Order::query()
                        ->where('order_status', Order::STATUS_PENDING)
                        ->count(),
                ],
                'low_stock_products' => AdminProductResource::collection(
                    $lowStockQuery->orderBy('stock_qty')->orderBy('name')->limit(6)->get(),
                )->resolve($request),
            ],
        ]);
    }
}
