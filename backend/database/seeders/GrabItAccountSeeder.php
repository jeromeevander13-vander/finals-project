<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class GrabItAccountSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password');

        foreach ([
            ['name' => 'GrabIt Admin', 'email' => 'admin@grabit.com', 'role' => 'admin'],
            ['name' => 'GrabIt Client', 'email' => 'client@grabit.com', 'role' => 'client'],
        ] as $account) {
            User::updateOrCreate(
                ['email' => $account['email']],
                [...$account, 'password' => $password, 'email_verified_at' => now()],
            );
        }
    }
}
