<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\MobileAuthController;
use App\Http\Controllers\Api\OrderController;
use Illuminate\Support\Facades\Route;

Route::get('/ping', function () {
    return response()->json([
        'status' => 'ok',
        'message' => 'Laravel API is reachable',
    ]);
});

Route::get('/email/verify/{id}/{hash}', [MobileAuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:6,1');
Route::post('/login', [AuthController::class, 'login']);

Route::prefix('mobile')->group(function () {
    Route::post('/register', [MobileAuthController::class, 'register'])->middleware('throttle:6,1');
    Route::post('/login', [MobileAuthController::class, 'login']);
    Route::post('/email/verification-login', [MobileAuthController::class, 'exchangeVerificationTicket'])
        ->middleware('throttle:6,1');
    Route::post('/email/verification-notification', [MobileAuthController::class, 'resendVerificationEmail'])
        ->middleware('throttle:6,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [MobileAuthController::class, 'logout']);
        Route::middleware('verified')->get('/me', [MobileAuthController::class, 'me']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::middleware('verified')->get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);
});

Route::prefix('v1')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:6,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:6,1');

    Route::get('/categories', [CatalogController::class, 'categories']);
    Route::get('/products', [CatalogController::class, 'products']);
    Route::get('/products/{id}', [CatalogController::class, 'product'])->whereNumber('id');

    Route::post('/vouchers/validate', [OrderController::class, 'validateVoucher'])
        ->middleware('throttle:20,1');

    Route::middleware(['auth:sanctum', 'verified'])->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders', [OrderController::class, 'index']);
        Route::get('/orders/{id}', [OrderController::class, 'show'])->whereNumber('id');
    });
});
