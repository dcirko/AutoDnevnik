<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\TripRequest;
use App\Models\Vehicle;
use App\Services\TollCatalog;
use App\Services\TripCalculator;
use App\Services\TripPlans;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class TripController
{
    public function __construct(private readonly TripPlans $plans)
    {
    }

    public function index(Vehicle $vehicle): JsonResponse
    {
        return $this->json($this->plans->summaries($vehicle));
    }

    public function show(Vehicle $vehicle, string $trip): JsonResponse
    {
        return $this->json($this->plans->find($vehicle, $trip));
    }

    public function store(TripRequest $request, Vehicle $vehicle): JsonResponse
    {
        return $this->json($this->plans->save($vehicle, $request->validated()), 201);
    }

    public function update(TripRequest $request, Vehicle $vehicle, string $trip): JsonResponse
    {
        return $this->json($this->plans->save($vehicle, $request->validated(), $trip));
    }

    public function destroy(Vehicle $vehicle, string $trip): Response
    {
        $this->plans->delete($vehicle, $trip);

        return response()->noContent();
    }

    public function estimate(TripRequest $request, Vehicle $vehicle, TripCalculator $calculator): JsonResponse
    {
        $estimate = $calculator->estimate($vehicle, $request->validated());

        return $this->json($estimate);
    }

    public function tolls(Vehicle $vehicle, TollCatalog $catalog): JsonResponse
    {
        return $this->json($catalog->current());
    }

    private function json(array $payload, int $status = 200): JsonResponse
    {
        return response()->json(['data' => $payload], $status, ['Cache-Control' => 'no-store']);
    }
}
