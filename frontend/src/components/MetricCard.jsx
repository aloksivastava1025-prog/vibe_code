import React from 'react';
import { TrendingUp, TrendingDown, DollarSign, Users, Activity } from 'lucide-react';

export default function MetricCard({ title, value, trend, icon }) {
    return (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <p className="text-sm font-medium text-slate-500">{title}</p>
                    <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
                </div>
                <div className="p-2 bg-blue-50 rounded-lg text-primary">
                    <Activity className="w-5 h-5" />
                </div>
            </div>

            {trend && (
                <div className="flex items-center gap-1 text-sm">
                    <span className="font-medium text-emerald-600 flex items-center">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        +12.5%
                    </span>
                    <span className="text-slate-400">from last month</span>
                </div>
            )}
        </div>
    );
}
