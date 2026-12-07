<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

final class EnsureAccountAccess
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $session = $request->session();
        if (!$user->is_active || $session->get('account_session_version', 0) !== $user->session_version) {
            Auth::logout();
            $session->invalidate();
            $session->regenerateToken();
            abort_if($user->is_active, 401);

            return response()->json([
                'error' => ['code' => 'account_inactive', 'message' => 'Račun nije aktivan.'],
            ], 403, ['Cache-Control' => 'no-store']);
        }

        abort_unless(in_array($user->role?->code, $roles, true), 403);

        return $next($request);
    }
}
