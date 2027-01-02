<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Article;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

final class CmsArticles
{
    public function __construct(private readonly ArticleImages $images)
    {
    }

    public function page(User $account, ?string $search, ?int $categoryId, int $page, ?string $status, string $sort): array
    {
        $query = $this->entries();
        if ($account->role?->code === 'editor') {
            $query->where('articles.author_id', $account->id);
        }
        if ($search !== null) {
            $pattern = '%' . strtr($search, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
            $query->whereRaw("articles.title LIKE ? ESCAPE '!'", [$pattern]);
        }
        if ($categoryId !== null) {
            $query->where('articles.category_id', $categoryId);
        }

        if ($status !== null) {
            $query->where('articles.status', $status);
        }

        if ($sort === 'title_asc' || $sort === 'title_desc') {
            $query->orderBy('articles.title', $sort === 'title_asc' ? 'asc' : 'desc');
        }
        $articles = $query->orderBy('articles.id', $sort === 'oldest' ? 'asc' : 'desc')->paginate(15, page: $page);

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

    public function detail(Article $article): array
    {
        $entry = $this->entries()->addSelect('articles.content_html')->whereKey($article->id)->firstOrFail();
        $image = $this->images->find($article->id);

        return $this->summary($entry) + [
            'content_html' => $entry->content_html,
            'image' => $this->images->readable($image) ? [
                'url' => route('cms.articles.image', ['article' => $article->id, 'v' => $image->id], absolute: false),
                'alt' => $image->alt_text,
            ] : null,
        ];
    }

    public function create(User $author, array $input): Article
    {
        $input['content_html'] = $this->sanitizeContent($input['content_html']);
        $article = new Article($input);
        $article->author_id = $author->id;
        $article->save();

        return $article;
    }

    public function update(Article $article, array $input): void
    {
        if (isset($input['content_html'])) {
            $input['content_html'] = $this->sanitizeContent($input['content_html']);
        }
        $article->fill($input);
        if ($article->isDirty()) {
            $article->save();
        }
    }

    public function changePublication(Article $article, bool $published): void
    {
        DB::transaction(function () use ($article, $published): void {
            $current = Article::query()->lockForUpdate()->findOrFail($article->id);
            $status = $published ? 'published' : 'draft';
            if ($current->status === $status) {
                return;
            }
            if ($published) {
                $current->content_html = $this->sanitizeContent($current->content_html);
            }
            $current->status = $status;
            $current->published_at = $published ? now() : null;
            $current->save();
        });
    }

    private function entries(): Builder
    {
        return Article::query()
            ->join('users', 'users.id', '=', 'articles.author_id')
            ->join('categories', 'categories.id', '=', 'articles.category_id')
            ->select([
                'articles.id', 'articles.title', 'articles.summary', 'articles.status', 'articles.published_at',
                'articles.created_at', 'articles.updated_at', 'articles.category_id', 'categories.name as category_name',
                'users.name as author',
            ]);
    }

    private function summary(Article $article): array
    {
        return [
            'id' => $article->id,
            'title' => $article->title,
            'summary' => $article->summary,
            'author' => $article->author,
            'category' => ['id' => $article->category_id, 'name' => $article->category_name],
            'status' => $article->status,
            'published_at' => $article->published_at?->toIso8601ZuluString(),
            'created_at' => $article->created_at->toIso8601ZuluString(),
            'updated_at' => $article->updated_at->toIso8601ZuluString(),
        ];
    }

    private function sanitizeContent(string $html): string
    {
        $config = (new HtmlSanitizerConfig())->withMaxInputLength(200000)->dropElement('iframe');
        foreach (['p', 'br', 'strong', 'b', 'em', 'i', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote'] as $element) {
            $config = $config->allowElement($element);
        }
        $clean = (new HtmlSanitizer($config))->sanitize($html);
        $text = html_entity_decode(strip_tags($clean), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        if (preg_match('/[^\p{Z}\s\p{Cf}]/u', $text) !== 1) {
            throw ValidationException::withMessages(['content_html' => 'Unesi tekst vijesti.']);
        }

        return $clean;
    }
}
