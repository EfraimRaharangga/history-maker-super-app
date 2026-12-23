<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ensures authenticated users remain active, whitelisted, and hold a login-capable role.
 */
class EnsureWhitelistedActiveUser
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null) {
            $user->loadMissing(['roles', 'familyCare']);

            if (! $user->canAuthenticate()) {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect()->route('login')->withErrors([
                    'identifier' => 'Akun Anda tidak aktif atau belum memiliki izin masuk ke aplikasi.',
                ]);
            }
        }

        return $next($request);
    }
}
