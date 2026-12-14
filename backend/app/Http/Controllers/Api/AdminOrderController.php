<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminOrderResource;
use App\Models\Order;
use App\Models\User;
use App\Notifications\OrderStatusUpdatedNotification;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminOrderController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'status' => [
                'nullable',
                'string',
                Rule::in(['all', 'pending', 'packing', 'out_for_delivery', 'delivered', 'cancelled']),
            ],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);
        $query = Order::query()
            ->with(['user', 'rider', 'items'])
            ->latest('id');

        match ($validated['status'] ?? 'all') {
            'pending' => $query->where('order_status', Order::STATUS_PENDING),
            'packing' => $query->whereIn('order_status', [
                Order::STATUS_CONFIRMED,
                Order::STATUS_PROCESSING,
                Order::STATUS_READY_FOR_PICKUP,
            ]),
            'out_for_delivery' => $query->where('order_status', Order::STATUS_OUT_FOR_DELIVERY),
            'delivered' => $query->where('order_status', Order::STATUS_DELIVERED),
            'cancelled' => $query->where('order_status', Order::STATUS_CANCELLED),
            default => null,
        };

        return AdminOrderResource::collection($query->paginate($validated['per_page'] ?? 30));
    }

    public function update(Request $request, int $id): AdminOrderResource
    {
        $validated = $request->validate([
            'order_status' => ['sometimes', 'required', Rule::in(Order::STATUSES)],
            'rider_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('users', 'id')->where('role', User::ROLE_RIDER),
            ],
        ]);

        if ($validated === []) {
            throw ValidationException::withMessages([
                'order' => ['Choose an order status or rider assignment to update.'],
            ]);
        }

        [$order, $previousStatus] = DB::transaction(function () use ($validated, $id): array {
            $order = Order::query()->lockForUpdate()->findOrFail($id);
            $previousStatus = $order->order_status;
            $order->fill($validated);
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

        return new AdminOrderResource($order);
    }
}
