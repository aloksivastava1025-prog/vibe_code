import React, { useState } from 'react';
import { UploadCloud, FileSpreadsheet, Loader2 } from 'lucide-react';
import axios from 'axios';
import { clsx } from 'clsx';
import { API_BASE_URL } from '../config';

export default function UploadZone({ onUploadComplete }) {
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState(null);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setIsDragging(true);
        } else if (e.type === "dragleave") {
            setIsDragging(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            uploadFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            uploadFile(e.target.files[0]);
        }
    };

    const [domain, setDomain] = useState("Business");

    const uploadFile = async (file) => {
        setIsUploading(true);
        setError(null);
        const formData = new FormData();
        formData.append("file", file);
        formData.append("domain", domain);

        try {
            const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            onUploadComplete(response.data);
        } catch (err) {
            const errorMsg = err.response?.data?.detail || "Failed to upload file. Please try again.";
            setError(errorMsg);
            console.error(err);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="max-w-xl mx-auto mt-10">
            <div className="mb-4 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">Select Domain:</label>
                <select
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    className="bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-primary focus:border-primary block p-2.5"
                >
                    <option value="Business">Business / Sales</option>
                    <option value="Finance">Finance</option>
                    <option value="Education">Education</option>
                    <option value="Operations">Operations</option>
                </select>
            </div>
            <div
                className={clsx(
                    "max-w-xl mx-auto mt-10 p-10 border-2 border-dashed rounded-xl transition-all duration-200 ease-in-out bg-white shadow-sm",
                    isDragging ? "border-primary bg-blue-50" : "border-slate-300 hover:border-primary/50",
                    "flex flex-col items-center justify-center text-center cursor-pointer"
                )}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                <input
                    type="file"
                    className="hidden"
                    id="file-upload"
                    onChange={handleChange}
                    accept=".csv, .xlsx, .xls"
                />

                <label htmlFor="file-upload" className="flex flex-col items-center cursor-pointer w-full h-full">
                    <div className="p-4 bg-blue-100 rounded-full mb-4 text-primary">
                        {isUploading ? <Loader2 className="w-8 h-8 animate-spin" /> : <UploadCloud className="w-8 h-8" />}
                    </div>


                    <h3 className="text-lg font-semibold text-slate-900 mb-1">
                        {isUploading ? "Uploading..." : "Upload your data"}
                    </h3>

                    <p className="text-slate-500 text-sm mb-6 max-w-xs">
                        Drag and drop your Excel or CSV file here, or click to browse.
                    </p>

                    <div className="flex items-center gap-2 text-xs text-slate-400 font-medium bg-slate-50 px-3 py-1.5 rounded-md border border-slate-200">
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Supports .xlsx, .csv</span>
                    </div>

                    {error && <p className="mt-4 text-red-500 text-sm">{error}</p>}
                </label>
            </div>
        </div>
    );
}
