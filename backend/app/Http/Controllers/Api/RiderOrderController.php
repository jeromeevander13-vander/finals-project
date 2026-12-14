<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\RiderOrderResource;
use App\Models\Order;
use App\Notifications\OrderStatusUpdatedNotification;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RiderOrderController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $orders = Order::query()
            ->where('rider_id', $request->user()->id)
            ->with(['user', 'items'])
            ->latest('id')
            ->paginate($validated['per_page'] ?? 50);

        return RiderOrderResource::collection($orders);
    }

    public function markDelivered(Request $request, int $id): RiderOrderResource
    {
        [$order, $previousStatus] = DB::transaction(function () use ($request, $id): array {
            $order = Order::query()
                ->where('rider_id', $request->user()->id)
                ->lockForUpdate()
                ->findOrFail($id);
            $previousStatus = $order->order_status;

            if (! in_array($order->order_status, [
                Order::STATUS_OUT_FOR_DELIVERY,
                Order::STATUS_DELIVERED,
            ], true)) {
                throw ValidationException::withMessages([
                    'order_status' => ['Only orders out for delivery can be marked delivered.'],
                ]);
            }

            $order->order_status = Order::STATUS_DELIVERED;
            if ($order->payment_method === 'cash_on_delivery') {
                $order->payment_status = 'paid';
            }
            $order->save();

            return [$order->load(['user', 'rider', 'items']), $previousStatus];
        });

        if ($order->user && $previousStatus !== $order->order_status) {
            try {
                $order->user->notify(new OrderStatusUpdatedNotification($order, $previousStatus));
            } catch (\Throwable $exception) {
                report($exception);
            }
        }

        return new RiderOrderResource($order);
    }
}
