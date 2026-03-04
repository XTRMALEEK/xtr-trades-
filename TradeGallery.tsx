
import React, { useMemo, useState } from 'react';
import { Trade, TradeDirection, TradeStatus, Theme, ChecklistItem } from '../types';
import { calculatePnl, calculateTradeDuration, formatMinutesToHuman, formatValue } from '../utils/tradeCalculations';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, PieChart, Pie, Legend, ReferenceLine } from 'recharts';
import TradeExecutionChart from './TradeExecutionChart';
import Certificate from './Certificate';

interface SingleTradeAnalyticsProps {
    trade: Trade;
    onBack: () => void;
    theme: Theme;
    currency: string;
    displayUnit?: 'currency' | 'percent';
    accountSize?: number;
}

const DeepDiveCard: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({ title, children, className = '' }) => (
    <div className={`glass-panel p-8 bg-white/60 dark:bg-white/5 border border-white/40 dark:border-white/5 flex flex-col rounded-[2.5rem] shadow-lg hover:shadow-xl transition-all duration-500 ${className}`}>
        <h3 className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-400 dark:text-gray-500 mb-6 border-b border-gray-100 dark:border-white/5 pb-4">{title}</h3>
        <div className="flex-grow">{children}</div>
    </div>
);

const MetricItem: React.FC<{ label: string; value: string | number; sub?: string; color?: string; trend?: 'up'|'down' }> = ({ label, value, sub, color, trend }) => (
    <div className="flex flex-col justify-center p-6 rounded-[2rem] bg-white/40 dark:bg-white/5 border border-white/40 dark:border-white/5 backdrop-blur-md transition-all hover:bg-white/60 dark:hover:bg-white/10 hover:scale-[1.02]">
        <span className="text-[9px] font-black uppercase text-gray-400 tracking-[0.2em] mb-3">{label}</span>
        <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-black tracking-tighter ${color || 'text-gray-900 dark:text-white'}`}>{value}</span>
            {trend && <span className={`text-sm font-bold ${trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>{trend === 'up' ? '▲' : '▼'}</span>}
        </div>
        {sub && <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold mt-1 uppercase tracking-wider">{sub}</span>}
    </div>
);

const ChecklistVisualization: React.FC<{ checklist: ChecklistItem[] }> = ({ checklist }) => {
    if (!checklist || checklist.length === 0) return <div className="text-gray-400 text-xs font-bold uppercase tracking-widest italic p-8 text-center opacity-50">No checklist execution recorded.</div>;
    
    return (
        <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
            {checklist.map(item => (
                <div key={item.id} className={`group flex items-start gap-4 p-4 rounded-2xl border transition-all ${item.isChecked ? 'bg-green-50/50 dark:bg-green-500/5 border-green-200/50 dark:border-green-500/20' : 'bg-red-50/50 dark:bg-red-500/5 border-red-200/50 dark:border-red-500/20'}`}>
                    <div className={`mt-0.5 w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center border-2 transition-colors ${item.isChecked ? 'bg-green-500 border-green-500 shadow-md' : 'border-red-300 dark:border-red-500/50 bg-white/50 dark:bg-transparent'}`}>
                        {item.isChecked ? <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> : <span className="text-red-500 font-black text-xs">!</span>}
                    </div>
                    <div className="flex-1">
                        <span className={`text-sm font-bold block ${item.isChecked ? 'text-gray-900 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400 line-through decoration-red-400/50'}`}>{item.text}</span>
                        {item.isMandatory && !item.isChecked && <div className="inline-block mt-2 px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-[9px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest">Mandatory Missed</div>}
                    </div>
                </div>
            ))}
        </div>
    );
};

const SingleTradeAnalytics: React.FC<SingleTradeAnalyticsProps> = ({ trade, onBack, theme, currency, displayUnit = 'currency', accountSize = 10000 }) => {
    const [activeTab, setActiveTab] = useState<'overview' | 'execution' | 'risk' | 'journal'>('overview');

    const pnl = calculatePnl(trade);
    const isWin = pnl >= 0;
    const grossPnl = pnl + (trade.commission || 0);
    const commission = trade.commission || 0;
    
    // Duration Logic
    const start = new Date(trade.entryDate).getTime();
    const end = trade.exitDate ? new Date(trade.exitDate).getTime() : Date.now();
    const durationMinutes = Math.max(0, (end - start) / (1000 * 60));
    const durationStr = formatMinutesToHuman(durationMinutes);
    const efficiencyValue = durationMinutes > 0 ? pnl / durationMinutes : 0;

    const fmt = (val: number) => formatValue(val, displayUnit as any, accountSize, currency);
    const fmtCurr = (val: number) => val.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

    // Certificate Generation
    const handleDownloadCertificate = () => {
        const svgContainer = document.getElementById('trade-certificate-hidden');
        const svgNode = svgContainer?.querySelector('svg');
        if (!svgNode) return;
        const svgString = new XMLSerializer().serializeToString(svgNode);
        const encodedData = btoa(unescape(encodeURIComponent(svgString)));
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const scale = 3; // High resolution
            canvas.width = svgNode.width.baseVal.value * scale;
            canvas.height = svgNode.height.baseVal.value * scale;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                // Better rendering quality
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const a = document.createElement('a');
                a.href = canvas.toDataURL('image/png', 1.0);
                a.download = `XTR_Trade_${trade.ticker}_${new Date().toISOString().slice(0,10)}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            }
        };
        img.src = `data:image/svg+xml;base64,${encodedData}`;
    };

    // Chart Data Preparation
    const waterfallData = [
        { name: 'Gross', value: grossPnl, fill: grossPnl >= 0 ? '#10b981' : '#ef4444' },
        { name: 'Fees', value: -commission, fill: '#94a3b8' },
        { name: 'Net P&L', value: pnl, fill: pnl >= 0 ? '#10b981' : '#ef4444', isTotal: true }
    ];

    const partialsData = useMemo(() => {
        if (!trade.partials || trade.partials.length === 0) return [];
        return trade.partials.map((p, i) => {
            let unitMult = 1;
            if (trade.assetType === 'Forex') unitMult = 100000;
            const pPnl = (p.price - trade.entryPrice) * p.quantity * (trade.direction === 'Long' ? 1 : -1) * unitMult;
            return { name: `TP ${i+1}`, value: pPnl };
        });
    }, [trade]);

    const riskData = useMemo(() => {
        if (!trade.risk) return [];
        return [
            { name: 'Risked', value: Math.abs(trade.risk), fill: '#fbbf24' },
            { name: 'Realized', value: Math.abs(pnl), fill: pnl >= 0 ? '#10b981' : '#ef4444' }
        ];
    }, [trade, pnl]);

    const isDark = theme === 'dark' || theme === 'dim';
    const axisColor = isDark ? '#52525b' : '#94a3b8';
    const tooltipStyle = { backgroundColor: isDark ? '#000' : '#fff', border: isDark ? '1px solid #333' : 'none', borderRadius: '16px', color: isDark ? '#fff' : '#000', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' };

    const TabButton = ({ id, label }: { id: typeof activeTab, label: string }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`relative px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${
                activeTab === id 
                ? 'text-accent-600 dark:text-accent-400' 
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
            }`}
        >
            {label}
            {activeTab === id && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-accent-500 rounded-full shadow-[0_0_15px_rgba(var(--accent-500),0.6)]"></span>
            )}
        </button>
    );

    return (
        <div className="min-h-screen bg-[#f0f4f8] dark:bg-[#050505] animate-fade-in pb-32 font-sans selection:bg-accent-500/20">
            {/* Sticky Header */}
            <div className="sticky top-0 z-50 bg-white/80 dark:bg-black/80 backdrop-blur-2xl border-b border-gray-200/50 dark:border-white/5 transition-all duration-300">
                <div className="max-w-[1800px] mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <button onClick={onBack} className="w-10 h-10 rounded-full bg-white dark:bg-white/10 flex items-center justify-center text-gray-500 dark:text-white hover:scale-110 transition-transform shadow-sm">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                        </button>
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tighter leading-none">{trade.ticker}</h1>
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${trade.direction === 'Long' ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'}`}>{trade.direction}</span>
                            </div>
                            <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-[0.25em] mt-0.5">{new Date(trade.entryDate).toLocaleDateString()} • {trade.strategy}</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-8">
                        <button 
                            onClick={handleDownloadCertificate} 
                            className="hidden md:flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-white/10 hover:bg-gray-50 dark:hover:bg-white/20 text-[10px] font-black uppercase tracking-widest text-gray-700 dark:text-white transition-all shadow-sm hover:shadow-md border border-gray-100 dark:border-white/5"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            Download Cert
                        </button>
                        <div className="text-right">
                            <div className={`text-4xl font-black tracking-tighter ${isWin ? 'text-green-500' : 'text-red-500'} drop-shadow-sm`}>{fmt(pnl)}</div>
                            <div className="text-[9px] font-black text-gray-400 uppercase tracking-[0.3em]">Net Realized P&L</div>
                        </div>
                    </div>
                </div>
                
                {/* Tabs Line */}
                <div className="border-t border-gray-200/50 dark:border-white/5">
                    <div className="max-w-[1800px] mx-auto px-4 md:px-8 flex overflow-x-auto hide-scrollbar">
                        <TabButton id="overview" label="Overview" />
                        <TabButton id="execution" label="Execution & Rules" />
                        <TabButton id="risk" label="Risk Analysis" />
                        <TabButton id="journal" label="Journal & Psych" />
                    </div>
                </div>
            </div>

            <div className="max-w-[1800px] mx-auto px-4 md:px-8 py-10 space-y-8">
                
                {/* OVERVIEW TAB */}
                {activeTab === 'overview' && (
                    <div className="space-y-8 animate-fade-in-up">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            <MetricItem label="Return (R)" value={`${trade.rMultiple?.toFixed(2) || '0.00'}R`} color={isWin ? 'text-green-500' : 'text-red-500'} />
                            <MetricItem label="Profit Factor" value={grossPnl > 0 && commission > 0 ? (grossPnl/commission).toFixed(2) : '-'} sub="Gross / Fees" />
                            <MetricItem label="Duration" value={durationStr} />
                            <MetricItem label="Efficiency" value={fmtCurr(efficiencyValue)} sub="PnL / Minute" />
                            <MetricItem label="Entry Price" value={trade.entryPrice} />
                            <MetricItem label="Exit Price" value={trade.exitPrice || '-'} />
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                            <DeepDiveCard title="Price Action & Execution" className="xl:col-span-2 h-[550px]">
                                <TradeExecutionChart trade={trade} theme={theme} />
                            </DeepDiveCard>

                            <DeepDiveCard title="P&L Components" className="h-[550px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={waterfallData} margin={{top: 20, right: 20, bottom: 20, left: 0}}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} vertical={false} />
                                        <XAxis dataKey="name" stroke={axisColor} fontSize={10} tickLine={false} axisLine={false} dy={10} />
                                        <YAxis stroke={axisColor} fontSize={10} tickFormatter={(val) => `$${val}`} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={tooltipStyle} formatter={(val:number) => fmtCurr(val)} cursor={{fill: 'rgba(255,255,255,0.05)'}} />
                                        <ReferenceLine y={0} stroke={axisColor} />
                                        <Bar dataKey="value" radius={[8, 8, 8, 8]} barSize={60}>
                                            {waterfallData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.fill} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </DeepDiveCard>
                        </div>
                    </div>
                )}

                {/* EXECUTION TAB */}
                {activeTab === 'execution' && (
                    <div className="space-y-8 animate-fade-in-up">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <DeepDiveCard title="Execution Checklist" className="h-[500px]">
                                <ChecklistVisualization checklist={trade.checklistSnapshot || []} />
                            </DeepDiveCard>

                            <div className="space-y-8">
                                <DeepDiveCard title="Trade Lifecycle Details" className="flex-1">
                                    <div className="space-y-5">
                                        <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-4">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Entry Time</span>
                                            <span className="text-sm font-mono font-bold text-gray-900 dark:text-white">{new Date(trade.entryDate).toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-4">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Exit Time</span>
                                            <span className="text-sm font-mono font-bold text-gray-900 dark:text-white">{trade.exitDate ? new Date(trade.exitDate).toLocaleString() : 'Active'}</span>
                                        </div>
                                        <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-4">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Volume / Size</span>
                                            <span className="text-sm font-mono font-bold text-gray-900 dark:text-white">{trade.quantity} units</span>
                                        </div>
                                        <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-4">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Cost (Commissions)</span>
                                            <span className="text-sm font-mono font-bold text-red-500">{fmtCurr(commission)}</span>
                                        </div>
                                    </div>
                                </DeepDiveCard>
                                
                                <DeepDiveCard title="Partials & Scaling" className="h-[250px]">
                                    {partialsData.length > 0 ? (
                                        <div className="flex items-center justify-center h-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie data={partialsData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} cornerRadius={6}>
                                                        {partialsData.map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'][index % 4]} />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip contentStyle={tooltipStyle} formatter={(val:number) => fmtCurr(val)} />
                                                    <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center h-full text-gray-400 opacity-50">
                                            <svg className="w-12 h-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 12H4" /></svg>
                                            <span className="text-[10px] font-black uppercase tracking-widest">No Partials</span>
                                        </div>
                                    )}
                                </DeepDiveCard>
                            </div>
                        </div>
                    </div>
                )}

                {/* RISK TAB */}
                {activeTab === 'risk' && (
                    <div className="space-y-8 animate-fade-in-up">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <MetricItem label="Initial Risk" value={fmtCurr(Math.abs(trade.risk || 0))} color="text-amber-500" />
                            <MetricItem label="Risk %" value={`${((Math.abs(trade.risk || 0) / accountSize) * 100).toFixed(2)}%`} sub="of Account" />
                            <MetricItem label="Reward to Risk" value={trade.rewardToRiskRatio?.toFixed(2) || '-'} />
                            <MetricItem label="Outcome R" value={trade.rMultiple?.toFixed(2) || '-'} color={trade.rMultiple && trade.rMultiple > 0 ? 'text-green-500' : 'text-red-500'} />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <DeepDiveCard title="Risk vs Realized" className="h-[400px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={riskData} layout="vertical" margin={{left: 20, right: 30}}>
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                                        <XAxis type="number" stroke={axisColor} fontSize={10} tickFormatter={(val) => `$${val}`} />
                                        <YAxis dataKey="name" type="category" stroke={axisColor} fontSize={11} width={80} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={tooltipStyle} formatter={(val:number) => fmtCurr(val)} cursor={{fill: 'rgba(255,255,255,0.05)'}} />
                                        <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={40}>
                                            {riskData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.fill} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </DeepDiveCard>

                            <DeepDiveCard title="Risk Management Review" className="h-[400px]">
                                <div className="space-y-8 p-4">
                                    <div className="bg-gray-50 dark:bg-white/5 rounded-3xl p-6 border border-gray-100 dark:border-white/5">
                                        <div className="flex justify-between mb-4">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Stop Loss Discipline</span>
                                            <span className={`text-[10px] font-black uppercase tracking-widest ${trade.exitPrice && trade.stopLoss && (trade.direction === 'Long' ? trade.exitPrice >= trade.stopLoss : trade.exitPrice <= trade.stopLoss) ? 'text-green-500' : 'text-red-500'}`}>
                                                {trade.exitPrice && trade.stopLoss && (trade.direction === 'Long' ? trade.exitPrice >= trade.stopLoss : trade.exitPrice <= trade.stopLoss) ? 'RESPECTED ✓' : 'VIOLATED ✕'}
                                            </span>
                                        </div>
                                        <div className="w-full bg-gray-200 dark:bg-black/30 h-4 rounded-full overflow-hidden">
                                            <div className={`h-full ${trade.exitPrice && trade.stopLoss && (trade.direction === 'Long' ? trade.exitPrice >= trade.stopLoss : trade.exitPrice <= trade.stopLoss) ? 'bg-green-500' : 'bg-red-500'}`} style={{width: '100%'}}></div>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-6 bg-gray-50 dark:bg-white/5 rounded-3xl border border-gray-100 dark:border-white/5 text-center">
                                            <span className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Stop Loss</span>
                                            <span className="text-xl font-mono font-bold text-gray-900 dark:text-white">{trade.stopLoss || 'N/A'}</span>
                                        </div>
                                        <div className="p-6 bg-gray-50 dark:bg-white/5 rounded-3xl border border-gray-100 dark:border-white/5 text-center">
                                            <span className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Take Profit</span>
                                            <span className="text-xl font-mono font-bold text-gray-900 dark:text-white">{trade.takeProfit || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>
                            </DeepDiveCard>
                        </div>
                    </div>
                )}

                {/* JOURNAL TAB */}
                {activeTab === 'journal' && (
                    <div className="space-y-8 animate-fade-in-up">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <DeepDiveCard title="Journal Entry" className="h-[500px] overflow-y-auto custom-scrollbar">
                                <div className="prose dark:prose-invert max-w-none p-4">
                                    <p className="text-base text-gray-700 dark:text-gray-300 leading-8 font-serif whitespace-pre-wrap">
                                        {trade.notes || 'No journal entry recorded for this trade.'}
                                    </p>
                                </div>
                            </DeepDiveCard>

                            <DeepDiveCard title="Psychology & Context" className="h-[500px]">
                                <div className="space-y-8 p-4">
                                    <div className="p-8 bg-gray-50 dark:bg-white/5 rounded-[2rem] border-dashed border-2 border-gray-200 dark:border-white/10">
                                        <h4 className="text-[10px] font-black text-gray-400 uppercase mb-6 tracking-widest">Mental State</h4>
                                        <div className="flex flex-wrap gap-4">
                                            <span className="px-5 py-2 bg-white dark:bg-black/40 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-bold text-gray-600 dark:text-gray-300 shadow-sm">{trade.mood || 'No Mood'}</span>
                                            <span className="px-5 py-2 bg-white dark:bg-black/40 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-bold text-gray-600 dark:text-gray-300 shadow-sm">Confidence: {trade.confidence || '-'}/5</span>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">Market Context</h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 bg-white/50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5">
                                                <span className="block text-[9px] uppercase text-gray-400 font-black tracking-wider mb-1">Condition</span>
                                                <span className="text-sm font-bold text-gray-800 dark:text-white">{trade.marketCondition || '-'}</span>
                                            </div>
                                            <div className="p-4 bg-white/50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5">
                                                <span className="block text-[9px] uppercase text-gray-400 font-black tracking-wider mb-1">Timeframe</span>
                                                <span className="text-sm font-bold text-gray-800 dark:text-white">{trade.timeframe || '-'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">Tags</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {trade.tags ? trade.tags.split(',').map(tag => (
                                                <span key={tag} className="px-4 py-1.5 bg-accent-50 dark:bg-accent-900/20 text-accent-700 dark:text-accent-300 rounded-lg text-xs font-bold border border-accent-100 dark:border-accent-500/20">{tag.trim()}</span>
                                            )) : <span className="text-gray-400 text-xs italic px-2">No tags</span>}
                                        </div>
                                    </div>
                                </div>
                            </DeepDiveCard>
                        </div>
                    </div>
                )}
            </div>

            {/* Hidden Container for Certificate Generation */}
            <div id="trade-certificate-hidden" className="fixed -left-[9999px] top-0 opacity-0 pointer-events-none -z-10">
                <Certificate trade={trade} accountBalance={accountSize} theme={isDark ? 'dark' : 'light'} displayMode={displayUnit === 'percent' ? 'percent' : 'currency'} />
            </div>
        </div>
    );
};

export default SingleTradeAnalytics;
