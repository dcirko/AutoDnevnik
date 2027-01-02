<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class AdminUsers
{
    public function page(?string $search, int $page, ?string $role, ?bool $active, string $sort): LengthAwarePaginator
    {
        $users = User::query()->with('role')->select(['id', 'name', 'email', 'role_id', 'is_active']);
        if ($search !== null) {
            $pattern = '%' . strtr($search, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
            $users->where(fn (Builder $query) => $query
                ->whereRaw("name LIKE ? ESCAPE '!'", [$pattern])
                ->orWhereRaw("email LIKE ? ESCAPE '!'", [$pattern]));
        }

        if ($role !== null) {
            $users->whereHas('role', fn (Builder $query) => $query->where('code', $role));
        }
        if ($active !== null) {
            $users->where('is_active', $active);
        }

        if ($sort === 'name_asc' || $sort === 'name_desc') {
            $users->orderBy('name', $sort === 'name_asc' ? 'asc' : 'desc');
        }

        return $users->orderBy('id', $sort === 'newest' ? 'desc' : 'asc')->paginate(20, page: $page);
    }

    public function update(User $administrator, User $target, ?string $role, ?bool $active): User
    {
        return DB::transaction(function () use ($administrator, $target, $role, $active): User {
            $adminRole = Role::query()->where('code', 'admin')->lockForUpdate()->firstOrFail();
            $actor = User::query()->lockForUpdate()->findOrFail($administrator->id);
            abort_unless($actor->is_active && $actor->role_id === $adminRole->id
                && $actor->session_version === $administrator->session_version, 403);

            if ($actor->is($target)) {
                $errors = [];
                if ($role !== null && $role !== 'admin') {
                    $errors['role'] = 'Ne možeš promijeniti vlastitu ulogu.';
                }
                if ($active === false) {
                    $errors['is_active'] = 'Ne možeš deaktivirati vlastiti račun.';
                }
                if ($errors !== []) {
                    throw ValidationException::withMessages($errors);
                }

                return $actor->load('role');
            }

            $account = User::query()->lockForUpdate()->findOrFail($target->id);
            $roleId = $role === null ? $account->role_id : Role::query()->where('code', $role)->firstOrFail()->id;
            $isActive = $active ?? $account->is_active;
            if ($account->is_active && !$isActive) {
                $account->session_version++;
            }
            $account->role_id = $roleId;
            $account->is_active = $isActive;
            $account->save();

            return $account->load('role');
        }, 3);
    }
}
