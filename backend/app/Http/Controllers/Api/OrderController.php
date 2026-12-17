<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\InventoryLog;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Models\Voucher;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    /**
     * @param  array{code: string, items: list<array{product_id: int, quantity: int}>}  $validated
     */
    public function validateVoucher(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:64'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        [, $subtotal] = $this->cartContents($validated['items'], checkStock: true);
        $voucher = $this->findUsableVoucher($validated['code'], $subtotal);
        $deliveryFee = $this->deliveryFee();
        $discount = $this->calculateDiscount($voucher, $subtotal, $deliveryFee);

        return response()->json([
            'data' => [
                'code' => $voucher->code,
                'name' => $voucher->name,
                'discount_type' => $voucher->discount_type,
                'discount_value' => $voucher->discount_value,
                'subtotal' => number_format($subtotal, 2, '.', ''),
                'delivery_fee' => number_format($deliveryFee, 2, '.', ''),
                'discount_amount' => number_format($discount, 2, '.', ''),
                'total_amount' => number_format(max(0, $subtotal + $deliveryFee - $discount), 2, '.', ''),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'voucher_code' => ['nullable', 'string', 'max:64'],
            'payment_method' => ['required', 'string', 'in:cash_on_delivery,gcash,card'],
            'shipping_address' => ['required', 'string', 'max:2000'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        /** @var User $user */
        $user = $request->user();
        $order = DB::transaction(function () use ($validated, $user): Order {
            [$cartItems, $subtotal] = $this->cartContents(
                $validated['items'],
                lockProducts: true,
                checkStock: true,
            );
            $voucher = isset($validated['voucher_code'])
                ? $this->findUsableVoucher($validated['voucher_code'], $subtotal, lockForUpdate: true)
                : null;
            $deliveryFee = $this->deliveryFee();
            $discount = $voucher ? $this->calculateDiscount($voucher, $subtotal, $deliveryFee) : 0.0;
            $total = max(0, round($subtotal + $deliveryFee - $discount, 2));
            $paymentMethod = $validated['payment_method'];

            $order = Order::query()->create([
                'user_id' => $user->id,
                'voucher_id' => $voucher?->id,
                'order_status' => Order::STATUS_PENDING,
                'payment_method' => $paymentMethod,
                'payment_status' => $paymentMethod === 'cash_on_delivery' ? 'unpaid' : 'pending',
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'discount_amount' => $discount,
                'total_amount' => $total,
                'shipping_address' => $validated['shipping_address'],
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($cartItems as $cartItem) {
                $product = $cartItem['product'];
                $quantity = $cartItem['quantity'];
                $quantityBefore = (int) $product->stock_qty;
                $quantityAfter = $quantityBefore - $quantity;

                $product->stock_qty = $quantityAfter;
                $product->save();

                $order->items()->create([
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'quantity' => $quantity,
                    'unit_price' => $product->price,
                    'line_total' => $cartItem['line_total'],
                ]);

                $product->inventoryLogs()->create([
                    'user_id' => $user->id,
                    'change_type' => InventoryLog::TYPE_SALE,
                    'quantity_change' => -$quantity,
                    'quantity_before' => $quantityBefore,
                    'quantity_after' => $quantityAfter,
                    'reference_type' => 'order',
                    'reference_id' => $order->id,
                    'notes' => 'Stock deducted for order '.$order->order_number,
                ]);
            }

            if ($voucher) {
                $voucher->increment('used_count');
            }

            return $order->load(['items', 'voucher']);
        });

        return response()->json([
            'data' => new OrderResource($order),
        ], 201);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $orders = Order::query()
            ->where('user_id', $request->user()->id)
            ->with(['items', 'voucher'])
            ->latest('id')
            ->paginate($validated['per_page'] ?? 15);

        return OrderResource::collection($orders);
    }

    public function show(Request $request, int $id): OrderResource
    {
        $order = Order::query()
            ->where('user_id', $request->user()->id)
            ->with(['items', 'voucher'])
            ->findOrFail($id);

        return new OrderResource($order);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $order = DB::transaction(function () use ($user, $id): Order {
            /** @var Order $order */
            $order = Order::query()
                ->where('user_id', $user->id)
                ->with(['items', 'voucher'])
                ->lockForUpdate()
                ->findOrFail($id);

            if ($order->order_status !== Order::STATUS_PENDING) {
                throw ValidationException::withMessages([
                    'order' => ['Only pending orders can be cancelled.'],
                ]);
            }

            foreach ($order->items as $item) {
                if (! $item->product_id) {
                    continue;
                }

                /** @var Product|null $product */
                $product = Product::query()->lockForUpdate()->find($item->product_id);
                if (! $product) {
                    continue;
                }

                $quantity = (int) $item->quantity;
                $quantityBefore = (int) $product->stock_qty;
                $quantityAfter = $quantityBefore + $quantity;

                $product->stock_qty = $quantityAfter;
                $product->save();

                $product->inventoryLogs()->create([
                    'user_id' => $user->id,
                    'change_type' => defined(InventoryLog::class.'::TYPE_RETURN')
                        ? InventoryLog::TYPE_RETURN
                        : (defined(InventoryLog::class.'::TYPE_ADJUSTMENT')
                            ? InventoryLog::TYPE_ADJUSTMENT
                            : 'return'),
                    'quantity_change' => $quantity,
                    'quantity_before' => $quantityBefore,
                    'quantity_after' => $quantityAfter,
                    'reference_type' => 'order',
                    'reference_id' => $order->id,
                    'notes' => 'Stock restored for cancelled order '.$order->order_number,
                ]);
            }

            if ($order->voucher_id) {
                Voucher::query()
                    ->whereKey($order->voucher_id)
                    ->where('used_count', '>', 0)
                    ->decrement('used_count');
            }

            $order->order_status = Order::STATUS_CANCELLED;
            if ($order->payment_status === 'pending') {
                $order->payment_status = 'cancelled';
            }
            $order->save();

            return $order->load(['items', 'voucher']);
        });

        return response()->json([
            'message' => 'Order cancelled successfully.',
            'data' => new OrderResource($order),
        ]);
    }

    /**
     * @param  list<array{product_id: int, quantity: int}>  $requestedItems
     * @return array{0: list<array{product: Product, quantity: int, line_total: float}>, 1: float}
     */
    private function cartContents(
        array $requestedItems,
        bool $lockProducts = false,
        bool $checkStock = false,
    ): array {
        $productIds = array_column($requestedItems, 'product_id');
        $query = Product::query()
            ->whereIn('id', $productIds)
            ->where('is_active', true)
            ->orderBy('id');

        if ($lockProducts) {
            $query->lockForUpdate();
        }

        /** @var Collection<int, Product> $products */
        $products = $query->get()->keyBy('id');

        if ($products->count() !== count(array_unique($productIds))) {
            throw ValidationException::withMessages([
                'items' => ['One or more selected products are unavailable.'],
            ]);
        }

        $cartItems = [];
        $subtotal = 0.0;

        foreach ($requestedItems as $index => $requestedItem) {
            $product = $products->get($requestedItem['product_id']);
            $quantity = (int) $requestedItem['quantity'];

            if ($checkStock && $product->stock_qty < $quantity) {
                throw ValidationException::withMessages([
                    "items.{$index}.quantity" => ["Only {$product->stock_qty} units of {$product->name} are available."],
                ]);
            }

            $lineTotal = round((float) $product->price * $quantity, 2);
            $cartItems[] = [
                'product' => $product,
                'quantity' => $quantity,
                'line_total' => $lineTotal,
            ];
            $subtotal += $lineTotal;
        }

        return [$cartItems, round($subtotal, 2)];
    }

    private function findUsableVoucher(
        string $code,
        float $subtotal,
        bool $lockForUpdate = false,
    ): Voucher {
        $query = Voucher::query()->where('code', strtoupper(trim($code)));

        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        $voucher = $query->first();

        if (
            ! $voucher
            || ! $voucher->is_active
            || ($voucher->starts_at && $voucher->starts_at->isFuture())
            || ($voucher->expires_at && $voucher->expires_at->isPast())
            || ($voucher->usage_limit !== null && $voucher->used_count >= $voucher->usage_limit)
            || ! in_array($voucher->discount_type, [
                Voucher::DISCOUNT_FIXED,
                Voucher::DISCOUNT_PERCENTAGE,
            ], true)
        ) {
            throw ValidationException::withMessages([
                'code' => ['This voucher is invalid or no longer available.'],
            ]);
        }

        if ($subtotal < (float) $voucher->minimum_order_amount) {
            throw ValidationException::withMessages([
                'code' => [
                    'This voucher requires a minimum order of PHP '.
                    number_format((float) $voucher->minimum_order_amount, 2, '.', '').
                    '.',
                ],
            ]);
        }

        return $voucher;
    }

    private function calculateDiscount(Voucher $voucher, float $subtotal, float $deliveryFee): float
    {
        $discount = $voucher->discount_type === Voucher::DISCOUNT_PERCENTAGE
            ? $subtotal * ((float) $voucher->discount_value / 100)
            : (float) $voucher->discount_value;

        if ($voucher->maximum_discount_amount !== null) {
            $discount = min($discount, (float) $voucher->maximum_discount_amount);
        }

        return round(min($discount, $subtotal + $deliveryFee), 2);
    }

    private function deliveryFee(): float
    {
        return (float) config('services.grabit.delivery_fee', 49);
    }
}