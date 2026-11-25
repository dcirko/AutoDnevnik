<?php

declare(strict_types=1);

use App\Http\Controllers\AccountController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\RegistrationController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::prefix('auth')->middleware('web')->group(function (): void {
    Route::get('/csrf', fn () => response()->noContent(204, ['Cache-Control' => 'no-store']));
    Route::post('/register', RegistrationController::class);
    Route::post('/login', [AccountController::class, 'login'])->middleware('throttle:login');

    Route::middleware('account:user,editor,admin')->group(function (): void {
        Route::get('/me', [AccountController::class, 'me']);
        Route::patch('/me', [AccountController::class, 'updateProfile']);
        Route::patch('/password', [AccountController::class, 'changePassword']);
        Route::post('/logout', [AccountController::class, 'logout']);
    });
});
