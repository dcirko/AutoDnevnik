<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\User;
use App\Models\Vehicle;

final class VehiclePolicy
{
    public function access(User $user, Vehicle $vehicle): bool
    {
        return $user->is_active && $user->id === $vehicle->owner_id;
    }
}
