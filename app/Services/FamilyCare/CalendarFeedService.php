<?php

declare(strict_types=1);

namespace App\Services\FamilyCare;

use App\Enums\AttendanceStatus;
use App\Models\Event;
use App\Models\FamilyCare;
use App\Models\InternalMeeting;
use App\Models\User;
use App\Support\PhoneNormalizer;
use Carbon\Carbon;

class CalendarFeedService
{
    /**
     * Build calendar event items for a padded YYYY-MM month window.
     * Supports optional filtering by specific Rayon (`familyCareId`) or parent Wilayah (`wilayahId`).
     *
     * @return list<array<string, mixed>>
     */
    public function getEventsForMonth(
        string $yearMonth,
        ?string $familyCareId = null,
        ?string $wilayahId = null,
        bool $includeDrafts = true,
        bool $includeEventLink = true,
        ?string $includeDraftsForFamilyCareId = null
    ): array {
        $monthStart = $this->parseMonth($yearMonth);
        $rangeStart = $monthStart->copy()->subDays(7)->startOfDay();
        $rangeEnd = $monthStart->copy()->endOfMonth()->addDays(7)->endOfDay();

        $query = Event::query()
            ->with(['familyCare.wilayah', 'eventType'])
            ->withCount([
                'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
            ])
            ->whereBetween('scheduled_at', [$rangeStart, $rangeEnd])
            ->orderBy('scheduled_at');

        if ($familyCareId !== null) {
            $query->where('family_care_id', $familyCareId);
        } elseif ($wilayahId !== null) {
            $query->whereHas('familyCare', static fn ($q) => $q->where('wilayah_id', $wilayahId));
        }

        if (! $includeDrafts) {
            if ($includeDraftsForFamilyCareId !== null) {
                $query->where(static function ($q) use ($includeDraftsForFamilyCareId): void {
                    $q->where('status', '!=', 'draft')
                        ->orWhere('family_care_id', $includeDraftsForFamilyCareId);
                });
            } else {
                $query->where('status', '!=', 'draft');
            }
        }

        return $query->get()->map(static function (Event $ev) use ($includeEventLink, $includeDraftsForFamilyCareId): array {
            $endTime = $ev->scheduled_at->copy()->addMinutes($ev->duration_minutes);

            return [
                'id' => 'ev-'.$ev->id,
                'kind' => 'event',
                'title' => $ev->title,
                'date' => $ev->scheduled_at->format('Y-m-d'),
                'time_label' => $ev->scheduled_at->format('H:i').' WIB',
                'end_time_label' => $endTime->format('H:i').' WIB',
                'wilayah_code' => $ev->familyCare?->wilayah?->code,
                'wilayah_name' => $ev->familyCare?->wilayah?->name,
                'family_care_id' => $ev->family_care_id,
                'family_care_code' => $ev->familyCare?->code ?? 'FC',
                'family_care_name' => $ev->familyCare?->name ?? 'Rayon FC',
                'color_token' => $ev->familyCare?->color_token ?? 'indigo',
                'status' => $ev->status->value,
                'status_label' => $ev->status->label(),
                'location' => $ev->location,
                'event_type_name' => $ev->eventTypeName(),
                'present_count' => (int) $ev->present_count,
                'event_url' => $includeEventLink ? route('events.show', $ev->id) : null,
                'can_manage' => $includeDraftsForFamilyCareId !== null && $ev->family_care_id === $includeDraftsForFamilyCareId,
            ];
        })->all();
    }

    /**
     * Build internal meeting calendar items visible to the viewer for a padded YYYY-MM month window.
     * Never returns items for Member FC or FU Team.
     *
     * @return list<array<string, mixed>>
     */
    public function getInternalMeetingsForMonth(
        string $yearMonth,
        User $viewer,
        InternalMeetingAudienceService $audienceService,
        ?string $wilayahId = null
    ): array {
        if (! $audienceService->canAccessInternalMeetings($viewer)) {
            return [];
        }

        $monthStart = $this->parseMonth($yearMonth);
        $rangeStart = $monthStart->copy()->subDays(7)->startOfDay();
        $rangeEnd = $monthStart->copy()->endOfMonth()->addDays(7)->endOfDay();

        return $audienceService->visibleMeetingsQuery($viewer, $wilayahId)
            ->with('wilayah')
            ->withCount([
                'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
            ])
            ->whereBetween('scheduled_at', [$rangeStart, $rangeEnd])
            ->orderBy('scheduled_at')
            ->get()
            ->map(static function (InternalMeeting $meeting) use ($viewer): array {
                return [
                    'id' => 'im-'.$meeting->id,
                    'kind' => 'internal_meeting',
                    'title' => $meeting->title,
                    'date' => $meeting->scheduled_at->format('Y-m-d'),
                    'time_label' => $meeting->scheduled_at->format('H:i').' WIB',
                    'end_time_label' => null,
                    'wilayah_code' => $meeting->wilayah?->code,
                    'wilayah_name' => $meeting->wilayah?->name,
                    'family_care_id' => null,
                    'family_care_code' => 'INT',
                    'family_care_name' => $meeting->wilayah?->name ?? 'Departemen FC',
                    'color_token' => 'violet',
                    'status' => $meeting->status->value,
                    'status_label' => $meeting->status->label(),
                    'meeting_mode' => $meeting->meeting_mode->value,
                    'meeting_mode_label' => $meeting->meeting_mode->label(),
                    'location' => $meeting->location_or_link,
                    'event_type_name' => 'Meet Internal',
                    'scope_label' => $meeting->scope->shortLabel(),
                    'present_count' => (int) $meeting->present_count,
                    'event_url' => route('internal-meetings.show', $meeting->id),
                    'can_manage' => $meeting->canBeManagedBy($viewer),
                ];
            })
            ->all();
    }

    /**
     * Build birthday items for a specific Rayon FC within the visible month grid window.
     * Handles Feb 29 leap-year birthdays consistently by mapping to Feb 28 on non-leap years.
     *
     * @return list<array<string, mixed>>
     */
    public function getBirthdaysForMonth(
        FamilyCare $rayon,
        string $yearMonth,
        bool $includeParticipants = false
    ): array {
        $monthStart = $this->parseMonth($yearMonth);
        $rangeStart = $monthStart->copy()->subDays(7)->startOfDay();
        $rangeEnd = $monthStart->copy()->endOfMonth()->addDays(7)->endOfDay();

        $yearsInWindow = array_values(array_unique([$rangeStart->year, $rangeEnd->year]));

        $users = User::query()
            ->forFamilyCare($rayon->id)
            ->where('is_active', true)
            ->whereNotNull('birth_date')
            ->with('roles')
            ->orderBy('name')
            ->get();

        $items = [];

        foreach ($users as $user) {
            $isLeadershipOrMember = $user->isHeadDepartFc()
                || $user->isLeaderWilayahFc()
                || $user->isLeaderRayonFc()
                || $user->isMemberFc();
            $isParticipantOnly = ! $isLeadershipOrMember && $user->isParticipant();

            if ($isParticipantOnly && ! $includeParticipants) {
                continue;
            }

            if (! $isLeadershipOrMember && ! $isParticipantOnly) {
                continue;
            }

            $dob = $user->birth_date;
            if ($dob === null) {
                continue;
            }

            foreach ($yearsInWindow as $yr) {
                $targetMonth = $dob->month;
                $targetDay = $dob->day;

                if ($targetMonth === 2 && $targetDay === 29 && ! Carbon::create($yr, 1, 1)->isLeapYear()) {
                    $targetDay = 28;
                }

                $occurrence = Carbon::create($yr, $targetMonth, $targetDay, 0, 0, 0, config('app.timezone', 'Asia/Jakarta'));
                if ($occurrence->lt($rangeStart) || $occurrence->gt($rangeEnd)) {
                    continue;
                }

                $age = $yr - $dob->year;

                $items[] = [
                    'id' => 'bday-'.$user->id.'-'.$yr,
                    'kind' => 'birthday',
                    'title' => "Ulang Tahun: {$user->name}",
                    'date' => $occurrence->format('Y-m-d'),
                    'time_label' => null,
                    'family_care_id' => $rayon->id,
                    'family_care_code' => $rayon->code,
                    'family_care_name' => $rayon->name,
                    'color_token' => $rayon->color_token,
                    'role_label' => $user->fcTierRole()->label(),
                    'phone' => $user->phone,
                    'whatsapp_url' => PhoneNormalizer::toWhatsAppUrl(
                        $user->phone,
                        "Shalom {$user->name}! Selamat ulang tahun! Kiranya Tuhan Yesus selalu memberkati langkah dan pertumbuhanmu bersama {$rayon->name} History Maker!"
                    ),
                    'is_participant' => $isParticipantOnly,
                    'age' => $age > 0 ? $age : null,
                ];
            }
        }

        return $items;
    }

    public function parseMonth(string $yearMonth): Carbon
    {
        if (preg_match('/^(20\d{2})-(0[1-9]|1[0-2])$/', trim($yearMonth)) === 1) {
            $parsed = Carbon::createFromFormat('!Y-m', trim($yearMonth));
            if ($parsed !== false) {
                return $parsed->startOfMonth();
            }
        }

        return now()->startOfMonth();
    }
}
