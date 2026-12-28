<?php

declare(strict_types=1);

namespace App\Models;

enum VehicleRecordKind: string
{
    case Services = 'services';
    case Energy = 'energy';
    case Expenses = 'expenses';

    public const FUEL_GRADES = [
        'petrol' => ['eurosuper_95', 'eurosuper_95_premium', 'eurosuper_98', 'eurosuper_100', 'lpg'],
        'diesel' => ['eurodiesel', 'eurodiesel_premium', 'eurodiesel_arctic', 'blue_diesel', 'hvo100'],
        'electricity' => [],
    ];

    public const EXPENSE_CATEGORIES = ['registration', 'insurance', 'parking', 'toll', 'equipment', 'adblue', 'other'];

    public function table(): string
    {
        return match ($this) {
            self::Services => 'service_entries',
            self::Energy => 'energy_entries',
            self::Expenses => 'expenses',
        };
    }

    public function columns(): array
    {
        return ['id', 'occurred_on', 'odometer_km', 'amount_eur', ...match ($this) {
            self::Services => ['description', 'workshop'],
            self::Energy => ['energy_type', 'fuel_grade', 'quantity', 'is_full_tank', 'note'],
            self::Expenses => ['category', 'description'],
        }];
    }
}
