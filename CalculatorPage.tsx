
import React, { useState } from 'react';
import { DailySummary, Theme } from '../types';

interface CalendarViewProps {
  dailySummaries: { [key: string]: DailySummary & { hasPartials?: boolean } }; 
  onDayClick: (date: string) => void;
  isFullScreen?: boolean;
  onToggleFullScreen: () => void;
  isBlurred?: boolean;
  timeZone?: string;
  displayUnit?: 'currency' | 'percent';
  accountSize?: number;
  theme?: Theme;
}

const CalendarView: React.FC<CalendarViewProps> = ({ 
    dailySummaries, onDayClick, isFullScreen = false, onToggleFullScreen, isBlurred = false, timeZone,
    displayUnit = 'currency', accountSize = 10000, theme = 'light'
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Wk P/L'];
  
  const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  const startDate = new Date(startOfMonth);
  startDate.setDate(startDate.getDate() - startOfMonth.getDay());
  
  const endDate = new Date(endOfMonth);
  endDate.setDate(endDate.getDate() + (6 - endOfMonth.getDay()));

  const calendarDays = [];
  let date = new Date(startDate);

  while (date <= endDate) {
    calendarDays.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }

  const weeks: Date[][] = [];
  for (let i = 0; i < calendarDays.length; i += 7) {
      weeks.push(calendarDays.slice(i, i + 7));
  }
  
  const changeMonth = (offset: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
  };

  const formatValue = (pnl: number) => {
      if (isNaN(pnl)) return '-';

      if (displayUnit === 'percent') {
          // Robust percentage calculation
          if (!accountSize || accountSize === 0) return '0.000%';
          const percent = (pnl / accountSize) * 100;
          const sign = percent > 0 ? '+' : '';
          return `${sign}${percent.toFixed(3)}%`;
      }
      
      const absVal = Math.abs(pnl);
      const sign = pnl < 0 ? '-' : (pnl > 0 ? '+' : '');
      let formattedNumber = '';

      if (absVal >= 1.0e9) {
          formattedNumber = (absVal / 1.0e9).toFixed(3).replace(/\.0+$/, '') + 'B';
      } else if (absVal >= 1.0e6) {
          formattedNumber = (absVal / 1.0e6).toFixed(3).replace(/\.0+$/, '') + 'M';
      } else if (absVal >= 100000) { 
          formattedNumber = (absVal / 1000).toFixed(3).replace(/\.0+$/, '') + 'k';
      } else {
          formattedNumber = absVal.toFixed(2); // Standard 2 decimals for currency
      }

      return `${sign}$${formattedNumber}`;
  };

  return (
    <div className={`flex flex-col h-full w-full ${!isFullScreen ? 'glass-panel p-4 bg-white dark:bg-black/20 border border-white/20 dark:border-white/5' : ''}`}>
      <div className="flex justify-between items-center mb-4 md:mb-6 flex-shrink-0 px-1">
        {/* Navigation */}
        <div className="flex items-center gap-2">
            <button onClick={() => changeMonth(-1)} className="w-8 h-8 flex items-center justify-center bg-gray-100 dark:bg-white/5 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 transition-all font-bold shadow-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"/></svg>
            </button>
        </div>

        <h3 className={`${isFullScreen ? 'text-xl md:text-2xl' : 'text-lg md:text-xl'} font-black text-[#002b5b] dark:text-white tracking-tighter text-center`}>
            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric', timeZone })}
        </h3>

        <div className="flex items-center gap-2">
            <button onClick={() => changeMonth(1)} className="w-8 h-8 flex items-center justify-center bg-gray-100 dark:bg-white/5 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 transition-all font-bold shadow-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"/></svg>
            </button>
            {isFullScreen && (
                <button 
                    onClick={onToggleFullScreen} 
                    className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-lg transition-all transform hover:scale-110 active:scale-95 ml-2"
                    title="Exit Full Screen"
                >
                    <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            )}
            {!isFullScreen && (
                <button onClick={onToggleFullScreen} className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4h4m12 4V4h-4M4 16v4h4m12-4v4h-4" /></svg>
                </button>
            )}
        </div>
      </div>
      
      <div className={`flex-grow overflow-hidden flex flex-col p-1 -mx-1`}>
          <div 
            className="grid grid-cols-8 gap-1.5 md:gap-2 text-center h-full w-full"
            style={{ 
                gridTemplateRows: `auto repeat(${weeks.length}, 1fr)` 
            }}
          >
            {daysOfWeek.map(day => (
              <div key={day} className="font-black text-gray-400 dark:text-gray-500 text-[10px] uppercase tracking-widest py-1 md:py-2 flex items-center justify-center">
                  {day}
              </div>
            ))}

            {weeks.map((week, weekIndex) => {
               const weeklyPnl = week.reduce((total, day) => {
                  const dateKey = day.toISOString().split('T')[0];
                  const summary = dailySummaries[dateKey];
                  return total + (summary ? summary.pnl : 0);
               }, 0);
               const hasTradesThisWeek = weeklyPnl !== 0 || week.some(day => dailySummaries[day.toISOString().split('T')[0]]);

               return (
                  <React.Fragment key={weekIndex}>
                    {week.map((day, dayIndex) => {
                      const dateKey = day.toISOString().split('T')[0];
                      const summary = dailySummaries[dateKey];
                      const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                      const isToday = day.toDateString() === new Date().toDateString();
                      const pnl = summary ? summary.pnl : 0;
                      const isClickable = !!summary;

                      let cellStyle = 'bg-white/50 dark:bg-white/5 border-gray-100 dark:border-white/5';
                      let textColor = 'text-gray-900 dark:text-gray-100';

                      if (summary) {
                        if (pnl > 0) {
                            cellStyle = 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30';
                            textColor = 'text-emerald-700 dark:text-emerald-400';
                        } else if (pnl < 0) {
                            cellStyle = 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30';
                            textColor = 'text-rose-700 dark:text-rose-400';
                        }
                      }

                      return (
                        <div
                          key={dayIndex}
                          onClick={() => isClickable && onDayClick(dateKey)}
                          className={`relative rounded-xl md:rounded-2xl p-2 md:p-3 flex flex-col justify-between items-start text-left transition-all duration-300 border min-h-0 ${isToday ? 'ring-2 ring-accent-500 z-10 shadow-lg scale-[1.01]' : 'hover:shadow-md'} ${isClickable ? 'cursor-pointer hover:scale-[1.005]' : ''} ${!isCurrentMonth ? 'opacity-20' : ''} ${cellStyle}`}
                        >
                          <span className={`font-black text-[10px] md:text-xs ${isToday ? 'text-accent-600' : 'text-gray-400'}`}>{day.getDate()}</span>
                          
                          {summary && (
                            <div className="w-full mt-auto">
                              <p className={`font-black tracking-tighter truncate leading-tight ${isFullScreen ? 'text-sm md:text-xl' : 'text-xs md:text-base'} ${textColor} ${isBlurred ? 'blur-sm' : ''}`}>
                                {formatValue(pnl)}
                              </p>
                              <p className="hidden md:block text-[8px] font-bold opacity-60 uppercase tracking-widest mt-0.5">{summary.tradeCount} Trades</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    
                     <div className={`rounded-xl md:rounded-2xl p-2 md:p-3 flex flex-col justify-center items-center text-center transition-all duration-300 border min-h-0 ${!hasTradesThisWeek ? 'border-transparent bg-gray-50/20 dark:bg-white/5 opacity-10' : (weeklyPnl > 0 ? 'bg-emerald-600/10 border-emerald-500/40' : (weeklyPnl < 0 ? 'bg-rose-600/10 border-rose-500/40' : 'bg-gray-500/10 border-gray-500/30'))}`}>
                        {hasTradesThisWeek && (
                            <>
                                <span className="hidden md:block text-[8px] uppercase font-black text-gray-400 tracking-widest mb-1">Weekly P/L</span>
                                <p className={`font-black tracking-tighter leading-tight ${isFullScreen ? 'text-sm md:text-xl' : 'text-xs md:text-base'} ${isBlurred ? 'blur-sm' : ''} ${weeklyPnl > 0 ? 'text-emerald-500' : (weeklyPnl < 0 ? 'text-rose-500' : 'text-gray-400')}`}>
                                    {formatValue(weeklyPnl)}
                                </p>
                            </>
                        )}
                    </div>
                  </React.Fragment>
               )
            })}
          </div>
      </div>
    </div>
  );
};

export default CalendarView;
