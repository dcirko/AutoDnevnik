<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\RegistrationRequest;
use App\Services\RegistrationService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

final class RegistrationController
{
    public function __invoke(RegistrationRequest $request, RegistrationService $registration): JsonResponse
    {
        $account = $request->validated();

        try {
            $userId = $registration->register($account['name'], $account['email'], $account['password']);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => [RegistrationRequest::EMAIL_TAKEN]]);
        }

        return response()->json([
            'data' => ['id' => $userId, 'name' => $account['name'], 'email' => $account['email']],
        ], 201, ['Cache-Control' => 'no-store']);
    }
}
