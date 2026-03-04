
import React, { useState, useMemo, useEffect } from 'react';
import { Account, Trade, TradeStatus, AssetType } from '../types';
import { calculatePnl } from '../utils/tradeCalculations';
import { calculatePositionSize } from '../utils/forexCalculations';
import { MARKET_SYMBOLS } from '../utils/marketData';
import { useStickyState } from '../hooks/useStickyState';

interface RiskCalculatorToolProps {
    account: Account;
    trades: Trade[];
    userId?: string | null;
}

type RiskPreset = {
    riskPercent: string;
    stopLossPips: string;
    stopLossRangeEnd: string;
};

const inputClasses = "w-full bg-gray-50/50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3 text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-4 focus:ring-accent-500/10 focus:border-accent-500 transition-all shadow-inner";
const labelClasses = "block text-xs font-black text-gray-400 dark:text-gray-500 mb-2 uppercase tracking-[0.15em]";

const RiskCalculatorTool: React.FC<RiskCalculatorToolProps> = ({ account, trades, userId }) => {
    const [riskPercent, setRiskPercent] = useState('1.0');
    const [stopLossPips, setStopLossPips] = useState('10');
    const [stopLossRangeEnd, setStopLossRangeEnd] = useState('');
    const [instrument, setInstrument] = useState(account.defaultAssetType === AssetType.Forex ? 'EUR/USD' : 'SPY');

    const [presets, setPresets] = useStickyState<Record<string, RiskPreset>>({}, 'ui_risk_presets', userId);

    useEffect(() => {
        const saved = presets[instrument];
        if (saved) {
            setRiskPercent(saved.riskPercent);
            setStopLossPips(saved.stopLossPips);
            setStopLossRangeEnd(saved.stopLossRangeEnd);
        }
    }, [instrument]);

    const isPresetSaved = useMemo(() => {
        const saved = presets[instrument];
        return saved &&
               saved.riskPercent === riskPercent &&
               saved.stopLossPips === stopLossPips &&
               saved.stopLossRangeEnd === stopLossRangeEnd;
    }, [presets, instrument, riskPercent, stopLossPips, stopLossRangeEnd]);

    const handleSavePreset = () => {
        setPresets(prev => ({
            ...prev,
            [instrument]: { riskPercent, stopLossPips, stopLossRangeEnd }
        }));
    };

    const liveEquity = useMemo(() => {
        const closedPnl = trades
            .filter(t => t.status === TradeStatus.Closed)
            .reduce((sum, trade) => sum + calculatePnl(trade), 0);
        return account.size + closedPnl;
    }, [trades, account.size]);

    const calculationResults = useMemo(() => {
        const equity = liveEquity;
        const risk = parseFloat(riskPercent);
        const slStart = parseFloat(stopLossPips);
        const slEnd = stopLossRangeEnd ? parseFloat(stopLossRangeEnd) : slStart;
        const price = 1; // Default to 1 per requirement

        if (isNaN(equity) || isNaN(risk) || isNaN(slStart) || risk <= 0 || slStart < 0) {
            return null;
        }
        
        const monetaryRisk = equity * (risk / 100);
        const lotOptions = [];
        const start = Math.min(slStart, slEnd);
        const end = Math.max(slStart, slEnd);
        
        // Determine step size based on range magnitude to avoid too many items
        const range = end - start;
        const step = range > 20 ? Math.ceil(range / 10) : (range > 0 ? 1 : 1);

        for (let pips = start; pips <= end; pips += step) {
            if (pips > 0) {
                const { lotSize } = calculatePositionSize(equity, risk, 'percent', pips, instrument, price);
                lotOptions.push({ pips: parseFloat(pips.toFixed(1)), lotSize: lotSize.toFixed(2) });
            }
        }
        // Ensure end value is included if step skipped it
        if (range > 0 && lotOptions[lotOptions.length - 1].pips !== end) {
             const { lotSize } = calculatePositionSize(equity, risk, 'percent', end, instrument, price);
             lotOptions.push({ pips: end, lotSize: lotSize.toFixed(2) });
        }
        
        return { monetaryRisk, lotOptions };
    }, [liveEquity, riskPercent, stopLossPips, stopLossRangeEnd, instrument]);

    return (
        <div className="glass-panel p-8 bg-white/60 dark:bg-white/5 border border-white/20 dark:border-white/5 rounded-[2.5rem] shadow-xl backdrop-blur-xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Auto Risk Calculator</h2>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">Dynamic position sizing based on live equity.</p>
                </div>
                <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/20 p-4 rounded-2xl border border-green-500/20 text-right min-w-[200px]">
                    <div className="text-[10px] font-black text-green-600 dark:text-green-400 uppercase tracking-widest mb-1">Live Equity</div>
                    <div className="text-3xl font-black text-green-700 dark:text-green-300">
                        {liveEquity.toLocaleString('en-US', { style: 'currency', currency: account.currency })}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Inputs Column */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="space-y-4">
                        <div className="flex justify-between items-end">
                            <label htmlFor="instrument" className={labelClasses}>Instrument</label>
                            <button
                                onClick={handleSavePreset}
                                disabled={isPresetSaved}
                                className={`text-[10px] font-bold uppercase tracking-wider mb-2 px-3 py-1 rounded-lg transition-all ${isPresetSaved ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 hover:bg-accent-100 hover:text-accent-600 dark:bg-white/10 dark:text-gray-400'}`}
                            >
                                {isPresetSaved ? 'Saved ✓' : 'Save Preset'}
                            </button>
                        </div>
                        <input 
                            id="instrument"
                            type="text" 
                            value={instrument} 
                            onChange={e => setInstrument(e.target.value.toUpperCase())}
                            className={inputClasses}
                            list="market-symbols"
                            placeholder="EUR/USD"
                        />
                        <datalist id="market-symbols">
                            {MARKET_SYMBOLS.map(s => <option key={s} value={s} />)}
                        </datalist>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="riskPercent" className={labelClasses}>Risk %</label>
                            <input id="riskPercent" type="number" value={riskPercent} onChange={e => setRiskPercent(e.target.value)} className={inputClasses} step="0.1" min="0" />
                        </div>
                        <div>
                            <label className={labelClasses}>Monetary Risk</label>
                            <div className="px-4 py-3 bg-gray-100 dark:bg-white/5 rounded-2xl text-gray-500 dark:text-gray-400 font-mono text-sm border border-transparent">
                                {calculationResults ? calculationResults.monetaryRisk.toLocaleString('en-US', { style: 'currency', currency: account.currency }) : '-'}
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className={labelClasses}>Stop Loss Range (Pips)</label>
                        <div className="flex items-center gap-3">
                            <input type="number" value={stopLossPips} onChange={e => setStopLossPips(e.target.value)} className={inputClasses} placeholder="Start" />
                            <span className="text-gray-300 dark:text-gray-600 font-black">to</span>
                            <input type="number" value={stopLossRangeEnd} onChange={e => setStopLossRangeEnd(e.target.value)} className={inputClasses} placeholder="End (Opt)" />
                        </div>
                    </div>
                </div>

                {/* Results Column */}
                <div className="lg:col-span-7">
                    <div className="bg-gray-50 dark:bg-black/20 rounded-[2rem] p-6 h-full border border-gray-100 dark:border-white/5 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-accent-500/5 rounded-full blur-3xl pointer-events-none"></div>
                        
                        <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">Position Size Options</h3>
                        
                        {calculationResults ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                                {calculationResults.lotOptions.map((option, idx) => (
                                    <div key={idx} className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-gray-100 dark:border-white/5 flex flex-col items-center justify-center text-center hover:scale-105 transition-transform cursor-default group">
                                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                                            {option.pips} Pips
                                        </span>
                                        <span className="text-2xl font-black text-gray-900 dark:text-white group-hover:text-accent-500 transition-colors">
                                            {option.lotSize}
                                        </span>
                                        <span className="text-[10px] font-bold text-gray-300 dark:text-gray-600 uppercase">Lots</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-50">
                                <svg className="w-12 h-12 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                                <span className="text-xs font-bold uppercase tracking-widest">Awaiting Input</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RiskCalculatorTool;
