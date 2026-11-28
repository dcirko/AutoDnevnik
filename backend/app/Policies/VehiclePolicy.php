<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Auth\Access\Response;

final class VehiclePolicy
{
    public function access(User $user, Vehicle $vehicle): Response
    {
        return $user->is_active && $user->id === $vehicle->owner_id
            ? Response::allow() : Response::denyAsNotFound();
    }
}
