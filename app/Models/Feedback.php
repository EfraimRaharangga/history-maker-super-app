<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AtmosphereFeeling;
use App\Enums\WordUnderstanding;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * 100% Technically Anonymous Feedback Model.
 * Deliberately excludes user_id, ip_address, and user_agent columns.
 */
class Feedback extends Model
{
    use HasUuids;

    protected $table = 'feedbacks';

    protected $fillable = [
        'family_care_id',
        'event_id',
        'word_understanding',
        'word_explanation',
        'atmosphere_feeling',
        'atmosphere_explanation',
        'suggestion_critique',
        'needs_prayer_care',
        'prayer_request',
        'contact_name',
        'contact_info',
        'is_reviewed',
    ];

    protected function casts(): array
    {
        return [
            'word_understanding' => WordUnderstanding::class,
            'atmosphere_feeling' => AtmosphereFeeling::class,
            'needs_prayer_care' => 'boolean',
            'is_reviewed' => 'boolean',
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
     * @return BelongsTo<Event, $this>
     */
    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'event_id');
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeForFamilyCare(Builder $query, string $familyCareId): Builder
    {
        return $query->where($this->qualifyColumn('family_care_id'), $familyCareId);
    }
}
