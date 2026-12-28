<?php

declare(strict_types=1);

namespace App\Enums;

enum EventRsvpResponse: string
{
    case Going = 'going';
    case Declined = 'declined';

    public function label(): string
    {
        return match ($this) {
            self::Going => 'Konfirmasi Hadir',
            self::Declined => 'Berhalangan',
        };
    }
}
