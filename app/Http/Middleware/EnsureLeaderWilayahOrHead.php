<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureLeaderWilayahOrHead
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        abort_unless(
            $user !== null && ($user->isHeadDepartFc() || $user->canManageOwnWilayah()),
            403,
            'Halaman ini khusus untuk Leader Wilayah FC dan Head Depart FC.'
        );

        return $next($request);
    }
}
