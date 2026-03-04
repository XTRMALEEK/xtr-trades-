
import React, { useState } from 'react';
import { Trade, TradeStatus, Theme } from '../types';
import { calculatePnl, calculateTradeDuration, formatMinutesToHuman, formatValue as formatValueUtil } from '../utils/tradeCalculations';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, PieChart, Pie, Legend, ReferenceLine } from 'recharts';
import TradeExecutionChart from './TradeExecutionChart';
import Certificate from './Certificate';
import { useStickyState } from '../hooks/useStickyState';

interface FullTradeDetailViewProps {
  trade: Trade;
  onClose: () => void;
  onEdit: (trade: Trade) => void;
  theme: Theme;
  currency: string;
  timeZone?: string;
  onDelete?: () => void;
  certificatePreference?: 'currency' | 'percent' | 'both';
  accountBalance: number;
  userId?: string | null;
  displayUnit: 'currency' | 'percent';
  // Optional access to full account settings if needed in future, currently relying on passed preferences
}

const DetailRow: React.FC<{ label: string; value?: string | number | null; icon?: React.ReactNode }> = ({ label, value, icon }) => {
  if (value === undefined || value === '' || value === null) return null;
  return (
    <div className="flex flex-col py-1">
        <dt className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">{label}</dt>
        <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100">{value}</dd>
    </div>
  );
};

const Section: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode }> = ({ title, children, icon }) => (
    <div className="glass-panel p-5 bg-white/40 dark:bg-white/5">
        <h3 className="flex items-center text-sm font-bold text-gray-900 dark:text-white mb-4 uppercase tracking-wide border-b border-gray-200 dark:border-white/10 pb-2">
            {icon && <span className="mr-2">{icon}</span>}
            {title}
        </h3>
        <div className="grid grid-cols-2 gap-y-4 gap-x-8">
            {children}
        </div>
    </div>
);

const MetricCard: React.FC<{ title: string; value: string; color?: string }> = ({ title, value, color = 'text-gray-900 dark:text-gray-100'}) => (
    <div className="glass-panel p-4 text-center bg-white/60 dark:bg-white/5">
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">{title}</h4>
        <p className={`text-xl font-bold ${color}`}>{value}</p>
    </div>
);


const FullTradeDetailView: React.FC<FullTradeDetailViewProps> = ({ trade, onClose, onEdit, theme, currency, timeZone, onDelete, certificatePreference, accountBalance, userId, displayUnit }) => {
  const [isScreenshotModalOpen, setIsScreenshotModalOpen] = useState(false);
  const [isChecklistExpanded, setIsChecklistExpanded] = useStickyState(false, 'ui_tradeDetail_checklistExpanded', userId);
  const [isFullPage, setIsFullPage] = useState(false);
  
  // Try to read global settings from localStorage for certificate format since it's not passed as a direct prop yet
  let certFormat = 'png';
  let certTheme: 'light' | 'dark' = 'light';
  try {
      // Find the account object in storage to get preferences. This is a bit hacky but works without refactoring App.tsx completely.
      // Ideally, the parent passes 'account' prop.
      // For now, let's use the local storage sticky state if available, or default.
      // Actually, we can respect the `theme` passed as prop for default visual, but we want the configured setting.
      // Let's use a local state that defaults to the passed theme, but allows toggling.
  } catch {}

  const [localCertTheme, setLocalCertTheme] = useState<'light' | 'dark'>(theme === 'dim' ? 'dark' : (theme as 'light'|'dark'));

  const pnl = calculatePnl(trade);
  const isWin = pnl >= 0;
  const duration = calculateTradeDuration(trade);
  
  const handleDownloadImage = () => {
    const svgContainer = document.getElementById('trade-certificate-hidden');
    const svgNode = svgContainer?.querySelector('svg');
    if (!svgNode) return;
    const svgString = new XMLSerializer().serializeToString(svgNode);
    const encodedData = btoa(unescape(encodeURIComponent(svgString)));
    const img = new Image();
    img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2; // High res export
        canvas.width = svgNode.width.baseVal.value * scale;
        canvas.height = svgNode.height.baseVal.value * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const a = document.createElement('a');
            
            // Note: In a real implementation we should pass the account.certificateFileFormat preference here.
            // Assuming PNG default for now or extracting if we had the account prop. 
            // We can check if the user wanted JPG by looking at the filename or similar.
            // For now defaulting to PNG unless specific request logic is added to props.
            a.href = canvas.toDataURL('image/png');
            a.download = `XTR_Trade_${trade.ticker}_${localCertTheme}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    };
    img.src = `data:image/svg+xml;base64,${encodedData}`;
  };

  const checklistPassedCount = trade.checklistSnapshot ? trade.checklistSnapshot.filter(i => i.isChecked).length : 0;
  const checklistTotalCount = trade.checklistSnapshot ? trade.checklistSnapshot.length : 0;
  const checklistPercentage = checklistTotalCount > 0 ? Math.round((checklistPassedCount / checklistTotalCount) * 100) : 0;

  const formatValue = (val: number) => {
      if (displayUnit === 'percent') {
          return `${((val / accountBalance) * 100).toFixed(2)}%`;
      }
      return val.toLocaleString('en-US', { style: 'currency', currency });
  };

  // --- RENDER STANDARD MODAL MODE ---
  return (
    <div 
        className="fixed inset-0 z-50 flex justify-center items-center p-0 md:p-4 bg-black/70 backdrop-blur-md animate-fade-in"
        onClick={onClose}
    >
        <div 
            className="glass w-full h-full md:h-auto md:max-w-5xl md:max-h-[90vh] flex flex-col shadow-2xl overflow-hidden rounded-none md:rounded-3xl"
            onClick={e => e.stopPropagation()}
        >
            {/* Header */}
            <div className="relative z-20 flex justify-between items-center p-4 md:p-6 border-b border-white/10 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl">
                <div className="flex items-center gap-2 md:gap-4">
                    <button 
                        onClick={onClose} 
                        className="p-2 -ml-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-gray-600 dark:text-gray-300 md:hidden"
                        aria-label="Back"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center text-xl md:text-2xl font-bold text-white shadow-lg flex-shrink-0 ${isWin ? 'bg-green-500' : 'bg-red-500'}`}>
                        {trade.ticker.slice(0, 1)}
                    </div>
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white leading-none">{trade.ticker}</h2>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded text-white ${trade.direction === 'Long' ? 'bg-green-500' : 'bg-red-500'}`}>{trade.direction}</span>
                            <span className="text-xs text-gray-500 font-medium">{trade.strategy}</span>
                            {trade.grade && (
                                <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 border border-indigo-200">
                                    Grade: {trade.grade}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex gap-2 md:gap-3">
                    {onDelete && (
                        <button onClick={onDelete} className="hidden md:block px-4 py-2 rounded-lg bg-red-100 dark:bg-red-900/20 hover:bg-red-200 dark:hover:bg-red-900/40 text-sm font-bold text-red-600 dark:text-red-400 transition-colors">
                            Delete
                        </button>
                    )}
                    <button onClick={() => onEdit(trade)} className="px-3 py-1.5 md:px-4 md:py-2 rounded-lg bg-white/20 hover:bg-white/30 text-sm font-bold text-gray-800 dark:text-white transition-colors">Edit</button>
                    <button onClick={onClose} className="hidden md:flex w-9 h-9 rounded-full bg-black/10 hover:bg-black/20 items-center justify-center transition-colors">&times;</button>
                </div>
            </div>

            <div className="overflow-y-auto p-4 md:p-6 custom-scrollbar space-y-6 flex-1 bg-white/50 dark:bg-black/20">
                 {/* Execution Chart */}
                 {trade.status === TradeStatus.Closed && (
                    <div className="glass-panel p-4 bg-white/50 dark:bg-white/5">
                       <TradeExecutionChart trade={trade} theme={theme} timeZone={timeZone} />
                    </div>
                )}

                {/* KPI Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <MetricCard title="Net P/L" value={formatValue(pnl)} color={isWin ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'} />
                    <MetricCard title="R-Multiple" value={trade.rMultiple?.toFixed(2) ?? '-'} />
                    <MetricCard title="Return" value={trade.risk && Math.abs(trade.risk) > 0 ? `${(pnl / Math.abs(trade.risk)).toFixed(1)}R` : '-'} />
                    <MetricCard title="Duration" value={duration} />
                </div>

                {/* Checklist Visualization */}
                {trade.checklistSnapshot && trade.checklistSnapshot.length > 0 && (
                    <div className="glass-panel overflow-hidden bg-white/40 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                        <button 
                            onClick={() => setIsChecklistExpanded(!isChecklistExpanded)}
                            className="w-full p-4 flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                </div>
                                <div className="text-left">
                                    <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide">Execution Compliance (Checklist)</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{checklistPercentage}% Compliance ({checklistPassedCount}/{checklistTotalCount})</p>
                                </div>
                            </div>
                            <svg className={`w-5 h-5 text-gray-400 transition-transform ${isChecklistExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                        </button>
                        
                        {isChecklistExpanded && (
                            <div className="p-4 border-t border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-black/20">
                                <div className="mb-3 text-xs text-gray-500 uppercase font-bold tracking-wide">Rules Snapshot at Entry</div>
                                <ul className="space-y-2">
                                    {trade.checklistSnapshot.map(item => (
                                        <li key={item.id} className="flex items-start gap-3 text-sm">
                                            <div className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center border ${item.isChecked ? 'bg-green-500 border-green-500' : 'border-gray-400 dark:border-gray-600'}`}>
                                                {item.isChecked && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                                            </div>
                                            <span className={`${item.isChecked ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'} ${item.isMandatory && !item.isChecked ? 'text-red-500 font-bold' : ''}`}>
                                                {item.text}
                                                {item.isMandatory && !item.isChecked && <span className="ml-2 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded">CRITICAL MISS</span>}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                     <Section title="Trade Details">
                        <DetailRow label="Entry Price" value={trade.entryPrice.toFixed(2)} />
                        <DetailRow label="Final Exit Price" value={trade.exitPrice?.toFixed(2)} />
                        <DetailRow label="Total Quantity" value={trade.quantity} />
                        <DetailRow label="Commission" value={trade.commission} />
                        <DetailRow label="Stop Loss" value={trade.stopLoss?.toFixed(2)} />
                        <DetailRow label="Take Profit" value={trade.takeProfit?.toFixed(2)} />
                     </Section>
                     
                     <div className="space-y-6">
                         <Section title="Context & Psychology">
                             <DetailRow label="Outcome" value={trade.outcomeType} />
                             <DetailRow label="Confidence" value={trade.confidence ? `${trade.confidence}/5` : '-'} />
                             <DetailRow label="Mood" value={trade.mood} />
                             <DetailRow label="Timeframe" value={trade.timeframe} />
                             <DetailRow label="Market Condition" value={trade.marketCondition} />
                         </Section>

                         <Section title="Qualitative">
                             <div className="col-span-2 space-y-2">
                                 <DetailRow label="Setup" value={trade.tradeSetup} />
                                 <DetailRow label="Entry Reason" value={trade.entryReason} />
                                 <DetailRow label="Exit Reason" value={trade.exitReason} />
                                 <DetailRow label="Notes" value={trade.notes} />
                                 <DetailRow label="Tags" value={trade.tags} />
                             </div>
                         </Section>
                     </div>
                </div>

                 <div className="flex flex-col sm:flex-row justify-end items-center gap-4 pt-6 border-t border-gray-100 dark:border-white/5 mt-4">
                    {/* Certificate Controls */}
                    <div className="flex items-center gap-2 bg-gray-100 dark:bg-white/5 p-1 rounded-lg">
                        <button 
                            onClick={() => setLocalCertTheme('light')} 
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${localCertTheme === 'light' ? 'bg-white text-gray-900 shadow' : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'}`}
                        >
                            Light
                        </button>
                        <button 
                            onClick={() => setLocalCertTheme('dark')} 
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${localCertTheme === 'dark' ? 'bg-black text-white shadow' : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'}`}
                        >
                            Dark
                        </button>
                    </div>
                    
                    <button onClick={handleDownloadImage} className="glass-button py-2.5 px-6 text-sm font-bold flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        Download Certificate
                    </button>
                </div>
            </div>
            
            {/* Hidden Certificate Generator Container */}
            <div id="trade-certificate-hidden" className="fixed -left-[9999px] top-0 opacity-0 pointer-events-none -z-10">
                <Certificate 
                    trade={trade} 
                    displayMode={certificatePreference || (displayUnit === 'percent' ? 'percent' : 'currency')} 
                    accountBalance={accountBalance} 
                    theme={localCertTheme} 
                />
            </div>

            {isScreenshotModalOpen && (
                <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 backdrop-blur-xl" onClick={() => setIsScreenshotModalOpen(false)}>
                    <img src={trade.screenshot} alt="Fullscreen" className="max-w-full max-h-full rounded-lg shadow-2xl" />
                </div>
            )}
        </div>
    </div>
  );
};

export default FullTradeDetailView;
