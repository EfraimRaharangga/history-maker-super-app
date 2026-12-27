import * as React from 'react';

import {
    type FeedbackAnalyticsBaseProps,
    FeedbackAnalyticsView,
} from '@/components/feedback/FeedbackAnalyticsView';

interface WilayahFeedbackAnalyticsProps extends FeedbackAnalyticsBaseProps {
    canSwitchWilayah: boolean;
    selectedWilayah: {
        id: string;
        code: string;
        name: string;
        region: string | null;
    };
}

export default function WilayahFeedbackAnalytics({
    canSwitchWilayah,
    selectedWilayah,
    ...props
}: WilayahFeedbackAnalyticsProps): React.ReactElement {
    return (
        <FeedbackAnalyticsView
            {...props}
            scopeMode="wilayah"
            routeName="wilayah.feedback"
            contextLabel={selectedWilayah.name}
            headTitle={`Feedback ${selectedWilayah.name}`}
            eyebrow={`Leader Wilayah FC · ${selectedWilayah.code}`}
            title={`Analitik Feedback ${selectedWilayah.name}`}
            description="Pantau masukan anonim, pemahaman firman, suasana komunitas, dan pokok doa dari seluruh rayon di wilayah Anda"
            showWilayahFilter={canSwitchWilayah}
            selectedWilayahId={selectedWilayah.id}
        />
    );
}
