<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Strictly guards Leader Rayon FC operational modules (`/attendance`, `/feedback-data`, event mutations).
 * Even Head Depart FC or Leader Wilayah FC cannot enter unless they ALSO hold `leader_rayon_fc` bound to a Rayon.
 */
class EnsureLeaderFc
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        abort_unless(
            $user !== null && $user->canManageOwnRayon(),
            403,
            'Halaman ini khusus untuk Leader Rayon FC pada rayon masing-masing.'
        );

        return $next($request);
    }
}
