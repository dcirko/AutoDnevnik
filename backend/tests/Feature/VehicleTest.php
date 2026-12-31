<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

final class VehicleTest extends TestCase
{
    use DatabaseTransactions;

    private const ROUTE = '/api/v1/vehicles';
    private const VEHICLE = [
        'name' => 'Gradski auto', 'make' => 'Toyota', 'model' => 'Yaris', 'production_year' => 2015,
        'model_year' => 2016, 'first_registration_date' => '2017-03-12', 'generation' => 'III',
        'body_type' => 'hatchback', 'body_type_other' => null, 'production_country' => 'FR',
        'engine_code' => 'Demo', 'power_kw' => 81, 'displacement_cc' => 1498,
        'emission_standard' => 'euro6', 'emission_standard_other' => null,
        'transmission' => 'manual', 'transmission_other' => null, 'gear_count' => 6, 'drive_type' => 'fwd',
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
        Http::fake();
        $this->actingAs($owner)->getJson(self::ROUTE)->assertOk()->assertExactJson(['data' => []]);

        $response = $this->postJson(self::ROUTE, array_replace(self::VEHICLE, [
            'vin' => strtolower(self::VEHICLE['vin']), 'owner_id' => $this->account()->id,
            'vin_fetched_at' => '2026-01-01 00:00:00',
        ]))->assertCreated()->assertHeader('Cache-Control', 'no-store, private');
        $id = $response->json('data.id');
        $url = self::ROUTE . '/' . $id;
        $response->assertExactJson(['data' => ['id' => $id, 'has_photo' => false] + self::VEHICLE]);
        $this->assertDatabaseHas('vehicles', ['id' => $id, 'owner_id' => $owner->id, 'vin_fetched_at' => null]);
        $this->getJson(self::ROUTE)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $id);
        $this->getJson($url)->assertOk()->assertExactJson(['data' => ['id' => $id, 'has_photo' => false] + self::VEHICLE]);
        $this->patchJson($url . '?name=Iz%20upita', [])->assertOk()
            ->assertJsonPath('data.name', self::VEHICLE['name']);
        $this->patchJson($url, ['name' => 'Novi naziv', 'vin' => null])
            ->assertOk()->assertJsonPath('data.name', 'Novi naziv')->assertJsonPath('data.vin', null);
        $this->assertDatabaseHas('vehicles', ['id' => $id, 'owner_id' => $owner->id, 'name' => 'Novi naziv', 'vin' => null]);
        Http::assertNothingSent();
        $this->deleteJson($url)->assertNoContent();
        $this->assertDatabaseMissing('vehicles', ['id' => $id]);
        $this->getJson($url)->assertNotFound()->assertJsonPath('error.code', 'not_found');
    }

    public function testVehiclePhotoIsPrivateReplaceableAndDeletedWithVehicle(): void
    {
        $owner = $this->account();
        $id = DB::table('vehicles')->insertGetId(self::VEHICLE + ['owner_id' => $owner->id]);
        $url = self::ROUTE . '/' . $id . '/photo';
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9eQAAAAASUVORK5CYII=', true);
        $file = fn (string $content) => ['file' => UploadedFile::fake()->createWithContent('auto.png', $content)];
        $this->getJson($url)->assertUnauthorized();
        $this->postJson($url, $file($png))->assertUnauthorized();
        $this->deleteJson($url)->assertUnauthorized();
        $this->actingAs($owner)->getJson($url)->assertNotFound();
        $this->postJson($url, $file($png))->assertNoContent();
        $this->addEntries($id);
        $this->getJson(self::ROUTE)->assertJsonPath('data.0.has_photo', true)
            ->assertJsonPath('data.0.current_odometer_km', 20)->assertJsonMissingPath('data.0.content');
        $this->getJson(self::ROUTE . '/' . $id)->assertJsonPath('data.has_photo', true);
        foreach (['tekst', $png . str_repeat('a', 2097152), substr_replace($png, pack('N', 1601), 16, 4)] as $invalid) {
            $this->postJson($url, $file($invalid))->assertUnprocessable()->assertJsonValidationErrors(['file'], 'error.fields');
        }
        $this->actingAs($this->account('admin'))->getJson($url)->assertNotFound();
        $this->postJson($url, $file($png))->assertNotFound();
        $this->deleteJson($url)->assertNotFound();
        $this->actingAs($owner)->get($url)->assertOk()->assertHeader('Content-Type', 'image/png')
            ->assertHeader('Cache-Control', 'no-store, private')->assertContent($png);
        $webp = base64_decode('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', true);
        $this->postJson($url, ['file' => UploadedFile::fake()->createWithContent('auto.webp', $webp)])->assertNoContent();
        $this->get($url)->assertHeader('Content-Type', 'image/webp')->assertContent($webp);
        $this->deleteJson($url)->assertNoContent();
        $this->getJson($url)->assertNotFound();
        $this->postJson($url, $file($png))->assertNoContent();
        $this->deleteJson(self::ROUTE . '/' . $id)->assertNoContent();
        $this->assertDatabaseMissing('vehicle_photos', ['vehicle_id' => $id]);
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
            ['name', 'make', 'model', 'production_year', 'model_year', 'energy_type', 'initial_odometer_km', 'vin', 'license_plate'],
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

    public function testLegacyVehicleRetainsManualVinAndModelYearWithoutLookup(): void
    {
        Http::fake();
        $owner = $this->account();
        $id = DB::table('vehicles')->insertGetId([
            'owner_id' => $owner->id, 'name' => 'Stari', 'make' => 'Demo', 'model' => 'A',
            'model_year' => 2021, 'vin' => self::VEHICLE['vin'], 'energy_type' => 'diesel',
            'initial_odometer_km' => 200, 'vin_fetched_at' => '2026-01-01 00:00:00',
        ]);
        $url = self::ROUTE . '/' . $id;
        $this->actingAs($owner)->postJson(self::ROUTE . '/vin-lookup', ['vin' => self::VEHICLE['vin']])->assertNotFound();
        $this->patchJson($url, ['name' => 'Novi'])->assertOk()
            ->assertJsonPath('data.production_year', null)->assertJsonPath('data.model_year', 2021)
            ->assertJsonPath('data.vin', self::VEHICLE['vin'])->assertJsonMissingPath('data.vin_fetched_at');
        $this->patchJson($url, ['production_year' => 2020])->assertOk()->assertJsonPath('data.production_year', 2020);
        $this->assertDatabaseHas('vehicles', ['id' => $id, 'vin_fetched_at' => '2026-01-01 00:00:00', 'model_year' => 2021]);
        Http::assertNothingSent();
    }

    public function testPartialUpdatesRespectDatesAndOptionalSpecifications(): void
    {
        $this->travelTo(now('Europe/Zagreb')->setDate(2026, 12, 14));
        $this->actingAs($this->account());
        $bad = [
            'production_year' => 2027, 'first_registration_date' => '2026-12-15', 'power_kw' => 1.234,
            'displacement_cc' => 0, 'production_country' => 'ZZ', 'gear_count' => -2, 'drive_type' => 'front',
            'emission_standard' => 'bad', 'body_type' => 'bad', 'transmission' => 'bad',
        ];
        $this->postJson(self::ROUTE, $bad + self::VEHICLE)->assertUnprocessable()
            ->assertJsonValidationErrors(array_keys($bad), 'error.fields');
        $minimal = ['name' => 'EV', 'make' => 'Demo', 'model' => 'E', 'production_year' => 2026,
            'energy_type' => 'electricity', 'initial_odometer_km' => 0];
        $this->postJson(self::ROUTE, $minimal)->assertCreated()->assertJsonPath('data.model_year', null)
            ->assertJsonPath('data.vin', null)->assertJsonPath('data.power_kw', null);
        $this->postJson(self::ROUTE, $minimal + ['displacement_cc' => 900, 'emission_standard' => 'euro6'])
            ->assertUnprocessable()->assertJsonValidationErrors(['displacement_cc', 'emission_standard'], 'error.fields');
        $id = $this->postJson(self::ROUTE, self::VEHICLE)->assertCreated()->json('data.id');
        $url = self::ROUTE . '/' . $id;
        foreach ([
            ['production_year' => 2018], ['production_year' => null], ['first_registration_date' => '2014-12-31'],
            ['first_registration_date' => '2025-02-29'], ['body_type' => 'other'], ['transmission_other' => 'X'],
        ] as $invalid) {
            $this->patchJson($url, $invalid)->assertUnprocessable();
            $this->assertDatabaseHas('vehicles', self::VEHICLE + ['id' => $id]);
        }
        $this->patchJson($url, ['body_type' => 'other', 'body_type_other' => 'Targa', 'power_kw' => 110.32])
            ->assertOk()->assertJsonPath('data.power_kw', 110.32)->assertJsonPath('data.body_type_other', 'Targa');
        $this->patchJson($url, ['energy_type' => 'electricity', 'body_type' => 'coupe', 'model_year' => null])
            ->assertOk()->assertJsonPath('data.displacement_cc', null)->assertJsonPath('data.emission_standard', null)
            ->assertJsonPath('data.body_type_other', null)->assertJsonPath('data.model_year', null);
        $this->getJson(self::ROUTE)->assertOk()->assertJsonPath('data.0.production_year', 2015);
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
