<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Tests\TestCase;

final class AccountTest extends TestCase
{
    use DatabaseTransactions;

    private const PASSWORD = ' Testna lozinka 123 ';
    private const AUTH = '/api/v1/auth';

    public function testLoginRenewsSessionAndLogoutInvalidatesIt(): void
    {
        [$id, $email] = $this->createAccount();
        $this->withSession(['_token' => Str::random(40)]);
        $originalSession = session()->getId();

        $this->postJson(self::AUTH . '/login', ['email' => $email, 'password' => self::PASSWORD])
            ->assertOk()->assertExactJson(['data' => [
                'id' => $id, 'name' => 'Testni račun', 'email' => $email, 'role' => 'user',
            ]]);
        $this->assertNotSame($originalSession, session()->getId());
        Auth::forgetGuards();
        $this->getJson(self::AUTH . '/me')->assertOk()->assertJsonPath('data.id', $id);

        $authenticatedSession = session()->getId();
        $this->postJson(self::AUTH . '/logout')->assertNoContent();
        $this->assertNotSame($authenticatedSession, session()->getId());
        Auth::forgetGuards();
        $this->getJson(self::AUTH . '/me')->assertUnauthorized()->assertJsonPath('error.code', 'unauthenticated');
    }

    public function testLoginRejectsInvalidCredentialsWithoutRevealingAccountStatus(): void
    {
        [, $email] = $this->createAccount();
        [, $inactiveEmail] = $this->createAccount(active: false);

        foreach ([[$email, 'pogrešna'], [$inactiveEmail, self::PASSWORD], ['missing@example.test', self::PASSWORD]] as [$address, $password]) {
            $this->postJson(self::AUTH . '/login', ['email' => $address, 'password' => $password])
                ->assertUnauthorized()->assertJsonPath('error.code', 'invalid_credentials');
            $this->assertGuest();
        }

        $this->postJson(self::AUTH . '/login', ['email' => $email, 'password' => str_repeat('a', 73)])
            ->assertUnprocessable()->assertJsonValidationErrors('password', 'error.fields');
    }

    public function testLoginLimitsRequestsAndReturnsRetryAfter(): void
    {
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->postJson(self::AUTH . '/login')->assertUnprocessable();
        }
        $this->postJson(self::AUTH . '/login')->assertTooManyRequests()->assertHeader('Retry-After')
            ->assertJsonPath('error.code', 'too_many_requests');
    }

    public function testProfileUpdatesOnlyTheSignedInAccount(): void
    {
        [$id, $email] = $this->createAccount();
        [$otherId, $otherEmail] = $this->createAccount('editor');
        $this->actingAs(User::findOrFail($id));

        $this->patchJson(self::AUTH . '/me', ['name' => 'Nedopušten unos', 'email' => $otherEmail])
            ->assertUnprocessable()->assertJsonValidationErrors('email', 'error.fields');
        $this->assertDatabaseHas('users', ['id' => $id, 'name' => 'Testni račun', 'email' => $email]);

        $this->patchJson(self::AUTH . '/me', ['id' => $otherId, 'name' => 'Novo ime', 'email' => $email, 'role_id' => 3, 'is_active' => false])
            ->assertOk()->assertJsonPath('data.id', $id)->assertJsonPath('data.role', 'user');
        $this->assertDatabaseHas('users', ['id' => $id, 'name' => 'Novo ime', 'is_active' => true]);
        $this->assertDatabaseHas('users', ['id' => $otherId, 'name' => 'Testni račun', 'email' => $otherEmail]);
    }

    public function testPasswordChangeRequiresCurrentPasswordAndMatchingConfirmation(): void
    {
        [$id, $email] = $this->createAccount();
        $this->postJson(self::AUTH . '/login', ['email' => $email, 'password' => self::PASSWORD])->assertOk();
        $newPassword = ' Nova testna lozinka 2! ';
        $change = ['password' => $newPassword, 'password_confirmation' => $newPassword];

        $this->patchJson(self::AUTH . '/password', $change + ['current_password' => 'pogrešna'])
            ->assertUnprocessable()->assertJsonValidationErrors('current_password', 'error.fields');
        $this->patchJson(self::AUTH . '/password', [...$change, 'password_confirmation' => 'druga', 'current_password' => self::PASSWORD])
            ->assertUnprocessable()->assertJsonValidationErrors('password', 'error.fields');
        $this->assertTrue(Hash::check(self::PASSWORD, User::findOrFail($id)->getAuthPassword()));

        $this->patchJson(self::AUTH . '/password', [
            'current_password' => self::PASSWORD, 'password' => self::PASSWORD, 'password_confirmation' => self::PASSWORD,
        ])->assertUnprocessable()->assertJsonValidationErrors('password', 'error.fields');
        $sessionBeforeChange = session()->getId();
        self::assertSame(0, User::findOrFail($id)->session_version);
        $this->patchJson(self::AUTH . '/password', $change + ['current_password' => self::PASSWORD])->assertNoContent();
        self::assertSame(1, User::findOrFail($id)->session_version);
        self::assertSame(1, session('account_session_version'));
        $this->assertNotSame($sessionBeforeChange, session()->getId());
        $this->assertTrue(Hash::check($newPassword, User::findOrFail($id)->getAuthPassword()));
        Auth::forgetGuards();
        $this->getJson(self::AUTH . '/me')->assertOk()->assertJsonPath('data.id', $id);
        $this->postJson(self::AUTH . '/logout')->assertNoContent();
        $this->postJson(self::AUTH . '/login', ['email' => $email, 'password' => self::PASSWORD])->assertUnauthorized();
        $this->postJson(self::AUTH . '/login', ['email' => $email, 'password' => $newPassword])->assertOk();
    }

    public function testProtectedRoutesRequireLoginAndReadRoleAndActivityFromDatabase(): void
    {
        foreach ([['GET', '/me'], ['PATCH', '/me'], ['PATCH', '/password'], ['POST', '/logout']] as [$method, $path]) {
            $this->json($method, self::AUTH . $path)->assertUnauthorized()->assertJsonPath('error.code', 'unauthenticated');
        }

        [$id, $email] = $this->createAccount('editor');
        $this->postJson(self::AUTH . '/login', ['email' => $email, 'password' => self::PASSWORD])->assertOk();
        DB::table('users')->where('id', $id)->update(['role_id' => $this->roleId('user')]);
        Auth::forgetGuards();
        $this->getJson(self::AUTH . '/me')->assertOk()->assertJsonPath('data.role', 'user');

        DB::table('users')->where('id', $id)->update(['is_active' => false]);
        Auth::forgetGuards();
        $this->getJson(self::AUTH . '/me')->assertForbidden()->assertJsonPath('error.code', 'account_inactive');
        DB::table('users')->where('id', $id)->update(['is_active' => true]);
        Auth::forgetGuards();
        $this->getJson(self::AUTH . '/me')->assertUnauthorized();
    }

    public function testVehicleAccessRequiresOwnershipEvenForAdministratorsAndEditors(): void
    {
        [$ownerId] = $this->createAccount();
        $vehicle = new Vehicle(['owner_id' => $ownerId]);
        $this->assertTrue(Gate::forUser(User::findOrFail($ownerId))->allows('access', $vehicle));

        foreach (['user', 'editor', 'admin'] as $role) {
            [$otherId] = $this->createAccount($role);
            $other = User::findOrFail($otherId);
            $this->assertFalse(Gate::forUser($other)->allows('access', $vehicle));
            $this->assertTrue(Gate::forUser($other)->allows('access', new Vehicle(['owner_id' => $otherId])));
        }
    }

    public function testRoleRestrictionUsesTheCurrentRoleInAnOpenSession(): void
    {
        Route::get('/test-admin', fn () => response()->noContent())->middleware('web', 'account:admin');
        [$id, $email] = $this->createAccount('admin');
        $this->postJson(self::AUTH . '/login', ['email' => $email, 'password' => self::PASSWORD])->assertOk();
        $this->getJson('/test-admin')->assertNoContent();

        DB::table('users')->where('id', $id)->update(['role_id' => $this->roleId('editor')]);
        Auth::forgetGuards();
        $this->getJson('/test-admin')->assertForbidden()->assertJsonPath('error.code', 'forbidden');
        $this->getJson(self::AUTH . '/me')->assertOk()->assertJsonPath('data.role', 'editor');
    }

    private function createAccount(string $role = 'user', bool $active = true): array
    {
        $email = 'account-' . Str::uuid() . '@example.test';
        $id = DB::table('users')->insertGetId([
            'name' => 'Testni račun', 'email' => $email, 'role_id' => $this->roleId($role),
            'password_hash' => Hash::make(self::PASSWORD), 'is_active' => $active,
        ]);

        return [$id, $email];
    }

    private function roleId(string $role): int
    {
        return DB::table('roles')->where('code', $role)->value('id');
    }
}
