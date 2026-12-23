<?php

declare(strict_types=1);

namespace App\Enums;

enum AppRole: string
{
    case HeadDepartFc = 'head_depart_fc';
    case LeaderWilayahFc = 'leader_wilayah_fc';
    case LeaderRayonFc = 'leader_rayon_fc';
    case MemberFc = 'member_fc';
    case Participant = 'participant';
    case FuTeam = 'fu_team';

    public function label(): string
    {
        return match ($this) {
            self::HeadDepartFc => 'Head Depart FC',
            self::LeaderWilayahFc => 'Leader Wilayah FC',
            self::LeaderRayonFc => 'Leader Rayon FC',
            self::MemberFc => 'Member FC',
            self::Participant => 'Participant',
            self::FuTeam => 'FU Team',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::HeadDepartFc => 'Mengawasi seluruh Wilayah dan Rayon Family Care, membentuk Wilayah baru, menugaskan Leader Wilayah FC, serta mengelola direktori lintas wilayah.',
            self::LeaderWilayahFc => 'Memimpin satu Wilayah FC, membentuk Rayon FC baru, menugaskan Leader Rayon FC, serta mengawal kesehatan seluruh rayon dan anggotanya.',
            self::LeaderRayonFc => 'Memimpin pertemuan Rayon FC, mengelola jadwal acara, absensi, evaluasi anonim, serta penggembalaan anggota rayon.',
            self::MemberFc => 'Anggota tetap Family Care yang bertumbuh bersama dan dapat melihat jadwal acara, renungan, serta galeri rayonnya.',
            self::Participant => 'Tamu atau peserta baru yang hadir di pertemuan Rayon FC dan belum memiliki akses login ke aplikasi.',
            self::FuTeam => 'Tim Follow-Up untuk penjangkauan dan pendampingan peserta acara ibadah bulanan Thrive.',
        };
    }

    public function canLogin(): bool
    {
        return $this !== self::Participant;
    }

    /**
     * @return list<string>
     */
    public static function allValues(): array
    {
        return array_map(static fn (self $role): string => $role->value, self::cases());
    }

    /**
     * Roles counted under official FC membership totals (excludes Participant).
     *
     * @return list<string>
     */
    public static function officialMemberRoleValues(): array
    {
        return [
            self::HeadDepartFc->value,
            self::LeaderWilayahFc->value,
            self::LeaderRayonFc->value,
            self::MemberFc->value,
        ];
    }

    /**
     * Leadership roles counted under active leaders KPI.
     *
     * @return list<string>
     */
    public static function leaderRoleValues(): array
    {
        return [
            self::LeaderWilayahFc->value,
            self::LeaderRayonFc->value,
        ];
    }

    /**
     * @return list<array{value: string, label: string, description: string}>
     */
    public static function options(): array
    {
        return array_map(
            static fn (self $role): array => [
                'value' => $role->value,
                'label' => $role->label(),
                'description' => $role->description(),
            ],
            self::cases()
        );
    }
}
