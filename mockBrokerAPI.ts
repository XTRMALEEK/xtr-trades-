
import React, { useMemo } from 'react';
import { Trade, Account, TradeStatus, Theme } from '../types';
import CalendarView from '../components/CalendarView';
import { calculatePnl } from '../utils/tradeCalculations';

interface CalendarPageProps {
    trades: Trade[];
    account: Account;
    onDayClick: (date: string) => void;
    theme: Theme;
    onBack: () => void;
    displayUnit: 'currency' | 'percent';
}

const CalendarPage: React.FC<CalendarPageProps> = ({ trades, account, onDayClick, theme, onBack, displayUnit }) => {
    
    const dailySummariesWithPartials = useMemo(() => {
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

    return (
        <div className="fixed inset-0 z-[100] bg-[#f8f9fa] dark:bg-[#0c0d0e] flex flex-col animate-fade-in overflow-hidden h-screen w-screen">
            {/* Main Content Area - Forced to fill available height with no scroll */}
            <div className="flex-grow p-2 md:p-6 overflow-hidden w-full h-full flex flex-col">
                <div className="flex-grow bg-white dark:bg-[#15171a] rounded-[1.5rem] md:rounded-[2.5rem] shadow-2xl p-4 md:p-8 border border-gray-100 dark:border-white/5 flex flex-col overflow-hidden">
                    <CalendarView 
                        dailySummaries={dailySummariesWithPartials} 
                        onDayClick={onDayClick} 
                        isFullScreen={true}
                        onToggleFullScreen={onBack}
                        timeZone={account.timeZone}
                        displayUnit={displayUnit}
                        accountSize={account.size}
                        theme={theme}
                    />
                </div>
            </div>
        </div>
    );
};

export default CalendarPage;
