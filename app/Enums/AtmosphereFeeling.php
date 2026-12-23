<?php

declare(strict_types=1);

namespace App\Enums;

enum AtmosphereFeeling: string
{
    case VeryWarm = 'very_warm';
    case Friendly = 'friendly';
    case Awkward = 'awkward';
    case Indifferent = 'indifferent';

    public function label(): string
    {
        return match ($this) {
            self::VeryWarm => 'Sangat Hangat',
            self::Friendly => 'Ramah',
            self::Awkward => 'Biasa Saja / Canggung',
            self::Indifferent => 'Cuek',
        };
    }

    public function prompt(): string
    {
        return match ($this) {
            self::VeryWarm => 'Ceritakan hal yang membuatmu merasa sangat disambut dan hangat?',
            self::Friendly => 'Hal baik apa yang membuat suasana terasa ramah?',
            self::Awkward => 'Bagian mana yang terasa kurang akrab atau canggung?',
            self::Indifferent => 'Ceritakan apa yang membuatmu merasa kurang diperhatikan?',
        };
    }

    /**
     * @return list<array{value: string, label: string, prompt: string}>
     */
    public static function options(): array
    {
        return array_map(
            static fn (self $item): array => [
                'value' => $item->value,
                'label' => $item->label(),
                'prompt' => $item->prompt(),
            ],
            self::cases()
        );
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(static fn (self $item): string => $item->value, self::cases());
    }
}
