
import React, { useState } from 'react';
import { Trade, TradeStatus, AssetType, Theme } from '../types';
import { calculatePnl } from '../utils/tradeCalculations';
import TradeExecutionChart from './TradeExecutionChart';

interface TradeListProps {
  trades: Trade[];
  onSelectTrade: (trade: Trade) => void;
  currency: string;
  isBlurred?: boolean;
  timeZone?: string;
  isCompact?: boolean;
  theme?: Theme;
  onDeleteTrade?: (id: string) => void;
  displayUnit?: 'currency' | 'percent';
  accountSize?: number;
}

const TradeList: React.FC<TradeListProps> = ({ 
    trades, onSelectTrade, currency, isBlurred = false, timeZone, 
    isCompact = false, theme = 'dark', onDeleteTrade, displayUnit = 'currency', accountSize = 10000 
}) => {
  const sortedTrades = [...trades].sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());
  const [expandedTradeId, setExpandedTradeId] = useState<string | null>(null);

  const toggleExpand = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setExpandedTradeId(prev => prev === id ? null : id);
  };

  const formatPnl = (pnl: number | undefined | null) => {
      if (pnl === undefined || pnl === null || isNaN(pnl)) return displayUnit === 'percent' ? '0.00%' : '$0';
      if (displayUnit === 'percent') {
          const percent = (pnl / (accountSize || 1)) * 100;
          return `${percent > 0 ? '+' : ''}${percent.toFixed(2)}%`;
      }
      return pnl.toLocaleString('en-US', { style: 'currency', currency, minimumFractionDigits: 0 });
  };

  if (trades.length === 0) {
      return (
          <div className="text-center py-20">
              <div className="inline-flex p-6 rounded-full bg-gray-100 dark:bg-white/5 mb-4">
                  <svg className="w-8 h-8 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
              </div>
              <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">No trades logged yet.</p>
          </div>
      );
  }

  return (
    <div className="w-full">
      {/* --- DESKTOP TABLE VIEW --- */}
      <div className="hidden md:block overflow-visible p-2">
        <table className="min-w-full border-separate border-spacing-y-3">
          <thead className="text-xs uppercase tracking-widest text-gray-400 dark:text-gray-500">
            <tr>
              <th className="w-8"></th>
              <th className="text-left px-4 py-2 font-bold">Date</th>
              <th className="text-left px-4 py-2 font-bold">Ticker</th>
              <th className="text-left px-4 py-2 font-bold">Dir</th>
              <th className="text-left px-4 py-2 font-bold">Result</th>
              {!isCompact && <th className="text-left px-4 py-2 font-bold">Strategy</th>}
              {!isCompact && <th className="text-left px-4 py-2 font-bold">Grade</th>}
            </tr>
          </thead>
          <tbody>
            {sortedTrades.map(trade => {
              const pnl = calculatePnl(trade);
              const isWin = pnl > 0;
              const isExpanded = expandedTradeId === trade.id;
              const canShowChart = trade.status === TradeStatus.Closed && (trade.exitPrice || (trade.partials && trade.partials.length > 0));

              return (
                <React.Fragment key={trade.id}>
                    <tr 
                      className={`group cursor-pointer transition-all duration-300 hover:scale-[1.01] relative ${isExpanded ? 'bg-white shadow-xl dark:bg-surface-raised' : 'bg-white dark:bg-surface hover:bg-gray-50 dark:hover:bg-[#2C2C2E]'} shadow-sm rounded-2xl border border-transparent dark:border-white/5`}
                      onClick={() => onSelectTrade(trade)}
                    >
                      {/* Left Border Accent */}
                      <td className="p-0 relative rounded-l-2xl overflow-hidden">
                          <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${trade.status === 'Closed' ? (isWin ? 'bg-emerald-500' : 'bg-rose-500') : 'bg-accent-500'}`}></div>
                      </td>
                      
                      <td className="px-4 py-5 whitespace-nowrap text-sm font-medium text-gray-600 dark:text-gray-300">
                          {new Date(trade.entryDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone })}
                      </td>
                      
                      <td className="px-4 py-5 whitespace-nowrap">
                          <span className="font-black text-base text-gray-900 dark:text-white tracking-tight">{trade.ticker}</span>
                      </td>
                      
                      <td className="px-4 py-5 whitespace-nowrap">
                          <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-md ${trade.direction === 'Long' ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'}`}>
                              {trade.direction}
                          </span>
                      </td>
                      
                      <td className={`px-4 py-5 whitespace-nowrap font-black text-base ${isWin ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'} ${isBlurred ? 'blur-sm' : ''}`}>
                        {trade.status === 'Closed' ? formatPnl(pnl) : <span className="text-accent-500 text-xs">OPEN</span>}
                      </td>
                      
                      {!isCompact && (
                          <>
                              <td className="px-4 py-5 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{trade.strategy}</td>
                              <td className="px-4 py-5 whitespace-nowrap rounded-r-2xl relative">
                                  {trade.grade ? (
                                      <span className="text-[10px] font-bold px-2 py-1 rounded border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300">{trade.grade}</span>
                                  ) : <span className="text-gray-400">-</span>}
                                  {canShowChart && (
                                      <button 
                                          onClick={(e) => toggleExpand(e, trade.id)}
                                          className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                                      >
                                          <svg className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                                      </button>
                                  )}
                              </td>
                          </>
                      )}
                    </tr>
                    
                    {isExpanded && canShowChart && (
                        <tr className="animate-fade-in-up">
                            <td colSpan={isCompact ? 5 : 7} className="p-0">
                                <div className="mx-4 mb-4 bg-gray-50 dark:bg-[#151515] border-x border-b border-gray-200 dark:border-white/5 rounded-b-2xl p-6 shadow-inner relative top-[-10px] pt-8 -z-10">
                                    <TradeExecutionChart trade={trade} theme={theme} timeZone={timeZone} />
                                </div>
                            </td>
                        </tr>
                    )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* --- MOBILE CARD VIEW --- */}
      <div className="md:hidden space-y-4">
        {sortedTrades.map(trade => {
            const pnl = calculatePnl(trade);
            const isWin = pnl >= 0;

            return (
                <div 
                    key={trade.id}
                    onClick={() => onSelectTrade(trade)}
                    className="glass-card relative overflow-hidden rounded-[1.5rem] p-5 active:scale-[0.98] transition-transform duration-200 border-l-0 bg-white dark:bg-surface"
                >
                    {/* Glowing Left Border */}
                    <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${trade.status === 'Closed' ? (isWin ? 'bg-emerald-500' : 'bg-rose-500') : 'bg-accent-500'}`}></div>

                    <div className="flex justify-between items-start mb-4 pl-3">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">{trade.ticker}</h3>
                                <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${trade.direction === 'Long' ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'}`}>{trade.direction}</span>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide">{new Date(trade.entryDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} • {trade.strategy}</p>
                        </div>
                        <div className="text-right">
                            <div className={`text-2xl font-black tracking-tighter ${isWin ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'} ${isBlurred ? 'blur-sm' : ''}`}>
                                {trade.status === 'Closed' ? formatPnl(pnl) : '--'}
                            </div>
                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">{trade.status}</div>
                        </div>
                    </div>
                </div>
            );
        })}
      </div>
    </div>
  );
};

export default TradeList;
