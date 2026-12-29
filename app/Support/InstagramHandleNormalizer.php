<?php

declare(strict_types=1);

namespace App\Support;

final class InstagramHandleNormalizer
{
    /**
     * Normalize Instagram handle inputs (`@username`, spaces, or `https://instagram.com/...` URLs)
     * into a pure lowercase username string, or null when empty.
     */
    public static function normalize(?string $raw): ?string
    {
        if ($raw === null) {
            return null;
        }

        $trimmed = trim($raw);
        if ($trimmed === '') {
            return null;
        }

        // Strip scheme + instagram domain prefix if user pasted a profile URL
        if (preg_match('/^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am)\/([^\/?#]+)/i', $trimmed, $matches) === 1) {
            $trimmed = $matches[1];
        } elseif (preg_match('/^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am)\/?$/i', $trimmed) === 1) {
            return null;
        }

        // Strip leading @ and whitespace
        $cleaned = preg_replace('/\s+/', '', ltrim($trimmed, '@')) ?? '';
        $cleaned = strtolower($cleaned);

        return $cleaned === '' ? null : $cleaned;
    }

    public static function isValid(?string $normalized): bool
    {
        if ($normalized === null) {
            return true;
        }

        return preg_match('/^[a-z0-9._]{1,30}$/', $normalized) === 1;
    }

    public static function toProfileUrl(?string $raw): ?string
    {
        $normalized = self::normalize($raw);
        if ($normalized === null || ! self::isValid($normalized)) {
            return null;
        }

        return 'https://instagram.com/'.$normalized;
    }
}
