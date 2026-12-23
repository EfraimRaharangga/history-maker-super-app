<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AppRole;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Represents a Rayon FC (cell group) belonging to a parent Wilayah FC.
 */
class FamilyCare extends Model
{
    use HasFactory;
    use HasUuids;
    use SoftDeletes;

    /**
     * Muted editorial color palette tokens for Rayon / Wilayah FC.
     *
     * @var list<string>
     */
    public const array COLOR_TOKENS = [
        'indigo',
        'emerald',
        'amber',
        'rose',
        'teal',
        'slate',
        'violet',
        'terracotta',
    ];

    protected $fillable = [
        'wilayah_id',
        'code',
        'name',
        'slug',
        'region',
        'color_token',
        'regular_schedule',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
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
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeForWilayah(Builder $query, string $wilayahId): Builder
    {
        return $query->where($this->qualifyColumn('wilayah_id'), $wilayahId);
    }

    /**
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'family_care_id');
    }

    /**
     * Active Leader Rayon FC accounts leading this Rayon.
     *
     * @return HasMany<User, $this>
     */
    public function leaders(): HasMany
    {
        return $this->hasMany(User::class, 'family_care_id')
            ->where('is_active', true)
            ->whereHas('roles', static fn ($q) => $q->where('name', AppRole::LeaderRayonFc->value));
    }

    /**
     * @return HasMany<EventType, $this>
     */
    public function eventTypes(): HasMany
    {
        return $this->hasMany(EventType::class, 'family_care_id');
    }

    /**
     * @return HasMany<Event, $this>
     */
    public function events(): HasMany
    {
        return $this->hasMany(Event::class, 'family_care_id');
    }

    /**
     * @return HasMany<EventAttendance, $this>
     */
    public function attendances(): HasMany
    {
        return $this->hasMany(EventAttendance::class, 'family_care_id');
    }

    /**
     * @return HasMany<Feedback, $this>
     */
    public function feedbacks(): HasMany
    {
        return $this->hasMany(Feedback::class, 'family_care_id');
    }

    /**
     * @return HasMany<FamilyCareMembershipHistory, $this>
     */
    public function membershipHistories(): HasMany
    {
        return $this->hasMany(FamilyCareMembershipHistory::class, 'family_care_id');
    }
}
