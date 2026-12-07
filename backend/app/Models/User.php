<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class User extends Authenticatable
{
    protected $authPasswordName = 'password_hash';

    protected $hidden = ['password_hash', 'session_version'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'session_version' => 'integer'];
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }
}
