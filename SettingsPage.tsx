
import React, { useState } from 'react';
import Calculators from '../components/ForexCalculator';
import EquitySimulator from '../components/EquitySimulator';
import AIBacktester from '../components/AIBacktester';
import { CompoundingCalculator, FibonacciCalculator } from '../components/ExtraCalculators';
import { useStickyState } from '../hooks/useStickyState';
import RiskCalculatorTool from '../components/RiskCalculatorTool';
import PlatformTool from '../components/PlatformTool';
import { Account, Trade } from '../types';

interface CalculatorPageProps {
    account: Account;
    trades: Trade[];
    userId?: string | null;
}

const CalculatorPage: React.FC<CalculatorPageProps> = ({ account, trades, userId }) => {
    const [activeTab, setActiveTab] = useStickyState<'tools' | 'forex' | 'equity' | 'backtest' | 'risk' | 'platform'>('platform', 'ui_calculator_activeTab', userId);
    const hasApiKey = !!process.env.API_KEY;

    const TabButton = ({ id, label }: { id: typeof activeTab, label: string }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all whitespace-nowrap ${
                activeTab === id 
                ? 'bg-accent-600 text-white shadow-lg' 
                : 'bg-white/50 dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-white/10'
            }`}
        >
            {label}
        </button>
    );

    return (
        <div className="animate-fade-in max-w-6xl mx-auto space-y-8 pb-10">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Tools & Simulators</h1>
                <div className="flex gap-2 bg-gray-100 dark:bg-gray-800/50 p-1.5 rounded-full overflow-x-auto max-w-full">
                    <TabButton id="platform" label="PROP Tool" />
                    <TabButton id="risk" label="Auto Risk" />
                    <TabButton id="forex" label="Forex Calc" />
                    <TabButton id="equity" label="Equity Sim" />
                    <TabButton id="backtest" label="AI Backtest" />
                    <TabButton id="tools" label="Extra Tools" />
                </div>
            </div>
            
            {activeTab === 'platform' && (
                <PlatformTool userId={userId} />
            )}

            {activeTab === 'risk' && (
                <RiskCalculatorTool account={account} trades={trades} userId={userId} />
            )}

            {activeTab === 'tools' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="glass-panel p-6">
                        <CompoundingCalculator />
                    </div>
                    <div className="glass-panel p-6">
                        <FibonacciCalculator />
                    </div>
                </div>
            )}

            {activeTab === 'forex' && (
                <Calculators userId={userId} initialAccountBalance={account.size} />
            )}

            {activeTab === 'equity' && (
                <EquitySimulator initialBalance={account.size} />
            )}

            {activeTab === 'backtest' && (
                <AIBacktester hasApiKey={hasApiKey} />
            )}
        </div>
    );
};

export default CalculatorPage;
