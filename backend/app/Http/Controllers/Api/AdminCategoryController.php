<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminCategoryResource;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AdminCategoryController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return AdminCategoryResource::collection(
            Category::query()->orderBy('name')->get(),
        );
    }

    public function store(Request $request): AdminCategoryResource
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name'],
            'image_url' => ['nullable', 'url', 'max:2048'],
        ]);
        $baseSlug = Str::slug($validated['name']);

        if ($baseSlug === '') {
            throw ValidationException::withMessages([
                'name' => ['The category name must contain letters or numbers.'],
            ]);
        }

        $slug = $baseSlug;
        $suffix = 2;
        while (Category::query()->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$suffix}";
            $suffix++;
        }

        $category = Category::query()->create([
            'name' => $validated['name'],
            'slug' => $slug,
            'image_url' => $validated['image_url'] ?? null,
            'is_active' => true,
        ]);

        return new AdminCategoryResource($category);
    }
}
