<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AppRole;
use App\Support\InstagramHandleNormalizer;
use App\Support\MemberCodeGenerator;
use App\Support\PhoneNormalizer;
use Carbon\CarbonInterface;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory;

    use HasRoles;
    use HasUuids;
    use Notifiable;
    use SoftDeletes;

    protected string $guard_name = 'web';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'wilayah_id',
        'family_care_id',
        'member_code',
        'name',
        'phone',
        'email',
        'instagram_handle',
        'district',
        'sub_district',
        'address',
        'avatar_path',
        'password',
        'birth_date',
        'joined_at',
        'became_member_at',
        'has_served_as_rayon_leader',
        'is_whitelisted',
        'is_active',
        'email_verified_at',
        'last_login_at',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'wilayah_id' => 'string',
            'family_care_id' => 'string',
            'birth_date' => 'date',
            'joined_at' => 'date',
            'became_member_at' => 'date',
            'has_served_as_rayon_leader' => 'boolean',
            'is_whitelisted' => 'boolean',
            'is_active' => 'boolean',
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $user): void {
            if (empty($user->member_code)) {
                $user->member_code = MemberCodeGenerator::generate();
            } else {
                $user->member_code = MemberCodeGenerator::normalize($user->member_code) ?? MemberCodeGenerator::generate();
            }

            if ($user->phone !== null) {
                $user->phone = PhoneNormalizer::normalize($user->phone);
            }

            if ($user->email !== null) {
                $cleanEmail = strtolower(trim($user->email));
                $user->email = $cleanEmail === '' ? null : $cleanEmail;
            }

            if ($user->instagram_handle !== null) {
                $user->instagram_handle = InstagramHandleNormalizer::normalize($user->instagram_handle);
            }

            foreach (['district', 'sub_district', 'address'] as $addrCol) {
                if ($user->{$addrCol} !== null) {
                    $cleanVal = trim((string) $user->{$addrCol});
                    $user->{$addrCol} = $cleanVal === '' ? null : $cleanVal;
                }
            }

            if ($user->joined_at === null) {
                $user->joined_at = now()->toDateString();
            }
        });

        static::updating(function (self $user): void {
            if ($user->isDirty('member_code') && $user->member_code !== null) {
                $user->member_code = MemberCodeGenerator::normalize($user->member_code) ?? $user->getOriginal('member_code');
            }

            if ($user->isDirty('phone')) {
                $user->phone = PhoneNormalizer::normalize($user->phone);
            }

            if ($user->isDirty('email')) {
                $cleanEmail = $user->email !== null ? strtolower(trim($user->email)) : '';
                $user->email = $cleanEmail === '' ? null : $cleanEmail;
            }

            if ($user->isDirty('instagram_handle')) {
                $user->instagram_handle = InstagramHandleNormalizer::normalize($user->instagram_handle);
            }

            foreach (['district', 'sub_district', 'address'] as $addrCol) {
                if ($user->isDirty($addrCol)) {
                    $cleanVal = $user->{$addrCol} !== null ? trim((string) $user->{$addrCol}) : '';
                    $user->{$addrCol} = $cleanVal === '' ? null : $cleanVal;
                }
            }
        });
    }

    // =========================================================================
    // RELATIONSHIPS & SCOPES
    // =========================================================================

    /**
     * @return BelongsTo<Wilayah, $this>
     */
    public function wilayah(): BelongsTo
    {
        return $this->belongsTo(Wilayah::class, 'wilayah_id');
    }

    /**
     * @return BelongsTo<FamilyCare, $this>
     */
    public function familyCare(): BelongsTo
    {
        return $this->belongsTo(FamilyCare::class, 'family_care_id');
    }

    /**
     * @return HasMany<EventAttendance, $this>
     */
    public function attendances(): HasMany
    {
        return $this->hasMany(EventAttendance::class, 'user_id');
    }

    /**
     * @return HasMany<FamilyCareMembershipHistory, $this>
     */
    public function membershipHistories(): HasMany
    {
        return $this->hasMany(FamilyCareMembershipHistory::class, 'user_id');
    }

    /**
     * @return HasMany<AccountInvitation, $this>
     */
    public function accountInvitations(): HasMany
    {
        return $this->hasMany(AccountInvitation::class, 'user_id');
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
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeForFamilyCare(Builder $query, string $familyCareId): Builder
    {
        return $query->where($this->qualifyColumn('family_care_id'), $familyCareId);
    }

    /**
     * @param  Builder<self>  $query
     * @param  list<string>  $roles
     * @return Builder<self>
     */
    public function scopeWithAnyAppRole(Builder $query, array $roles): Builder
    {
        return $query->whereHas('roles', static fn (Builder $q) => $q->whereIn('name', $roles));
    }

    // =========================================================================
    // MULTI-ROLE & AUTH HELPERS
    // =========================================================================

    /**
     * @return list<string>
     */
    public function roleValues(): array
    {
        if ($this->relationLoaded('roles')) {
            return $this->roles->pluck('name')->values()->all();
        }

        return $this->getRoleNames()->values()->all();
    }

    public function hasAppRole(AppRole $role): bool
    {
        return in_array($role->value, $this->roleValues(), true);
    }

    public function isHeadDepartFc(): bool
    {
        return $this->hasAppRole(AppRole::HeadDepartFc);
    }

    public function isLeaderWilayahFc(): bool
    {
        return $this->hasAppRole(AppRole::LeaderWilayahFc);
    }

    public function isLeaderRayonFc(): bool
    {
        return $this->hasAppRole(AppRole::LeaderRayonFc);
    }

    public function isMemberFc(): bool
    {
        return $this->hasAppRole(AppRole::MemberFc);
    }

    public function isParticipant(): bool
    {
        return $this->hasAppRole(AppRole::Participant);
    }

    public function isFuTeam(): bool
    {
        return $this->hasAppRole(AppRole::FuTeam);
    }

    /**
     * Eligibility check required before promoting someone to Leader Wilayah FC.
     */
    public function hasServedAsRayonLeader(): bool
    {
        if ($this->has_served_as_rayon_leader || $this->isLeaderRayonFc()) {
            return true;
        }

        if ($this->relationLoaded('membershipHistories')) {
            return $this->membershipHistories->contains('to_role', AppRole::LeaderRayonFc->value);
        }

        return $this->membershipHistories()
            ->where('to_role', AppRole::LeaderRayonFc->value)
            ->exists();
    }

    /**
     * Highest FC operational role for display & sorting.
     */
    public function fcTierRole(): AppRole
    {
        if ($this->isHeadDepartFc()) {
            return AppRole::HeadDepartFc;
        }
        if ($this->isLeaderWilayahFc()) {
            return AppRole::LeaderWilayahFc;
        }
        if ($this->isLeaderRayonFc()) {
            return AppRole::LeaderRayonFc;
        }
        if ($this->isMemberFc()) {
            return AppRole::MemberFc;
        }
        if ($this->isFuTeam()) {
            return AppRole::FuTeam;
        }

        return AppRole::Participant;
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public function formattedRoles(): array
    {
        $items = [];
        foreach ($this->roleValues() as $name) {
            $enum = AppRole::tryFrom($name);
            if ($enum !== null) {
                $items[] = [
                    'value' => $enum->value,
                    'label' => $enum->label(),
                ];
            }
        }

        return $items;
    }

    /**
     * Whether this account is eligible for login once activated and is awaiting password setup.
     */
    public function isPendingActivation(): bool
    {
        if (! empty($this->password) || ! $this->is_whitelisted) {
            return false;
        }

        foreach ($this->roleValues() as $roleName) {
            $enum = AppRole::tryFrom($roleName);
            if ($enum !== null && $enum->canLogin()) {
                return true;
            }
        }

        return false;
    }

    /**
     * Whether this account is allowed to authenticate into the application.
     */
    public function canAuthenticate(): bool
    {
        if (! $this->is_active || ! $this->is_whitelisted || empty($this->password)) {
            return false;
        }

        $roles = $this->roleValues();
        foreach ($roles as $roleName) {
            $enum = AppRole::tryFrom($roleName);
            if ($enum !== null && $enum->canLogin()) {
                return true;
            }
        }

        return false;
    }

    /**
     * Determine the landing route after login according to access.
     */
    public function defaultHomeRouteName(): string
    {
        if ($this->canAccessEvents()) {
            return 'home.index';
        }

        return 'profile.show';
    }

    public function avatarUrl(): ?string
    {
        return $this->avatar_path ? Storage::disk('public')->url($this->avatar_path) : null;
    }

    public function instagramUrl(): ?string
    {
        return InstagramHandleNormalizer::toProfileUrl($this->instagram_handle);
    }

    public function formattedAddress(): ?string
    {
        $parts = array_filter([
            $this->address !== null ? trim($this->address) : null,
            $this->sub_district !== null ? trim($this->sub_district) : null,
            $this->district !== null ? trim($this->district) : null,
        ], static fn (?string $part): bool => $part !== null && $part !== '');

        return $parts !== [] ? implode(', ', $parts) : null;
    }

    public function googleMapsUrl(): ?string
    {
        $formatted = $this->formattedAddress();
        if ($formatted === null) {
            return null;
        }

        return 'https://www.google.com/maps/search/?api=1&query='.rawurlencode($formatted);
    }

    public function effectiveJoinedAt(): CarbonInterface
    {
        return $this->joined_at ?? $this->created_at ?? now();
    }

    public function canManageOwnWilayah(): bool
    {
        return $this->isLeaderWilayahFc() && $this->wilayah_id !== null;
    }

    public function canManageOwnRayon(): bool
    {
        return $this->isLeaderRayonFc() && $this->family_care_id !== null;
    }

    public function canAccessMembersDirectory(): bool
    {
        return $this->isHeadDepartFc()
            || $this->canManageOwnWilayah()
            || $this->canManageOwnRayon();
    }

    public function canAccessEvents(): bool
    {
        return $this->isHeadDepartFc()
            || $this->canManageOwnWilayah()
            || $this->canManageOwnRayon()
            || ($this->isMemberFc() && $this->family_care_id !== null);
    }
}
