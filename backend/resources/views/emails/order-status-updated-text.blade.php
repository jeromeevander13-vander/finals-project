GrabIt

Order status update: {{ $statusLabel }}

Hi {{ $user->name }},

{{ $statusMessage }}

Order Number: {{ $order->order_number }}
Status: {{ $statusLabel }}
@if($riderName)Rider: {{ $riderName }}
@endif
Delivery Address: {{ $order->shipping_address }}
Total: {{ $totalFormatted }}

You can view your order anytime in the GrabIt app.
