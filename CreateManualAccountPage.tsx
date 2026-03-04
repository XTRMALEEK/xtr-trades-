
import React, { useMemo, useState } from 'react';
import { Trade, Account, TradeStatus } from '../types';
import CalendarView from '../components/CalendarView';
import TradeList from '../components/TradeList';
import { calculatePnl } from '../utils/tradeCalculations';
import TradeHistoryFilters from '../components/TradeHistoryFilters';

interface HistoryPageProps {
    trades: Trade[];
    account: Account;
    onDayClick: (date: string) => void;
    onSelectTrade: (trade: Trade) => void;
    theme: 'light' | 'dark' | 'dim';
    onDeleteTrade?: (id: string) => void;
}

const HistoryPage: React.FC<HistoryPageProps> = ({ trades, account, onDayClick, onSelectTrade, theme, onDeleteTrade }) => {
    const [filters, setFilters] = useState<any>({});
    const [viewMode, setViewMode] = useState<'calendar' | 'table'>('calendar');
    
    const displayUnit = account.defaultDisplayUnit || 'currency';

    const dailySummaries = useMemo(() => {
        const summaries: Record<string, any> = {};
        trades.forEach(trade => {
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
    }, [trades]);

    const filteredTrades = useMemo(() => {
        let result = [...trades];
        if (filters.ticker) result = result.filter(t => t.ticker.includes(filters.ticker.toUpperCase()));
        if (filters.direction && filters.direction !== 'all') result = result.filter(t => t.direction === filters.direction);
        if (filters.assetType && filters.assetType !== 'all') result = result.filter(t => t.assetType === filters.assetType);
        if (filters.outcome === 'win') result = result.filter(t => calculatePnl(t) > 0);
        if (filters.outcome === 'loss') result = result.filter(t => calculatePnl(t) < 0);
        return result.sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());
    }, [trades, filters]);

    return (
        <div className="animate-fade-in space-y-6 max-w-7xl mx-auto pb-20">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 glass-card p-8 bg-white/60 dark:bg-white/5 border border-white/20">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight leading-none mb-2">Trade Ledger</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest opacity-60">Full historical record & performance calendar</p>
                </div>
                <div className="flex p-1.5 bg-gray-100 dark:bg-black/40 rounded-2xl border border-white/10 shadow-inner">
                    <button 
                        onClick={() => setViewMode('calendar')}
                        className={`px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'calendar' ? 'bg-white shadow-lg text-black dark:bg-white/10 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                    >
                        Calendar
                    </button>
                    <button 
                        onClick={() => setViewMode('table')}
                        className={`px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'table' ? 'bg-white shadow-lg text-black dark:bg-white/10 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                    >
                        List View
                    </button>
                </div>
            </div>

            {/* Filter Component */}
            <div className="animate-fade-in-up">
                <TradeHistoryFilters filters={filters} onFilterChange={setFilters} />
            </div>

            {/* Dynamic View Content */}
            {viewMode === 'table' && (
                <div className="space-y-4 animate-fade-in-up delay-100">
                    <div className="glass-card overflow-hidden bg-white/60 dark:bg-white/5 border border-white/10 shadow-2xl">
                        <TradeList 
                            trades={filteredTrades} 
                            onSelectTrade={onSelectTrade} 
                            currency={account.currency} 
                            timeZone={account.timeZone} 
                            theme={theme} 
                            onDeleteTrade={onDeleteTrade} 
                            displayUnit={displayUnit} 
                            accountSize={account.size} 
                        />
                    </div>
                </div>
            )}

            {viewMode === 'calendar' && (
                <div className="animate-fade-in-up delay-100 space-y-8">
                    <div className="glass-card bg-white/60 dark:bg-white/5 border border-white/10 shadow-2xl overflow-hidden">
                        <CalendarView 
                            dailySummaries={dailySummaries} 
                            onDayClick={onDayClick} 
                            timeZone={account.timeZone}
                            displayUnit={displayUnit}
                            accountSize={account.size}
                            theme={theme}
                            onToggleFullScreen={() => {}}
                        />
                    </div>
                    
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 px-2">
                             <div className="h-px flex-grow bg-gray-200 dark:bg-white/10"></div>
                             <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.3em] whitespace-nowrap">Recent Activity Ledger</h3>
                             <div className="h-px flex-grow bg-gray-200 dark:bg-white/10"></div>
                        </div>
                        <div className="glass-card overflow-hidden bg-white/60 dark:bg-white/5 border border-white/10">
                            <TradeList 
                                trades={trades.slice(0, 15)} 
                                onSelectTrade={onSelectTrade} 
                                currency={account.currency} 
                                timeZone={account.timeZone} 
                                isCompact
                                theme={theme} 
                                displayUnit={displayUnit} 
                                accountSize={account.size} 
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HistoryPage;
