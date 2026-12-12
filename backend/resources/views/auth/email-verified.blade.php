<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Email verified | GrabIt</title>
</head>
<body style="margin: 0; min-height: 100vh; display: grid; place-items: center; background: #080a06; color: #f3f4ec; font-family: Arial, sans-serif; text-align: center;">
    <main style="max-width: 420px; padding: 32px;">
        <h1 style="color: #dfff4f;">Email verified</h1>
        @if ($ticket)
            <p>Your GrabIt account is ready. Opening your client dashboard...</p>
            <a href="mobile:///email-verified?ticket={{ urlencode($ticket) }}" style="display: inline-block; margin-top: 12px; padding: 14px 22px; border-radius: 8px; background: #dfff4f; color: #080a06; font-weight: 700; text-decoration: none;">Open GrabIt</a>
            <p style="color: #a7ad9c; font-size: 13px;">If the app doesn't open, install or open GrabIt and sign in.</p>
            <script>
                window.location.replace(@json('mobile:///email-verified?ticket='.$ticket));
            </script>
        @else
            <p>Your GrabIt account is verified. Open the app and sign in to continue.</p>
            <a href="mobile:///" style="display: inline-block; margin-top: 12px; padding: 14px 22px; border-radius: 8px; background: #dfff4f; color: #080a06; font-weight: 700; text-decoration: none;">Open GrabIt</a>
        @endif
    </main>
</body>
</html>
