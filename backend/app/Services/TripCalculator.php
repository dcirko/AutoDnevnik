<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Vehicle;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use Illuminate\Validation\ValidationException;

final class TripCalculator
{
    public function __construct(private readonly TollCatalog $catalog)
    {
    }

    public function estimate(Vehicle $vehicle, array $input): array
    {
        unset($input['quote']);
        $estimate = ['input' => $input, 'energy_type' => $vehicle->energy_type];
        $quantity = $energy = $tolls = $extras = BigDecimal::of('0.00');
        $catalog = null;

        foreach (['outbound', 'return'] as $direction) {
            if (!isset($input[$direction])) {
                continue;
            }
            $leg = $input[$direction];
            $units = BigDecimal::of($leg['km'])->multipliedBy($input['consumption'])->withPointMovedLeft(2);
            $cost = $units->multipliedBy($input['unit_price_eur'])->toScale(2, RoundingMode::HalfUp);
            $prices = [];
            $subtotal = BigDecimal::of('0.00');
            foreach ($leg['tolls'] as $index => $section) {
                if (isset($section['amount_eur'])) {
                    $price = BigDecimal::of($section['amount_eur'])->toScale(2);
                } else {
                    if (!isset($input['category'])) {
                        throw ValidationException::withMessages(['category' => 'Odaberi skupinu vozila za HAC.']);
                    }
                    $catalog ??= $this->catalog->current();
                    $price = $this->price($catalog['sections'], $section, $input['category'], "$direction.tolls.$index");
                }
                $prices[] = (string) $price;
                $subtotal = $subtotal->plus($price);
            }
            $estimate[$direction] = [
                'quantity' => (string) $units->toScale(2, RoundingMode::HalfUp),
                'energy_eur' => (string) $cost,
                'toll_prices_eur' => $prices,
                'tolls_eur' => (string) $subtotal,
                'total_eur' => (string) $cost->plus($subtotal),
            ];
            $quantity = $quantity->plus($units);
            $energy = $energy->plus($cost);
            $tolls = $tolls->plus($subtotal);
        }
        foreach ($input['extras'] as $item) {
            $extras = $extras->plus($item['amount_eur']);
        }
        if ($catalog !== null) {
            $estimate['source'] = $catalog['source'];
            $estimate['fetched_at'] = $catalog['fetched_at'];
        }
        $estimate += [
            'quantity' => (string) $quantity->toScale(2, RoundingMode::HalfUp),
            'energy_eur' => (string) $energy,
            'tolls_eur' => (string) $tolls,
            'extras_eur' => (string) $extras,
            'total_eur' => (string) $energy->plus($tolls)->plus($extras),
        ];
        $estimate['quote'] = hash('sha256', json_encode($estimate, JSON_THROW_ON_ERROR));

        return $estimate;
    }

    private function price(array $sections, array $selected, string $category, string $field): BigDecimal
    {
        foreach ($sections as $section) {
            if ($section['entry'] === $selected['entry'] && $section['exit'] === $selected['exit']
                && $section['highway'] === $selected['highway'] && isset($section['prices'][$category])
            ) {
                return BigDecimal::of($section['prices'][$category]);
            }
        }

        throw ValidationException::withMessages([
            $field => 'Cijena dionice nije dostupna. Provjeri cjenik ili unesi cestarinu ručno.',
        ]);
    }
}
