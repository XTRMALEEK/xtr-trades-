
import React from 'react';
import { Trade, TradeStatus } from '../types';
import { calculatePnl } from '../utils/tradeCalculations';

interface TradeDetailModalProps {
  date: string;
  trades: Trade[];
  onClose: () => void;
  onSelectTrade: (trade: Trade) => void;
  currency: string;
  timeZone?: string;
  onDeleteTrade?: (id: string) => void;
}

const DetailItem: React.FC<{ label: string; value?: string | number; className?: string }> = ({ label, value, className = '' }) => {
    if (value === undefined || value === '' || value === null) return null;
    return (
        <div className={className}>
            <span className="font-bold text-gray-500 text-xs uppercase tracking-wide">{label}</span>
            <span className="text-gray-900 dark:text-white ml-2 text-sm">{value}</span>
        </div>
    );
};


const TradeDetailModal: React.FC<TradeDetailModalProps> = ({ date, trades, onClose, onSelectTrade, currency, timeZone, onDeleteTrade }) => {
  return (
    <div 
        className="fixed inset-0 z-50 flex justify-center items-center p-0 md:p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
    >
      <div 
        className="glass w-full h-full md:h-auto md:max-w-3xl md:max-h-[85vh] flex flex-col shadow-2xl rounded-none md:rounded-3xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header with Back Button */}
        <div className="relative z-20 flex justify-between items-center p-4 md:p-6 border-b border-white/10 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl">
            <div className="flex items-center gap-3">
                <button 
                    onClick={onClose} 
                    className="md:hidden p-2 -ml-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-gray-600 dark:text-gray-300"
                    aria-label="Back"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {new Date(date + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone })}
                </h2>
            </div>
            <button onClick={onClose} className="hidden md:flex w-8 h-8 rounded-full bg-gray-200 dark:bg-white/10 items-center justify-center hover:bg-gray-300 dark:hover:bg-white/20 transition-colors">&times;</button>
        </div>

        <div className="overflow-y-auto p-4 md:p-6 custom-scrollbar flex-1 bg-white/50 dark:bg-black/20">
          {trades.length > 0 ? (
            <div className="space-y-4">
              {trades.map(trade => {
                const pnl = calculatePnl(trade);
                const isWin = pnl > 0;
                return (
                  <div key={trade.id} className="relative group">
                      <button
                        onClick={() => onSelectTrade(trade)}
                        className="w-full text-left p-5 glass-card bg-white/80 dark:bg-gray-800/60 hover:bg-white dark:hover:bg-gray-800 border border-white/20 dark:border-white/5 shadow-sm"
                      >
                        <div className="flex justify-between items-start gap-4 mb-4">
                            <div>
                                <span className={`text-lg font-bold ${trade.direction === 'Long' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                    {trade.direction} {trade.ticker}
                                </span>
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mt-1">{trade.assetType} • {trade.strategy}</p>
                            </div>
                            <div className={`text-xl font-bold ${isWin ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {trade.status === TradeStatus.Closed ? (pnl !== undefined && pnl !== null ? pnl.toLocaleString('en-US', { style: 'currency', currency: currency }) : '$0') : trade.status}
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-black/5 dark:bg-black/20 p-3 rounded-lg">
                            <DetailItem label="Entry" value={trade.entryPrice.toFixed(2)} />
                            <DetailItem label="Exit" value={trade.exitPrice?.toFixed(2)} />
                            <DetailItem label="Qty" value={trade.quantity} />
                            <DetailItem label="R:R" value={trade.rewardToRiskRatio} />
                        </div>
                        
                        {trade.screenshot && (
                            <div className="mt-4 rounded-lg overflow-hidden h-24 w-full relative">
                                <img src={trade.screenshot} alt="Chart" className="w-full h-full object-cover opacity-80" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-2">
                                    <span className="text-white text-xs font-bold">Has Screenshot</span>
                                </div>
                            </div>
                        )}
                      </button>
                      {onDeleteTrade && (
                          <button
                              onClick={(e) => { e.stopPropagation(); onDeleteTrade(trade.id); }}
                              className="absolute top-4 right-4 p-2 bg-red-100 dark:bg-red-900/30 text-red-500 hover:bg-red-200 dark:hover:bg-red-900/50 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                              title="Delete Trade"
                          >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                      )}
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No trades found for this day.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TradeDetailModal;
