<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Article;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use stdClass;
use Throwable;

final class ArticleImages
{
    private const EXTENSIONS = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

    public function find(int $articleId): ?stdClass
    {
        return DB::table('article_images')->where('article_id', $articleId)->first();
    }

    public function readable(?stdClass $image): bool
    {
        return $image !== null
            && isset(self::EXTENSIONS[$image->mime_type])
            && $this->hasFile($image->storage_path);
    }

    public function replace(Article $article, UploadedFile $file, string $alt): void
    {
        $mime = $file->getMimeType();
        $name = Str::uuid() . '.' . self::EXTENSIONS[$mime];
        $path = 'article-images/' . $name;
        try {
            if ($file->storeAs('article-images', $name, 'local') === false) {
                throw new RuntimeException('Slika se nije mogla spremiti.');
            }
            $this->change($article, [
                'storage_path' => $path,
                'original_name' => Str::limit($file->getClientOriginalName(), 255, ''),
                'mime_type' => $mime,
                'size_bytes' => $file->getSize(),
                'alt_text' => $alt,
            ]);
        } catch (Throwable $failure) {
            $this->discard($path);
            throw $failure;
        }
    }

    public function remove(Article $article): void
    {
        $this->change($article, null);
    }

    public function deleteArticle(Article $article): void
    {
        $this->change($article, null, deleteArticle: true);
    }

    private function change(Article $article, ?array $replacement, bool $deleteArticle = false): void
    {
        $previousPath = null;
        $stagedPath = null;
        $disk = Storage::disk('local');
        try {
            DB::transaction(function () use ($article, $replacement, $deleteArticle, $disk, &$previousPath, &$stagedPath): void {
                $current = Article::query()->lockForUpdate()->findOrFail($article->id);
                $previous = $this->find($current->id);
                $previousPath = $previous?->storage_path;
                if ($deleteArticle) {
                    $current->delete();
                } else {
                    if ($previous !== null) {
                        DB::table('article_images')->where('id', $previous->id)->delete();
                    }
                    if ($replacement !== null) {
                        DB::table('article_images')->insert($replacement + ['article_id' => $current->id]);
                    }
                    if ($previous !== null || $replacement !== null) {
                        $current->touch();
                    }
                }
                if ($this->hasFile($previousPath)) {
                    $candidate = 'article-image-trash/' . Str::uuid();
                    if (!$disk->move($previousPath, $candidate)) {
                        throw new RuntimeException('Postojeća slika nije se mogla premjestiti.');
                    }
                    $stagedPath = $candidate;
                }
            });
        } catch (Throwable $failure) {
            if ($stagedPath !== null && !$disk->move($stagedPath, $previousPath)) {
                throw new RuntimeException('Postojeća slika nije se mogla vratiti.', previous: $failure);
            }
            throw $failure;
        }

        $this->discard($stagedPath);
    }

    private function hasFile(?string $path): bool
    {
        return $path !== null
            && preg_match('~\Aarticle-images/[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)\z~i', $path) === 1
            && Storage::disk('local')->fileExists($path);
    }

    private function discard(?string $path): void
    {
        if ($path === null) {
            return;
        }
        try {
            if (!Storage::disk('local')->delete($path)) {
                throw new RuntimeException('Izdvojena datoteka slike nije se mogla ukloniti.');
            }
        } catch (Throwable $failure) {
            report($failure);
        }
    }
}
