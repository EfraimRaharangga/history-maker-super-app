<?php

declare(strict_types=1);

namespace App\Enums;

enum InternalMeetingScope: string
{
    case WilayahRayons = 'wilayah_rayons';
    case HeadWilayah = 'head_wilayah';
    case HeadAllLeaders = 'head_all_leaders';

    public function label(): string
    {
        return match ($this) {
            self::WilayahRayons => 'Leader Wilayah & Rayon',
            self::HeadWilayah => 'Leader Wilayah saja',
            self::HeadAllLeaders => 'Gabungan (Leader Wilayah + Leader Rayon)',
        };
    }

    public function shortLabel(): string
    {
        return match ($this) {
            self::WilayahRayons => 'Rapat Wilayah',
            self::HeadWilayah => 'Rapat Leader Wilayah',
            self::HeadAllLeaders => 'Rapat Gabungan Leader',
        };
    }
}
