<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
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

        $this->assertNull($user->email_verified_at);
        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $user->id,
            'name' => 'mobile-app',
        ]);
        Notification::assertSentTo($user, VerifyEmail::class);
    }

    public function test_signed_verification_link_verifies_the_account_and_allows_login(): void
    {
        $user = User::factory()->unverified()->create([
            'email' => 'rider@example.com',
            'password' => 'password123',
        ]);
        $url = URL::temporarySignedRoute(
            'verification.verify',
            now()->addHour(),
            [
                'id' => $user->id,
                'hash' => sha1($user->getEmailForVerification()),
            ],
        );

        $this->get($url)->assertOk()->assertSee('Email verified');
        $this->assertTrue($user->fresh()->hasVerifiedEmail());

        $this->postJson('/api/mobile/login', [
            'email' => 'rider@example.com',
            'password' => 'password123',
        ])->assertOk()->assertJsonStructure(['token', 'user']);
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
        Notification::assertSentTo($user, VerifyEmail::class);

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

        Notification::assertSentTo($user, VerifyEmail::class);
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
