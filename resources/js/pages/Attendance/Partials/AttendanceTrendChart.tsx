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

export default function AttendanceTrendChart({
    data,
}: {
    data: Array<{
        event_date: string;
        leader_rayon_fc: number;
        member_fc: number;
        participant: number;
    }>;
}): React.ReactElement {
    return (
        <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                    <XAxis
                        dataKey="event_date"
                        tick={{ fill: '#685B75', fontSize: 12 }}
                        axisLine={{ stroke: '#E5D9CC' }}
                        tickLine={false}
                    />
                    <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#685B75', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#E5D9CC',
                            borderRadius: '8px',
                            fontSize: '12px',
                            color: '#23192D',
                        }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="leader_rayon_fc" name="Leader Rayon FC" stackId="a" fill="#3D236B" />
                    <Bar dataKey="member_fc" name="Member FC" stackId="a" fill="#7743DB" />
                    <Bar
                        dataKey="participant"
                        name="Participant"
                        stackId="a"
                        fill="#C3ACD0"
                        radius={[4, 4, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
