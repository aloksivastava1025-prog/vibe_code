import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import UploadZone from './components/UploadZone';
import LiveConnector from './components/LiveConnector';
import Dashboard from './components/Dashboard';
import AiChatWidget from './components/AiChat';
import WorkspaceSelector from './components/WorkspaceSelector';
import AuthPage from './pages/Auth';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { FileUp, Radio, LogOut, User } from 'lucide-react';
import clsx from 'clsx';
import SplashScreen from './components/SplashScreen';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return children;
}

function DashboardLayout() {
  const { user, logout } = useAuth();
  const { currentWorkspace } = useWorkspace();

  // Initialize state based on CURRENT workspace
  const getSavedData = (wsId) => {
    if (!wsId) return null;
    const saved = localStorage.getItem(`dashboardData_${wsId}`);
    return saved ? JSON.parse(saved) : null;
  };

  const [data, setData] = useState(null);
  const [mode, setMode] = useState('upload');
  const [connectionMode, setConnectionMode] = useState(null);

  // Load data when workspace changes
  useEffect(() => {
    if (currentWorkspace) {
      setData(getSavedData(currentWorkspace.id));
      const savedMode = localStorage.getItem(`dashboardMode_${currentWorkspace.id}`);
      setMode(savedMode || 'upload');
      const savedConn = localStorage.getItem(`connectionMode_${currentWorkspace.id}`);
      setConnectionMode(savedConn || null);
    }
  }, [currentWorkspace]);

  // Persist data to localStorage specific to workspace
  useEffect(() => {
    if (currentWorkspace) {
      if (data) {
        localStorage.setItem(`dashboardData_${currentWorkspace.id}`, JSON.stringify(data));
      } else {
        localStorage.removeItem(`dashboardData_${currentWorkspace.id}`);
      }
    }
  }, [data, currentWorkspace]);

  // Persist mode
  useEffect(() => {
    if (currentWorkspace) {
      localStorage.setItem(`dashboardMode_${currentWorkspace.id}`, mode);
    }
  }, [mode, currentWorkspace]);

  // Persist connection mode
  useEffect(() => {
    if (currentWorkspace) {
      if (connectionMode) {
        localStorage.setItem(`connectionMode_${currentWorkspace.id}`, connectionMode);
      } else {
        localStorage.removeItem(`connectionMode_${currentWorkspace.id}`);
      }
    }
  }, [connectionMode, currentWorkspace]);

  const handleDataConnect = (newData, modeType = 'upload') => {
    setData(newData);
    setConnectionMode(modeType);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-primary/20">

      {/* Navbar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-4">
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                VibeAnalytics
              </span>
              <div className="h-6 w-px bg-slate-200 mx-2"></div>
              <WorkspaceSelector />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 px-3 py-1.5 rounded-full">
                <User className="w-4 h-4" />
                <span>{user?.username}</span>
              </div>
              <button onClick={logout} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg" title="Logout">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {!currentWorkspace ? (
        <div className="p-8 text-center min-h-[50vh] flex flex-col items-center justify-center">
          <h2 className="text-2xl font-bold text-slate-800 mb-4">Select a Workspace</h2>
          <p className="text-slate-500 mb-8 max-w-md">
            You need to select or create a workspace to start analyzing data.
            Use the dropdown in the top navigation bar.
          </p>
          <div className="animate-pulse bg-slate-200 w-64 h-8 rounded-lg"></div>
        </div>
      ) : !data ? (
        <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-4">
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


export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <Router>
      <AuthProvider>
        <WorkspaceProvider>
          {showSplash ? (
            <SplashScreen onComplete={() => setShowSplash(false)} />
          ) : (
            <Routes>
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/" element={
                <PrivateRoute>
                  <DashboardLayout />
                </PrivateRoute>
              } />
            </Routes>
          )}
        </WorkspaceProvider>
      </AuthProvider>
    </Router>
  );
}
