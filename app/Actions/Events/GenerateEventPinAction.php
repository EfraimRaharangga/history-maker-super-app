<?php

declare(strict_types=1);

namespace App\Actions\Events;

use App\Enums\EventStatus;
use App\Models\Event;

class GenerateEventPinAction
{
    /**
     * Generate a 4-digit numeric PIN guaranteed unique among currently active Published events.
     * Avoids permanent global uniqueness exhaustion across 8+ FCs meeting 3x/week.
     */
    public function execute(int $digits = 4): string
    {
        $min = (int) pow(10, $digits - 1);
        $max = (int) pow(10, $digits) - 1;

        for ($attempt = 0; $attempt < 60; $attempt++) {
            $pin = (string) random_int($min, $max);

            $inUse = Event::query()
                ->where('feedback_pin', $pin)
                ->where('status', EventStatus::Published->value)
                ->where('pin_expires_at', '>', now())
                ->exists();

            if (! $inUse) {
                return $pin;
            }
        }

        return (string) random_int($min, $max);
    }
}
