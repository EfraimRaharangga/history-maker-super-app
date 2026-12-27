<?php

declare(strict_types=1);

namespace App\Http\Controllers\Wilayah;

use App\Http\Controllers\Controller;
use App\Models\Wilayah;
use App\Services\FamilyCare\HeadFeedbackAnalyticsService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class WilayahFeedbackAnalyticsController extends Controller
{
    public function __invoke(
        Request $request,
        HeadFeedbackAnalyticsService $analyticsService
    ): Response {
        $actor = $request->user();
        abort_unless(
            $actor !== null && ($actor->isHeadDepartFc() || $actor->canManageOwnWilayah()),
            403
        );

        $canSwitchWilayah = $actor->isHeadDepartFc();

        if ($canSwitchWilayah) {
            $wilayahParam = (string) $request->query('wilayah_id', '');
            $selectedWilayah = $wilayahParam !== '' && Str::isUuid($wilayahParam)
                ? Wilayah::query()->find($wilayahParam)
                : null;

            if ($selectedWilayah === null) {
                $selectedWilayah = Wilayah::query()
                    ->orderByDesc('is_active')
                    ->orderBy('code')
                    ->first();
            }
        } else {
            // Explicitly lock Leader Wilayah FC to their own wilayah_id (ignore query string)
            $selectedWilayah = Wilayah::query()->find((string) $actor->wilayah_id);
        }

        abort_if($selectedWilayah === null, 404);

        $month = (string) $request->query('month', 'all');
        $rayonParam = (string) $request->query('family_care_id', 'all');
        $familyCareId = $rayonParam !== 'all' && Str::isUuid($rayonParam)
            ? $rayonParam
            : null;

        $dimension = (string) $request->query('dimension', 'all');
        $wordUnderstanding = (string) $request->query('word_understanding', 'all');
        $atmosphereFeeling = (string) $request->query('atmosphere_feeling', 'all');
        $reviewStatus = (string) $request->query('review_status', 'all');
        $search = (string) $request->query('search', '');

        $data = $analyticsService->getAnalytics(
            month: $month,
            wilayahId: $selectedWilayah->id,
            familyCareId: $familyCareId,
            dimension: $dimension,
            wordUnderstanding: $wordUnderstanding,
            atmosphereFeeling: $atmosphereFeeling,
            reviewStatus: $reviewStatus,
            search: $search,
        );

        if (! $canSwitchWilayah) {
            $data['wilayahOptions'] = [];
        }

        return Inertia::render('Wilayah/FeedbackAnalytics', [
            ...$data,
            'canSwitchWilayah' => $canSwitchWilayah,
            'selectedWilayah' => [
                'id' => $selectedWilayah->id,
                'code' => $selectedWilayah->code,
                'name' => $selectedWilayah->name,
                'region' => $selectedWilayah->region,
            ],
        ]);
    }
}
