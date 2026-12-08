<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\VehicleRecordRequest;
use App\Models\Vehicle;
use App\Models\VehicleRecordKind;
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

    public function summary(Vehicle $vehicle): JsonResponse
    {
        return response()->json(['data' => $this->records->summary($vehicle)], 200, self::HEADERS);
    }
}
