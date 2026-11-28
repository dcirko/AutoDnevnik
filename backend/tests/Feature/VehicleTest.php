<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

final class VehicleTest extends TestCase
{
    use DatabaseTransactions;

    private const ROUTE = '/api/v1/vehicles';
    private const VEHICLE = [
        'name' => 'Gradski auto', 'make' => 'Toyota', 'model' => 'Yaris', 'model_year' => 2020,
        'energy_type' => 'petrol', 'initial_odometer_km' => 0,
        'vin' => 'JTDBR32E720123456', 'license_plate' => null,
    ];

    public function testGuestAndInactiveAccountCannotAccessVehicles(): void
    {
        foreach ([['GET', ''], ['POST', ''], ['GET', '/1'], ['PATCH', '/1'], ['DELETE', '/1']] as [$method, $path]) {
            $this->json($method, self::ROUTE . $path)->assertUnauthorized()
                ->assertJsonPath('error.code', 'unauthenticated');
        }
        $this->actingAs($this->account(active: false))->getJson(self::ROUTE . '/1')
            ->assertForbidden()->assertJsonPath('error.code', 'account_inactive');
    }

    public function testOwnerCanCreateReadEditAndDeleteWithoutExposingPrivateMetadata(): void
    {
        $owner = $this->account();
        $this->actingAs($owner)->getJson(self::ROUTE)->assertOk()->assertExactJson(['data' => []]);

        $response = $this->postJson(self::ROUTE, array_replace(self::VEHICLE, [
            'vin' => strtolower(self::VEHICLE['vin']), 'owner_id' => $this->account()->id,
            'vin_fetched_at' => '2026-01-01 00:00:00',
        ]))->assertCreated()->assertHeader('Cache-Control', 'no-store, private');
        $id = $response->json('data.id');
        $url = self::ROUTE . '/' . $id;
        $response->assertExactJson(['data' => ['id' => $id] + self::VEHICLE]);
        $this->assertDatabaseHas('vehicles', ['id' => $id, 'owner_id' => $owner->id, 'vin_fetched_at' => null]);
        $this->getJson(self::ROUTE)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $id);
        $this->getJson($url)->assertOk()->assertExactJson(['data' => ['id' => $id] + self::VEHICLE]);
        $this->patchJson($url . '?name=Iz%20upita', [])->assertOk()
            ->assertJsonPath('data.name', self::VEHICLE['name']);
        $this->patchJson($url, ['name' => 'Novi naziv', 'vin' => null])
            ->assertOk()->assertJsonPath('data.name', 'Novi naziv')->assertJsonPath('data.vin', null);
        $this->assertDatabaseHas('vehicles', ['id' => $id, 'owner_id' => $owner->id, 'name' => 'Novi naziv', 'vin' => null]);
        $this->deleteJson($url)->assertNoContent();
        $this->assertDatabaseMissing('vehicles', ['id' => $id]);
        $this->getJson($url)->assertNotFound()->assertJsonPath('error.code', 'not_found');
    }

    public function testOtherAccountsCannotReadOrAlterVehicleEvenWithAnElevatedRole(): void
    {
        $owner = $this->account();
        $id = DB::table('vehicles')->insertGetId(self::VEHICLE + ['owner_id' => $owner->id]);
        $url = self::ROUTE . '/' . $id;

        foreach (['user', 'editor', 'admin'] as $role) {
            $other = $this->account($role);
            $this->actingAs($other)->getJson(self::ROUTE)->assertOk()->assertExactJson(['data' => []]);
            $this->getJson($url)->assertNotFound()->assertJsonPath('error.code', 'not_found');
            $this->patchJson($url, ['name' => null])->assertNotFound();
            $this->deleteJson($url)->assertNotFound();
            $this->assertDatabaseHas('vehicles', self::VEHICLE + ['id' => $id, 'owner_id' => $owner->id]);
            $this->postJson(self::ROUTE, self::VEHICLE)->assertCreated();
        }
    }

    public function testValidatesManualInputsAndKeepsVinUniquePerOwner(): void
    {
        $this->travelTo(now('Europe/Zagreb')->setDate(2026, 11, 28));
        $owner = $this->account();
        $this->actingAs($owner)->postJson(self::ROUTE, [
            'make' => str_repeat('x', 81), 'model_year' => 2028, 'energy_type' => 'hybrid',
            'initial_odometer_km' => -1, 'vin' => 'JTDBR32E72012345Q', 'license_plate' => str_repeat('x', 21),
        ])->assertUnprocessable()->assertJsonValidationErrors(
            ['name', 'make', 'model', 'model_year', 'energy_type', 'initial_odometer_km', 'vin', 'license_plate'],
            'error.fields'
        );
        $this->assertDatabaseMissing('vehicles', ['owner_id' => $owner->id]);

        $vehicle = array_replace(self::VEHICLE, ['model_year' => 2027, 'initial_odometer_km' => 4294967295]);
        $id = $this->postJson(self::ROUTE, $vehicle)->assertCreated()->json('data.id');
        $this->patchJson(self::ROUTE . '/' . $id, ['vin' => self::VEHICLE['vin']])->assertOk();
        $this->postJson(self::ROUTE, $vehicle)->assertUnprocessable()->assertJsonValidationErrors('vin', 'error.fields');
        $this->postJson(self::ROUTE, array_replace($vehicle, ['initial_odometer_km' => 4294967296, 'vin' => null]))
            ->assertUnprocessable()->assertJsonValidationErrors('initial_odometer_km', 'error.fields');
        $this->postJson(self::ROUTE, array_replace($vehicle, ['vin' => null]))->assertCreated();
        $this->assertSame(2, DB::table('vehicles')->where('owner_id', $owner->id)->count());
    }

    public function testEnergyTypeChangeIsRejectedAndDeletionRemovesRelatedRecords(): void
    {
        $owner = $this->account();
        $id = DB::table('vehicles')->insertGetId(self::VEHICLE + ['owner_id' => $owner->id]);
        $otherId = DB::table('vehicles')->insertGetId(self::VEHICLE + ['owner_id' => $this->account()->id]);
        foreach ([$id, $otherId] as $vehicleId) {
            $this->addEntries($vehicleId);
        }

        $url = self::ROUTE . '/' . $id;
        $this->actingAs($owner)->patchJson($url, ['name' => 'Promjena', 'energy_type' => 'electricity'])
            ->assertUnprocessable()->assertJsonValidationErrors('energy_type', 'error.fields');
        $this->assertDatabaseHas('vehicles', self::VEHICLE + ['id' => $id]);
        $this->deleteJson($url)->assertNoContent();
        $this->assertDatabaseMissing('vehicles', ['id' => $id]);
        foreach (['energy_entries', 'service_entries', 'expenses', 'reminders'] as $table) {
            $this->assertDatabaseMissing($table, ['vehicle_id' => $id]);
            $this->assertDatabaseHas($table, ['vehicle_id' => $otherId]);
        }
    }

    private function account(string $role = 'user', bool $active = true): User
    {
        $id = DB::table('users')->insertGetId([
            'role_id' => DB::table('roles')->where('code', $role)->value('id'),
            'name' => 'Testni vlasnik',
            'email' => Str::uuid() . '@example.test',
            'password_hash' => str_repeat('x', 60),
            'is_active' => $active,
        ]);

        return User::findOrFail($id);
    }

    private function addEntries(int $vehicleId): void
    {
        $dated = ['vehicle_id' => $vehicleId, 'occurred_on' => '2026-01-01', 'amount_eur' => '10.00'];
        DB::table('energy_entries')->insert($dated + [
            'energy_type' => 'petrol', 'odometer_km' => 20, 'quantity' => '2.0', 'is_full_tank' => false,
        ]);
        DB::table('service_entries')->insert($dated + ['odometer_km' => 20, 'description' => 'Servis']);
        DB::table('expenses')->insert($dated + ['category' => 'parking', 'description' => 'Parking']);
        DB::table('reminders')->insert(['vehicle_id' => $vehicleId, 'title' => 'Servis', 'due_on' => '2027-01-01']);
    }
}
