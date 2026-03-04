
import React, { useState, useMemo } from 'react';
import { Account, EconomicEvent } from '../types';
import { MOCK_ECONOMIC_EVENTS } from '../utils/newsData';

const NewsPage: React.FC<{ account: Account; onUpdateAccount: any; userId?: string | null }> = ({ account }) => {
    // Default to 'All' to show everything at once
    const [impactFilter, setImpactFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
    const [selectedCurrencies, setSelectedCurrencies] = useState<string[]>(account.newsCurrencies && account.newsCurrencies.length > 0 ? account.newsCurrencies : []);

    const allCurrencies = useMemo(() => {
        const set = new Set<string>();
        MOCK_ECONOMIC_EVENTS.forEach(e => set.add(e.currency));
        return Array.from(set).sort();
    }, []);

    const toggleCurrency = (currency: string) => {
        setSelectedCurrencies(prev => 
            prev.includes(currency) ? prev.filter(c => c !== currency) : [...prev, currency]
        );
    };
    
    // 1. Filter events
    // 2. Sort events by timestamp
    // 3. Group events by date
    const groupedEvents = useMemo(() => {
        const filtered = MOCK_ECONOMIC_EVENTS
            .filter(e => impactFilter === 'All' || e.impact === impactFilter)
            .filter(e => selectedCurrencies.length === 0 || selectedCurrencies.includes(e.currency))
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            .filter(e => new Date(e.timestamp) > new Date()); // Future only

        const groups: { dateLabel: string; events: EconomicEvent[] }[] = [];
        
        filtered.forEach(event => {
            const dateObj = new Date(event.timestamp);
            const dateLabel = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
            
            let lastGroup = groups[groups.length - 1];
            if (!lastGroup || lastGroup.dateLabel !== dateLabel) {
                lastGroup = { dateLabel, events: [] };
                groups.push(lastGroup);
            }
            lastGroup.events.push(event);
        });

        return groups;
    }, [impactFilter, selectedCurrencies]);

    return (
        <div className="max-w-[1600px] mx-auto pb-24 animate-fade-in px-3 md:px-8">
            {/* Header - Center on mobile, Left on Desktop */}
            <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-6 gap-4 text-center md:text-left">
                <div>
                    <h1 className="text-3xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tighter mb-1 md:mb-2">ECONOMIC RADAR</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest text-[10px] md:text-xs">Global Macro Events Stream</p>
                </div>
                
                {/* Filter Options */}
                <div className="flex flex-col items-end gap-3 w-full md:w-auto">
                    {/* Impact Filter */}
                    <div className="glass p-1 rounded-xl bg-gray-200 dark:bg-black/40 flex gap-1 overflow-x-auto max-w-full hide-scrollbar">
                        {['All', 'High', 'Medium', 'Low'].map(f => (
                            <button 
                                key={f} 
                                onClick={() => setImpactFilter(f as any)}
                                className={`px-4 md:px-6 py-2 rounded-lg text-[10px] md:text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${impactFilter === f ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Currency Bar */}
            <div className="mb-8 overflow-x-auto hide-scrollbar pb-2">
                <div className="flex gap-2 min-w-max px-1">
                    <button 
                        onClick={() => setSelectedCurrencies([])}
                        className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${selectedCurrencies.length === 0 ? 'bg-gray-900 dark:bg-white text-white dark:text-black border-transparent' : 'bg-transparent text-gray-500 border-gray-300 dark:border-white/10 hover:border-gray-400'}`}
                    >
                        ALL PAIRS
                    </button>
                    {allCurrencies.map(curr => (
                        <button
                            key={curr}
                            onClick={() => toggleCurrency(curr)}
                            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${selectedCurrencies.includes(curr) ? 'bg-accent-600 text-white border-accent-600 shadow-md' : 'bg-transparent text-gray-500 border-gray-300 dark:border-white/10 hover:border-gray-400'}`}
                        >
                            {curr}
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-4 md:space-y-8">
                {groupedEvents.length === 0 && (
                    <div className="glass-panel bg-white/50 dark:bg-black/20 border-dashed border-2 border-gray-200 dark:border-white/5 p-12 text-center text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest text-xs">
                        No upcoming events match your filter.
                    </div>
                )}
                
                {groupedEvents.map((group) => (
                    <div key={group.dateLabel} className="glass-panel bg-white/40 dark:bg-black/20 border border-white/40 dark:border-white/5 overflow-hidden">
                        {/* Sticky Date Header */}
                        <div className="bg-white/80 dark:bg-white/5 backdrop-blur-md p-3 md:p-4 border-b border-gray-100 dark:border-white/5 sticky top-0 z-10 flex items-center justify-center md:justify-start">
                            <h3 className="text-sm md:text-lg font-black text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-3">
                                <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-accent-500 shadow-[0_0_10px_rgba(var(--accent-500),0.8)]"></span>
                                {group.dateLabel}
                            </h3>
                        </div>

                        <div className="divide-y divide-gray-100 dark:divide-white/5">
                            {group.events.map(event => (
                                <div key={event.id} className="p-3 md:p-6 flex flex-col md:flex-row md:items-center gap-3 md:gap-6 hover:bg-white/50 dark:hover:bg-white/5 transition-colors group relative overflow-hidden">
                                    {/* Impact Color Indicator Line */}
                                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${event.impact === 'High' ? 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]' : event.impact === 'Medium' ? 'bg-orange-500' : 'bg-blue-500'}`}></div>

                                    <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6 w-full pl-3">
                                        {/* Top Row on Mobile: Time + Currency + Badges */}
                                        <div className="flex items-center justify-between md:w-auto md:justify-start gap-4">
                                            <span className="text-sm md:text-xl font-mono font-bold text-gray-900 dark:text-white tracking-tight">
                                                {new Date(event.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                                            </span>
                                            <div className="flex items-center gap-2 md:hidden">
                                                 <span className="text-[10px] font-black text-gray-800 dark:text-black bg-gray-200 dark:bg-white px-2 py-0.5 rounded">{event.currency}</span>
                                                 {event.impact === 'High' && <span className="text-[9px] font-bold text-red-600 dark:text-red-500 uppercase tracking-wider bg-red-100 dark:bg-red-500/10 px-1.5 py-0.5 rounded border border-red-200 dark:border-red-500/20">High</span>}
                                            </div>
                                        </div>

                                        {/* Event Details */}
                                        <div className="flex-1 min-w-0">
                                            <div className="hidden md:flex items-center gap-3 mb-1">
                                                <span className="text-[10px] font-black text-gray-800 dark:text-black bg-gray-200 dark:bg-white px-2 py-0.5 rounded">{event.currency}</span>
                                                {event.impact === 'High' && <span className="text-[10px] font-bold text-red-600 dark:text-red-500 uppercase tracking-widest border border-red-200 dark:border-red-500/30 px-2 py-0.5 rounded bg-red-100 dark:bg-red-500/10">High Impact</span>}
                                            </div>
                                            <h3 className="text-sm md:text-lg font-bold text-gray-800 dark:text-white group-hover:text-accent-600 dark:group-hover:text-accent-400 transition-colors truncate">{event.event}</h3>
                                        </div>

                                        {/* Data Points Grid - Tighter layout for mobile */}
                                        <div className="grid grid-cols-3 gap-2 md:gap-8 w-full md:w-auto bg-gray-50 dark:bg-white/5 md:bg-transparent p-2 md:p-0 rounded-lg">
                                            <div className="text-center md:text-right">
                                                <span className="block text-[8px] md:text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">Prev</span>
                                                <span className="text-xs md:text-sm font-mono font-bold text-gray-500 dark:text-gray-400">{event.previous || '-'}</span>
                                            </div>
                                            <div className="text-center md:text-right border-l md:border-none border-gray-200 dark:border-white/5">
                                                <span className="block text-[8px] md:text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">Fcst</span>
                                                <span className="text-xs md:text-sm font-mono font-bold text-gray-900 dark:text-white">{event.forecast || '-'}</span>
                                            </div>
                                            <div className="text-center md:text-right border-l md:border-none border-gray-200 dark:border-white/5">
                                                <span className="block text-[8px] md:text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">Act</span>
                                                <span className="text-xs md:text-sm font-mono font-bold text-accent-600 dark:text-accent-400">{event.actual || '--'}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default NewsPage;
