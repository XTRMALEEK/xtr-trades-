
import React from 'react';
import { Account, Goal } from '../types';

interface GoalsWidgetProps {
    account: Account;
    performanceMetrics: {
        totalTrades: number;
        totalPnl: number;
        equity: number;
        winRate: number;
        maxConsecWins?: number;
    };
}

const GoalsWidget: React.FC<GoalsWidgetProps> = ({ account, performanceMetrics }) => {
    const goals = account.goals || [];

    if (goals.length === 0) return null;

    const calculateProgress = (goal: Goal): number => {
        let current = 0;
        switch (goal.type) {
            case 'balance':
                current = performanceMetrics.equity;
                break;
            case 'monthly_pnl':
                current = performanceMetrics.totalPnl;
                break;
            case 'total_profit':
                current = performanceMetrics.totalPnl;
                break;
            case 'win_streak':
                current = performanceMetrics.maxConsecWins || 0;
                break;
            default:
                current = 0;
        }
        const percent = (current / goal.target) * 100;
        return Math.min(Math.max(percent, 0), 100);
    };

    const getCurrentValueDisplay = (goal: Goal, progress: number) => {
        const isCompleted = progress >= 100;
        if (isCompleted) return 'Done';
        
        let current = 0;
         switch (goal.type) {
            case 'balance': current = performanceMetrics.equity; break;
            case 'monthly_pnl': current = performanceMetrics.totalPnl; break;
            case 'total_profit': current = performanceMetrics.totalPnl; break;
            case 'win_streak': current = performanceMetrics.maxConsecWins || 0; break;
        }

        if (goal.unit === 'currency') return current.toLocaleString('en-US', { style: 'currency', currency: account.currency, maximumFractionDigits: 0 });
        if (goal.unit === 'percent') return `${current.toFixed(1)}%`;
        return current.toString();
    };

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 animate-fade-in delay-200">
            {goals.map(goal => {
                const progress = calculateProgress(goal);
                const isCompleted = progress >= 100;
                
                return (
                    <div key={goal.id} className="glass-card p-4 flex flex-col justify-between h-28 bg-white/40 dark:bg-white/5 border border-white/20 dark:border-white/5 rounded-3xl hover:scale-105 transition-transform duration-300">
                        <div className="flex justify-between items-start">
                            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-wide truncate pr-2">{goal.title}</h4>
                            {isCompleted && <div className="text-green-500 font-bold text-xs animate-scale-in">COMPLETED</div>}
                        </div>
                        
                        <div>
                            <div className="flex justify-between items-end mb-2">
                                <span className={`text-lg font-black tracking-tight ${isCompleted ? 'text-green-600 dark:text-green-400' : 'text-gray-900 dark:text-white'}`}>
                                    {getCurrentValueDisplay(goal, progress)}
                                </span>
                                <span className="text-[10px] text-gray-400 font-bold">
                                    {Math.round(progress)}%
                                </span>
                            </div>
                            
                            <div className="w-full bg-gray-200 dark:bg-gray-700/50 rounded-full h-2 overflow-hidden shadow-inner">
                                <div 
                                    className={`h-full rounded-full transition-all duration-1000 ease-out ${isCompleted ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.6)]' : 'bg-accent-500 shadow-[0_0_15px_rgba(var(--accent-500),0.6)]'}`}
                                    style={{ width: `${progress}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default GoalsWidget;
