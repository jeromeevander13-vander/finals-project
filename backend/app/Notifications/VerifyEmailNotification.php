<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

class VerifyEmailNotification extends VerifyEmail
{
    public function toMail($notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Verify your GrabIt email address')
            ->view([
                'html' => 'emails.verify-email',
                'text' => 'emails.verify-email-text',
            ], [
                'user' => $notifiable,
                'url' => $this->verificationUrl($notifiable),
            ]);
    }

    protected function verificationUrl($notifiable): string
    {
        $expiresAt = now()->addMinutes(config('auth.verification.expire', 60));
        $ticket = Str::random(64);

        DB::table('email_verification_tickets')->insert([
            'user_id' => $notifiable->getKey(),
            'token_hash' => hash('sha256', $ticket),
            'expires_at' => $expiresAt,
            'created_at' => now(),
        ]);

        return URL::temporarySignedRoute(
            'verification.verify',
            $expiresAt,
            [
                'id' => $notifiable->getKey(),
                'hash' => sha1($notifiable->getEmailForVerification()),
                'ticket' => $ticket,
            ],
        );
    }
}
