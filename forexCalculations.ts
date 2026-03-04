
import React, { useMemo } from 'react';
import { Trade, TradeStatus, AssetType, TradeDirection, PlaybookStrategy } from '../types';
import AnalyticsView from '../components/AnalyticsView';
import { useStickyState } from '../hooks/useStickyState';

interface AnalyticsPageProps {
    trades: Trade[];
    playbookStrategies: PlaybookStrategy[];
    accountSize: number;
    currency: string;
    defaultDisplayUnit?: 'currency' | 'percent';
    onDayClick: (date: string) => void;
    theme: 'light' | 'dark';
    userId?: string | null;
    selectedAccountId?: string | null;
    displayUnit: 'currency' | 'percent';
    onDisplayUnitChange: (unit: 'currency' | 'percent') => void;
}

const AnalyticsPage: React.FC<AnalyticsPageProps> = (props) => {
    const { trades, accountSize, theme, userId, selectedAccountId, displayUnit, onDisplayUnitChange } = props;

    const filteredTrades = useMemo(() => {
        return trades.filter(t => t.status === TradeStatus.Closed).sort((a, b) => new Date(a.entryDate).getTime() - new Date(b.entryDate).getTime());
    }, [trades]);

    return (
        <div className="max-w-[1800px] mx-auto pb-24 animate-fade-in px-6 md:px-12 pt-12">
            {/* Minimalist Header - Left Aligned */}
            <div className="flex flex-col items-start mb-16 gap-8 border-b border-gray-200 dark:border-white/10 pb-8">
                <div>
                    <h1 className="text-7xl md:text-9xl font-black text-black dark:text-white tracking-tighter mb-4 leading-[0.85]">
                        PERFORMANCE<br/><span className="text-gray-300 dark:text-gray-800">LAB</span>
                    </h1>
                    
                    <div className="flex flex-col md:flex-row md:items-end gap-8 mt-8">
                        <div className="border-l-2 border-black dark:border-white pl-4">
                            <p className="text-black dark:text-white font-bold text-sm uppercase tracking-[0.2em] mb-1">
                                Data Analysis
                            </p>
                            <p className="text-gray-400 font-mono text-xs">
                                {filteredTrades.length} Executions Processed
                            </p>
                        </div>

                        {/* Minimalist Toggle */}
                        <div className="flex items-center gap-1">
                            <button 
                                onClick={() => onDisplayUnitChange('currency')} 
                                className={`px-6 py-2 text-[10px] font-bold uppercase tracking-[0.15em] transition-all duration-300 border ${displayUnit === 'currency' ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white' : 'bg-transparent text-gray-400 border-gray-200 dark:border-white/10 hover:border-gray-400'}`}
                            >
                                Currency
                            </button>
                            <button 
                                onClick={() => onDisplayUnitChange('percent')} 
                                className={`px-6 py-2 text-[10px] font-bold uppercase tracking-[0.15em] transition-all duration-300 border ${displayUnit === 'percent' ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white' : 'bg-transparent text-gray-400 border-gray-200 dark:border-white/10 hover:border-gray-400'}`}
                            >
                                Percent
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <AnalyticsView 
                trades={filteredTrades} 
                theme={theme} 
                displayUnit={displayUnit} 
                accountSize={accountSize} 
            />
        </div>
    );
};

export default AnalyticsPage;
