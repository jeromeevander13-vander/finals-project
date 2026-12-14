<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <title>GrabIt Order Update</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f5ef; color: #20231c; font-family: Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f3f5ef; padding: 36px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; overflow: hidden; background-color: #ffffff; border-radius: 18px;">
                    <tr>
                        <td style="padding: 28px 36px; background-color: #171a13;">
                            <span style="display: inline-block; padding: 8px 12px; border-radius: 8px; background-color: #dfff4f; color: #171a13; font-size: 19px; font-weight: 800; letter-spacing: -0.5px;">GrabIt</span>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 36px 36px 20px;">
                            <p style="margin: 0 0 12px; color: #6d7464; font-size: 12px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase;">Order status update</p>
                            <h1 style="margin: 0 0 16px; color: #20231c; font-size: 26px; line-height: 1.25;">Your order is now {{ $statusLabel }}.</h1>
                            <p style="margin: 0 0 14px; color: #454a3f; font-size: 15px; line-height: 1.6;">Hi {{ $user->name }},</p>
                            <p style="margin: 0; color: #454a3f; font-size: 15px; line-height: 1.6;">{{ $statusMessage }}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 36px 28px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f7f8f4; border: 1px solid #e7ebe0; border-radius: 12px; padding: 16px;">
                                <tr>
                                    <td style="padding: 4px 0; color: #6d7464; font-size: 12px; font-weight: 700;">ORDER NUMBER</td>
                                    <td align="right" style="padding: 4px 0; color: #20231c; font-size: 13px; font-weight: 700;">{{ $order->order_number }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 4px 0; color: #6d7464; font-size: 12px; font-weight: 700;">STATUS</td>
                                    <td align="right" style="padding: 4px 0; color: #20231c; font-size: 13px; font-weight: 700;">{{ $statusLabel }}</td>
                                </tr>
                                @if($riderName)
                                <tr>
                                    <td style="padding: 4px 0; color: #6d7464; font-size: 12px; font-weight: 700;">RIDER</td>
                                    <td align="right" style="padding: 4px 0; color: #20231c; font-size: 13px; font-weight: 700;">{{ $riderName }}</td>
                                </tr>
                                @endif
                                <tr>
                                    <td style="padding: 4px 0; color: #6d7464; font-size: 12px; font-weight: 700;">DELIVERY ADDRESS</td>
                                    <td align="right" style="padding: 4px 0; color: #20231c; font-size: 13px;">{{ $order->shipping_address }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 4px 0; color: #6d7464; font-size: 12px; font-weight: 700;">TOTAL</td>
                                    <td align="right" style="padding: 4px 0; color: #20231c; font-size: 14px; font-weight: 800;">{{ $totalFormatted }}</td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 20px 36px; border-top: 1px solid #edf0e8; color: #8b9085; font-size: 12px; line-height: 1.5;">
                            Sent with care by GrabIt. You can view your order anytime in the GrabIt app.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
