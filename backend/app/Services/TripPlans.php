<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Vehicle;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

final class TripPlans
{
    public function __construct(private readonly TripCalculator $calculator)
    {
    }

    public function summaries(Vehicle $vehicle): array
    {
        return DB::table('trip_plans')->where('vehicle_id', $vehicle->id)->orderByDesc('id')
            ->get(['id', 'snapshot->input->name as name', 'snapshot->total_eur as total_eur'])->all();
    }

    public function find(Vehicle $vehicle, string $trip): array
    {
        $row = $this->plan($vehicle, $trip)->firstOrFail();

        return ['id' => $row->id] + json_decode($row->snapshot, true, flags: JSON_THROW_ON_ERROR);
    }

    public function save(Vehicle $vehicle, array $input, ?string $trip = null): array
    {
        $plan = $trip === null ? null : $this->plan($vehicle, $trip);
        if ($plan !== null) {
            $plan->firstOrFail(['id']);
        }
        $estimate = $this->calculator->estimate($vehicle, $input);
        abort_unless(hash_equals($estimate['quote'], $input['quote']), 409);

        return DB::transaction(function () use ($vehicle, $estimate, $plan, $trip): array {
            $locked = Vehicle::query()->lockForUpdate()->findOrFail($vehicle->id);
            abort_if($locked->energy_type !== $estimate['energy_type'], 409);
            $values = ['snapshot' => json_encode($estimate, JSON_THROW_ON_ERROR), 'updated_at' => now()];
            if ($plan === null) {
                $id = DB::table('trip_plans')->insertGetId($values + ['vehicle_id' => $vehicle->id, 'created_at' => now()]);
            } else {
                $plan->lockForUpdate()->firstOrFail(['id']);
                $plan->update($values);
                $id = (int) $trip;
            }

            return ['id' => $id] + $estimate;
        }, 3);
    }

    public function delete(Vehicle $vehicle, string $trip): void
    {
        abort_if($this->plan($vehicle, $trip)->delete() === 0, 404);
    }

    private function plan(Vehicle $vehicle, string $trip): Builder
    {
        abort_if((string) (int) $trip !== $trip, 404);

        return DB::table('trip_plans')->where('vehicle_id', $vehicle->id)->where('id', (int) $trip);
    }
}
