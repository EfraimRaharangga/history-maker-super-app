<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureHeadDepartFc
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        abort_unless($user !== null && $user->isHeadDepartFc(), 403, 'Halaman ini khusus untuk Head Depart FC.');

        return $next($request);
    }
}
