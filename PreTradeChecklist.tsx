
import React, { useMemo, useState, useEffect } from 'react';
import { useStickyState } from '../hooks/useStickyState';
import { calculatePositionSize } from '../utils/forexCalculations';
import { MARKET_SYMBOLS } from '../utils/marketData';

// --- Types ---

interface PartialConfig {
    r: number;
    volumePercent: number;
}

interface ChallengeSettings {
    startBalance: number;
    profitTargetPercent: number;
    maxOverallDdPercent: number;
    maxDailyLossPercent: number;
    defaultRiskPercent: number;
    feesPerTrade: number;
    
    // Configurable Partials
    tp1: PartialConfig;
    fullTpRR: number;
}

interface TradeLogEntry {
    id: number;
    riskPercent: number;
    riskAmount: number;
    outcomeLabel: string;
    grossPnl: number;
    fees: number;
    netPnl: number;
    balance: number;
    rr: number;
}

interface ChallengeState {
    currentBalance: number;
    dailyStartBalance: number;
    trades: TradeLogEntry[];
    status: 'ACTIVE' | 'PASSED' | 'FAILED' | 'LOCKED';
    failReason?: string;
}

// --- Defaults ---

const DEFAULT_SETTINGS: ChallengeSettings = {
    startBalance: 100000,
    profitTargetPercent: 8,
    maxOverallDdPercent: 10,
    maxDailyLossPercent: 5,
    defaultRiskPercent: 1.0,
    feesPerTrade: 5.00,
    
    tp1: { r: 2, volumePercent: 50 },
    fullTpRR: 10
};

const INITIAL_STATE: ChallengeState = {
    currentBalance: 100000,
    dailyStartBalance: 100000,
    trades: [],
    status: 'ACTIVE'
};

const PlatformTool: React.FC<{ userId?: string | null }> = ({ userId }) => {
    const [settings, setSettings] = useStickyState<ChallengeSettings>(DEFAULT_SETTINGS, 'pt_settings_v6', userId);
    const [state, setState] = useStickyState<ChallengeState>(INITIAL_STATE, 'pt_state_v6', userId);
    const [isPassMode, setIsPassMode] = useState(false);
    
    // Tutorial State
    const [showTutorial, setShowTutorial] = useState(false);

    // Calculator State
    const [calcPair, setCalcPair] = useState('EUR/USD');
    const [calcSlPips, setCalcSlPips] = useState(10);
    const [calcPrice, setCalcPrice] = useState(1.1000);

    useEffect(() => {
        const hasSeen = localStorage.getItem('prop_tool_tutorial_seen');
        if (!hasSeen) {
            setShowTutorial(true);
        }
    }, []);

    const closeTutorial = () => {
        localStorage.setItem('prop_tool_tutorial_seen', 'true');
        setShowTutorial(false);
    };

    // --- 1. CORE METRICS ---
    
    const targetBalance = settings.startBalance * (1 + settings.profitTargetPercent / 100);
    const profitNeeded = targetBalance - state.currentBalance;
    const isObjectiveMet = state.currentBalance >= targetBalance;

    // Drawdown Limits (Dollar Amounts)
    const maxDdAmount = settings.startBalance * (settings.maxOverallDdPercent / 100);
    const dailyLimitAmount = state.dailyStartBalance * (settings.maxDailyLossPercent / 100);
    
    // Current Drawdowns
    const currentOverallDd = settings.startBalance - state.currentBalance;
    const currentDailyDd = state.dailyStartBalance - state.currentBalance;
    
    // Remaining Room (Allowable Loss)
    const roomTotal = maxDdAmount - currentOverallDd;
    const roomDaily = dailyLimitAmount - Math.max(0, currentDailyDd);
    
    // Win Rate Calculation for Adaptive Warning
    const winRate = useMemo(() => {
        if (state.trades.length === 0) return 0;
        const wins = state.trades.filter(t => t.netPnl > 0).length;
        return (wins / state.trades.length) * 100;
    }, [state.trades]);

    // --- 2. EFFECTIVE R CALCULATOR ---
    // Strategy: "One Shot" via TP1 + Runner (Composite R)
    const vol1 = settings.tp1.volumePercent / 100;
    const volRem = 1 - vol1;
    
    // Composite R for a full win scenario (TP1 hit + Runner hit)
    const effectiveR_Win = (settings.tp1.r * vol1) + (settings.fullTpRR * volRem);

    // --- 3. RISK CALCULATION ENGINE ---
    
    let activeRiskAmount = 0;
    let activeRiskPercent = 0;
    let passModeError = '';
    let warningMessage = '';

    if (isPassMode && !isObjectiveMet) {
        // --- STEP 2: CALCULATE REQUIRED RISK ---
        // Formula: Risk = (ProfitNeeded + Fees) / EffectiveR
        const riskRequiredForOneShot = (profitNeeded + settings.feesPerTrade) / effectiveR_Win;
        
        // --- STEP 5: SAFETY CONSTRAINTS ---
        if (riskRequiredForOneShot > roomTotal) {
            passModeError = "Mathematically impossible without breaching overall drawdown.";
            activeRiskAmount = roomTotal; // Cap at max possible
        } else if (riskRequiredForOneShot > roomDaily) {
            passModeError = "Violates daily loss cap.";
            activeRiskAmount = roomDaily;
        } else {
            activeRiskAmount = riskRequiredForOneShot;
        }

        // Calculate %
        if (state.currentBalance > 0) {
            activeRiskPercent = (activeRiskAmount / state.currentBalance) * 100;
        }

        // --- STEP 6: EDGE CONDITION (High Risk Warning) ---
        if (!passModeError && activeRiskPercent > 5) {
            warningMessage = "Recovery probability decreases significantly at this risk level.";
        }

        // --- STEP 7: WIN RATE ADAPTIVE WARNING ---
        // If Win Rate < 50% and we are escalating risk (e.g. above default 1%), warn user.
        if (!passModeError && !warningMessage && winRate < 50 && state.trades.length > 0 && activeRiskPercent > 1.2) {
            warningMessage = "Statistical probability of single-trade recovery is low.";
        }
        
    } else {
        // Standard Manual Risk
        activeRiskPercent = settings.defaultRiskPercent;
        activeRiskAmount = state.currentBalance * (activeRiskPercent / 100);
    }

    // Sanity check
    if (activeRiskAmount < 0) activeRiskAmount = 0;

    // --- CALCULATOR LOGIC ---
    const positionSize = useMemo(() => {
        if (activeRiskAmount <= 0 || calcSlPips <= 0 || calcPrice <= 0) return null;
        return calculatePositionSize(state.currentBalance, activeRiskAmount, 'money', calcSlPips, calcPair, calcPrice);
    }, [state.currentBalance, activeRiskAmount, calcSlPips, calcPair, calcPrice]);

    // --- 4. SCENARIO MATH ---

    const calculateResult = (scenario: 'Full Win' | 'TP1 + Run' | 'TP1 + BE' | 'TP1 + Stop' | 'Full Loss') => {
        const risk = activeRiskAmount;
        let gross = 0;
        let rr = 0;

        switch (scenario) {
            case 'Full Win':
                // Composite Full Win
                gross = risk * effectiveR_Win;
                rr = effectiveR_Win;
                break;
            case 'TP1 + Run':
                gross = risk * effectiveR_Win;
                rr = effectiveR_Win;
                break;
            case 'TP1 + BE':
                // Bank TP1, remainder stops at 0 (Entry)
                gross = risk * settings.tp1.r * vol1;
                rr = settings.tp1.r * vol1;
                break;
            case 'TP1 + Stop':
                // Bank TP1, remainder stops at -1R
                const gain = risk * settings.tp1.r * vol1;
                const loss = risk * 1 * volRem; 
                gross = gain - loss;
                rr = (settings.tp1.r * vol1) - volRem;
                break;
            case 'Full Loss':
                gross = -risk;
                rr = -1;
                break;
        }
        
        return { gross, net: gross - settings.feesPerTrade, rr };
    };

    // --- ACTIONS ---

    const execute = (scenario: 'Full Win' | 'TP1 + Run' | 'TP1 + BE' | 'TP1 + Stop' | 'Full Loss') => {
        if (state.status !== 'ACTIVE') return;
        if (activeRiskAmount <= 0) return;

        const result = calculateResult(scenario);
        const newBalance = state.currentBalance + result.net;
        
        let newStatus: ChallengeState['status'] = 'ACTIVE';
        let failReason = undefined;

        // Drawdown Checks
        const totalDd = settings.startBalance - newBalance;
        const dailyDd = state.dailyStartBalance - newBalance;

        // Use slight epsilon for float comparison safety
        if (totalDd >= maxDdAmount - 0.01) {
            newStatus = 'FAILED';
            failReason = 'Max Total Drawdown Breached';
        } else if (dailyDd >= dailyLimitAmount - 0.01) {
            newStatus = 'LOCKED';
            failReason = 'Daily Loss Limit Breached';
        } else if (newBalance >= targetBalance - 0.01) {
            newStatus = 'PASSED';
        }

        const newTrade: TradeLogEntry = {
            id: Date.now(),
            riskPercent: activeRiskPercent,
            riskAmount: activeRiskAmount,
            outcomeLabel: scenario,
            grossPnl: result.gross,
            fees: settings.feesPerTrade,
            netPnl: result.net,
            balance: newBalance,
            rr: result.rr
        };

        setState(prev => ({
            ...prev,
            currentBalance: newBalance,
            trades: [newTrade, ...prev.trades],
            status: newStatus,
            failReason
        }));
    };

    const resetTool = () => {
        if (confirm("FULL RESET: This will clear all session data, trades, and reset the account to the starting balance. Continue?")) {
            setState({
                ...INITIAL_STATE,
                currentBalance: settings.startBalance,
                dailyStartBalance: settings.startBalance,
                trades: [] // Explicitly clear trades
            });
            setIsPassMode(false);
        }
    };

    const handleSetting = (key: keyof ChallengeSettings, val: string) => {
        const num = parseFloat(val);
        if (!isNaN(num)) setSettings(s => ({ ...s, [key]: num }));
    };

    const handlePartialSetting = (key: keyof PartialConfig, val: string) => {
        const num = parseFloat(val);
        if (!isNaN(num)) setSettings(s => ({ ...s, tp1: { ...s.tp1, [key]: num } }));
    };

    // Styles
    const cardBase = "bg-white dark:bg-[#111] border border-gray-200 dark:border-white/10 p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow";
    const label = "block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1";
    const input = "w-full bg-gray-50 dark:bg-white/5 border border-transparent focus:border-accent-500 rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20 transition-all font-mono text-right";
    const redTxt = "text-red-600 dark:text-red-500";
    const greenTxt = "text-emerald-600 dark:text-emerald-500";

    return (
        <div className="max-w-[1600px] mx-auto pb-24 font-sans text-gray-900 dark:text-gray-100 space-y-6">
            
            {/* 1. STATUS HEADER */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                <div className={`${cardBase} flex flex-col justify-center`}>
                    <span className={label}>Equity</span>
                    <span className={`text-2xl font-black font-mono ${state.currentBalance < settings.startBalance ? redTxt : 'text-gray-900 dark:text-white'}`}>
                        ${state.currentBalance !== undefined && state.currentBalance !== null ? state.currentBalance.toLocaleString('en-US', { maximumFractionDigits: 0 }) : '0'}
                    </span>
                </div>
                <div className={`${cardBase} flex flex-col justify-center`}>
                    <span className={label}>Target Gap</span>
                    <span className="text-xl font-bold font-mono text-gray-900 dark:text-white">
                        ${profitNeeded !== undefined && profitNeeded !== null ? Math.max(0, profitNeeded).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '0'}
                    </span>
                    <div className="w-full h-1.5 bg-gray-100 dark:bg-white/10 mt-3 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.min(100, ((state.currentBalance - settings.startBalance) / (targetBalance - settings.startBalance)) * 100)}%` }}></div>
                    </div>
                </div>
                <div className={`${cardBase} flex flex-col justify-center`}>
                    <span className={label}>Daily Room</span>
                    <span className={`text-xl font-bold font-mono ${roomDaily < activeRiskAmount ? 'text-red-500 animate-pulse' : 'text-gray-900 dark:text-white'}`}>
                        ${roomDaily !== undefined && roomDaily !== null ? Math.max(0, roomDaily).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '0'}
                    </span>
                </div>
                <div className={`${cardBase} flex flex-col justify-center`}>
                    <span className={label}>Total DD Room</span>
                    <span className={`text-xl font-bold font-mono ${roomTotal < activeRiskAmount ? 'text-red-500 animate-pulse' : 'text-gray-900 dark:text-white'}`}>
                        ${roomTotal !== undefined && roomTotal !== null ? Math.max(0, roomTotal).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '0'}
                    </span>
                </div>
                <div className={`${cardBase} flex flex-col justify-center items-center col-span-2 md:col-span-1 border-2 border-dashed border-gray-200 dark:border-white/10`}>
                    <span className={`text-2xl font-black uppercase tracking-widest ${state.status === 'PASSED' ? greenTxt : state.status === 'ACTIVE' ? 'text-blue-500' : redTxt}`}>
                        {state.status}
                    </span>
                    <button 
                        onClick={resetTool} 
                        className="mt-2 text-[10px] font-black uppercase text-gray-400 hover:text-red-500 transition-colors bg-gray-100 dark:bg-white/5 hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-1.5 rounded-lg"
                    >
                        Reset Protocol
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* 2. CONFIGURATION */}
                <div className="space-y-8">
                    <div className={cardBase}>
                        <h3 className="text-xs font-black uppercase tracking-widest mb-6 pb-2 border-b border-gray-100 dark:border-white/5 text-gray-400">Account Rules</h3>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className={label}>Start Balance</label><input type="number" value={settings.startBalance} onChange={e => handleSetting('startBalance', e.target.value)} className={input} /></div>
                                <div><label className={label}>Target %</label><input type="number" value={settings.profitTargetPercent} onChange={e => handleSetting('profitTargetPercent', e.target.value)} className={input} /></div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className={label}>Max DD %</label><input type="number" value={settings.maxOverallDdPercent} onChange={e => handleSetting('maxOverallDdPercent', e.target.value)} className={input} /></div>
                                <div><label className={label}>Daily Loss %</label><input type="number" value={settings.maxDailyLossPercent} onChange={e => handleSetting('maxDailyLossPercent', e.target.value)} className={input} /></div>
                            </div>
                            <div><label className={label}>Fees ($)</label><input type="number" value={settings.feesPerTrade} onChange={e => handleSetting('feesPerTrade', e.target.value)} className={input} /></div>
                        </div>
                    </div>

                    <div className={cardBase}>
                        <h3 className="text-xs font-black uppercase tracking-widest mb-6 pb-2 border-b border-gray-100 dark:border-white/5 text-gray-400">Strategy Params</h3>
                        <div className="space-y-6">
                            <div className="bg-gray-50 dark:bg-white/5 p-4 rounded-2xl border border-gray-100 dark:border-white/5">
                                <span className="block text-xs font-bold mb-3 text-gray-700 dark:text-white">TP1 (Partial)</span>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className={label}>Reward (R)</label><input type="number" value={settings.tp1.r} onChange={e => handlePartialSetting('r', e.target.value)} className={input} /></div>
                                    <div><label className={label}>Volume %</label><input type="number" value={settings.tp1.volumePercent} onChange={e => handlePartialSetting('volumePercent', e.target.value)} className={input} /></div>
                                </div>
                            </div>
                            <div>
                                <label className={label}>Full TP (Runner R)</label>
                                <input type="number" value={settings.fullTpRR} onChange={e => handleSetting('fullTpRR', e.target.value)} className={input} />
                            </div>
                            <div className="flex justify-between items-center pt-2 px-1">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Effective R</span>
                                <span className="text-xl font-mono font-black text-gray-900 dark:text-white">{effectiveR_Win.toFixed(2)}R</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. EXECUTION ENGINE */}
                <div className="lg:col-span-2 space-y-6">
                    {/* RISK CONTROLLER */}
                    <div className={`${cardBase} relative overflow-hidden transition-colors duration-500 ${isPassMode ? 'bg-blue-50/50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800' : ''}`}>
                        <div className="flex justify-between items-start mb-6">
                            <div className="flex items-center gap-3">
                                <h2 className="text-xl font-black uppercase tracking-tight text-gray-900 dark:text-white">PROP Tool</h2>
                                <button 
                                    onClick={() => setShowTutorial(true)}
                                    className="p-1 rounded-full text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors hover:bg-gray-200 dark:hover:bg-white/20"
                                    title="Help / Tutorial"
                                >
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </button>
                            </div>
                            
                            {/* PROTOCOL TOGGLE */}
                            <button 
                                onClick={() => setIsPassMode(!isPassMode)}
                                className={`flex items-center gap-3 px-5 py-2.5 rounded-full border transition-all ${isPassMode ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-transparent border-gray-300 dark:border-gray-600 text-gray-500 hover:border-gray-400'}`}
                            >
                                <div className={`w-2 h-2 rounded-full ${isPassMode ? 'bg-white animate-pulse' : 'bg-gray-400'}`}></div>
                                <span className="text-xs font-bold uppercase tracking-wider">Pass Protocol</span>
                            </button>
                        </div>

                        {/* TUTORIAL MODAL OVERLAY */}
                        {showTutorial && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in" onClick={closeTutorial}>
                                <div className="glass bg-white dark:bg-[#111] max-w-lg w-full rounded-3xl p-8 border border-gray-200 dark:border-white/10 shadow-2xl relative" onClick={e => e.stopPropagation()}>
                                    <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"></div>
                                    
                                    <h3 className="text-2xl font-black uppercase tracking-tight text-gray-900 dark:text-white mb-4 text-center">Welcome to the PROP Tool</h3>
                                    
                                    <div className="space-y-6 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                                        <div>
                                            <h4 className="font-bold text-gray-900 dark:text-white mb-2 uppercase tracking-wide text-xs">Mission</h4>
                                            <p>This engine is a <strong>mathematical recovery optimizer</strong> designed for prop firm challenges. It eliminates guesswork by calculating the exact risk needed to hit your profit target (or recover drawdown) in a single winning trade sequence.</p>
                                        </div>
                                        
                                        <div>
                                            <h4 className="font-bold text-gray-900 dark:text-white mb-2 uppercase tracking-wide text-xs">How to Operate</h4>
                                            <ol className="list-decimal pl-4 space-y-2 marker:font-bold marker:text-gray-400">
                                                <li><strong>Configure Rules:</strong> Enter your account size, target %, and drawdown limits on the left.</li>
                                                <li><strong>Set Strategy:</strong> Define your R-Multiple (e.g., taking 50% off at 2R, runner at 10R).</li>
                                                <li><strong>Engage Protocol:</strong> Toggle "Pass Protocol" ON. The system will reverse-engineer the required risk percentage.</li>
                                                <li><strong>Execute:</strong> Click the outcome buttons to log trades and see how the math plays out.</li>
                                            </ol>
                                        </div>

                                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800">
                                            <p className="text-xs font-bold text-blue-700 dark:text-blue-300 text-center">
                                                "Safety First: The tool will block trades that mathematically violate your daily or max drawdown limits."
                                            </p>
                                        </div>
                                    </div>

                                    <button 
                                        onClick={closeTutorial}
                                        className="mt-8 w-full py-4 bg-black dark:bg-white text-white dark:text-black font-black uppercase tracking-widest rounded-xl hover:scale-[1.02] transition-transform shadow-lg"
                                    >
                                        Initialize System
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ACTIVE RISK DISPLAY */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                            <div>
                                <label className={label}>Active Risk Per Trade</label>
                                <div className="flex items-baseline gap-3 mt-2">
                                    {isPassMode ? (
                                        <span className={`text-5xl font-black font-mono tracking-tighter ${warningMessage ? 'text-orange-500' : 'text-blue-600 dark:text-blue-400'}`}>
                                            {activeRiskPercent.toFixed(2)}%
                                        </span>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <input 
                                                type="number" 
                                                value={settings.defaultRiskPercent} 
                                                onChange={e => handleSetting('defaultRiskPercent', e.target.value)} 
                                                className="text-5xl font-black text-gray-900 dark:text-white font-mono bg-transparent w-32 border-none focus:ring-0 outline-none p-0"
                                                step="0.1"
                                            />
                                            <span className="text-2xl font-bold text-gray-400">%</span>
                                        </div>
                                    )}
                                </div>
                                <p className="text-sm font-mono font-bold text-gray-500 mt-2 ml-1">
                                    ${activeRiskAmount !== undefined && activeRiskAmount !== null ? activeRiskAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                                </p>
                            </div>

                            {/* WARNINGS / INFO */}
                            <div className="space-y-3">
                                {isPassMode && !passModeError && !warningMessage && (
                                    <div className="p-4 bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-2xl">
                                        <p className="text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase leading-relaxed">
                                            Optimized for 1-Trade Pass: Risking ${activeRiskAmount.toFixed(0)} to gain ${profitNeeded.toFixed(0)} via {effectiveR_Win.toFixed(2)}R strategy.
                                        </p>
                                    </div>
                                )}
                                {passModeError && (
                                    <div className="p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-2xl animate-pulse">
                                        <p className="text-[10px] font-bold text-red-700 dark:text-red-300 uppercase leading-relaxed">
                                            {passModeError}
                                        </p>
                                    </div>
                                )}
                                {warningMessage && !passModeError && (
                                    <div className="p-4 bg-orange-100 dark:bg-orange-900/30 border border-orange-200 dark:border-orange-800 rounded-2xl animate-pulse">
                                        <p className="text-[10px] font-bold text-orange-700 dark:text-orange-300 uppercase leading-relaxed">
                                            {warningMessage}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* POSITION SIZE CALCULATOR */}
                    <div className={`${cardBase} bg-gradient-to-br from-gray-50 to-gray-100 dark:from-white/5 dark:to-white/10 border-blue-100 dark:border-blue-900/30`}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-xs font-black uppercase tracking-widest text-gray-500">Auto-Sync Position Sizer</h3>
                            <span className="text-[10px] font-bold bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded">
                                Risking ${activeRiskAmount.toFixed(2)}
                            </span>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 mb-4">
                            <div>
                                <label className={label}>Pair</label>
                                <select 
                                    value={calcPair} 
                                    onChange={e => setCalcPair(e.target.value)}
                                    className={`${input} text-left appearance-none cursor-pointer`}
                                >
                                    {MARKET_SYMBOLS.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className={label}>Stop Loss (Pips)</label>
                                <input 
                                    type="number" 
                                    value={calcSlPips} 
                                    onChange={e => setCalcSlPips(parseFloat(e.target.value) || 0)}
                                    className={input}
                                />
                            </div>
                            <div>
                                <label className={label}>Price (Approx)</label>
                                <input 
                                    type="number" 
                                    value={calcPrice} 
                                    onChange={e => setCalcPrice(parseFloat(e.target.value) || 0)}
                                    className={input}
                                    step="0.0001"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between bg-white dark:bg-black/20 p-4 rounded-xl border border-gray-200 dark:border-white/5 shadow-inner">
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Recommended Lot Size</span>
                            <span className="text-3xl font-black font-mono text-gray-900 dark:text-white">
                                {positionSize?.lotSize.toFixed(2) || '0.00'} <span className="text-sm text-gray-400">Lots</span>
                            </span>
                        </div>
                    </div>

                    {/* EXECUTION BUTTONS */}
                    <div className="grid grid-cols-2 gap-4">
                        <button 
                            onClick={() => execute('Full Win')} 
                            disabled={state.status !== 'ACTIVE' || activeRiskAmount <= 0}
                            className={`col-span-2 py-6 rounded-2xl font-black uppercase tracking-[0.2em] text-sm transition-all active:scale-[0.98] ${state.status !== 'ACTIVE' || activeRiskAmount <= 0 ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-black dark:bg-white text-white dark:text-black hover:opacity-90 shadow-xl'}`}
                        >
                            Execute Pass Strategy ({effectiveR_Win.toFixed(2)}R)
                        </button>

                        <button 
                            onClick={() => execute('TP1 + BE')}
                            disabled={state.status !== 'ACTIVE' || activeRiskAmount <= 0}
                            className="py-4 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 text-gray-900 dark:text-white font-bold uppercase tracking-wider text-xs transition-colors rounded-2xl"
                        >
                            TP1 + Breakeven
                        </button>
                        <button 
                            onClick={() => execute('TP1 + Stop')}
                            disabled={state.status !== 'ACTIVE' || activeRiskAmount <= 0}
                            className="py-4 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 text-gray-900 dark:text-white font-bold uppercase tracking-wider text-xs transition-colors rounded-2xl"
                        >
                            TP1 + Stop
                        </button>
                        <button 
                            onClick={() => execute('Full Loss')}
                            disabled={state.status !== 'ACTIVE' || activeRiskAmount <= 0}
                            className="col-span-2 py-4 bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 font-bold uppercase tracking-wider text-xs transition-colors border border-red-100 dark:border-red-900/30 rounded-2xl"
                        >
                            Full Loss (-1R)
                        </button>
                    </div>

                    {/* LOG */}
                    <div className={cardBase}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xs font-black uppercase text-gray-400 tracking-widest">Session Log</h3>
                            <span className="text-[10px] font-bold text-gray-500">{state.trades.length} Trades</span>
                        </div>
                        <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                            {state.trades.map((t) => (
                                <div key={t.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 rounded-2xl text-xs">
                                    <div>
                                        <span className="font-bold text-gray-900 dark:text-white block text-sm">{t.outcomeLabel}</span>
                                        <span className="text-[10px] text-gray-500 font-mono mt-1 block">Risk: {t.riskPercent.toFixed(2)}% | Fee: ${t.fees}</span>
                                    </div>
                                    <div className="text-right">
                                        <span className={`font-mono font-bold block text-sm ${t.netPnl >= 0 ? greenTxt : redTxt}`}>
                                            {t.netPnl >= 0 ? '+' : ''}{t.netPnl !== undefined && t.netPnl !== null ? t.netPnl.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) : '$0'}
                                        </span>
                                        <span className="text-[10px] text-gray-500 font-mono mt-1 block">{t.rr.toFixed(2)}R</span>
                                    </div>
                                </div>
                            ))}
                            {state.trades.length === 0 && <p className="text-center text-gray-400 text-xs py-8 font-bold uppercase tracking-widest">No Executions Recorded</p>}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default PlatformTool;
