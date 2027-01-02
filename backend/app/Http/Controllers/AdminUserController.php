<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\AdminUserIndexRequest;
use App\Http\Requests\AdminUserRequest;
use App\Models\User;
use App\Services\AdminUsers;
use Illuminate\Http\JsonResponse;

final class AdminUserController
{
    public function index(AdminUserIndexRequest $request, AdminUsers $users): JsonResponse
    {
        $accounts = $users->page(
            $request->validated('q'),
            $request->integer('page', 1),
            $request->validated('role'),
            $request->has('is_active') ? $request->boolean('is_active') : null,
            $request->validated('sort', 'name_asc'),
        );

        return response()->json([
            'data' => $accounts->getCollection()->map($this->summary(...)),
            'meta' => [
                'page' => $accounts->currentPage(),
                'last_page' => $accounts->lastPage(),
                'per_page' => $accounts->perPage(),
                'total' => $accounts->total(),
            ],
        ], 200, ['Cache-Control' => 'no-store']);
    }

    public function update(AdminUserRequest $request, User $user, AdminUsers $users): JsonResponse
    {
        $account = $users->update($request->user(), $user, $request->validated('role'), $request->validated('is_active'));

        return response()->json(['data' => $this->summary($account)], 200, ['Cache-Control' => 'no-store']);
    }

    private function summary(User $account): array
    {
        return [
            'id' => $account->id,
            'name' => $account->name,
            'email' => $account->email,
            'role' => $account->role->code,
            'is_active' => $account->is_active,
        ];
    }
}
