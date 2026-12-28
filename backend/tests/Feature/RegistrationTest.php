<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

final class RegistrationTest extends TestCase
{
    use DatabaseTransactions;

    public function testRegistrationStoresARegularAccountWithAHashedPassword(): void
    {
        $account = $this->accountDetails();
        $response = $this->postJson('/api/v1/auth/register', $account + ['role_id' => DB::table('roles')
            ->where('code', 'admin')->value('id')]);
        $user = DB::table('users')->where('email', $account['email'])->first();

        $response->assertCreated();
        $this->assertNotNull($user);
        $response->assertExactJson(['data' => ['id' => $user->id, 'name' => 'Testni korisnik', 'email' => $user->email]]);
        $this->assertSame('user', DB::table('roles')->where('id', $user->role_id)->value('code'));
        $this->assertTrue((bool) $user->is_active);
        $this->assertNotSame($account['password'], $user->password_hash);
        $this->assertTrue(Hash::check($account['password'], $user->password_hash));
    }

    public function testRegistrationRejectsInvalidFieldsAndDoesNotCreateAnAccount(): void
    {
        $account = $this->accountDetails();
        $account['name'] = '';
        $account['password_confirmation'] = 'Druga testna lozinka';

        $this->postJson('/api/v1/auth/register', $account)->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonValidationErrors(['name', 'password'], 'error.fields');
        $this->assertDatabaseMissing('users', ['email' => $account['email']]);
    }

    public function testRegistrationRejectsAnAlreadyRegisteredEmail(): void
    {
        $account = $this->accountDetails();
        $this->postJson('/api/v1/auth/register', $account)->assertCreated();
        $account['email'] = strtoupper($account['email']);

        $this->postJson('/api/v1/auth/register', $account)->assertUnprocessable()
            ->assertJsonValidationErrors('email', 'error.fields');
        $this->assertSame(1, DB::table('users')->where('email', $account['email'])->count());
    }

    public function testRegistrationRequiresMixedCaseNumberAndSymbol(): void
    {
        foreach (['kratKa1!', 'malaslova123!', 'VELIKASLOVA123!', 'NemaZnamenke!', 'Bez simbola 123'] as $password) {
            $input = [...$this->accountDetails(), 'password' => $password, 'password_confirmation' => $password];
            $this->postJson('/api/v1/auth/register', $input)->assertUnprocessable()
                ->assertJsonValidationErrors('password', 'error.fields');
            $this->assertDatabaseMissing('users', ['email' => $input['email']]);
        }
    }

    private function accountDetails(): array
    {
        return [
            'name' => 'Testni korisnik',
            'email' => 'registration-' . Str::uuid() . '@example.test',
            'password' => 'Šifra za test 1!',
            'password_confirmation' => 'Šifra za test 1!',
        ];
    }
}
