
import React, { useState } from 'react';
import { ChecklistItem } from '../types';

interface PreTradeChecklistProps {
    items: ChecklistItem[];
    setItems: (items: ChecklistItem[]) => void;
    onLogTrade: (data: { summary: string, grade: string, snapshot: ChecklistItem[] }) => void;
}

const PreTradeChecklist: React.FC<PreTradeChecklistProps> = ({ items, setItems, onLogTrade }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [newItemText, setNewItemText] = useState('');

    const toggleCheck = (id: string) => {
        setItems(items.map(item => 
            item.id === id ? { ...item, isChecked: !item.isChecked } : item
        ));
    };

    const toggleMandatory = (id: string) => {
        setItems(items.map(item => 
            item.id === id ? { ...item, isMandatory: !item.isMandatory } : item
        ));
    };

    const deleteItem = (id: string) => {
        if (window.confirm("Are you sure you want to delete this rule?")) {
            setItems(items.filter(i => i.id !== id));
        }
    };

    const addItem = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newItemText.trim()) return;
        const newItem: ChecklistItem = {
            id: Date.now().toString(),
            text: newItemText,
            category: 'Strategy',
            isChecked: false,
            isMandatory: false
        };
        setItems([...items, newItem]);
        setNewItemText('');
    };

    const resetChecklist = () => {
        if (window.confirm("Reset all checks for a new trade?")) {
            setItems(items.map(item => ({ ...item, isChecked: false })));
        }
    };

    // Evaluation Logic
    const totalItems = items.length;
    const checkedItems = items.filter(i => i.isChecked).length;
    const percentage = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;
    
    const nonNegotiables = items.filter(i => i.isMandatory);
    const failedNonNegotiables = nonNegotiables.filter(i => !i.isChecked);
    const passedNonNegotiables = nonNegotiables.filter(i => i.isChecked);
    const isCriticalFailure = failedNonNegotiables.length > 0;

    let grade = 'N/A';
    let gradeColor = 'from-gray-500 to-gray-700';
    let statusText = 'PENDING';
    let description = 'Complete your checklist to see the grade.';
    let liquidColor = 'rgba(150, 160, 170, 0.2)';
    let borderColor = 'border-white/20';

    if (totalItems > 0) {
        if (isCriticalFailure) {
            grade = 'NO GO';
            gradeColor = 'from-red-600 to-red-900';
            statusText = 'CRITICAL RULES MISSED';
            description = `${failedNonNegotiables.length} Critical Rule${failedNonNegotiables.length > 1 ? 's' : ''} not met. Trade is invalid.`;
            liquidColor = 'rgba(220, 38, 38, 0.4)';
            borderColor = 'border-red-500/50';
        } else {
            // Grading Scale
            if (percentage >= 75) {
                grade = 'A+';
                gradeColor = 'from-emerald-400 to-emerald-700';
                statusText = 'PRIME SETUP';
                description = 'High probability setup. Full size permitted.';
                liquidColor = 'rgba(16, 185, 129, 0.3)';
                borderColor = 'border-emerald-500/30';
            } else if (percentage >= 55) {
                grade = 'B+';
                gradeColor = 'from-blue-400 to-blue-700';
                statusText = 'VALID SETUP';
                description = 'Good setup. Standard risk management applies.';
                liquidColor = 'rgba(59, 130, 246, 0.3)';
                borderColor = 'border-blue-500/30';
            } else if (percentage >= 10) {
                grade = 'C+';
                gradeColor = 'from-amber-400 to-amber-700';
                statusText = 'WEAK SETUP';
                description = 'Low probability. Capital preservation recommended.';
                liquidColor = 'rgba(245, 158, 11, 0.3)';
                borderColor = 'border-amber-500/50';
            } else {
                grade = 'WAIT';
                statusText = 'NO SETUP';
                description = 'Not enough confluence to justify risk.';
            }
        }
    }

    const handleLogTrade = () => {
        const timestamp = new Date().toLocaleTimeString();
        
        // Generate a detailed text audit of the checklist
        const summaryLines = [
            `--- PRE-TRADE CHECKLIST EXECUTION ---`,
            `Time: ${timestamp}`,
            `Execution Grade: ${grade} (${percentage}%)`,
            `Setup Status: ${statusText}`,
            ``,
            `[ RULES AUDIT ]`,
            ...items.map(i => `${i.isChecked ? '✅ [PASS]' : '❌ [FAIL]'} ${i.text} ${i.isMandatory ? '(MANDATORY)' : ''}`)
        ];
        
        if (failedNonNegotiables.length > 0) {
            summaryLines.push(``);
            summaryLines.push(`!!! WARNING: CRITICAL FAILURES !!!`);
            failedNonNegotiables.forEach(i => summaryLines.push(`- ${i.text}`));
        }

        const summary = summaryLines.join('\n');
        
        // Pass a deep copy of items to freeze the state in an object
        onLogTrade({
            summary: summary,
            grade: grade,
            snapshot: JSON.parse(JSON.stringify(items))
        });
    };

    return (
        <div className="max-w-3xl mx-auto space-y-8 relative">
            
            {/* Mode Toggle */}
            <div className="absolute top-0 right-0 z-20">
                <button 
                    onClick={() => setIsEditing(!isEditing)}
                    className={`text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors ${isEditing ? 'bg-accent-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500'}`}
                >
                    {isEditing ? 'Done Editing' : 'Edit Strategy'}
                </button>
            </div>

            {/* Liquid Glass Grade Card */}
            <div className={`relative overflow-hidden rounded-3xl shadow-2xl border bg-white/10 backdrop-blur-xl text-center p-10 transition-all duration-500 ${borderColor}`}>
                
                {/* Liquid Background Effect */}
                <div 
                    className="absolute inset-0 z-0 transition-colors duration-700"
                    style={{ 
                        background: `radial-gradient(circle at 50% 50%, ${liquidColor}, transparent 70%)`,
                        filter: 'blur(40px)'
                    }}
                />
                
                <div className="relative z-10 flex flex-col items-center">
                    <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-gray-500 dark:text-gray-300 mb-4">Strategy Evaluator</h2>
                    
                    <div className={`text-9xl font-black text-transparent bg-clip-text bg-gradient-to-br ${gradeColor} drop-shadow-sm mb-2 transition-all duration-500`}>
                        {grade}
                    </div>
                    
                    <div className={`text-2xl font-bold uppercase tracking-widest mb-3 ${isCriticalFailure || grade === 'C+' ? 'text-red-500 animate-pulse' : 'text-gray-800 dark:text-white'}`}>
                        {statusText}
                    </div>
                    
                    {/* Warning Box for C+ or Critical Failure */}
                    {(isCriticalFailure || (percentage >= 10 && percentage < 55 && !isCriticalFailure)) && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-4 max-w-md">
                            <div className="flex items-center justify-center gap-2 text-red-600 dark:text-red-400 font-bold text-sm uppercase">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                                <span>Warning: Sub-optimal Setup</span>
                            </div>
                        </div>
                    )}

                    <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto font-medium text-sm leading-relaxed">
                        {description}
                    </p>

                    {/* Percentage Pill */}
                    <div className="mt-6 bg-white/20 dark:bg-black/20 backdrop-blur-md px-4 py-1 rounded-full border border-white/10 shadow-inner">
                        <span className="text-sm font-mono font-bold text-gray-700 dark:text-gray-200">
                            {percentage}% Score
                        </span>
                    </div>
                    
                    {/* Log Trade Button */}
                    {!isEditing && totalItems > 0 && !isCriticalFailure && grade !== 'WAIT' && (
                        <button 
                            onClick={handleLogTrade}
                            className="mt-8 glass-button bg-white dark:bg-white/10 hover:bg-gray-100 dark:hover:bg-white/20 text-gray-900 dark:text-white border border-gray-200 dark:border-white/20 font-bold py-3 px-8 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            Log Trade with this Setup
                        </button>
                    )}
                </div>
            </div>

            {/* Checklist Items */}
            <div className="space-y-6">
                {/* Critical Section */}
                <div className="glass-panel p-1 bg-white/40 dark:bg-black/20 border-l-4 border-l-red-500 overflow-hidden">
                    <div className="px-4 py-2 bg-red-500/5 border-b border-red-500/10 flex justify-between items-center">
                        <h3 className="font-bold text-red-600 dark:text-red-400 text-sm uppercase tracking-wider">Critical Non-Negotiables</h3>
                        <span className="text-xs font-mono text-gray-500">{passedNonNegotiables.length}/{nonNegotiables.length} Met</span>
                    </div>
                    <div className="divide-y divide-gray-200/50 dark:divide-gray-700/50">
                        {nonNegotiables.length === 0 && <div className="p-4 text-gray-400 text-sm italic">No critical rules defined. Add some in Edit Mode.</div>}
                        {nonNegotiables.map(item => (
                            <div 
                                key={item.id} 
                                onClick={() => !isEditing && toggleCheck(item.id)}
                                className={`flex items-center gap-4 p-4 transition-all duration-200 ${!item.isChecked ? 'bg-red-500/5' : 'bg-green-500/5'} ${!isEditing ? 'cursor-pointer hover:bg-white/50 dark:hover:bg-white/5' : ''}`}
                            >
                                <div className={`w-6 h-6 flex-shrink-0 rounded-md border-2 flex items-center justify-center transition-all ${item.isChecked ? 'bg-green-500 border-green-500' : 'border-red-400 bg-white dark:bg-black/20'}`}>
                                    {item.isChecked && <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                                    {!item.isChecked && <span className="text-red-500 font-bold text-xs">!</span>}
                                </div>
                                <div className="flex-1">
                                    <p className={`font-bold text-sm ${item.isChecked ? 'text-gray-500 dark:text-gray-400 line-through decoration-2 decoration-green-500/50' : 'text-gray-900 dark:text-red-200'}`}>
                                        {item.text}
                                    </p>
                                </div>
                                {isEditing && (
                                    <div className="flex gap-2">
                                        <button onClick={(e) => { e.stopPropagation(); toggleMandatory(item.id); }} className="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300">Demote</button>
                                        <button onClick={(e) => { e.stopPropagation(); deleteItem(item.id); }} className="text-xs text-red-500 hover:bg-red-100 p-1 rounded">✕</button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* General Section */}
                <div className="glass-panel p-1 bg-white/40 dark:bg-black/20 border-l-4 border-l-blue-500 overflow-hidden">
                    <div className="px-4 py-2 bg-blue-500/5 border-b border-blue-500/10">
                        <h3 className="font-bold text-blue-600 dark:text-blue-400 text-sm uppercase tracking-wider">Confluence Factors</h3>
                    </div>
                    <div className="divide-y divide-gray-200/50 dark:divide-gray-700/50">
                        {items.filter(i => !i.isMandatory).length === 0 && <div className="p-4 text-gray-400 text-sm italic">No standard rules defined.</div>}
                        {items.filter(i => !i.isMandatory).map(item => (
                            <div 
                                key={item.id} 
                                onClick={() => !isEditing && toggleCheck(item.id)}
                                className={`flex items-center gap-4 p-4 transition-all duration-200 ${!isEditing ? 'cursor-pointer hover:bg-white/50 dark:hover:bg-white/5' : ''}`}
                            >
                                <div className={`w-6 h-6 flex-shrink-0 rounded-full border-2 flex items-center justify-center transition-all ${item.isChecked ? 'bg-blue-500 border-blue-500' : 'border-gray-300 dark:border-gray-600'}`}>
                                    {item.isChecked && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                                </div>
                                <div className="flex-1">
                                    <p className={`font-medium text-sm ${item.isChecked ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-700 dark:text-gray-200'}`}>
                                        {item.text}
                                    </p>
                                </div>
                                {isEditing && (
                                    <div className="flex gap-2">
                                        <button onClick={(e) => { e.stopPropagation(); toggleMandatory(item.id); }} className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded hover:bg-red-200">Make Critical</button>
                                        <button onClick={(e) => { e.stopPropagation(); deleteItem(item.id); }} className="text-xs text-red-500 hover:bg-red-100 p-1 rounded">✕</button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Edit Mode / Add Item */}
            {isEditing && (
                <div className="glass-panel p-6 bg-gray-100 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-600 animate-fade-in">
                    <h3 className="font-bold text-gray-900 dark:text-white mb-3">Add New Rule</h3>
                    <form onSubmit={addItem} className="flex gap-3">
                        <input 
                            type="text" 
                            value={newItemText} 
                            onChange={e => setNewItemText(e.target.value)} 
                            placeholder="Type a new rule..." 
                            className="flex-1 glass-input p-3 rounded-xl"
                        />
                        <button type="submit" className="bg-gray-900 dark:bg-white text-white dark:text-black font-bold rounded-xl px-6 hover:opacity-90 transition-opacity">
                            Add
                        </button>
                    </form>
                    <p className="text-xs text-gray-500 mt-3">Use the controls next to items above to toggle Critical status or delete them.</p>
                </div>
            )}

            {!isEditing && (
                <div className="flex justify-center pt-6">
                    <button onClick={resetChecklist} className="px-6 py-2 text-sm font-semibold text-gray-500 hover:text-gray-800 dark:hover:text-white bg-gray-100 dark:bg-white/5 rounded-full transition-colors">
                        Reset Checklist
                    </button>
                </div>
            )}
        </div>
    );
};

export default PreTradeChecklist;
