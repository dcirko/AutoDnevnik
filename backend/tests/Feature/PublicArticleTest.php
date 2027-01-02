<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

final class PublicArticleTest extends TestCase
{
    use DatabaseTransactions;

    private const ARTICLES = '/api/v1/articles';

    private int $author;
    private int $category;

    protected function setUp(): void
    {
        parent::setUp();
        $this->author = DB::table('users')->insertGetId([
            'role_id' => DB::table('roles')->where('code', 'editor')->value('id'),
            'name' => 'Testni urednik',
            'email' => Str::uuid() . '@example.test',
            'password_hash' => str_repeat('x', 60),
        ]);
        $this->category = DB::table('categories')->insertGetId(['name' => 'Test ' . Str::uuid()]);
    }

    public function testPublicListCombinesFiltersAndPaginatesWithStableOrdering(): void
    {
        $ids = [];
        for ($index = 0; $index < 7; $index++) {
            $ids[] = $index === 0
                ? $this->article('Test 100%', '<p>Objava.</p>')
                : $this->article('Test', '<p>Životni vijek 100%</p>');
        }
        $this->article('Nacrt 100%', '', publishedAt: null);
        $this->article('Buduća objava 100%', '', publishedAt: '2099-01-01 00:00:00');
        $this->article('100 bodova', '<p>Životni vijek</p>');
        $this->article('Druga kategorija 100%', '', category: DB::table('categories')
            ->insertGetId(['name' => 'Test ' . Str::uuid()]));

        $query = self::ARTICLES . '?category_id=' . $this->category . '&q=100%25';
        $this->getJson($query)->assertOk()->assertJsonCount(6, 'data')
            ->assertJsonPath('data.0.id', $ids[6])->assertJsonMissingPath('data.0.content_html')
            ->assertJsonPath('meta', ['page' => 1, 'last_page' => 2, 'per_page' => 6, 'total' => 7]);
        $this->getJson($query . '&page=2')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ids[0]);
        $this->getJson($query . '&sort=oldest&page=2')->assertOk()->assertJsonPath('data.0.id', $ids[6]);
        $this->getJson($query . '&sort=title_desc')->assertOk()->assertJsonPath('data.0.id', $ids[0]);
        $this->getJson($query . '&sort=bad')->assertUnprocessable()->assertJsonValidationErrors('sort', 'error.fields');
        $this->getJson($query . '&page=3')->assertOk()->assertJsonPath('data', []);
        $this->getJson(self::ARTICLES . '?q=' . Str::uuid())->assertOk()->assertJsonPath('data', []);
        $this->getJson('/api/v1/categories')->assertOk()->assertJsonFragment(['id' => $this->category]);
    }

    public function testInvalidFiltersReturnFieldErrors(): void
    {
        $this->getJson(self::ARTICLES . '?page=0&category_id=-1&q[]=test')->assertUnprocessable()
            ->assertJsonValidationErrors(['page', 'category_id', 'q'], 'error.fields');
    }

    public function testDetailExposesOnlyPublicFieldsAndHidesUnpublishedArticles(): void
    {
        $published = $this->article('Objavljeno', '<p>Sadržaj.</p>');
        $this->getJson(self::ARTICLES . '/' . $published)->assertOk()
            ->assertJsonPath('data.title', 'Objavljeno')
            ->assertJsonPath('data.content_html', '<p>Sadržaj.</p>')
            ->assertJsonPath('data.author', 'Testni urednik')
            ->assertJsonPath('data.category.id', $this->category)
            ->assertJsonPath('data.published_at', '2026-01-01T00:00:00Z')
            ->assertJsonPath('data.image', null)->assertJsonMissingPath('data.author_id');

        $draft = $this->article('Nacrt', '', publishedAt: null);
        $future = $this->article('Buduća objava', '', publishedAt: '2099-01-01 00:00:00');
        $missing = DB::table('articles')->max('id') + 1;
        foreach ([$draft, $future, $missing, 'nema'] as $id) {
            $this->getJson(self::ARTICLES . '/' . $id)->assertNotFound()
                ->assertJsonPath('error.code', 'not_found');
        }
    }

    public function testImagesAreAvailableOnlyForPublishedArticlesAndExistingFiles(): void
    {
        $disk = Storage::fake('local');
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9eQAAAAASUVORK5CYII=', true);
        $published = $this->article('Objavljeno', '');
        $draft = $this->article('Nacrt', '', publishedAt: null);
        foreach ([$published, $draft] as $id) {
            $path = 'article-images/' . $id . '.png';
            $disk->put($path, $png);
            DB::table('article_images')->insert([
                'article_id' => $id,
                'storage_path' => $path,
                'original_name' => 'test.png',
                'mime_type' => 'image/png',
                'size_bytes' => strlen($png),
                'alt_text' => 'Testna slika',
            ]);
        }

        $url = self::ARTICLES . '/' . $published;
        $this->getJson($url)->assertOk()->assertJsonPath('data.image', ['url' => $url . '/image', 'alt' => 'Testna slika']);
        $image = $this->get($url . '/image')->assertOk()->assertHeader('Content-Type', 'image/png')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertSame($png, $image->streamedContent());
        $this->get(self::ARTICLES . '/' . $draft . '/image')->assertNotFound();
        $disk->delete('article-images/' . $published . '.png');
        $this->getJson($url)->assertOk()->assertJsonPath('data.image', null);
        $this->get($url . '/image')->assertNotFound();
    }

    private function article(
        string $title,
        string $html,
        ?string $publishedAt = '2026-01-01 00:00:00',
        ?int $category = null
    ): int {
        return DB::table('articles')->insertGetId([
            'author_id' => $this->author,
            'category_id' => $category ?? $this->category,
            'title' => $title,
            'summary' => 'Sažetak',
            'content_html' => $html,
            'status' => $publishedAt === null ? 'draft' : 'published',
            'published_at' => $publishedAt,
        ]);
    }
}
