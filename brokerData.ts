
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Trade, Account, TradeStatus, Theme } from '../types';
import TradeList from '../components/TradeList';
import { calculatePnl } from '../utils/tradeCalculations';
import { ResponsiveContainer, BarChart, Bar, Cell, Tooltip, XAxis, YAxis } from 'recharts';
import { useStickyState } from '../hooks/useStickyState';

interface DailyJournalPageProps {
    trades: Trade[];
    account: Account;
    dailyNotes: Record<string, string>;
    onSaveNote: (date: string, note: string) => void;
    onSelectTrade: (trade: Trade) => void;
    onSaveTrade: (tradeData: Omit<Trade, 'id'>, id?: string) => void;
    symbols: string[];
    strategies: string[];
    hasApiKey: boolean;
    currentChecklistGrade?: string;
    activeChecklistStrategy?: string;
    onOpenTradePanel: (trade?: Trade, initialData?: any) => void;
    onDeleteTrade?: (id: string) => void;
    theme: Theme;
    defaultDisplayUnit?: 'currency' | 'percent';
    userId?: string | null;
    selectedAccountId?: string | null;
    displayUnit: 'currency' | 'percent';
    onDisplayUnitChange: (unit: 'currency' | 'percent') => void;
}

const DailyJournalPage: React.FC<DailyJournalPageProps> = ({ 
    trades, account, dailyNotes, onSaveNote, onSelectTrade,
    onSaveTrade, symbols, strategies, hasApiKey, currentChecklistGrade, activeChecklistStrategy, onOpenTradePanel, onDeleteTrade, theme, defaultDisplayUnit, userId, selectedAccountId,
    displayUnit, onDisplayUnitChange
}) => {
    // FIX: Correctly initialize with local date YYYY-MM-DD instead of UTC to ensure today's trades show up immediately
    const getLocalISODate = () => {
        const d = new Date();
        const offset = d.getTimezoneOffset();
        const local = new Date(d.getTime() - (offset*60*1000));
        return local.toISOString().split('T')[0];
    };

    const [selectedDate, setSelectedDate] = useStickyState(getLocalISODate(), 'ui_journal_selectedDate', userId, selectedAccountId);
    const [noteContent, setNoteContent] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    // Removed local useStickyState for displayUnit, using prop instead
    
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const saveTimeoutRef = useRef<number | null>(null);
    const lastSavedContent = useRef<string>('');

    // Sync state with props only when selectedDate changes to prevent overwrite while typing
    useEffect(() => {
        const saved = dailyNotes[selectedDate] || '';
        setNoteContent(saved);
        lastSavedContent.current = saved;
    }, [selectedDate, dailyNotes]);

    const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newNote = e.target.value;
        setNoteContent(newNote);
        setIsSaving(true);
        
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }

        saveTimeoutRef.current = window.setTimeout(() => {
            if (newNote !== lastSavedContent.current) {
                onSaveNote(selectedDate, newNote);
                lastSavedContent.current = newNote;
            }
            setIsSaving(false);
        }, 1000);
    };

    const handleDateChange = (days: number) => {
        const date = new Date(selectedDate);
        date.setDate(date.getDate() + days);
        setSelectedDate(date.toISOString().split('T')[0]);
    };
    
    // Fixed Thread Logic
    const handleAddLog = () => {
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        // Ensure double newline if content exists, or just start fresh
        const separator = noteContent.trim().length > 0 ? '\n\n' : '';
        const newLogEntry = `${separator}── [${timeString}] ──\n`;
        
        const updatedContent = noteContent + newLogEntry;
        
        // 1. Update Local State immediately for UI
        setNoteContent(updatedContent);
        
        // 2. Trigger Persist immediately
        onSaveNote(selectedDate, updatedContent);
        lastSavedContent.current = updatedContent;
        
        // 3. Focus and Scroll
        setTimeout(() => {
            if (textareaRef.current) {
                textareaRef.current.focus();
                textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
            }
        }, 50);
    };

    const todaysTrades = useMemo(() => {
        // Filter trades by the selected local date string (YYYY-MM-DD)
        return trades.filter(t => t.entryDate.startsWith(selectedDate)).sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());
    }, [trades, selectedDate]);

    // Daily Metrics Calculation
    const metrics = useMemo(() => {
        const closedTrades = todaysTrades.filter(t => t.status === TradeStatus.Closed);
        const totalPnl = closedTrades.reduce((sum, t) => sum + calculatePnl(t), 0);
        const wins = closedTrades.filter(t => calculatePnl(t) > 0);
        const losses = closedTrades.filter(t => calculatePnl(t) < 0);
        const winRate = closedTrades.length > 0 ? (wins.length / closedTrades.length) * 100 : 0;
        const profitFactor = Math.abs(losses.reduce((s, t) => s + calculatePnl(t), 0)) > 0 
            ? wins.reduce((s, t) => s + calculatePnl(t), 0) / Math.abs(losses.reduce((s, t) => s + calculatePnl(t), 0)) 
            : (wins.length > 0 ? 999 : 0);
        const totalCommissions = todaysTrades.reduce((sum, t) => sum + (t.commission || 0), 0);
        const bestTrade = wins.length > 0 ? Math.max(...wins.map(t => calculatePnl(t))) : 0;

        return { totalPnl, tradeCount: todaysTrades.length, closedCount: closedTrades.length, winRate, profitFactor, totalCommissions, bestTrade };
    }, [todaysTrades]);

    const chartData = useMemo(() => {
        return todaysTrades
            .filter(t => t.status === TradeStatus.Closed)
            .map((t, i) => {
                const pnl = calculatePnl(t);
                return { name: `T${i+1}`, pnl: displayUnit === 'percent' ? (pnl / account.size) * 100 : pnl, rawPnl: pnl };
            }).reverse();
    }, [todaysTrades, displayUnit, account.size]);

    const MetricCard: React.FC<{ label: string; value: string; color?: string; sub?: string }> = ({ label, value, color, sub }) => (
        <div className="glass-card p-4 flex flex-col items-center justify-center text-center bg-white dark:bg-surface hover:scale-105 transition-transform duration-300">
            <span className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 mb-1">{label}</span>
            <span className={`text-2xl font-black ${color || 'text-gray-900 dark:text-white'}`}>{value}</span>
            {sub && <span className="text-[10px] text-gray-400 mt-1">{sub}</span>}
        </div>
    );

    const formatValue = (val: number | undefined | null) => {
        if (val === undefined || val === null || isNaN(val)) return displayUnit === 'percent' ? '0.00%' : '$0.00';
        return displayUnit === 'percent' ? `${(val / account.size * 100).toFixed(2)}%` : val.toLocaleString('en-US', { style: 'currency', currency: account.currency });
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-fade-in-up pb-20">
            {/* Header / Date Navigation */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 glass-card p-6 bg-white dark:bg-surface shadow-sm rounded-4xl">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Daily Journal</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Review performance & psychology.</p>
                </div>
                
                <div className="flex items-center gap-4 bg-gray-100 dark:bg-white/10 p-2 rounded-2xl">
                    <button onClick={() => handleDateChange(-1)} className="p-2 hover:bg-white dark:hover:bg-white/10 rounded-xl transition-colors">
                        <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    <input 
                        type="date" 
                        value={selectedDate} 
                        onChange={(e) => setSelectedDate(e.target.value)} 
                        className="bg-transparent border-none text-lg font-bold text-gray-800 dark:text-white focus:ring-0 text-center font-sans"
                    />
                    <button onClick={() => handleDateChange(1)} className="p-2 hover:bg-white dark:hover:bg-white/10 rounded-xl transition-colors">
                        <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                    </button>
                    <button onClick={() => setSelectedDate(getLocalISODate())} className="text-xs font-bold uppercase bg-accent-600 text-white px-3 py-1.5 rounded-xl ml-2 hover:bg-accent-700 shadow-lg">
                        Today
                    </button>
                </div>
            </div>

            {/* Actions Bar */}
            <div className="flex flex-wrap justify-end gap-3 animate-fade-in delay-100">
                <div className="flex bg-gray-200 dark:bg-white/10 rounded-xl p-1">
                    <button onClick={() => onDisplayUnitChange('currency')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${displayUnit === 'currency' ? 'bg-white text-gray-900 shadow dark:bg-gray-600 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>$</button>
                    <button onClick={() => onDisplayUnitChange('percent')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${displayUnit === 'percent' ? 'bg-white text-gray-900 shadow dark:bg-gray-600 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>%</button>
                </div>
                <button 
                    onClick={() => {
                        handleAddLog();
                        // Smooth scroll to bottom after adding log
                        setTimeout(() => {
                            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
                        }, 100);
                    }}
                    className="glass-button bg-gray-200 dark:bg-white/10 hover:bg-gray-300 dark:hover:bg-white/20 text-gray-800 dark:text-gray-200 px-5 py-2 text-sm font-bold flex items-center gap-2 rounded-2xl"
                >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    Add Thread
                </button>
                <button 
                    onClick={() => onOpenTradePanel(undefined, { entryDate: selectedDate })}
                    className="glass-button px-5 py-2 text-sm font-bold flex items-center gap-2 rounded-2xl bg-accent-600 text-white hover:bg-accent-700 shadow-lg shadow-accent-500/30 border-none"
                >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Log Trade
                </button>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 animate-fade-in delay-200">
                <MetricCard label="Net P/L" value={formatValue(metrics.totalPnl)} color={metrics.totalPnl >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'} />
                <MetricCard label="Win Rate" value={`${metrics.winRate.toFixed(1)}%`} sub={`${metrics.closedCount} Closed`} />
                <MetricCard label="Profit Factor" value={metrics.profitFactor.toFixed(2)} />
                <MetricCard label="Trades" value={metrics.tradeCount.toString()} />
                <MetricCard label="Commissions" value={formatValue(metrics.totalCommissions)} color="text-red-500" />
                <MetricCard label="Best Trade" value={formatValue(metrics.bestTrade)} color="text-green-600 dark:text-green-400" />
            </div>

            {/* Main Content Area: Charts & Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in delay-300">
                {/* Intraday PnL Chart */}
                <div className="glass-card p-6 bg-white dark:bg-surface rounded-4xl h-[400px] flex flex-col">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 uppercase tracking-wider">Intraday Performance</h3>
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <Tooltip 
                                    cursor={{fill: 'transparent'}}
                                    contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)' }}
                                    formatter={(val: number, name: string, props: any) => displayUnit === 'percent' ? `${val.toFixed(2)}%` : (props.payload.rawPnl !== undefined && props.payload.rawPnl !== null ? props.payload.rawPnl.toLocaleString('en-US', { style: 'currency', currency: account.currency }) : '$0')}
                                />
                                <Bar dataKey="pnl" radius={[4, 4, 4, 4]}>
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Trade List */}
                <div className="glass-card flex flex-col h-[400px] bg-white dark:bg-surface rounded-4xl overflow-hidden relative">
                    <div className="p-4 border-b border-gray-100 dark:border-white/5 flex-shrink-0">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white uppercase tracking-wider">Executions</h3>
                    </div>
                    <div className="flex-1 overflow-y-scroll custom-scrollbar p-2 min-h-0">
                        <TradeList trades={todaysTrades} onSelectTrade={onSelectTrade} currency={account.currency} timeZone={account.timeZone} onDeleteTrade={onDeleteTrade} theme={theme} displayUnit={displayUnit} accountSize={account.size} />
                    </div>
                </div>
            </div>

            {/* --- NEW DEDICATED LOG THREAD SECTION --- */}
            <div className="animate-fade-in delay-500">
                <div className="glass-card p-8 bg-white dark:bg-surface min-h-[800px] flex flex-col rounded-4xl border border-white/20 relative shadow-2xl">
                    <div className="flex justify-between items-center mb-6 flex-shrink-0 border-b border-gray-200 dark:border-white/10 pb-4">
                        <div className="flex items-center gap-4">
                            <div className="w-3 h-3 rounded-full bg-accent-500 animate-pulse"></div>
                            <h3 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight">Session Log Thread</h3>
                        </div>
                        {isSaving && <span className="text-xs text-accent-500 font-bold uppercase tracking-widest animate-pulse">Saving Changes...</span>}
                    </div>
                    
                    <div className="flex-1 relative min-h-0">
                        <textarea
                            ref={textareaRef}
                            value={noteContent}
                            onChange={handleNoteChange}
                            placeholder="Start your trading session log here. Add thoughts, market conditions, and feelings..."
                            className="absolute inset-0 w-full h-full bg-transparent border-none text-base md:text-lg leading-relaxed text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-0 resize-none custom-scrollbar p-2 font-mono"
                            style={{ overflowY: 'scroll', maxHeight: '100%' }}
                        />
                    </div>
                    
                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10 flex justify-between items-center text-xs text-gray-400 font-bold uppercase tracking-widest">
                        <span>Markdown Supported</span>
                        <span>{noteContent.length} Characters</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DailyJournalPage;
