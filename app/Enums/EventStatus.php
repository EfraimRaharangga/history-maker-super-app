<?php

declare(strict_types=1);

namespace App\Enums;

enum EventStatus: string
{
    case Draft = 'draft';
    case Published = 'published';
    case Done = 'done';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft',
            self::Published => 'Published',
            self::Done => 'Done',
        };
    }

    public function isVisibleToMember(): bool
    {
        return in_array($this, [self::Published, self::Done], true);
    }

    public function acceptsAttendance(): bool
    {
        return $this === self::Published;
    }

    public function acceptsFeedback(): bool
    {
        return $this === self::Published;
    }

    public function isLocked(): bool
    {
        return $this === self::Done;
    }
}
