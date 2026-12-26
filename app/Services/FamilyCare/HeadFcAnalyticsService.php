<?php

declare(strict_types=1);

namespace App\Services\FamilyCare;

use App\Enums\AppRole;
use App\Enums\AttendanceStatus;
use App\Enums\MembershipChangeReason;
use App\Models\Event;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class HeadFcAnalyticsService
{
    /**
     * Computes Head Depart FC cross-Wilayah metrics, 4 comparative charts per Wilayah,
     * eligible Leader Wilayah FC candidates (must have served as Leader Rayon FC),
     * and Top 5 Wilayah leaderboard using strict DISTINCT user counts.
     *
     * @return array<string, mixed>
     */
    public function getAnalytics(
        string $monthlyFilter,
        int $yearlyFilterYear,
        ?string $yearlyWilayahId
    ): array {
        $monthStart = preg_match('/^(20\d{2})-(0[1-9]|1[0-2])$/', trim($monthlyFilter)) === 1
            ? Carbon::createFromFormat('!Y-m', trim($monthlyFilter))->startOfMonth()
            : now()->startOfMonth();
        $monthEnd = $monthStart->copy()->endOfMonth();

        /** @var Collection<int, Wilayah> $wilayahs */
        $wilayahs = Wilayah::query()
            ->with(['leaders', 'rayons'])
            ->orderByDesc('is_active')
            ->orderBy('code')
            ->get();

        $activeWilayahs = $wilayahs->where('is_active', true)->values();
        $totalActiveRayons = FamilyCare::query()->where('is_active', true)->count();

        // Global DISTINCT KPIs — zero double counting across multi-role users
        $totalActiveLeaders = User::query()
            ->where('is_active', true)
            ->withAnyAppRole(AppRole::leaderRoleValues())
            ->distinct('users.id')
            ->count('users.id');

        $totalOfficialMembers = User::query()
            ->where('is_active', true)
            ->withAnyAppRole(AppRole::officialMemberRoleValues())
            ->distinct('users.id')
            ->count('users.id');

        $unaffiliatedHeadsCount = User::query()
            ->where('is_active', true)
            ->whereNull('wilayah_id')
            ->whereNull('family_care_id')
            ->withAnyAppRole([AppRole::HeadDepartFc->value])
            ->distinct('users.id')
            ->count('users.id');

        $allActiveUsers = User::query()
            ->where('is_active', true)
            ->with(['roles', 'wilayah', 'familyCare', 'membershipHistories'])
            ->get();

        $usersByWilayah = $allActiveUsers
            ->filter(static fn (User $u): bool => $u->wilayah_id !== null)
            ->groupBy('wilayah_id');

        $wilayahManagerList = [];
        $membersPerWilayahSeries = [];

        foreach ($wilayahs as $wilayah) {
            /** @var Collection<int, User> $usersInWilayah */
            $usersInWilayah = $usersByWilayah->get($wilayah->id, collect());

            $leadersInWilayah = $usersInWilayah
                ->filter(static fn (User $u): bool => $u->isLeaderWilayahFc() || $u->isLeaderRayonFc())
                ->unique('id')
                ->count();
            $officialInWilayah = $usersInWilayah
                ->filter(static fn (User $u): bool => $u->isHeadDepartFc() || $u->isLeaderWilayahFc() || $u->isLeaderRayonFc() || $u->isMemberFc())
                ->unique('id')
                ->count();
            $regularMembers = max(0, $officialInWilayah - $leadersInWilayah);
            $participantsInWilayah = $usersInWilayah
                ->filter(static fn (User $u): bool => ! $u->isHeadDepartFc() && ! $u->isLeaderWilayahFc() && ! $u->isLeaderRayonFc() && ! $u->isMemberFc() && $u->isParticipant())
                ->unique('id')
                ->count();

            $wilayahManagerList[] = [
                'id' => $wilayah->id,
                'code' => $wilayah->code,
                'name' => $wilayah->name,
                'slug' => $wilayah->slug,
                'region' => $wilayah->region,
                'color_token' => $wilayah->color_token,
                'is_active' => $wilayah->is_active,
                'rayons_count' => $wilayah->rayons->where('is_active', true)->count(),
                'leaders' => $wilayah->leaders->map(static fn (User $l): array => [
                    'id' => $l->id,
                    'member_code' => $l->member_code,
                    'name' => $l->name,
                    'phone' => $l->phone,
                ])->values()->all(),
                'members_count' => $officialInWilayah,
                'participants_count' => $participantsInWilayah,
            ];

            if ($wilayah->is_active) {
                $membersPerWilayahSeries[] = [
                    'wilayah_id' => $wilayah->id,
                    'code' => $wilayah->code,
                    'name' => $wilayah->name,
                    'leaders' => $leadersInWilayah,
                    'members' => $regularMembers,
                    'total_members' => $officialInWilayah,
                    'participants' => $participantsInWilayah,
                ];
            }
        }

        // Map rayon_id -> wilayah_id for rolling up held meets
        $rayonToWilayah = FamilyCare::query()->pluck('wilayah_id', 'id');

        $monthlyHeldEvents = Event::query()
            ->heldMeets()
            ->whereBetween('scheduled_at', [$monthStart, $monthEnd])
            ->withCount([
                'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
            ])
            ->get()
            ->groupBy(static fn (Event $ev): string => (string) ($rayonToWilayah[$ev->family_care_id] ?? ''));

        $meetsPerWilayahMonthlySeries = [];
        foreach ($activeWilayahs as $wilayah) {
            $wEvents = $monthlyHeldEvents->get($wilayah->id, collect());
            $meetsPerWilayahMonthlySeries[] = [
                'wilayah_id' => $wilayah->id,
                'code' => $wilayah->code,
                'name' => $wilayah->name,
                'region' => $wilayah->region,
                'color_token' => $wilayah->color_token,
                'meets_count' => $wEvents->count(),
                'total_attendance' => (int) $wEvents->sum('present_count'),
            ];
        }

        $top5Wilayahs = collect($meetsPerWilayahMonthlySeries)
            ->sort(static fn (array $a, array $b): int => [$b['meets_count'], $b['total_attendance'], $a['code']]
                <=> [$a['meets_count'], $a['total_attendance'], $b['code']])
            ->take(5)
            ->values()
            ->all();

        // Yearly meets for selected Wilayah (Jan–Dec)
        $selectedYearlyWilayah = $yearlyWilayahId !== null
            ? ($wilayahs->firstWhere('id', $yearlyWilayahId) ?? $activeWilayahs->first())
            : $activeWilayahs->first();

        $yearlyMeetsSeries = [];
        if ($selectedYearlyWilayah !== null) {
            $yearStart = Carbon::create($yearlyFilterYear, 1, 1, 0, 0, 0);
            $yearEnd = Carbon::create($yearlyFilterYear, 12, 31, 23, 59, 59);
            $wRayonIds = $selectedYearlyWilayah->rayons->pluck('id')->all();

            $yearlyEvents = Event::query()
                ->whereIn('family_care_id', $wRayonIds)
                ->heldMeets()
                ->whereBetween('scheduled_at', [$yearStart, $yearEnd])
                ->get();

            $countsByMonth = [];
            foreach ($yearlyEvents as $ev) {
                $m = (int) $ev->scheduled_at->format('n');
                $countsByMonth[$m] = ($countsByMonth[$m] ?? 0) + 1;
            }

            for ($m = 1; $m <= 12; $m++) {
                $yearlyMeetsSeries[] = [
                    'month_number' => $m,
                    'month_label' => Carbon::create($yearlyFilterYear, $m, 1)->translatedFormat('M'),
                    'meets_count' => $countsByMonth[$m] ?? 0,
                ];
            }
        }

        // Monthly new member growth per Wilayah (only Joined / Promoted — excludes transfers & revocations)
        $historyCounts = FamilyCareMembershipHistory::query()
            ->whereIn('reason', [
                MembershipChangeReason::Joined->value,
                MembershipChangeReason::Promoted->value,
            ])
            ->whereIn('to_role', [
                AppRole::MemberFc->value,
                AppRole::LeaderRayonFc->value,
                AppRole::LeaderWilayahFc->value,
            ])
            ->whereBetween('effective_date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->whereNotNull('wilayah_id')
            ->selectRaw('wilayah_id, COUNT(DISTINCT user_id) as added_count')
            ->groupBy('wilayah_id')
            ->pluck('added_count', 'wilayah_id');

        $memberGrowthPerWilayahSeries = [];
        foreach ($activeWilayahs as $wilayah) {
            $memberGrowthPerWilayahSeries[] = [
                'wilayah_id' => $wilayah->id,
                'code' => $wilayah->code,
                'name' => $wilayah->name,
                'added_count' => (int) ($historyCounts[$wilayah->id] ?? 0),
            ];
        }

        // Eligible candidates for Leader Wilayah FC: strictly those who have served or currently serve as Leader Rayon FC
        $eligibleWilayahLeaders = $allActiveUsers
            ->filter(static fn (User $u): bool => $u->hasServedAsRayonLeader())
            ->sortBy('name')
            ->map(static fn (User $u): array => [
                'id' => $u->id,
                'member_code' => $u->member_code,
                'name' => $u->name,
                'phone' => $u->phone,
                'wilayah_name' => $u->wilayah?->name,
                'family_care_name' => $u->familyCare?->name,
                'roles_label' => implode(', ', array_column($u->formattedRoles(), 'label')),
            ])
            ->values()
            ->all();

        return [
            'kpis' => [
                'total_active_wilayahs' => $activeWilayahs->count(),
                'total_active_rayons' => $totalActiveRayons,
                'total_active_leaders' => $totalActiveLeaders,
                'total_official_members' => $totalOfficialMembers,
                'unaffiliated_heads_count' => $unaffiliatedHeadsCount,
            ],
            'wilayahs' => $wilayahManagerList,
            'eligibleWilayahLeaders' => $eligibleWilayahLeaders,
            'membersPerWilayahSeries' => $membersPerWilayahSeries,
            'meetsPerWilayahMonthlySeries' => $meetsPerWilayahMonthlySeries,
            'yearlySelectedWilayahId' => $selectedYearlyWilayah?->id,
            'yearlyMeetsSeries' => $yearlyMeetsSeries,
            'memberGrowthPerWilayahSeries' => $memberGrowthPerWilayahSeries,
            'top5Wilayahs' => $top5Wilayahs,
        ];
    }
}
