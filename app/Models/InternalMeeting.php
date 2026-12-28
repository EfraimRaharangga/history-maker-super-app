<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\EventStatus;
use App\Enums\InternalMeetingScope;
use App\Enums\MeetingMode;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class InternalMeeting extends Model
{
    use HasFactory;
    use HasUuids;
    use SoftDeletes;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'meeting_mode' => 'offline',
    ];

    protected $fillable = [
        'scope',
        'wilayah_id',
        'title',
        'status',
        'meeting_mode',
        'scheduled_at',
        'location_or_link',
        'agenda_notes',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'scope' => InternalMeetingScope::class,
            'status' => EventStatus::class,
            'meeting_mode' => MeetingMode::class,
            'scheduled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Wilayah, $this>
     */
    public function wilayah(): BelongsTo
    {
        return $this->belongsTo(Wilayah::class, 'wilayah_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<InternalMeetingAttendance, $this>
     */
    public function attendances(): HasMany
    {
        return $this->hasMany(InternalMeetingAttendance::class, 'internal_meeting_id');
    }

    public function isDone(): bool
    {
        return $this->status === EventStatus::Done;
    }

    public function canBeManagedBy(User $user): bool
    {
        $user->loadMissing('roles');

        if ($this->scope === InternalMeetingScope::WilayahRayons) {
            return $user->canManageOwnWilayah()
                && $user->wilayah_id !== null
                && $user->wilayah_id === $this->wilayah_id;
        }

        return $user->isHeadDepartFc();
    }

    public function canBeViewedBy(User $user): bool
    {
        $user->loadMissing(['roles', 'familyCare']);

        if (! ($user->isHeadDepartFc() || $user->canManageOwnWilayah() || $user->canManageOwnRayon())) {
            return false;
        }

        if ($this->status === EventStatus::Draft) {
            return $this->canBeManagedBy($user);
        }

        if ($user->isHeadDepartFc()) {
            return true;
        }

        if ($user->canManageOwnWilayah()) {
            if ($this->scope === InternalMeetingScope::HeadWilayah || $this->scope === InternalMeetingScope::HeadAllLeaders) {
                return true;
            }

            return $this->scope === InternalMeetingScope::WilayahRayons
                && $this->wilayah_id === $user->wilayah_id;
        }

        $rayonWilayahId = $user->wilayah_id ?? $user->familyCare?->wilayah_id;

        if ($this->scope === InternalMeetingScope::HeadAllLeaders) {
            return true;
        }

        return $this->scope === InternalMeetingScope::WilayahRayons
            && $rayonWilayahId !== null
            && $this->wilayah_id === $rayonWilayahId;
    }
}
