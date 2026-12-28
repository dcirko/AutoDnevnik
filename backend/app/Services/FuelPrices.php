<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\VehicleRecordKind;
use DateTimeImmutable;
use ErrorException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

final class FuelPrices
{
    private const SOURCE = 'https://webservis.mzoe-gor.hr/data.gz';

    public function forEnergy(string $energy): array
    {
        $catalog = Cache::remember('fuel.catalog', 600, fn () => $this->download());
        $grades = VehicleRecordKind::FUEL_GRADES[$energy];
        $catalog['offers'] = array_values(array_filter(
            $catalog['offers'],
            fn (array $offer) => in_array($offer['fuel_grade'], $grades, true)
        ));

        return $catalog;
    }

    private function download(): array
    {
        abort_unless(Cache::add('fuel.request', true, 10), 503);
        $request = Http::withoutRedirecting()->connectTimeout(3)->timeout(8);
        $bundle = config('services.fuel_prices.ca_bundle');
        if (filled($bundle)) {
            abort_unless(is_string($bundle) && is_readable($bundle), 503);
            $request->withOptions(['verify' => $bundle]);
        }
        try {
            $response = $request->get(self::SOURCE);
            abort_unless($response->ok() && str_starts_with($response->body(), "\x1f\x8b"), 503);
            $json = gzdecode($response->body(), 16 * 1024 * 1024);
        } catch (ConnectionException | ErrorException) {
            abort(503);
        }
        $updated = DateTimeImmutable::createFromFormat(DATE_RFC7231, $response->header('Last-Modified'), new \DateTimeZone('UTC'));
        abort_if(!$updated || $updated < now()->subDay() || $updated > now()->addMinutes(5), 503);
        $data = json_decode($json ?: '', true);
        abort_unless(is_array($data['gorivos'] ?? null) && is_array($data['postajas'] ?? null), 503);

        $products = [];
        foreach ($data['gorivos'] as $fuel) {
            $name = $fuel['naziv'] ?? null;
            if (!is_int($fuel['id'] ?? null) || !is_string($name) || trim($name) === '') {
                continue;
            }
            $grade = $this->grade($fuel['vrsta_goriva_id'] ?? null, $name);
            if ($grade !== null) {
                $products[$fuel['id']] = ['product' => trim($name), 'fuel_grade' => $grade];
            }
        }

        $operators = [];
        foreach (is_array($data['obvezniks'] ?? null) ? $data['obvezniks'] : [] as $operator) {
            if (is_int($operator['id'] ?? null) && is_string($operator['naziv'] ?? null)) {
                $operators[$operator['id']] = trim($operator['naziv']);
            }
        }
        $offers = [];
        foreach ($data['postajas'] as $station) {
            if (!is_array($station['cjenici'] ?? null)) {
                continue;
            }
            $location = [];
            foreach (['mjesto', 'naziv', 'adresa'] as $key) {
                if (!is_string($station[$key] ?? null) || trim($station[$key]) === '') {
                    continue 2;
                }
                $location[] = trim($station[$key]);
            }
            $operatorId = $station['obveznik_id'] ?? null;
            if (is_int($operatorId) && !empty($operators[$operatorId])
                && strcasecmp($operators[$operatorId], $location[1]) !== 0) {
                array_splice($location, 1, 0, [$operators[$operatorId]]);
            }
            foreach ($station['cjenici'] as $item) {
                $id = $item['gorivo_id'] ?? null;
                $price = $item['cijena'] ?? null;
                if (!is_int($id) || !isset($products[$id]) || !is_numeric($price) || $price <= 0
                    || !preg_match('/^\d{1,4}(\.\d{1,3})?$/D', (string) $price)) {
                    continue;
                }
                $offers[] = $products[$id] + [
                    'station' => implode(' · ', $location),
                    'price_eur' => number_format((float) $price, 3, '.', ''),
                ];
            }
        }
        abort_if($offers === [], 503);

        return ['updated_at' => $updated->format(DATE_ATOM), 'offers' => $offers];
    }

    private function grade(mixed $type, string $name): ?string
    {
        $premium = preg_match('/premium|v-power/i', $name);
        return match ($type) {
            1, 2 => $premium ? 'eurosuper_95_premium' : 'eurosuper_95',
            5, 6 => 'eurosuper_100',
            7, 8 => match (true) {
                (bool) preg_match('/arctic|arktik/i', $name) => 'eurodiesel_arctic',
                (bool) $premium => 'eurodiesel_premium',
                default => 'eurodiesel',
            },
            9 => 'lpg',
            11 => 'blue_diesel',
            13 => preg_match('/hvo\s*100/i', $name) ? 'hvo100' : null,
            default => null,
        };
    }
}
