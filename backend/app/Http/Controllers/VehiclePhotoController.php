<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\VehiclePhotoRequest;
use App\Models\Vehicle;
use App\Services\VehicleService;
use Illuminate\Http\Response;

final class VehiclePhotoController
{
    private const HEADERS = ['Cache-Control' => 'no-store'];

    public function show(Vehicle $vehicle): Response
    {
        $photo = $vehicle->photo()->firstOrFail();

        return response($photo->content, 200, self::HEADERS + [
            'Content-Type' => $photo->mime_type,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function store(VehiclePhotoRequest $request, Vehicle $vehicle, VehicleService $vehicles): Response
    {
        $vehicles->savePhoto($vehicle, $request->file('file'));

        return response()->noContent(204, self::HEADERS);
    }

    public function destroy(Vehicle $vehicle): Response
    {
        $vehicle->photo()->delete();

        return response()->noContent(204, self::HEADERS);
    }
}
