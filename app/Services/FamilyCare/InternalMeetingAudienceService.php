<?php

declare(strict_types=1);

namespace App\Services\FamilyCare;

use App\Enums\AppRole;
use App\Enums\EventStatus;
use App\Enums\InternalMeetingScope;
use App\Models\InternalMeeting;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class InternalMeetingAudienceService
{
    public function canAccessInternalMeetings(User $user): bool
    {
        $user->loadMissing('roles');

        return $user->isHeadDepartFc()
            || $user->canManageOwnWilayah()
            || $user->canManageOwnRayon();
    }

    /**
     * @return list<array{value: string, label: string, description: string}>
     */
    public function creatableScopesFor(User $user): array
    {
        $user->loadMissing(['roles', 'wilayah']);
        $scopes = [];

        if ($user->isHeadDepartFc()) {
            $scopes[] = [
                'value' => InternalMeetingScope::HeadWilayah->value,
                'label' => InternalMeetingScope::HeadWilayah->label(),
                'description' => 'Mengundang seluruh Head Depart FC & Leader Wilayah FC aktif.',
            ];
            $scopes[] = [
                'value' => InternalMeetingScope::HeadAllLeaders->value,
                'label' => InternalMeetingScope::HeadAllLeaders->label(),
                'description' => 'Mengundang seluruh Head Depart FC, Leader Wilayah FC, & Leader Rayon FC aktif.',
            ];
        }

        if ($user->canManageOwnWilayah()) {
            $wilayahName = $user->wilayah?->name ?? 'Wilayah Anda';
            $scopes[] = [
                'value' => InternalMeetingScope::WilayahRayons->value,
                'label' => "Leader Wilayah & Rayon ({$wilayahName})",
                'description' => "Mengundang seluruh Leader Wilayah FC & Leader Rayon FC aktif di {$wilayahName}.",
            ];
        }

        return $scopes;
    }

    /**
     * Retrieve the deduplicated active audience invited to an internal meeting.
     *
     * @return Collection<int, User>
     */
    public function getInvitedUsers(InternalMeeting $meeting): Collection
    {
        $query = User::query()
            ->where('is_active', true)
            ->with(['roles', 'wilayah', 'familyCare.wilayah'])
            ->distinct('users.id');

        if ($meeting->scope === InternalMeetingScope::WilayahRayons) {
            if ($meeting->wilayah_id === null) {
                return collect();
            }

            $wilayahId = $meeting->wilayah_id;
            $query->withAnyAppRole([
                AppRole::LeaderWilayahFc->value,
                AppRole::LeaderRayonFc->value,
            ])->where(static function (Builder $q) use ($wilayahId): void {
                $q->where('users.wilayah_id', $wilayahId)
                    ->orWhereHas('familyCare', static fn (Builder $fc) => $fc->where('wilayah_id', $wilayahId));
            });
        } elseif ($meeting->scope === InternalMeetingScope::HeadWilayah) {
            $query->withAnyAppRole([
                AppRole::HeadDepartFc->value,
                AppRole::LeaderWilayahFc->value,
            ]);
        } else {
            $query->withAnyAppRole([
                AppRole::HeadDepartFc->value,
                AppRole::LeaderWilayahFc->value,
                AppRole::LeaderRayonFc->value,
            ]);
        }

        return $query->orderBy('name')
            ->get()
            ->unique('id')
            ->sortBy(static function (User $u): string {
                $rank = $u->isHeadDepartFc()
                    ? '1'
                    : ($u->isLeaderWilayahFc() ? '2' : '3');

                return $rank.'_'.mb_strtolower($u->name);
            })
            ->values();
    }

    /**
     * Explicit tenant-scoped query for internal meetings visible to the viewer.
     *
     * @return Builder<InternalMeeting>
     */
    public function visibleMeetingsQuery(User $viewer, ?string $filterWilayahId = null): Builder
    {
        $viewer->loadMissing(['roles', 'familyCare']);

        if (! $this->canAccessInternalMeetings($viewer)) {
            return InternalMeeting::query()->whereRaw('1 = 0');
        }

        $query = InternalMeeting::query();

        if ($viewer->isHeadDepartFc()) {
            $managedWilayahId = $viewer->canManageOwnWilayah() ? $viewer->wilayah_id : null;

            $query->where(static function (Builder $q) use ($managedWilayahId): void {
                $q->whereIn('scope', [
                    InternalMeetingScope::HeadWilayah->value,
                    InternalMeetingScope::HeadAllLeaders->value,
                ])->orWhere(static function (Builder $sub) use ($managedWilayahId): void {
                    $sub->where('scope', InternalMeetingScope::WilayahRayons->value)
                        ->where(static function (Builder $vis) use ($managedWilayahId): void {
                            $vis->where('status', '!=', EventStatus::Draft->value);
                            if ($managedWilayahId !== null) {
                                $vis->orWhere('wilayah_id', $managedWilayahId);
                            }
                        });
                });
            });

            if ($filterWilayahId !== null) {
                $query->where(static function (Builder $q) use ($filterWilayahId): void {
                    $q->whereIn('scope', [
                        InternalMeetingScope::HeadWilayah->value,
                        InternalMeetingScope::HeadAllLeaders->value,
                    ])->orWhere('wilayah_id', $filterWilayahId);
                });
            }

            return $query;
        }

        if ($viewer->canManageOwnWilayah()) {
            $wilayahId = (string) $viewer->wilayah_id;

            return $query->where(static function (Builder $q) use ($wilayahId): void {
                $q->where(static function (Builder $own) use ($wilayahId): void {
                    $own->where('scope', InternalMeetingScope::WilayahRayons->value)
                        ->where('wilayah_id', $wilayahId);
                })->orWhere(static function (Builder $head): void {
                    $head->whereIn('scope', [
                        InternalMeetingScope::HeadWilayah->value,
                        InternalMeetingScope::HeadAllLeaders->value,
                    ])->where('status', '!=', EventStatus::Draft->value);
                });
            });
        }

        $rayonWilayahId = $viewer->wilayah_id ?? $viewer->familyCare?->wilayah_id;

        return $query
            ->where('status', '!=', EventStatus::Draft->value)
            ->where(static function (Builder $q) use ($rayonWilayahId): void {
                $q->where('scope', InternalMeetingScope::HeadAllLeaders->value);
                if ($rayonWilayahId !== null) {
                    $q->orWhere(static function (Builder $wil) use ($rayonWilayahId): void {
                        $wil->where('scope', InternalMeetingScope::WilayahRayons->value)
                            ->where('wilayah_id', $rayonWilayahId);
                    });
                }
            });
    }
}
