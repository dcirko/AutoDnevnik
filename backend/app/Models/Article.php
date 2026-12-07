<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class Article extends Model
{
    protected $fillable = ['category_id', 'title', 'summary', 'content_html'];

    protected function casts(): array
    {
        return ['published_at' => 'immutable_datetime'];
    }
}
