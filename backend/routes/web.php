<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    if (file_exists(public_path('build/manifest.json'))) {
        return view('welcome');
    }

    return response()->json([
        'service' => 'GrabIt API',
        'status' => 'ok',
    ]);
});
