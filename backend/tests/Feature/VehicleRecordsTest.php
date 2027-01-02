<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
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
                $expected += ['energy_type' => 'petrol', 'unit' => 'l', 'fuel_grade' => null];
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

    public function testRecordFiltersApplyBeforePaginationAndKeepVehicleTotalsSeparate(): void
    {
        $owner = $this->account();
        $url = $this->vehicleUrl($owner);
        $other = $this->vehicleUrl($owner);
        $entry = ['workshop' => 'Auto 10%_!', 'vehicle_id' => (int) basename($url)] + self::SERVICE;
        $first = DB::table('service_entries')->insertGetId(['amount_eur' => '100.00'] + $entry);
        DB::table('service_entries')->insert(array_fill(0, 20, $entry));
        foreach ([
            ['vehicle_id' => (int) basename($other)],
            ['workshop' => 'Auto 1000!'],
            ['occurred_on' => '2026-04-03'],
            ['occurred_on' => '2026-04-05'],
        ] as $change) {
            DB::table('service_entries')->insert($change + $entry);
        }
        $query = $url . '/records/services?q=10%25_!&from=2026-04-04&to=2026-04-04';
        $this->getJson($query . '&sort=amount_desc')->assertOk()->assertJsonPath('meta.total', 21)
            ->assertJsonPath('data.0.id', $first);
        $this->getJson($query . '&sort=amount_asc&page=2')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $first);
        $this->getJson($url . '/records/services?q=ulja&sort=oldest')->assertOk()
            ->assertJsonPath('data.0.occurred_on', '2026-04-03')->assertJsonPath('meta.total', 24);
        $this->getJson($url . '/dashboard')->assertOk()->assertJsonPath('data.services_eur', '1815.80');
        $this->actingAs($this->account('admin'))->getJson($query)->assertNotFound();
        $this->app['auth']->forgetGuards();
        $this->getJson($query)->assertUnauthorized();
    }

    public function testRecordFiltersRespectKindAndEnergyType(): void
    {
        $owner = $this->account();
        $records = $this->vehicleUrl($owner) . '/records';
        $this->postJson($records . '/expenses', self::EXPENSE)->assertCreated();
        $this->getJson($records . '/expenses?category=toll')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($records . '/expenses?category=parking&q=park')->assertOk()->assertJsonPath('meta.total', 1);
        $this->postJson($records . '/energy', ['fuel_grade' => 'lpg', 'note' => 'Istra'] + self::FUEL)->assertCreated();
        $this->getJson($records . '/energy?fuel_grade=lpg&q=Istra')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson($records . '/energy?fuel_grade=eurosuper_95')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($records . '/energy?q=Zagreb')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($records . '/energy?category=toll&fuel_grade=eurodiesel&sort=bad&q[]=1&from=2026-05-01&to=2026-04-30')
            ->assertUnprocessable()->assertJsonValidationErrors(['category', 'fuel_grade', 'sort', 'q', 'to'], 'error.fields');
        $electric = $this->vehicleUrl($owner, 'electricity');
        $this->getJson($electric . '/records/energy?fuel_grade=lpg')->assertUnprocessable();
        $this->getJson($records . '/expenses?from=2026-02-30&category=bad')->assertUnprocessable()
            ->assertJsonValidationErrors(['category', 'from'], 'error.fields');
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

    public function testDashboardCountsOnlySelectedCostsAndUsesWholeFuelIntervals(): void
    {
        $url = $this->vehicleUrl($this->account());
        $dashboard = $url . '/dashboard';
        $this->getJson($dashboard . '?from=2026-03-01&to=2026-02-01')->assertUnprocessable();
        $this->getJson($dashboard . '?to=2026-02-30')->assertUnprocessable();
        $this->getJson($dashboard)->assertOk()->assertJsonPath('data.total_cost_eur', '0.00')
            ->assertJsonPath('data.litres_per_100_km', null);
        $this->postJson($url . '/records/services', self::SERVICE)->assertCreated();
        $this->postJson($url . '/records/expenses', self::EXPENSE)->assertCreated();
        foreach ([[5, 1500, '42', true], [6, 1750, '10', false], [6, 2000, '20', true], [7, 2100, '5', false]] as [$day, $km, $litres, $full]) {
            $this->postJson($url . '/records/energy', [
                'occurred_on' => '2026-04-0' . $day, 'odometer_km' => $km, 'quantity' => $litres, 'is_full_tank' => $full,
            ] + self::FUEL)->assertCreated();
        }
        $this->getJson($dashboard . '?from=2026-04-05&to=2026-04-06')->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')->assertExactJson(['data' => [
                'current_odometer_km' => 2100, 'total_cost_eur' => '85.85', 'services_eur' => '0.00',
                'energy_eur' => '81.45', 'expenses_eur' => '4.40', 'litres_per_100_km' => 6,
                'charged_kwh' => null, 'reminders' => [],
            ]]);
        $this->getJson($dashboard)->assertJsonPath('data.total_cost_eur', '187.60')->assertJsonPath('data.litres_per_100_km', 6);
        $this->getJson($dashboard . '?from=2026-04-06')->assertJsonPath('data.litres_per_100_km', null);
        $this->postJson($url . '/records/energy', ['occurred_on' => '2026-04-08', 'odometer_km' => 1600, 'is_full_tank' => true] + self::FUEL)->assertCreated();
        $this->getJson($dashboard)->assertJsonPath('data.litres_per_100_km', null);
        $electric = $this->vehicleUrl($this->account(), 'electricity');
        $this->postJson($electric . '/records/energy', ['is_full_tank' => null] + self::FUEL)->assertCreated();
        $this->getJson($electric . '/dashboard')->assertJsonPath('data.charged_kwh', '18.700')
            ->assertJsonPath('data.litres_per_100_km', null)->assertJsonPath('data.total_cost_eur', '27.15');
    }

    public function testReminderThresholdsCompletionAndReopening(): void
    {
        $this->travelTo(Carbon::parse('2026-04-04 22:30:00 UTC'));
        $url = $this->vehicleUrl($this->account());
        $collection = $url . '/reminders';
        $input = ['title' => 'Servis', 'completed' => false];
        $this->postJson($collection, $input)->assertUnprocessable();
        $this->postJson($collection, ['due_odometer_km' => -1] + $input)->assertUnprocessable();
        $id = $this->postJson($collection, ['due_on' => '2026-05-06', 'due_odometer_km' => 2001] + $input)
            ->assertCreated()->json('data.id');
        $item = $collection . '/' . $id;
        $check = function (string $status, bool $date = false, bool $distance = false) use ($url): void {
            $this->getJson($url . '/dashboard?to=2025-01-01')->assertOk()->assertJsonPath('data.reminders.0.status', $status)
                ->assertJsonPath('data.reminders.0.date_reached', $date)->assertJsonPath('data.reminders.0.distance_reached', $distance);
        };
        $check('open');
        $this->putJson($item, ['due_on' => '2026-05-05'] + $input)->assertNoContent();
        $check('soon');
        $this->putJson($item, ['due_odometer_km' => 2000] + $input)->assertNoContent();
        $check('soon');
        $this->putJson($item, ['due_on' => '2026-04-05', 'due_odometer_km' => 1300] + $input)->assertNoContent();
        $check('due', true);
        $this->postJson($url . '/records/services', self::SERVICE)->assertCreated();
        $check('due', true, true);
        $this->putJson($item, ['due_odometer_km' => 1300] + $input)->assertNoContent();
        $check('due', false, true);
        $this->putJson($item, ['due_on' => '2026-04-05', 'completed' => true] + $input)->assertNoContent();
        $check('completed', true);
        $this->putJson($item, ['due_on' => '2026-04-05'] + $input)->assertNoContent();
        $check('due', true);
        $this->deleteJson($item)->assertNoContent();
        $this->getJson($url . '/dashboard')->assertJsonPath('data.reminders', []);
    }

    public function testDashboardAndRemindersArePrivateAndBoundToTheVehicle(): void
    {
        $owner = $this->account();
        $vehicle = $this->vehicleUrl($owner);
        $other = $this->vehicleUrl($owner);
        $input = ['title' => 'Gume', 'due_odometer_km' => 2000, 'completed' => false];
        $id = $this->postJson($vehicle . '/reminders', $input)->assertCreated()->json('data.id');
        $path = '/reminders/' . $id;
        $this->putJson($other . $path, ['title' => 'Drugo'] + $input)->assertNotFound();
        $this->deleteJson($other . $path)->assertNotFound();
        $this->actingAs($this->account('admin'));
        $this->getJson($vehicle . '/dashboard')->assertNotFound();
        $this->postJson($vehicle . '/reminders', $input)->assertNotFound();
        $this->putJson($vehicle . $path, ['title' => 'Drugo'] + $input)->assertNotFound();
        $this->deleteJson($vehicle . $path)->assertNotFound();
        $this->assertDatabaseHas('reminders', ['id' => $id, 'title' => 'Gume', 'completed_at' => null]);
        $this->app['auth']->forgetGuards();
        $this->getJson($vehicle . '/dashboard')->assertUnauthorized();
        $this->postJson($vehicle . '/reminders', $input)->assertUnauthorized();
    }

    public function testPetrolAndLpgDoNotShareFullTankIntervals(): void
    {
        $url = $this->vehicleUrl($this->account());
        foreach (['lpg', 'eurosuper_95'] as $index => $grade) {
            $this->postJson($url . '/records/energy', [
                ...self::FUEL, 'odometer_km' => 1000 + $index * 200, 'is_full_tank' => true, 'fuel_grade' => $grade,
            ])->assertCreated();
        }
        $this->getJson($url . '/dashboard')->assertOk()->assertJsonPath('data.litres_per_100_km', null);
    }

    public function testFuelGradeMatchesVehicleAndAdBlueIsAnExpense(): void
    {
        $owner = $this->account();
        $url = $this->vehicleUrl($owner) . '/records';
        $entry = $this->postJson($url . '/energy', self::FUEL + ['fuel_grade' => 'eurosuper_95'])
            ->assertCreated()->assertJsonPath('data.fuel_grade', 'eurosuper_95')->json('data.id');
        $item = $url . '/energy/' . $entry;
        foreach (['eurodiesel', 'adblue', 'unknown'] as $grade) {
            $this->patchJson($item, ['fuel_grade' => $grade, 'amount_eur' => '50'])
                ->assertUnprocessable()->assertJsonValidationErrors('fuel_grade', 'error.fields');
        }
        $this->assertDatabaseHas('energy_entries', ['id' => $entry, 'fuel_grade' => 'eurosuper_95', 'amount_eur' => '27.15']);
        $this->patchJson($item, ['fuel_grade' => 'lpg'])->assertOk()->assertJsonPath('data.fuel_grade', 'lpg');
        $this->getJson($url . '/energy')->assertJsonPath('data.0.fuel_grade', 'lpg');
        $this->postJson($this->vehicleUrl($owner, 'electricity') . '/records/energy', [
            ...self::FUEL, 'is_full_tank' => null, 'fuel_grade' => 'lpg',
        ])->assertUnprocessable()->assertJsonValidationErrors('fuel_grade', 'error.fields');
        $diesel = $this->vehicleUrl($owner, 'diesel');
        $this->postJson($diesel . '/records/energy', self::FUEL + ['fuel_grade' => 'hvo100'])->assertCreated();
        $this->postJson($diesel . '/records/expenses', [...self::EXPENSE, 'category' => 'adblue'])->assertCreated();
        $this->getJson($diesel . '/records-summary')->assertJsonPath('data.total_cost_eur', '31.55');
    }

    public function testOnlyOwnerGetsCurrentStationPricesForVehicleFuel(): void
    {
        $owner = $this->account();
        $url = $this->vehicleUrl($owner) . '/fuel-prices';
        $this->actingAs($this->account())->getJson($url)->assertNotFound();
        $this->app['auth']->forgetGuards();
        $this->getJson($url)->assertUnauthorized();
        $catalog = [
            'obvezniks' => [['id' => 7, 'naziv' => 'Distributer']],
            'gorivos' => [
                ['id' => 1, 'naziv' => 'Super 95', 'vrsta_goriva_id' => 1],
                ['id' => 2, 'naziv' => 'Super 95 Premium', 'vrsta_goriva_id' => 1],
                ['id' => 3, 'naziv' => 'Dizel', 'vrsta_goriva_id' => 8],
            ],
            'postajas' => [[
                'obveznik_id' => 7, 'mjesto' => 'Split', 'naziv' => 'Postaja', 'adresa' => 'Ulica 1',
                'cjenici' => [
                    ['gorivo_id' => 1, 'cijena' => 1.5], ['gorivo_id' => 2, 'cijena' => 1.699],
                    ['gorivo_id' => 3, 'cijena' => 1.6], ['gorivo_id' => 1, 'cijena' => 0],
                    ['gorivo_id' => 4, 'cijena' => 1.6],
                ],
            ]],
        ];
        Http::fake(['https://webservis.mzoe-gor.hr/data.gz' => Http::response(
            gzencode(json_encode($catalog, JSON_THROW_ON_ERROR)),
            200,
            ['Last-Modified' => now()->toRfc7231String()]
        )]);
        $this->actingAs($owner)->getJson($url)->assertOk()->assertJsonCount(2, 'data.offers')
            ->assertJsonPath('data.offers.0.station', 'Split · Distributer · Postaja · Ulica 1')
            ->assertJsonPath('data.offers.0.price_eur', '1.500')
            ->assertJsonPath('data.offers.1.fuel_grade', 'eurosuper_95_premium');
        $this->getJson($this->vehicleUrl($owner, 'diesel') . '/fuel-prices')->assertOk()
            ->assertJsonCount(1, 'data.offers')->assertJsonPath('data.offers.0.product', 'Dizel');
        Http::assertSentCount(1);
    }

    public function testUnavailableOrInvalidFuelPricesDoNotPreventRecordingFuel(): void
    {
        $url = $this->vehicleUrl($this->account());
        Http::fakeSequence()->pushStatus(503)->push('broken')->push(gzencode('{}'));
        for ($i = 0; $i < 3; $i++) {
            $this->getJson($url . '/fuel-prices')->assertServiceUnavailable();
            $this->travel(15)->seconds();
        }
        $this->postJson($url . '/records/energy', self::FUEL)->assertCreated();
    }

    public function testHistoryGroupsActualCostsAndKeepsRecentEntriesOutsidePeriod(): void
    {
        $url = $this->vehicleUrl($this->account());
        $this->postJson($url . '/records/services', self::SERVICE)->assertCreated();
        $this->postJson($url . '/records/expenses', ['occurred_on' => '2026-05-01'] + self::EXPENSE)->assertCreated();
        foreach ([[1100, true], [1200, false], [1500, true], [1700, true]] as [$km, $full]) {
            $this->postJson($url . '/records/energy', ['odometer_km' => $km, 'is_full_tank' => $full] + self::FUEL)->assertCreated();
        }
        $this->getJson($url . '/dashboard?history=1&to=2026-04-30')->assertOk()
            ->assertJsonPath('data.monthly', [[
                'month' => '2026-04', 'services_eur' => '74.60', 'energy_eur' => '108.60', 'expenses_eur' => '0.00',
            ]])->assertJsonCount(2, 'data.consumption')->assertJsonPath('data.consumption.0.litres_per_100_km', 9.35)
            ->assertJsonCount(5, 'data.recent')->assertJsonPath('data.recent.0.description', 'Parkiranje');
        $this->getJson($url . '/dashboard?history=1')->assertJsonPath('data.monthly.1.expenses_eur', '4.40');
        $this->getJson($url . '/dashboard?history=2')->assertUnprocessable();
        $this->actingAs($this->account())->getJson($url . '/dashboard?history=1')->assertNotFound();
    }

    public function testAttachmentImagesAndMetadataStayWithinTheirParent(): void
    {
        $url = $this->vehicleUrl($this->account());
        $first = $this->postJson($url . '/records/expenses', self::EXPENSE)->assertCreated()->json('data.id');
        $second = $this->postJson($url . '/records/expenses', self::EXPENSE)->assertCreated()->json('data.id');
        $path = $url . '/attachments/expenses/';
        $this->postJson($path . $first, ['file' => UploadedFile::fake()->createWithContent('large.pdf', '%PDF-1.4' . str_repeat('a', 2097152))])->assertUnprocessable();
        $this->postJson($path . $first, ['file' => UploadedFile::fake()->createWithContent('wrong.jpg', '%PDF-1.4')])->assertUnprocessable();
        $images = [
            'png' => base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9eQAAAAASUVORK5CYII=', true),
            'jpg' => "\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9",
        ];
        foreach ($images as $extension => $content) {
            $name = 'račun.' . $extension;
            $attachment = $this->postJson($path . $first, ['file' => UploadedFile::fake()->createWithContent($name, $content)])->assertCreated()->json('data.id');
            $this->getJson("$path$second/$attachment")->assertNotFound();
            $this->deleteJson("$path$second/$attachment")->assertNotFound();
            $this->get("$path$first/$attachment")->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        }
        $this->getJson($path . $first)->assertJsonCount(2, 'data');
        $this->deleteJson($url)->assertNoContent();
        $this->assertDatabaseMissing('record_attachments', ['expenses_id' => $first]);
    }

    public function testAttachmentsBelongToOneRecordAndCascadeOnDeletion(): void
    {
        $owner = $this->account();
        $url = $this->vehicleUrl($owner);
        $other = $this->vehicleUrl($owner);
        $pdf = "%PDF-1.4\n%%EOF";
        $file = fn () => UploadedFile::fake()->createWithContent('polica.pdf', $pdf);
        foreach (['services' => self::SERVICE, 'energy' => self::FUEL, 'expenses' => self::EXPENSE,
            'reminders' => ['title' => 'Polica', 'due_on' => '2027-01-01', 'completed' => false]] as $kind => $input) {
            $records = $url . ($kind === 'reminders' ? '/' : '/records/') . $kind;
            $id = $this->postJson($records, $input)->assertCreated()->json('data.id');
            $path = "/attachments/$kind/$id";
            $this->postJson($url . $path, ['file' => UploadedFile::fake()->createWithContent('test.pdf', 'tekst')])->assertUnprocessable();
            $this->postJson($other . $path, ['file' => $file()])->assertNotFound();
            $attachment = $this->postJson($url . $path, ['file' => $file()])->assertCreated()->json('data.id');
            $this->getJson($url . $path)->assertExactJson(['data' => [['id' => $attachment, 'name' => 'polica.pdf']]]);
            $download = "$url$path/$attachment";
            $this->get($download)->assertOk()->assertDownload('polica.pdf')->assertContent($pdf);
            $this->actingAs($this->account('admin'))->getJson($download)->assertNotFound();
            $this->deleteJson($download)->assertNotFound();
            $this->postJson($url . $path, ['file' => $file()])->assertNotFound();
            $this->app['auth']->forgetGuards();
            $this->getJson($url . $path)->assertUnauthorized();
            $this->actingAs($owner)->getJson($url . $path)->assertJsonCount(1, 'data');
            $this->deleteJson($download)->assertNoContent();
            $this->getJson($download)->assertNotFound();
            $second = $this->postJson($url . $path, ['file' => $file()])->assertCreated()->json('data.id');
            $this->deleteJson("$records/$id")->assertNoContent();
            $this->assertDatabaseMissing('record_attachments', ['id' => $second]);
        }
    }

    private function vehicleUrl(User $owner, string $energyType = 'petrol'): string
    {
        $this->actingAs($owner);
        $id = DB::table('vehicles')->insertGetId([
            'owner_id' => $owner->id, 'name' => 'Auto', 'make' => 'Toyota', 'model' => 'Yaris',
            'production_year' => 2020, 'energy_type' => $energyType, 'initial_odometer_km' => 1000,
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
