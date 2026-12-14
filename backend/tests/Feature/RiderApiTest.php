<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class RiderApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_rider_only_sees_assigned_deliveries_and_customer_contact_details(): void
    {
        $rider = User::factory()->create(['role' => User::ROLE_RIDER]);
        $otherRider = User::factory()->create(['role' => User::ROLE_RIDER]);
        $customer = User::factory()->create([
            'name' => 'GrabIt Customer',
            'phone' => '+639171234567',
        ]);
        $assignedOrder = $this->createOrder($customer, $rider, Order::STATUS_OUT_FOR_DELIVERY);
        $this->createOrder($customer, $otherRider, Order::STATUS_OUT_FOR_DELIVERY);

        $this->actingAs($rider, 'sanctum')
            ->getJson('/api/v1/rider/orders')
            ->assertOk()
            ->assertJsonPath('data.0.id', $assignedOrder->id)
            ->assertJsonPath('data.0.customer.name', 'GrabIt Customer')
            ->assertJsonPath('data.0.customer.phone', '+639171234567')
            ->assertJsonPath('data.0.customer.email', $customer->email)
            ->assertJsonPath('data.0.payment_method', 'cash_on_delivery');

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson('/api/v1/rider/orders')
            ->assertForbidden();

        Auth::forgetGuards();
        $this->getJson('/api/v1/rider/orders')
            ->assertUnauthorized();
    }

    public function test_assigned_rider_can_mark_cod_delivered_and_collect_payment_once(): void
    {
        $rider = User::factory()->create(['role' => User::ROLE_RIDER]);
        $otherRider = User::factory()->create(['role' => User::ROLE_RIDER]);
        $customer = User::factory()->create();
        $codOrder = $this->createOrder($customer, $rider, Order::STATUS_OUT_FOR_DELIVERY);
        $onlineOrder = $this->createOrder($customer, $rider, Order::STATUS_OUT_FOR_DELIVERY, 'gcash', 'pending');
        $otherOrder = $this->createOrder($customer, $otherRider, Order::STATUS_OUT_FOR_DELIVERY);

        $this->actingAs($rider, 'sanctum')
            ->patchJson('/api/v1/rider/orders/'.$codOrder->id.'/status')
            ->assertOk()
            ->assertJsonPath('data.order_status', Order::STATUS_DELIVERED)
            ->assertJsonPath('data.payment_status', 'paid');

        $this->assertDatabaseHas('orders', [
            'id' => $codOrder->id,
            'order_status' => Order::STATUS_DELIVERED,
            'payment_status' => 'paid',
        ]);

        $this->patchJson('/api/v1/rider/orders/'.$codOrder->id.'/status')->assertOk();
        $this->patchJson('/api/v1/rider/orders/'.$onlineOrder->id.'/status')
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'pending');
        $this->patchJson('/api/v1/rider/orders/'.$otherOrder->id.'/status')->assertNotFound();

        $pendingOrder = $this->createOrder($customer, $rider, Order::STATUS_PENDING);
        $this->patchJson('/api/v1/rider/orders/'.$pendingOrder->id.'/status')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('order_status');

        $this->assertDatabaseHas('orders', [
            'id' => $pendingOrder->id,
            'order_status' => Order::STATUS_PENDING,
        ]);
    }

    private function createOrder(
        User $customer,
        User $rider,
        string $status,
        string $paymentMethod = 'cash_on_delivery',
        string $paymentStatus = 'unpaid',
    ): Order {
        return Order::query()->create([
            'user_id' => $customer->id,
            'rider_id' => $rider->id,
            'order_status' => $status,
            'payment_method' => $paymentMethod,
            'payment_status' => $paymentStatus,
            'subtotal' => 100,
            'delivery_fee' => 49,
            'discount_amount' => 0,
            'total_amount' => 149,
            'shipping_address' => '12 Mango Avenue, Cebu City',
        ]);
    }
}
