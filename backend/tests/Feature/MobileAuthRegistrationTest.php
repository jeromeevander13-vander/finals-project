<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\VerifyEmailNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class MobileAuthRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_registration_sends_verification_email_without_authenticating(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/mobile/register', [
            'name' => 'Rider One',
            'email' => 'rider@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertAccepted()
            ->assertJsonPath(
                'message',
                'Registration successful. Check your email to verify your account.',
            )
            ->assertJsonMissingPath('token');

        $user = User::where('email', 'rider@example.com')->firstOrFail();

        $this->assertSame(User::ROLE_CUSTOMER, $user->role);
        $this->assertNull($user->email_verified_at);
        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $user->id,
            'name' => 'mobile-app',
        ]);
        Notification::assertSentTo($user, VerifyEmailNotification::class);
    }

    public function test_verification_email_uses_grabit_branding_and_a_plain_text_fallback(): void
    {
        $user = User::factory()->unverified()->create([
            'name' => 'Rider One',
        ]);
        $mail = (new VerifyEmailNotification)->toMail($user);

        $this->assertSame('Verify your GrabIt email address', $mail->subject);
        $this->assertSame('emails.verify-email', $mail->view['html']);
        $this->assertSame('emails.verify-email-text', $mail->view['text']);
        $this->assertSame('GrabIt', config('mail.from.name'));
        $this->assertStringContainsString('GrabIt', view($mail->view['html'], $mail->viewData)->render());
        $this->assertStringContainsString('Rider One', view($mail->view['html'], $mail->viewData)->render());
        $this->assertStringContainsString('Verify email address', view($mail->view['html'], $mail->viewData)->render());
        $this->assertStringContainsString('Rider One', view($mail->view['text'], $mail->viewData)->render());
        $this->assertStringContainsString($mail->viewData['url'], view($mail->view['text'], $mail->viewData)->render());
    }

    public function test_signed_verification_link_opens_a_client_session_with_a_single_use_ticket(): void
    {
        $user = User::factory()->unverified()->create([
            'email' => 'rider@example.com',
        ]);
        $mail = (new VerifyEmailNotification)->toMail($user);
        $url = $mail->viewData['url'];

        $verification = $this->get($url)
            ->assertOk()
            ->assertSee('Email verified')
            ->assertSee('mobile:///email-verified?ticket=');
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        $ticket = $verification->viewData('ticket');
        $this->assertIsString($ticket);

        $response = $this->postJson('/api/mobile/email/verification-login', [
            'ticket' => $ticket,
        ])->assertOk()->assertJsonStructure(['token', 'user']);

        $this->withToken($response->json('token'))
            ->getJson('/api/mobile/me')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);

        $this->postJson('/api/mobile/email/verification-login', [
            'ticket' => $ticket,
        ])->assertGone();
    }

    public function test_unverified_users_cannot_sign_in(): void
    {
        User::factory()->unverified()->create([
            'email' => 'rider@example.com',
            'password' => 'password123',
        ]);

        $this->postJson('/api/mobile/login', [
            'email' => 'rider@example.com',
            'password' => 'password123',
        ])->assertForbidden()
            ->assertJsonPath('code', 'email_not_verified')
            ->assertJsonMissingPath('token');
    }

    public function test_api_registration_also_requires_verification(): void
    {
        Notification::fake();

        $this->postJson('/api/register', [
            'name' => 'Rider One',
            'email' => 'rider@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertAccepted()
            ->assertJsonMissingPath('token');

        $user = User::where('email', 'rider@example.com')->firstOrFail();
        Notification::assertSentTo($user, VerifyEmailNotification::class);

        $this->postJson('/api/login', [
            'email' => 'rider@example.com',
            'password' => 'password123',
        ])->assertForbidden()
            ->assertJsonPath('code', 'email_not_verified');
    }

    public function test_unverified_users_cannot_restore_an_existing_mobile_session(): void
    {
        $user = User::factory()->unverified()->create();
        $token = $user->createToken('mobile-app')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/mobile/me')
            ->assertForbidden();
    }

    public function test_unverified_user_can_resend_verification_email(): void
    {
        Notification::fake();
        $user = User::factory()->unverified()->create([
            'email' => 'rider@example.com',
        ]);

        $this->postJson('/api/mobile/email/verification-notification', [
            'email' => 'rider@example.com',
        ])->assertAccepted();

        Notification::assertSentTo($user, VerifyEmailNotification::class);
    }

    public function test_registration_rejects_duplicate_emails(): void
    {
        User::factory()->create(['email' => 'rider@example.com']);

        $this->postJson('/api/mobile/register', [
            'name' => 'Another Rider',
            'email' => 'rider@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_registration_requires_a_confirmed_password_of_at_least_eight_characters(): void
    {
        $this->postJson('/api/mobile/register', [
            'name' => 'Rider One',
            'email' => 'rider@example.com',
            'password' => 'short',
            'password_confirmation' => 'different',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('password');
    }
}
