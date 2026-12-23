<?php

declare(strict_types=1);

namespace App\Enums;

enum WordUnderstanding: string
{
    case VeryNotUnderstood = 'very_not_understood';
    case NotUnderstood = 'not_understood';
    case Understood = 'understood';
    case VeryUnderstood = 'very_understood';

    public function label(): string
    {
        return match ($this) {
            self::VeryNotUnderstood => 'Sangat Tidak Mengerti',
            self::NotUnderstood => 'Tidak Mengerti',
            self::Understood => 'Mengerti',
            self::VeryUnderstood => 'Sangat Mengerti',
        };
    }

    public function prompt(): string
    {
        return match ($this) {
            self::VeryNotUnderstood => 'Apa yang menyebabkan kamu sangat tidak mengerti?',
            self::NotUnderstood => 'Jelaskan bagian mana yang membuat tidak mengerti?',
            self::Understood => 'Apa yang membuat kamu paham?',
            self::VeryUnderstood => 'Coba jelaskan secara singkat apa yang memberkatimu?',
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
