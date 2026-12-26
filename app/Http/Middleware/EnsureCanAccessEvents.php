<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Allows `Head Depart FC`, `Leader Wilayah FC`, `Leader Rayon FC`, and `Member FC` (bound to a Rayon)
 * to view `/events` and `/events/{event}`. Pure `FU Team` and unbound users receive 403.
 */
class EnsureCanAccessEvents
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $allowed = $user !== null && $user->canAccessEvents();

        abort_unless($allowed, 403, 'Halaman acara hanya dapat diakses oleh Head Depart FC, Leader Wilayah FC, Leader Rayon FC, dan Member FC.');

        return $next($request);
    }
}
