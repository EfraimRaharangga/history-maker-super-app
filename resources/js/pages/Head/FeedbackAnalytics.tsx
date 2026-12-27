import * as React from 'react';

import {
    type FeedbackAnalyticsBaseProps,
    FeedbackAnalyticsView,
} from '@/components/feedback/FeedbackAnalyticsView';

export default function HeadFeedbackAnalytics(
    props: FeedbackAnalyticsBaseProps,
): React.ReactElement {
    return (
        <FeedbackAnalyticsView
            {...props}
            scopeMode="head"
            routeName="head.feedback.index"
            contextLabel="Head Depart FC"
            headTitle="Analitik Feedback Rayon"
            eyebrow="Head Depart FC · Lintas Wilayah"
            title="Analitik Feedback Rayon"
            description="Pantau masukan anonim, pemahaman firman, suasana komunitas, dan pokok doa dari seluruh rayon"
            showWilayahFilter
        />
    );
}
