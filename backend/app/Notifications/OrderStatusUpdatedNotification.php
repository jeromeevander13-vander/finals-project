<?php

namespace App\Notifications;

use App\Models\Order;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class OrderStatusUpdatedNotification extends Notification
{
    public function __construct(
        private readonly Order $order,
        private readonly string $previousStatus,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $statusLabel = self::statusLabel($this->order->order_status);
        $statusMessage = self::statusMessage($this->order->order_status);

        return (new MailMessage)
            ->subject("Order {$this->order->order_number} is now {$statusLabel}")
            ->view([
                'html' => 'emails.order-status-updated',
                'text' => 'emails.order-status-updated-text',
            ], [
                'user' => $notifiable,
                'order' => $this->order,
                'previousStatusLabel' => self::statusLabel($this->previousStatus),
                'statusLabel' => $statusLabel,
                'statusMessage' => $statusMessage,
                'riderName' => $this->order->rider?->name,
                'totalFormatted' => 'PHP '.number_format((float) $this->order->total_amount, 2),
            ]);
    }

    public static function statusLabel(string $status): string
    {
        return match ($status) {
            Order::STATUS_PENDING => 'Pending',
            Order::STATUS_CONFIRMED => 'Confirmed',
            Order::STATUS_PROCESSING => 'Packing',
            Order::STATUS_READY_FOR_PICKUP => 'Ready for Pickup',
            Order::STATUS_OUT_FOR_DELIVERY => 'Out for Delivery',
            Order::STATUS_DELIVERED => 'Delivered',
            Order::STATUS_CANCELLED => 'Cancelled',
            Order::STATUS_FAILED => 'Failed',
            default => ucfirst(str_replace('_', ' ', $status)),
        };
    }

    private static function statusMessage(string $status): string
    {
        return match ($status) {
            Order::STATUS_PENDING => 'We have received your order and it is waiting to be confirmed.',
            Order::STATUS_CONFIRMED => 'Your order has been confirmed and will be prepared soon.',
            Order::STATUS_PROCESSING => 'We are packing your items and getting your order ready.',
            Order::STATUS_READY_FOR_PICKUP => 'Your order is packed and ready for rider pickup.',
            Order::STATUS_OUT_FOR_DELIVERY => 'Your order is on its way! Our rider is heading to your delivery address.',
            Order::STATUS_DELIVERED => 'Your order has been delivered. Thank you for shopping with GrabIt!',
            Order::STATUS_CANCELLED => 'Your order has been cancelled. If you have questions, please contact GrabIt support.',
            Order::STATUS_FAILED => 'There was an issue completing your delivery. Please contact GrabIt support for assistance.',
            default => 'Your order status has been updated.',
        };
    }
}
