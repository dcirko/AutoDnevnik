<?php

declare(strict_types=1);

$baseUrl = rtrim(getenv('TEST_BASE_URL') ?: 'http://localhost', '/');
$checks = [
    ['GET', '/', 200],
    ['GET', '/api/v1/health', 200],
    ['HEAD', '/api/v1/health', 200],
    ['POST', '/api/v1/health', 405],
    ['GET', '/api/v1/articles', 200],
    ['GET', '/api/v1/articles?page=0', 422],
    ['GET', '/api/v1/articles/0', 404],
    ['GET', '/api/v1/articles/0/image', 404],
    ['GET', '/api/v1/categories', 200],
    ['GET', '/api/v1/cms/articles', 401],
    ['GET', '/api/v1/cms/articles/1', 401],
    ['POST', '/api/v1/cms/articles', 419],
    ['PATCH', '/api/v1/cms/articles/1', 419],
    ['PUT', '/api/v1/cms/articles/1/publication', 419],
    ['GET', '/api/v1/cms/articles/1/image', 401],
    ['POST', '/api/v1/cms/articles/1/image', 419],
    ['DELETE', '/api/v1/cms/articles/1/image', 419],
    ['DELETE', '/api/v1/cms/articles/1', 419],
    ['GET', '/api/v1/admin/categories', 401],
    ['POST', '/api/v1/admin/categories', 419],
    ['PATCH', '/api/v1/admin/categories/1', 419],
    ['DELETE', '/api/v1/admin/categories/1', 419],
    ['GET', '/api/v1/admin/users', 401],
    ['PATCH', '/api/v1/admin/users/1', 419],
    ['GET', '/api/v1/auth/csrf', 204],
    ['POST', '/api/v1/auth/register', 419],
    ['POST', '/api/v1/auth/login', 419],
    ['GET', '/api/v1/auth/me', 401],
    ['PATCH', '/api/v1/auth/me', 419],
    ['PATCH', '/api/v1/auth/password', 419],
    ['POST', '/api/v1/auth/logout', 419],
    ['GET', '/api/v1/vehicles', 401],
    ['GET', '/api/v1/vehicles/1', 401],
    ['POST', '/api/v1/vehicles', 419],
    ['PATCH', '/api/v1/vehicles/1', 419],
    ['DELETE', '/api/v1/vehicles/1', 419],
    ['GET', '/api/v1/vehicles/1/dashboard', 401],
    ['GET', '/api/v1/vehicles/1/photo', 401],
    ['POST', '/api/v1/vehicles/1/photo', 419],
    ['DELETE', '/api/v1/vehicles/1/photo', 419],
    ['GET', '/api/v1/vehicles/1/tolls', 401],
    ['GET', '/api/v1/vehicles/1/fuel-prices', 401],
    ['GET', '/api/v1/vehicles/1/trips', 401],
    ['GET', '/api/v1/vehicles/1/trips/1', 401],
    ['POST', '/api/v1/vehicles/1/trips/estimate', 419],
    ['POST', '/api/v1/vehicles/1/trips', 419],
    ['PUT', '/api/v1/vehicles/1/trips/1', 419],
    ['DELETE', '/api/v1/vehicles/1/trips/1', 419],
    ['POST', '/api/v1/vehicles/vin-lookup', 404],
    ['POST', '/api/v1/vehicles/1/reminders', 419],
    ['PUT', '/api/v1/vehicles/1/reminders/1', 419],
    ['DELETE', '/api/v1/vehicles/1/reminders/1', 419],
    ['GET', '/api/v1/vehicles/1/attachments/expenses/1', 401],
    ['GET', '/api/v1/vehicles/1/attachments/expenses/1/1', 401],
    ['POST', '/api/v1/vehicles/1/attachments/expenses/1', 419],
    ['DELETE', '/api/v1/vehicles/1/attachments/expenses/1/1', 419],
    ['GET', '/api/v1/vehicles/1/records-summary', 401],
    ['GET', '/api/v1/vehicles/1/records/services', 401],
    ['GET', '/api/v1/vehicles/1/records/services/1', 401],
    ['POST', '/api/v1/vehicles/1/records/services', 419],
    ['PATCH', '/api/v1/vehicles/1/records/services/1', 419],
    ['DELETE', '/api/v1/vehicles/1/records/services/1', 419],
    ['GET', '/api/v1/not-found', 404],
    ['GET', '/.env', 403],
    ['GET', '/docs/PROJECT.md', 404],
    ['GET', '/storage/demo-accounts.json', 404],
    ['GET', '/bin/database-seed.php', 404],
    ['GET', '/database/seeders/DatabaseSeeder.php', 404],
];

try {
    foreach ($checks as [$method, $path, $expected]) {
        $curl = curl_init($baseUrl . $path);
        curl_setopt_array($curl, [
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => true,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_TIMEOUT => 10,
        ]);
        $response = curl_exec($curl);
        if ($response === false) {
            throw new RuntimeException('HTTP provjera nije mogla pristupiti web servisu.');
        }
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        $headerSize = curl_getinfo($curl, CURLINFO_HEADER_SIZE);
        $headers = substr($response, 0, $headerSize);
        $body = substr($response, $headerSize);
        curl_close($curl);
        if ($status !== $expected) {
            throw new RuntimeException("$method $path: očekivano $expected, dobiveno $status.");
        }
        if ($method === 'HEAD' && $body !== '') {
            throw new RuntimeException('HEAD odgovor ne smije sadržavati tijelo.');
        }
        if ($expected === 204 && ($body !== ''
            || !preg_match('/^Set-Cookie: XSRF-TOKEN=/mi', $headers)
            || !preg_match('/^Set-Cookie: autodnevnik_session=.*; httponly/im', $headers))) {
            throw new RuntimeException('CSRF ruta mora postaviti oba kolačića i vratiti prazan odgovor.');
        }
        if ((str_starts_with($path, '/api/') || $path === '/') && $method !== 'HEAD' && $expected !== 204) {
            $json = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
            if (!preg_match('/^Content-Type: application\/json/mi', $headers)) {
                throw new RuntimeException('API ne vraća JSON Content-Type.');
            }
            if ($path === '/api/v1/health' && $expected === 200 && ($json['data']['status'] ?? null) !== 'ok') {
                throw new RuntimeException('Nevaljan health odgovor.');
            }
            if ($expected >= 400 && !isset($json['error']['code'], $json['error']['message'])) {
                throw new RuntimeException('Nevaljan oblik API pogreške.');
            }
            if ($expected === 419 && $json['error']['code'] !== 'csrf_token_mismatch') {
                throw new RuntimeException('Nevaljan odgovor na zahtjev bez CSRF tokena.');
            }
            if (preg_match('/SQLSTATE|mysql:host|DB_PASSWORD|\/var\/www/', $body)) {
                throw new RuntimeException('API odgovor otkriva interne podatke.');
            }
        }
        if ($expected === 405 && !preg_match('/^Allow: GET, HEAD\r?$/mi', $headers)) {
            throw new RuntimeException('Odgovor 405 nema Allow zaglavlje.');
        }
        echo "OK: $method $path => $status\n";
    }
    echo count($checks), " HTTP provjera uspješno.\n";
} catch (Throwable $exception) {
    fwrite(STDERR, $exception->getMessage() . PHP_EOL);
    exit(1);
}
