<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['name' => 'Essentials', 'slug' => 'essentials', 'description' => 'Everyday essentials'],
            ['name' => 'Fashion', 'slug' => 'fashion', 'description' => 'Wearable local finds'],
            ['name' => 'Gadgets', 'slug' => 'gadgets', 'description' => 'Useful tech and accessories'],
            ['name' => 'Groceries', 'slug' => 'groceries', 'description' => 'Fresh local groceries'],
        ] as $category) {
            Category::updateOrCreate(
                ['slug' => $category['slug']],
                [...$category, 'is_active' => true],
            );
        }
    }
}
