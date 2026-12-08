<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

final class VehicleRecordsTest extends TestCase
{
    use DatabaseTransactions;

    private const SERVICE = [
        'occurred_on' => '2026-04-04', 'amount_eur' => '74.60', 'odometer_km' => 1300,
        'description' => 'Zamjena ulja', 'workshop' => 'Radionica',
    ];
    private const FUEL = [
        'occurred_on' => '2026-04-05', 'amount_eur' => '27.15', 'odometer_km' => 1450,
        'quantity' => '18.700', 'is_full_tank' => false, 'note' => null,
    ];
    private const EXPENSE = [
        'occurred_on' => '2026-04-06', 'amount_eur' => '4.40', 'category' => 'parking',
        'description' => 'Parkiranje', 'odometer_km' => null,
    ];

    public function testOwnerCanUseEachRecordTypeAndSummaryCountsEachAmountOnce(): void
    {
        $url = $this->vehicleUrl($this->account());
        $this->getJson($url . '/records-summary')->assertOk()->assertExactJson([
            'data' => ['current_odometer_km' => 1000, 'total_cost_eur' => '0.00'],
        ]);

        $locations = [];
        foreach (['services' => self::SERVICE, 'energy' => self::FUEL, 'expenses' => self::EXPENSE] as $kind => $input) {
            $collection = $url . '/records/' . $kind;
            $this->getJson($collection)->assertOk()->assertExactJson([
                'data' => [], 'meta' => ['page' => 1, 'last_page' => 1, 'per_page' => 20, 'total' => 0],
            ]);
            $created = $this->postJson($collection . '?amount_eur=999', $input + ['vehicle_id' => 0])
                ->assertCreated()->assertHeader('Cache-Control', 'no-store, private');
            $expected = ['id' => $created->json('data.id')] + $input;
            if ($kind === 'energy') {
                $expected += ['energy_type' => 'petrol', 'unit' => 'l'];
            }
            $created->assertExactJson(['data' => $expected]);
            $locations[$kind] = $collection . '/' . $expected['id'];
            $this->getJson($locations[$kind])->assertOk()->assertExactJson(['data' => $expected]);
            $this->getJson($collection)->assertOk()->assertJsonPath('data.0.id', $expected['id']);
        }

        $this->getJson($url . '/records-summary')->assertOk()->assertExactJson([
            'data' => ['current_odometer_km' => 1450, 'total_cost_eur' => '106.15'],
        ]);
        $this->patchJson($locations['services'] . '?amount_eur=999', ['workshop' => null, 'odometer_km' => 1650])
            ->assertOk()->assertJsonPath('data.amount_eur', '74.60')->assertJsonPath('data.workshop', null);
        $this->patchJson($locations['energy'], ['quantity' => '20.12', 'is_full_tank' => true, 'amount_eur' => '30'])
            ->assertOk()->assertJsonPath('data.quantity', '20.120')->assertJsonPath('data.is_full_tank', true)
            ->assertJsonPath('data.amount_eur', '30.00');
        $this->patchJson($locations['expenses'], ['category' => 'toll', 'description' => 'Cestarina'])
            ->assertOk()->assertJsonPath('data.category', 'toll');
        $this->getJson($url . '/records-summary')->assertOk()->assertExactJson([
            'data' => ['current_odometer_km' => 1650, 'total_cost_eur' => '109.00'],
        ]);
        foreach ($locations as $location) {
            $this->deleteJson($location)->assertNoContent();
            $this->getJson($location)->assertNotFound();
        }
        $this->getJson($url . '/records-summary')->assertOk()->assertJsonPath('data.total_cost_eur', '0.00');
    }

    public function testValidatesEachRecordAndDerivesEnergyFromVehicle(): void
    {
        $owner = $this->account();
        $fuel = $this->vehicleUrl($owner) . '/records';
        $electric = $this->vehicleUrl($owner, 'electricity') . '/records/energy';
        $this->postJson($fuel . '/services', [
            'occurred_on' => '2026-02-30', 'amount_eur' => '0.005', 'odometer_km' => -1, 'workshop' => str_repeat('a', 151),
        ])->assertUnprocessable()->assertJsonValidationErrors(
            ['occurred_on', 'amount_eur', 'odometer_km', 'description', 'workshop'],
            'error.fields'
        );
        $this->postJson($fuel . '/expenses', array_replace(self::EXPENSE, ['category' => 'service', 'amount_eur' => '-1']))
            ->assertUnprocessable()->assertJsonValidationErrors(['category', 'amount_eur'], 'error.fields');
        $this->postJson($fuel . '/energy', array_replace(self::FUEL, ['quantity' => '0.000', 'is_full_tank' => null]))
            ->assertUnprocessable()->assertJsonValidationErrors('quantity', 'error.fields');
        $this->postJson($fuel . '/energy', array_replace(self::FUEL, ['is_full_tank' => null]))
            ->assertUnprocessable()->assertJsonValidationErrors('is_full_tank', 'error.fields');
        $this->postJson($electric, self::FUEL)->assertUnprocessable()->assertJsonValidationErrors('is_full_tank', 'error.fields');
        $charge = $this->postJson($electric, array_replace(self::FUEL, ['is_full_tank' => null]) + ['energy_type' => 'diesel', 'unit' => 'l'])
            ->assertCreated()->assertJsonPath('data.energy_type', 'electricity')->assertJsonPath('data.unit', 'kWh')
            ->assertJsonPath('data.is_full_tank', null);
        $this->patchJson($electric . '/' . $charge->json('data.id'), ['is_full_tank' => true])
            ->assertUnprocessable()->assertJsonValidationErrors('is_full_tank', 'error.fields');
        $this->getJson($electric)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.is_full_tank', null);
        $this->getJson($fuel . '/energy')->assertOk()->assertJsonPath('data', []);
        $this->getJson($fuel . '/services?page=0')->assertUnprocessable()->assertJsonValidationErrors('page', 'error.fields');
        $this->getJson($fuel . '/unknown')->assertNotFound();
    }

    public function testRejectsForeignVehiclesAndRecordsEvenForAnAdministrator(): void
    {
        $owner = $this->account();
        $vehicle = $this->vehicleUrl($owner);
        $otherOwned = $this->vehicleUrl($owner);
        $collection = $vehicle . '/records/services';
        $id = $this->postJson($collection, self::SERVICE)->assertCreated()->json('data.id');
        $this->getJson($otherOwned . '/records/services/' . $id)->assertNotFound();
        $this->patchJson($otherOwned . '/records/services/' . $id, ['description' => 'Tuđi zapis'])->assertNotFound();
        $this->deleteJson($otherOwned . '/records/services/' . $id)->assertNotFound();

        $this->actingAs($this->account('admin'));
        $this->getJson($collection)->assertNotFound();
        $this->postJson($collection, [])->assertNotFound();
        $this->getJson($vehicle . '/records-summary')->assertNotFound();
        $this->getJson($collection . '/' . $id)->assertNotFound();
        $this->patchJson($collection . '/' . $id, [])->assertNotFound();
        $this->deleteJson($collection . '/' . $id)->assertNotFound();
        $this->assertDatabaseHas('service_entries', ['id' => $id] + self::SERVICE);

        $this->actingAs($this->account(active: false))->getJson($collection)->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->getJson($collection)->assertUnauthorized();
        $this->postJson($collection, [])->assertUnauthorized();
    }

    public function testPaginatesExistingEntriesAndVehicleDeletionRemovesThem(): void
    {
        $vehicle = $this->vehicleUrl($this->account());
        $vehicleId = (int) basename($vehicle);
        $id = DB::table('service_entries')->insertGetId(self::SERVICE + ['vehicle_id' => $vehicleId]);
        DB::table('service_entries')->insert(array_fill(0, 20, self::SERVICE + ['vehicle_id' => $vehicleId]));
        DB::table('expenses')->insert(self::EXPENSE + ['vehicle_id' => $vehicleId]);
        DB::table('energy_entries')->insert(self::FUEL + ['vehicle_id' => $vehicleId, 'energy_type' => 'petrol']);

        $collection = $vehicle . '/records/services';
        $this->getJson($collection)->assertOk()->assertJsonCount(20, 'data')
            ->assertJsonPath('meta', ['page' => 1, 'last_page' => 2, 'per_page' => 20, 'total' => 21]);
        $this->getJson($collection . '?page=2')->assertOk()->assertJsonPath('data.0.id', $id);
        $this->getJson($vehicle . '/records-summary')->assertOk()->assertJsonPath('data.total_cost_eur', '1598.15');
        $this->deleteJson($vehicle)->assertNoContent();
        foreach (['service_entries', 'energy_entries', 'expenses'] as $table) {
            $this->assertDatabaseMissing($table, ['vehicle_id' => $vehicleId]);
        }
    }

    private function vehicleUrl(User $owner, string $energyType = 'petrol'): string
    {
        $this->actingAs($owner);
        $id = DB::table('vehicles')->insertGetId([
            'owner_id' => $owner->id, 'name' => 'Auto', 'make' => 'Toyota', 'model' => 'Yaris',
            'model_year' => 2020, 'energy_type' => $energyType, 'initial_odometer_km' => 1000,
        ]);

        return '/api/v1/vehicles/' . $id;
    }

    private function account(string $role = 'user', bool $active = true): User
    {
        return User::findOrFail(DB::table('users')->insertGetId([
            'role_id' => DB::table('roles')->where('code', $role)->value('id'),
            'name' => 'Testni vlasnik', 'email' => Str::uuid() . '@example.test',
            'password_hash' => str_repeat('x', 60), 'is_active' => $active,
        ]));
    }
}
