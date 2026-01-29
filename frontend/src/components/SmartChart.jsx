import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import { HelpCircle } from 'lucide-react';

export default function SmartChart({ data, title, type = 'bar', xKey, yKey, color = "#2563eb", benchmark = false }) {
    const [explanation, setExplanation] = React.useState(null);
    const [loading, setLoading] = React.useState(false);
    const [showExplain, setShowExplain] = React.useState(false);

    // Mock Benchmark Data Augmentation
    const chartData = React.useMemo(() => {
        if (!benchmark) return data;
        return data.map(item => ({
            ...item,
            benchmark: (item[yKey] || 0) * (0.85 + Math.random() * 0.3) // Mock: +/- 15% variance around 0.85 of value
        }));
    }, [data, benchmark, yKey]);

    // ... (explain logic remains same) ...
    const handleExplain = async () => {
        if (explanation) {
            setShowExplain(!showExplain);
            return;
        }

        setLoading(true);
        try {
            const response = await import('axios').then(m => m.default.post('http://localhost:8000/explain', null, { params: { metric: title } }));
            setExplanation(response.data.explanation);
            setShowExplain(true);
        } catch (err) {
            console.error("Failed to explain", err);
        } finally {
            setLoading(false);
        }
    };

    // Render correct chart type
    const renderChart = () => {
        switch (type) {
            case 'line':
                return (
                    <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            cursor={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                        />
                        <Line type="monotone" dataKey={yKey} stroke={color} strokeWidth={3} dot={{ r: 4, fill: color, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                        {benchmark && <Line type="monotone" dataKey="benchmark" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Industry Avg" />}
                    </LineChart>
                );
            case 'area':
                return (
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id={`color${yKey}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                                <stop offset="95%" stopColor={color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Area type="monotone" dataKey={yKey} stroke={color} fillOpacity={1} fill={`url(#color${yKey})`} />
                        {benchmark && <Line type="monotone" dataKey="benchmark" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Industry Avg" />}
                    </AreaChart>
                );
            case 'bar':
            default:
                return (
                    <BarChart data={chartData} barSize={40}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            cursor={{ fill: '#f1f5f9' }}
                        />
                        <Bar dataKey={yKey} fill={color} radius={[4, 4, 0, 0]} />
                        {benchmark && <Line type="monotone" dataKey="benchmark" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Industry Avg" />}
                    </BarChart>
                );
        }
    };

    return (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm h-96 flex flex-col relative overflow-hidden">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
                <button
                    onClick={handleExplain}
                    className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary bg-slate-50 hover:bg-blue-50 px-2 py-1 rounded transition-colors"
                >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {loading ? "Analyzing..." : "Explain This"}
                </button>
            </div>

            {showExplain && explanation && (
                <div className="absolute inset-0 z-10 bg-white/95 backdrop-blur-sm p-6 flex flex-col items-center justify-center text-center animate-in fade-in duration-200">
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 shadow-sm max-w-sm">
                        <h4 className="font-semibold text-blue-900 mb-2 flex items-center justify-center gap-2">
                            <HelpCircle className="w-4 h-4" /> AI Insight
                        </h4>
                        <p className="text-sm text-slate-700 leading-relaxed">{explanation}</p>
                        <button
                            onClick={() => setShowExplain(false)}
                            className="mt-4 text-xs text-blue-600 hover:underline"
                        >
                            Close Insight
                        </button>
                    </div>
                </div>
            )}

            <div className="flex-1 w-full min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    {renderChart()}
                </ResponsiveContainer>
            </div>
        </div>
    );
}
