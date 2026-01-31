import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const WorkspaceContext = createContext(null);

export const WorkspaceProvider = ({ children }) => {
    const [currentWorkspace, setCurrentWorkspace] = useState(() => {
        try {
            const saved = localStorage.getItem('currentWorkspace');
            return saved ? JSON.parse(saved) : null;
        } catch (e) {
            console.error("Failed to parse workspace from local storage", e);
            return null;
        }
    });

    useEffect(() => {
        if (currentWorkspace) {
            localStorage.setItem('currentWorkspace', JSON.stringify(currentWorkspace));
            // Setup Axios Interceptor to add header
            const interceptor = axios.interceptors.request.use(config => {
                config.headers['X-Workspace-ID'] = currentWorkspace.id;
                return config;
            });
            return () => axios.interceptors.request.eject(interceptor);
        } else {
            localStorage.removeItem('currentWorkspace');
        }
    }, [currentWorkspace]);

    return (
        <WorkspaceContext.Provider value={{ currentWorkspace, setCurrentWorkspace }}>
            {children}
        </WorkspaceContext.Provider>
    );
};

export const useWorkspace = () => useContext(WorkspaceContext);
