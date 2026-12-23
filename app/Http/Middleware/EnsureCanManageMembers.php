<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCanManageMembers
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        abort_unless(
            $user !== null && $user->canAccessMembersDirectory(),
            403,
            'Direktori anggota hanya dapat diakses oleh Head Depart FC, Leader Wilayah FC, dan Leader Rayon FC.'
        );

        return $next($request);
    }
}
