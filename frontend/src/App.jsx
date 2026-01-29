import React, { useState, useEffect } from 'react';
import UploadZone from './components/UploadZone';
import LiveConnector from './components/LiveConnector';
import Dashboard from './components/Dashboard';
import AiChatWidget from './components/AiChat';
import { FileUp, Radio } from 'lucide-react';
import clsx from 'clsx';

function App() {
  // Initialize state from localStorage if available
  const [data, setData] = useState(() => {
    const saved = localStorage.getItem('dashboardData');
    return saved ? JSON.parse(saved) : null;
  });

  const [mode, setMode] = useState(() => {
    return localStorage.getItem('dashboardMode') || 'upload';
  });

  const [connectionMode, setConnectionMode] = useState(() => {
    return localStorage.getItem('connectionMode') || null;
  });

  // Persist data to localStorage whenever it changes
  useEffect(() => {
    if (data) {
      localStorage.setItem('dashboardData', JSON.stringify(data));
    } else {
      localStorage.removeItem('dashboardData');
    }
  }, [data]);

  // Persist mode to localStorage
  useEffect(() => {
    localStorage.setItem('dashboardMode', mode);
  }, [mode]);

  // Persist connection mode to localStorage
  useEffect(() => {
    if (connectionMode) {
      localStorage.setItem('connectionMode', connectionMode);
    } else {
      localStorage.removeItem('connectionMode');
    }
  }, [connectionMode]);

  const handleDataConnect = (newData, modeType = 'upload') => {
    setData(newData);
    setConnectionMode(modeType);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-primary/20">

      {!data ? (
        <div className="min-h-screen flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-4xl mx-auto text-center mb-12 animate-in fly-in-from-bottom-5 duration-700">
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-slate-900 mb-4">
              Analytics <span className="text-primary">Reimagined</span>
            </h1>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Upload your data or connect live sources. AI-powered insights in seconds.
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center justify-center gap-4 mb-8">
            <button
              onClick={() => setMode('upload')}
              className={clsx(
                "flex items-center gap-2 px-6 py-2 rounded-full font-medium transition-all",
                mode === 'upload' ? "bg-white shadow-sm ring-1 ring-slate-200 text-blue-600" : "text-slate-500 hover:text-slate-900"
              )}
            >
              <FileUp className="w-4 h-4" />
              Upload File
            </button>
            <button
              onClick={() => setMode('live')}
              className={clsx(
                "flex items-center gap-2 px-6 py-2 rounded-full font-medium transition-all",
                mode === 'live' ? "bg-white shadow-sm ring-1 ring-slate-200 text-blue-600" : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Radio className="w-4 h-4" />
              Live Bridge
            </button>
          </div>

          <div className="w-full animate-in fly-in-from-bottom-5 duration-700 delay-150">
            {mode === 'upload' ? (
              <UploadZone onUploadComplete={(d) => handleDataConnect(d, 'upload')} />
            ) : (
              <LiveConnector onConnect={(d, m) => handleDataConnect(d, m)} />
            )}
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-center max-w-4xl mx-auto animate-in fly-in-from-bottom-5 duration-700 delay-300">
            <FeatureItem title="Instant Dashboards" desc="Auto-detected KPIs and charts from any CSV/Excel." />
            <FeatureItem title="AI Data Chat" desc="Ask questions in plain English to get deep insights." />
            <FeatureItem title="Live Sync" desc="Real-time updates from local files via Watchdog." />
          </div>
        </div>
      ) : (
        <>
          <Dashboard
            data={data}
            filename={connectionMode === 'live' ? "Live Stream" : "Uploaded Data"}
            onReset={() => { setData(null); setConnectionMode(null); }}
            isLive={connectionMode === 'live'}
          />
          <AiChatWidget />
        </>
      )}

    </div>
  );
}

function FeatureItem({ title, desc }) {
  return (
    <div className="p-4">
      <h3 className="font-semibold text-slate-900 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
    </div>
  );
}

export default App;
