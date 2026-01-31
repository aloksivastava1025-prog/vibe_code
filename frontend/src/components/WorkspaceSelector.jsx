import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ChevronDown, Plus, Check } from 'lucide-react';
import { API_BASE_URL } from '../config';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

export default function WorkspaceSelector() {
    const [workspaces, setWorkspaces] = useState([]);
    const { currentWorkspace, setCurrentWorkspace } = useWorkspace();
    const { user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const [newWorkspaceName, setNewWorkspaceName] = useState("");

    useEffect(() => {
        if (user) {
            fetchWorkspaces();
        }
    }, [user]);

    const fetchWorkspaces = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/workspaces/`);
            setWorkspaces(res.data);

            // If no current workspace is valid or set, pick the first one
            if (res.data.length > 0) {
                const exists = res.data.find(w => w.id === currentWorkspace?.id);
                if (!currentWorkspace || !exists) {
                    setCurrentWorkspace(res.data[0]);
                }
            }
        } catch (err) {
            console.error("Failed to fetch workspaces", err);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post(`${API_BASE_URL}/workspaces/`, { name: newWorkspaceName });
            setWorkspaces([...workspaces, res.data]);
            setCurrentWorkspace(res.data);
            setShowCreate(false);
            setNewWorkspaceName("");
            setIsOpen(false);
        } catch (err) {
            console.error("Failed to create", err);
        }
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition"
            >
                <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-xs">
                    {currentWorkspace?.name?.[0].toUpperCase() || "W"}
                </div>
                <span className="max-w-[120px] truncate">{currentWorkspace?.name || "Select Workspace"}</span>
                <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-slate-100 p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="text-xs font-semibold text-slate-400 px-2 py-1 mb-1">YOUR WORKSPACES</div>
                    <div className="space-y-1 max-h-60 overflow-y-auto">
                        {workspaces.map(ws => (
                            <button
                                key={ws.id}
                                onClick={() => {
                                    setCurrentWorkspace(ws);
                                    setIsOpen(false);
                                }}
                                className="w-full flex items-center justify-between px-2 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900 rounded-lg text-left"
                            >
                                <span className="truncate">{ws.name}</span>
                                {currentWorkspace?.id === ws.id && <Check className="w-4 h-4 text-blue-600" />}
                            </button>
                        ))}
                    </div>

                    <div className="border-t border-slate-100 my-2 pt-2">
                        {!showCreate ? (
                            <button
                                onClick={() => setShowCreate(true)}
                                className="w-full flex items-center gap-2 px-2 py-2 text-sm text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                            >
                                <Plus className="w-4 h-4" />
                                Create New Workspace
                            </button>
                        ) : (
                            <form onSubmit={handleCreate} className="px-2">
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Workspace Name"
                                    className="w-full text-sm border border-slate-200 rounded px-2 py-1 mb-2 focus:ring-1 focus:ring-blue-500 outline-none"
                                    value={newWorkspaceName}
                                    onChange={e => setNewWorkspaceName(e.target.value)}
                                />
                                <div className="flex gap-2">
                                    <button type="submit" className="flex-1 bg-blue-600 text-white text-xs py-1 rounded">Create</button>
                                    <button onClick={() => setShowCreate(false)} type="button" className="flex-1 bg-slate-100 text-slate-600 text-xs py-1 rounded">Cancel</button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
