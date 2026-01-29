import React, { useState } from 'react';
import axios from 'axios';
import { Radio, Loader2, Link as LinkIcon, AlertCircle } from 'lucide-react';
import clsx from 'clsx';

export default function LiveConnector({ onConnect }) {
    const [filePath, setFilePath] = useState('');
    const [domain, setDomain] = useState('General');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleConnect = async (e) => {
        e.preventDefault();
        if (!filePath.trim()) return;

        setIsLoading(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append('path', filePath);
            formData.append('domain', domain);

            const response = await axios.post('http://localhost:8000/monitor', formData);
            if (onConnect) {
                // Pass data and mode info
                onConnect(response.data, 'live');
            }
        } catch (err) {
            console.error("Connection failed:", err);
            setError(err.response?.data?.detail || "Could not connect to file. Check the path and try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full max-w-xl mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                <div className="text-center mb-6">
                    <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Radio className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-semibold text-slate-900">Live Data Bridge</h2>
                    <p className="text-slate-500 mt-1">Connect a local Excel/CSV file for real-time updates.</p>
                </div>

                <form onSubmit={handleConnect} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Select Business Domain
                        </label>
                        <select
                            value={domain}
                            onChange={(e) => setDomain(e.target.value)}
                            className="block w-full rounded-lg border-slate-200 px-4 py-3 text-slate-900 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        >
                            <option value="General">General Analytics</option>
                            <option value="SaaS">SaaS & Subscription</option>
                            <option value="E-commerce">E-commerce & Retail</option>
                            <option value="Finance">Finance & Investment</option>
                            <option value="Marketing">Marketing & Ads</option>
                        </select>
                    </div>

                    <div>
                        <label htmlFor="filepath" className="block text-sm font-medium text-slate-700 mb-2">
                            Local File Path
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                id="filepath"
                                value={filePath}
                                onChange={(e) => setFilePath(e.target.value)}
                                placeholder="C:\Users\You\Documents\sales_data.xlsx"
                                className="block w-full rounded-lg border-slate-200 pl-10 pr-4 py-3 text-slate-900 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                            />
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <LinkIcon className="h-5 w-5 text-slate-400" />
                            </div>
                        </div>
                        <p className="mt-2 text-xs text-slate-400">
                            Note: The file must be on the same machine as the server.
                        </p>
                    </div>

                    {error && (
                        <div className="rounded-md bg-red-50 p-4 flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                            <p className="text-sm text-red-700">{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading || !filePath}
                        className={clsx(
                            "w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white transition-all",
                            isLoading || !filePath
                                ? "bg-slate-300 cursor-not-allowed"
                                : "bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        )}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                                Connecting...
                            </>
                        ) : (
                            "Start Monitoring"
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
