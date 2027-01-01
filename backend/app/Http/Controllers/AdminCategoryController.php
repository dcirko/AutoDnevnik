<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\CategoryRequest;
use App\Models\Category;
use App\Services\Categories;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class AdminCategoryController
{
    public function __construct(private readonly Categories $categories)
    {
    }

    public function index(): JsonResponse
    {
        return response()->json(['data' => $this->categories->all(includeCounts: true)], 200, ['Cache-Control' => 'no-store']);
    }

    public function store(CategoryRequest $request): JsonResponse
    {
        $category = $this->categories->save(new Category(), $request->validated('name'));

        return response()->json(['data' => $category], 201, ['Cache-Control' => 'no-store']);
    }

    public function update(CategoryRequest $request, Category $category): JsonResponse
    {
        $category = $this->categories->save($category, $request->validated('name'));

        return response()->json(['data' => $category], 200, ['Cache-Control' => 'no-store']);
    }

    public function destroy(Category $category): Response|JsonResponse
    {
        if (!$this->categories->delete($category)) {
            return response()->json(['error' => [
                'code' => 'category_in_use',
                'message' => 'Kategorija se koristi u vijestima. Najprije im dodijeli drugu kategoriju.',
            ]], 409, ['Cache-Control' => 'no-store']);
        }

        return response()->noContent(204, ['Cache-Control' => 'no-store']);
    }
}
