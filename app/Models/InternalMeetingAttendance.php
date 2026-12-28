<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AttendanceStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InternalMeetingAttendance extends Model
{
    use HasUuids;

    protected $fillable = [
        'internal_meeting_id',
        'user_id',
        'status',
        'checked_in_by',
        'checked_in_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => AttendanceStatus::class,
            'checked_in_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<InternalMeeting, $this>
     */
    public function meeting(): BelongsTo
    {
        return $this->belongsTo(InternalMeeting::class, 'internal_meeting_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function checker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'checked_in_by');
    }
}
