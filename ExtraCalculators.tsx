
import React, { useState, useMemo } from 'react';
import { Trade, TradeStatus, AssetType, TradeDirection, Account } from '../types';
import { calculatePnl } from '../utils/tradeCalculations';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Cell, PieChart, Pie, Legend, LineChart, Line } from 'recharts';
import MobileStatistics from '../components/MobileStatistics';
import CalendarView from '../components/CalendarView';
import TradeList from '../components/TradeList';
import AnalyticsView from '../components/AnalyticsView';
import TradeGallery from '../components/TradeGallery';
import TradeImporter from '../components/TradeImporter';
import GoalsWidget from '../components/GoalsWidget';

interface AnalyticsPageProps {
    trades: Trade[];
    performanceMetrics: any;
    dailySummaries: any;
    onDayClick: (date: string) => void;
    onSelectTrade: (trade: Trade) => void;
    isCalendarFullScreen: boolean;
    setIsCalendarFullScreen: (isFull: boolean) => void;
    onSaveTrade: (tradeData: Omit<Trade, 'id'>, id?: string) => void;
    onImportTrades: (trades: Omit<Trade, 'id'>[]) => void;
    symbols: string[];
    strategies: string[];
    filters: any;
    onFilterChange: (filters: any) => void;
    account: Account;
    hasApiKey: boolean;
    onOpenTradePanel: (trade?: Trade, initialData?: any) => void;
    onDeleteTrade?: (id: string) => void;
    theme: 'light' | 'dark';
}

const PresetButton: React.FC<{label: string, onClick: () => void}> = ({ label, onClick }) => (
    <button
        onClick={onClick}
        className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 bg-white/10 hover:bg-white/20 rounded-xl transition-all border border-transparent hover:border-accent-500/50"
    >
        {label}
    </button>
);

const DashboardPage: React.FC<AnalyticsPageProps> = (props) => {
    const { account, theme, performanceMetrics, onOpenTradePanel, onDeleteTrade } = props;
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [areFiltersVisible, setAreFiltersVisible] = useState(false);
    const [activeTab, setActiveTab] = useState<'open' | 'recent'>('recent');
    const [viewMode, setViewMode] = useState<'overview' | 'analytics' | 'gallery' | 'table'>('overview');
    const [displayUnit, setDisplayUnit] = useState<'currency' | 'percent'>(account.defaultDisplayUnit || 'currency');

    const axisColor = theme === 'dark' ? '#52525b' : '#94a3b8'; // zinc-600 vs slate-400
    const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
    const chartStyle = account.dashboardChartStyle || 'block';

    const handleFilterChange = (newFilters: any) => {
        props.onFilterChange({ ...props.filters, ...newFilters });
    };

    const handlePresetDateChange = (preset: 'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'last_year' | 'overall') => {
        const today = new Date();
        let startDate = new Date();
        let endDate = new Date();
        const formatDate = (date: Date) => date.toISOString().split('T')[0];

        switch (preset) {
            case 'this_month': startDate = new Date(today.getFullYear(), today.getMonth(), 1); endDate = today; break;
            case 'last_month': startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1); endDate = new Date(today.getFullYear(), today.getMonth(), 0); break;
            case 'last_3_months': startDate.setMonth(today.getMonth() - 3); endDate = today; break;
            case 'last_6_months': startDate.setMonth(today.getMonth() - 6); endDate = today; break;
            case 'last_year': startDate.setFullYear(today.getFullYear() - 1); endDate = today; break;
            case 'overall': props.onFilterChange({ ...props.filters, startDate: undefined, endDate: undefined }); return;
        }
        props.onFilterChange({ ...props.filters, startDate: formatDate(startDate), endDate: formatDate(endDate) });
    };

    const dailySummariesWithPartials = useMemo(() => {
        const summaries: Record<string, any> = {};
        props.trades.forEach(trade => {
            const dateKey = trade.entryDate.split('T')[0];
            if (!summaries[dateKey]) summaries[dateKey] = { date: dateKey, pnl: 0, tradeCount: 0, hasPartials: false };
            if (trade.status === TradeStatus.Closed) summaries[dateKey].pnl += calculatePnl(trade);
            summaries[dateKey].tradeCount += 1;
            if (trade.partials && trade.partials.length > 0) summaries[dateKey].hasPartials = true;
        });
        return summaries;
    }, [props.trades]);

    const dailyPnlData = useMemo(() => {
        return Object.values(dailySummariesWithPartials)
            .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .map((summary: any) => ({
                date: new Date(summary.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: account.timeZone }),
                pnl: summary.pnl,
                pnlPercent: (summary.pnl / account.size) * 100
            }));
    }, [dailySummariesWithPartials, account.timeZone, account.size]);

    const openPositions = useMemo(() => props.trades.filter(t => t.status === TradeStatus.Open), [props.trades]);
    const recentTrades = useMemo(() => props.trades.filter(t => t.status === TradeStatus.Closed), [props.trades]);
    
    const dailyLossLimitHit = account.dailyLossLimit && (dailySummariesWithPartials[new Date().toISOString().split('T')[0]]?.pnl || 0) < -Math.abs(account.dailyLossLimit);
    const drawdownLimitHit = account.maxDrawdownLimit && performanceMetrics.maxDrawdown > account.maxDrawdownLimit;

    return (
        <div className="animate-fade-in space-y-8">
            {/* Risk Warning */}
            {(dailyLossLimitHit || drawdownLimitHit) && (
                <div className="glass-panel bg-red-500/20 border-red-500 text-red-500 p-6 flex items-center justify-between animate-pulse shadow-[0_0_30px_rgba(239,68,68,0.2)]">
                    <div className="flex items-center gap-4">
                         <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                         <div>
                            <h3 className="font-black text-xl tracking-wider">RISK PARAMETER BREACHED</h3>
                            <p className="text-sm font-medium opacity-80">
                                {dailyLossLimitHit && `Daily Loss Limit ($${account.dailyLossLimit}) exceeded.`}
                                {drawdownLimitHit && `Max Drawdown (${performanceMetrics.maxDrawdown.toFixed(2)}%) exceeded.`}
                            </p>
                         </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6">
                <div>
                    <h1 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tighter">DASHBOARD</h1>
                    <p className="text-sm font-bold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400 mt-2">Overview // {props.account.name}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    <div className="flex bg-gray-200 dark:bg-white/5 rounded-xl p-1.5 border border-white/10">
                        <button onClick={() => setDisplayUnit('currency')} className={`px-4 py-2 text-xs font-black rounded-lg transition-all uppercase ${displayUnit === 'currency' ? 'bg-white dark:bg-accent-600 text-black dark:text-white shadow-lg' : 'text-gray-500'}`}>USD</button>
                        <button onClick={() => setDisplayUnit('percent')} className={`px-4 py-2 text-xs font-black rounded-lg transition-all uppercase ${displayUnit === 'percent' ? 'bg-white dark:bg-accent-600 text-black dark:text-white shadow-lg' : 'text-gray-500'}`}>Pct</button>
                    </div>
                    <button onClick={() => setAreFiltersVisible(!areFiltersVisible)} className="glass-button px-6 py-3 text-xs font-bold uppercase tracking-wider">Filters</button>
                    <button onClick={() => setIsImportModalOpen(true)} disabled={!props.hasApiKey} className="glass-button px-6 py-3 text-xs font-bold uppercase tracking-wider disabled:opacity-50">Import</button>
                    <button onClick={() => onOpenTradePanel()} className="bg-accent-600 hover:bg-accent-500 text-white px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(var(--accent-500),0.4)] transition-all transform hover:scale-105">+ Log Trade</button>
                </div>
            </div>
            
            {/* Filters */}
            {areFiltersVisible && (
                <div className="glass-panel p-8 bg-white/40 dark:bg-white/5">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                         <div>
                            <label className="block text-xs font-bold uppercase text-gray-500 mb-2">Asset Class</label>
                            <select value={props.filters.assetType || 'all'} onChange={e => handleFilterChange({ assetType: e.target.value as any })} className="glass-input w-full p-3 text-sm font-bold"><option value="all">All Assets</option>{Object.values(AssetType).map(v => <option key={v} value={v}>{v}</option>)}</select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-gray-500 mb-2">Start</label>
                            <input type="date" value={props.filters.startDate || ''} onChange={e => handleFilterChange({ startDate: e.target.value })} className="glass-input w-full p-3 text-sm font-bold"/>
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-gray-500 mb-2">End</label>
                            <input type="date" value={props.filters.endDate || ''} onChange={e => handleFilterChange({ endDate: e.target.value })} className="glass-input w-full p-3 text-sm font-bold" />
                        </div>
                        <div className="flex items-end flex-wrap gap-2">
                           <PresetButton label="Month" onClick={() => handlePresetDateChange('this_month')} />
                           <PresetButton label="Year" onClick={() => handlePresetDateChange('last_year')} />
                           <PresetButton label="All" onClick={() => handlePresetDateChange('overall')} />
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile Stats */}
            <div id="dashboard-stats">
                <MobileStatistics 
                    performanceMetrics={performanceMetrics} 
                    displayUnit={displayUnit} 
                    initialBalance={account.size} 
                    privacyStyle={account.privacyStyle}
                    defaultHidden={account.privacyMode === 'hidden'}
                />
            </div>

            <GoalsWidget account={account} performanceMetrics={performanceMetrics} />

            {/* Tabs */}
            <div className="flex gap-2 border-b border-gray-200 dark:border-white/10 pb-1">
                {['overview', 'analytics', 'gallery', 'table'].map((mode) => (
                    <button
                        key={mode}
                        onClick={() => setViewMode(mode as any)}
                        className={`px-6 py-3 text-xs font-black uppercase tracking-widest transition-all rounded-t-2xl ${viewMode === mode ? 'bg-white/50 dark:bg-white/10 text-accent-600 border-b-2 border-accent-600' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}
                    >
                        {mode}
                    </button>
                ))}
            </div>

            {viewMode === 'overview' && (
                <>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Equity Chart */}
                        <div className="glass-panel p-6 md:p-8">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Equity Curve</h3>
                                <div className="text-2xl font-black text-white">{performanceMetrics.equityCurve.length > 0 && performanceMetrics.equityCurve[performanceMetrics.equityCurve.length-1].cumulativePnl !== undefined && performanceMetrics.equityCurve[performanceMetrics.equityCurve.length-1].cumulativePnl !== null ? performanceMetrics.equityCurve[performanceMetrics.equityCurve.length-1].cumulativePnl.toLocaleString('en-US', {style:'currency', currency: account.currency}) : '$0'}</div>
                            </div>
                            <div className="h-[250px] w-full">
                                <ResponsiveContainer>
                                    <AreaChart data={performanceMetrics.equityCurve}>
                                        <defs>
                                            <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--accent-500)" stopOpacity={0.5}/>
                                                <stop offset="95%" stopColor="var(--accent-500)" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                                        <XAxis dataKey="date" stroke={axisColor} fontSize={10} tickLine={false} axisLine={false} />
                                        <YAxis stroke={axisColor} fontSize={10} tickFormatter={(v) => displayUnit === 'percent' ? `${((v / account.size) * 100).toFixed(0)}%` : `${v/1000}k`} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #333', borderRadius: '8px' }} />
                                        <Area type="monotone" dataKey="cumulativePnl" stroke="var(--accent-500)" strokeWidth={3} fillOpacity={1} fill="url(#colorEquity)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Daily PnL */}
                        <div className="glass-panel p-6 md:p-8">
                            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6">Daily Net P&L</h3>
                            <div className="h-[250px] w-full">
                                <ResponsiveContainer>
                                    <BarChart data={dailyPnlData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                                        <XAxis dataKey="date" stroke={axisColor} fontSize={10} tickLine={false} axisLine={false} />
                                        <YAxis stroke={axisColor} fontSize={10} tickLine={false} axisLine={false} />
                                        <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: '#000', border: '1px solid #333', borderRadius: '8px' }} />
                                        <Bar dataKey={displayUnit === 'percent' ? 'pnlPercent' : 'pnl'} radius={[4, 4, 4, 4]}>
                                            {dailyPnlData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2">
                        <CalendarView 
                            dailySummaries={dailySummariesWithPartials} 
                            onDayClick={props.onDayClick} 
                            isFullScreen={props.isCalendarFullScreen} 
                            onToggleFullScreen={() => props.setIsCalendarFullScreen(!props.isCalendarFullScreen)} 
                            timeZone={account.timeZone}
                            displayUnit={displayUnit}
                            accountSize={account.size}
                        />
                    </div>
                    <div className="lg:col-span-1 glass-panel p-6 flex flex-col h-[600px]">
                         <div className="flex gap-2 mb-6 bg-white/5 p-1 rounded-xl">
                            <button onClick={() => setActiveTab('recent')} className={`flex-1 py-3 text-xs font-bold uppercase rounded-lg transition-all ${activeTab === 'recent' ? 'bg-white/10 text-white shadow-lg' : 'text-gray-500'}`}>History</button>
                            <button onClick={() => setActiveTab('open')} className={`flex-1 py-3 text-xs font-bold uppercase rounded-lg transition-all ${activeTab === 'open' ? 'bg-white/10 text-white shadow-lg' : 'text-gray-500'}`}>Open</button>
                        </div>
                        <div className="flex-grow overflow-y-auto -mx-2 px-2 custom-scrollbar">
                            <TradeList 
                                trades={activeTab === 'recent' ? recentTrades : openPositions} 
                                onSelectTrade={props.onSelectTrade} 
                                currency={account.currency} 
                                timeZone={account.timeZone} 
                                isCompact 
                                theme={theme} 
                                onDeleteTrade={onDeleteTrade} 
                                displayUnit={displayUnit} 
                                accountSize={account.size} 
                            />
                        </div>
                    </div>
                </div>
                </>
            )}

            {viewMode === 'analytics' && <div className="glass-panel p-8"><AnalyticsView trades={props.trades} theme={theme} displayUnit={displayUnit} accountSize={account.size} /></div>}
            {viewMode === 'gallery' && <TradeGallery trades={props.trades} onSelectTrade={props.onSelectTrade} currency={account.currency} timeZone={account.timeZone} />}
            {viewMode === 'table' && <div className="glass-panel overflow-hidden"><TradeList trades={props.trades} onSelectTrade={props.onSelectTrade} currency={account.currency} timeZone={account.timeZone} theme={theme} onDeleteTrade={onDeleteTrade} displayUnit={displayUnit} accountSize={account.size} /></div>}

            {isImportModalOpen && (
                 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-4" onClick={() => setIsImportModalOpen(false)}>
                    <div className="w-full max-w-md glass-panel p-1" onClick={e => e.stopPropagation()}>
                        <TradeImporter onImport={(trades) => { props.onImportTrades(trades); setIsImportModalOpen(false); }} />
                    </div>
                 </div>
            )}
        </div>
    );
};

export default DashboardPage;
