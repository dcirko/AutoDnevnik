<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

final class AdminTest extends TestCase
{
    use DatabaseTransactions;

    private const CATEGORIES = '/api/v1/admin/categories';
    private const USERS = '/api/v1/admin/users';
    private const PASSWORD = 'Sintetička lozinka 42';

    public function testAdministrationRequiresAnActiveAdministrator(): void
    {
        $category = DB::table('categories')->insertGetId(['name' => (string) Str::uuid()]);
        $editor = $this->user('editor');
        $this->getJson(self::CATEGORIES)->assertUnauthorized();
        $this->getJson(self::USERS)->assertUnauthorized();

        foreach ([$this->user('user'), $editor] as $account) {
            $this->actingAs($account)->getJson(self::USERS)->assertForbidden();
            $this->getJson(self::CATEGORIES)->assertForbidden();
            $this->postJson(self::CATEGORIES, ['name' => 'Zabranjena'])->assertForbidden();
            $this->patchJson(self::CATEGORIES . '/' . $category, ['name' => 'Zabranjena'])->assertForbidden();
            $this->deleteJson(self::CATEGORIES . '/' . $category)->assertForbidden();
            $this->patchJson(self::USERS . '/' . $editor->id, ['role' => 'admin'])->assertForbidden();
        }

        $this->actingAs($this->user('admin', false))->getJson(self::USERS)->assertForbidden()
            ->assertJsonPath('error.code', 'account_inactive');
        $this->assertDatabaseHas('categories', ['id' => $category]);
        $this->assertDatabaseMissing('categories', ['name' => 'Zabranjena']);
        self::assertSame('editor', $editor->fresh()->role->code);
    }

    public function testRegularUserCannotGrantThemselvesAdministratorAccess(): void
    {
        $user = $this->user('user');

        $this->actingAs($user)->patchJson(self::USERS . '/' . $user->id, ['role' => 'admin'])
            ->assertForbidden()->assertJsonPath('error.code', 'forbidden');

        self::assertSame('user', $user->fresh()->role->code);
        $this->getJson(self::USERS)->assertForbidden();
    }

    public function testAdminManagesCategoriesAndCannotDeleteACategoryUsedByADraft(): void
    {
        $admin = $this->user('admin');
        $name = 'Kategorija ' . Str::uuid();
        $this->actingAs($admin)->getJson(self::CATEGORIES)->assertOk();
        $this->postJson(self::CATEGORIES, ['name' => ' '])->assertUnprocessable()
            ->assertJsonValidationErrors(['name'], 'error.fields');
        $id = $this->postJson(self::CATEGORIES, ['name' => ' ' . $name . ' '])->assertCreated()
            ->assertJsonPath('data.name', $name)->json('data.id');
        $url = self::CATEGORIES . '/' . $id;
        $this->getJson(self::CATEGORIES)->assertJsonFragment(['id' => $id, 'name' => $name]);
        $this->postJson(self::CATEGORIES, ['name' => strtoupper($name)])->assertUnprocessable()
            ->assertJsonValidationErrors(['name'], 'error.fields');
        $this->patchJson($url . '?name=Upit', [])->assertUnprocessable();
        $this->patchJson($url, ['name' => $name])->assertOk();
        $this->patchJson($url, ['name' => $name . ' nova'])->assertOk()
            ->assertJsonPath('data.name', $name . ' nova');
        $this->getJson('/api/v1/categories')->assertJsonFragment(['id' => $id, 'name' => $name . ' nova']);

        $article = DB::table('articles')->insertGetId([
            'author_id' => $admin->id,
            'category_id' => $id,
            'title' => 'Nacrt',
            'summary' => 'Sažetak',
            'content_html' => '<p>Sadržaj</p>',
        ]);
        $this->getJson(self::CATEGORIES)->assertJsonFragment(['id' => $id, 'articles_count' => 1]);
        $this->getJson('/api/v1/categories')->assertJsonMissingPath('data.0.articles_count');
        $this->deleteJson($url)->assertConflict()->assertJsonPath('error.code', 'category_in_use');
        $this->assertDatabaseHas('articles', ['id' => $article, 'category_id' => $id]);
        $this->assertDatabaseHas('categories', ['id' => $id]);
        DB::table('articles')->delete($article);
        $this->deleteJson($url)->assertNoContent();
        $this->deleteJson($url)->assertNotFound();
        $this->assertDatabaseMissing('categories', ['id' => $id]);
    }

    public function testUserSortRespectsFilters(): void
    {
        $this->actingAs($this->user('admin'));
        $prefix = Str::uuid() . ' ';
        $first = $this->user('user');
        $last = $this->user('user');
        DB::table('users')->where('id', $first->id)->update(['name' => $prefix . 'Zora']);
        DB::table('users')->where('id', $last->id)->update(['name' => $prefix . 'Ana']);
        $query = self::USERS . '?role=user&q=' . rawurlencode($prefix);
        $this->getJson($query . '&sort=name_desc')->assertOk()->assertJsonPath('data.0.id', $first->id);
        $this->getJson($query . '&sort=newest')->assertOk()->assertJsonPath('data.0.id', $last->id);
        $this->getJson($query . '&sort=invalid')->assertUnprocessable()->assertJsonValidationErrors('sort', 'error.fields');
    }

    public function testAdminListsUsersAndValidatesOnlyRoleAndActivityChanges(): void
    {
        $admin = $this->user('admin');
        $target = $this->user('user');
        $this->actingAs($admin)->getJson(self::USERS . '?q=' . rawurlencode($target->email))->assertOk()
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.role', 'user')
            ->assertJsonPath('data.0.is_active', true)->assertJsonMissingPath('data.0.password_hash');
        $match = self::USERS . '?q=' . rawurlencode($target->email);
        $this->getJson($match . '&role=editor')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($match . '&is_active=0')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($match . '&role=user&is_active=1')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson($match . '&role=owner&is_active=2')->assertUnprocessable()
            ->assertJsonValidationErrors(['role', 'is_active'], 'error.fields');
        $this->getJson(self::USERS . '?page=0')->assertUnprocessable();
        $url = self::USERS . '/' . $target->id;
        $this->patchJson($url . '?role=admin', [])->assertUnprocessable();
        $this->patchJson($url, ['role' => 'visitor', 'is_active' => '0'])->assertUnprocessable()
            ->assertJsonValidationErrors(['role', 'is_active'], 'error.fields');
        $this->patchJson($url, ['role' => 'editor', 'name' => 'Tuđe ime'])->assertOk()
            ->assertJsonPath('data.role', 'editor')->assertJsonPath('data.name', $target->name);
        $this->patchJson(self::USERS . '/0', ['role' => 'admin'])->assertNotFound();

        DB::table('users')->where('role_id', $admin->role_id)->where('id', '<>', $admin->id)
            ->update(['is_active' => false]);
        $this->patchJson(self::USERS . '/' . $admin->id, ['is_active' => false])->assertUnprocessable()
            ->assertJsonValidationErrors(['is_active'], 'error.fields');
        $this->patchJson(self::USERS . '/' . $admin->id, ['role' => 'user'])->assertUnprocessable()
            ->assertJsonValidationErrors(['role'], 'error.fields');
        self::assertTrue($admin->fresh()->is_active);
        self::assertSame('admin', $admin->fresh()->role->code);
    }

    public function testAdministratorCannotChangeOwnRoleEvenWithAnotherActiveAdministrator(): void
    {
        $admin = $this->user('admin');
        $other = $this->user('admin');
        $url = self::USERS . '/' . $admin->id;

        $this->actingAs($admin)->patchJson($url, ['role' => 'editor'])->assertUnprocessable()
            ->assertJsonValidationErrors(['role'], 'error.fields');
        self::assertSame('admin', $admin->fresh()->role->code);
        $this->patchJson(self::USERS . '/' . $other->id, ['role' => 'editor'])->assertOk()
            ->assertJsonPath('data.role', 'editor');
    }

    public function testAdministratorCannotDeactivateOwnAccountEvenWithAnotherActiveAdministrator(): void
    {
        $admin = $this->user('admin');
        $this->user('admin');
        $url = self::USERS . '/' . $admin->id;

        $this->actingAs($admin)->patchJson($url, ['is_active' => false])->assertUnprocessable()
            ->assertJsonValidationErrors(['is_active'], 'error.fields');
        $this->patchJson($url, ['is_active' => false, 'role' => 'user'])->assertUnprocessable();
        $unchanged = $admin->fresh();
        self::assertTrue($unchanged->is_active);
        self::assertSame('admin', $unchanged->role->code);
        self::assertSame($admin->session_version, $unchanged->session_version);
    }

    public function testRoleChangesAndDeactivationApplyToAnExistingLogin(): void
    {
        $admin = $this->user('admin');
        $target = $this->user('editor');
        $url = self::USERS . '/' . $target->id;
        $guard = Auth::guard();
        $this->postJson('/api/v1/auth/login', ['email' => $target->email, 'password' => self::PASSWORD])
            ->assertOk();
        $session = $this->app['session.store']->all();
        $this->getJson('/api/v1/cms/articles')->assertOk();

        $this->actingAs($admin)->patchJson($url, ['role' => 'user'])->assertOk();
        $guard->forgetUser();
        $this->withSession($session)->getJson('/api/v1/cms/articles')->assertForbidden();
        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.role', 'user');

        $this->actingAs($admin)->patchJson($url, ['is_active' => false])->assertOk();
        $guard->forgetUser();
        $this->withSession($session)->getJson('/api/v1/vehicles')->assertForbidden()
            ->assertJsonPath('error.code', 'account_inactive');
        $this->actingAs($admin)->patchJson($url, ['is_active' => true])->assertOk();
        $guard->forgetUser();
        $this->withSession($session)->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', ['email' => $target->email, 'password' => self::PASSWORD])
            ->assertOk()->assertJsonPath('data.role', 'user');
        $this->getJson('/api/v1/vehicles')->assertOk();
    }

    private function user(string $role, bool $active = true): User
    {
        $id = DB::table('users')->insertGetId([
            'role_id' => DB::table('roles')->where('code', $role)->value('id'),
            'name' => 'Administracija ' . Str::uuid(),
            'email' => Str::uuid() . '@example.test',
            'password_hash' => Hash::make(self::PASSWORD),
            'is_active' => $active,
        ]);

        return User::query()->findOrFail($id);
    }
}
