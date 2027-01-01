<?php

declare(strict_types=1);

namespace App\Services\FamilyCare;

use App\Enums\AppRole;
use App\Enums\AttendanceStatus;
use App\Models\Event;
use App\Models\User;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Computes rolling attendance analytics, role-stacked chart series (Leader Rayon FC, Member FC, Participant),
 * Shepherd Radar leaderboards (Member FC & Participant; excluding Leader Rayon FC; 14-day grace period),
 * and full attendance matrix rows for a single Rayon FC.
 */
class ShepherdRadarService
{
    public const int PARTICIPANT_GRACE_PERIOD_DAYS = 14;

    /**
     * @return array<string, mixed>
     */
    public function getAttendanceAnalytics(
        string $familyCareId,
        string $period = '90d',
        ?string $eventTypeId = null
    ): array {
        $now = now();
        $cutoffDate = match ($period) {
            '30d' => $now->copy()->subDays(30)->startOfDay(),
            '90d' => $now->copy()->subDays(90)->startOfDay(),
            '180d' => $now->copy()->subDays(180)->startOfDay(),
            default => null,
        };

        $eventsQuery = Event::query()
            ->forFamilyCare($familyCareId)
            ->heldMeets()
            ->with(['eventType', 'attendances']);

        if ($cutoffDate !== null) {
            $eventsQuery->where('scheduled_at', '>=', $cutoffDate);
        }

        if ($eventTypeId !== null) {
            $eventsQuery->where('event_type_id', $eventTypeId);
        }

        /** @var Collection<int, Event> $heldEvents */
        $heldEvents = $eventsQuery
            ->orderBy('scheduled_at')
            ->orderBy('id')
            ->get();

        /** @var Collection<int, User> $activeMembers */
        $activeMembers = User::query()
            ->forFamilyCare($familyCareId)
            ->where('is_active', true)
            ->with('roles')
            ->orderBy('name')
            ->get()
            ->sortBy(static function (User $u): string {
                $rank = $u->isLeaderRayonFc() ? '1' : ($u->isMemberFc() ? '2' : '3');

                return $rank.'_'.mb_strtolower($u->name);
            })
            ->values();

        $chartSeries = [];
        $totalEligibleSlots = 0;
        $totalPresentSlots = 0;
        $totalParticipantPresent = 0;

        /** @var array<string, array<string, string>> $attendanceLookup */
        $attendanceLookup = [];

        foreach ($heldEvents as $event) {
            $eventAttendances = $event->attendances->keyBy('user_id');
            $attendanceLookup[$event->id] = [];

            $leaderPresent = 0;
            $memberPresent = 0;
            $participantPresent = 0;
            $eventEligible = 0;

            foreach ($activeMembers as $member) {
                $record = $eventAttendances->get($member->id);
                $joinedAt = $member->effectiveJoinedAt();
                $isEligible = $joinedAt->copy()->startOfDay()->lte($event->scheduled_at->copy()->endOfDay())
                    || $record !== null;

                if (! $isEligible) {
                    continue;
                }

                $status = $record?->status?->value ?? AttendanceStatus::Absent->value;
                $attendanceLookup[$event->id][$member->id] = $status;
                $eventEligible++;

                if ($status === AttendanceStatus::Present->value) {
                    if ($member->isLeaderRayonFc() || $member->isLeaderWilayahFc() || $member->isHeadDepartFc()) {
                        $leaderPresent++;
                    } elseif ($member->isMemberFc()) {
                        $memberPresent++;
                    } elseif ($member->isParticipant() && ! $member->isFuTeam()) {
                        $participantPresent++;
                    }
                }
            }

            $eventPresentTotal = $leaderPresent + $memberPresent + $participantPresent;
            $totalEligibleSlots += $eventEligible;
            $totalPresentSlots += $eventPresentTotal;
            $totalParticipantPresent += $participantPresent;

            $chartSeries[] = [
                'event_id' => $event->id,
                'short_label' => Str::limit($event->title, 18),
                'title' => $event->title,
                'event_date' => $event->scheduled_at->translatedFormat('d M'),
                'type_label' => $event->eventTypeName(),
                'leader_rayon_fc' => $leaderPresent,
                'member_fc' => $memberPresent,
                'participant' => $participantPresent,
                'total_present' => $eventPresentTotal,
            ];
        }

        $totalEventsHeld = $heldEvents->count();
        $averageAttendanceRate = $totalEligibleSlots > 0
            ? round(($totalPresentSlots / $totalEligibleSlots) * 100, 1)
            : 0.0;
        $averageNewcomersPerSession = $totalEventsHeld > 0
            ? round($totalParticipantPresent / $totalEventsHeld, 1)
            : 0.0;

        $graceThreshold = $now->copy()->subDays(self::PARTICIPANT_GRACE_PERIOD_DAYS)->endOfDay();
        $memberStats = [];
        $matrixRows = [];

        foreach ($activeMembers as $member) {
            $eligibleCount = 0;
            $presentCount = 0;
            $absentCount = 0;
            $excusedCount = 0;
            $statusesByEvent = [];

            foreach ($heldEvents as $event) {
                $status = $attendanceLookup[$event->id][$member->id] ?? null;
                $statusesByEvent[$event->id] = $status;

                if ($status === null) {
                    continue;
                }

                $eligibleCount++;
                if ($status === 'present') {
                    $presentCount++;
                } elseif ($status === 'excused') {
                    $excusedCount++;
                } else {
                    $absentCount++;
                }
            }

            $ratePercent = $eligibleCount > 0
                ? round(($presentCount / $eligibleCount) * 100, 1)
                : 0.0;

            $joinedAt = $member->effectiveJoinedAt();
            $bucket = ($member->isLeaderRayonFc() || $member->isLeaderWilayahFc() || $member->isHeadDepartFc())
                ? 'leader_rayon_fc'
                : ($member->isMemberFc()
                    ? 'member_fc'
                    : (($member->isParticipant() && ! $member->isFuTeam()) ? 'participant' : 'other'));

            $isWithinGracePeriod = $bucket === 'participant' && $joinedAt->gt($graceThreshold);

            $statItem = [
                'user_id' => $member->id,
                'name' => $member->name,
                'phone' => $member->phone,
                'whatsapp_url' => PhoneNormalizer::toWhatsAppUrl(
                    $member->phone,
                    "Shalom {$member->name}, apa kabar? Kami dari Family Care History Maker kangen banget ketemu kamu di pertemuan berikutnya!"
                ),
                'role_bucket' => $bucket,
                'role_label' => $member->fcTierRole()->label(),
                'can_promote' => $member->fcTierRole() === AppRole::Participant,
                'joined_at_formatted' => $joinedAt->translatedFormat('d M Y'),
                'is_within_grace_period' => $isWithinGracePeriod,
                'eligible_count' => $eligibleCount,
                'present_count' => $presentCount,
                'absent_count' => $absentCount,
                'excused_count' => $excusedCount,
                'attendance_rate' => $ratePercent,
            ];

            $memberStats[] = $statItem;
            $matrixRows[] = [...$statItem, 'statuses' => $statusesByEvent];
        }

        $statsCollection = collect($memberStats);

        $memberFcStats = $statsCollection
            ->where('role_bucket', 'member_fc')
            ->filter(static fn (array $item): bool => $item['eligible_count'] > 0);

        $memberTop5 = $memberFcStats
            ->sort(static fn (array $a, array $b): int => [$b['present_count'], $b['attendance_rate'], $a['name']]
                <=> [$a['present_count'], $a['attendance_rate'], $b['name']])
            ->take(5)
            ->values()
            ->all();

        $memberBottom5 = $memberFcStats
            ->sort(static fn (array $a, array $b): int => [$a['present_count'], $a['attendance_rate'], $a['name']]
                <=> [$b['present_count'], $b['attendance_rate'], $b['name']])
            ->take(5)
            ->values()
            ->all();

        $participantStats = $statsCollection
            ->where('role_bucket', 'participant')
            ->filter(static fn (array $item): bool => $item['eligible_count'] > 0);

        $participantTop5 = $participantStats
            ->sort(static fn (array $a, array $b): int => [$b['present_count'], $b['attendance_rate'], $a['name']]
                <=> [$a['present_count'], $a['attendance_rate'], $b['name']])
            ->take(5)
            ->values()
            ->all();

        $participantBottom5 = $participantStats
            ->filter(static fn (array $item): bool => ! $item['is_within_grace_period'])
            ->sort(static fn (array $a, array $b): int => [$a['present_count'], $a['attendance_rate'], $a['name']]
                <=> [$b['present_count'], $b['attendance_rate'], $b['name']])
            ->take(5)
            ->values()
            ->all();

        $matrixEvents = $heldEvents
            ->map(static fn (Event $event): array => [
                'id' => $event->id,
                'title' => $event->title,
                'short_title' => Str::limit($event->title, 18),
                'date_short' => $event->scheduled_at->translatedFormat('d M'),
                'type_label' => $event->eventTypeName(),
                'status' => $event->status->value,
            ])
            ->values()
            ->all();

        return [
            'kpis' => [
                'total_events_held' => $totalEventsHeld,
                'average_attendance_rate' => $averageAttendanceRate,
                'average_newcomers_per_session' => $averageNewcomersPerSession,
                'total_active_members' => $activeMembers->count(),
            ],
            'chartSeries' => $chartSeries,
            'shepherdRadar' => [
                'member_top_5' => $memberTop5,
                'member_bottom_5' => $memberBottom5,
                'participant_top_5' => $participantTop5,
                'participant_bottom_5' => $participantBottom5,
            ],
            'matrixEvents' => $matrixEvents,
            'matrixRows' => $matrixRows,
        ];
    }
}
