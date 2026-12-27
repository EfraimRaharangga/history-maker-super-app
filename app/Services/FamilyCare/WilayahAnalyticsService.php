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

class WilayahAnalyticsService
{
    /**
     * @return array<string, mixed>
     */
    public function getAnalytics(
        Wilayah $wilayah,
        string $monthlyFilter,
        int $yearlyFilterYear,
        ?string $yearlyRayonId
    ): array {
        $monthStart = preg_match('/^(20\d{2})-(0[1-9]|1[0-2])$/', trim($monthlyFilter)) === 1
            ? Carbon::createFromFormat('!Y-m', trim($monthlyFilter))->startOfMonth()
            : now()->startOfMonth();
        $monthEnd = $monthStart->copy()->endOfMonth();

        /** @var Collection<int, FamilyCare> $rayons */
        $rayons = FamilyCare::query()
            ->forWilayah($wilayah->id)
            ->with(['leaders'])
            ->orderByDesc('is_active')
            ->orderBy('code')
            ->get();

        $activeRayons = $rayons->where('is_active', true)->values();
        $rayonIds = $rayons->pluck('id')->all();

        $usersInWilayah = User::query()
            ->forWilayah($wilayah->id)
            ->where('is_active', true)
            ->with('roles')
            ->get();

        $usersByRayon = $usersInWilayah->groupBy('family_care_id');

        $totalActiveRayonLeaders = $usersInWilayah
            ->filter(static fn (User $u): bool => $u->isLeaderRayonFc())
            ->unique('id')
            ->count();

        $totalOfficialMembers = $usersInWilayah
            ->filter(static fn (User $u): bool => $u->isHeadDepartFc() || $u->isLeaderWilayahFc() || $u->isLeaderRayonFc() || $u->isMemberFc())
            ->unique('id')
            ->count();

        $totalParticipants = $usersInWilayah
            ->filter(static fn (User $u): bool => ! $u->isHeadDepartFc() && ! $u->isLeaderWilayahFc() && ! $u->isLeaderRayonFc() && ! $u->isMemberFc() && $u->isParticipant())
            ->unique('id')
            ->count();

        $rayonManagerList = [];
        $membersPerRayonSeries = [];

        foreach ($rayons as $rayon) {
            /** @var Collection<int, User> $usersInRayon */
            $usersInRayon = $usersByRayon->get($rayon->id, collect());

            $leadersCount = $usersInRayon->filter(static fn (User $u): bool => $u->isLeaderRayonFc())->count();
            $officialCount = $usersInRayon->filter(static fn (User $u): bool => $u->isHeadDepartFc() || $u->isLeaderWilayahFc() || $u->isLeaderRayonFc() || $u->isMemberFc())->count();
            $regularMembersCount = max(0, $officialCount - $leadersCount);
            $participantsCount = $usersInRayon->filter(static fn (User $u): bool => ! $u->isHeadDepartFc() && ! $u->isLeaderWilayahFc() && ! $u->isLeaderRayonFc() && ! $u->isMemberFc() && $u->isParticipant())->count();

            $rayonManagerList[] = [
                'id' => $rayon->id,
                'wilayah_id' => $wilayah->id,
                'code' => $rayon->code,
                'name' => $rayon->name,
                'slug' => $rayon->slug,
                'region' => $rayon->region,
                'color_token' => $rayon->color_token,
                'regular_schedule' => $rayon->regular_schedule,
                'is_active' => $rayon->is_active,
                'leaders' => $rayon->leaders->map(static fn (User $l): array => [
                    'id' => $l->id,
                    'member_code' => $l->member_code,
                    'name' => $l->name,
                    'phone' => $l->phone,
                ])->values()->all(),
                'members_count' => $officialCount,
                'participants_count' => $participantsCount,
            ];

            if ($rayon->is_active) {
                $membersPerRayonSeries[] = [
                    'family_care_id' => $rayon->id,
                    'code' => $rayon->code,
                    'name' => $rayon->name,
                    'leaders' => $leadersCount,
                    'members' => $regularMembersCount,
                    'total_members' => $officialCount,
                    'participants' => $participantsCount,
                ];
            }
        }

        // Monthly held meets per Rayon
        $monthlyEvents = Event::query()
            ->whereIn('family_care_id', $rayonIds)
            ->heldMeets()
            ->whereBetween('scheduled_at', [$monthStart, $monthEnd])
            ->withCount([
                'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
            ])
            ->get()
            ->groupBy('family_care_id');

        $meetsPerRayonMonthlySeries = [];
        foreach ($activeRayons as $rayon) {
            $rEvents = $monthlyEvents->get($rayon->id, collect());
            $meetsPerRayonMonthlySeries[] = [
                'family_care_id' => $rayon->id,
                'code' => $rayon->code,
                'name' => $rayon->name,
                'region' => $rayon->region,
                'color_token' => $rayon->color_token,
                'meets_count' => $rEvents->count(),
                'total_attendance' => (int) $rEvents->sum('present_count'),
            ];
        }

        $top5Rayons = collect($meetsPerRayonMonthlySeries)
            ->sort(static fn (array $a, array $b): int => [$b['meets_count'], $b['total_attendance'], $a['code']]
                <=> [$a['meets_count'], $a['total_attendance'], $b['code']])
            ->take(5)
            ->values()
            ->all();

        // Yearly meets for selected Rayon
        $selectedYearlyRayon = $yearlyRayonId !== null
            ? ($rayons->firstWhere('id', $yearlyRayonId) ?? $activeRayons->first())
            : $activeRayons->first();

        $yearlyMeetsSeries = [];
        if ($selectedYearlyRayon !== null) {
            $yearStart = Carbon::create($yearlyFilterYear, 1, 1, 0, 0, 0);
            $yearEnd = Carbon::create($yearlyFilterYear, 12, 31, 23, 59, 59);

            $yearlyEvents = Event::query()
                ->forFamilyCare($selectedYearlyRayon->id)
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

        // Monthly member growth per Rayon (only Joined / Promoted — excludes transfers & revocations)
        $historyCounts = FamilyCareMembershipHistory::query()
            ->whereIn('family_care_id', $rayonIds)
            ->whereIn('reason', [
                MembershipChangeReason::Joined->value,
                MembershipChangeReason::Promoted->value,
            ])
            ->whereIn('to_role', [AppRole::MemberFc->value, AppRole::LeaderRayonFc->value])
            ->whereBetween('effective_date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->selectRaw('family_care_id, COUNT(DISTINCT user_id) as added_count')
            ->groupBy('family_care_id')
            ->pluck('added_count', 'family_care_id');

        $memberGrowthPerRayonSeries = [];
        foreach ($activeRayons as $rayon) {
            $memberGrowthPerRayonSeries[] = [
                'family_care_id' => $rayon->id,
                'code' => $rayon->code,
                'name' => $rayon->name,
                'added_count' => (int) ($historyCounts[$rayon->id] ?? 0),
            ];
        }

        $candidateLeaders = $usersInWilayah
            ->filter(static fn (User $u): bool => $u->isMemberFc() || $u->isLeaderRayonFc() || $u->isLeaderWilayahFc() || $u->isFuTeam())
            ->sortBy('name')
            ->map(static fn (User $u): array => [
                'id' => $u->id,
                'member_code' => $u->member_code,
                'name' => $u->name,
                'phone' => $u->phone,
                'family_care_name' => $rayons->firstWhere('id', $u->family_care_id)?->name,
                'roles_label' => implode(', ', array_column($u->formattedRoles(), 'label')),
            ])
            ->values()
            ->all();

        return [
            'kpis' => [
                'total_active_rayons' => $activeRayons->count(),
                'total_active_leaders' => $totalActiveRayonLeaders,
                'total_official_members' => $totalOfficialMembers,
                'total_participants' => $totalParticipants,
            ],
            'rayons' => $rayonManagerList,
            'candidateLeaders' => $candidateLeaders,
            'membersPerRayonSeries' => $membersPerRayonSeries,
            'meetsPerRayonMonthlySeries' => $meetsPerRayonMonthlySeries,
            'yearlySelectedRayonId' => $selectedYearlyRayon?->id,
            'yearlyMeetsSeries' => $yearlyMeetsSeries,
            'memberGrowthPerRayonSeries' => $memberGrowthPerRayonSeries,
            'top5Rayons' => $top5Rayons,
        ];
    }
}
