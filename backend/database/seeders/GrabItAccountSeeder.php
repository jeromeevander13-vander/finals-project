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
            ['name' => 'GrabIt Admin', 'email' => 'admin@grabit.com', 'role' => User::ROLE_ADMIN],
            ['name' => 'GrabIt Client', 'email' => 'client@grabit.com', 'role' => User::ROLE_CUSTOMER],
        ] as $account) {
            $user = User::updateOrCreate(
                ['email' => $account['email']],
                [...$account, 'password' => $password, 'is_banned' => false],
            );

            if (! $user->hasVerifiedEmail()) {
                $user->markEmailAsVerified();
            }
        }
    }
}
