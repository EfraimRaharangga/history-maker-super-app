<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\Feedback;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $unreviewedFeedbackCount = 0;

        if ($user !== null) {
            $user->loadMissing(['roles', 'wilayah', 'familyCare.wilayah']);

            if ($user->canManageOwnRayon()) {
                $fcId = (string) $user->family_care_id;
                $unreviewedFeedbackCount = (int) Cache::remember(
                    "fc:{$fcId}:unreviewed_feedback_count",
                    60,
                    static fn (): int => Feedback::query()
                        ->forFamilyCare($fcId)
                        ->where('is_reviewed', false)
                        ->count()
                );
            }
        }

        return [
            ...parent::share($request),
            'name' => config('app.name', 'History Maker'),
            'appVersion' => (string) config('app.version', '0.8.0'),
            'auth' => [
                'user' => $user !== null ? [
                    'id' => $user->id,
                    'member_code' => $user->member_code,
                    'name' => $user->name,
                    'phone' => $user->phone,
                    'email' => $user->email,
                    'avatar_url' => $user->avatarUrl(),
                    'birth_date' => $user->birth_date?->toDateString(),
                    'wilayah_id' => $user->wilayah_id ?? $user->familyCare?->wilayah_id,
                    'wilayah_name' => $user->wilayah?->name ?? $user->familyCare?->wilayah?->name,
                    'wilayah_code' => $user->wilayah?->code ?? $user->familyCare?->wilayah?->code,
                    'family_care_id' => $user->family_care_id,
                    'family_care_name' => $user->familyCare?->name,
                    'family_care_code' => $user->familyCare?->code,
                    'has_served_as_rayon_leader' => $user->has_served_as_rayon_leader,
                    'roles' => $user->roleValues(),
                    'formatted_roles' => $user->formattedRoles(),
                    'abilities' => [
                        'is_head_depart_fc' => $user->isHeadDepartFc(),
                        'is_leader_wilayah_fc' => $user->canManageOwnWilayah(),
                        'is_leader_rayon_fc' => $user->canManageOwnRayon(),
                        'is_member_fc' => $user->isMemberFc() && $user->family_care_id !== null,
                        'is_fu_team' => $user->isFuTeam(),
                        'can_view_wilayah_dashboard' => $user->isHeadDepartFc() || $user->canManageOwnWilayah(),
                        'can_view_lead_dashboard' => $user->isHeadDepartFc() || $user->canManageOwnWilayah() || $user->canManageOwnRayon(),
                        'can_view_events' => $user->canAccessEvents(),
                        'can_view_head_feedback' => $user->isHeadDepartFc(),
                        'can_manage_fc_ops' => $user->canManageOwnRayon(),
                        'can_manage_members' => $user->canAccessMembersDirectory(),
                    ],
                ] : null,
                'unreviewedFeedbackCount' => $unreviewedFeedbackCount,
            ],
            'flash' => [
                'status' => $request->session()->get('status'),
                'error' => $request->session()->get('error'),
                'activationInvite' => $request->session()->get('activation_invite'),
            ],
        ];
    }
}
