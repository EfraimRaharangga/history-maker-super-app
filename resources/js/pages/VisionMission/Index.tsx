import { Head } from '@inertiajs/react';
import * as React from 'react';

import { PageHeader } from '@/components/shared/PageHeader';
import { VisionMissionContent } from '@/components/shared/VisionMissionContent';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';

export default function VisionMissionIndex(): React.ReactElement {
    return (
        <AuthenticatedLayout contextLabel="Visi & Misi">
            <Head title="Visi & Misi" />

            <div className="space-y-10">
                <PageHeader
                    eyebrow="History Maker · Semarang"
                    title="Visi & Misi"
                    description="Panggilan dan arah bersama keluarga rohani History Maker"
                />

                <VisionMissionContent />
            </div>
        </AuthenticatedLayout>
    );
}
