<?php

declare(strict_types=1);

namespace App\Services\FamilyCare;

use App\Enums\AttendanceStatus;
use App\Models\Event;
use App\Models\FamilyCare;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Str;

class LeadFcAnalyticsService
{
    /**
     * Build dashboard KPIs and monthly attendance series for a single Rayon FC.
     * Star-rating series and averages have been removed completely in v0.2.0.
     *
     * @return array<string, mixed>
     */
    public function getDashboardData(FamilyCare $rayon, string $yearMonth): array
    {
        $monthStart = preg_match('/^(20\d{2})-(0[1-9]|1[0-2])$/', trim($yearMonth)) === 1
            ? Carbon::createFromFormat('!Y-m', trim($yearMonth))->startOfMonth()
            : now()->startOfMonth();
        $monthEnd = $monthStart->copy()->endOfMonth();

        $rayonUsers = User::query()
            ->forFamilyCare($rayon->id)
            ->where('is_active', true)
            ->with('roles')
            ->get();

        $leadersCount = $rayonUsers->filter(static fn (User $u): bool => $u->isLeaderRayonFc())->count();
        $membersCount = $rayonUsers->filter(static fn (User $u): bool => ! $u->isLeaderRayonFc() && $u->isMemberFc())->count();
        $participantsCount = $rayonUsers->filter(static fn (User $u): bool => ! $u->isLeaderRayonFc() && ! $u->isMemberFc() && $u->isParticipant())->count();

        $monthEvents = Event::query()
            ->forFamilyCare($rayon->id)
            ->heldMeets()
            ->whereBetween('scheduled_at', [$monthStart, $monthEnd])
            ->with(['eventType', 'attendances.user.roles'])
            ->orderBy('scheduled_at')
            ->get();

        $attendanceSeries = [];
        $totalAttendanceInMonth = 0;

        foreach ($monthEvents as $ev) {
            $presentAttendances = $ev->attendances->where('status', AttendanceStatus::Present);

            $leaderPresent = 0;
            $memberPresent = 0;
            $participantPresent = 0;

            foreach ($presentAttendances as $att) {
                $attendee = $att->user;
                if ($attendee === null) {
                    continue;
                }
                if ($attendee->isLeaderRayonFc()) {
                    $leaderPresent++;
                } elseif ($attendee->isMemberFc() || $attendee->isHeadDepartFc() || $attendee->isLeaderWilayahFc()) {
                    $memberPresent++;
                } elseif ($attendee->isParticipant() && ! $attendee->isFuTeam()) {
                    $participantPresent++;
                }
            }

            $totalPresent = $leaderPresent + $memberPresent + $participantPresent;
            $totalAttendanceInMonth += $totalPresent;

            $attendanceSeries[] = [
                'event_id' => $ev->id,
                'title' => $ev->title,
                'short_title' => Str::limit($ev->title, 20),
                'date_label' => $ev->scheduled_at->translatedFormat('d M'),
                'leader_rayon_fc' => $leaderPresent,
                'member_fc' => $memberPresent,
                'participant' => $participantPresent,
                'total_present' => $totalPresent,
            ];
        }

        return [
            'kpis' => [
                'leaders_count' => $leadersCount,
                'members_count' => $membersCount,
                'participants_count' => $participantsCount,
                'meets_in_month' => $monthEvents->count(),
                'avg_attendance_in_month' => $monthEvents->count() > 0
                    ? round($totalAttendanceInMonth / $monthEvents->count(), 1)
                    : 0.0,
            ],
            'attendanceSeries' => $attendanceSeries,
        ];
    }
}
