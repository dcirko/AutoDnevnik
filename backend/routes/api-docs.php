<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

Route::get('/api-docs/{file?}', function (string $file = 'index.html'): BinaryFileResponse {
    abort_unless(app()->environment('local'), 404);

    $files = [
        'index.html' => [resource_path('api-docs/index.html'), 'text/html; charset=utf-8'],
        'swagger.js' => [resource_path('api-docs/swagger.js'), 'text/javascript; charset=utf-8'],
        'openapi.yaml' => [resource_path('api-docs/openapi.yaml'), 'application/yaml'],
        'swagger-ui.css' => [base_path('vendor/swagger-api/swagger-ui/dist/swagger-ui.css'), 'text/css; charset=utf-8'],
        'swagger-ui-bundle.js' => [base_path('vendor/swagger-api/swagger-ui/dist/swagger-ui-bundle.js'), 'text/javascript; charset=utf-8'],
    ];

    abort_unless(isset($files[$file]), 404);
    [$path, $contentType] = $files[$file];
    abort_unless(is_file($path), 404);

    return response()->file($path, [
        'Content-Type' => $contentType,
        'Cache-Control' => 'no-store',
        'X-Content-Type-Options' => 'nosniff',
    ])->setPrivate();
});
