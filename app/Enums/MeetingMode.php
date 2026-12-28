<?php

declare(strict_types=1);

namespace App\Enums;

enum MeetingMode: string
{
    case Offline = 'offline';
    case Online = 'online';

    public function label(): string
    {
        return match ($this) {
            self::Offline => 'Offline',
            self::Online => 'Online',
        };
    }
}
