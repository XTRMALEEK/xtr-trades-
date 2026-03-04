
import React, { useState, useMemo } from 'react';
import { Trade, TradeStatus, AssetType, TradeDirection, Account } from '../types';
import { calculatePnl } from '../utils/tradeCalculations';
import { getTimeSessionAnalytics } from '../utils/analyticsUtils';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Cell, PieChart, Pie, Legend, LineChart, Line } from 'recharts';
import MobileStatistics from '../components/MobileStatistics';
import CalendarView from '../components/CalendarView';
import TradeList from '../components/TradeList';
import TradeGallery from '../components/TradeGallery';
import TradeImporter from '../components/TradeImporter';
import GoalsWidget from '../components/GoalsWidget';
import TraderRankCard from '../components/TraderRankCard';
import DPIWidget from '../components/DPIWidget';
import { useStickyState } from '../hooks/useStickyState';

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
    onUpdateAccount: (account: Account) => void;
    hasApiKey: boolean;
    onOpenTradePanel: (trade?: Trade, initialData?: any) => void;
    onDeleteTrade?: (id: string) => void;
    theme: 'light' | 'dark';
    userId?: string | null;
    displayUnit: 'currency' | 'percent';
    onDisplayUnitChange: (unit: 'currency' | 'percent') => void;
}

const PresetButton: React.FC<{label: string, onClick: () => void}> = ({ label, onClick }) => (
    <button
        onClick={onClick}
        className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 bg-white/50 dark:bg-white/10 rounded-lg hover:bg-white dark:hover:bg-white/20 transition-all border border-transparent hover:border-accent-300"
    >
        {label}
    </button>
);

const DashboardPage: React.FC<AnalyticsPageProps> = (props) => {
    const { account, theme, performanceMetrics, onOpenTradePanel, onDeleteTrade, userId, displayUnit, onDisplayUnitChange } = props;
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    
    const [areFiltersVisible, setAreFiltersVisible] = useStickyState(false, 'ui_dashboard_filtersVisible', userId, account.id);
    const [activeTab, setActiveTab] = useStickyState<'open' | 'recent'>('recent', 'ui_dashboard_activeTab', userId, account.id);
    const [viewMode, setViewMode] = useStickyState<'overview' | 'gallery' | 'table'>('overview', 'ui_dashboard_viewMode', userId, account.id);

    const axisColor = theme === 'dark' ? '#9ca3af' : '#6b7280';
    const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    const chartStyle = account.dashboardChartStyle || 'block'; // 'block' or 'hash'

    const handleFilterChange = (newFilters: any) => {
        props.onFilterChange({ ...props.filters, ...newFilters });
    };

    const handlePresetDateChange = (preset: 'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'last_year' | 'overall') => {
        const today = new Date();
        let startDate = new Date();
        let endDate = new Date();

        const formatDate = (date: Date) => date.toISOString().split('T')[0];

        switch (preset) {
            case 'this_month':
                startDate = new Date(today.getFullYear(), today.getMonth(), 1);
                endDate = today;
                break;
            case 'last_month':
                startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                endDate = new Date(today.getFullYear(), today.getMonth(), 0);
                break;
            case 'last_3_months':
                startDate.setMonth(today.getMonth() - 3);
                endDate = today;
                break;
            case 'last_6_months':
                startDate.setMonth(today.getMonth() - 6);
                endDate = today;
                break;
            case 'last_year':
                startDate.setFullYear(today.getFullYear() - 1);
                endDate = today;
                break;
            case 'overall':
                props.onFilterChange({ ...props.filters, startDate: undefined, endDate: undefined });
                return;
        }

        props.onFilterChange({
            ...props.filters,
            startDate: formatDate(startDate),
            endDate: formatDate(endDate),
        });
    };

    // Recalculate daily summaries locally if needed to include hasPartials flag
    const dailySummariesWithPartials = useMemo(() => {
        const summaries: Record<string, any> = {};
        props.trades.forEach(trade => {
            const dateKey = trade.entryDate.split('T')[0];
            if (!summaries[dateKey]) {
                summaries[dateKey] = { date: dateKey, pnl: 0, tradeCount: 0, hasPartials: false };
            }
            if (trade.status === TradeStatus.Closed) {
                summaries[dateKey].pnl += calculatePnl(trade);
            }
            summaries[dateKey].tradeCount += 1;
            if (trade.partials && trade.partials.length > 0) {
                summaries[dateKey].hasPartials = true;
            }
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

    const closedTrades = useMemo(() => props.trades.filter(t => t.status === TradeStatus.Closed), [props.trades]);
    const openPositions = useMemo(() => props.trades.filter(t => t.status === TradeStatus.Open), [props.trades]);
    const recentTrades = useMemo(() => props.trades.filter(t => t.status === TradeStatus.Closed), [props.trades]);
    
    // Time & Session Analytics Calculation
    const timeStats = useMemo(() => getTimeSessionAnalytics(closedTrades), [closedTrades]);

    // Risk Management Logic
    const todaysDateKey = new Date().toISOString().split('T')[0];
    const todaySummary = dailySummariesWithPartials[todaysDateKey];
    const todaysPnl = todaySummary ? todaySummary.pnl : 0;
    
    const dailyLossLimitHit = account.dailyLossLimit && todaysPnl < -Math.abs(account.dailyLossLimit);
    const drawdownLimitHit = account.maxDrawdownLimit && performanceMetrics.maxDrawdown > account.maxDrawdownLimit;


    return (
        <div className="animate-fade-in space-y-6 md:space-y-8">
            {/* Risk Warning Banner */}
            {(dailyLossLimitHit || drawdownLimitHit) && (
                <div className="glass bg-red-500/10 border-red-500 text-red-600 dark:text-red-400 p-4 rounded-2xl shadow-lg flex items-center justify-between animate-pulse">
                    <div className="flex items-center gap-3">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                         <div>
                            <h3 className="font-bold text-lg">RISK ALERT</h3>
                            <p className="text-sm">
                                {dailyLossLimitHit && `Daily loss limit ($${account.dailyLossLimit}) exceeded. `}
                                {drawdownLimitHit && `Max drawdown (${performanceMetrics.maxDrawdown.toFixed(2)}%) exceeded.`}
                            </p>
                         </div>
                    </div>
                </div>
            )}

            {/* Header Area */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">Overview</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Welcome back, {props.account.name}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full xl:w-auto">
                    <div className="flex bg-gray-200 dark:bg-white/10 rounded-lg p-1">
                        <button 
                            onClick={() => onDisplayUnitChange('currency')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${displayUnit === 'currency' ? 'bg-white text-gray-900 shadow dark:bg-accent-600 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                        >
                            $
                        </button>
                        <button 
                            onClick={() => onDisplayUnitChange('percent')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${displayUnit === 'percent' ? 'bg-white text-gray-900 shadow dark:bg-accent-600 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                        >
                            %
                        </button>
                    </div>
                    <button onClick={() => setAreFiltersVisible(!areFiltersVisible)} className="flex-1 xl:flex-none glass-button bg-white/20 dark:bg-white/5 hover:bg-white/30 text-gray-700 dark:text-gray-200 py-2 px-4 text-sm font-semibold whitespace-nowrap">
                        Filters
                    </button>
                    <button
                        onClick={() => setIsImportModalOpen(true)}
                        disabled={!props.hasApiKey}
                        className="flex-1 xl:flex-none glass-button bg-white/20 dark:bg-white/5 hover:bg-white/30 text-gray-700 dark:text-gray-200 py-2 px-4 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
                    >
                        Import
                    </button>
                    <button id="log-trade-btn" onClick={() => onOpenTradePanel()} className="flex-1 xl:flex-none glass-button py-2 px-5 text-sm font-bold shadow-accent-500/30 whitespace-nowrap text-white bg-accent-600 hover:bg-accent-700 border-transparent">
                        + Log Trade
                    </button>
                </div>
            </div>
            
            {/* Filters Panel */}
            {areFiltersVisible && (
                <div className="glass-panel p-6 animate-fade-in bg-white/60 dark:bg-surface">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                         <div>
                            <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1 ml-1">Asset Type</label>
                            <select value={props.filters.assetType || 'all'} onChange={e => handleFilterChange({ assetType: e.target.value as any })} className="glass-input w-full p-2.5 text-sm">
                                <option value="all">All Assets</option>
                                {Object.values(AssetType).map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1 ml-1">Start Date</label>
                            <input type="date" value={props.filters.startDate || ''} onChange={e => handleFilterChange({ startDate: e.target.value })} className="glass-input w-full p-2.5 text-sm text-gray-800 dark:text-white"/>
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1 ml-1">End Date</label>
                            <input type="date" value={props.filters.endDate || ''} onChange={e => handleFilterChange({ endDate: e.target.value })} className="glass-input w-full p-2.5 text-sm text-gray-800 dark:text-white" />
                        </div>
                        <div className="flex items-end">
                            <div className="flex flex-wrap gap-2">
                               <PresetButton label="This Month" onClick={() => handlePresetDateChange('this_month')} />
                               <PresetButton label="Last Month" onClick={() => handlePresetDateChange('last_month')} />
                               <PresetButton label="Year" onClick={() => handlePresetDateChange('last_year')} />
                               <PresetButton label="All" onClick={() => handlePresetDateChange('overall')} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile Stats - Kept for quick numerical reference below the visual rank card */}
            <div id="dashboard-stats">
                <MobileStatistics 
                    performanceMetrics={performanceMetrics} 
                    displayUnit={displayUnit} 
                    initialBalance={account.size} 
                    privacyStyle={account.privacyStyle}
                    defaultHidden={account.privacyMode === 'hidden'}
                    userId={userId}
                />
            </div>

            {/* Active Goals Widget */}
            <GoalsWidget account={account} performanceMetrics={performanceMetrics} />

            {/* DPI — Daily Performance Index */}
            <DPIWidget
                trades={props.trades}
                accountSize={account.size}
                theme={theme}
                displayUnit={displayUnit}
            />

            {/* View Tabs */}
            <div className="overflow-x-auto pb-1 hide-scrollbar">
                <div className="glass-panel p-1 inline-flex items-center gap-1 bg-gray-100/50 dark:bg-white/5">
                    {['overview', 'gallery', 'table'].map((mode) => (
                        <button
                            key={mode}
                            onClick={() => setViewMode(mode as any)}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-all whitespace-nowrap ${viewMode === mode ? 'bg-white shadow-sm text-gray-900 dark:bg-accent-600 dark:text-white' : 'text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/10'}`}
                        >
                            {mode}
                        </button>
                    ))}
                </div>
            </div>

            {viewMode === 'overview' && (
                <>
                {/* TRADER RPG RANK CARD - New Feature Placed Here */}
                <div className="animate-fade-in-up">
                    <TraderRankCard 
                        trades={props.trades} 
                        accountSize={account.size} 
                        theme={theme} 
                        account={account} 
                        displayUnit={displayUnit} 
                    />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Equity Curve & Daily PnL */}
                    <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                        <div className="glass-card p-4 md:p-6 bg-white dark:bg-surface">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cumulative P&L</h3>
                                {chartStyle === 'hash' && <span className="text-[10px] bg-gray-100 dark:bg-white/10 px-2 py-1 rounded text-gray-500">Hash Mode</span>}
                            </div>
                            <ResponsiveContainer width="100%" height={220} minWidth={0}>
                                {chartStyle === 'block' ? (
                                    <AreaChart data={performanceMetrics.equityCurve}>
                                        <defs>
                                            <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--accent-500)" stopOpacity={0.3}/>
                                                <stop offset="95%" stopColor="var(--accent-500)" stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                                        <XAxis dataKey="date" stroke={axisColor} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                                        <YAxis 
                                            stroke={axisColor} 
                                            tick={{ fontSize: 10 }} 
                                            domain={['auto', 'auto']} 
                                            tickFormatter={(value) => displayUnit === 'percent' ? `${((value / account.size) * 100).toFixed(1)}%` : `${value/1000}k`} 
                                            tickLine={false} 
                                            axisLine={false} 
                                        />
                                        <Tooltip 
                                            contentStyle={{ backgroundColor: 'var(--bg-surface)', borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }} 
                                            formatter={(val: number) => displayUnit === 'percent' ? `${((val / account.size) * 100).toFixed(2)}%` : `$${val !== undefined && val !== null ? val.toLocaleString() : '0'}`}
                                        />
                                        <Area type="monotone" dataKey="cumulativePnl" stroke="var(--accent-500)" fillOpacity={1} fill="url(#colorEquity)" strokeWidth={3} />
                                    </AreaChart>
                                ) : (
                                    <LineChart data={performanceMetrics.equityCurve}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                                        <XAxis dataKey="date" stroke={axisColor} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                                        <YAxis 
                                            stroke={axisColor} 
                                            tick={{ fontSize: 10 }} 
                                            domain={['auto', 'auto']} 
                                            tickFormatter={(value) => displayUnit === 'percent' ? `${((value / account.size) * 100).toFixed(1)}%` : `${value/1000}k`} 
                                            tickLine={false} 
                                            axisLine={false} 
                                        />
                                        <Tooltip 
                                            contentStyle={{ backgroundColor: 'var(--bg-surface)', borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }} 
                                            formatter={(val: number) => displayUnit === 'percent' ? `${((val / account.size) * 100).toFixed(2)}%` : `$${val !== undefined && val !== null ? val.toLocaleString() : '0'}`}
                                        />
                                        <Line type="monotone" dataKey="cumulativePnl" stroke="var(--accent-500)" strokeWidth={3} dot={false} strokeDasharray="5 5" />
                                    </LineChart>
                                )}
                            </ResponsiveContainer>
                        </div>
                        
                        {/* Session Analytics Charts */}
                        <div className="glass-card p-4 md:p-6 bg-white dark:bg-surface flex flex-col">
                            <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">Sessions & Performance</h3>
                            <div className="flex-1 grid grid-rows-2 gap-4 h-[220px]">
                                {/* Hourly PnL */}
                                <div className="min-h-0 relative">
                                    <div className="absolute top-0 right-0 text-[9px] uppercase font-bold text-gray-400">By Hour</div>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={timeStats.hourlyChartData}>
                                            <Tooltip 
                                                cursor={{fill: 'transparent'}}
                                                contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)' }}
                                                formatter={(val: number) => displayUnit === 'percent' ? `${(val/account.size*100).toFixed(2)}%` : `$${val !== undefined && val !== null ? val.toLocaleString() : '0'}`}
                                            />
                                            <Bar dataKey="pnl" radius={[2, 2, 2, 2]}>
                                                {timeStats.hourlyChartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                                {/* Daily PnL */}
                                <div className="min-h-0 relative border-t border-gray-100 dark:border-white/5 pt-2">
                                    <div className="absolute top-2 right-0 text-[9px] uppercase font-bold text-gray-400">By Day</div>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={timeStats.dailyChartData}>
                                            <XAxis dataKey="day" stroke={axisColor} fontSize={8} tickLine={false} axisLine={false} />
                                            <Tooltip 
                                                cursor={{fill: 'transparent'}}
                                                contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', color: 'var(--text-primary)' }}
                                                formatter={(val: number) => displayUnit === 'percent' ? `${(val/account.size*100).toFixed(2)}%` : `$${val !== undefined && val !== null ? val.toLocaleString() : '0'}`}
                                            />
                                            <Bar dataKey="pnl" radius={[2, 2, 2, 2]}>
                                                {timeStats.dailyChartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#3b82f6' : '#f97316'} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                    <div className="lg:col-span-1 glass-card p-4 flex flex-col h-[500px] bg-white dark:bg-surface">
                         <div className="flex gap-2 mb-4 p-1 bg-gray-100/50 dark:bg-white/5 rounded-lg">
                            <button onClick={() => setActiveTab('recent')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'recent' ? 'bg-white shadow-sm text-gray-900 dark:bg-accent-600 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>History</button>
                            <button onClick={() => setActiveTab('open')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${activeTab === 'open' ? 'bg-white shadow-sm text-gray-900 dark:bg-accent-600 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>Open</button>
                        </div>
                        <div className="flex-grow overflow-y-auto pr-1 custom-scrollbar">
                            {activeTab === 'recent' && <TradeList trades={recentTrades} onSelectTrade={props.onSelectTrade} currency={account.currency} timeZone={account.timeZone} isCompact theme={theme} onDeleteTrade={onDeleteTrade} displayUnit={displayUnit} accountSize={account.size} />}
                            {activeTab === 'open' && <TradeList trades={openPositions} onSelectTrade={props.onSelectTrade} currency={account.currency} timeZone={account.timeZone} isCompact theme={theme} onDeleteTrade={onDeleteTrade} displayUnit={displayUnit} accountSize={account.size} />}
                        </div>
                    </div>
                </div>
                </>
            )}

            {viewMode === 'gallery' && (
                 <TradeGallery 
                    trades={props.trades} 
                    onSelectTrade={props.onSelectTrade} 
                    currency={account.currency}
                    timeZone={account.timeZone}
                />
            )}

            {viewMode === 'table' && (
                <div className="glass-card overflow-hidden bg-white dark:bg-surface">
                    <TradeList trades={props.trades} onSelectTrade={props.onSelectTrade} currency={account.currency} timeZone={account.timeZone} theme={theme} onDeleteTrade={onDeleteTrade} displayUnit={displayUnit} accountSize={account.size} />
                </div>
            )}

            {/* Import Modal */}
            {isImportModalOpen && (
                 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setIsImportModalOpen(false)}>
                    <div className="w-full max-w-md glass p-1" onClick={e => e.stopPropagation()}>
                        <TradeImporter onImport={(trades) => { props.onImportTrades(trades); setIsImportModalOpen(false); }} />
                    </div>
                 </div>
            )}
        </div>
    );
};

export default DashboardPage;
