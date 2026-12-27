<?php

declare(strict_types=1);

namespace App\Actions\FamilyCare;

use App\Enums\AppRole;
use App\Enums\MembershipChangeReason;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class WilayahManagementAction
{
    /**
     * Create a new Wilayah FC and optionally connect an initial Leader Wilayah FC
     * (must have previously served as Leader Rayon FC).
     *
     * @param  array<string, mixed>  $data
     */
    public function createWilayah(array $data, User $actor): Wilayah
    {
        return DB::transaction(function () use ($data, $actor): Wilayah {
            $code = ! empty($data['code'])
                ? strtoupper(trim((string) $data['code']))
                : $this->generateUniqueCode();
            $name = trim((string) $data['name']);
            $region = ! empty($data['region']) ? trim((string) $data['region']) : null;
            $slug = $this->uniqueSlug(Str::slug($code.' '.($region ?? $name)));

            $colorToken = (string) ($data['color_token'] ?? Wilayah::COLOR_TOKENS[0]);
            if (! in_array($colorToken, Wilayah::COLOR_TOKENS, true)) {
                $colorToken = Wilayah::COLOR_TOKENS[0];
            }

            $wilayah = Wilayah::query()->create([
                'code' => $code,
                'name' => $name,
                'slug' => $slug,
                'region' => $region,
                'color_token' => $colorToken,
                'is_active' => true,
            ]);

            if (! empty($data['initial_leader_id'])) {
                $candidate = User::query()->with(['roles', 'membershipHistories'])->findOrFail((string) $data['initial_leader_id']);
                $this->assignLeaderWilayah($wilayah, $candidate, $actor);
            }

            activity('wilayah')
                ->causedBy($actor)
                ->performedOn($wilayah)
                ->withProperties(['code' => $wilayah->code, 'region' => $wilayah->region])
                ->log("Membuat Wilayah FC baru: {$wilayah->name}");

            return $wilayah->load('leaders');
        });
    }

    /**
     * Promote/assign an existing user to Leader Wilayah FC.
     * Strictly enforces that the candidate has previously served (or currently serves) as Leader Rayon FC.
     *
     * @throws ValidationException
     */
    public function assignLeaderWilayah(Wilayah $wilayah, User $candidate, User $actor): User
    {
        $candidate->loadMissing(['roles', 'familyCare', 'membershipHistories']);

        if (! $candidate->hasServedAsRayonLeader()) {
            throw ValidationException::withMessages([
                'leader_id' => 'Hanya anggota yang pernah atau sedang menjabat sebagai Leader Rayon FC yang dapat dipromosikan menjadi Leader Wilayah FC.',
            ]);
        }

        $previousRole = $candidate->fcTierRole()->value;

        // Preserve global/non-conflicting roles; if candidate led a Rayon in a different Wilayah, detach that Rayon role
        $preservedRoles = array_values(array_filter(
            $candidate->roleValues(),
            static function (string $r) use ($candidate, $wilayah): bool {
                if (in_array($r, [AppRole::HeadDepartFc->value, AppRole::FuTeam->value], true)) {
                    return true;
                }
                if ($r === AppRole::LeaderRayonFc->value && $candidate->familyCare?->wilayah_id === $wilayah->id) {
                    return true;
                }

                return false;
            }
        ));

        $nextRoles = array_values(array_unique([...$preservedRoles, AppRole::LeaderWilayahFc->value]));

        $nextFamilyCareId = ($candidate->familyCare?->wilayah_id === $wilayah->id)
            ? $candidate->family_care_id
            : null;

        $candidate->forceFill([
            'wilayah_id' => $wilayah->id,
            'family_care_id' => $nextFamilyCareId,
            'has_served_as_rayon_leader' => true,
            'is_whitelisted' => true,
            'is_active' => true,
            'became_member_at' => $candidate->became_member_at ?? now()->toDateString(),
        ])->save();

        $candidate->syncRoles($nextRoles);

        FamilyCareMembershipHistory::query()->create([
            'user_id' => $candidate->id,
            'wilayah_id' => $wilayah->id,
            'family_care_id' => $nextFamilyCareId,
            'from_role' => $previousRole,
            'to_role' => AppRole::LeaderWilayahFc->value,
            'reason' => MembershipChangeReason::LeaderAssigned,
            'effective_date' => now()->toDateString(),
            'changed_by' => $actor->id,
        ]);

        activity('wilayah')
            ->causedBy($actor)
            ->performedOn($wilayah)
            ->withProperties(['leader_id' => $candidate->id, 'leader_name' => $candidate->name])
            ->log("Menugaskan {$candidate->name} sebagai Leader Wilayah {$wilayah->name}");

        return $candidate;
    }

    public function revokeLeaderWilayah(Wilayah $wilayah, User $leader, User $actor): void
    {
        $leader->loadMissing('roles');
        if ($leader->wilayah_id !== $wilayah->id || ! $leader->isLeaderWilayahFc()) {
            return;
        }

        $remainingRoles = array_values(array_filter(
            $leader->roleValues(),
            static fn (string $r): bool => $r !== AppRole::LeaderWilayahFc->value
        ));

        if (
            ! in_array(AppRole::LeaderRayonFc->value, $remainingRoles, true)
            && ! in_array(AppRole::HeadDepartFc->value, $remainingRoles, true)
            && ! in_array(AppRole::MemberFc->value, $remainingRoles, true)
        ) {
            $remainingRoles[] = AppRole::MemberFc->value;
        }

        $leader->syncRoles($remainingRoles);

        FamilyCareMembershipHistory::query()->create([
            'user_id' => $leader->id,
            'wilayah_id' => $wilayah->id,
            'family_care_id' => $leader->family_care_id,
            'from_role' => AppRole::LeaderWilayahFc->value,
            'to_role' => in_array(AppRole::LeaderRayonFc->value, $remainingRoles, true)
                ? AppRole::LeaderRayonFc->value
                : (in_array(AppRole::HeadDepartFc->value, $remainingRoles, true)
                    ? AppRole::HeadDepartFc->value
                    : AppRole::MemberFc->value),
            'reason' => MembershipChangeReason::LeaderRevoked,
            'effective_date' => now()->toDateString(),
            'changed_by' => $actor->id,
        ]);

        activity('wilayah')
            ->causedBy($actor)
            ->performedOn($wilayah)
            ->withProperties(['leader_id' => $leader->id, 'leader_name' => $leader->name])
            ->log("Mencabut peran Leader Wilayah FC dari {$leader->name} pada {$wilayah->name}");
    }

    private function generateUniqueCode(): string
    {
        $maxNumber = 0;
        $codes = Wilayah::withTrashed()->pluck('code');

        foreach ($codes as $existingCode) {
            if (is_string($existingCode) && preg_match('/^WIL-(\d+)$/i', trim($existingCode), $matches) === 1) {
                $maxNumber = max($maxNumber, (int) $matches[1]);
            }
        }

        $next = $maxNumber + 1;
        while (Wilayah::withTrashed()->where('code', 'WIL-'.$next)->exists()) {
            $next++;
        }

        return 'WIL-'.$next;
    }

    private function uniqueSlug(string $base): string
    {
        $slug = $base !== '' ? $base : 'wil-'.Str::lower(Str::random(5));
        $candidate = $slug;
        $counter = 2;

        while (Wilayah::withTrashed()->where('slug', $candidate)->exists()) {
            $candidate = "{$slug}-{$counter}";
            $counter++;
        }

        return $candidate;
    }
}
