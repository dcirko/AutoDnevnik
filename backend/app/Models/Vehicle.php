<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class Vehicle extends Model
{
    public const ENERGY_TYPES = ['petrol', 'diesel', 'electricity'];

    public const PROFILE_FIELDS = [
        'name', 'make', 'model', 'production_year', 'energy_type', 'initial_odometer_km',
        'vin', 'license_plate', 'model_year', 'first_registration_date', 'generation', 'body_type',
        'body_type_other', 'production_country', 'engine_code', 'power_kw', 'displacement_cc',
        'emission_standard', 'emission_standard_other', 'transmission', 'transmission_other',
        'gear_count', 'drive_type',
    ];

    protected $fillable = ['owner_id', ...self::PROFILE_FIELDS];

    protected function casts(): array
    {
        return [
            'owner_id' => 'integer', 'production_year' => 'integer', 'model_year' => 'integer',
            'initial_odometer_km' => 'integer', 'power_kw' => 'float',
            'displacement_cc' => 'integer', 'gear_count' => 'integer',
        ];
    }
}
