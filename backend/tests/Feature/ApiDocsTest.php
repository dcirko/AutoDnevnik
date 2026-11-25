<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

final class ApiDocsTest extends TestCase
{
    public function testSwaggerUiAndItsAssetsAreAvailableLocally(): void
    {
        $this->app->instance('env', 'local');

        $this->get('/api-docs')->assertOk()
            ->assertHeader('Content-Type', 'text/html; charset=utf-8')
            ->assertHeader('Cache-Control', 'no-store, private');
        $this->get('/api-docs/openapi.yaml')->assertOk()->assertHeader('Content-Type', 'application/yaml');
        $this->get('/api-docs/swagger.js')->assertOk()->assertHeader('Content-Type', 'text/javascript; charset=utf-8');
        $this->get('/api-docs/swagger-ui-bundle.js')->assertOk()->assertHeader('Content-Type', 'text/javascript; charset=utf-8');
        $this->get('/api-docs/swagger-ui.css')->assertOk()->assertHeader('Content-Type', 'text/css; charset=utf-8');
        $this->get('/api-docs/composer.json')->assertNotFound();
    }

    public function testSwaggerUiAndItsAssetsAreUnavailableInProduction(): void
    {
        $this->app->instance('env', 'production');

        $this->get('/api-docs')->assertNotFound();
        $this->get('/api-docs/openapi.yaml')->assertNotFound();
        $this->get('/api-docs/swagger.js')->assertNotFound();
        $this->get('/api-docs/swagger-ui-bundle.js')->assertNotFound();
        $this->get('/api-docs/swagger-ui.css')->assertNotFound();
    }
}
