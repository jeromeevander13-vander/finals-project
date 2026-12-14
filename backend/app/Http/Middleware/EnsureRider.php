<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRider
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->role !== User::ROLE_RIDER) {
            return response()->json([
                'message' => 'You are not authorized to access rider resources.',
            ], 403);
        }

        return $next($request);
    }
}
