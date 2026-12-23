<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Allows `Leader Rayon FC` and `Member FC` (bound to a Rayon) to view `/events` and `/events/{event}`.
 * Pure `Head Depart FC`, pure `Leader Wilayah FC`, and `FU Team` receive 403.
 */
class EnsureCanAccessEvents
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $allowed = $user !== null
            && $user->family_care_id !== null
            && ($user->isLeaderRayonFc() || $user->isMemberFc());

        abort_unless($allowed, 403, 'Halaman acara hanya dapat diakses oleh Leader Rayon FC dan Member FC.');

        return $next($request);
    }
}
