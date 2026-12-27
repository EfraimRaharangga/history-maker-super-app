<?php

declare(strict_types=1);

use App\Models\AccountInvitation;
use App\Models\Event;
use Illuminate\Support\Facades\Schedule;

// Single cPanel Cron Entrypoint: `* * * * * php /path/to/app/artisan schedule:run >> /dev/null 2>&1`
// Clears expired 4-digit feedback PINs hourly so the 4-digit PIN pool stays uncluttered across 8+ FCs.
Schedule::call(static function (): void {
    Event::query()
        ->whereNotNull('feedback_pin')
        ->whereNotNull('pin_expires_at')
        ->where('pin_expires_at', '<', now()->subHour())
        ->update(['feedback_pin' => null]);
})->hourly()->name('cleanup-expired-feedback-pins');

Schedule::command('activitylog:clean --force')->daily()->name('cleanup-old-activity-logs');

Schedule::call(static function (): void {
    AccountInvitation::query()
        ->where('expires_at', '<', now()->subDays(7))
        ->delete();
})->daily()->name('cleanup-expired-account-invitations');
