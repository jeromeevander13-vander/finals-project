<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminImageApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_upload_catalog_images_to_public_storage(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/images', [
                'image' => $this->catalogImage(),
            ])
            ->assertCreated()
            ->assertJsonStructure(['data' => ['image_url']]);

        $imageUrl = $response->json('data.image_url');
        $path = str_replace('http://localhost/storage/', '', $imageUrl);
        Storage::disk('public')->assertExists($path);
        $this->assertStringStartsWith('http://localhost/storage/catalog/', $imageUrl);
    }

    public function test_catalog_image_upload_requires_an_admin_and_an_image_file(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/images', [
                'image' => UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('image');

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/v1/admin/images', [
                'image' => $this->catalogImage(),
            ])
            ->assertForbidden();

        Auth::forgetGuards();
        $this->postJson('/api/v1/admin/images', [
            'image' => $this->catalogImage(),
        ])->assertUnauthorized();
    }

    private function catalogImage(): UploadedFile
    {
        $contents = file_get_contents(base_path('../mobile/assets/images/grabit-logo.png'));
        if ($contents === false) {
            throw new \RuntimeException('Unable to load the image upload test fixture.');
        }

        return UploadedFile::fake()->createWithContent('catalog.png', $contents);
    }
}
