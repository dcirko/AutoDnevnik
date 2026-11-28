<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\VehicleRequest;
use App\Models\Vehicle;
use App\Services\VehicleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class VehicleController
{
    private const FIELDS = [
        'id', 'name', 'make', 'model', 'model_year', 'energy_type', 'initial_odometer_km', 'vin', 'license_plate',
    ];
    private const HEADERS = ['Cache-Control' => 'no-store'];

    public function index(Request $request): JsonResponse
    {
        $vehicles = Vehicle::query()->where('owner_id', $request->user()->id)->latest('id')->get(self::FIELDS);

        return response()->json(['data' => $vehicles], 200, self::HEADERS);
    }

    public function store(VehicleRequest $request, VehicleService $vehicles): JsonResponse
    {
        $vehicle = $vehicles->create($request->user(), $request->validated());

        return response()->json(['data' => $vehicle->only(self::FIELDS)], 201, self::HEADERS);
    }

    public function show(Vehicle $vehicle): JsonResponse
    {
        return response()->json(['data' => $vehicle->only(self::FIELDS)], 200, self::HEADERS);
    }

    public function update(VehicleRequest $request, Vehicle $vehicle, VehicleService $vehicles): JsonResponse
    {
        $updated = $vehicles->update($vehicle, $request->validated());

        return response()->json(['data' => $updated->only(self::FIELDS)], 200, self::HEADERS);
    }

    public function destroy(Vehicle $vehicle, VehicleService $vehicles): Response
    {
        $vehicles->delete($vehicle);

        return response()->noContent(204, self::HEADERS);
    }
}
