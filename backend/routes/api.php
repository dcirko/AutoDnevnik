<?php

declare(strict_types=1);

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AdminCategoryController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\CmsArticleController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\PublicArticleController;
use App\Http\Controllers\RecordAttachmentController;
use App\Http\Controllers\RegistrationController;
use App\Http\Controllers\ReminderController;
use App\Http\Controllers\TripController;
use App\Http\Controllers\VehicleController;
use App\Http\Controllers\VehiclePhotoController;
use App\Http\Controllers\VehicleRecordsController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);
Route::get('/articles', [PublicArticleController::class, 'index']);
Route::get('/articles/{articleId}', [PublicArticleController::class, 'show'])->whereNumber('articleId');
Route::get('/articles/{articleId}/image', [PublicArticleController::class, 'image'])
    ->whereNumber('articleId')->name('articles.image');
Route::get('/categories', [PublicArticleController::class, 'categories']);

Route::prefix('admin')->middleware(['web', 'account:admin'])->group(function (): void {
    Route::get('/categories', [AdminCategoryController::class, 'index']);
    Route::post('/categories', [AdminCategoryController::class, 'store']);
    Route::patch('/categories/{category}', [AdminCategoryController::class, 'update'])->whereNumber('category');
    Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy'])->whereNumber('category');
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::patch('/users/{user}', [AdminUserController::class, 'update'])->whereNumber('user');
});

Route::prefix('cms/articles')->middleware(['web', 'account:editor,admin'])->group(function (): void {
    Route::get('/', [CmsArticleController::class, 'index']);
    Route::post('/', [CmsArticleController::class, 'store']);
    Route::whereNumber('article')->group(function (): void {
        Route::get('/{article}', [CmsArticleController::class, 'show'])->can('manage', 'article');
        Route::patch('/{article}', [CmsArticleController::class, 'update'])->can('manage', 'article');
        Route::delete('/{article}', [CmsArticleController::class, 'destroy'])->can('manage', 'article');
        Route::put('/{article}/publication', [CmsArticleController::class, 'publication'])->can('manage', 'article');
        Route::get('/{article}/image', [CmsArticleController::class, 'image'])->can('manage', 'article')->name('cms.articles.image');
        Route::post('/{article}/image', [CmsArticleController::class, 'storeImage'])->can('manage', 'article');
        Route::delete('/{article}/image', [CmsArticleController::class, 'destroyImage'])->can('manage', 'article');
    });
});

Route::prefix('vehicles')->middleware(['web', 'account:user,editor,admin'])->group(function (): void {
    Route::get('/', [VehicleController::class, 'index']);
    Route::post('/', [VehicleController::class, 'store']);
    Route::whereNumber('vehicle')->group(function (): void {
        Route::get('/{vehicle}', [VehicleController::class, 'show'])->can('access', 'vehicle');
        Route::patch('/{vehicle}', [VehicleController::class, 'update'])->can('access', 'vehicle');
        Route::delete('/{vehicle}', [VehicleController::class, 'destroy'])->can('access', 'vehicle');
        Route::get('/{vehicle}/photo', [VehiclePhotoController::class, 'show'])->can('access', 'vehicle');
        Route::post('/{vehicle}/photo', [VehiclePhotoController::class, 'store'])->can('access', 'vehicle');
        Route::delete('/{vehicle}/photo', [VehiclePhotoController::class, 'destroy'])->can('access', 'vehicle');
        Route::get('/{vehicle}/dashboard', [VehicleRecordsController::class, 'dashboard'])->can('access', 'vehicle');
        Route::get('/{vehicle}/fuel-prices', [VehicleRecordsController::class, 'fuelPrices'])->can('access', 'vehicle');
        Route::get('/{vehicle}/tolls', [TripController::class, 'tolls'])->can('access', 'vehicle');
        Route::prefix('/{vehicle}/trips')->middleware('can:access,vehicle')->group(function (): void {
            Route::post('/estimate', [TripController::class, 'estimate'])->name('trips.estimate');
            Route::get('/', [TripController::class, 'index']);
            Route::post('/', [TripController::class, 'store']);
            Route::get('/{trip}', [TripController::class, 'show'])->whereNumber('trip');
            Route::put('/{trip}', [TripController::class, 'update'])->whereNumber('trip');
            Route::delete('/{trip}', [TripController::class, 'destroy'])->whereNumber('trip');
        });
        Route::prefix('/{vehicle}/reminders')->middleware('can:access,vehicle')->group(function (): void {
            Route::post('/', [ReminderController::class, 'store']);
            Route::put('/{reminder}', [ReminderController::class, 'update'])->whereNumber('reminder');
            Route::delete('/{reminder}', [ReminderController::class, 'destroy'])->whereNumber('reminder');
        });
        Route::prefix('/{vehicle}/attachments/{kind}/{record}')->middleware('can:access,vehicle')
            ->whereIn('kind', ['services', 'energy', 'expenses', 'reminders'])->whereNumber('record')->group(function (): void {
                Route::get('/', [RecordAttachmentController::class, 'index']);
                Route::post('/', [RecordAttachmentController::class, 'store']);
                Route::get('/{attachment}', [RecordAttachmentController::class, 'show'])->whereNumber('attachment');
                Route::delete('/{attachment}', [RecordAttachmentController::class, 'destroy'])->whereNumber('attachment');
            });
        Route::get('/{vehicle}/records-summary', [VehicleRecordsController::class, 'summary'])->can('access', 'vehicle');
        Route::prefix('/{vehicle}/records/{kind}')->middleware('can:access,vehicle')->group(function (): void {
            Route::get('/', [VehicleRecordsController::class, 'index']);
            Route::post('/', [VehicleRecordsController::class, 'store']);
            Route::get('/{record}', [VehicleRecordsController::class, 'show'])->whereNumber('record');
            Route::patch('/{record}', [VehicleRecordsController::class, 'update'])->whereNumber('record');
            Route::delete('/{record}', [VehicleRecordsController::class, 'destroy'])->whereNumber('record');
        });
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
