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

    // Create Template State
    const [isCreating, setIsCreating] = useState(false);
    const [newTemplateName, setNewTemplateName] = useState("");

    // New Field State
    const [newField, setNewField] = useState<TemplateField>({ key: "", label: "", type: "currency", unit: "", description: "" });
    const [editingFieldIndex, setEditingFieldIndex] = useState<number | null>(null);

    // Excel Paste State
    const [pasteText, setPasteText] = useState("");
    const [showPasteArea, setShowPasteArea] = useState(false);
    const [parsedPreview, setParsedPreview] = useState<TemplateField[]>([]);
    const [isParsing, setIsParsing] = useState(false);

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
        setIsCreating(false);
    };

    const handleCreateTemplate = async () => {
        if (!newTemplateName.trim()) return;

        try {
            const newTemplate: Template = {
                name: newTemplateName,
                fields: []
            };

            const res = await fetch('http://localhost:8000/api/templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTemplate)
            });
            const created = await res.json();

            setTemplates([...templates, created]);
            setSelectedId(created.id);
            onSelect(created.id);
            setNewTemplateName("");
            setIsCreating(false);
            setIsEditing(true); // Automatically switch to edit mode for the new template
        } catch (e) {
            alert("Failed to create template");
        }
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

    const parseExcelHeaders = async (text: string): Promise<TemplateField[]> => {
        if (!text.trim()) return [];

        // Split by tabs or newlines
        const headers = text.split(/[\t\n]+/).filter(h => h.trim());

        // First pass: Generate initial fields
        const initialFieldsPromises = headers.map(async header => {
            const trimmed = header.trim();

            // Extract unit from parentheses like "营业收入(百万)" or "资产负债率(%)"
            const unitMatch = trimmed.match(/[（(]([^)）]+)[)）]/);
            let unit = "";
            let label = trimmed;

            if (unitMatch) {
                const extracted = unitMatch[1];
                label = trimmed.replace(/[（(][^)）]+[)）]/, '').trim();

                // Map common unit patterns
                if (extracted.includes('%') || extracted === '百分比') {
                    unit = "%";
                } else if (extracted.includes('亿') || extracted.toLowerCase().includes('billion')) {
                    unit = "亿";
                } else if (extracted.includes('百万') || extracted.toLowerCase().includes('million')) {
                    unit = "百万";
                } else if (extracted.includes('万') || extracted === '万元') {
                    unit = "万";
                } else if (extracted.includes('千')) {
                    unit = "千";
                }
            }

            // Detect type based on keywords
            let type = "currency"; // default
            const lowerLabel = label.toLowerCase();

            if (label.includes('率') || label.includes('比例') || label.includes('数') || label.includes('量') || label.includes('次') ||
                lowerLabel.includes('ratio') || lowerLabel.includes('percentage') || unit === '%' ||
                lowerLabel.includes('count') || lowerLabel.includes('number') || lowerLabel.includes('volume') ||
                lowerLabel.includes('quantity') || lowerLabel.includes('users') || lowerLabel.includes('orders') || lowerLabel.includes('customers')) {
                type = "number";
            } else if (label.includes('日期') || label.includes('时间') ||
                lowerLabel.includes('date') || lowerLabel.includes('time')) {
                type = "date";
            } else if (label.includes('名称') || label.includes('说明') || label.includes('备注') ||
                lowerLabel.includes('name') || lowerLabel.includes('description') ||
                lowerLabel.includes('note')) {
                type = "string";
            } else if (label.includes('金额') || label.includes('收入') || label.includes('支出') ||
                label.includes('资产') || label.includes('负债') || label.includes('利润') ||
                lowerLabel.includes('revenue') || lowerLabel.includes('income') ||
                lowerLabel.includes('asset') || lowerLabel.includes('liability') ||
                lowerLabel.includes('profit')) {
                type = "currency";
            }

            // Generate English JSON key from Chinese label
            let key = '';

            // Extended Chinese to English mappings
            const translations: { [key: string]: string } = {
                '营业收入': 'operating_revenue',
                '总收入': 'total_revenue',
                '主营业务收入': 'main_business_revenue',
                '其他业务收入': 'other_business_revenue',
                '营业': 'operating',
                '收入': 'revenue',
                '净利润': 'net_profit',
                '利润总额': 'total_profit',
                '利润': 'profit',
                '毛利润': 'gross_profit',
                '归母净利润': 'net_profit_attributable_to_parent',
                '扣非净利润': 'deducted_non_net_profit',
                '总资产': 'total_assets',
                '流动资产': 'current_assets',
                '非流动资产': 'non_current_assets',
                '资产': 'assets',
                '总负债': 'total_liabilities',
                '流动负债': 'current_liabilities',
                '非流动负债': 'non_current_liabilities',
                '负债': 'liabilities',
                '所有者权益': 'owners_equity',
                '股东权益': 'shareholders_equity',
                '权益': 'equity',
                '实收资本': 'paid_in_capital',
                '资本公积': 'capital_reserve',
                '盈余公积': 'surplus_reserve',
                '未分配利润': 'undistributed_profit',
                '资产负债率': 'debt_to_asset_ratio',
                '流动比率': 'current_ratio',
                '速动比率': 'quick_ratio',
                '净资产收益率': 'roe',
                '总资产收益率': 'roa',
                '毛利率': 'gross_margin',
                '净利率': 'net_margin',
                '现金流': 'cash_flow',
                '经营活动现金流': 'operating_cash_flow',
                '经营现金流': 'operating_cash_flow',
                '投资活动现金流': 'investing_cash_flow',
                '投资现金流': 'investing_cash_flow',
                '筹资活动现金流': 'financing_cash_flow',
                '筹资现金流': 'financing_cash_flow',
                '现金及现金等价物': 'cash_and_equivalents',
                '应收账款': 'accounts_receivable',
                '应付账款': 'accounts_payable',
                '预收账款': 'advance_receipts',
                '预付账款': 'prepayments',
                '存货': 'inventory',
                '固定资产': 'fixed_assets',
                '无形资产': 'intangible_assets',
                '在建工程': 'construction_in_progress',
                '短期借款': 'short_term_borrowings',
                '长期借款': 'long_term_borrowings',
                '营业成本': 'operating_cost',
                '销售费用': 'selling_expense',
                '管理费用': 'administrative_expense',
                '财务费用': 'financial_expense',
                '研发费用': 'rd_expense',
                '税金及附加': 'taxes_and_surcharges',
                '所得税费用': 'income_tax_expense',
                '所得税': 'income_tax',
                '每股收益': 'earnings_per_share',
                '基本每股收益': 'basic_earnings_per_share',
                '稀释每股收益': 'diluted_earnings_per_share',
                '报告期': 'reporting_period',
                '截止日期': 'closing_date',
                '单位': 'unit',
                '币种': 'currency'
            };

            // Try to find exact match or partial match
            const cleanLabel = label.replace(/[()（）]/g, '').trim();

            if (translations[cleanLabel]) {
                key = translations[cleanLabel];
            } else {
                // Try to find partial matches - prefer longer matches first
                let bestMatch = '';
                let bestMatchLen = 0;

                for (const [chinese, english] of Object.entries(translations)) {
                    if (cleanLabel.includes(chinese) && chinese.length > bestMatchLen) {
                        bestMatch = english;
                        bestMatchLen = chinese.length;
                        key = cleanLabel.replace(chinese, english);
                    }
                }

                if (bestMatch && !key) {
                    key = bestMatch; // Fallback
                }

                if (!key) {
                    // Start of Change: Use backend translation for unknown fields
                    if (!/^[a-zA-Z0-9_\s]+$/.test(cleanLabel)) {
                        try {
                            const res = await fetch('http://localhost:8000/api/translate', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ text: cleanLabel })
                            });
                            if (res.ok) {
                                const data = await res.json();
                                key = data.key;
                            }
                        } catch (e) {
                            console.error("Translation failed", e);
                        }
                    }
                    // End of Change

                    if (!key) {
                        // If already English-like, use as-is
                        if (/^[a-zA-Z0-9_\s]+$/.test(cleanLabel)) {
                            key = cleanLabel;
                        } else {
                            key = 'field_' + Math.random().toString(36).substring(2, 6);
                        }
                    }
                }
            }

            // Cleanup key
            key = key
                .replace(/[\s-]+/g, '_')
                .replace(/[^a-zA-Z0-9_]/g, '')
                .toLowerCase()
                .replace(/^_+|_+$/g, '');

            return {
                key: key || 'field',
                label,
                type,
                unit: unit || undefined
            };
        });

        const initialFields = await Promise.all(initialFieldsPromises);

        // Second pass: Deduplicate keys
        const seenKeys = new Map<string, number>();
        const finalFields = initialFields.map(field => {
            let uniqueKey = field.key;
            if (seenKeys.has(uniqueKey)) {
                const count = seenKeys.get(uniqueKey)! + 1;
                seenKeys.set(uniqueKey, count);
                uniqueKey = `${uniqueKey}_${count}`;
            } else {
                seenKeys.set(uniqueKey, 1);
            }
            return { ...field, key: uniqueKey };
        });

        return finalFields;
    };

    const handlePasteImport = async () => {
        if (!currentTemplate) return;

        setIsParsing(true);
        try {
            const parsedFields = await parseExcelHeaders(pasteText);
            if (parsedFields.length === 0) {
                alert('No valid headers found');
                return;
            }

            // Show preview instead of directly importing
            setParsedPreview(parsedFields);
        } finally {
            setIsParsing(false);
        }
    };

    const handleConfirmImport = () => {
        if (!currentTemplate) return;

        const updatedTemplate = {
            ...currentTemplate,
            fields: [...currentTemplate.fields, ...parsedPreview]
        };

        updateTemplate(updatedTemplate);
        setPasteText("");
        setShowPasteArea(false);
        setParsedPreview([]);
    };

    const handleCancelPreview = () => {
        setParsedPreview([]);
    };

    const handleUpdatePreviewField = (index: number, field: TemplateField) => {
        const updated = [...parsedPreview];
        updated[index] = field;
        setParsedPreview(updated);
    };

    const handleDeletePreviewField = (index: number) => {
        const updated = [...parsedPreview];
        updated.splice(index, 1);
        setParsedPreview(updated);
    };

    const handleDeleteTemplate = async (templateId: string) => {
        const template = templates.find(t => t.id === templateId);
        if (!template) return;

        if (!confirm(`Are you sure you want to delete "${template.name}"?`)) {
            return;
        }

        try {
            await fetch(`http://localhost:8000/api/templates/${templateId}`, {
                method: 'DELETE'
            });

            // Remove from local state
            const newTemplates = templates.filter(t => t.id !== templateId);
            setTemplates(newTemplates);

            // If deleted template was selected, select the first available template
            if (selectedId === templateId && newTemplates.length > 0) {
                const newSelectedId = newTemplates[0].id || 'default';
                setSelectedId(newSelectedId);
                onSelect(newSelectedId);
            }
        } catch (e) {
            alert('Failed to delete template');
        }
    };


    return (
        <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/20">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                    Extraction Templates
                </h2>
                <div className="flex gap-2">
                    {!isCreating && (
                        <button
                            onClick={() => setIsCreating(true)}
                            className="text-sm font-medium text-green-600 hover:text-green-700 bg-green-50 px-3 py-1 rounded-lg border border-green-200 transition-colors"
                        >
                            + New Template
                        </button>
                    )}
                    <button
                        onClick={() => setIsEditing(!isEditing)}
                        className={`text-sm font-medium px-3 py-1 rounded-lg border transition-colors ${isEditing
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'text-blue-600 hover:text-blue-700 bg-blue-50 border-blue-200'
                            }`}
                    >
                        {isEditing ? "Done Editing" : "Edit Fields"}
                    </button>
                </div>
            </div>

            {isCreating && (
                <div className="mb-4 p-4 bg-green-50 rounded-xl border border-green-100 flex gap-2 items-center">
                    <input
                        className="flex-1 p-2 bg-white rounded-lg text-sm border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-500/20 placeholder:text-green-300"
                        placeholder="Template Name (e.g. Monthly Sales)"
                        value={newTemplateName}
                        onChange={(e) => setNewTemplateName(e.target.value)}
                        autoFocus
                    />
                    <button
                        onClick={handleCreateTemplate}
                        disabled={!newTemplateName.trim()}
                        className="px-4 py-2 bg-green-600 text-white text-sm font-bold rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Create
                    </button>
                    <button
                        onClick={() => { setIsCreating(false); setNewTemplateName(""); }}
                        className="px-4 py-2 bg-gray-200 text-gray-600 text-sm font-bold rounded-lg hover:bg-gray-300"
                    >
                        Cancel
                    </button>
                </div>
            )}

            <div className="flex gap-2 overflow-x-auto pb-4 custom-scrollbar">
                {templates.map(t => (
                    <div key={t.id} className="relative group">
                        <button
                            onClick={() => handleSelect(t.id || "default")}
                            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap
              ${selectedId === t.id
                                    ? 'bg-gradient-to-r from-blue-500 to-violet-500 text-white shadow-lg shadow-blue-500/30'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                        >
                            {t.name}
                        </button>
                        {isEditing && t.id !== 'default' && t.id !== 'bank_std' && (
                            <button
                                onClick={(e) => { e.stopPropagation(); handleDeleteTemplate(t.id || ''); }}
                                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                                title="Delete template"
                            >
                                ×
                            </button>
                        )}
                    </div>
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
                                    onClick={(e) => { e.stopPropagation(); handleDeleteField(idx); }}
                                    className="ml-2 text-red-400 hover:text-red-600 p-0.5 rounded-full hover:bg-red-50"
                                >
                                    ×
                                </button>
                            )}
                        </div>
                    ))}
                    {currentTemplate?.fields.length === 0 && (
                        <div className="text-sm text-gray-400 italic p-2">No fields configured. add one below!</div>
                    )}
                </div>

                {isEditing && (
                    <div className="mt-6 pt-4 border-t border-gray-200">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-xs font-semibold uppercase text-gray-400">
                                {editingFieldIndex !== null ? "Edit Field" : "Add Fields"}
                            </h4>
                            <button
                                onClick={() => setShowPasteArea(!showPasteArea)}
                                className="text-xs font-medium text-purple-600 hover:text-purple-700 bg-purple-50 px-2 py-1 rounded border border-purple-200 transition-colors"
                            >
                                {showPasteArea ? "✕ Close Paste" : "📋 Paste Excel Headers"}
                            </button>
                        </div>

                        {showPasteArea && (
                            <div className="mb-4 p-4 bg-purple-50 rounded-xl border border-purple-100">
                                <label className="text-xs text-purple-600 font-semibold mb-2 block">
                                    Paste Excel Headers (Tab or Line Separated)
                                </label>
                                <textarea
                                    className="w-full p-3 bg-white rounded-lg text-sm border border-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 font-mono min-h-[80px]"
                                    placeholder="Example:&#10;营业收入(百万)&#9;净利润(万元)&#9;资产负债率(%)&#9;总资产"
                                    value={pasteText}
                                    onChange={(e) => setPasteText(e.target.value)}
                                />
                                <div className="flex gap-2 mt-2">
                                    <button
                                        onClick={handlePasteImport}
                                        disabled={!pasteText.trim() || isParsing}
                                        className="px-4 py-2 bg-purple-600 text-white text-sm font-bold rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                    >
                                        {isParsing ? (
                                            <>
                                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Parsing...
                                            </>
                                        ) : "Parse Headers"}
                                    </button>
                                    <button
                                        onClick={() => { setPasteText(""); setShowPasteArea(false); }}
                                        className="px-4 py-2 bg-gray-200 text-gray-600 text-sm font-bold rounded-lg hover:bg-gray-300"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}

                        {parsedPreview.length > 0 && (
                            <div className="mb-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                                <h4 className="text-sm font-semibold text-blue-700 mb-3">Preview Parsed Fields ({parsedPreview.length})</h4>
                                <div className="space-y-2 max-h-96 overflow-y-auto">
                                    {parsedPreview.map((field, idx) => (
                                        <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded border border-blue-200">
                                            <input
                                                className="col-span-3 p-1 text-xs border border-gray-200 rounded"
                                                placeholder="Label"
                                                value={field.label}
                                                onChange={(e) => handleUpdatePreviewField(idx, { ...field, label: e.target.value })}
                                            />
                                            <input
                                                className="col-span-3 p-1 text-xs border border-gray-200 rounded font-mono"
                                                placeholder="key"
                                                value={field.key}
                                                onChange={(e) => handleUpdatePreviewField(idx, { ...field, key: e.target.value })}
                                            />
                                            <select
                                                className="col-span-2 p-1 text-xs border border-gray-200 rounded"
                                                value={field.type}
                                                onChange={(e) => handleUpdatePreviewField(idx, { ...field, type: e.target.value })}
                                            >
                                                <option value="currency">Currency</option>
                                                <option value="number">Number</option>
                                                <option value="string">String</option>
                                                <option value="date">Date</option>
                                            </select>
                                            <select
                                                className="col-span-2 p-1 text-xs border border-gray-200 rounded"
                                                value={field.unit || ""}
                                                onChange={(e) => handleUpdatePreviewField(idx, { ...field, unit: e.target.value })}
                                            >
                                                <option value="">-</option>
                                                <option value="%">%</option>
                                                <option value="千">千</option>
                                                <option value="万">万</option>
                                                <option value="百万">百万</option>
                                                <option value="亿">亿</option>
                                            </select>
                                            <button
                                                onClick={() => handleDeletePreviewField(idx)}
                                                className="col-span-2 p-1 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2 mt-3">
                                    <button
                                        onClick={handleConfirmImport}
                                        className="px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700"
                                    >
                                        Import {parsedPreview.length} Fields
                                    </button>
                                    <button
                                        onClick={handleCancelPreview}
                                        className="px-4 py-2 bg-gray-200 text-gray-600 text-sm font-bold rounded-lg hover:bg-gray-300"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}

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
