<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminProductResource;
use App\Models\InventoryLog;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminInventoryController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer', Rule::exists('categories', 'id')],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);
        $products = Product::query()
            ->with('category:id,name')
            ->when($validated['search'] ?? null, function ($query, string $search): void {
                $query->where('name', 'like', "%{$search}%");
            })
            ->when(
                $validated['category_id'] ?? null,
                fn ($query, $categoryId) => $query->where('category_id', $categoryId),
            )
            ->orderBy('name')
            ->paginate($validated['per_page'] ?? 30);

        return AdminProductResource::collection($products);
    }

    public function adjust(Request $request, int $id): AdminProductResource
    {
        $validated = $request->validate([
            'quantity_change' => ['required', 'integer', 'min:-100000', 'max:100000', 'not_in:0'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $product = DB::transaction(function () use ($validated, $id, $request): Product {
            $product = Product::query()->lockForUpdate()->findOrFail($id);
            $quantityBefore = (int) $product->stock_qty;
            $quantityAfter = $quantityBefore + $validated['quantity_change'];

            if ($quantityAfter < 0) {
                throw ValidationException::withMessages([
                    'quantity_change' => ['Stock cannot be adjusted below zero.'],
                ]);
            }

            $product->stock_qty = $quantityAfter;
            $product->save();
            $product->inventoryLogs()->create([
                'user_id' => $request->user()->id,
                'change_type' => InventoryLog::TYPE_ADJUSTMENT,
                'quantity_change' => $validated['quantity_change'],
                'quantity_before' => $quantityBefore,
                'quantity_after' => $quantityAfter,
                'reference_type' => 'manual_adjustment',
                'notes' => $validated['reason'],
            ]);

            return $product->load('category:id,name');
        });

        return new AdminProductResource($product);
    }
}
