
import React from 'react';
import { ChecklistItem, PlaybookStrategy } from '../types';
import PreTradeChecklist from '../components/PreTradeChecklist';

const ChecklistPage: React.FC<{ 
    items: ChecklistItem[]; 
    setItems: (items: ChecklistItem[]) => void; 
    strategies: PlaybookStrategy[]; 
    setStrategies: (strategies: PlaybookStrategy[]) => void;
    activeStrategyId: string; 
    onStrategyChange: (id: string) => void; 
    onLogTrade: (data: any) => void;
}> = (props) => {

    const handleDeleteStrategy = () => {
        if (props.activeStrategyId === 'general') {
            alert("Cannot delete the General Protocol.");
            return;
        }
        
        if (window.confirm("Are you sure you want to delete this specific protocol from your list? This will remove it from the dropdown.")) {
            // Remove the strategy from the strategies list
            const updatedStrategies = props.strategies.filter(s => s.id !== props.activeStrategyId);
            props.setStrategies(updatedStrategies);
            
            // Switch back to General
            props.onStrategyChange('general');
        }
    };

    return (
        <div className="max-w-5xl mx-auto pb-20 animate-fade-in">
            <div className="glass-panel p-8 bg-white/60 dark:bg-black/60 border border-white/20 dark:border-white/10 mb-8 flex flex-col md:flex-row justify-between items-center gap-4 shadow-lg">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tighter mb-1">EXECUTION CHECKLIST</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase tracking-widest">Discipline = Freedom</p>
                </div>
                <div className="w-full md:w-auto flex items-end gap-2">
                    <div className="w-64">
                        <label className="block text-[10px] font-bold text-accent-600 dark:text-accent-500 uppercase mb-1 tracking-widest">Active Protocol</label>
                        <select 
                            value={props.activeStrategyId || 'general'} 
                            onChange={(e) => props.onStrategyChange(e.target.value)}
                            className="glass-input w-full px-4 py-2 font-bold text-gray-900 dark:text-white uppercase text-sm bg-white dark:bg-black/50"
                        >
                            <option value="general">GENERAL PROTOCOL</option>
                            {props.strategies.map((s: any) => <option key={s.id} value={s.id}>{s.title}</option>)}
                        </select>
                    </div>
                    {props.activeStrategyId !== 'general' && (
                        <button 
                            onClick={handleDeleteStrategy}
                            className="p-2.5 bg-red-100 hover:bg-red-200 dark:bg-red-500/10 dark:hover:bg-red-500/30 text-red-600 dark:text-red-500 rounded-xl transition-colors border border-red-200 dark:border-red-500/20 mb-0.5"
                            title="Delete Protocol"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                    )}
                </div>
            </div>

            <PreTradeChecklist 
                items={props.items}
                setItems={props.setItems}
                onLogTrade={props.onLogTrade}
            />
        </div>
    );
};

export default ChecklistPage;
