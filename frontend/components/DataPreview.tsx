"use client";
import React, { useState } from 'react';

interface DataPreviewProps {
    data: any;
    onSync: (config: any) => void;
    isSyncing: boolean;
}

export default function DataPreview({ data, onSync, isSyncing }: DataPreviewProps) {
    const [config, setConfig] = useState({
        app_id: "",
        app_secret: "",
        base_id: "",
        table_id: ""
    });

    return (
        <div className="space-y-6">
            <div className="bg-white/90 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-white/20">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                            Extracted Data
                        </h2>
                        <p className="text-sm text-gray-500 flex gap-2 mt-1">
                            <span>{data.period}</span>
                            <span>•</span>
                            <span className="font-mono">{data.currency}</span>
                        </p>
                    </div>
                    <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold uppercase tracking-wide">
                        Verified
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(data.data).map(([key, value]) => (
                        <div key={key} className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors border border-transparent hover:border-gray-200 group">
                            <label className="text-xs text-gray-400 font-medium uppercase tracking-wider block mb-1 group-hover:text-gray-500">{key.replace(/_/g, " ")}</label>
                            <div className="text-lg font-mono font-semibold text-gray-800">
                                {typeof value === 'number' ? value.toLocaleString() : String(value)}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-lg border border-white/20">
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <svg className="w-5 h-5 text-feishu-blue" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-1.07 3.97-2.9 5.33z" />
                    </svg>
                    Sync to Feishu
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <input
                        placeholder="App ID"
                        className="p-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500/20 text-sm outline-none"
                        value={config.app_id} onChange={e => setConfig({ ...config, app_id: e.target.value })}
                    />
                    <input
                        placeholder="App Secret"
                        type="password"
                        className="p-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500/20 text-sm outline-none"
                        value={config.app_secret} onChange={e => setConfig({ ...config, app_secret: e.target.value })}
                    />
                    <input
                        placeholder="Base ID"
                        className="p-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500/20 text-sm outline-none"
                        value={config.base_id} onChange={e => setConfig({ ...config, base_id: e.target.value })}
                    />
                    <input
                        placeholder="Table ID"
                        className="p-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-blue-500/20 text-sm outline-none"
                        value={config.table_id} onChange={e => setConfig({ ...config, table_id: e.target.value })}
                    />
                </div>

                <button
                    onClick={() => onSync(config)}
                    disabled={isSyncing}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                >
                    {isSyncing ? (
                        <span>Syncing...</span>
                    ) : (
                        <>Sync to Table</>
                    )}
                </button>
            </div>
        </div>
    );
}
