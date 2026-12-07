<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Article;
use App\Models\User;
use Illuminate\Auth\Access\Response;

final class ArticlePolicy
{
    public function manage(User $user, Article $article): Response
    {
        $role = $user->role?->code;

        return $user->is_active && ($role === 'admin' || ($role === 'editor' && $article->author_id === $user->id))
            ? Response::allow() : Response::denyAsNotFound();
    }
}
