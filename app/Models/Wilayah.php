<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AppRole;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Wilayah extends Model
{
    use HasFactory;
    use HasUuids;
    use SoftDeletes;

    /**
     * Muted editorial color palette tokens for Wilayah FC 1–8+.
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
        'code',
        'name',
        'slug',
        'region',
        'color_token',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /**
     * Rayon FC groups under this Wilayah.
     *
     * @return HasMany<FamilyCare, $this>
     */
    public function rayons(): HasMany
    {
        return $this->hasMany(FamilyCare::class, 'wilayah_id');
    }

    /**
     * All users assigned to this Wilayah (Leaders, Members, Participants).
     *
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'wilayah_id');
    }

    /**
     * Active Leader Wilayah FC accounts assigned to this Wilayah.
     *
     * @return HasMany<User, $this>
     */
    public function leaders(): HasMany
    {
        return $this->hasMany(User::class, 'wilayah_id')
            ->where('is_active', true)
            ->whereHas('roles', static fn ($q) => $q->where('name', AppRole::LeaderWilayahFc->value));
    }

    /**
     * @return HasMany<FamilyCareMembershipHistory, $this>
     */
    public function membershipHistories(): HasMany
    {
        return $this->hasMany(FamilyCareMembershipHistory::class, 'wilayah_id');
    }
}
