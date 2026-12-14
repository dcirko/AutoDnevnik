<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

final class TripPlannerTest extends TestCase
{
    use DatabaseTransactions;

    private const SECTION = ['entry' => 'Zagreb', 'exit' => 'Split', 'highway' => 'A1'];
    private const HAC = 'https://www.hac.hr/api-tp/v1/toll-prices';

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.hac' => ['token' => 'test-only']]);
        Http::preventStrayRequests();
    }

    public function testCatalogUsesDirectedNamesAndOnlyUnambiguousPrices(): void
    {
        $url = $this->vehicleUrl() . '/tolls';
        $row = ['entry_id' => '', 'exit_id' => '', 'prices' => ['EUR' => ['category_I' => 26.4, 'category_II' => null]]];
        $reverse = ['entry' => 'Split', 'exit' => 'Zagreb', 'highway' => 'A3'];
        $duplicate = ['entry' => 'Danilo', 'exit' => 'Vodice', 'highway' => 'A1'];
        Http::fake([self::HAC => Http::response(['results' => [
            ['entry' => ' Zagreb ', 'exit' => 'Split  '] + self::SECTION + $row,
            $reverse + $row, $duplicate + $row, $duplicate + ['prices' => ['EUR' => ['category_I' => 12]]],
            ['entry' => 'Danilo', 'exit' => 'Zadar istok'] + self::SECTION + $row,
            ['entry' => ''] + self::SECTION + $row,
        ]])]);
        $catalog = $this->getJson($url)->assertOk()->assertJsonPath('data.source', self::HAC)
            ->assertJsonStructure(['data' => ['fetched_at']])->assertJsonCount(3, 'data.sections')
            ->assertDontSee('test-only')->json('data');
        $this->assertContains(self::SECTION + ['prices' => ['I' => '26.40']], $catalog['sections']);
        $this->assertContains($reverse + ['prices' => ['I' => '26.40']], $catalog['sections']);
        $this->getJson($url)->assertExactJson(['data' => $catalog]);
        Http::assertSent(fn (Request $request) => $request->url() === self::HAC && $request->method() === 'GET'
            && $request->hasHeader('Authorization', 'Bearer test-only') && $request->body() === '');
        Http::assertSentCount(1);
    }

    public function testCatalogHandlesOutageTimeoutAndInvalidResponsesAndCanRecover(): void
    {
        $url = $this->vehicleUrl() . '/tolls';
        Http::fake([self::HAC => Http::sequence()->pushFailedConnection()->pushStatus(502)->push('{')
            ->push(['results' => [self::SECTION]])->push($this->prices())]);
        foreach (range(1, 4) as $attempt) {
            $this->getJson($url)->assertStatus(503)->assertJsonPath('error.code', 'service_unavailable');
            $this->getJson($url)->assertStatus(503);
            $this->travel(1)->minute();
        }
        $this->getJson($url)->assertOk();
    }

    private const PLAN = [
        'name' => 'Odmor', 'origin' => 'Zagreb', 'destination' => 'Split', 'unit' => 'l',
        'category' => 'I', 'consumption' => '5.2', 'unit_price_eur' => '1.50',
        'outbound' => ['km' => '410', 'tolls' => [self::SECTION]], 'extras' => [],
    ];

    public function testEstimateChecksHacPricesAndAddsBothDirectionsAndExtrasOnce(): void
    {
        Http::fake([self::HAC => Http::response($this->prices())]);
        $url = $this->vehicleUrl() . '/trips/estimate';
        $plan = self::PLAN + ['total_eur' => '0.00'];
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.outbound.quantity', '21.32')
            ->assertJsonPath('data.outbound.energy_eur', '31.98')->assertJsonPath('data.outbound.tolls_eur', '26.40')
            ->assertJsonPath('data.outbound.total_eur', '58.38')->assertJsonPath('data.total_eur', '58.38');
        $plan['return'] = ['km' => '390', 'tolls' => []];
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.return.total_eur', '30.42')
            ->assertJsonPath('data.total_eur', '88.80');
        $plan['extras'] = [['description' => 'Vinjeta', 'amount_eur' => '16'], ['description' => 'Parking', 'amount_eur' => '5']];
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.total_eur', '109.80');
        $plan['outbound']['tolls'][] = ['description' => 'Most', 'amount_eur' => '10'];
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.total_eur', '119.80')
            ->assertJsonPath('data.outbound.toll_prices_eur', ['26.40', '10.00']);
        unset($plan['return']);
        array_pop($plan['outbound']['tolls']);
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.total_eur', '79.38');
        $plan['extras'][1]['amount_eur'] = '7.25';
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.total_eur', '81.63');
        array_pop($plan['extras']);
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.total_eur', '74.38');
        Http::assertSentCount(1);
    }

    public function testElectricAndRoundingUseUnroundedQuantityPerDirectionWithoutHac(): void
    {
        $url = $this->vehicleUrl('electricity') . '/trips/estimate';
        $plan = ['unit' => 'kWh', 'consumption' => '17.5', 'unit_price_eur' => '0.40',
            'outbound' => ['km' => '120', 'tolls' => []]] + self::PLAN;
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.quantity', '21.00')
            ->assertJsonPath('data.total_eur', '8.40')->assertJsonMissingPath('data.source');
        $plan['outbound']['km'] = '1';
        $plan['return'] = $plan['outbound'];
        $plan['unit_price_eur'] = '1';
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.total_eur', '0.36')
            ->assertJsonPath('data.quantity', '0.35');
        $plan['unit_price_eur'] = '2';
        $this->postJson($url, $plan)->assertOk()->assertJsonPath('data.total_eur', '0.70');
        Http::assertNothingSent();
    }

    public function testEstimateRejectsInvalidInputMissingPricesAndForgedTolls(): void
    {
        $url = $this->vehicleUrl() . '/trips/estimate';
        Http::fake([self::HAC => Http::response($this->prices())]);
        foreach ([
            ['unit' => 'kWh'], ['outbound' => ['km' => '0', 'tolls' => []]],
            ['return' => ['km' => '-1', 'tolls' => []]], ['outbound' => ['km' => '1']],
            ['unit_price_eur' => '-1'], ['consumption' => '0'], ['category' => 'III'],
            ['extras' => [['description' => 'Parking', 'amount_eur' => '-1']]],
            ['outbound' => ['km' => '1', 'tolls' => [['amount_eur' => '1'] + self::SECTION]]],
            ['outbound' => ['km' => '1', 'tolls' => [['exit' => 'Šibenik'] + self::SECTION]]],
            ['outbound' => ['km' => '1', 'tolls' => [['description' => 'Most', 'amount_eur' => '-1']]]],
        ] as $invalid) {
            $this->postJson($url, $invalid + self::PLAN)->assertUnprocessable()->assertJsonStructure(['error' => ['fields']]);
        }
    }

    public function testSavedPlanKeepsItsSnapshotAndNeverChangesVehicleRecords(): void
    {
        $vehicle = $this->vehicleUrl();
        $url = $vehicle . '/trips';
        foreach ([1000, 1500] as $km) {
            $this->postJson($vehicle . '/records/energy', [
                'occurred_on' => '2026-04-04', 'amount_eur' => '39.00', 'odometer_km' => $km,
                'quantity' => '26.000', 'is_full_tank' => true,
            ])->assertCreated();
        }
        $this->postJson($vehicle . '/reminders', [
            'title' => 'Servis', 'due_odometer_km' => 1800, 'completed' => false,
        ])->assertCreated();
        $entries = $this->getJson($vehicle . '/records/energy')->assertJsonCount(2, 'data')->json();
        $before = $this->getJson($vehicle . '/dashboard')->assertOk()->json();
        $this->assertSame(5.2, $before['data']['litres_per_100_km']);
        $this->assertCount(1, $before['data']['reminders']);
        Http::fake([self::HAC => Http::sequence()->push($this->prices())->pushStatus(503)->push($this->prices(30))]);
        $this->getJson($url)->assertOk()->assertJsonPath('data', []);
        $quote = $this->postJson($url . '/estimate', self::PLAN)->assertOk()->json('data');
        $plan = self::PLAN + ['quote' => $quote['quote']];
        $created = $this->postJson($url, $plan)->assertCreated()->json('data');
        $id = $created['id'];
        $this->assertEquals(['id' => $id] + $quote, $created);
        $this->getJson($url)->assertExactJson(['data' => [['id' => $id, 'name' => 'Odmor', 'total_eur' => '58.38']]]);
        $this->travel(2)->hours();
        $this->postJson($url . '/estimate', self::PLAN)->assertStatus(503);
        $this->getJson($url . '/' . $id)->assertExactJson(['data' => $created]);
        $this->travel(1)->minute();
        $this->putJson($url . '/' . $id, $plan)->assertConflict()->assertJsonPath('error.code', 'quote_changed');
        $this->getJson($url . '/' . $id)->assertExactJson(['data' => $created]);
        $plan['name'] = 'Ljeto';
        $new = $this->postJson($url . '/estimate', $plan)->assertOk()->assertJsonPath('data.total_eur', '61.98')->json('data');
        $plan['quote'] = $new['quote'];
        $this->putJson($url . '/' . $id, $plan)->assertOk()->assertExactJson(['data' => ['id' => $id] + $new]);
        $this->getJson($vehicle . '/dashboard')->assertExactJson($before);
        $this->deleteJson($url . '/' . $id)->assertNoContent();
        $this->getJson($url . '/' . $id)->assertNotFound();
        $this->getJson($vehicle . '/dashboard')->assertExactJson($before);
        $this->getJson($vehicle . '/records/energy')->assertExactJson($entries);
        $this->getJson($vehicle . '/records/expenses')->assertJsonPath('data', []);
    }

    public function testPrivatePlansRequireOwnerAndMatchingVehicleAndCascadeOnDeletion(): void
    {
        $vehicle = $this->vehicleUrl();
        $owner = auth()->user();
        $other = $this->vehicleUrl(owner: $owner);
        $url = $vehicle . '/trips';
        $plan = ['outbound' => ['km' => '10', 'tolls' => []]] + self::PLAN;
        $plan['quote'] = $this->postJson($url . '/estimate', $plan)->assertOk()->json('data.quote');
        $saved = $this->postJson($url, $plan)->assertCreated()->json('data');
        $path = '/trips/' . $saved['id'];
        $foreign = $this->vehicleUrl();
        foreach ([$foreign, $vehicle] as $base) {
            $this->getJson($base . $path)->assertNotFound();
            $this->putJson($base . $path, $plan)->assertNotFound();
            $this->deleteJson($base . $path)->assertNotFound();
        }
        $this->getJson($vehicle . '/tolls')->assertNotFound();
        $this->getJson($url)->assertNotFound();
        $this->postJson($url, $plan)->assertNotFound();
        $this->postJson($url . '/estimate', $plan)->assertNotFound();
        $this->app['auth']->forgetGuards();
        $this->getJson($url)->assertUnauthorized();
        $this->postJson($url, $plan)->assertUnauthorized();
        $this->actingAs($owner);
        $this->deleteJson($other . $path)->assertNotFound();
        $this->getJson($vehicle . $path)->assertExactJson(['data' => $saved]);
        $this->deleteJson($vehicle)->assertNoContent();
        $this->assertDatabaseMissing('trip_plans', ['id' => $saved['id']]);
        Http::assertNothingSent();
    }

    public function testMissingTokenStillAllowsManualPlansAndDoesNotSaveInvalidInput(): void
    {
        config(['services.hac.token' => null]);
        $vehicle = $this->vehicleUrl('petrol');
        $url = $vehicle . '/trips';
        $this->getJson($vehicle . '/tolls')->assertStatus(503);
        $this->postJson($url . '/estimate', self::PLAN)->assertStatus(503);
        $manual = ['description' => 'Most', 'amount_eur' => '4.20'];
        $input = ['outbound' => ['km' => '410', 'tolls' => [$manual]]] + self::PLAN;
        unset($input['category']);
        $preview = $this->postJson($url . '/estimate', $input)->assertOk()->assertJsonPath('data.total_eur', '36.18');
        $this->postJson($url, $input)->assertUnprocessable();
        $input['quote'] = $preview->json('data.quote');
        $this->postJson($url, ['consumption' => '4'] + $input)->assertConflict();
        $this->getJson($url)->assertJsonPath('data', []);
        $this->postJson($url, $input)->assertCreated()->assertJsonMissingPath('data.source');
        Http::assertNothingSent();
    }

    private function prices(float $price = 26.4): array
    {
        return ['results' => [self::SECTION + ['prices' => ['EUR' => ['category_I' => $price]]]]];
    }

    private function vehicleUrl(string $energy = 'diesel', ?User $owner = null): string
    {
        $owner ??= User::findOrFail(DB::table('users')->insertGetId([
            'role_id' => DB::table('roles')->where('code', 'user')->value('id'),
            'name' => 'Vlasnik', 'email' => Str::uuid() . '@example.test',
            'password_hash' => str_repeat('x', 60), 'is_active' => true,
        ]));
        $this->actingAs($owner);
        $vehicle = Vehicle::create([
            'owner_id' => $owner->id, 'name' => 'Auto', 'make' => 'Demo', 'model' => 'A',
            'production_year' => 2020, 'energy_type' => $energy, 'initial_odometer_km' => 1000,
        ]);

        return '/api/v1/vehicles/' . $vehicle->id;
    }
}
