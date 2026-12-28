<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AttendanceStatus;
use App\Enums\EventStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class Event extends Model
{
    use HasFactory;
    use HasUuids;
    use SoftDeletes;

    protected $fillable = [
        'family_care_id',
        'event_type_id',
        'title',
        'status',
        'scheduled_at',
        'duration_minutes',
        'location',
        'description',
        'devotion_title',
        'devotion_verses',
        'devotion_content',
        'poster_path',
        'gdrive_archive_url',
        'feedback_pin',
        'pin_expires_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'status' => EventStatus::class,
            'scheduled_at' => 'datetime',
            'duration_minutes' => 'integer',
            'devotion_verses' => 'array',
            'pin_expires_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<FamilyCare, $this>
     */
    public function familyCare(): BelongsTo
    {
        return $this->belongsTo(FamilyCare::class, 'family_care_id');
    }

    /**
     * @return BelongsTo<EventType, $this>
     */
    public function eventType(): BelongsTo
    {
        return $this->belongsTo(EventType::class, 'event_type_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<EventPhoto, $this>
     */
    public function photos(): HasMany
    {
        return $this->hasMany(EventPhoto::class, 'event_id')->orderBy('sort_order');
    }

    /**
     * @return HasMany<EventAttendance, $this>
     */
    public function attendances(): HasMany
    {
        return $this->hasMany(EventAttendance::class, 'event_id');
    }

    /**
     * @return HasMany<EventRsvp, $this>
     */
    public function rsvps(): HasMany
    {
        return $this->hasMany(EventRsvp::class, 'event_id');
    }

    /**
     * @return HasMany<Feedback, $this>
     */
    public function feedbacks(): HasMany
    {
        return $this->hasMany(Feedback::class, 'event_id');
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeForFamilyCare(Builder $query, string $familyCareId): Builder
    {
        return $query->where($this->qualifyColumn('family_care_id'), $familyCareId);
    }

    /**
     * Strictly defines "Held Meet":
     * Done events OR Published events whose start time has passed and have >= 1 present attendee.
     *
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeHeldMeets(Builder $query): Builder
    {
        return $query->where(static function (Builder $q): void {
            $q->where('status', EventStatus::Done->value)
                ->orWhere(static function (Builder $sub): void {
                    $sub->where('status', EventStatus::Published->value)
                        ->where('scheduled_at', '<=', now())
                        ->whereHas('attendances', static fn (Builder $att) => $att->where('status', AttendanceStatus::Present->value));
                });
        });
    }

    public function isDone(): bool
    {
        return $this->status === EventStatus::Done;
    }

    public function isPinActive(): bool
    {
        return $this->status === EventStatus::Published
            && ! empty($this->feedback_pin)
            && $this->pin_expires_at !== null
            && $this->pin_expires_at->isFuture();
    }

    public function eventTypeName(): string
    {
        return $this->eventType?->name ?? 'Pertemuan Rayon';
    }

    public function posterUrl(): ?string
    {
        if (empty($this->poster_path)) {
            return null;
        }

        return Storage::disk('public')->url($this->poster_path);
    }
}
