<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ReminderRequest;
use App\Models\Vehicle;
use App\Services\Reminders;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class ReminderController
{
    public function __construct(private readonly Reminders $reminders)
    {
    }

    public function store(ReminderRequest $request, Vehicle $vehicle): JsonResponse
    {
        $id = $this->reminders->create($vehicle, $request->validated());

        return response()->json(['data' => ['id' => $id]], 201, ['Cache-Control' => 'no-store']);
    }

    public function update(ReminderRequest $request, Vehicle $vehicle, string $reminder): Response
    {
        $this->reminders->replace($vehicle, $reminder, $request->validated());

        return response()->noContent();
    }

    public function destroy(Vehicle $vehicle, string $reminder): Response
    {
        $this->reminders->delete($vehicle, $reminder);

        return response()->noContent();
    }
}
