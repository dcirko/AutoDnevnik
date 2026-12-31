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
    private const FIELDS = ['id', ...Vehicle::PROFILE_FIELDS];
    private const HEADERS = ['Cache-Control' => 'no-store'];

    public function index(Request $request, VehicleService $vehicles): JsonResponse
    {
        return response()->json(['data' => $vehicles->listing($request->user())], 200, self::HEADERS);
    }

    public function store(VehicleRequest $request, VehicleService $vehicles): JsonResponse
    {
        $vehicle = $vehicles->create($request->user(), $request->validated());

        return response()->json(['data' => $vehicle->only(self::FIELDS) + ['has_photo' => false]], 201, self::HEADERS);
    }

    public function show(Vehicle $vehicle): JsonResponse
    {
        $profile = $vehicle->only(self::FIELDS) + ['has_photo' => $vehicle->photo()->exists()];

        return response()->json(['data' => $profile], 200, self::HEADERS);
    }

    public function update(VehicleRequest $request, Vehicle $vehicle, VehicleService $vehicles): JsonResponse
    {
        $updated = $vehicles->update($vehicle, $request->validated());

        return $this->show($updated);
    }

    public function destroy(Vehicle $vehicle, VehicleService $vehicles): Response
    {
        $vehicles->delete($vehicle);

        return response()->noContent(204, self::HEADERS);
    }
}
