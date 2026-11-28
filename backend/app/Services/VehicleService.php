<?php

declare(strict_types=1);

namespace App\Services;

use App\Http\Requests\VehicleRequest;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class VehicleService
{
    public function create(User $owner, array $attributes): Vehicle
    {
        return $this->save(new Vehicle(['owner_id' => $owner->id]), $attributes);
    }

    public function update(Vehicle $vehicle, array $attributes): Vehicle
    {
        return DB::transaction(function () use ($vehicle, $attributes): Vehicle {
            $locked = Vehicle::query()->lockForUpdate()->findOrFail($vehicle->id);
            if (
                isset($attributes['energy_type']) && $attributes['energy_type'] !== $locked->energy_type
                && DB::table('energy_entries')->where('vehicle_id', $locked->id)->exists()
            ) {
                throw ValidationException::withMessages([
                    'energy_type' => ['Vozilo već ima zapise točenja ili punjenja.'],
                ]);
            }

            return $this->save($locked, $attributes);
        }, 3);
    }

    public function delete(Vehicle $vehicle): void
    {
        DB::transaction(function () use ($vehicle): void {
            $locked = Vehicle::query()->lockForUpdate()->findOrFail($vehicle->id);
            DB::table('energy_entries')->where('vehicle_id', $locked->id)->delete();
            $locked->delete();
        }, 3);
    }

    private function save(Vehicle $vehicle, array $attributes): Vehicle
    {
        try {
            $vehicle->fill($attributes)->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['vin' => [VehicleRequest::VIN_TAKEN]]);
        }

        return $vehicle;
    }
}
