<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Article;
use App\Models\User;
use App\Services\ArticleImages;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

final class CmsArticleImageTest extends TestCase
{
    use DatabaseTransactions;

    private const CMS = '/api/v1/cms/articles/';
    private const PUBLIC_ARTICLES = '/api/v1/articles/';

    public function testOwnerCanUploadReplaceAndRemoveAnImage(): void
    {
        $disk = Storage::fake('local');
        $editor = $this->user('editor');
        $id = $this->article($editor);
        $image = self::CMS . $id . '/image';
        $public = self::PUBLIC_ARTICLES . $id . '/image';

        $this->get($image)->assertUnauthorized();
        $first = $this->actingAs($editor)->post($image, ['image' => $this->png(), 'alt_text' => 'Prva slika'])
            ->assertOk()->assertJsonPath('data.image.alt', 'Prva slika')->json('data.image.url');
        $firstPath = DB::table('article_images')->where('article_id', $id)->value('storage_path');
        $this->assertMatchesRegularExpression('~^article-images/[a-z0-9-]+\.png$~', $firstPath);
        $disk->assertExists($firstPath);
        $this->get($first)->assertOk()->assertHeader('Content-Type', 'image/png')
            ->assertHeader('Cache-Control', 'no-store, private')->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->get($public)->assertNotFound();

        $this->putJson(self::CMS . $id . '/publication', ['published' => true])->assertOk();
        $this->get($public)->assertOk()->assertHeader('Cache-Control', 'no-store, private');

        $second = $this->post($image, ['image' => $this->png(), 'alt_text' => 'Zamjenska slika'])
            ->assertOk()->assertJsonPath('data.image.alt', 'Zamjenska slika')->json('data.image.url');
        $secondPath = DB::table('article_images')->where('article_id', $id)->value('storage_path');
        $this->assertNotSame($first, $second);
        $this->assertNotSame($firstPath, $secondPath);
        $disk->assertMissing($firstPath);
        $disk->assertExists($secondPath);
        $this->getJson(self::PUBLIC_ARTICLES . $id)->assertOk()->assertJsonPath('data.image.alt', 'Zamjenska slika');

        $this->deleteJson($image)->assertNoContent();
        $this->deleteJson($image)->assertNoContent();
        $disk->assertMissing($secondPath);
        $this->assertDatabaseMissing('article_images', ['article_id' => $id]);
        $this->getJson(self::CMS . $id)->assertOk()->assertJsonPath('data.image', null);
        $this->get($image)->assertNotFound();
        $this->get($public)->assertNotFound();
        $this->getJson(self::PUBLIC_ARTICLES . $id)->assertOk()->assertJsonPath('data.image', null);
    }

    public function testInvalidUploadAndMissingPermissionsPreserveTheImage(): void
    {
        $disk = Storage::fake('local');
        $editor = $this->user('editor');
        $id = $this->article($editor);
        $url = self::CMS . $id . '/image';
        $this->actingAs($editor)->post($url, ['image' => $this->png(), 'alt_text' => 'Postojeća slika'])->assertOk();
        $path = DB::table('article_images')->where('article_id', $id)->value('storage_path');

        $this->post($url, [
            'image' => UploadedFile::fake()->createWithContent('bilješka.png', 'Običan tekst.'),
            'alt_text' => '',
        ])->assertUnprocessable()->assertJsonValidationErrors(['image', 'alt_text'], 'error.fields');
        $this->post($url, ['image' => $this->png()->size(2049), 'alt_text' => 'Prevelika slika'])
            ->assertUnprocessable()->assertJsonValidationErrors('image', 'error.fields');

        $widePng = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAEAEAAAABCAAAAACUiF+eAAAAGklEQVR4nO3BAQ0AAADCoPdPbQ8HFAAAAPBvEAIAAXV6XuIAAAAASUVORK5CYII=',
            true
        );
        $this->post($url, [
            'image' => UploadedFile::fake()->createWithContent('4097x1.png', $widePng),
            'alt_text' => 'Preširoka slika',
        ])->assertUnprocessable()->assertJsonPath('error.fields.image.0', 'Slika mora biti čitljiva i imati najviše 4096 × 4096 piksela.');

        $this->actingAs($this->user('editor'))->get($url)->assertNotFound();
        $this->post($url, ['image' => $this->png(), 'alt_text' => 'Tuđa slika'])->assertNotFound();
        $this->deleteJson($url)->assertNotFound();
        $this->actingAs($this->user('user'))->get($url)->assertForbidden();
        $this->assertDatabaseHas('article_images', ['article_id' => $id, 'alt_text' => 'Postojeća slika', 'storage_path' => $path]);
        $this->assertSame([$path], $disk->allFiles('article-images'));
    }

    public function testDeletingAnArticleAlsoDeletesItsImageAndRespectsOwnership(): void
    {
        $disk = Storage::fake('local');
        $editor = $this->user('editor');
        $id = $this->article($editor);
        $this->actingAs($editor)->post(self::CMS . $id . '/image', ['image' => $this->png(), 'alt_text' => 'Naslovnica'])->assertOk();
        $path = DB::table('article_images')->where('article_id', $id)->value('storage_path');
        $this->putJson(self::CMS . $id . '/publication', ['published' => true])->assertOk();

        $this->actingAs($this->user('editor'))->deleteJson(self::CMS . $id)->assertNotFound();
        $disk->assertExists($path);
        $this->assertDatabaseHas('articles', ['id' => $id]);

        $this->actingAs($editor)->deleteJson(self::CMS . $id)->assertNoContent();
        $disk->assertMissing($path);
        $this->assertSame([], $disk->allFiles('article-image-trash'));
        $this->assertDatabaseMissing('article_images', ['article_id' => $id]);
        $this->assertDatabaseMissing('articles', ['id' => $id]);
        $this->getJson(self::CMS . $id)->assertNotFound();
        $this->getJson(self::PUBLIC_ARTICLES . $id)->assertNotFound();
        $this->get(self::PUBLIC_ARTICLES . $id . '/image')->assertNotFound();

        $otherId = $this->article($editor);
        $this->actingAs($this->user('admin'))->deleteJson(self::CMS . $otherId)->assertNoContent();
        $this->assertDatabaseMissing('articles', ['id' => $otherId]);
    }

    public function testFailedStorageChangePreservesTheCurrentArticleAndImage(): void
    {
        $disk = Storage::fake('local');
        $editor = $this->user('editor');
        $id = $this->article($editor);
        $url = self::CMS . $id . '/image';
        $this->actingAs($editor)->post($url, ['image' => $this->png(), 'alt_text' => 'Postojeća slika'])->assertOk();
        $path = DB::table('article_images')->where('article_id', $id)->value('storage_path');
        $disk->put('article-image-trash', 'Ovo je datoteka, ne mapa.');

        $this->post($url, ['image' => $this->png(), 'alt_text' => 'Nova slika'])->assertServerError();
        $this->deleteJson(self::CMS . $id)->assertServerError();
        $this->assertDatabaseHas('articles', ['id' => $id]);
        $this->assertDatabaseHas('article_images', ['article_id' => $id, 'storage_path' => $path, 'alt_text' => 'Postojeća slika']);
        $this->assertSame([$path], $disk->allFiles('article-images'));
    }

    public function testFailedMetadataWriteKeepsThePreviousImage(): void
    {
        $disk = Storage::fake('local');
        $editor = $this->user('editor');
        $id = $this->article($editor);
        $this->actingAs($editor)->post(self::CMS . $id . '/image', ['image' => $this->png(), 'alt_text' => 'Stari opis'])->assertOk();
        $path = DB::table('article_images')->where('article_id', $id)->value('storage_path');

        try {
            app(ArticleImages::class)->replace(Article::query()->findOrFail($id), $this->png(), str_repeat('a', 201));
            $this->fail('MySQL mora odbiti opis dulji od 200 znakova.');
        } catch (QueryException $exception) {
            $this->assertSame('22001', $exception->getCode());
        }

        $this->assertDatabaseHas('article_images', ['article_id' => $id, 'storage_path' => $path, 'alt_text' => 'Stari opis']);
        $this->assertSame([$path], $disk->allFiles('article-images'));
        $this->assertSame([], $disk->allFiles('article-image-trash'));
    }

    private function user(string $role): User
    {
        $id = DB::table('users')->insertGetId([
            'name' => 'Test uredništva',
            'email' => Str::uuid() . '@example.test',
            'role_id' => DB::table('roles')->where('code', $role)->value('id'),
            'password_hash' => str_repeat('x', 60),
        ]);

        return User::query()->findOrFail($id);
    }

    private function article(User $author): int
    {
        return DB::table('articles')->insertGetId([
            'author_id' => $author->id,
            'category_id' => DB::table('categories')->insertGetId(['name' => 'Slike ' . Str::uuid()]),
            'title' => 'Slika vijesti',
            'summary' => 'Sažetak testne vijesti.',
            'content_html' => '<p>Opis testne vijesti.</p>',
        ]);
    }

    private function png(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('naslovnica.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9eQAAAAASUVORK5CYII=',
            true
        ));
    }
}
