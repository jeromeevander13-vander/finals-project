<?php

use App\Http\Controllers\Api\AdminCategoryController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminInventoryController;
use App\Http\Controllers\Api\AdminImageController;
use App\Http\Controllers\Api\AdminOrderController;
use App\Http\Controllers\Api\AdminRiderController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\MobileAuthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\RiderOrderController;
use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\EnsureRider;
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

    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'verified', EnsureAdmin::class])
        ->group(function () {
            Route::get('/dashboard', AdminDashboardController::class);
            Route::get('/categories', [AdminCategoryController::class, 'index']);
            Route::post('/categories', [AdminCategoryController::class, 'store']);
            Route::get('/orders', [AdminOrderController::class, 'index']);
            Route::patch('/orders/{id}', [AdminOrderController::class, 'update'])->whereNumber('id');
            Route::get('/products', [AdminInventoryController::class, 'index']);
            Route::post('/images', [AdminImageController::class, 'store']);
            Route::post('/products', [AdminInventoryController::class, 'store']);
            Route::put('/products/{id}', [AdminInventoryController::class, 'update'])->whereNumber('id');
            Route::patch('/products/{id}/stock', [AdminInventoryController::class, 'adjust'])
                ->whereNumber('id');
            Route::get('/riders', [AdminRiderController::class, 'index']);
        });

    Route::prefix('rider')
        ->middleware(['auth:sanctum', 'verified', EnsureRider::class])
        ->group(function () {
            Route::get('/orders', [RiderOrderController::class, 'index']);
            Route::patch('/orders/{id}/status', [RiderOrderController::class, 'markDelivered'])
                ->whereNumber('id');
        });

    Route::middleware(['auth:sanctum', 'verified'])->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::patch('/me', [AuthController::class, 'updateProfile']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders', [OrderController::class, 'index']);
        Route::get('/orders/{id}', [OrderController::class, 'show'])->whereNumber('id');
        Route::patch('/orders/{id}/cancel', [OrderController::class, 'cancel'])->whereNumber('id');
    });
});