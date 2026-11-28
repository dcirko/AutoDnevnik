<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class Vehicle extends Model
{
    public const ENERGY_TYPES = ['petrol', 'diesel', 'electricity'];

    protected $fillable = [
        'owner_id', 'name', 'make', 'model', 'model_year', 'energy_type',
        'initial_odometer_km', 'vin', 'license_plate',
    ];

    protected function casts(): array
    {
        return ['owner_id' => 'integer', 'model_year' => 'integer', 'initial_odometer_km' => 'integer'];
    }
}
