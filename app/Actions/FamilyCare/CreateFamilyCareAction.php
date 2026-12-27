<?php

declare(strict_types=1);

namespace App\Actions\FamilyCare;

use App\Enums\AppRole;
use App\Enums\MembershipChangeReason;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use App\Support\MemberCodeGenerator;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Manages Rayon FC (`family_cares`) creation and Leader Rayon FC assignment under a parent Wilayah.
 */
class CreateFamilyCareAction
{
    /**
     * Create a new Rayon FC inside the specified Wilayah, seed default event types,
     * and optionally connect an initial Leader Rayon FC.
     *
     * @param  array<string, mixed>  $data
     */
    public function execute(Wilayah $wilayah, array $data, User $actor): FamilyCare
    {
        return DB::transaction(function () use ($wilayah, $data, $actor): FamilyCare {
            $code = ! empty($data['code'])
                ? strtoupper(trim((string) $data['code']))
                : $this->generateUniqueCode($wilayah);
            $name = trim((string) $data['name']);
            $region = ! empty($data['region']) ? trim((string) $data['region']) : null;
            $slug = $this->uniqueSlug(Str::slug($code.' '.($region ?? $name)));

            $colorToken = (string) ($data['color_token'] ?? $wilayah->color_token ?? FamilyCare::COLOR_TOKENS[0]);
            if (! in_array($colorToken, FamilyCare::COLOR_TOKENS, true)) {
                $colorToken = FamilyCare::COLOR_TOKENS[0];
            }

            $rayon = FamilyCare::query()->create([
                'wilayah_id' => $wilayah->id,
                'code' => $code,
                'name' => $name,
                'slug' => $slug,
                'region' => $region,
                'color_token' => $colorToken,
                'regular_schedule' => ! empty($data['regular_schedule']) ? trim((string) $data['regular_schedule']) : null,
                'is_active' => true,
            ]);

            foreach (['Regular Rayon', 'Fellowship & Hangout'] as $defaultType) {
                EventType::query()->create([
                    'family_care_id' => $rayon->id,
                    'name' => $defaultType,
                    'is_active' => true,
                ]);
            }

            $leaderMode = (string) ($data['leader_mode'] ?? 'none');
            if ($leaderMode === 'existing' && ! empty($data['existing_leader_id'])) {
                $leader = User::query()->findOrFail((string) $data['existing_leader_id']);
                $this->attachExistingAsLeader($rayon, $leader, $actor);
            } elseif ($leaderMode === 'new' && ! empty($data['new_leader_name'])) {
                $this->createAndAttachNewLeader($rayon, $data, $actor);
            }

            activity('rayon')
                ->causedBy($actor)
                ->performedOn($rayon)
                ->withProperties(['code' => $rayon->code, 'wilayah' => $wilayah->code])
                ->log("Membuat Rayon FC baru: {$rayon->name}");

            return $rayon->load('leaders');
        });
    }

    public function attachExistingAsLeader(FamilyCare $rayon, User $user, User $actor): User
    {
        if (empty($user->password)) {
            throw ValidationException::withMessages([
                'existing_leader_id' => 'Anggota ini belum memiliki kata sandi. Atur kata sandi terlebih dahulu di Direktori Anggota sebelum mempromosikannya sebagai Leader Rayon FC.',
            ]);
        }

        $user->loadMissing('roles');
        $previousRole = $user->fcTierRole()->value;

        $preservedRoles = array_values(array_filter(
            $user->roleValues(),
            static fn (string $r): bool => in_array($r, [
                AppRole::HeadDepartFc->value,
                AppRole::LeaderWilayahFc->value,
                AppRole::FuTeam->value,
            ], true)
        ));
        $nextRoles = array_values(array_unique([...$preservedRoles, AppRole::LeaderRayonFc->value]));

        $user->forceFill([
            'wilayah_id' => $rayon->wilayah_id,
            'family_care_id' => $rayon->id,
            'has_served_as_rayon_leader' => true,
            'is_whitelisted' => true,
            'is_active' => true,
            'became_member_at' => $user->became_member_at ?? now()->toDateString(),
        ])->save();

        $user->syncRoles($nextRoles);

        FamilyCareMembershipHistory::query()->create([
            'user_id' => $user->id,
            'wilayah_id' => $rayon->wilayah_id,
            'family_care_id' => $rayon->id,
            'from_role' => $previousRole,
            'to_role' => AppRole::LeaderRayonFc->value,
            'reason' => MembershipChangeReason::LeaderAssigned,
            'effective_date' => now()->toDateString(),
            'changed_by' => $actor->id,
        ]);

        activity('rayon')
            ->causedBy($actor)
            ->performedOn($rayon)
            ->withProperties(['leader_id' => $user->id, 'leader_name' => $user->name])
            ->log("Menugaskan {$user->name} sebagai Leader Rayon {$rayon->name}");

        return $user;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function createAndAttachNewLeader(FamilyCare $rayon, array $data, User $actor): User
    {
        $memberCode = ! empty($data['new_leader_member_code'])
            ? MemberCodeGenerator::normalize((string) $data['new_leader_member_code'])
            : MemberCodeGenerator::generate();

        $leader = User::query()->create([
            'wilayah_id' => $rayon->wilayah_id,
            'family_care_id' => $rayon->id,
            'member_code' => $memberCode,
            'name' => trim((string) $data['new_leader_name']),
            'phone' => PhoneNormalizer::normalize(isset($data['new_leader_phone']) ? (string) $data['new_leader_phone'] : null),
            'email' => ! empty($data['new_leader_email']) ? strtolower(trim((string) $data['new_leader_email'])) : null,
            'birth_date' => ! empty($data['new_leader_birth_date']) ? (string) $data['new_leader_birth_date'] : null,
            'password' => Hash::make((string) $data['new_leader_password']),
            'joined_at' => now()->toDateString(),
            'became_member_at' => now()->toDateString(),
            'has_served_as_rayon_leader' => true,
            'is_whitelisted' => true,
            'is_active' => true,
        ]);

        $leader->syncRoles([AppRole::LeaderRayonFc->value]);

        FamilyCareMembershipHistory::query()->create([
            'user_id' => $leader->id,
            'wilayah_id' => $rayon->wilayah_id,
            'family_care_id' => $rayon->id,
            'from_role' => null,
            'to_role' => AppRole::LeaderRayonFc->value,
            'reason' => MembershipChangeReason::LeaderAssigned,
            'effective_date' => now()->toDateString(),
            'changed_by' => $actor->id,
        ]);

        activity('rayon')
            ->causedBy($actor)
            ->performedOn($rayon)
            ->withProperties(['leader_id' => $leader->id, 'leader_name' => $leader->name])
            ->log("Membuat dan menugaskan Leader Rayon baru {$leader->name} untuk {$rayon->name}");

        return $leader;
    }

    public function revokeLeader(FamilyCare $rayon, User $leader, User $actor): void
    {
        $leader->loadMissing('roles');
        if ($leader->family_care_id !== $rayon->id || ! $leader->isLeaderRayonFc()) {
            return;
        }

        $remainingRoles = array_values(array_filter(
            $leader->roleValues(),
            static fn (string $r): bool => $r !== AppRole::LeaderRayonFc->value
        ));

        if (
            ! in_array(AppRole::MemberFc->value, $remainingRoles, true)
            && ! in_array(AppRole::LeaderWilayahFc->value, $remainingRoles, true)
            && ! in_array(AppRole::HeadDepartFc->value, $remainingRoles, true)
        ) {
            $remainingRoles[] = AppRole::MemberFc->value;
        }

        // Preserve has_served_as_rayon_leader = true so they remain eligible for Leader Wilayah FC
        $leader->forceFill(['has_served_as_rayon_leader' => true])->save();
        $leader->syncRoles($remainingRoles);

        FamilyCareMembershipHistory::query()->create([
            'user_id' => $leader->id,
            'wilayah_id' => $rayon->wilayah_id,
            'family_care_id' => $rayon->id,
            'from_role' => AppRole::LeaderRayonFc->value,
            'to_role' => in_array(AppRole::LeaderWilayahFc->value, $remainingRoles, true)
                ? AppRole::LeaderWilayahFc->value
                : (in_array(AppRole::HeadDepartFc->value, $remainingRoles, true)
                    ? AppRole::HeadDepartFc->value
                    : AppRole::MemberFc->value),
            'reason' => MembershipChangeReason::LeaderRevoked,
            'effective_date' => now()->toDateString(),
            'changed_by' => $actor->id,
        ]);

        activity('rayon')
            ->causedBy($actor)
            ->performedOn($rayon)
            ->withProperties(['leader_id' => $leader->id, 'leader_name' => $leader->name])
            ->log("Mencabut peran Leader Rayon FC dari {$leader->name} pada {$rayon->name}");
    }

    private function generateUniqueCode(Wilayah $wilayah): string
    {
        if (preg_match('/(\d+)$/', trim($wilayah->code), $matches) === 1) {
            $suffix = $matches[1];
        } else {
            $clean = preg_replace('/[^A-Z0-9]/', '', strtoupper(preg_replace('/^WIL-?/i', '', trim($wilayah->code)) ?? ''));
            $suffix = $clean !== '' ? $clean : '0';
        }

        foreach (range('A', 'Z') as $letter) {
            $candidate = "FC-{$suffix}{$letter}";
            if (! FamilyCare::withTrashed()->where('code', $candidate)->exists()) {
                return $candidate;
            }
        }

        $n = 27;
        while (FamilyCare::withTrashed()->where('code', "FC-{$suffix}-{$n}")->exists()) {
            $n++;
        }

        return "FC-{$suffix}-{$n}";
    }

    private function uniqueSlug(string $base): string
    {
        $slug = $base !== '' ? $base : 'fc-'.Str::lower(Str::random(5));
        $candidate = $slug;
        $counter = 2;

        while (FamilyCare::withTrashed()->where('slug', $candidate)->exists()) {
            $candidate = "{$slug}-{$counter}";
            $counter++;
        }

        return $candidate;
    }
}
