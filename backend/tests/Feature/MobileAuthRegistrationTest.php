<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MobileAuthRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_can_register_and_receive_a_sanctum_token(): void
    {
        $response = $this->postJson('/api/mobile/register', [
            'name' => 'Rider One',
            'email' => 'rider@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertJsonStructure([
                'message',
                'token',
                'user',
            ])
            ->assertJsonPath('message', 'Registration successful')
            ->assertJsonPath('user.name', 'Rider One')
            ->assertJsonPath('user.email', 'rider@example.com')
            ->assertJsonPath('user.role', 'client');

        $user = User::where('email', 'rider@example.com')->firstOrFail();

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $user->id,
            'name' => 'mobile-app',
        ]);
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
