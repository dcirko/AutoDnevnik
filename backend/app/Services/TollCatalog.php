<?php

declare(strict_types=1);

namespace App\Services;

use Brick\Math\BigDecimal;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

final class TollCatalog
{
    public const CATEGORIES = ['IA', 'I', 'II', 'III', 'IV'];
    private const SOURCE = 'https://www.hac.hr/api-tp/v1/toll-prices';

    public function current(): array
    {
        return Cache::remember('hac.catalog', 3600, function (): array {
            $token = config('services.hac.token');
            abort_if(blank($token) || !Cache::add('hac.request', true, 10), 503);

            $request = Http::acceptJson()->withToken($token)->withoutRedirecting()->connectTimeout(3)->timeout(8);
            $bundle = config('services.hac.ca_bundle');
            if (filled($bundle)) {
                abort_unless(is_string($bundle) && is_readable($bundle), 503);
                $request->withOptions(['verify' => $bundle]);
            }
            try {
                $response = $request->get(self::SOURCE);
            } catch (ConnectionException) {
                abort(503);
            }
            abort_unless($response->ok(), 503);
            $rows = $response->json('results');
            abort_unless(is_array($rows) && array_is_list($rows), 503);
            $sections = $this->sections($rows);
            abort_if($sections === [], 503);

            return ['source' => self::SOURCE, 'fetched_at' => now()->toIso8601String(), 'sections' => $sections];
        });
    }

    private function sections(array $rows): array
    {
        $sections = [];
        foreach ($rows as $row) {
            $section = [];
            foreach (['entry', 'exit', 'highway'] as $field) {
                if (!is_string($row[$field] ?? null) || trim($row[$field]) === '') {
                    continue 2;
                }
                $section[$field] = trim($row[$field]);
            }
            $key = json_encode($section, JSON_THROW_ON_ERROR);
            $sections[$key] ??= $section + ['prices' => []];
            foreach (self::CATEGORIES as $category) {
                $price = $row['prices']['EUR']['category_' . $category] ?? null;
                if ((!is_scalar($price) || is_bool($price)) || !preg_match('/^\d{1,7}(\.\d{1,2})?$/D', (string) $price)) {
                    continue;
                }
                $amount = (string) BigDecimal::of((string) $price)->toScale(2);
                $previous = $sections[$key]['prices'];
                $sections[$key]['prices'][$category] = array_key_exists($category, $previous)
                    && $previous[$category] !== $amount ? null : $amount;
            }
        }

        $available = [];
        foreach ($sections as $section) {
            $section['prices'] = array_filter($section['prices'], fn ($price) => $price !== null);
            if ($section['prices'] !== []) {
                $available[] = $section;
            }
        }

        return $available;
    }
}
