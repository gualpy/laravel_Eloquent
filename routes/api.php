<?php

declare(strict_types=1);

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware(['sim.auth'])->group(function (): void {
    Route::get('/products', [ProductController::class, 'index']);
    Route::post('/products', [ProductController::class, 'store'])
        ->middleware('sim.role:admin');
    Route::put('/products/{product}', [ProductController::class, 'update'])
        ->middleware('sim.role:admin');
    Route::delete('/products/{product}', [ProductController::class, 'destroy'])
        ->middleware('sim.role:admin');

    Route::get('/orders', [OrderController::class, 'index'])
        ->middleware('sim.role:admin');

    Route::post('/orders', [OrderController::class, 'store'])
        ->middleware('sim.role:client');
    Route::get('/orders/{order}', [OrderController::class, 'show'])
        ->middleware('sim.role:client');
    Route::post('/orders/{order}/checkout', [OrderController::class, 'checkout'])
        ->middleware('sim.role:client');
});
