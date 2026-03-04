
import React, { useState, useMemo } from 'react';
import { TradeDirection } from '../types';
import { MARKET_SYMBOLS } from '../utils/marketData';
import { calculateForexPnl, calculatePositionSize, calculatePipValueForSizing } from '../utils/forexCalculations';
import { useStickyState } from '../hooks/useStickyState';

const forexPairs = MARKET_SYMBOLS.filter(s => s.includes('/'));

const Fieldset: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <fieldset className="border border-gray-300 dark:border-gray-700 rounded-lg p-4">
        <legend className="px-2 font-semibold text-gray-700 dark:text-gray-300">{title}</legend>
        <div className="space-y-4 mt-4">
            {children}
        </div>
    </fieldset>
);

const ResultCard: React.FC<{ title: string; value: string; colorClass?: string; subValue?: string }> = ({ title, value, colorClass = 'text-gray-900 dark:text-gray-100', subValue }) => (
    <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border dark:border-gray-700">
        <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</h4>
        <p className={`text-2xl font-bold ${colorClass}`}>{value}</p>
        {subValue && <p className="text-xs text-gray-400 dark:text-gray-500">{subValue}</p>}
    </div>
);

const inputClasses = "w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-500";
const labelClasses = "block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1";


// --- Position Size Calculator ---
const PositionSizeCalculator: React.FC<{ initialAccountBalance: number }> = ({ initialAccountBalance }) => {
    const [pair, setPair] = useState(forexPairs[0] || 'EUR/USD');
    const [accountBalance, setAccountBalance] = useState(initialAccountBalance.toString());
    const [riskType, setRiskType] = useState<'percent' | 'money'>('percent');
    const [riskValue, setRiskValue] = useState('1');
    const [stopLossPips, setStopLossPips] = useState('20');
    const [currentPrice, setCurrentPrice] = useState('');
    const [leverage, setLeverage] = useState('100');
    
    const results = useMemo(() => {
        const balance = parseFloat(accountBalance);
        const risk = parseFloat(riskValue);
        const slPips = parseFloat(stopLossPips);
        const price = parseFloat(currentPrice);
        const lev = parseInt(leverage, 10);

        if (isNaN(balance) || isNaN(risk) || isNaN(slPips) || isNaN(price) || balance <= 0 || risk <= 0 || slPips <= 0 || price <= 0 || isNaN(lev) || lev <= 0) {
            return null;
        }

        const { lotSize, units, moneyAtRisk } = calculatePositionSize(balance, risk, riskType, slPips, pair, price);
        
        // Margin calculation
        const notionalValue = units * price;
        const marginRequired = notionalValue / lev;

        return {
            moneyAtRisk: moneyAtRisk.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
            positionSizeLots: lotSize.toFixed(2),
            units: units.toLocaleString('en-US', { maximumFractionDigits: 0 }),
            marginRequired: marginRequired.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
        };
    }, [accountBalance, riskType, riskValue, stopLossPips, pair, currentPrice, leverage]);
    
    return (
        <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Position Size Calculator</h1>
            <p className="text-gray-600 dark:text-gray-400 mb-8">Calculate the ideal lot size based on your account size and risk tolerance.</p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                 <div className="space-y-6">
                    <Fieldset title="Risk Parameters">
                        <div>
                            <label htmlFor="pair-pos" className={labelClasses}>Currency Pair</label>
                            <select id="pair-pos" value={pair} onChange={e => setPair(e.target.value)} className={inputClasses}>
                                {forexPairs.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="accountBalance-pos" className={labelClasses}>Account Balance ($)</label>
                            <input id="accountBalance-pos" type="number" value={accountBalance} onChange={e => setAccountBalance(e.target.value)} className={inputClasses} placeholder="e.g., 25000" />
                        </div>
                         <div>
                            <label className={labelClasses}>Risk</label>
                            <div className="flex gap-2">
                                <div className="flex-1 flex rounded-md shadow-sm">
                                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 text-sm">
                                      {riskType === 'percent' ? '%' : '$'}
                                    </span>
                                    <input type="number" value={riskValue} onChange={e => setRiskValue(e.target.value)} className={`${inputClasses} rounded-l-none`} step="0.1" min="0" />
                                </div>
                                <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-800/50 p-1 rounded-lg">
                                    <button onClick={() => setRiskType('percent')} className={`px-2 py-1 text-xs rounded ${riskType === 'percent' ? 'bg-accent-600 text-white' : 'bg-transparent text-gray-500'}`}>%</button>
                                    <button onClick={() => setRiskType('money')} className={`px-2 py-1 text-xs rounded ${riskType === 'money' ? 'bg-accent-600 text-white' : 'bg-transparent text-gray-500'}`}>$</button>
                                </div>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="stopLossPips" className={labelClasses}>Stop Loss (pips)</label>
                            <input id="stopLossPips" type="number" value={stopLossPips} onChange={e => setStopLossPips(e.target.value)} className={inputClasses} placeholder="e.g., 20" min="0" />
                        </div>
                    </Fieldset>
                     <Fieldset title="Trade & Margin Details">
                        <div>
                            <label htmlFor="currentPrice" className={labelClasses}>Current Price</label>
                            <input id="currentPrice" type="number" value={currentPrice} onChange={e => setCurrentPrice(e.target.value)} className={inputClasses} placeholder="e.g., 1.07500" step="any" />
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Required for accurate pip and margin calculations.</p>
                        </div>
                        <div>
                            <label htmlFor="leverage" className={labelClasses}>Leverage</label>
                             <select id="leverage" value={leverage} onChange={e => setLeverage(e.target.value)} className={inputClasses}>
                                {[1, 10, 20, 30, 50, 100, 200, 500].map(l => <option key={l} value={l}>1:{l}</option>)}
                            </select>
                        </div>
                    </Fieldset>
                </div>
                 <div className="space-y-6">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Results</h3>
                    {results ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <ResultCard title="Money at Risk" value={results.moneyAtRisk} colorClass="text-red-500" />
                            <ResultCard title="Position Size" value={results.positionSizeLots} subValue="Lots" />
                            <ResultCard title="Units" value={results.units} />
                            <ResultCard title="Margin Required" value={results.marginRequired} />
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-full bg-gray-50 dark:bg-gray-800/50 p-8 rounded-lg border-2 border-dashed dark:border-gray-700">
                            <p className="text-gray-500 dark:text-gray-400 text-center">Enter all parameters to calculate position size.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};


// --- P/L Calculator ---
const PnLCalculator: React.FC<{ initialAccountBalance: number }> = ({ initialAccountBalance }) => {
    const [pair, setPair] = useState(forexPairs[0] || 'EUR/USD');
    const [direction, setDirection] = useState<TradeDirection>(TradeDirection.Long);
    const [lotSize, setLotSize] = useState('1.0');
    const [entryPrice, setEntryPrice] = useState('');
    const [exitPrice, setExitPrice] = useState('');
    const [stopLoss, setStopLoss] = useState('');
    const [accountBalance, setAccountBalance] = useState(initialAccountBalance.toString());

    const results = useMemo(() => {
        const entry = parseFloat(entryPrice);
        const exit = parseFloat(exitPrice);
        const lots = parseFloat(lotSize);
        const account = parseFloat(accountBalance);
        const sl = parseFloat(stopLoss);

        if (isNaN(entry) || isNaN(exit) || isNaN(lots) || lots <= 0) {
            return null;
        }

        const { pnl, pips, pipValue } = calculateForexPnl(entry, exit, lots, direction, pair);
        const pnlPercent = !isNaN(account) && account > 0 ? (pnl / account) * 100 : 0;
        
        let potentialLoss = 0;
        if (!isNaN(sl)) {
             const { pnl: lossPnl } = calculateForexPnl(entry, sl, lots, direction, pair);
             potentialLoss = Math.abs(lossPnl) * -1;
        }

        const notionalValue = lots * 100000;

        return {
            pips: pips.toFixed(1),
            pipValue: pipValue.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
            pnl: pnl.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
            pnlPercent: `${pnlPercent.toFixed(2)}%`,
            pnlIsPositive: pnl >= 0,
            potentialLoss: potentialLoss.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
            notionalValue: notionalValue.toLocaleString('en-US', { style: 'currency', currency: 'USD', notation: 'compact' }),
        };
    }, [pair, direction, lotSize, entryPrice, exitPrice, accountBalance, stopLoss]);
    
    return (
        <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Forex P/L Calculator</h1>
            <p className="text-gray-600 dark:text-gray-400 mb-8">Estimate potential profit or loss before you execute your trade.</p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <Fieldset title="Trade Parameters">
                        <div>
                            <label htmlFor="pair-pnl" className={labelClasses}>Currency Pair</label>
                            <select id="pair-pnl" value={pair} onChange={e => setPair(e.target.value)} className={inputClasses}>
                                {forexPairs.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                         <div>
                            <label className={labelClasses}>Direction</label>
                            <div className="flex space-x-2">
                                <button type="button" onClick={() => setDirection(TradeDirection.Long)} className={`flex-1 py-2 rounded-md transition-colors ${direction === TradeDirection.Long ? 'bg-green-600 text-white' : 'bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-200'}`}>Long</button>
                                <button type="button" onClick={() => setDirection(TradeDirection.Short)} className={`flex-1 py-2 rounded-md transition-colors ${direction === TradeDirection.Short ? 'bg-red-600 text-white' : 'bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-200'}`}>Short</button>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="lotSize-pnl" className={labelClasses}>Lot Size</label>
                            <input id="lotSize-pnl" type="number" value={lotSize} onChange={e => setLotSize(e.target.value)} className={inputClasses} placeholder="e.g., 1.0" step="0.01" min="0.01" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="entryPrice-pnl" className={labelClasses}>Entry Price</label>
                                <input id="entryPrice-pnl" type="number" value={entryPrice} onChange={e => setEntryPrice(e.target.value)} className={inputClasses} placeholder="e.g., 1.0750" step="any" />
                            </div>
                            <div>
                                <label htmlFor="exitPrice-pnl" className={labelClasses}>Exit Price</label>
                                <input id="exitPrice-pnl" type="number" value={exitPrice} onChange={e => setExitPrice(e.target.value)} className={inputClasses} placeholder="e.g., 1.0850" step="any" />
                            </div>
                        </div>
                    </Fieldset>
                    <Fieldset title="Account & Risk Context">
                        <div>
                            <label htmlFor="accountBalance-pnl" className={labelClasses}>Present Account Balance ($)</label>
                            <input id="accountBalance-pnl" type="number" value={accountBalance} onChange={e => setAccountBalance(e.target.value)} className={inputClasses} placeholder="e.g., 25000" />
                        </div>
                        <div>
                            <label htmlFor="stopLoss-pnl" className={labelClasses}>Stop Loss Price</label>
                            <input id="stopLoss-pnl" type="number" value={stopLoss} onChange={e => setStopLoss(e.target.value)} className={inputClasses} placeholder="e.g., 1.0700" step="any" />
                        </div>
                    </Fieldset>
                </div>
                <div className="space-y-6">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Results</h3>
                    {results ? (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <ResultCard title="Net P/L" value={results.pnl} colorClass={results.pnlIsPositive ? 'text-green-500' : 'text-red-500'} subValue={`${results.pnlPercent} of Account`} />
                                <ResultCard title="Pip Difference" value={results.pips} subValue={`Pips`} />
                                <ResultCard title="Pip Value" value={results.pipValue} subValue={`per pip`} />
                                <ResultCard title="Notional Value" value={results.notionalValue} subValue="Position Size" />
                                {parseFloat(stopLoss) > 0 && <ResultCard title="Potential Loss (SL)" value={results.potentialLoss} colorClass="text-red-500" />}
                            </div>
                             <p className="text-xs text-gray-500 dark:text-gray-400 pt-4">* Calculations are estimates. Pip value for non-USD quote currency pairs is an approximation. Always verify with your broker.</p>
                        </>
                    ) : (
                        <div className="flex items-center justify-center h-full bg-gray-50 dark:bg-gray-800/50 p-8 rounded-lg border-2 border-dashed dark:border-gray-700">
                            <p className="text-gray-500 dark:text-gray-400">Enter trade details to see results.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- Pip Calculator ---
const PipCalculator: React.FC = () => {
    const [pair, setPair] = useState(forexPairs[0] || 'EUR/USD');
    const [tradeSizeLots, setTradeSizeLots] = useState('1');
    const [currentPrice, setCurrentPrice] = useState('');
    
    const { pipValue, warning } = useMemo(() => {
        const lots = parseFloat(tradeSizeLots);
        const price = parseFloat(currentPrice);
        if (isNaN(lots) || isNaN(price) || lots <= 0 || price <= 0) {
            return { pipValue: null, warning: null };
        }
        
        const { value, warning: calcWarning } = calculatePipValueForSizing(pair, price);
        const valueForTradeSize = value * lots;
        
        return {
            pipValue: valueForTradeSize.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
            warning: calcWarning
        };
    }, [pair, tradeSizeLots, currentPrice]);
    
    return (
        <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Pip Value Calculator</h1>
            <p className="text-gray-600 dark:text-gray-400 mb-8">Determine the value of a single pip for any currency pair and trade size.</p>
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Fieldset title="Pip Value Parameters">
                     <div>
                        <label htmlFor="pair-pip" className={labelClasses}>Currency Pair</label>
                        <select id="pair-pip" value={pair} onChange={e => setPair(e.target.value)} className={inputClasses}>
                            {forexPairs.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                    </div>
                     <div>
                        <label htmlFor="lotSize-pip" className={labelClasses}>Trade Size (Lots)</label>
                        <input id="lotSize-pip" type="number" value={tradeSizeLots} onChange={e => setTradeSizeLots(e.target.value)} className={inputClasses} placeholder="e.g., 1.0" step="0.01" min="0.01" />
                    </div>
                    <div>
                        <label htmlFor="currentPrice-pip" className={labelClasses}>Current Price</label>
                        <input id="currentPrice-pip" type="number" value={currentPrice} onChange={e => setCurrentPrice(e.target.value)} className={inputClasses} placeholder="e.g., 1.0750" step="any" />
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Required for pairs where USD is not the quote currency (e.g., USD/JPY).</p>
                    </div>
                </Fieldset>
                <div className="space-y-6">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Result</h3>
                    {pipValue ? (
                        <>
                          <ResultCard title="Pip Value" value={pipValue} subValue={`For a 1 pip move at ${tradeSizeLots} lots`} />
                           {warning && <p className="text-xs text-amber-600 dark:text-amber-500 pt-2">* {warning}</p>}
                        </>
                    ) : (
                         <div className="flex items-center justify-center h-full bg-gray-50 dark:bg-gray-800/50 p-8 rounded-lg border-2 border-dashed dark:border-gray-700">
                            <p className="text-gray-500 dark:text-gray-400">Enter parameters to see pip value.</p>
                        </div>
                    )}
                </div>
             </div>
        </div>
    );
};


// --- Main Exported Component ---
const Calculators: React.FC<{ initialAccountBalance: number; userId?: string | null }> = ({ initialAccountBalance, userId }) => {
    const [activeTab, setActiveTab] = useStickyState<'position' | 'pnl' | 'pip'>('position', 'ui_forexcalc_activeTab', userId);

    const TabButton: React.FC<{ tabId: 'position' | 'pnl' | 'pip'; label: string; }> = ({ tabId, label }) => (
        <button
            onClick={() => setActiveTab(tabId)}
            className={`flex-1 py-2 px-4 text-sm font-semibold rounded-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-800 focus:ring-accent-500 ${
                activeTab === tabId
                    ? 'bg-accent-600 text-white shadow'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
        >
            {label}
        </button>
    );

    return (
        <>
            <div className="max-w-lg mx-auto mb-8">
                <div className="bg-white dark:bg-gray-800 p-1.5 rounded-lg shadow-md flex items-center gap-2">
                    <TabButton tabId="position" label="Position Size" />
                    <TabButton tabId="pnl" label="P/L" />
                    <TabButton tabId="pip" label="Pip Value" />
                </div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                {activeTab === 'position' && <PositionSizeCalculator initialAccountBalance={initialAccountBalance} />}
                {activeTab === 'pnl' && <PnLCalculator initialAccountBalance={initialAccountBalance} />}
                {activeTab === 'pip' && <PipCalculator />}
            </div>
        </>
    );
};


export default Calculators;
