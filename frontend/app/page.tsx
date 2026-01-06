"use client";
import React, { useState } from 'react';
import TemplateEditor from '../components/TemplateEditor';
import FileUploader from '../components/FileUploader';
import DataPreview from '../components/DataPreview';

export default function Home() {
  const [selectedTemplate, setSelectedTemplate] = useState("default");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleFileUpload = async (file: File) => {
    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`http://localhost:8000/api/parse?template_id=${selectedTemplate}`, {
        method: "POST",
        body: formData
      });
      const result = await res.json();
      setData(result);
    } catch (e) {
      alert("Error parsing file: " + e);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async (config: any) => {
    setSyncing(true);
    try {
      const res = await fetch(`http://localhost:8000/api/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config, data })
      });
      const result = await res.json();
      if (result.status === "success") {
        alert("Successfully synced to Feishu!");
      } else {
        alert("Sync failed: " + JSON.stringify(result));
      }
    } catch (e) {
      alert("Sync error: " + e);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 text-gray-800 font-sans p-8">
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Header */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              FinParse
            </h1>
            <p className="text-gray-500 mt-1">Intelligent Financial Report Analysis</p>
          </div>
          <div className="text-right">
            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold uppercase">Beta v0.1</span>
          </div>
        </header>

        {/* Template Section */}
        <section>
          <TemplateEditor onSelect={setSelectedTemplate} />
        </section>

        {/* Main Interface */}
        <section className="transition-all duration-500">
          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center bg-white/50 backdrop-blur rounded-3xl border border-white/20 shadow-lg">
              <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4" />
              <p className="text-blue-600 font-medium animate-pulse">Analyzing Financial Documents...</p>
            </div>
          ) : !data ? (
            <FileUploader onFileSelect={handleFileUpload} />
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-10 duration-500">
              <div className="flex justify-between items-center mb-4">
                <button
                  onClick={() => setData(null)}
                  className="text-gray-400 hover:text-gray-600 text-sm flex items-center gap-1"
                >
                  ← Upload Another
                </button>
              </div>
              <DataPreview data={data} onSync={handleSync} isSyncing={syncing} />
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
