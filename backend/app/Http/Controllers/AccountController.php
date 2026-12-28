<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\PasswordChangeRequest;
use App\Http\Requests\ProfileRequest;
use App\Http\Requests\RegistrationRequest;
use App\Models\User;
use App\Services\AccountService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

final class AccountController
{
    public function login(LoginRequest $request): JsonResponse
    {
        if (!Auth::attemptWhen($request->validated(), fn (User $user): bool => $user->is_active)) {
            return response()->json([
                'error' => ['code' => 'invalid_credentials', 'message' => 'E-mail ili lozinka nisu ispravni.'],
            ], 401, ['Cache-Control' => 'no-store']);
        }

        $user = $request->user();
        $request->session()->put('account_session_version', $user->session_version);

        return $this->profileResponse($user);
    }

    public function me(Request $request): JsonResponse
    {
        return $this->profileResponse($request->user());
    }

    public function updateProfile(ProfileRequest $request, AccountService $accounts): JsonResponse
    {
        $user = $request->user();
        $profile = $request->validated();
        try {
            $accounts->updateProfile($user, $profile['name'], $profile['email']);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => [RegistrationRequest::EMAIL_TAKEN]]);
        }

        return $this->profileResponse($user);
    }

    public function changePassword(PasswordChangeRequest $request, AccountService $accounts): Response
    {
        $password = $request->validated();
        $version = $accounts->changePassword($request->user(), $password['current_password'], $password['password']);
        $request->session()->put('account_session_version', $version);
        $request->session()->regenerate(true);

        return response()->noContent(204, ['Cache-Control' => 'no-store']);
    }

    public function logout(Request $request): Response
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent(204, ['Cache-Control' => 'no-store']);
    }

    private function profileResponse(User $user): JsonResponse
    {
        return response()->json(['data' => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role->code,
        ]], 200, ['Cache-Control' => 'no-store']);
    }
}
