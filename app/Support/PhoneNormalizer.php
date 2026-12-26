<?php

declare(strict_types=1);

namespace App\Support;

final class PhoneNormalizer
{
    /**
     * Normalize Indonesian/international phone inputs into clean E.164 digits without `+` (e.g. `6281234567890`).
     * Returns null for empty inputs so UNIQUE nullable columns never collide on empty strings.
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

        $hasPlusPrefix = str_starts_with($trimmed, '+');
        $digits = preg_replace('/\D+/', '', $trimmed) ?? '';
        if ($digits === '') {
            return null;
        }

        $hasDoubleZeroPrefix = str_starts_with($digits, '00');
        if ($hasDoubleZeroPrefix) {
            $digits = substr($digits, 2);
        }

        $isInternational = $hasPlusPrefix || $hasDoubleZeroPrefix;

        if (str_starts_with($digits, '620')) {
            $digits = '62'.substr($digits, 3);
        } elseif (! $isInternational && str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        } elseif (! $isInternational && str_starts_with($digits, '8') && strlen($digits) >= 9 && strlen($digits) <= 13) {
            $digits = '62'.$digits;
        }

        return $digits;
    }

    /**
     * Detect whether a login identifier looks like a phone number (only digits, spaces, +, -, parentheses).
     */
    public static function looksLikePhone(string $identifier): bool
    {
        $trimmed = trim($identifier);
        if ($trimmed === '' || preg_match('/[A-Za-z]/', $trimmed) === 1) {
            return false;
        }

        $digits = preg_replace('/\D+/', '', $trimmed) ?? '';

        return strlen($digits) >= 8 && strlen($digits) <= 16;
    }

    /**
     * Format normalized phone (`628xxx`) into WhatsApp chat URL.
     */
    public static function toWhatsAppUrl(?string $phone, ?string $message = null): ?string
    {
        $normalized = self::normalize($phone);
        if ($normalized === null) {
            return null;
        }

        if ($message !== null && trim($message) !== '') {
            return 'https://wa.me/'.$normalized.'?text='.rawurlencode($message);
        }

        return 'https://wa.me/'.$normalized;
    }
}
