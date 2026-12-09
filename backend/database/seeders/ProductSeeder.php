<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            [
                'name' => 'Hydro steel bottle',
                'slug' => 'hydro-steel-bottle',
                'category' => 'essentials',
                'description' => 'Keep it cool all day.',
                'price' => 349,
                'original_price' => 499,
                'stock' => 24,
            ],
            [
                'name' => 'Everyday earbuds',
                'slug' => 'everyday-earbuds',
                'category' => 'gadgets',
                'description' => 'Clear sound, all day.',
                'price' => 1299,
                'original_price' => 1599,
                'stock' => 16,
            ],
            [
                'name' => 'Canvas tote bag',
                'slug' => 'canvas-tote-bag',
                'category' => 'fashion',
                'description' => 'Made for daily carry.',
                'price' => 289,
                'original_price' => 359,
                'stock' => 30,
            ],
            [
                'name' => 'Cebu golden mangoes',
                'slug' => 'cebu-golden-mangoes',
                'category' => 'groceries',
                'description' => 'Sweet and locally grown.',
                'price' => 189,
                'original_price' => 229,
                'stock' => 40,
            ],
        ];

        foreach ($products as $product) {
            $categoryId = Category::where('slug', $product['category'])->value('id');

            if ($categoryId === null) {
                throw new \RuntimeException("Missing product category: {$product['category']}");
            }

            unset($product['category']);

            Product::updateOrCreate(
                ['slug' => $product['slug']],
                [...$product, 'category_id' => $categoryId, 'is_active' => true],
            );
        }
    }
}
