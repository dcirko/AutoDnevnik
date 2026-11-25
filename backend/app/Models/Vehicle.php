<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class Vehicle extends Model
{
    protected $fillable = ['owner_id'];

    protected function casts(): array
    {
        return ['owner_id' => 'integer'];
    }
}
