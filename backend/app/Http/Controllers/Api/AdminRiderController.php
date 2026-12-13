<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class AdminRiderController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => User::query()
                ->where('role', User::ROLE_RIDER)
                ->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }
}
