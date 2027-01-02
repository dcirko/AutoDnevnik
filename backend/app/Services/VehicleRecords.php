<?php

declare(strict_types=1);

/*
 * Sažetak zbraja servise, energiju i dodatne troškove zasebno kako bi svaki zapis ušao u ukupni iznos jednom.
 * Trenutačna kilometraža najveća je od početne i svih zabilježenih, pa redoslijed unosa nije važan.
 */

namespace App\Services;

use App\Models\Vehicle;
use App\Models\VehicleRecordKind;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;

final class VehicleRecords
{
    public function page(Vehicle $vehicle, VehicleRecordKind $kind, array $filters): array
    {
        $query = $this->forVehicle($vehicle, $kind);
        if (isset($filters['q'])) {
            $pattern = '%' . strtr($filters['q'], ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
            $query->where(function (Builder $search) use ($kind, $pattern): void {
                if ($kind === VehicleRecordKind::Energy) {
                    $search->whereRaw("note LIKE ? ESCAPE '!'", [$pattern]);
                } else {
                    $search->whereRaw("description LIKE ? ESCAPE '!'", [$pattern]);
                    if ($kind === VehicleRecordKind::Services) {
                        $search->orWhereRaw("workshop LIKE ? ESCAPE '!'", [$pattern]);
                    }
                }
            });
        }
        if (isset($filters['from'])) {
            $query->where('occurred_on', '>=', $filters['from']);
        }
        if (isset($filters['to'])) {
            $query->where('occurred_on', '<=', $filters['to']);
        }
        foreach (['category', 'fuel_grade'] as $field) {
            if (isset($filters[$field])) {
                $query->where($field, $filters[$field]);
            }
        }

        $sort = $filters['sort'] ?? 'newest';
        if ($sort === 'amount_asc' || $sort === 'amount_desc') {
            $query->orderBy('amount_eur', $sort === 'amount_asc' ? 'asc' : 'desc');
        }
        $direction = $sort === 'oldest' ? 'asc' : 'desc';
        $records = $query->orderBy('occurred_on', $direction)->orderBy('id', $direction)
            ->paginate(20, $kind->columns(), page: (int) ($filters['page'] ?? 1));

        return [
            'data' => $records->getCollection()->map(fn (stdClass $row) => $this->serialize($kind, $row)),
            'meta' => [
                'page' => $records->currentPage(),
                'last_page' => $records->lastPage(),
                'per_page' => $records->perPage(),
                'total' => $records->total(),
            ],
        ];
    }

    public function find(Vehicle $vehicle, VehicleRecordKind $kind, string $record): array
    {
        $this->ensureRecordId($record);
        $row = $this->forVehicle($vehicle, $kind)->find((int) $record, $kind->columns());
        abort_if($row === null, 404);

        return $this->serialize($kind, $row);
    }

    public function create(Vehicle $vehicle, VehicleRecordKind $kind, array $attributes): array
    {
        return DB::transaction(function () use ($vehicle, $kind, $attributes): array {
            $locked = Vehicle::query()->lockForUpdate()->findOrFail($vehicle->id);
            if ($kind === VehicleRecordKind::Energy) {
                $this->validateEnergy($locked, $attributes);
                $attributes['energy_type'] = $locked->energy_type;
            }
            $id = $this->forVehicle($locked, $kind)->insertGetId($attributes + ['vehicle_id' => $locked->id]);

            return $this->find($locked, $kind, (string) $id);
        }, 3);
    }

    public function update(Vehicle $vehicle, VehicleRecordKind $kind, string $record, array $attributes): array
    {
        return DB::transaction(function () use ($vehicle, $kind, $record, $attributes): array {
            $locked = Vehicle::query()->lockForUpdate()->findOrFail($vehicle->id);
            $current = $this->find($locked, $kind, $record);
            if ($kind === VehicleRecordKind::Energy) {
                $this->validateEnergy($locked, array_replace($current, $attributes));
            }
            if ($attributes !== []) {
                $this->forVehicle($locked, $kind)->where('id', (int) $record)->update($attributes);
            }

            return $attributes === [] ? $current : $this->find($locked, $kind, $record);
        }, 3);
    }

    public function delete(Vehicle $vehicle, VehicleRecordKind $kind, string $record): void
    {
        $this->ensureRecordId($record);
        DB::transaction(function () use ($vehicle, $kind, $record): void {
            $locked = Vehicle::query()->lockForUpdate()->findOrFail($vehicle->id);
            abort_if($this->forVehicle($locked, $kind)->where('id', (int) $record)->delete() === 0, 404);
        }, 3);
    }

    public function summary(Vehicle $vehicle): array
    {
        $totals = $this->totals($vehicle, '1000-01-01', '9999-12-31');

        return ['current_odometer_km' => $totals['current_odometer_km'], 'total_cost_eur' => $totals['total_cost_eur']];
    }

    public function dashboard(Vehicle $vehicle, array $period): array
    {
        $from = $period['from'] ?? '1000-01-01';
        $to = $period['to'] ?? '9999-12-31';
        $energy = $this->forVehicle($vehicle, VehicleRecordKind::Energy)->whereBetween('occurred_on', [$from, $to]);
        $electric = $vehicle->energy_type === 'electricity';

        $history = !empty($period['history']);
        $points = $history ? [] : null;
        $totals = $this->totals($vehicle, $from, $to) + [
            'charged_kwh' => $electric ? ($energy->sum('quantity') ?: '0.000') : null,
            'litres_per_100_km' => $electric ? null : $this->consumption($energy, $points),
        ];
        if (!$history) {
            return $totals;
        }

        return $totals + [
            'monthly' => $this->monthly($vehicle, $from, $to),
            'consumption' => $points,
            'recent' => $this->recent($vehicle),
        ];
    }

    private function monthly(Vehicle $vehicle, string $from, string $to): array
    {
        $months = [];
        foreach (VehicleRecordKind::cases() as $kind) {
            $rows = $this->forVehicle($vehicle, $kind)->whereBetween('occurred_on', [$from, $to])
                ->selectRaw("DATE_FORMAT(occurred_on, '%Y-%m') AS month, SUM(amount_eur) AS amount")
                ->groupBy('month')->get();
            foreach ($rows as $row) {
                $months[$row->month] ??= [
                    'month' => $row->month, 'services_eur' => '0.00', 'energy_eur' => '0.00', 'expenses_eur' => '0.00',
                ];
                $months[$row->month][$kind->value . '_eur'] = $row->amount;
            }
        }
        ksort($months);

        return array_values($months);
    }

    private function recent(Vehicle $vehicle): array
    {
        $items = [];
        foreach (VehicleRecordKind::cases() as $kind) {
            $rows = $this->forVehicle($vehicle, $kind)->orderByDesc('occurred_on')->orderByDesc('id')
                ->limit(5)->get($kind->columns());
            foreach ($rows as $row) {
                $items[] = [
                    'kind' => $kind->value, 'occurred_on' => $row->occurred_on, 'amount_eur' => $row->amount_eur,
                    'description' => $row->description ?? ($row->energy_type === 'electricity' ? 'Punjenje' : 'Točenje goriva'),
                ];
            }
        }
        usort($items, fn ($a, $b) => $b['occurred_on'] <=> $a['occurred_on']);

        return array_slice($items, 0, 5);
    }

    private function totals(Vehicle $vehicle, string $from, string $to): array
    {
        $sources = DB::table('vehicles')->where('id', $vehicle->id)
            ->selectRaw('initial_odometer_km AS odometer_km, 0 AS amount_eur, NULL AS kind');
        foreach (VehicleRecordKind::cases() as $kind) {
            $sources->unionAll($this->forVehicle($vehicle, $kind)
                ->selectRaw(
                    'MAX(odometer_km), SUM(CASE WHEN occurred_on BETWEEN ? AND ? THEN amount_eur ELSE 0 END), ?',
                    [$from, $to, $kind->value]
                ));
        }
        $query = DB::query()->fromSub($sources, 'records')
            ->selectRaw('MAX(odometer_km) AS current_odometer_km, SUM(amount_eur) AS total_cost_eur');
        foreach (VehicleRecordKind::cases() as $kind) {
            $query->selectRaw("SUM(CASE WHEN kind = ? THEN amount_eur ELSE 0 END) AS {$kind->value}_eur", [$kind->value]);
        }
        $totals = $query->first();
        abort_if($totals->current_odometer_km === null, 404);

        return (array) $totals;
    }

    private function consumption(Builder $energy, ?array &$points): ?float
    {
        $entries = $energy->select('occurred_on', 'odometer_km', 'quantity', 'is_full_tank', 'fuel_grade')
            ->orderBy('occurred_on')->orderBy('odometer_km')->orderBy('id')->cursor();
        $start = null;
        $previous = null;
        $intervalStart = null;
        $intervalLitres = 0.0;
        $litres = 0.0;
        $average = null;
        $lpg = null;
        foreach ($entries as $entry) {
            $usesLpg = $entry->fuel_grade === 'lpg';
            if ($lpg !== null && $lpg !== $usesLpg) {
                $points = [];
                return null;
            }
            $lpg = $usesLpg;
            $km = $entry->odometer_km;
            if ($start === null) {
                if ($entry->is_full_tank) {
                    $intervalStart = $start = $previous = $km;
                }
                continue;
            }
            if ($km < $previous) {
                $points = [];
                return null;
            }
            $previous = $km;
            $litres += (float) $entry->quantity;
            $intervalLitres += (float) $entry->quantity;
            if ($points !== null && $entry->is_full_tank && $km > $intervalStart) {
                $points[] = [
                    'date' => $entry->occurred_on,
                    'litres_per_100_km' => round($intervalLitres * 100 / ($km - $intervalStart), 2),
                ];
                $intervalStart = $km;
                $intervalLitres = 0.0;
            }
            if ($entry->is_full_tank && $km > $start) {
                $average = round($litres * 100 / ($km - $start), 2);
            }
        }

        return $average;
    }

    private function forVehicle(Vehicle $vehicle, VehicleRecordKind $kind): Builder
    {
        return DB::table($kind->table())->where('vehicle_id', $vehicle->id);
    }

    private function ensureRecordId(string $record): void
    {
        abort_if(filter_var($record, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) === false, 404);
    }

    private function serialize(VehicleRecordKind $kind, stdClass $row): array
    {
        $record = (array) $row;
        if ($kind === VehicleRecordKind::Energy) {
            $record['is_full_tank'] = $row->is_full_tank === null ? null : (bool) $row->is_full_tank;
            $record['unit'] = $row->energy_type === 'electricity' ? 'kWh' : 'l';
        }

        return $record;
    }

    private function validateEnergy(Vehicle $vehicle, array $entry): void
    {
        $fullTank = $entry['is_full_tank'] ?? null;
        if (isset($entry['fuel_grade']) && !in_array($entry['fuel_grade'], VehicleRecordKind::FUEL_GRADES[$vehicle->energy_type], true)) {
            throw ValidationException::withMessages([
                'fuel_grade' => ['Odaberi vrstu goriva koja odgovara pogonu vozila.'],
            ]);
        }
        $electric = $vehicle->energy_type === 'electricity';
        if ($electric !== ($fullTank === null)) {
            throw ValidationException::withMessages([
                'is_full_tank' => [$electric ? 'Električno punjenje nema oznaku punog spremnika.' : 'Označi je li spremnik bio pun.'],
            ]);
        }
    }
}
