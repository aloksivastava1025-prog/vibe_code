import React, { useState, useEffect } from 'react';
import SmartChart from './SmartChart';
import { TrendingUp, DollarSign, Users, Activity } from 'lucide-react';

export default function StrategySimulator({ data }) {
    const { numericColumns, preview } = data;

    // State for simulation drivers
    const [priceIncrease, setPriceIncrease] = useState(0);
    const [churnReduction, setChurnReduction] = useState(0);
    const [marketingSpend, setMarketingSpend] = useState(0);

    const [targetMetric, setTargetMetric] = useState(numericColumns[0] || 'Revenue');
    const [projectedData, setProjectedData] = useState([]);

    useEffect(() => {
        if (!preview || preview.length === 0) return;

        // Simple simulation logic
        // We assume the first numeric column is the "Target" (e.g., Revenue/Sales)
        // If we increase price by X%, Revenue increases by X% (assuming inelastic demand for simplicity)
        // If we reduce churn, we retain more value (compound effect mock)

        const baseline = preview.map(row => ({
            index: row.index || row.Date || Math.random(),
            [targetMetric]: row[targetMetric] || 0,
            original: row[targetMetric] || 0
        }));

        const multiplier = 1 + (priceIncrease / 100);
        const retentionMultiplier = 1 + (churnReduction / 100); // Inverse logic for simplicity

        const simulated = baseline.map(row => {
            const baseVal = parseFloat(row.original) || 0;
            // Simulation: Base * Price Increase * Retention Benefit
            const newVal = baseVal * multiplier * retentionMultiplier;
            return {
                ...row,
                [targetMetric]: Math.round(newVal),
                type: 'Projected'
            };
        });

        setProjectedData(simulated);

    }, [priceIncrease, churnReduction, targetMetric, preview]);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">Strategy Simulator</h2>
                        <p className="text-sm text-slate-500">Test "What-If" scenarios to forecast annual growth.</p>
                    </div>

                    <div className="flex items-center gap-2">
                        <label className="text-sm text-slate-600 font-medium">Target Metric:</label>
                        <select
                            value={targetMetric}
                            onChange={(e) => setTargetMetric(e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-sm rounded-lg p-2 focus:ring-primary focus:border-primary"
                        >
                            {numericColumns.map(col => <option key={col} value={col}>{col}</option>)}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Controls */}
                    <div className="space-y-8 bg-slate-50 p-6 rounded-xl border border-slate-200 h-fit">
                        <div>
                            <div className="flex justify-between mb-2">
                                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                    <DollarSign className="w-4 h-4 text-emerald-600" /> Price Increase
                                </label>
                                <span className="text-sm font-bold text-emerald-600">+{priceIncrease}%</span>
                            </div>
                            <input
                                type="range" min="0" max="50" step="1"
                                value={priceIncrease}
                                onChange={(e) => setPriceIncrease(Number(e.target.value))}
                                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                            />
                            <p className="text-xs text-slate-500 mt-1">Impact: Direct revenue multiplier.</p>
                        </div>

                        <div>
                            <div className="flex justify-between mb-2">
                                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                    <Users className="w-4 h-4 text-blue-600" /> Churn Reduction
                                </label>
                                <span className="text-sm font-bold text-blue-600">-{churnReduction}%</span>
                            </div>
                            <input
                                type="range" min="0" max="20" step="0.5"
                                value={churnReduction}
                                onChange={(e) => setChurnReduction(Number(e.target.value))}
                                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                            />
                            <p className="text-xs text-slate-500 mt-1">Impact: Improves retention value.</p>
                        </div>

                        <div className="pt-4 border-t border-slate-200">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-slate-600">Projected Uplift</span>
                                <span className="text-xl font-bold text-indigo-600">
                                    + {((1 + priceIncrease / 100) * (1 + churnReduction / 100) * 100 - 100).toFixed(1)}%
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Chart Area */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="bg-white rounded-lg p-2 border border-slate-100">
                            <SmartChart
                                data={projectedData}
                                title={`Projected ${targetMetric} (vs Actual)`}
                                xKey="index"
                                yKey={targetMetric}
                                type="area"
                                color="#8b5cf6"
                            />
                        </div>
                        <div className="flex gap-4 justify-end">
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                                <span className="w-3 h-3 rounded-full bg-slate-300"></span> Actual
                            </div>
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                                <span className="w-3 h-3 rounded-full bg-indigo-500"></span> Projected scenario
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
