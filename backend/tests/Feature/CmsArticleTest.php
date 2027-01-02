<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

final class CmsArticleTest extends TestCase
{
    use DatabaseTransactions;

    private const CMS = '/api/v1/cms/articles';
    private const PUBLIC_ARTICLES = '/api/v1/articles';

    private int $category;

    protected function setUp(): void
    {
        parent::setUp();
        $this->category = DB::table('categories')->insertGetId(['name' => 'CMS ' . Str::uuid()]);
    }

    public function testListsOnlyArticlesAvailableToTheCurrentRole(): void
    {
        $editor = $this->user('editor');
        $other = $this->user('editor');
        $ownId = $this->draft($editor, '100% vlastita vijest');
        $otherId = $this->draft($other, '100% tuđa vijest');
        $this->draft($editor, '100 bodova');
        $url = self::CMS . '?q=100%25&category_id=' . $this->category;

        $this->getJson(self::CMS)->assertUnauthorized();
        $this->actingAs($this->user('user'))->getJson(self::CMS)->assertForbidden();
        $this->postJson(self::CMS, $this->articleInput())->assertForbidden();

        $this->actingAs($editor)->getJson($url)->assertOk()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $ownId)
            ->assertJsonMissingPath('data.0.content_html')->assertJsonPath('meta.total', 1);

        $this->getJson($url . '&status=published')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($url . '&status=draft')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownId);
        $this->getJson($url . '&status=deleted')->assertUnprocessable()
            ->assertJsonValidationErrors(['status'], 'error.fields');

        $this->actingAs($this->user('admin'))->getJson($url)->assertOk()
            ->assertJsonCount(2, 'data')->assertJsonPath('data.0.id', $otherId);
        $this->getJson($url . '&sort=oldest')->assertOk()->assertJsonPath('data.0.id', $ownId);
        $this->getJson($url . '&sort=title_desc')->assertOk()->assertJsonPath('data.0.id', $ownId);
        $this->getJson(self::CMS . '?page=0')->assertUnprocessable()
            ->assertJsonValidationErrors(['page'], 'error.fields');
    }

    public function testEditorCanCreateAndEditOwnDraftWithSanitizedContent(): void
    {
        $editor = $this->user('editor');
        $data = $this->articleInput() + ['author_id' => $this->user('editor')->id, 'status' => 'published'];
        $data['content_html'] = '<p class="theme"><strong>Koristan</strong> tekst.</p><iframe title="Prilog"></iframe>';

        $id = $this->actingAs($editor)->postJson(self::CMS, $data)->assertCreated()
            ->assertJsonPath('data.author', $editor->name)
            ->assertJsonPath('data.status', 'draft')->assertJsonPath('data.published_at', null)
            ->assertJsonPath('data.content_html', '<p><strong>Koristan</strong> tekst.</p>')
            ->json('data.id');

        $this->getJson(self::CMS . '/' . $id)->assertOk()->assertJsonPath('data.category.id', $this->category);
        $this->getJson(self::PUBLIC_ARTICLES . '/' . $id)->assertNotFound();
        $this->patchJson(self::CMS . '/' . $id . '?summary=Upit', ['title' => 'Uređen naslov'])->assertOk()
            ->assertJsonPath('data.title', 'Uređen naslov')->assertJsonPath('data.summary', $data['summary']);
        $this->assertDatabaseHas('articles', ['id' => $id, 'author_id' => $editor->id, 'status' => 'draft']);
    }

    public function testEditedArticlePublishesOnlyAllowedFormatting(): void
    {
        $editor = $this->user('editor');
        $id = $this->draft($editor);
        $url = self::CMS . '/' . $id;
        $html = '<p style="color:red"><em title="Opis">Savjet</em></p><iframe title="Prilog"></iframe>';
        $clean = '<p><em>Savjet</em></p>';

        $this->actingAs($editor)->patchJson($url, ['content_html' => $html])
            ->assertOk()->assertJsonPath('data.content_html', $clean);
        $this->assertDatabaseHas('articles', ['id' => $id, 'content_html' => $clean]);
        $this->putJson($url . '/publication', ['published' => true])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->getJson(self::PUBLIC_ARTICLES . '/' . $id)->assertOk()->assertJsonPath('data.content_html', $clean);
    }

    public function testRejectsInvalidInputsThroughTheHttpContract(): void
    {
        $editor = $this->user('editor');
        $this->actingAs($editor)->postJson(self::CMS, [])->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'summary', 'category_id', 'content_html'], 'error.fields');

        $data = $this->articleInput();
        $data['content_html'] = '<p>&nbsp;<br></p>';
        $data['category_id'] = DB::table('categories')->max('id') + 1;
        $this->postJson(self::CMS, $data)->assertUnprocessable()->assertJsonValidationErrors(['category_id'], 'error.fields');
        $data['category_id'] = $this->category;
        $this->postJson(self::CMS, $data)->assertUnprocessable()->assertJsonValidationErrors(['content_html'], 'error.fields');
        $this->assertDatabaseMissing('articles', ['author_id' => $editor->id]);
    }

    public function testOtherEditorCannotReadEditOrPublishAndAdminPreservesTheAuthor(): void
    {
        $owner = $this->user('editor');
        $id = $this->draft($owner);
        $url = self::CMS . '/' . $id;

        $this->actingAs($this->user('editor'))->getJson($url)->assertNotFound();
        $this->patchJson($url, ['title' => 'Zabranjena izmjena'])->assertNotFound();
        $this->putJson($url . '/publication', ['published' => true])->assertNotFound();
        $this->assertDatabaseHas('articles', ['id' => $id, 'title' => 'Nacrt', 'status' => 'draft']);

        $this->actingAs($this->user('editor', false))->getJson($url)->assertForbidden()
            ->assertJsonPath('error.code', 'account_inactive');

        $admin = $this->user('admin');
        $this->actingAs($admin)->patchJson($url, [
            'title' => 'Izmjena administratora',
            'author_id' => $admin->id,
            'status' => 'published',
        ])->assertOk()->assertJsonPath('data.title', 'Izmjena administratora')
            ->assertJsonPath('data.author', $owner->name)->assertJsonPath('data.status', 'draft');
        $this->putJson($url . '/publication', ['published' => true])->assertOk()->assertJsonPath('data.status', 'published');
        $this->assertDatabaseHas('articles', ['id' => $id, 'author_id' => $owner->id]);
    }

    public function testPublicationControlsPublicListDetailAndExistingImage(): void
    {
        $editor = $this->user('editor');
        $id = $this->draft($editor);
        $path = 'article-images/cms.png';
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9eQAAAAASUVORK5CYII=', true);
        Storage::fake('local')->put($path, $png);
        DB::table('article_images')->insert([
            'article_id' => $id,
            'storage_path' => $path,
            'original_name' => 'cms.png',
            'mime_type' => 'image/png',
            'size_bytes' => strlen($png),
            'alt_text' => 'Testna slika',
        ]);

        $detail = self::PUBLIC_ARTICLES . '/' . $id;
        $list = self::PUBLIC_ARTICLES . '?category_id=' . $this->category;
        $publication = self::CMS . '/' . $id . '/publication';
        $this->getJson($detail)->assertNotFound();
        $this->get($detail . '/image')->assertNotFound();
        $this->getJson($list)->assertJsonCount(0, 'data');

        $this->actingAs($editor)->putJson($publication . '?published=1', [])->assertUnprocessable()
            ->assertJsonValidationErrors(['published'], 'error.fields');
        $this->putJson($publication, ['published' => '1'])->assertUnprocessable()
            ->assertJsonValidationErrors(['published'], 'error.fields');
        $this->freezeSecond();
        $publishedAt = $this->putJson($publication, ['published' => true])->assertOk()
            ->assertJsonPath('data.status', 'published')->json('data.published_at');
        $this->assertNotNull($publishedAt);
        $this->travel(2)->seconds();
        $this->putJson($publication, ['published' => true])->assertOk()->assertJsonPath('data.published_at', $publishedAt);
        $this->travelBack();

        $this->getJson($detail)->assertOk()->assertJsonPath('data.content_html', '<p>Sadržaj.</p>');
        $this->get($detail . '/image')->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->getJson($list)->assertJsonPath('data.0.id', $id);

        $this->putJson($publication, ['published' => false])->assertOk()
            ->assertJsonPath('data.status', 'draft')->assertJsonPath('data.published_at', null);
        $this->getJson($detail)->assertNotFound();
        $this->get($detail . '/image')->assertNotFound();
        $this->getJson($list)->assertJsonCount(0, 'data');
    }

    private function user(string $role, bool $active = true): User
    {
        $id = DB::table('users')->insertGetId([
            'role_id' => DB::table('roles')->where('code', $role)->value('id'),
            'name' => 'CMS ' . Str::uuid(),
            'email' => Str::uuid() . '@example.test',
            'password_hash' => str_repeat('x', 60),
            'is_active' => $active,
        ]);

        return User::query()->findOrFail($id);
    }

    private function draft(User $author, string $title = 'Nacrt'): int
    {
        return DB::table('articles')->insertGetId(['author_id' => $author->id, 'title' => $title] + $this->articleInput());
    }

    private function articleInput(): array
    {
        return [
            'category_id' => $this->category,
            'title' => 'Servis prije puta',
            'summary' => 'Priprema za putovanje.',
            'content_html' => '<p>Sadržaj.</p>',
        ];
    }
}
