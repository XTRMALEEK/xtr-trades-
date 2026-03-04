
import React, { useMemo, useState } from 'react';
import { Trade, TradeStatus, Account } from '../types';
import { calculatePnl, calculatePerformanceMetrics } from '../utils/tradeCalculations';
import RankCertificate from './RankCertificate';

interface TraderRankCardProps {
    trades: Trade[];
    accountSize: number;
    theme: 'light' | 'dark' | 'dim';
    account?: Account;
    displayUnit?: 'currency' | 'percent';
}

type RankTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond' | 'Master' | 'Grandmaster';

const TraderRankCard: React.FC<TraderRankCardProps> = ({ trades, accountSize, theme, account, displayUnit = 'currency' }) => {
    const [showDetails, setShowDetails] = useState(false);
    
    // --- 1. METRICS CALCULATION (Memoized for Performance) ---
    const metrics = useMemo(() => {
        const closedTrades = trades.filter(t => t.status === TradeStatus.Closed);
        const basic = calculatePerformanceMetrics(closedTrades, accountSize);
        
        let afterLossWins = 0;
        let afterLossTotal = 0;
        // Simple recovery calculation
        for(let i=1; i<closedTrades.length; i++) {
            const prevPnl = calculatePnl(closedTrades[i-1]);
            const currPnl = calculatePnl(closedTrades[i]);
            if (prevPnl < 0) {
                afterLossTotal++;
                if (currPnl > 0) afterLossWins++;
            }
        }
        const recoveryRate = afterLossTotal > 0 ? (afterLossWins / afterLossTotal) * 100 : 0;

        let checklistScore = 0;
        let tradesWithChecklist = 0;
        closedTrades.forEach(t => {
            if (t.checklistSnapshot && t.checklistSnapshot.length > 0) {
                tradesWithChecklist++;
                const passed = t.checklistSnapshot.filter(i => i.isChecked).length;
                checklistScore += (passed / t.checklistSnapshot.length);
            }
        });
        const disciplineRating = tradesWithChecklist > 0 ? (checklistScore / tradesWithChecklist) * 100 : 50; 

        return { ...basic, recoveryRate, disciplineRating, tradeCount: closedTrades.length };
    }, [trades, accountSize]);

    const attributes = useMemo(() => {
        const executionRaw = (metrics.winRate * 0.7) + (Math.min(metrics.avgWinLossRatio, 3) * 10);
        const execution = Math.min(100, Math.max(0, executionRaw));
        const riskMgmt = Math.min(100, Math.max(0, 100 - (metrics.maxDrawdown * 5)));
        const discipline = (metrics.disciplineRating * 0.6) + (metrics.recoveryRate * 0.4);
        let consistency = 50;
        if (metrics.profitFactor > 1) consistency += (metrics.profitFactor - 1) * 30;
        if (metrics.profitFactor < 1) consistency -= (1 - metrics.profitFactor) * 50;
        consistency = Math.min(100, Math.max(0, consistency));
        const experience = Math.min(100, metrics.totalTrades);
        return { execution, riskMgmt, discipline, consistency, experience };
    }, [metrics]);

    const overallScore = Math.round(
        (attributes.execution * 0.3) + 
        (attributes.riskMgmt * 0.3) + 
        (attributes.discipline * 0.2) + 
        (attributes.consistency * 0.2)
    );

    // XP Calculation Logic
    // XP = (Trades * 50) + (|P&L| / 10)
    // This rewards activity and scale, regardless of direction, but assumes positive expectancy long term.
    const xpCurrent = Math.floor((metrics.tradeCount * 50) + (Math.abs(metrics.totalPnl) / 10));
    const level = Math.floor(Math.sqrt(xpCurrent / 100)) + 1;
    const xpNextLevel = 100 * Math.pow(level, 2);
    const xpProgress = Math.min(100, Math.max(0, (xpCurrent / xpNextLevel) * 100));
    const xpRemaining = xpNextLevel - xpCurrent;

    // Rank Metadata
    const RANKS: { tier: RankTier; minScore: number; color: string; desc: string }[] = [
        { tier: 'Bronze', minScore: 0, color: 'text-amber-700', desc: 'Novice' },
        { tier: 'Silver', minScore: 25, color: 'text-gray-400', desc: 'Apprentice' },
        { tier: 'Gold', minScore: 40, color: 'text-yellow-500', desc: 'Professional' },
        { tier: 'Platinum', minScore: 55, color: 'text-cyan-400', desc: 'Elite' },
        { tier: 'Diamond', minScore: 70, color: 'text-blue-500', desc: 'Master' },
        { tier: 'Master', minScore: 85, color: 'text-purple-500', desc: 'Grandmaster' },
        { tier: 'Grandmaster', minScore: 95, color: 'text-red-500', desc: 'Legend' },
    ];

    const getRank = (score: number) => {
        let currentTierIndex = 0;
        for (let i = RANKS.length - 1; i >= 0; i--) {
            if (score >= RANKS[i].minScore) {
                currentTierIndex = i;
                break;
            }
        }
        return RANKS[currentTierIndex];
    };

    const rankInfo = getRank(overallScore);

    const archetype = useMemo(() => {
        const { execution, riskMgmt, discipline, consistency } = attributes;
        if (consistency > 80 && discipline > 80) return 'Machine';
        if (execution > 80 && metrics.winRate > 60) return 'Sniper';
        if (riskMgmt > 85) return 'Guardian';
        if (metrics.totalTrades > 100) return 'Veteran';
        return 'Tactician';
    }, [attributes, metrics]);

    // Dynamic Advice Logic
    const advice = useMemo(() => {
        const sortedAttrs = Object.entries(attributes).sort(([,a], [,b]) => (a as number) - (b as number));
        const weakest = sortedAttrs[0]; // [key, value]
        
        const adviceMap: Record<string, string> = {
            execution: "Your win rate and precision are lagging. Wait for higher quality setups and confirm entry triggers.",
            riskMgmt: "Drawdowns are too high relative to profits. Tighten stop losses or reduce position size immediately.",
            discipline: "You are ignoring your checklist or tilting after losses. Stick to the plan or stop trading.",
            consistency: "Your P&L is volatile. Stop swinging for home runs; aim for steady base hits.",
            experience: "You simply need more repititions. Keep trading small size to build data."
        };

        return {
            area: weakest[0],
            text: adviceMap[weakest[0]] || "Keep journaling to generate insights."
        };
    }, [attributes]);

    const handleDownloadCertificate = () => {
        const svgContainer = document.getElementById('rank-certificate-hidden');
        const svgNode = svgContainer?.querySelector('svg');
        if (!svgNode) return;
        const svgString = new XMLSerializer().serializeToString(svgNode);
        const encodedData = btoa(unescape(encodeURIComponent(svgString)));
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const scale = 2; 
            canvas.width = svgNode.width.baseVal.value * scale;
            canvas.height = svgNode.height.baseVal.value * scale;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const a = document.createElement('a');
                a.href = canvas.toDataURL('image/png');
                a.download = `XTR_Rank_${rankInfo.tier}_${new Date().toISOString().slice(0, 10)}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            }
        };
        img.src = `data:image/svg+xml;base64,${encodedData}`;
    };

    if (metrics.totalTrades === 0) {
        return (
            <div className="glass-panel p-4 bg-white/50 dark:bg-[#111] border border-gray-200 dark:border-white/10 rounded-xl flex items-center justify-center gap-3">
                <span className="text-xl">⚡️</span>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Log first trade to calibrate rank</p>
            </div>
        );
    }

    return (
        <>
            {/* COMPACT CARD (Default View) */}
            <div 
                onClick={() => setShowDetails(true)}
                className="relative overflow-hidden bg-white dark:bg-[#0A0A0A] border border-gray-200 dark:border-white/10 rounded-xl cursor-pointer hover:border-black dark:hover:border-white transition-all duration-300 group shadow-sm hover:shadow-lg h-20 md:h-24 flex items-center px-4 md:px-6"
            >
                {/* Minimalist Progress Bar Background */}
                <div 
                    className="absolute bottom-0 left-0 h-1 bg-black dark:bg-white transition-all duration-1000 ease-out opacity-20"
                    style={{ width: `${xpProgress}%` }}
                />

                <div className="flex justify-between items-center w-full">
                    {/* Left: Rank Identity */}
                    <div className="flex items-center gap-4">
                        {/* Hexagon Icon */}
                        <div className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center ${rankInfo.color}`}>
                            <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm fill-current">
                                <path d="M50 5 L95 27.5 L95 72.5 L50 95 L5 72.5 L5 27.5 Z" />
                            </svg>
                            <span className="absolute text-white dark:text-black font-black text-xs md:text-sm">{rankInfo.tier[0]}</span>
                        </div>
                        
                        <div>
                            <h3 className="text-lg md:text-2xl font-black text-black dark:text-white leading-none tracking-tight">
                                {rankInfo.tier} <span className="font-medium text-gray-400">{archetype}</span>
                            </h3>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-1">
                                Level {level} • {rankInfo.desc}
                            </p>
                        </div>
                    </div>

                    {/* Right: XP / Score */}
                    <div className="text-right">
                        <div className="text-2xl md:text-3xl font-black text-black dark:text-white tracking-tighter">
                            {overallScore}
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                            Rank Score
                        </div>
                    </div>
                </div>
            </div>

            {/* DETAIL MODAL (Redesigned) */}
            {showDetails && (
                <div 
                    className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
                    onClick={() => setShowDetails(false)}
                >
                    <div 
                        className="w-full max-w-lg bg-white dark:bg-[#0A0A0A] rounded-2xl shadow-2xl overflow-hidden animate-slide-up border border-gray-200 dark:border-white/10"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center">
                            <h3 className="text-sm font-black uppercase tracking-[0.2em] text-gray-500">Operative Profile</h3>
                            <button onClick={() => setShowDetails(false)} className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">✕</button>
                        </div>

                        <div className="p-6 md:p-8 space-y-8">
                            
                            {/* Section 1: Rank Status */}
                            <div className="flex flex-col items-center text-center">
                                <div className={`w-16 h-16 ${rankInfo.color} mb-3`}>
                                    <svg viewBox="0 0 100 100" className="w-full h-full fill-current">
                                        <path d="M50 5 L95 27.5 L95 72.5 L50 95 L5 72.5 L5 27.5 Z" />
                                    </svg>
                                </div>
                                <h2 className="text-4xl font-black text-black dark:text-white tracking-tighter">{rankInfo.tier}</h2>
                                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mt-1">{archetype} • Level {level}</p>
                            </div>

                            {/* Section 2: Core Stats Grid */}
                            <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="p-3 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-100 dark:border-white/5">
                                    <p className="text-[9px] font-bold uppercase text-gray-400 mb-1">Net P&L</p>
                                    <p className={`text-sm font-black ${metrics.totalPnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {metrics.totalPnl !== undefined && metrics.totalPnl !== null ? metrics.totalPnl.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) : '$0'}
                                    </p>
                                </div>
                                <div className="p-3 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-100 dark:border-white/5">
                                    <p className="text-[9px] font-bold uppercase text-gray-400 mb-1">Total Trades</p>
                                    <p className="text-sm font-black text-black dark:text-white">
                                        {metrics.tradeCount}
                                    </p>
                                </div>
                                <div className="p-3 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-100 dark:border-white/5">
                                    <p className="text-[9px] font-bold uppercase text-gray-400 mb-1">Win Rate</p>
                                    <p className="text-sm font-black text-black dark:text-white">
                                        {metrics.winRate !== undefined && metrics.winRate !== null ? metrics.winRate.toFixed(0) : '0'}%
                                    </p>
                                </div>
                            </div>

                            {/* Section 3: Progression & Formula */}
                            <div className="space-y-2">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-bold text-gray-500">XP Progress</span>
                                    <span className="text-xs font-mono text-gray-400">{xpCurrent !== undefined && xpCurrent !== null ? xpCurrent.toLocaleString() : '0'} / {xpNextLevel !== undefined && xpNextLevel !== null ? xpNextLevel.toLocaleString() : '0'}</span>
                                </div>
                                <div className="h-2 w-full bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                                    <div className="h-full bg-black dark:bg-white transition-all duration-1000" style={{ width: `${xpProgress}%` }}></div>
                                </div>
                                <p className="text-[9px] text-gray-400 text-center pt-1">
                                    <span className="font-mono">NEXT LEVEL IN {xpRemaining !== undefined && xpRemaining !== null ? xpRemaining.toLocaleString() : '0'} XP</span>
                                </p>
                                <div className="text-[9px] text-gray-300 dark:text-gray-600 text-center font-mono mt-1">
                                    Formula: (Trades × 50) + (|P&L| / 10)
                                </div>
                            </div>

                            {/* Section 4: AI Coach (Advice) */}
                            <div className="bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-500/20 p-4 rounded-xl">
                                <h4 className="text-xs font-black uppercase tracking-widest text-orange-600 dark:text-orange-400 mb-2 flex items-center gap-2">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                                    Critical Weakness: {advice.area}
                                </h4>
                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200 leading-relaxed">
                                    "{advice.text}"
                                </p>
                            </div>

                            {/* Footer Actions */}
                            <div className="flex gap-3 pt-2">
                                <button onClick={handleDownloadCertificate} className="flex-1 py-3 text-xs font-black uppercase tracking-wider bg-black dark:bg-white text-white dark:text-black rounded-xl hover:opacity-80 transition-opacity">
                                    Download ID
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Hidden Certificate */}
            <div id="rank-certificate-hidden" className="fixed -left-[9999px] top-0 opacity-0 pointer-events-none -z-10">
                <RankCertificate 
                    rank={rankInfo.tier} 
                    level={level} 
                    archetype={archetype}
                    stats={attributes}
                    metrics={{
                        totalTrades: metrics.totalTrades,
                        winRate: metrics.winRate,
                        totalPnl: metrics.totalPnl
                    }}
                    theme={account?.certificateTheme || 'light'}
                    displayUnit={account?.certificatePreference === 'both' ? 'currency' : (account?.certificatePreference || displayUnit)}
                    accountSize={accountSize}
                />
            </div>
        </>
    );
};

export default TraderRankCard;
