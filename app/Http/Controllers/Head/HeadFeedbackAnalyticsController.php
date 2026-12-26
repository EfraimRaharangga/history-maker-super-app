<?php

declare(strict_types=1);

namespace App\Http\Controllers\Head;

use App\Http\Controllers\Controller;
use App\Services\FamilyCare\HeadFeedbackAnalyticsService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class HeadFeedbackAnalyticsController extends Controller
{
    public function __invoke(
        Request $request,
        HeadFeedbackAnalyticsService $analyticsService
    ): Response {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->isHeadDepartFc(), 403);

        $month = (string) $request->query('month', 'all');
        $wilayahParam = (string) $request->query('wilayah_id', 'all');
        $wilayahId = $wilayahParam !== 'all' && Str::isUuid($wilayahParam)
            ? $wilayahParam
            : null;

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
            wilayahId: $wilayahId,
            familyCareId: $familyCareId,
            dimension: $dimension,
            wordUnderstanding: $wordUnderstanding,
            atmosphereFeeling: $atmosphereFeeling,
            reviewStatus: $reviewStatus,
            search: $search,
        );

        return Inertia::render('Head/FeedbackAnalytics', $data);
    }
}
