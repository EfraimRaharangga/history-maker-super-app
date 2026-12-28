<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\EventRsvpResponse;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EventRsvp extends Model
{
    use HasUuids;

    protected $fillable = [
        'event_id',
        'user_id',
        'response',
        'decline_reason',
        'responded_at',
    ];

    protected function casts(): array
    {
        return [
            'response' => EventRsvpResponse::class,
            'responded_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Event, $this>
     */
    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'event_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
