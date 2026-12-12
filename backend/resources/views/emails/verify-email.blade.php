<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <title>Verify your GrabIt email</title>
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
                        <td style="padding: 40px 36px 24px;">
                            <p style="margin: 0 0 12px; color: #6d7464; font-size: 12px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase;">One quick step</p>
                            <h1 style="margin: 0 0 20px; color: #20231c; font-size: 30px; line-height: 1.2;">You're almost in.</h1>
                            <p style="margin: 0 0 14px; color: #454a3f; font-size: 16px; line-height: 1.6;">Hi {{ $user->name }},</p>
                            <p style="margin: 0; color: #454a3f; font-size: 16px; line-height: 1.6;">Thanks for joining GrabIt. Confirm your email address to finish setting up your account and get started.</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 36px 28px;">
                            <a href="{{ $url }}" style="display: inline-block; padding: 15px 24px; border-radius: 9px; background-color: #dfff4f; color: #171a13; font-size: 15px; font-weight: 700; text-decoration: none;">Verify email address</a>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 0 36px 34px;">
                            <p style="margin: 0 0 10px; color: #73796d; font-size: 13px; line-height: 1.6;">If the button doesn't work, copy and paste this link into your browser:</p>
                            <p style="margin: 0; overflow-wrap: anywhere; color: #596146; font-size: 13px; line-height: 1.6;"><a href="{{ $url }}" style="color: #596146;">{{ $url }}</a></p>
                            <p style="margin: 24px 0 0; color: #73796d; font-size: 13px; line-height: 1.6;">If you didn't create a GrabIt account, you can safely ignore this email.</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 20px 36px; border-top: 1px solid #edf0e8; color: #8b9085; font-size: 12px; line-height: 1.5;">
                            Sent with care by GrabIt.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
