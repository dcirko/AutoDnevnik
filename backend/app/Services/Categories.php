<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Category;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class Categories
{
    public const NAME_TAKEN = 'Kategorija s tim nazivom već postoji.';

    public function all(bool $includeCounts = false): Collection
    {
        $query = Category::query()->select(['id', 'name'])->orderBy('name');
        if ($includeCounts) {
            $query->withCount('articles');
        }

        return $query->get();
    }

    public function save(Category $category, string $name): Category
    {
        try {
            return DB::transaction(function () use ($category, $name): Category {
                if ($category->exists) {
                    $category = Category::query()->lockForUpdate()->findOrFail($category->id);
                }
                $category->fill(['name' => $name])->save();

                return $category;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => [self::NAME_TAKEN]]);
        }
    }

    public function delete(Category $category): bool
    {
        try {
            $category->delete();

            return true;
        } catch (QueryException $exception) {
            if (($exception->errorInfo[1] ?? null) !== 1451) {
                throw $exception;
            }

            return false;
        }
    }
}
