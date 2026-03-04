
import React, { useState } from 'react';
import { Trade, TradeStatus, TradeDirection } from '../types';
import { calculatePnl } from '../utils/tradeCalculations';

interface TradeGalleryProps {
  trades: Trade[];
  onSelectTrade: (trade: Trade) => void;
  currency: string;
  timeZone?: string;
}

const TradeGallery: React.FC<TradeGalleryProps> = ({ trades, onSelectTrade, currency, timeZone }) => {
  const [viewMode, setViewMode] = useState<'screenshot' | 'pnl'>('screenshot');
  const sortedTrades = [...trades].sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());

  if (trades.length === 0) {
      return (
          <div className="text-center py-20 glass-panel">
              <p className="text-lg text-gray-500">No trades match your filters.</p>
          </div>
      );
  }

  return (
    <div className="pb-8">
      {/* View Toggle */}
      <div className="flex justify-end mb-6">
        <div className="bg-gray-100 dark:bg-white/5 p-1 rounded-xl flex gap-1">
            <button
                onClick={() => setViewMode('screenshot')}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                    viewMode === 'screenshot' 
                    ? 'bg-white text-gray-900 shadow-sm dark:bg-white/10 dark:text-white' 
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
            >
                Charts
            </button>
            <button
                onClick={() => setViewMode('pnl')}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                    viewMode === 'pnl' 
                    ? 'bg-white text-gray-900 shadow-sm dark:bg-white/10 dark:text-white' 
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
            >
                P&L
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-fade-in">
        {sortedTrades.map(trade => {
          const pnl = calculatePnl(trade);
          const isWin = pnl >= 0;
          const entryDate = new Date(trade.entryDate);
          
          const dateStr = entryDate.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', timeZone });
          const timeStr = entryDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone });

          return (
            <div 
              key={trade.id} 
              onClick={() => onSelectTrade(trade)}
              className="group glass-card relative overflow-hidden flex flex-col cursor-pointer h-full hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              {/* Media Section */}
              <div className="relative aspect-video bg-gray-200 dark:bg-black/20 overflow-hidden border-b border-white/10">
                {viewMode === 'screenshot' ? (
                    <>
                        {trade.screenshot ? (
                            <img 
                            src={trade.screenshot} 
                            alt={`${trade.ticker} chart`} 
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100/50 dark:bg-white/5">
                                <svg className="w-10 h-10 opacity-20 mb-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd"></path></svg>
                                <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">No Chart</span>
                            </div>
                        )}
                    </>
                ) : (
                    <div className={`w-full h-full flex flex-col items-center justify-center transition-transform duration-700 group-hover:scale-105 ${
                        trade.status === TradeStatus.Closed
                            ? isWin ? 'bg-green-500/10 dark:bg-green-500/5' : 'bg-red-500/10 dark:bg-red-500/5'
                            : 'bg-accent-500/10 dark:bg-accent-500/5'
                    }`}>
                        {trade.status === TradeStatus.Closed ? (
                            <span className={`text-3xl md:text-4xl font-black tracking-tighter ${isWin ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                {pnl > 0 ? '+' : ''}{pnl !== undefined && pnl !== null ? pnl.toLocaleString('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }) : '$0'}
                            </span>
                        ) : (
                            <span className="text-2xl font-black text-accent-500 uppercase tracking-widest opacity-80">
                                OPEN
                            </span>
                        )}
                        {trade.status === TradeStatus.Closed && (
                            <span className={`text-[10px] font-bold uppercase tracking-widest mt-1 opacity-60 ${isWin ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                                Net P&L
                            </span>
                        )}
                    </div>
                )}
                
                {/* Overlay Gradient on Hover (Subtle) */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>

                {/* Badges */}
                <div className="absolute top-2 left-2 flex gap-1 z-10">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider text-white shadow-sm backdrop-blur-md ${trade.direction === TradeDirection.Long ? 'bg-blue-500/90' : 'bg-orange-500/90'}`}>
                      {trade.direction}
                    </span>
                </div>
              </div>

              {/* Content Section */}
              <div className="p-4 flex flex-col gap-2 flex-grow">
                <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-none">{trade.ticker}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{dateStr} • {timeStr}</p>
                    </div>
                    {/* Small PnL indicator always visible for reference */}
                    <div className="text-right">
                       {trade.status === TradeStatus.Closed ? (
                           <span className={`block text-lg font-bold ${isWin ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                               {pnl > 0 ? '+' : ''}{pnl !== undefined && pnl !== null ? pnl.toLocaleString('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }) : '$0'}
                           </span>
                       ) : (
                           <span className="text-xs font-bold text-accent-500 bg-accent-100 dark:bg-accent-900/30 px-2 py-1 rounded-full">OPEN</span>
                       )}
                    </div>
                </div>

                <div className="mt-auto flex items-center gap-2 pt-3 border-t border-gray-100 dark:border-white/5">
                   <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Strategy</span>
                   <span className="text-xs font-medium text-gray-600 dark:text-gray-300 truncate">{trade.strategy}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TradeGallery;
