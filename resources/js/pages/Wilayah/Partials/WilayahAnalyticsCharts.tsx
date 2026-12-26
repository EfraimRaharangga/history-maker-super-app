import * as React from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

export function WilayahMembersBarChart({
    data,
}: {
    data: Array<{ code: string; leaders: number; members: number }>;
}): React.ReactElement {
    return (
        <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                    <XAxis
                        dataKey="code"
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
                    <Bar dataKey="leaders" name="Leader Rayon" stackId="r" fill="#3D236B" />
                    <Bar
                        dataKey="members"
                        name="Member FC"
                        stackId="r"
                        fill="#7743DB"
                        radius={[4, 4, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export function WilayahMonthlyMeetsBarChart({
    data,
}: {
    data: Array<{ code: string; meets_count: number }>;
}): React.ReactElement {
    return (
        <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                    <XAxis
                        dataKey="code"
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
                    <Bar dataKey="meets_count" name="Jumlah Meet" fill="#3D236B" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export function WilayahYearlyMeetsAreaChart({
    data,
}: {
    data: Array<{ month_label: string; meets_count: number }>;
}): React.ReactElement {
    return (
        <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                    <XAxis
                        dataKey="month_label"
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
                    <Area
                        type="monotone"
                        dataKey="meets_count"
                        name="Jumlah Meet"
                        stroke="#7743DB"
                        fill="#C3ACD0"
                        fillOpacity={0.35}
                        strokeWidth={2}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
