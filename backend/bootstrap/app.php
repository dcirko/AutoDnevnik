<?php

declare(strict_types=1);

use App\Http\Middleware\EnsureAccountAccess;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__ . '/../routes/api.php',
        apiPrefix: 'api/v1',
        then: function (): void {
            require __DIR__ . '/../routes/api-docs.php';

            Route::get('/', fn () => response()->json(
                ['data' => ['name' => 'AutoDnevnik API']],
                200,
                ['Cache-Control' => 'no-store']
            ));
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias(['account' => EnsureAccountAccess::class]);
        $middleware->prependToPriorityList(SubstituteBindings::class, PreventRequestForgery::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, EnsureAccountAccess::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn (Request $request): bool => true);
        $exceptions->render(fn (ValidationException $exception) => response()->json([
            'error' => [
                'code' => 'validation_failed',
                'message' => 'Provjeri označena polja.',
                'fields' => $exception->errors(),
            ],
        ], 422, ['Cache-Control' => 'no-store']));
        $exceptions->render(function (Throwable $exception) {
            $status = $exception instanceof HttpExceptionInterface ? $exception->getStatusCode() : 500;
            [$code, $message] = match ($status) {
                401 => ['unauthenticated', 'Prijavi se za pristup.'],
                403 => ['forbidden', 'Nemaš dopuštenje za ovu radnju.'],
                404 => ['not_found', 'Traženi resurs ne postoji.'],
                405 => ['method_not_allowed', 'Metoda nije dopuštena.'],
                409 => ['quote_changed', 'Izračun se promijenio. Ponovno izračunaj putovanje prije spremanja.'],
                419 => ['csrf_token_mismatch', 'Sesija obrasca je istekla. Pokušaj ponovno.'],
                429 => ['too_many_requests', 'Previše pokušaja prijave. Pokušaj ponovno za minutu.'],
                503 => ['service_unavailable', 'Usluga trenutačno nije dostupna.'],
                default => ['internal_error', 'Došlo je do pogreške pri obradi zahtjeva.'],
            };
            $headers = $exception instanceof HttpExceptionInterface ? $exception->getHeaders() : [];

            return response()->json(
                ['error' => ['code' => $code, 'message' => $message]],
                $status,
                array_merge($headers, ['Cache-Control' => 'no-store'])
            );
        });
    })->create();
