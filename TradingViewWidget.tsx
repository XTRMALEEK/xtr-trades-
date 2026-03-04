
import React, { useState } from 'react';
import { formatValue } from '../utils/tradeCalculations';
import { useStickyState } from '../hooks/useStickyState';

interface MobileStatisticsProps {
    performanceMetrics: {
        equity: number;
        balance: number;
        winRate: number;
        averageProfit: number;
        averageLoss: number;
        totalTrades: number;
        profitFactor: number;
        totalPnl: number;
        tradeExpectancy: number;
    };
    displayUnit?: 'currency' | 'percent';
    initialBalance?: number;
    privacyStyle?: 'blur' | 'mask';
    defaultHidden?: boolean;
    userId?: string | null;
}

const StatCard: React.FC<{
    label: string;
    value: string | number;
    sub?: string;
    trend?: 'up' | 'down' | 'neutral';
    color?: string;
    isLarge?: boolean;
    onClick?: () => void;
    isBlurred?: boolean;
}> = ({ label, value, sub, trend, color, isLarge, onClick, isBlurred }) => (
    <div 
        onClick={onClick}
        className={`glass relative overflow-hidden rounded-[1.5rem] flex flex-col justify-between ${isLarge ? 'col-span-2 h-40 bg-white/70 dark:bg-white/5' : 'h-32 bg-white/60 dark:bg-white/5'} hover:bg-white/80 dark:hover:bg-white/10 transition-colors border border-white/40 dark:border-white/10 p-5`}
    >
        <div className="flex justify-between items-start z-10">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">{label}</span>
            {trend && (
                <span className={`text-xs font-bold ${trend === 'up' ? 'text-emerald-600 dark:text-emerald-400' : trend === 'down' ? 'text-rose-600 dark:text-rose-400' : 'text-gray-500'}`}>
                    {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '—'}
                </span>
            )}
        </div>
        
        <div className={`relative z-10 ${isBlurred ? 'blur-md opacity-50' : ''} transition-all duration-300`}>
            <div className={`font-black tracking-tighter ${isLarge ? 'text-5xl' : 'text-2xl'} ${color || 'text-gray-900 dark:text-white'}`}>
                {value}
            </div>
            {sub && <div className="text-[10px] font-bold text-gray-500 mt-1 uppercase tracking-widest">{sub}</div>}
        </div>
    </div>
);

const MobileStatistics: React.FC<MobileStatisticsProps> = ({ performanceMetrics, displayUnit = 'currency', initialBalance = 10000, privacyStyle = 'blur', defaultHidden = false, userId }) => {
    const [isEquityBlurred, setIsEquityBlurred] = useStickyState(defaultHidden, 'ui_dashboard_equityBlurred', userId);
    
    const equityDisplay = displayUnit === 'percent'
        ? `${((performanceMetrics.equity / initialBalance) * 100).toFixed(2)}%`
        : formatValue(performanceMetrics.equity, 'currency', initialBalance);

    const netPnlDisplay = formatValue(performanceMetrics.totalPnl, displayUnit as 'currency' | 'percent', initialBalance);
    const avgWinDisplay = formatValue(performanceMetrics.averageProfit, displayUnit as 'currency' | 'percent', initialBalance);
    const avgLossDisplay = formatValue(performanceMetrics.averageLoss, displayUnit as 'currency' | 'percent', initialBalance);

    return (
        <div className="grid grid-cols-2 gap-4">
            <StatCard 
                isLarge 
                label="Total Equity" 
                value={equityDisplay} 
                sub="Account Balance"
                isBlurred={isEquityBlurred}
                onClick={() => setIsEquityBlurred(!isEquityBlurred)}
                color="text-gray-900 dark:text-white"
            />
            <StatCard 
                label="Win Rate" 
                value={`${performanceMetrics.winRate.toFixed(0)}%`} 
                color={performanceMetrics.winRate > 50 ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'}
                trend={performanceMetrics.winRate > 50 ? 'up' : 'neutral'}
            />
            <StatCard 
                label="Profit Factor" 
                value={isFinite(performanceMetrics.profitFactor) ? performanceMetrics.profitFactor.toFixed(2) : '∞'} 
                color={performanceMetrics.profitFactor > 1.5 ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-900 dark:text-white'}
            />
            <StatCard 
                label="Net P&L" 
                value={netPnlDisplay} 
                color={performanceMetrics.totalPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}
                trend={performanceMetrics.totalPnl >= 0 ? 'up' : 'down'}
            />
            <StatCard label="Avg Win" value={avgWinDisplay} color="text-emerald-600 dark:text-emerald-400" />
            <StatCard label="Avg Loss" value={avgLossDisplay} color="text-rose-600 dark:text-rose-400" />
            <StatCard label="Trades" value={performanceMetrics.totalTrades} />
            <StatCard label="Expectancy" value={formatValue(performanceMetrics.tradeExpectancy, displayUnit as 'currency' | 'percent', initialBalance)} />
        </div>
    );
};

export default MobileStatistics;
