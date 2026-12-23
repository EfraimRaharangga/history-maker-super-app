<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\AppRole;
use App\Enums\AtmosphereFeeling;
use App\Enums\AttendanceStatus;
use App\Enums\EventStatus;
use App\Enums\MembershipChangeReason;
use App\Enums\WordUnderstanding;
use App\Models\Event;
use App\Models\EventAttendance;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\Feedback;
use App\Models\User;
use App\Models\Wilayah;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RoleSeeder::class);

        $wilayahDefinitions = [
            ['code' => 'WIL-1', 'name' => 'Wilayah 1 — Tembalang', 'region' => 'Tembalang & Undip', 'color' => 'indigo'],
            ['code' => 'WIL-2', 'name' => 'Wilayah 2 — Banyumanik', 'region' => 'Banyumanik & Srondol', 'color' => 'emerald'],
            ['code' => 'WIL-3', 'name' => 'Wilayah 3 — Semarang Tengah', 'region' => 'Simpang Lima & Pandanaran', 'color' => 'amber'],
            ['code' => 'WIL-4', 'name' => 'Wilayah 4 — Semarang Barat', 'region' => 'Ngaliyan & Kalibanteng', 'color' => 'rose'],
            ['code' => 'WIL-5', 'name' => 'Wilayah 5 — Semarang Timur', 'region' => 'Pedurungan & Majapahit', 'color' => 'teal'],
            ['code' => 'WIL-6', 'name' => 'Wilayah 6 — Gajahmungkur', 'region' => 'Sampangan & Bendan', 'color' => 'slate'],
            ['code' => 'WIL-7', 'name' => 'Wilayah 7 — Gunungpati', 'region' => 'Sekaran & Unnes', 'color' => 'violet'],
            ['code' => 'WIL-8', 'name' => 'Wilayah 8 — Semarang Utara', 'region' => 'Tanah Mas & PRPP', 'color' => 'terracotta'],
        ];

        $defaultPassword = Hash::make('password123');

        // 1. Head Depart FC (Global)
        $headUser = User::query()->firstOrCreate(
            ['member_code' => 'HM-HEAD-01'],
            [
                'wilayah_id' => null,
                'family_care_id' => null,
                'name' => 'Daniel Prasetyo',
                'phone' => '6281100000001',
                'email' => 'head@historymaker.id',
                'password' => $defaultPassword,
                'birth_date' => '1997-05-14',
                'joined_at' => now()->subYear()->toDateString(),
                'became_member_at' => now()->subYear()->toDateString(),
                'has_served_as_rayon_leader' => true,
                'is_whitelisted' => true,
                'is_active' => true,
            ]
        );
        $headUser->syncRoles([AppRole::HeadDepartFc->value]);

        // 2. FU Team (Thrive Follow-Up ready)
        $fuUser = User::query()->firstOrCreate(
            ['member_code' => 'HM-FU-01'],
            [
                'wilayah_id' => null,
                'family_care_id' => null,
                'name' => 'Grace Nathania',
                'phone' => '6281100000099',
                'email' => 'fu@historymaker.id',
                'password' => $defaultPassword,
                'birth_date' => '2001-08-22',
                'joined_at' => now()->subMonths(8)->toDateString(),
                'became_member_at' => now()->subMonths(8)->toDateString(),
                'has_served_as_rayon_leader' => false,
                'is_whitelisted' => true,
                'is_active' => true,
            ]
        );
        $fuUser->syncRoles([AppRole::FuTeam->value]);

        $wordCases = WordUnderstanding::cases();
        $atmoCases = AtmosphereFeeling::cases();

        foreach ($wilayahDefinitions as $wIdx => $wDef) {
            $wNum = $wIdx + 1;

            $wilayah = Wilayah::query()->firstOrCreate(
                ['code' => $wDef['code']],
                [
                    'name' => $wDef['name'],
                    'slug' => Str::slug($wDef['code'].'-'.$wDef['region']),
                    'region' => $wDef['region'],
                    'color_token' => $wDef['color'],
                    'is_active' => true,
                ]
            );

            // Leader Wilayah FC (all previously served as Leader Rayon FC)
            $wilayahLeader = User::query()->firstOrCreate(
                ['member_code' => sprintf('HM-LW-%02d', $wNum)],
                [
                    'wilayah_id' => $wilayah->id,
                    'family_care_id' => null,
                    'name' => "Leader {$wDef['code']}",
                    'phone' => sprintf('6281210000%03d', $wNum),
                    'email' => "wilayah{$wNum}@historymaker.id",
                    'password' => $defaultPassword,
                    'birth_date' => now()->subYears(24)->setDay(min(28, 2 + ($wNum * 2)))->toDateString(),
                    'joined_at' => now()->subMonths(14)->toDateString(),
                    'became_member_at' => now()->subMonths(14)->toDateString(),
                    'has_served_as_rayon_leader' => true,
                    'is_whitelisted' => true,
                    'is_active' => true,
                ]
            );
            $wilayahLeader->syncRoles([AppRole::LeaderWilayahFc->value]);

            // 2 Rayons per Wilayah (FC-1A, FC-1B, etc.)
            $rayonLetters = ['A', 'B'];
            foreach ($rayonLetters as $rIdx => $letter) {
                $rCode = "FC-{$wNum}{$letter}";
                $rName = "Rayon {$wNum}{$letter} — {$wDef['region']}";
                $rColor = FamilyCare::COLOR_TOKENS[($wIdx + $rIdx) % count(FamilyCare::COLOR_TOKENS)];

                $rayon = FamilyCare::query()->firstOrCreate(
                    ['code' => $rCode],
                    [
                        'wilayah_id' => $wilayah->id,
                        'name' => $rName,
                        'slug' => Str::slug($rCode.'-'.$wDef['region']),
                        'region' => $wDef['region'],
                        'color_token' => $rColor,
                        'regular_schedule' => $rIdx === 0
                            ? 'Selasa, Kamis, Sabtu · 19:00 WIB'
                            : 'Senin, Rabu, Jumat · 19:00 WIB',
                        'is_active' => true,
                    ]
                );

                $regularType = EventType::query()->firstOrCreate([
                    'family_care_id' => $rayon->id,
                    'name' => 'Regular Rayon',
                ], ['is_active' => true]);

                $specialType = EventType::query()->firstOrCreate([
                    'family_care_id' => $rayon->id,
                    'name' => 'Fellowship & Hangout',
                ], ['is_active' => true]);

                // Primary Demo Leader Rayon IDs for Rayon 1A
                $leaderCode = ($wNum === 1 && $rIdx === 0) ? 'HM-LR-01' : sprintf('HM-LR-%d%s-1', $wNum, $letter);
                $leaderPhone = ($wNum === 1 && $rIdx === 0) ? '6281200000001' : sprintf('628122%02d%d001', $wNum, $rIdx + 1);

                $rayonLeader = User::query()->firstOrCreate(
                    ['member_code' => $leaderCode],
                    [
                        'wilayah_id' => $wilayah->id,
                        'family_care_id' => $rayon->id,
                        'name' => "Leader {$rCode}",
                        'phone' => $leaderPhone,
                        'email' => strtolower("leader_{$wNum}{$letter}@historymaker.id"),
                        'password' => $defaultPassword,
                        'birth_date' => now()->subYears(23)->setDay(min(28, 3 + ($wNum * 2) + $rIdx))->toDateString(),
                        'joined_at' => now()->subMonths(11)->toDateString(),
                        'became_member_at' => now()->subMonths(11)->toDateString(),
                        'has_served_as_rayon_leader' => true,
                        'is_whitelisted' => true,
                        'is_active' => true,
                    ]
                );
                $rayonLeader->syncRoles([AppRole::LeaderRayonFc->value]);

                FamilyCareMembershipHistory::query()->firstOrCreate(
                    [
                        'user_id' => $rayonLeader->id,
                        'family_care_id' => $rayon->id,
                        'to_role' => AppRole::LeaderRayonFc->value,
                    ],
                    [
                        'wilayah_id' => $wilayah->id,
                        'from_role' => AppRole::MemberFc->value,
                        'reason' => MembershipChangeReason::LeaderAssigned,
                        'effective_date' => now()->subMonths(10)->toDateString(),
                        'changed_by' => $wilayahLeader->id,
                    ]
                );

                $rayonUsers = [$rayonLeader];

                // Second equal Leader Rayon FC for Rayon 1A & 2A (no "Co-Leader" title)
                if ($wNum <= 2 && $rIdx === 0) {
                    $secondCode = ($wNum === 1) ? 'HM-LR-02' : sprintf('HM-LR-%d%s-2', $wNum, $letter);
                    $secondPhone = ($wNum === 1) ? '6281200000002' : sprintf('628122%02d%d002', $wNum, $rIdx + 1);

                    $secondLeader = User::query()->firstOrCreate(
                        ['member_code' => $secondCode],
                        [
                            'wilayah_id' => $wilayah->id,
                            'family_care_id' => $rayon->id,
                            'name' => "Leader {$rCode} Tim",
                            'phone' => $secondPhone,
                            'email' => strtolower("leader2_{$wNum}{$letter}@historymaker.id"),
                            'password' => $defaultPassword,
                            'birth_date' => now()->subYears(22)->setDay(15)->toDateString(),
                            'joined_at' => now()->subMonths(9)->toDateString(),
                            'became_member_at' => now()->subMonths(9)->toDateString(),
                            'has_served_as_rayon_leader' => true,
                            'is_whitelisted' => true,
                            'is_active' => true,
                        ]
                    );
                    $secondLeader->syncRoles([AppRole::LeaderRayonFc->value]);
                    $rayonUsers[] = $secondLeader;
                }

                // Members per Rayon
                $memberCount = ($wNum <= 2 && $rIdx === 0) ? 4 : 3;
                for ($m = 1; $m <= $memberCount; $m++) {
                    $joinedMonthsAgo = ($m % 4);
                    $effectiveDate = now()->subMonths($joinedMonthsAgo)->startOfMonth()->addDays($m * 2);

                    $memberCode = ($wNum === 1 && $rIdx === 0 && $m === 1)
                        ? 'HM-M1-01'
                        : sprintf('HM-M%d%s-%02d', $wNum, $letter, $m);
                    $memberPhone = ($wNum === 1 && $rIdx === 0 && $m === 1)
                        ? '6281301000001'
                        : sprintf('62813%02d%d0%03d', $wNum, $rIdx + 1, $m);

                    $member = User::query()->firstOrCreate(
                        ['member_code' => $memberCode],
                        [
                            'wilayah_id' => $wilayah->id,
                            'family_care_id' => $rayon->id,
                            'name' => "Anggota {$rCode} #{$m}",
                            'phone' => $memberPhone,
                            'email' => strtolower("member_{$wNum}{$letter}_{$m}@historymaker.id"),
                            'password' => $defaultPassword,
                            'birth_date' => now()->subYears(20 + ($m % 4))->setDay(min(28, $m * 5))->toDateString(),
                            'joined_at' => $effectiveDate->toDateString(),
                            'became_member_at' => $effectiveDate->toDateString(),
                            'has_served_as_rayon_leader' => false,
                            'is_whitelisted' => true,
                            'is_active' => true,
                        ]
                    );

                    // First member of Rayon 1A also serves in FU Team (multi-role demo)
                    $roles = ($wNum === 1 && $rIdx === 0 && $m === 1)
                        ? [AppRole::MemberFc->value, AppRole::FuTeam->value]
                        : [AppRole::MemberFc->value];
                    $member->syncRoles($roles);

                    FamilyCareMembershipHistory::query()->firstOrCreate(
                        [
                            'user_id' => $member->id,
                            'family_care_id' => $rayon->id,
                            'to_role' => AppRole::MemberFc->value,
                        ],
                        [
                            'wilayah_id' => $wilayah->id,
                            'from_role' => null,
                            'reason' => MembershipChangeReason::Joined,
                            'effective_date' => $effectiveDate->toDateString(),
                            'changed_by' => $rayonLeader->id,
                        ]
                    );

                    $rayonUsers[] = $member;
                }

                // Participants per Rayon
                for ($p = 1; $p <= 2; $p++) {
                    $participant = User::query()->firstOrCreate(
                        ['member_code' => sprintf('HM-P%d%s-%02d', $wNum, $letter, $p)],
                        [
                            'wilayah_id' => $wilayah->id,
                            'family_care_id' => $rayon->id,
                            'name' => "Tamu {$rCode} #{$p}",
                            'phone' => sprintf('62815%02d%d0%03d', $wNum, $rIdx + 1, $p),
                            'email' => null,
                            'password' => null,
                            'birth_date' => now()->subYears(19)->setDay(min(28, 10 + $p * 5))->toDateString(),
                            'joined_at' => now()->subDays($p === 1 ? 25 : 5)->toDateString(),
                            'became_member_at' => null,
                            'has_served_as_rayon_leader' => false,
                            'is_whitelisted' => false,
                            'is_active' => true,
                        ]
                    );
                    $participant->syncRoles([AppRole::Participant->value]);
                    $rayonUsers[] = $participant;
                }

                // Seed Done events for analytics & calendars
                $doneEventsCount = ($wNum <= 3) ? 3 : 2;
                for ($e = 1; $e <= $doneEventsCount; $e++) {
                    $scheduledAt = now()->subDays($e * 5)->setTime(19, 0);
                    $event = Event::query()->firstOrCreate(
                        [
                            'family_care_id' => $rayon->id,
                            'title' => "{$rCode} Pertemuan #{$e}",
                        ],
                        [
                            'event_type_id' => $e % 3 === 0 ? $specialType->id : $regularType->id,
                            'status' => EventStatus::Done,
                            'scheduled_at' => $scheduledAt,
                            'duration_minutes' => 90,
                            'location' => "Basecamp {$wDef['region']}",
                            'description' => "Pertemuan rutin {$rName} untuk saling menguatkan dan bertumbuh bersama.",
                            'devotion_title' => "Bertumbuh Sebagai Murid #{$e}",
                            'devotion_verses' => ['Matius 28:19-20', 'Kolose 2:6-7'],
                            'devotion_content' => 'Ringkasan firman mengenai hidup berakar dan dibangun di dalam Kristus.',
                            'created_by' => $rayonLeader->id,
                        ]
                    );

                    foreach ($rayonUsers as $uIdx => $u) {
                        $status = (($uIdx + $e) % 5 === 0) ? AttendanceStatus::Absent : AttendanceStatus::Present;
                        EventAttendance::query()->firstOrCreate(
                            [
                                'event_id' => $event->id,
                                'user_id' => $u->id,
                            ],
                            [
                                'family_care_id' => $rayon->id,
                                'status' => $status,
                                'checked_in_by' => $rayonLeader->id,
                                'checked_in_at' => $status === AttendanceStatus::Present ? $scheduledAt : null,
                            ]
                        );
                    }

                    if ($event->feedbacks()->count() === 0) {
                        for ($f = 0; $f < 2; $f++) {
                            $wordChoice = $wordCases[($wNum + $e + $f) % count($wordCases)];
                            $atmoChoice = $atmoCases[($wNum + $rIdx + $f) % count($atmoCases)];
                            $needsPrayer = $f === 0 && $e === 1;

                            Feedback::query()->create([
                                'family_care_id' => $rayon->id,
                                'event_id' => $event->id,
                                'word_understanding' => $wordChoice,
                                'word_explanation' => "Penjelasan firman pada pertemuan {$rCode} #{$e}: {$wordChoice->label()}.",
                                'atmosphere_feeling' => $atmoChoice,
                                'atmosphere_explanation' => "Suasana pertemuan terasa {$atmoChoice->label()} dan sangat membantu untuk berbagi cerita.",
                                'suggestion_critique' => $f === 0 ? 'Waktu sharing bisa ditambah 10 menit supaya semua sempat bercerita.' : null,
                                'needs_prayer_care' => $needsPrayer,
                                'prayer_request' => $needsPrayer ? 'Mohon dukungan doa untuk persiapan ujian dan kesehatan keluarga.' : null,
                                'contact_name' => $needsPrayer ? 'Anonim Doa' : null,
                                'contact_info' => $needsPrayer ? '08123456789' : null,
                                'is_reviewed' => $e > 1,
                            ]);
                        }
                    }
                }

                // One Published event ready for Attendance, Highlights & Feedback PIN
                $activePin = ($wNum === 1 && $rIdx === 0)
                    ? '1111'
                    : str_pad((string) (2000 + ($wNum * 100) + ($rIdx * 11)), 4, '0', STR_PAD_LEFT);

                Event::query()->firstOrCreate(
                    [
                        'family_care_id' => $rayon->id,
                        'title' => "{$rCode} Pertemuan Minggu Ini",
                    ],
                    [
                        'event_type_id' => $regularType->id,
                        'status' => EventStatus::Published,
                        'scheduled_at' => now()->addDays(1)->setTime(19, 0),
                        'duration_minutes' => 90,
                        'location' => "Basecamp {$wDef['region']}",
                        'description' => 'Pertemuan rayon terbuka untuk seluruh anggota dan teman baru.',
                        'feedback_pin' => $activePin,
                        'pin_expires_at' => now()->addHours(24),
                        'created_by' => $rayonLeader->id,
                    ]
                );
            }
        }
    }
}
