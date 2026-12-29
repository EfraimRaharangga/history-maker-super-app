import * as React from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

export interface SentimentChartPoint {
    code: string;
    name?: string;
    positive_count: number;
    needs_attention_count: number;
}

export default function HeadFeedbackChart({
    data,
}: {
    data: SentimentChartPoint[];
}): React.ReactElement {
    return (
        <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                        dataKey="code"
                        tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                        axisLine={{ stroke: 'var(--border)' }}
                        tickLine={false}
                    />
                    <YAxis
                        allowDecimals={false}
                        tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip
                        cursor={{ fill: 'var(--secondary)', opacity: 0.45 }}
                        contentStyle={{
                            backgroundColor: 'var(--popover)',
                            borderColor: 'var(--border)',
                            borderRadius: '8px',
                            fontSize: '12px',
                            color: 'var(--ink)',
                        }}
                        itemStyle={{ color: 'var(--foreground)' }}
                        labelStyle={{ color: 'var(--ink)' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--foreground)' }} />
                    <Bar dataKey="positive_count" name="Positif" stackId="fb" fill="var(--chart-1)" />
                    <Bar
                        dataKey="needs_attention_count"
                        name="Perlu Perhatian"
                        stackId="fb"
                        fill="var(--chart-3)"
                        radius={[4, 4, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
