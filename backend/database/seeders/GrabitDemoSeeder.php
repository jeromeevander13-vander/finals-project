<?php

namespace Database\Seeders;

use App\Models\InventoryLog;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Models\Voucher;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Seeder;
use RuntimeException;

class GrabitDemoSeeder extends Seeder
{
    private const ORDER_STATUSES = [
        Order::STATUS_PENDING,
        Order::STATUS_CONFIRMED,
        Order::STATUS_PROCESSING,
        Order::STATUS_READY_FOR_PICKUP,
        Order::STATUS_OUT_FOR_DELIVERY,
        Order::STATUS_DELIVERED,
        Order::STATUS_CANCELLED,
        Order::STATUS_FAILED,
    ];

    public function run(): void
    {
        if (app()->environment('production')) {
            throw new RuntimeException('GrabitDemoSeeder cannot be run in production.');
        }

        $products = Product::query()
            ->where('is_active', true)
            ->orderBy('id')
            ->get();

        if ($products->isEmpty()) {
            throw new RuntimeException(
                'No active products found. Seed the catalog before running GrabitDemoSeeder.',
            );
        }

        $this->seedInventoryLogs($products);
        $riders = $this->seedAccounts();
        $vouchers = $this->seedVouchers();
        $this->seedOrders($products, $riders, $vouchers);

        foreach ($vouchers as $voucher) {
            $voucher->update([
                'used_count' => Order::query()->where('voucher_id', $voucher->id)->count(),
            ]);
        }
    }

    /**
     * @return list<User>
     */
    private function seedAccounts(): array
    {
        $riders = [];

        foreach ([
            ['name' => 'GrabIt Rider One', 'email' => 'rider1@grabit.test', 'phone' => '+639170000101'],
            ['name' => 'GrabIt Rider Two', 'email' => 'rider2@grabit.test', 'phone' => '+639170000102'],
            ['name' => 'GrabIt Rider Three', 'email' => 'rider3@grabit.test', 'phone' => '+639170000103'],
        ] as $account) {
            $rider = $this->upsertDemoUser($account, User::ROLE_RIDER);
            $riders[] = $rider;
        }

        foreach (range(1, 8) as $number) {
            $this->upsertDemoUser([
                'name' => sprintf('GrabIt Customer %02d', $number),
                'email' => sprintf('customer%02d@grabit.test', $number),
                'phone' => sprintf('+639180000%03d', $number),
            ], User::ROLE_CUSTOMER);
        }

        return $riders;
    }

    /**
     * @param  array{name: string, email: string, phone: string}  $account
     */
    private function upsertDemoUser(array $account, string $role): User
    {
        $user = User::query()->updateOrCreate(
            ['email' => $account['email']],
            [
                ...$account,
                'password' => 'DemoPass123!',
                'role' => $role,
                'is_banned' => false,
            ],
        );

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        return $user;
    }

    /**
     * @return array<string, Voucher>
     */
    private function seedVouchers(): array
    {
        $now = now();
        $definitions = [
            [
                'code' => 'GRABIT10',
                'name' => '10% off',
                'description' => 'Ten percent off qualifying demo orders.',
                'discount_type' => Voucher::DISCOUNT_PERCENTAGE,
                'discount_value' => 10,
                'minimum_order_amount' => 300,
                'maximum_discount_amount' => 150,
            ],
            [
                'code' => 'WELCOME75',
                'name' => 'Welcome discount',
                'description' => 'PHP 75 off qualifying demo orders.',
                'discount_type' => Voucher::DISCOUNT_FIXED,
                'discount_value' => 75,
                'minimum_order_amount' => 500,
                'maximum_discount_amount' => 75,
            ],
            [
                'code' => 'FREESHIP',
                'name' => 'Free delivery',
                'description' => 'A delivery-fee discount on qualifying demo orders.',
                'discount_type' => Voucher::DISCOUNT_FIXED,
                'discount_value' => 49,
                'minimum_order_amount' => 250,
                'maximum_discount_amount' => 49,
            ],
        ];

        $vouchers = [];

        foreach ($definitions as $definition) {
            $voucher = Voucher::query()->updateOrCreate(
                ['code' => $definition['code']],
                [
                    ...$definition,
                    'usage_limit' => 300,
                    'used_count' => 0,
                    'starts_at' => $now->copy()->subDays(30),
                    'expires_at' => $now->copy()->addDays(90),
                    'is_active' => true,
                ],
            );
            $vouchers[$voucher->code] = $voucher;
        }

        return $vouchers;
    }

    /**
     * @param  Collection<int, Product>  $products
     */
    private function seedInventoryLogs(Collection $products): void
    {
        foreach ($products as $product) {
            $quantity = (int) $product->stock_qty;

            InventoryLog::query()->updateOrCreate(
                [
                    'reference_type' => 'demo_opening_stock',
                    'reference_id' => $product->id,
                    'product_id' => $product->id,
                    'change_type' => InventoryLog::TYPE_RESTOCK,
                ],
                [
                    'quantity_change' => $quantity,
                    'quantity_before' => 0,
                    'quantity_after' => $quantity,
                    'notes' => 'Opening stock record for demo data.',
                ],
            );
        }
    }

    /**
     * @param  Collection<int, Product>  $products
     * @param  list<User>  $riders
     * @param  array<string, Voucher>  $vouchers
     */
    private function seedOrders(Collection $products, array $riders, array $vouchers): void
    {
        $customers = User::query()
            ->where('role', User::ROLE_CUSTOMER)
            ->where('email', 'like', 'customer%@grabit.test')
            ->orderBy('email')
            ->get()
            ->values();

        $addresses = [
            '12 Mango Avenue, Cebu City',
            '88 Osmeña Boulevard, Cebu City',
            '24 Lahug Road, Cebu City',
            '5 Banilad Town Centre, Cebu City',
            '31 Capitol Site, Cebu City',
        ];
        $paymentMethods = ['cash_on_delivery', 'gcash', 'card'];
        $sequence = 0;
        $today = now()->startOfDay();

        for ($daysAgo = 29; $daysAgo >= 0; $daysAgo--) {
            for ($dailyOrder = 0; $dailyOrder < 3; $dailyOrder++) {
                $sequence++;
                $status = self::ORDER_STATUSES[($sequence - 1) % count(self::ORDER_STATUSES)];
                $customer = $customers[($sequence - 1) % $customers->count()];
                $method = $paymentMethods[($sequence - 1) % count($paymentMethods)];
                $createdAt = $today->copy()
                    ->subDays($daysAgo)
                    ->setTime(9 + ($dailyOrder * 3), ($sequence * 7) % 60);
                [$items, $subtotal] = $this->makeOrderItems($products, $sequence);
                $deliveryFee = 49.0;
                $voucher = $this->voucherForOrder($sequence, $subtotal, $vouchers);
                $discount = $voucher
                    ? $this->calculateDiscount($voucher, $subtotal, $deliveryFee)
                    : 0.0;
                $total = max(0, $subtotal + $deliveryFee - $discount);
                $rider = in_array($status, [
                    Order::STATUS_OUT_FOR_DELIVERY,
                    Order::STATUS_DELIVERED,
                    Order::STATUS_FAILED,
                ], true) ? $riders[($sequence - 1) % count($riders)] : null;
                $orderNumber = sprintf('DEMO-%04d', $sequence);

                $order = Order::query()->updateOrCreate(
                    ['order_number' => $orderNumber],
                    [
                        'user_id' => $customer->id,
                        'rider_id' => $rider?->id,
                        'voucher_id' => $voucher?->id,
                        'order_status' => $status,
                        'payment_method' => $method,
                        'payment_status' => $this->paymentStatus($status, $method),
                        'subtotal' => $subtotal,
                        'delivery_fee' => $deliveryFee,
                        'discount_amount' => $discount,
                        'total_amount' => $total,
                        'shipping_address' => $addresses[($sequence - 1) % count($addresses)],
                        'notes' => $sequence % 5 === 0 ? 'Demo order: please call on arrival.' : null,
                    ],
                );

                $order->forceFill([
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ])->save();

                foreach ($items as $item) {
                    OrderItem::query()->updateOrCreate(
                        [
                            'order_id' => $order->id,
                            'product_id' => $item['product_id'],
                        ],
                        $item,
                    );
                }

                $paymentStatus = $this->paymentStatus($status, $method);
                Payment::query()->updateOrCreate(
                    ['payment_reference' => sprintf('DEMO-PAY-%04d', $sequence)],
                    [
                        'order_id' => $order->id,
                        'user_id' => $customer->id,
                        'provider' => $method === 'cash_on_delivery' ? 'cash' : 'demo_gateway',
                        'payment_method' => $method,
                        'amount' => $total,
                        'currency' => 'PHP',
                        'status' => $paymentStatus,
                        'paid_at' => in_array($paymentStatus, ['paid', 'refunded'], true) ? $createdAt : null,
                        'metadata' => ['demo' => true],
                        'failure_reason' => $paymentStatus === 'failed' ? 'Simulated demo payment failure.' : null,
                    ],
                );
            }
        }
    }

    /**
     * @param  Collection<int, Product>  $products
     * @return array{0: list<array{product_id: int, product_name: string, quantity: int, unit_price: float, line_total: float}>, 1: float}
     */
    private function makeOrderItems(Collection $products, int $sequence): array
    {
        $items = [];
        $subtotal = 0.0;
        $itemCount = min($products->count(), 1 + ($sequence % 3));

        for ($line = 0; $line < $itemCount; $line++) {
            $product = $products[($sequence + $line - 1) % $products->count()];
            $quantity = 1 + (($sequence + $line) % 3);
            $unitPrice = (float) $product->price;
            $lineTotal = round($unitPrice * $quantity, 2);
            $items[] = [
                'product_id' => $product->id,
                'product_name' => $product->name,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'line_total' => $lineTotal,
            ];
            $subtotal += $lineTotal;
        }

        return [$items, round($subtotal, 2)];
    }

    /**
     * @param  array<string, Voucher>  $vouchers
     */
    private function voucherForOrder(int $sequence, float $subtotal, array $vouchers): ?Voucher
    {
        $code = match ($sequence % 9) {
            0 => 'GRABIT10',
            3 => 'WELCOME75',
            6 => 'FREESHIP',
            default => null,
        };
        $voucher = $code ? $vouchers[$code] : null;

        return $voucher && $subtotal >= (float) $voucher->minimum_order_amount ? $voucher : null;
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

    private function paymentStatus(string $orderStatus, string $paymentMethod): string
    {
        if ($orderStatus === Order::STATUS_FAILED) {
            return 'failed';
        }

        if ($orderStatus === Order::STATUS_CANCELLED) {
            return $paymentMethod === 'cash_on_delivery' ? 'unpaid' : 'refunded';
        }

        if ($orderStatus === Order::STATUS_DELIVERED) {
            return 'paid';
        }

        return $paymentMethod === 'cash_on_delivery' ? 'unpaid' : 'pending';
    }
}
