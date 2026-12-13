<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminProductResource;
use App\Models\InventoryLog;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;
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

    public function store(Request $request): AdminProductResource
    {
        $validated = $request->validate($this->productRules());

        $product = DB::transaction(function () use ($validated, $request): Product {
            $attributes = $this->productAttributes($validated);
            $attributes['slug'] = $this->uniqueSlug($validated['name']);
            $product = Product::query()->create($attributes);
            $stock = (int) $product->stock_qty;

            $product->inventoryLogs()->create([
                'user_id' => $request->user()->id,
                'change_type' => InventoryLog::TYPE_RESTOCK,
                'quantity_change' => $stock,
                'quantity_before' => 0,
                'quantity_after' => $stock,
                'reference_type' => 'product_creation',
                'reference_id' => $product->id,
                'notes' => 'Initial product stock',
            ]);

            return $product->load('category:id,name');
        });

        return new AdminProductResource($product);
    }

    public function update(Request $request, int $id): AdminProductResource
    {
        $validated = $request->validate($this->productRules());

        $product = DB::transaction(function () use ($validated, $id, $request): Product {
            $product = Product::query()->lockForUpdate()->findOrFail($id);
            $quantityBefore = (int) $product->stock_qty;
            $attributes = $this->productAttributes($validated);

            if ($product->name !== $validated['name']) {
                $attributes['slug'] = $this->uniqueSlug($validated['name'], $product->id);
            }

            $product->fill($attributes);
            $product->save();

            $quantityAfter = (int) $product->stock_qty;
            if ($quantityAfter !== $quantityBefore) {
                $product->inventoryLogs()->create([
                    'user_id' => $request->user()->id,
                    'change_type' => InventoryLog::TYPE_ADJUSTMENT,
                    'quantity_change' => $quantityAfter - $quantityBefore,
                    'quantity_before' => $quantityBefore,
                    'quantity_after' => $quantityAfter,
                    'reference_type' => 'product_update',
                    'notes' => 'Stock changed while editing product details',
                ]);
            }

            return $product->load('category:id,name');
        });

        return new AdminProductResource($product);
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

    /**
     * @return array<string, array<int, string|Exists>>
     */
    private function productRules(): array
    {
        return [
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'base_price' => ['required', 'numeric', 'min:0.01', 'max:99999999.99'],
            'cost_price' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'stock_qty' => ['required', 'integer', 'min:0', 'max:2147483647'],
            'low_stock_threshold' => ['required', 'integer', 'min:0', 'max:2147483647'],
            'image_url' => ['nullable', 'url', 'max:255'],
            'is_active' => ['required', 'boolean'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function productAttributes(array $validated): array
    {
        return [
            'category_id' => $validated['category_id'],
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'price' => $validated['base_price'],
            'cost_price' => $validated['cost_price'] ?? null,
            'stock_qty' => $validated['stock_qty'],
            'low_stock_threshold' => $validated['low_stock_threshold'],
            'image_url' => $validated['image_url'] ?? null,
            'is_active' => $validated['is_active'],
        ];
    }

    private function uniqueSlug(string $name, ?int $exceptProductId = null): string
    {
        $baseSlug = Str::slug($name);
        if ($baseSlug === '') {
            throw ValidationException::withMessages([
                'name' => ['The product name must contain letters or numbers.'],
            ]);
        }

        $slug = $baseSlug;
        $suffix = 2;
        while (
            Product::query()
                ->where('slug', $slug)
                ->when($exceptProductId, fn ($query) => $query->where('id', '!=', $exceptProductId))
                ->exists()
        ) {
            $slug = "{$baseSlug}-{$suffix}";
            $suffix++;
        }

        return $slug;
    }
}
