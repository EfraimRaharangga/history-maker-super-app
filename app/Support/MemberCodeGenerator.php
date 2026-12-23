<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Str;

final class MemberCodeGenerator
{
    /**
     * Generate a unique, human-friendly member code (`HM-YYYY-XXXX`), checking even soft-deleted rows.
     */
    public static function generate(?int $year = null): string
    {
        $prefix = 'HM-'.($year ?? (int) now()->format('Y')).'-';

        $latest = User::withTrashed()
            ->where('member_code', 'like', $prefix.'%')
            ->orderByDesc('member_code')
            ->value('member_code');

        $nextNumber = 1;
        if (is_string($latest) && preg_match('/(\d+)$/', $latest, $matches) === 1) {
            $nextNumber = ((int) $matches[1]) + 1;
        }

        for ($attempt = 0; $attempt < 50; $attempt++) {
            $candidate = $prefix.str_pad((string) ($nextNumber + $attempt), 4, '0', STR_PAD_LEFT);
            if (! User::withTrashed()->where('member_code', $candidate)->exists()) {
                return $candidate;
            }
        }

        return $prefix.strtoupper(Str::random(6));
    }

    /**
     * Normalize custom member code input (uppercase, trimmed, no whitespace).
     */
    public static function normalize(?string $code): ?string
    {
        if ($code === null) {
            return null;
        }

        $clean = strtoupper(preg_replace('/\s+/', '', trim($code)) ?? '');

        return $clean === '' ? null : $clean;
    }
}
