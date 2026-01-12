"use client";
import React, { useState, useEffect } from 'react';

interface TemplateField {
    key: string;
    label: string;
    type: string;
    unit?: string;
    description?: string;
}

interface Template {
    id?: string;
    name: string;
    fields: TemplateField[];
}

export default function TemplateEditor({ onSelect }: { onSelect: (id: string) => void }) {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [selectedId, setSelectedId] = useState<string>("default");
    const [isEditing, setIsEditing] = useState(false);

    // New Field State
    const [newField, setNewField] = useState<TemplateField>({ key: "", label: "", type: "currency", unit: "", description: "" });
    const [editingFieldIndex, setEditingFieldIndex] = useState<number | null>(null);

    useEffect(() => {
        fetchTemplates();
    }, []);

    const fetchTemplates = () => {
        fetch('http://localhost:8000/api/templates')
            .then(res => res.json())
            .then(data => {
                setTemplates(data);
                if (data.length > 0 && !selectedId) setSelectedId(data[0].id || "default");
            });
    };

    const currentTemplate = templates.find(t => t.id === selectedId);

    const handleSelect = (id: string) => {
        setSelectedId(id);
        onSelect(id);
        setIsEditing(false);
    };

    const handleSaveField = () => {
        if (!newField.key || !newField.label) return;
        if (!currentTemplate) return;

        let updatedFields = [...currentTemplate.fields];
        if (editingFieldIndex !== null) {
            updatedFields[editingFieldIndex] = newField;
        } else {
            updatedFields.push(newField);
        }

        const updatedTemplate = {
            ...currentTemplate,
            fields: updatedFields
        };

        updateTemplate(updatedTemplate);
        setNewField({ key: "", label: "", type: "currency", unit: "", description: "" });
        setEditingFieldIndex(null);
    };

    const handleEditField = (field: TemplateField, idx: number) => {
        setNewField(field);
        setEditingFieldIndex(idx);
    };

    const handleDeleteField = (idx: number) => {
        if (!currentTemplate) return;
        const updatedFields = [...currentTemplate.fields];
        updatedFields.splice(idx, 1);

        const updatedTemplate = { ...currentTemplate, fields: updatedFields };
        updateTemplate(updatedTemplate);
    };

    const updateTemplate = async (template: Template) => {
        try {
            await fetch(`http://localhost:8000/api/templates/${template.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(template)
            });

            // Optimistic update locally
            setTemplates(prev => prev.map(t => t.id === template.id ? template : t));
        } catch (e) {
            alert("Failed to save template");
        }
    };

    return (
        <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/20">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                    Extraction Templates
                </h2>
                <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                    {isEditing ? "Done" : "Edit Fields"}
                </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-4 custom-scrollbar">
                {templates.map(t => (
                    <button
                        key={t.id}
                        onClick={() => handleSelect(t.id || "default")}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap
              ${selectedId === t.id
                                ? 'bg-gradient-to-r from-blue-500 to-violet-500 text-white shadow-lg shadow-blue-500/30'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    >
                        {t.name}
                    </button>
                ))}
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded-xl transition-all">
                <h3 className="text-xs font-semibold uppercase text-gray-400 mb-3 tracking-wider flex justify-between">
                    <span>Configured Fields</span>
                    {isEditing && <span className="text-blue-500">Editing Mode Active</span>}
                </h3>

                <div className="flex flex-wrap gap-2">
                    {currentTemplate?.fields.map((field, idx) => (
                        <div
                            key={`${field.key}-${idx}`}
                            onClick={() => isEditing && handleEditField(field, idx)}
                            className={`group relative px-3 py-1 bg-white border rounded-lg text-sm text-gray-600 shadow-sm flex items-center gap-2 transition-colors cursor-pointer
                                ${editingFieldIndex === idx
                                    ? 'border-blue-500 ring-2 ring-blue-500/20'
                                    : 'border-gray-200 hover:border-blue-300'
                                }`}
                        >
                            <div className="flex flex-col">
                                <span className="font-medium text-gray-800">
                                    {field.label}
                                    {field.unit && <span className="ml-1 text-xs text-gray-500 font-normal">({field.unit})</span>}
                                </span>
                                <span className="text-[10px] text-gray-400 font-mono">{field.key}</span>
                            </div>
                            {isEditing && (
                                <button
                                    onClick={() => handleDeleteField(idx)}
                                    className="ml-2 text-red-400 hover:text-red-600 p-0.5 rounded-full hover:bg-red-50"
                                >
                                    ×
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                {isEditing && (
                    <div className="mt-6 pt-4 border-t border-gray-200">
                        <h4 className="text-xs font-semibold uppercase text-gray-400 mb-3">
                            {editingFieldIndex !== null ? "Edit Field" : "Add New Field"}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
                            <div className="md:col-span-3">
                                <label className="text-xs text-gray-400 mb-1 block">Display Label</label>
                                <input
                                    placeholder="e.g. Total Revenue"
                                    className="w-full p-2 bg-white rounded-lg text-sm border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                    value={newField.label}
                                    onChange={(e) => setNewField({ ...newField, label: e.target.value })}
                                />
                            </div>
                            <div className="md:col-span-3">
                                <label className="text-xs text-gray-400 mb-1 block">JSON Key</label>
                                <input
                                    placeholder="e.g. total_revenue"
                                    className="w-full p-2 bg-white rounded-lg text-sm border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none font-mono"
                                    value={newField.key}
                                    onChange={(e) => setNewField({ ...newField, key: e.target.value })}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="text-xs text-gray-400 mb-1 block">Type</label>
                                <select
                                    className="w-full p-2 bg-white rounded-lg text-sm border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                    value={newField.type}
                                    onChange={(e) => setNewField({ ...newField, type: e.target.value })}
                                >
                                    <option value="currency">Currency</option>
                                    <option value="number">Number</option>
                                    <option value="string">String</option>
                                    <option value="date">Date</option>
                                </select>
                            </div>
                            <div className="md:col-span-1">
                                <label className="text-xs text-gray-400 mb-1 block">Unit</label>
                                <select
                                    className="w-full p-2 bg-white rounded-lg text-sm border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                    value={newField.unit || ""}
                                    onChange={(e) => setNewField({ ...newField, unit: e.target.value })}
                                >
                                    <option value="">-</option>
                                    <option value="%">%</option>
                                    <option value="千">千</option>
                                    <option value="万">万</option>
                                    <option value="百万">百万</option>
                                    <option value="亿">亿</option>
                                </select>
                            </div>
                            <div className="md:col-span-2 flex gap-2">
                                <button
                                    onClick={handleSaveField}
                                    disabled={!newField.key || !newField.label}
                                    className="flex-1 p-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    {editingFieldIndex !== null ? "Save" : "Add"}
                                </button>
                                {editingFieldIndex !== null && (
                                    <button
                                        onClick={() => {
                                            setEditingFieldIndex(null);
                                            setNewField({ key: "", label: "", type: "currency", unit: "", description: "" });
                                        }}
                                        className="p-2 bg-gray-200 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
