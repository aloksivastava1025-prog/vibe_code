import React from 'react';
import MetricCard from './MetricCard';
import SmartChart from './SmartChart';
import StrategySimulator from './StrategySimulator';
import { LayoutDashboard, Calendar, Download, Bell, AlertTriangle, TrendingUp, Maximize2, X } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function Dashboard({ data, filename, onReset, isLive }) {
    // Local state to handle real-time updates
    const [dashboardData, setDashboardData] = React.useState(data);
    const { kpis, columns, numericColumns, dateColumns, preview } = dashboardData;

    // Full Data Modal State
    const [showFullData, setShowFullData] = React.useState(false);
    const [fullData, setFullData] = React.useState([]);

    const fetchFullData = async () => {
        try {
            // Dynamically import axios only when needed
            const axios = (await import('axios')).default;
            const res = await axios.get(`${API_BASE_URL}/data/full`);

            if (res.data) {
                if (res.data.error) {
                    alert(res.data.error + " (Please upload the file again)");
                    return;
                }
                setFullData(res.data);
                setShowFullData(true);
            }
        } catch (e) {
            console.error("Failed to fetch full data", e);
            alert("Could not load full data. Server might be restarting. Please try again.");
        }
    };

    // Initialize activeTab from localStorage
    const [activeTab, setActiveTab] = React.useState(() => {
        return localStorage.getItem('dashboardActiveTab') || 'overview';
    });

    const [analysis, setAnalysis] = React.useState(null);
    const [analysisLoading, setAnalysisLoading] = React.useState(true);

    // Alerts State
    const [showAlerts, setShowAlerts] = React.useState(false);
    const [alerts, setAlerts] = React.useState([]);
    const [showBenchmark, setShowBenchmark] = React.useState(false);

    // Persist active tab to localStorage
    React.useEffect(() => {
        localStorage.setItem('dashboardActiveTab', activeTab);
    }, [activeTab]);

    // Sync prop data to local state (for initial load or reset)
    React.useEffect(() => {
        setDashboardData(data);
    }, [data]);

    // WebSocket Connection for Live Mode
    React.useEffect(() => {
        if (!isLive) return;

        console.log("Connecting to Live Data Bridge...");
        const ws = new WebSocket('ws://localhost:8000/ws');

        ws.onopen = () => {
            console.log("Live Bridge Connected 🟢");
        };

        ws.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                if (message.type === 'update') {
                    console.log("Received Live Update 🚀");
                    setDashboardData(message.data);
                }
            } catch (e) {
                console.error("Error parsing WS message", e);
            }
        };

        ws.onclose = () => console.log("Live Bridge Disconnected 🔴");

        return () => ws.close();
    }, [isLive]);

    React.useEffect(() => {
        // Mock Watchdog Logic
        const newAlerts = [];
        if (dashboardData.rowCount < 50) {
            newAlerts.push({ type: 'warning', msg: 'Low Data Volume: Insights might be limited.' });
        }
        if (kpis.some(k => k.value && k.value.toString().includes('-'))) {
            newAlerts.push({ type: 'critical', msg: 'Performance Alert: One or more KPIs are negative.' });
        }
        // Random "Smart" Alert
        newAlerts.push({ type: 'info', msg: 'Retention Watch: Churn rate is 5% higher than industry avg.' });

        setAlerts(newAlerts);
    }, [dashboardData, kpis]);

    const handleExportReport = async () => {
        if (activeTab !== 'overview') {
            setActiveTab('overview');
            await new Promise(r => setTimeout(r, 100));
        }
        const element = document.getElementById('dashboard-content');
        if (!element) return;

        const opt = {
            margin: 10,
            filename: `${filename.replace(/\.[^/.]+$/, "")}_Report.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        const html2pdf = (await import('html2pdf.js')).default;
        html2pdf().set(opt).from(element).save();
    };

    React.useEffect(() => {
        const fetchAnalysis = async () => {
            if (analysis) return;
            try {
                const response = await import('axios').then(m => m.default.post('http://localhost:8000/analyze'));
                setAnalysis(response.data);
            } catch (err) {
                console.error("Analysis failed", err);
            } finally {
                setAnalysisLoading(false);
            }
        }
        fetchAnalysis();
    }, [analysis]);

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Navbar */}
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center gap-2">
                            <div className="bg-primary/10 p-2 rounded-lg text-primary">
                                <LayoutDashboard className="w-5 h-5" />
                            </div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold text-slate-900 tracking-tight">SaaS Analytics</h1>
                                {isLive && (
                                    <span className="flex items-center gap-1 bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider animate-pulse">
                                        <span className="w-1.5 h-1.5 bg-red-600 rounded-full"></span> Live
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-500 font-medium">{filename}</p>
                        </div>
                        <div className="flex items-center gap-4">
                            {/* Alerts Bell */}
                            <div className="relative">
                                <button
                                    onClick={() => setShowAlerts(!showAlerts)}
                                    className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors relative"
                                >
                                    <Bell className="w-5 h-5" />
                                    {alerts.length > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>}
                                </button>

                                {showAlerts && (
                                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                                        <div className="px-4 py-2 border-b border-slate-100 flex justify-between items-center">
                                            <h3 className="font-semibold text-slate-900">Watchdog Alerts</h3>
                                            <span className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600">{alerts.length} New</span>
                                        </div>
                                        <div className="max-h-64 overflow-y-auto">
                                            {alerts.map((alert, idx) => (
                                                <div key={idx} className="px-4 py-3 hover:bg-slate-50 border-b border-slate-50 last:border-0 flex gap-3">
                                                    <div className={`mt-0.5 ${alert.type === 'critical' ? 'text-red-500' : alert.type === 'warning' ? 'text-amber-500' : 'text-blue-500'}`}>
                                                        <AlertTriangle className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm text-slate-800 font-medium">{alert.type === 'critical' ? 'Critical Issue' : 'Insight'}</p>
                                                        <p className="text-xs text-slate-500 mt-0.5">{alert.msg}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-center">
                                            <button className="text-xs text-primary font-medium hover:underline">View All Notifications</button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={onReset}
                                className="text-sm text-slate-500 hover:text-slate-900 font-medium px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                            >
                                Upload New File
                            </button>
                            <div className="hidden sm:flex items-center gap-2 text-sm text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                                <Calendar className="w-4 h-4" />
                                <span>{new Date().toLocaleDateString()}</span>
                            </div>
                            <button className="bg-slate-900 text-white p-2 rounded-full hover:bg-slate-800 transition-colors">
                                <img src={`https://ui-avatars.com/api/?name=User&background=random`} alt="User" className="w-6 h-6 rounded-full" />
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

                {/* Tabs Header */}
                <div className="border-b border-slate-200">
                    <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                        <button onClick={() => setActiveTab('overview')} className={`${activeTab === 'overview' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}>Overview</button>
                        <button onClick={() => setActiveTab('simulator')} className={`${activeTab === 'simulator' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}>Strategy Simulator</button>
                        <button onClick={() => setActiveTab('decision')} className={`${activeTab === 'decision' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}>Decision Mode</button>
                        <button onClick={() => setActiveTab('health')} className={`${activeTab === 'health' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}>Data Health</button>
                    </nav>
                </div>

                {/* Tab Content */}
                {activeTab === 'overview' && (
                    <div id="dashboard-content" className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* CEO Mode Section */}
                        <ExecutiveSummary analysis={analysis} loading={analysisLoading} mode="overview" />

                        {/* KPI Grid */}
                        <section>
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold text-slate-900">Key Performance Indicators</h2>
                                <button onClick={handleExportReport} className="flex items-center gap-2 text-sm text-primary font-medium hover:underline">
                                    <Download className="w-4 h-4" /> Export Report
                                </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                {kpis.map((kpi, idx) => (
                                    <MetricCard key={idx} title={kpi.label} value={kpi.value} trend={idx === 0} />
                                ))}
                                {kpis.length === 0 && (
                                    <div className="col-span-4 text-center py-8 text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                                        No numeric metrics found to display.
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Charts Grid */}
                        <section>
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold text-slate-900">Data Visualizations</h2>
                                <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors">
                                    <span className="text-xs font-medium text-slate-900 flex items-center gap-1.5">
                                        <TrendingUp className="w-3.5 h-3.5 text-blue-600" /> Compare vs Industry
                                    </span>
                                    <div className="relative">
                                        <input type="checkbox" className="sr-only peer" checked={showBenchmark} onChange={() => setShowBenchmark(!showBenchmark)} />
                                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                    </div>
                                </label>
                            </div>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {numericColumns.length >= 2 && (
                                    <SmartChart
                                        title={`${numericColumns[1]} by ${numericColumns[0]}`}
                                        data={preview}
                                        xKey={numericColumns[0]}
                                        yKey={numericColumns[1]}
                                        type="scatter"
                                        color="#8b5cf6"
                                        benchmark={showBenchmark}
                                    />
                                )}
                                {dateColumns.length > 0 && numericColumns.length > 0 ? (
                                    <SmartChart
                                        title={`${numericColumns[0]} Trend`}
                                        data={preview}
                                        xKey={dateColumns[0]}
                                        yKey={numericColumns[0]}
                                        type="area"
                                        color="#2563eb"
                                        benchmark={showBenchmark}
                                    />
                                ) : numericColumns.length > 0 && (
                                    <SmartChart
                                        title={`Distribution of ${numericColumns[0]}`}
                                        data={preview}
                                        xKey="index"
                                        yKey={numericColumns[0]}
                                        type="bar"
                                        color="#2563eb"
                                        benchmark={showBenchmark}
                                    />
                                )}
                                {numericColumns.length > 1 && (
                                    <SmartChart
                                        title={`${numericColumns[1]} Analysis`}
                                        data={preview}
                                        xKey={dateColumns.length > 0 ? dateColumns[0] : numericColumns[0]}
                                        yKey={numericColumns[1]}
                                        type="line"
                                        color="#10b981"
                                        benchmark={showBenchmark}
                                    />
                                )}
                            </div>
                        </section>

                        {/* Data Table Preview */}
                        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                                <h2 className="text-lg font-semibold text-slate-900">Raw Data Preview</h2>
                                <button
                                    onClick={fetchFullData}
                                    className="flex items-center gap-2 text-sm text-primary font-medium hover:underline bg-blue-50 px-3 py-1.5 rounded-lg transition-colors border border-blue-100"
                                >
                                    <Maximize2 className="w-4 h-4" /> Expand All Data
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200">
                                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-medium">
                                        <tr>
                                            {columns.slice(0, 8).map((col, idx) => (
                                                <th key={idx} className="px-6 py-3 text-left tracking-wider">{col}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-slate-100 text-sm text-slate-600">
                                        {preview.slice(0, 5).map((row, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50/50">
                                                {columns.slice(0, 8).map((col, cIdx) => (
                                                    <td key={cIdx} className="px-6 py-4 whitespace-nowrap">
                                                        {typeof row[col] === 'object' ? JSON.stringify(row[col]) : row[col]}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                )}

                {/* Full Data Modal */}
                {showFullData && (
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
                            <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                                <div>
                                    <h2 className="text-xl font-bold text-slate-900">Full Dataset View</h2>
                                    <p className="text-sm text-slate-500">{fullData.length} total rows loaded.</p>
                                </div>
                                <button onClick={() => setShowFullData(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                                    <X className="w-6 h-6 text-slate-500" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-auto p-0">
                                <table className="min-w-full divide-y divide-slate-200">
                                    <thead className="bg-slate-50 sticky top-0 z-10">
                                        <tr>
                                            {columns.map((col, idx) => (
                                                <th key={idx} className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider bg-slate-50 border-b border-slate-200">
                                                    {col}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-slate-100 text-sm text-slate-600">
                                        {fullData.map((row, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50">
                                                {columns.map((col, cIdx) => (
                                                    <td key={cIdx} className="px-6 py-3 whitespace-nowrap">
                                                        {typeof row[col] === 'object' ? JSON.stringify(row[col]) : (row[col]?.toString() || '-')}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="p-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl flex justify-end">
                                <button onClick={() => setShowFullData(false)} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium shadow-sm">
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'simulator' && (
                    <StrategySimulator data={data} />
                )}

                {activeTab === 'decision' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <ExecutiveSummary analysis={analysis} loading={analysisLoading} mode="decision" />
                        <div className="bg-white p-10 rounded-xl border border-dashed border-slate-300 text-center">
                            <h3 className="text-lg font-medium text-slate-600">Strategy Board</h3>
                            <p className="text-slate-400">AI is constantly analyzing new patterns to update your decision checklist.</p>
                        </div>
                    </div>
                )}

                {activeTab === 'health' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h2 className="text-xl font-bold text-slate-900 mb-6">Data Health Report</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                                    <div className="text-sm text-slate-600 font-medium mb-1">Total Rows</div>
                                    <div className="text-3xl font-bold text-slate-900">{data.rowCount || 0}</div>
                                </div>
                            </div>
                            <p className="text-slate-500">Complete data health analysis requires backend processing.</p>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}

function ExecutiveSummary({ analysis, loading, mode = 'overview' }) {
    if (loading) return (
        <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm animate-pulse">
            <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
            <div className="h-4 bg-slate-100 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-slate-100 rounded w-1/2"></div>
        </div>
    );

    if (!analysis) return null;

    return (
        <section className="space-y-6">
            {/* Story Section - Only in Overview */}
            {mode === 'overview' && (
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-8 rounded-2xl text-white shadow-lg relative overflow-hidden">
                    <div className="relative z-10">
                        <h2 className="text-sm font-semibold text-blue-200 uppercase tracking-wider mb-2">Business Narrative</h2>
                        <p className="text-xl md:text-2xl font-light leading-relaxed opacity-95 font-serif italic">
                            "{analysis.story}"
                        </p>
                    </div>
                    <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl"></div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Insights (Red/Warning) - Show in Overview */}
                {mode === 'overview' && (
                    <div className="bg-white p-6 rounded-xl border-l-4 border-l-amber-500 shadow-sm col-span-2 md:col-span-1">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <span className="bg-amber-100 text-amber-700 p-1 rounded">⚠️</span> Critical Insights
                        </h3>
                        <ul className="space-y-3">
                            {analysis.insights?.map((item, i) => (
                                <li key={i} className="flex gap-3 text-slate-600 bg-slate-50 p-3 rounded-lg">
                                    <span className="font-bold text-slate-400">0{i + 1}</span>
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Actions (Green/Go) - Highlighting in Decision Mode */}
                {(mode === 'overview' || mode === 'decision') && (
                    <div className={mode === 'decision' ? "col-span-2 bg-slate-900 p-8 rounded-xl border-l-4 border-l-emerald-500 shadow-xl text-white" : "bg-slate-900 p-6 rounded-xl border-l-4 border-l-emerald-500 shadow-sm text-white md:col-span-1"}>
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <span className="bg-emerald-500/20 text-emerald-400 p-1 rounded">🚀</span> CEO Action Plan
                        </h3>
                        <ul className="space-y-4">
                            {analysis.actions?.map((item, i) => (
                                <li key={i} className="flex items-start gap-4 bg-white/5 p-4 rounded-lg border border-white/10 hover:bg-white/10 transition-colors cursor-pointer group">
                                    <div className="mt-1 w-6 h-6 rounded-full border border-emerald-500/50 flex items-center justify-center text-xs text-emerald-400 group-hover:bg-emerald-500 group-hover:text-black transition-colors flex-shrink-0">✓</div>
                                    <div>
                                        <span className="font-medium text-lg block mb-1">{item}</span>
                                        {mode === 'decision' && <span className="text-slate-400 text-sm">Suggested based on identified bottlenecks. Only 15% effort required for high impact.</span>}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </section>
    );
}
