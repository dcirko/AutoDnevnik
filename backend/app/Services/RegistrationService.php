<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

final class RegistrationService
{
    public function register(string $name, string $email, string $password): int
    {
        $roleId = DB::table('roles')->where('code', 'user')->value('id');
        if ($roleId === null) {
            throw new RuntimeException('Missing registration role.');
        }

        return DB::table('users')->insertGetId([
            'role_id' => $roleId,
            'name' => $name,
            'email' => $email,
            'password_hash' => Hash::make($password),
        ]);
    }
}
