<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ArticleIndexRequest;
use App\Services\Categories;
use App\Services\PublicArticles;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class PublicArticleController
{
    public function __construct(private readonly PublicArticles $articles)
    {
    }

    public function index(ArticleIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        return response()->json($this->articles->page(
            $filters['q'] ?? null,
            isset($filters['category_id']) ? (int) $filters['category_id'] : null,
            (int) ($filters['page'] ?? 1),
            $filters['sort'] ?? 'newest',
        ));
    }

    public function show(string $articleId): JsonResponse
    {
        $id = filter_var($articleId, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $article = $id === false ? null : $this->articles->detail($id);
        abort_if($article === null, 404);

        return response()->json(['data' => $article]);
    }

    public function image(string $articleId): StreamedResponse
    {
        $id = filter_var($articleId, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $image = $id === false ? null : $this->articles->image($id);
        abort_if($image === null, 404);

        return Storage::disk('local')->response($image->storage_path, headers: [
            'Cache-Control' => 'no-store',
            'Content-Type' => $image->mime_type,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function categories(Categories $categories): JsonResponse
    {
        return response()->json(['data' => $categories->all()]);
    }
}
