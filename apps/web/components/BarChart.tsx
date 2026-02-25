import React from 'react';

interface BarChartProps {
    data: { label: string, value: number }[];
}

const PALETTE = ['#34d399', '#60a5fa', '#facc15', '#a78bfa'];

const BarChart: React.FC<BarChartProps> = ({ data }) => {
    const maxValue = Math.max(...data.map(d => d.value), 0);
    if (maxValue === 0) {
        return <div className="text-center text-gray-400 py-4">No data to display.</div>;
    }

    return (
        <div className="space-y-3 pt-2">
            {data.map((item, index) => (
                <div key={item.label}>
                    <div className="flex justify-between items-center text-xs mb-1">
                        <span className="font-semibold text-gray-300">{item.label}</span>
                        <span className="font-bold text-white">{item.value}</span>
                    </div>
                    <div className="w-full bg-black/30 rounded-full h-2.5">
                        <div
                            className="h-2.5 rounded-full"
                            style={{
                                width: `${(item.value / maxValue) * 100}%`,
                                backgroundColor: PALETTE[index % PALETTE.length],
                                transition: 'width 0.5s ease-in-out'
                            }}
                        ></div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default BarChart;
