<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use stdClass;

final class PublicArticles
{
    public function page(?string $search, ?int $categoryId, int $page): array
    {
        $articles = $this->published();

        if ($search !== null) {
            $pattern = '%' . strtr($search, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
            $articles->where(fn (Builder $query) => $query
                ->whereRaw("articles.title LIKE ? ESCAPE '!'", [$pattern])
                ->orWhereRaw("articles.content_html LIKE ? ESCAPE '!'", [$pattern]));
        }
        if ($categoryId !== null) {
            $articles->where('articles.category_id', $categoryId);
        }

        $articles = $articles->orderByDesc('articles.published_at')->orderByDesc('articles.id')
            ->paginate(6, page: $page);

        return [
            'data' => $articles->getCollection()->map($this->summary(...)),
            'meta' => [
                'page' => $articles->currentPage(),
                'last_page' => $articles->lastPage(),
                'per_page' => $articles->perPage(),
                'total' => $articles->total(),
            ],
        ];
    }

    public function detail(int $articleId): ?array
    {
        $article = $this->published()->addSelect('articles.content_html')->where('articles.id', $articleId)->first();

        return $article === null ? null : $this->summary($article) + ['content_html' => $article->content_html];
    }

    public function categories(): Collection
    {
        return DB::table('categories')->orderBy('name')->get(['id', 'name']);
    }

    public function image(int $articleId): ?stdClass
    {
        $article = $this->published()->where('articles.id', $articleId)->first();

        return $article !== null && $this->hasImage($article) ? $article : null;
    }

    private function published(): Builder
    {
        return DB::table('articles')
            ->join('users', 'users.id', '=', 'articles.author_id')
            ->join('categories', 'categories.id', '=', 'articles.category_id')
            ->leftJoin('article_images', 'article_images.article_id', '=', 'articles.id')
            ->where('articles.status', 'published')
            ->where('articles.published_at', '<=', now())
            ->select([
                'articles.id', 'articles.title', 'articles.summary', 'articles.published_at',
                'users.name as author', 'categories.id as category_id', 'categories.name as category_name',
                'article_images.storage_path', 'article_images.mime_type', 'article_images.alt_text',
            ]);
    }

    private function summary(stdClass $article): array
    {
        return [
            'id' => $article->id,
            'title' => $article->title,
            'summary' => $article->summary,
            'author' => $article->author,
            'category' => ['id' => $article->category_id, 'name' => $article->category_name],
            'published_at' => Carbon::parse($article->published_at, 'UTC')->toIso8601ZuluString(),
            'image' => $this->hasImage($article) ? [
                'url' => route('articles.image', ['articleId' => $article->id], absolute: false),
                'alt' => $article->alt_text,
            ] : null,
        ];
    }

    private function hasImage(stdClass $article): bool
    {
        return $article->storage_path !== null
            && preg_match('~\Aarticle-images/[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)\z~i', $article->storage_path) === 1
            && Storage::disk('local')->fileExists($article->storage_path);
    }
}
