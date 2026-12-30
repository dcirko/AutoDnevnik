<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\VehicleRecordRequest;
use App\Models\Vehicle;
use App\Models\VehicleRecordKind;
use App\Services\FuelPrices;
use App\Services\Reminders;
use App\Services\VehicleRecords;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Validator;

final class VehicleRecordsController
{
    private const HEADERS = ['Cache-Control' => 'no-store'];

    public function __construct(private readonly VehicleRecords $records)
    {
    }

    public function index(Request $request, Vehicle $vehicle, VehicleRecordKind $kind): JsonResponse
    {
        $filters = Validator::make($request->query(), ['page' => ['sometimes', 'required', 'integer', 'between:1,2147483647']], [
            'page.*' => 'Unesi valjani broj stranice.',
        ])->validate();

        return response()->json($this->records->page($vehicle, $kind, (int) ($filters['page'] ?? 1)), 200, self::HEADERS);
    }

    public function store(VehicleRecordRequest $request, Vehicle $vehicle, VehicleRecordKind $kind): JsonResponse
    {
        return response()->json(['data' => $this->records->create($vehicle, $kind, $request->validated())], 201, self::HEADERS);
    }

    public function show(Vehicle $vehicle, VehicleRecordKind $kind, string $record): JsonResponse
    {
        return response()->json(['data' => $this->records->find($vehicle, $kind, $record)], 200, self::HEADERS);
    }

    public function update(VehicleRecordRequest $request, Vehicle $vehicle, VehicleRecordKind $kind, string $record): JsonResponse
    {
        return response()->json(['data' => $this->records->update($vehicle, $kind, $record, $request->validated())], 200, self::HEADERS);
    }

    public function destroy(Vehicle $vehicle, VehicleRecordKind $kind, string $record): Response
    {
        $this->records->delete($vehicle, $kind, $record);

        return response()->noContent(204, self::HEADERS);
    }

    public function dashboard(Request $request, Vehicle $vehicle, Reminders $reminders): JsonResponse
    {
        $period = Validator::make($request->query(), [
            'history' => ['sometimes', 'in:0,1'],
            'from' => ['sometimes', 'required', 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
            'to' => ['sometimes', 'required', 'date_format:Y-m-d', 'after_or_equal:1000-01-01',
                ...($request->has('from') ? ['after_or_equal:from'] : [])],
        ], ['from.*' => 'Provjeri početni datum.', 'to.*' => 'Provjeri završni datum i redoslijed datuma.'])->validate();
        $dashboard = $this->records->dashboard($vehicle, $period);
        $dashboard['reminders'] = $reminders->forDashboard($vehicle, $dashboard['current_odometer_km']);

        return response()->json(['data' => $dashboard], 200, self::HEADERS);
    }

    public function fuelPrices(Vehicle $vehicle, FuelPrices $prices): JsonResponse
    {
        return response()->json(['data' => $prices->forEnergy($vehicle->energy_type)], 200, self::HEADERS);
    }

    public function summary(Vehicle $vehicle): JsonResponse
    {
        return response()->json(['data' => $this->records->summary($vehicle)], 200, self::HEADERS);
    }
}
