<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AdminImageController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $path = $validated['image']->storePublicly('catalog', 'public');
        if ($path === false) {
            return response()->json([
                'message' => 'The image could not be saved. Please try again.',
            ], 500);
        }

        $imageUrl = Storage::disk('public')->url($path);
        if (config('filesystems.disks.public.driver') === 'local') {
            $imageUrl = $request->getSchemeAndHttpHost().'/storage/'.$path;
        }

        return response()->json([
            'data' => [
                'image_url' => $imageUrl,
            ],
        ], 201);
    }
}
