
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Trade, TradeDirection, AssetType, TradeStatus, ChecklistItem, PartialExit, PlaybookStrategy } from '../types';
import { parseTradeScreenshot } from '../utils/aiUtils';
import { calculatePnl } from '../utils/tradeCalculations';
import { DEFAULT_CHECKLIST_ITEMS } from '../utils/checklistDefaults';

interface TradeEntryFormProps {
  onSubmitTrade: (trade: Omit<Trade, 'id'|'pnl'>, id?: string) => void;
  symbols: string[];
  strategies: string[];
  playbookStrategies?: PlaybookStrategy[];
  defaultChecklistItems?: ChecklistItem[];
  tradeToEdit?: Trade | null;
  onCancelEdit: () => void;
  hasApiKey: boolean;
  defaultCommission?: number;
  defaultQuantity?: number;
  defaultAssetType?: AssetType;
  initialDate?: string;
  initialData?: any; 
  onDelete?: () => void;
  accountBalance?: number; // Added for % risk calc
}

const SectionHeader: React.FC<{ title: string; icon?: React.ReactNode }> = ({ title, icon }) => (
    <div className="flex items-center gap-2 mb-4 opacity-50">
        {icon && <span className="text-sm">{icon}</span>}
        <h3 className="text-xs font-bold uppercase tracking-[0.2em]">{title}</h3>
        <div className="h-px bg-current flex-1 opacity-20"></div>
    </div>
);

const TradeEntryForm: React.FC<TradeEntryFormProps> = ({ 
    onSubmitTrade, strategies, playbookStrategies = [], defaultChecklistItems = [], tradeToEdit, onCancelEdit, hasApiKey, 
    defaultCommission, defaultQuantity, defaultAssetType, initialDate, initialData, onDelete, accountBalance = 0
}) => {
    const DRAFT_KEY = 'xtr_draft_v7'; // Bumped version
    const scrollRef = useRef<HTMLDivElement>(null);
    
    // Initial State Setup
    const getInitialFormState = () => {
        const now = new Date();
        const localNowISO = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);

        return {
            entryDate: initialDate ? `${initialDate}T${now.toTimeString().slice(0,5)}` : localNowISO,
            exitDate: '',
            ticker: '',
            assetType: defaultAssetType || AssetType.Stock,
            direction: TradeDirection.Long,
            quantity: defaultQuantity?.toString() || '',
            status: TradeStatus.Open, // Default to Open for logic flow
            entryPrice: '',
            exitPrice: '',
            stopLoss: '',
            takeProfit: '',
            commission: defaultCommission?.toString() || '0',
            risk: '', 
            rewardToRiskRatio: '',
            netPnl: '',
            strategy: strategies[0] || '',
            tradeSetup: '',
            entryReason: '',
            exitReason: '',
            notes: initialData?.notes || '',
            tags: '',
            screenshot: null as string | null,
            confidence: '3',
            mood: 'Calm',
            timeframe: '5m',
            marketCondition: 'Trending',
            checklistSnapshot: (initialData?.checklistSnapshot as ChecklistItem[]) || [] as ChecklistItem[],
            grade: initialData?.grade || '',
            partials: [] as PartialExit[],
            outcomeType: 'Break Even',
        }
    };

    const [formState, setFormState] = useState(() => {
        if (tradeToEdit) {
            const pnl = calculatePnl(tradeToEdit);
            return {
                ...getInitialFormState(),
                ...tradeToEdit,
                entryDate: tradeToEdit.entryDate ? new Date(tradeToEdit.entryDate).toISOString().slice(0, 16) : '',
                exitDate: tradeToEdit.exitDate ? new Date(tradeToEdit.exitDate).toISOString().slice(0, 16) : '',
                quantity: tradeToEdit.quantity?.toString() || '',
                entryPrice: tradeToEdit.entryPrice?.toString() || '',
                exitPrice: tradeToEdit.exitPrice?.toString() || '',
                stopLoss: tradeToEdit.stopLoss?.toString() || '',
                takeProfit: tradeToEdit.takeProfit?.toString() || '',
                commission: tradeToEdit.commission?.toString() || '0',
                risk: tradeToEdit.risk?.toString() || '',
                rewardToRiskRatio: tradeToEdit.rewardToRiskRatio?.toString() || '',
                netPnl: pnl ? pnl.toString() : '',
                confidence: tradeToEdit.confidence?.toString() || '3',
                partials: tradeToEdit.partials || [],
            };
        }
        try {
            const draft = localStorage.getItem(DRAFT_KEY);
            if (initialData && Object.keys(initialData).length > 0) {
                return getInitialFormState();
            }
            return draft ? JSON.parse(draft) : getInitialFormState();
        } catch { return getInitialFormState(); }
    });

    const [isScanning, setIsScanning] = useState(false);
    const [activeChecklist, setActiveChecklist] = useState<ChecklistItem[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const screenshotInputRef = useRef<HTMLInputElement>(null);
    
    // Derived State for Calculations
    const [projectedMetrics, setProjectedMetrics] = useState({ riskAmt: 0, rewardAmt: 0, rr: 0, riskPercent: 0 });
    const [tagInput, setTagInput] = useState('');

    // --- SYNCHRONIZED CALCULATIONS ---
    useEffect(() => {
        const entry = parseFloat(formState.entryPrice);
        const sl = parseFloat(formState.stopLoss);
        const tp = parseFloat(formState.takeProfit);
        const qty = parseFloat(formState.quantity);
        const direction = formState.direction;

        if (!isNaN(entry) && !isNaN(qty) && qty > 0) {
            let multiplier = 1;
            if (formState.assetType === AssetType.Forex) multiplier = 100000;
            // Add other multipliers if needed (e.g. Futures)

            let risk = 0;
            let reward = 0;
            let rr = 0;

            // Risk Calculation
            if (!isNaN(sl)) {
                const priceDiff = direction === TradeDirection.Long ? entry - sl : sl - entry;
                // If priceDiff is negative, it means SL is on the wrong side (profit side), effectively 0 risk for calculation or negative risk (bad input)
                risk = Math.max(0, priceDiff) * qty * multiplier;
            }

            // Reward Calculation
            if (!isNaN(tp)) {
                const priceDiff = direction === TradeDirection.Long ? tp - entry : entry - tp;
                reward = Math.max(0, priceDiff) * qty * multiplier;
            }

            // R:R
            if (risk > 0) {
                rr = reward / risk;
            }

            const riskPercent = accountBalance > 0 ? (risk / accountBalance) * 100 : 0;

            setProjectedMetrics({ 
                riskAmt: risk, 
                rewardAmt: reward, 
                rr, 
                riskPercent 
            });
        } else {
            setProjectedMetrics({ riskAmt: 0, rewardAmt: 0, rr: 0, riskPercent: 0 });
        }
    }, [formState.entryPrice, formState.stopLoss, formState.takeProfit, formState.quantity, formState.assetType, formState.direction, accountBalance]);

    // --- Checklist Sync ---
    useEffect(() => {
        if (initialData?.checklistSnapshot && activeChecklist.length === 0) {
            setActiveChecklist(initialData.checklistSnapshot);
            return;
        }
        let itemsToSet: ChecklistItem[] = [];
        if (tradeToEdit?.checklistSnapshot?.length) {
            itemsToSet = tradeToEdit.checklistSnapshot;
        } else if (!initialData?.checklistSnapshot) {
            const selectedPlaybook = playbookStrategies.find(p => p.title === formState.strategy);
            if (selectedPlaybook?.checklist?.length) {
                itemsToSet = selectedPlaybook.checklist.map(c => ({...c, isChecked: false}));
            } else {
                const defaultItems = defaultChecklistItems.length > 0 ? defaultChecklistItems : DEFAULT_CHECKLIST_ITEMS;
                itemsToSet = defaultItems.map(c => ({...c, isChecked: false}));
            }
        } else { return; }

        itemsToSet.sort((a, b) => {
            if (a.isMandatory === b.isMandatory) return 0;
            return a.isMandatory ? -1 : 1;
        });
        if (itemsToSet.length > 0) setActiveChecklist(itemsToSet);
    }, [formState.strategy, tradeToEdit, playbookStrategies, defaultChecklistItems, initialData]);

    useEffect(() => { if (!tradeToEdit) localStorage.setItem(DRAFT_KEY, JSON.stringify(formState)); }, [formState, tradeToEdit]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !hasApiKey) return;
        setIsScanning(true);
        try {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = async () => {
                setFormState(prev => ({...prev, screenshot: reader.result as string}));
                const base64String = (reader.result as string).split(',')[1];
                const parsedData = await parseTradeScreenshot(base64String, file.type);
                setFormState(prev => ({
                    ...prev,
                    ...parsedData,
                    netPnl: parsedData.netPnl?.toString() || prev.netPnl,
                    quantity: parsedData.quantity?.toString() || prev.quantity,
                    entryPrice: parsedData.entryPrice?.toString() || prev.entryPrice,
                    exitPrice: parsedData.exitPrice?.toString() || prev.exitPrice,
                }));
            };
        } catch (error) { console.error(error); } finally { setIsScanning(false); }
    };

    const handleManualImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => { setFormState(prev => ({ ...prev, screenshot: reader.result as string })); };
            reader.readAsDataURL(file);
        }
    };

    const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const tag = tagInput.trim();
            if (tag) {
                const currentTags = formState.tags ? formState.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
                if (!currentTags.includes(tag)) {
                    const newTags = [...currentTags, tag].join(',');
                    setFormState(prev => ({ ...prev, tags: newTags }));
                }
            }
            setTagInput('');
        }
    };

    const removeTag = (tagToRemove: string) => {
        const currentTags = formState.tags ? formState.tags.split(',').map(t => t.trim()) : [];
        const newTags = currentTags.filter(t => t !== tagToRemove).join(',');
        setFormState(prev => ({ ...prev, tags: newTags }));
    };

    // Grade Calculation
    const calculatedGrade = useMemo(() => {
        if (activeChecklist.length === 0) return { grade: 'N/A' };
        const mandatory = activeChecklist.filter(i => i.isMandatory);
        if (mandatory.some(i => !i.isChecked)) return { grade: 'NO GO' };
        const score = (activeChecklist.filter(i => i.isChecked).length / activeChecklist.length) * 100;
        if (score >= 90) return { grade: 'A+' };
        if (score >= 80) return { grade: 'A' };
        if (score >= 70) return { grade: 'B' };
        if (score >= 60) return { grade: 'C' };
        return { grade: 'D' };
    }, [activeChecklist]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const finalTrade = {
            ...formState,
            quantity: parseFloat(formState.quantity) || 0,
            entryPrice: parseFloat(formState.entryPrice) || 0,
            exitPrice: parseFloat(formState.exitPrice) || undefined,
            stopLoss: parseFloat(formState.stopLoss) || undefined,
            takeProfit: parseFloat(formState.takeProfit) || undefined,
            commission: parseFloat(formState.commission) || 0,
            risk: projectedMetrics.riskAmt || undefined, // Use calculated risk if not manually set (though manual override isn't in UI anymore to keep it synced)
            rewardToRiskRatio: projectedMetrics.rr || undefined,
            confidence: parseInt(formState.confidence),
            checklistSnapshot: activeChecklist,
            grade: calculatedGrade.grade,
        };
        onSubmitTrade(finalTrade, tradeToEdit?.id);
        if (!tradeToEdit) localStorage.removeItem(DRAFT_KEY);
    };

    // Styles
    const inputStyle = "w-full bg-[#F5F5F7] dark:bg-[#151516] border border-transparent focus:border-accent-500 rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-accent-500/20 transition-all font-mono";
    const labelStyle = "block text-[10px] font-black uppercase text-gray-400 dark:text-gray-500 mb-1.5 tracking-widest";

    return (
        <div className="flex flex-col min-h-screen bg-[#F9F9FB] dark:bg-[#000000] relative">
            
            {/* Header */}
            <div className="sticky top-0 z-30 bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-gray-200 dark:border-white/10">
                <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={onCancelEdit} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center text-gray-500 dark:text-white hover:bg-gray-200 dark:hover:bg-white/20 transition-colors">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <h2 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">{tradeToEdit ? 'Edit Log' : 'New Entry'}</h2>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => fileInputRef.current?.click()} 
                            disabled={!hasApiKey || isScanning}
                            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${isScanning ? 'bg-accent-100 text-accent-600' : 'bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-white/20'}`}
                        >
                            {isScanning ? 'AI Analyzing...' : 'Auto-Fill from Image'}
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden"/>
                        
                        <div className="h-6 w-px bg-gray-200 dark:bg-white/10 mx-2"></div>

                        {tradeToEdit && onDelete && (
                            <button type="button" onClick={onDelete} className="text-red-500 hover:text-red-600 text-xs font-bold uppercase tracking-wider px-3">
                                Delete
                            </button>
                        )}
                        <button 
                            type="submit" 
                            onClick={handleSubmit} 
                            className="bg-black dark:bg-white text-white dark:text-black hover:opacity-80 px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest shadow-lg transition-all transform active:scale-95"
                        >
                            Commit
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <div ref={scrollRef} className="max-w-5xl mx-auto p-6 space-y-6">
                    
                    {/* 1. KEY INFO CARD */}
                    <div className="glass-panel p-6 bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-3xl shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="md:col-span-2">
                                <label className={labelStyle}>Ticker Symbol</label>
                                <input 
                                    type="text" 
                                    name="ticker" 
                                    value={formState.ticker} 
                                    onChange={handleChange} 
                                    className="w-full bg-transparent text-4xl md:text-5xl font-black text-gray-900 dark:text-white placeholder-gray-200 dark:placeholder-gray-800 focus:outline-none uppercase tracking-tighter"
                                    placeholder="ABCD"
                                    autoFocus
                                />
                            </div>
                            <div className="md:col-span-2 flex items-end gap-4">
                                <div className="flex-1">
                                    <label className={labelStyle}>Position</label>
                                    <div className="flex bg-[#F5F5F7] dark:bg-[#151516] p-1 rounded-xl">
                                        <button type="button" onClick={() => setFormState(p=>({...p, direction: TradeDirection.Long}))} className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${formState.direction === TradeDirection.Long ? 'bg-green-500 text-white shadow-md' : 'text-gray-400'}`}>Long</button>
                                        <button type="button" onClick={() => setFormState(p=>({...p, direction: TradeDirection.Short}))} className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${formState.direction === TradeDirection.Short ? 'bg-red-500 text-white shadow-md' : 'text-gray-400'}`}>Short</button>
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <label className={labelStyle}>Status</label>
                                    <div className="flex bg-[#F5F5F7] dark:bg-[#151516] p-1 rounded-xl">
                                        <button type="button" onClick={() => setFormState(p=>({...p, status: TradeStatus.Open}))} className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${formState.status === TradeStatus.Open ? 'bg-white dark:bg-white/20 text-black dark:text-white shadow-sm' : 'text-gray-400'}`}>Open</button>
                                        <button type="button" onClick={() => setFormState(p=>({...p, status: TradeStatus.Closed}))} className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${formState.status === TradeStatus.Closed ? 'bg-white dark:bg-white/20 text-black dark:text-white shadow-sm' : 'text-gray-400'}`}>Closed</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 2. PLANNING & EXECUTION (Calculations Sync) */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Inputs */}
                        <div className="lg:col-span-2 glass-panel p-6 bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-3xl shadow-sm">
                            <SectionHeader title="Parameters" icon="⚡" />
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div><label className={labelStyle}>Quantity</label><input type="number" step="any" name="quantity" value={formState.quantity} onChange={handleChange} className={inputStyle} placeholder="0" /></div>
                                <div><label className={labelStyle}>Entry Price</label><input type="number" step="any" name="entryPrice" value={formState.entryPrice} onChange={handleChange} className={inputStyle} placeholder="0.00" /></div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className={labelStyle}>Stop Loss</label><input type="number" step="any" name="stopLoss" value={formState.stopLoss} onChange={handleChange} className={`${inputStyle} text-red-500`} placeholder="0.00" /></div>
                                <div><label className={labelStyle}>Take Profit</label><input type="number" step="any" name="takeProfit" value={formState.takeProfit} onChange={handleChange} className={`${inputStyle} text-green-500`} placeholder="0.00" /></div>
                            </div>
                            
                            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-white/5 grid grid-cols-2 gap-4">
                                <div>
                                    <label className={labelStyle}>Entry Time</label>
                                    <input type="datetime-local" name="entryDate" value={formState.entryDate} onChange={handleChange} className={inputStyle} required />
                                </div>
                                <div>
                                    <label className={labelStyle}>Asset Class</label>
                                    <select name="assetType" value={formState.assetType} onChange={handleChange} className={inputStyle}>
                                        {Object.values(AssetType).map(v => <option key={v} value={v}>{v}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Live Calc Card */}
                        <div className="lg:col-span-1 glass-panel p-6 bg-gray-50 dark:bg-[#151516] border border-gray-200 dark:border-white/5 rounded-3xl shadow-inner flex flex-col justify-center">
                            <div className="space-y-6">
                                <div>
                                    <span className={labelStyle}>Risk Amount</span>
                                    <div className="text-3xl font-black text-red-500 tracking-tighter">-${projectedMetrics.riskAmt !== undefined && projectedMetrics.riskAmt !== null ? projectedMetrics.riskAmt.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '0.00'}</div>
                                    <div className="text-xs font-bold text-gray-400 mt-1">{projectedMetrics.riskPercent !== undefined && projectedMetrics.riskPercent !== null ? projectedMetrics.riskPercent.toFixed(2) : '0.00'}% of Account</div>
                                </div>
                                <div className="h-px bg-gray-200 dark:bg-white/10"></div>
                                <div>
                                    <span className={labelStyle}>Reward Amount</span>
                                    <div className="text-3xl font-black text-green-500 tracking-tighter">+${projectedMetrics.rewardAmt !== undefined && projectedMetrics.rewardAmt !== null ? projectedMetrics.rewardAmt.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '0.00'}</div>
                                </div>
                                <div className="h-px bg-gray-200 dark:bg-white/10"></div>
                                <div className="flex justify-between items-end">
                                    <div>
                                        <span className={labelStyle}>R:R Ratio</span>
                                        <div className={`text-2xl font-black ${projectedMetrics.rr >= 2 ? 'text-accent-600 dark:text-accent-400' : 'text-gray-500'}`}>1 : {projectedMetrics.rr.toFixed(1)}</div>
                                    </div>
                                    <div className={`text-4xl font-black opacity-10 ${projectedMetrics.rr >= 2 ? 'text-green-500' : 'text-gray-500'}`}>R</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 3. OUTCOME (Conditional) */}
                    {formState.status === TradeStatus.Closed && (
                        <div className="glass-panel p-6 bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-3xl shadow-sm animate-fade-in">
                            <SectionHeader title="Realized Outcome" icon="🏁" />
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div><label className={labelStyle}>Exit Price</label><input type="number" step="any" name="exitPrice" value={formState.exitPrice} onChange={handleChange} className={inputStyle} /></div>
                                <div><label className={labelStyle}>Net P&L ($)</label><input type="number" step="any" name="netPnl" value={formState.netPnl} onChange={handleChange} className={`${inputStyle} font-black text-lg`} placeholder="Auto-calc" /></div>
                                <div><label className={labelStyle}>Commission ($)</label><input type="number" step="any" name="commission" value={formState.commission} onChange={handleChange} className={inputStyle} /></div>
                            </div>
                        </div>
                    )}

                    {/* 4. CONTEXT & JOURNAL */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="glass-panel p-6 bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-3xl shadow-sm">
                            <SectionHeader title="Strategy & Context" icon="🧠" />
                            <div className="space-y-4">
                                <div>
                                    <label className={labelStyle}>Strategy</label>
                                    <select name="strategy" value={formState.strategy} onChange={handleChange} className={inputStyle}>
                                        <option value="">Select Strategy...</option>
                                        {strategies.map(s => <option key={s} value={s}>{s}</option>)}
                                        {playbookStrategies.map(s => <option key={s.id} value={s.title}>{s.title}</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className={labelStyle}>Timeframe</label><select name="timeframe" value={formState.timeframe} onChange={handleChange} className={inputStyle}>{['1m', '5m', '15m', '1H', '4H', 'Daily'].map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                                    <div><label className={labelStyle}>Condition</label><select name="marketCondition" value={formState.marketCondition} onChange={handleChange} className={inputStyle}>{['Trending', 'Ranging', 'Choppy', 'Breakout'].map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                                </div>
                                <div>
                                    <label className={labelStyle}>Setup Notes</label>
                                    <textarea name="notes" rows={3} value={formState.notes} onChange={handleChange} className={inputStyle} placeholder="Why this trade? Confluence?" />
                                </div>
                            </div>
                        </div>

                        <div className="glass-panel p-6 bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-3xl shadow-sm flex flex-col">
                            <SectionHeader title="Execution Checklist" icon="✅" />
                            <div className="flex-1 overflow-y-auto max-h-[300px] custom-scrollbar pr-2 space-y-2">
                                {activeChecklist.map(item => (
                                    <label key={item.id} className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${item.isChecked ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-900/30' : 'bg-gray-50 dark:bg-white/5 border-gray-100 dark:border-white/5 hover:border-gray-300'}`}>
                                        <input type="checkbox" checked={item.isChecked} onChange={() => setActiveChecklist(prev => prev.map(i => i.id === item.id ? {...i, isChecked: !i.isChecked} : i))} className="mt-1 w-4 h-4 text-accent-600 rounded border-gray-300 focus:ring-accent-500" />
                                        <div className="flex-1">
                                            <span className={`text-xs font-bold block ${item.isChecked ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>{item.text}</span>
                                            {item.isMandatory && !item.isChecked && <span className="text-[9px] font-black text-red-500 uppercase tracking-wider">Required</span>}
                                        </div>
                                    </label>
                                ))}
                                {activeChecklist.length === 0 && <div className="text-center text-gray-400 text-xs py-8">No checklist active. Select a strategy.</div>}
                            </div>
                            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-white/5 flex justify-between items-center">
                                <span className={labelStyle}>Grade</span>
                                <span className={`text-2xl font-black ${calculatedGrade.grade === 'NO GO' ? 'text-red-500' : 'text-accent-600'}`}>{calculatedGrade.grade}</span>
                            </div>
                        </div>
                    </div>

                    {/* 5. MEDIA */}
                    <div className="glass-panel p-6 bg-white dark:bg-[#111] border border-gray-100 dark:border-white/5 rounded-3xl shadow-sm">
                        <SectionHeader title="Chart / Evidence" icon="📷" />
                        {formState.screenshot ? (
                            <div className="relative group rounded-2xl overflow-hidden border border-gray-200 dark:border-white/10 bg-black/5 aspect-video">
                                <img src={formState.screenshot} alt="Trade" className="w-full h-full object-contain" />
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                    <button onClick={() => screenshotInputRef.current?.click()} className="px-4 py-2 bg-white text-black rounded-lg text-xs font-bold uppercase">Change</button>
                                    <button onClick={() => setFormState(p => ({...p, screenshot: null}))} className="px-4 py-2 bg-red-500 text-white rounded-lg text-xs font-bold uppercase">Remove</button>
                                </div>
                            </div>
                        ) : (
                            <div onClick={() => screenshotInputRef.current?.click()} className="h-32 border-2 border-dashed border-gray-300 dark:border-white/10 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                                <svg className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Upload Screenshot</span>
                            </div>
                        )}
                        <input type="file" ref={screenshotInputRef} onChange={handleManualImageUpload} accept="image/*" className="hidden" />
                    </div>

                </div>
            </div>
        </div>
    );
};

export default TradeEntryForm;
