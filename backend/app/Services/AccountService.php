<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

final class AccountService
{
    public function updateProfile(User $user, string $name, string $email): void
    {
        $user->name = $name;
        $user->email = $email;

        $user->save();
    }

    public function changePassword(User $user, string $currentPassword, string $newPassword): int
    {
        return DB::transaction(function () use ($user, $currentPassword, $newPassword): int {
            $lockedAccount = User::query()->lockForUpdate()->findOrFail($user->id);
            abort_unless($lockedAccount->is_active && $lockedAccount->session_version === $user->session_version, 401);
            if (!Hash::check($currentPassword, $lockedAccount->getAuthPassword())) {
                throw ValidationException::withMessages(['current_password' => ['Trenutačna lozinka nije ispravna.']]);
            }

            $lockedAccount->password_hash = Hash::make($newPassword);
            $lockedAccount->session_version++;
            $lockedAccount->save();

            return $lockedAccount->session_version;
        });
    }
}
