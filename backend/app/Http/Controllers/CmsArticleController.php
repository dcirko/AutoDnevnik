<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ArticleIndexRequest;
use App\Http\Requests\ArticleImageRequest;
use App\Http\Requests\ArticleRequest;
use App\Models\Article;
use App\Services\ArticleImages;
use App\Services\CmsArticles;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class CmsArticleController
{
    private const HEADERS = ['Cache-Control' => 'no-store'];

    public function __construct(private readonly CmsArticles $articles, private readonly ArticleImages $images)
    {
    }

    public function index(ArticleIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $result = $this->articles->page(
            $request->user(),
            $filters['q'] ?? null,
            isset($filters['category_id']) ? (int) $filters['category_id'] : null,
            (int) ($filters['page'] ?? 1),
            $filters['status'] ?? null,
            $filters['sort'] ?? 'newest',
        );

        return response()->json($result, 200, self::HEADERS);
    }

    public function store(ArticleRequest $request): JsonResponse
    {
        $article = $this->articles->create($request->user(), $request->validated());

        return response()->json(['data' => $this->articles->detail($article)], 201, self::HEADERS);
    }

    public function show(Article $article): JsonResponse
    {
        return response()->json(['data' => $this->articles->detail($article)], 200, self::HEADERS);
    }

    public function update(ArticleRequest $request, Article $article): JsonResponse
    {
        $this->articles->update($article, $request->validated());

        return $this->show($article);
    }

    public function publication(Request $request, Article $article): JsonResponse
    {
        $input = Validator::make($request->json()->all(), [
            'published' => ['required', 'boolean:strict'],
        ], ['published' => 'Odaberi treba li vijest objaviti ili povući.'])->validate();
        $this->articles->changePublication($article, $input['published']);

        return $this->show($article);
    }

    public function image(Article $article): StreamedResponse
    {
        $image = $this->images->find($article->id);
        abort_unless($this->images->readable($image), 404);

        return Storage::disk('local')->response($image->storage_path, headers: self::HEADERS + [
            'Content-Type' => $image->mime_type,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function storeImage(ArticleImageRequest $request, Article $article): JsonResponse
    {
        $upload = $request->validated();
        $this->images->replace($article, $upload['image'], $upload['alt_text']);

        return $this->show($article);
    }

    public function destroyImage(Article $article): Response
    {
        $this->images->remove($article);

        return response()->noContent(204, self::HEADERS);
    }

    public function destroy(Article $article): Response
    {
        $this->images->deleteArticle($article);

        return response()->noContent(204, self::HEADERS);
    }
}
