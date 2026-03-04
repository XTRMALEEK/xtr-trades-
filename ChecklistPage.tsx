
import React, { useState, useRef } from 'react';
import { PlaybookStrategy } from '../types';
import { useStickyState } from '../hooks/useStickyState';

interface PlaybookPageProps {
    strategies: PlaybookStrategy[];
    setStrategies: (strategies: PlaybookStrategy[]) => void;
    userId?: string | null;
}

const PlaybookPage: React.FC<PlaybookPageProps> = ({ strategies, setStrategies, userId }) => {
    const [expandedId, setExpandedId] = useStickyState<string | null>(null, 'playbook_expanded', userId);
    const [isEditing, setIsEditing] = useState(false);
    const [editStrategy, setEditStrategy] = useState<PlaybookStrategy | null>(null);
    
    // Refs for file inputs
    const importInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    const handleCreateNew = () => {
        const newStrategy: PlaybookStrategy = {
            id: Date.now().toString(),
            title: 'New Strategy',
            description: '',
            rules: { entry: '', exit: '', risk: '', invalidation: '' },
            lastUpdated: new Date().toISOString(),
            checklist: [],
            tags: []
        };
        setEditStrategy(newStrategy);
        setIsEditing(true);
    };

    const handleEdit = (strategy: PlaybookStrategy) => {
        setEditStrategy({ ...strategy });
        setIsEditing(true);
    };

    const handleDelete = (id: string) => {
        if (window.confirm("Are you sure you want to delete this strategy? This action cannot be undone.")) {
            const updatedStrategies = strategies.filter(s => s.id !== id);
            setStrategies(updatedStrategies);
            if (expandedId === id) {
                setExpandedId(null);
            }
        }
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editStrategy) return;

        const updatedStrategy = { ...editStrategy, lastUpdated: new Date().toISOString() };
        
        if (strategies.find(s => s.id === updatedStrategy.id)) {
            // Update existing
            setStrategies(strategies.map(s => s.id === updatedStrategy.id ? updatedStrategy : s));
        } else {
            // Add new
            setStrategies([...strategies, updatedStrategy]);
        }
        
        setIsEditing(false);
        setEditStrategy(null);
        setExpandedId(updatedStrategy.id);
    };

    const toggleExpand = (id: string) => {
        setExpandedId(prev => prev === id ? null : id);
    };

    // --- Import / Export Logic ---
    const handleExport = () => {
        if (strategies.length === 0) {
            alert("No strategies to export.");
            return;
        }
        const dataStr = JSON.stringify(strategies, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `xtr_playbook_export_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleImportClick = () => {
        importInputRef.current?.click();
    };

    const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const content = event.target?.result as string;
                const parsed = JSON.parse(content);
                
                if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id && parsed[0].title) {
                    if (window.confirm(`Found ${parsed.length} strategies. Import and replace current playbook?`)) {
                        setStrategies(parsed);
                    }
                } else {
                    alert("Invalid playbook file format.");
                }
            } catch (err) {
                console.error(err);
                alert("Failed to read file.");
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset
    };

    // --- Image Upload Logic ---
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !editStrategy) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            setEditStrategy({
                ...editStrategy,
                image: event.target?.result as string
            });
        };
        reader.readAsDataURL(file);
    };

    const removeImage = () => {
        if (editStrategy) {
            setEditStrategy({ ...editStrategy, image: undefined });
        }
    };

    // Render Edit Modal (Fullscreen)
    if (isEditing && editStrategy) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                <div className="glass w-full h-full md:max-w-4xl md:h-auto md:max-h-[90vh] flex flex-col bg-white dark:bg-[#111] overflow-hidden md:rounded-3xl">
                    <div className="p-6 border-b border-gray-200 dark:border-white/10 flex justify-between items-center bg-white dark:bg-[#111] sticky top-0 z-10">
                        <h2 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight">
                            {strategies.find(s => s.id === editStrategy.id) ? 'Edit Strategy' : 'Create Strategy'}
                        </h2>
                        <button onClick={() => setIsEditing(false)} className="text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">✕</button>
                    </div>
                    
                    <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar text-gray-900 dark:text-white">
                        
                        {/* Title & Description */}
                        <div className="space-y-6">
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-2 tracking-widest">Strategy Title</label>
                                <input 
                                    type="text" 
                                    value={editStrategy.title} 
                                    onChange={e => setEditStrategy({...editStrategy, title: e.target.value})}
                                    className="glass-input w-full p-4 font-bold text-xl text-gray-900 dark:text-white bg-gray-50 dark:bg-black/20 rounded-2xl"
                                    placeholder="e.g. Bull Flag Continuation"
                                    required
                                />
                            </div>
                            
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-2 tracking-widest">Core Concept / Description</label>
                                <textarea 
                                    value={editStrategy.description} 
                                    onChange={e => setEditStrategy({...editStrategy, description: e.target.value})}
                                    className="glass-input w-full p-4 h-32 text-base text-gray-900 dark:text-white bg-gray-50 dark:bg-black/20 rounded-2xl leading-relaxed"
                                    placeholder="Explain the logic behind this setup..."
                                />
                            </div>
                        </div>

                        {/* Image Section */}
                        <div className="p-6 rounded-2xl bg-gray-50 dark:bg-white/5 border-2 border-dashed border-gray-200 dark:border-white/10">
                            <label className="block text-xs font-bold uppercase text-gray-500 mb-4 tracking-widest">Strategy Diagram / Setup Example</label>
                            
                            {editStrategy.image ? (
                                <div className="relative group rounded-xl overflow-hidden shadow-lg">
                                    <img src={editStrategy.image} alt="Strategy" className="w-full h-64 object-cover" />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                        <button 
                                            type="button"
                                            onClick={() => imageInputRef.current?.click()} 
                                            className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-bold text-sm backdrop-blur-md"
                                        >
                                            Change
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={removeImage} 
                                            className="px-4 py-2 bg-red-500/80 hover:bg-red-500 text-white rounded-lg font-bold text-sm backdrop-blur-md"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div 
                                    onClick={() => imageInputRef.current?.click()}
                                    className="h-32 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 dark:hover:bg-white/5 transition-colors rounded-xl"
                                >
                                    <svg className="w-8 h-8 text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                    <span className="text-sm font-bold text-gray-500">Click to upload image</span>
                                </div>
                            )}
                            <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                        </div>

                        {/* Rules Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {[
                                { label: 'Entry Criteria', key: 'entry', color: 'green' },
                                { label: 'Invalidation / Stop', key: 'invalidation', color: 'red' },
                                { label: 'Profit Targets / Exit', key: 'exit', color: 'blue' },
                                { label: 'Risk Parameters', key: 'risk', color: 'orange' }
                            ].map((field) => (
                                <div key={field.key}>
                                    <label className={`block text-xs font-bold uppercase text-${field.color}-600 dark:text-${field.color}-400 mb-2 tracking-widest`}>{field.label}</label>
                                    <textarea 
                                        value={(editStrategy.rules as any)[field.key]} 
                                        onChange={e => setEditStrategy({...editStrategy, rules: {...editStrategy.rules, [field.key]: e.target.value}})}
                                        className={`glass-input w-full p-4 h-40 border-${field.color}-500/30 focus:border-${field.color}-500 text-base text-gray-900 dark:text-white bg-${field.color}-50/50 dark:bg-${field.color}-900/10 rounded-2xl resize-none`}
                                        placeholder={`Define ${field.label.toLowerCase()}...`}
                                    />
                                </div>
                            ))}
                        </div>
                    </form>

                    <div className="p-6 border-t border-gray-200 dark:border-white/10 flex justify-end gap-4 bg-gray-50 dark:bg-white/5 sticky bottom-0 z-10">
                        <button onClick={() => setIsEditing(false)} className="px-6 py-3 rounded-xl font-bold text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">Cancel</button>
                        <button onClick={handleSave} className="bg-accent-600 hover:bg-accent-500 text-white px-8 py-3 rounded-xl font-black uppercase tracking-widest shadow-lg transition-transform hover:scale-105">Save Strategy</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto pb-20 animate-fade-in h-full flex flex-col px-4 md:px-0">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
                <h1 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tighter">STRATEGY PLAYBOOK</h1>
                
                <div className="flex gap-3 w-full md:w-auto">
                    <button 
                        onClick={handleImportClick}
                        className="flex-1 md:flex-none glass-button px-4 py-3 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-white/10"
                        title="Import JSON"
                    >
                        Import
                    </button>
                    <button 
                        onClick={handleExport}
                        className="flex-1 md:flex-none glass-button px-4 py-3 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-white/10"
                        title="Export JSON"
                    >
                        Export
                    </button>
                    <button 
                        onClick={handleCreateNew}
                        className="flex-1 md:flex-none glass-button px-6 py-3 bg-accent-600 text-white shadow-lg hover:bg-accent-500 hover:scale-105 transition-transform"
                    >
                        + NEW PLAY
                    </button>
                    
                    {/* Hidden Inputs */}
                    <input ref={importInputRef} type="file" accept=".json" onChange={handleImportFile} className="hidden" />
                </div>
            </div>

            <div className="space-y-6">
                {strategies.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-32 bg-gray-50 dark:bg-white/5 rounded-[2.5rem] border-2 border-dashed border-gray-300 dark:border-white/10">
                        <svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                        <p className="text-gray-500 font-bold uppercase tracking-widest">No Strategies Defined</p>
                        <button onClick={handleCreateNew} className="mt-4 text-accent-600 font-bold text-sm hover:underline">Create your first strategy</button>
                    </div>
                )}
                
                {strategies.map(strat => {
                    const isExpanded = expandedId === strat.id;
                    
                    return (
                        <div 
                            key={strat.id} 
                            className={`glass-card overflow-hidden transition-all duration-500 ${
                                isExpanded 
                                ? 'bg-white shadow-2xl border-accent-500 ring-1 ring-accent-500/50 dark:bg-[#151515] rounded-[2rem]' 
                                : 'bg-white/60 hover:bg-white border-transparent hover:border-gray-200 dark:bg-white/5 dark:hover:bg-white/10 cursor-pointer rounded-2xl'
                            }`}
                        >
                            {/* Header Section (Always Visible) */}
                            <div 
                                onClick={() => toggleExpand(strat.id)}
                                className="p-6 md:p-8 flex justify-between items-center cursor-pointer group"
                            >
                                <div>
                                    <h3 className={`text-2xl font-black uppercase tracking-tight mb-2 transition-colors ${isExpanded ? 'text-accent-600 dark:text-accent-400' : 'text-gray-900 dark:text-white'}`}>{strat.title}</h3>
                                    {!isExpanded && <p className="text-sm text-gray-500 dark:text-gray-400 font-medium line-clamp-1">{strat.description || 'No description provided.'}</p>}
                                </div>
                                <div className="flex items-center gap-4">
                                    {strat.tags?.map(t => <span key={t} className="hidden md:inline-block px-3 py-1 rounded-lg bg-gray-100 dark:bg-white/5 text-[10px] uppercase font-bold text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/5">{t}</span>)}
                                    <div className={`p-2 rounded-full transition-all duration-300 ${isExpanded ? 'bg-accent-100 dark:bg-accent-900/30 text-accent-600' : 'bg-transparent text-gray-400 group-hover:bg-gray-100 dark:group-hover:bg-white/10'}`}>
                                        <svg className={`w-6 h-6 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                    </div>
                                </div>
                            </div>

                            {/* Expanded Details Section */}
                            {isExpanded && (
                                <div className="border-t border-gray-100 dark:border-white/5 p-6 md:p-10 animate-fade-in bg-gray-50/30 dark:bg-black/20">
                                    
                                    {/* Edit Controls */}
                                    <div className="flex justify-end gap-2 mb-6">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); handleEdit(strat); }}
                                            className="px-4 py-2 bg-white hover:bg-gray-50 dark:bg-white/5 dark:hover:bg-white/10 rounded-xl text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-white transition-colors border border-gray-200 dark:border-white/10 shadow-sm flex items-center gap-2"
                                        >
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                            Edit
                                        </button>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); handleDelete(strat.id); }}
                                            className="px-4 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-500 rounded-xl transition-colors border border-red-100 dark:border-red-500/20 shadow-sm flex items-center gap-2"
                                        >
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                            Delete
                                        </button>
                                    </div>

                                    {/* Description & Image */}
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-10">
                                        <div>
                                            <h4 className="text-xs font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Concept</h4>
                                            <p className="text-lg text-gray-800 dark:text-gray-200 leading-8 font-medium whitespace-pre-wrap">
                                                {strat.description}
                                            </p>
                                        </div>
                                        {strat.image && (
                                            <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-black/20">
                                                <img src={strat.image} alt="Strategy Diagram" className="w-full h-full object-cover max-h-[300px]" />
                                            </div>
                                        )}
                                    </div>

                                    {/* Rules Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="glass p-6 rounded-3xl bg-green-50/50 dark:bg-green-900/10 border-green-500/20">
                                            <h4 className="text-green-700 dark:text-green-400 font-black uppercase text-xs tracking-[0.2em] mb-3">Entry Criteria</h4>
                                            <p className="text-base text-gray-800 dark:text-gray-200 whitespace-pre-line leading-7">{strat.rules.entry || 'No entry rules defined.'}</p>
                                        </div>
                                        <div className="glass p-6 rounded-3xl bg-red-50/50 dark:bg-red-900/10 border-red-500/20">
                                            <h4 className="text-red-700 dark:text-red-400 font-black uppercase text-xs tracking-[0.2em] mb-3">Invalidation</h4>
                                            <p className="text-base text-gray-800 dark:text-gray-200 whitespace-pre-line leading-7">{strat.rules.invalidation || 'No invalidation rules defined.'}</p>
                                        </div>
                                        <div className="glass p-6 rounded-3xl bg-blue-50/50 dark:bg-blue-900/10 border-blue-500/20">
                                            <h4 className="text-blue-700 dark:text-blue-400 font-black uppercase text-xs tracking-[0.2em] mb-3">Exit Strategy</h4>
                                            <p className="text-base text-gray-800 dark:text-gray-200 whitespace-pre-line leading-7">{strat.rules.exit || 'No exit rules defined.'}</p>
                                        </div>
                                        <div className="glass p-6 rounded-3xl bg-orange-50/50 dark:bg-orange-900/10 border-orange-500/20">
                                            <h4 className="text-orange-700 dark:text-orange-400 font-black uppercase text-xs tracking-[0.2em] mb-3">Risk Rules</h4>
                                            <p className="text-base text-gray-800 dark:text-gray-200 whitespace-pre-line leading-7">{strat.rules.risk || 'No risk rules defined.'}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-8 pt-6 border-t border-gray-200 dark:border-white/5 text-right">
                                        <span className="text-[10px] text-gray-400 font-mono uppercase tracking-widest">Last Updated: {new Date(strat.lastUpdated).toLocaleString()}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default PlaybookPage;
