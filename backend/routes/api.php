<?php

declare(strict_types=1);

use App\Http\Controllers\AccountController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\PublicArticleController;
use App\Http\Controllers\RegistrationController;
use App\Http\Controllers\VehicleController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);
Route::get('/articles', [PublicArticleController::class, 'index']);
Route::get('/articles/{articleId}', [PublicArticleController::class, 'show'])->whereNumber('articleId');
Route::get('/articles/{articleId}/image', [PublicArticleController::class, 'image'])
    ->whereNumber('articleId')->name('articles.image');
Route::get('/categories', [PublicArticleController::class, 'categories']);

Route::prefix('vehicles')->middleware(['web', 'account:user,editor,admin'])->group(function (): void {
    Route::get('/', [VehicleController::class, 'index']);
    Route::post('/', [VehicleController::class, 'store']);
    Route::whereNumber('vehicle')->group(function (): void {
        Route::get('/{vehicle}', [VehicleController::class, 'show'])->can('access', 'vehicle');
        Route::patch('/{vehicle}', [VehicleController::class, 'update'])->can('access', 'vehicle');
        Route::delete('/{vehicle}', [VehicleController::class, 'destroy'])->can('access', 'vehicle');
    });
});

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
