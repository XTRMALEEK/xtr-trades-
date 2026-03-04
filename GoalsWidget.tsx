
import React, { useState } from 'react';
import { Account, Goal, GoalType } from '../../types';

interface GoalSettingsProps {
    account: Account;
    onUpdateAccount: (account: Account) => void;
}

const GoalSettings: React.FC<GoalSettingsProps> = ({ account, onUpdateAccount }) => {
    const [newGoalTitle, setNewGoalTitle] = useState('');
    const [newGoalTarget, setNewGoalTarget] = useState('');
    const [newGoalType, setNewGoalType] = useState<GoalType>('balance');

    const handleAddGoal = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newGoalTitle || !newGoalTarget) return;

        const target = parseFloat(newGoalTarget);
        if (isNaN(target)) return;

        let unit: 'currency' | 'percent' | 'number' = 'currency';
        if (newGoalType === 'monthly_pnl') unit = 'currency'; // Could be percent, but let's assume currency for PnL for now or add toggle
        if (newGoalType === 'win_streak' || newGoalType === 'trade_count') unit = 'number';

        const newGoal: Goal = {
            id: Date.now().toString(),
            title: newGoalTitle,
            type: newGoalType,
            target: target,
            unit: unit
        };

        const updatedGoals = [...(account.goals || []), newGoal];
        onUpdateAccount({ ...account, goals: updatedGoals });
        
        setNewGoalTitle('');
        setNewGoalTarget('');
    };

    const handleDeleteGoal = (id: string) => {
        const updatedGoals = (account.goals || []).filter(g => g.id !== id);
        onUpdateAccount({ ...account, goals: updatedGoals });
    };

    const handleCertPrefChange = (pref: 'currency' | 'percent' | 'both') => {
        onUpdateAccount({ ...account, certificatePreference: pref });
    };

    const handleCertThemeChange = (theme: 'light' | 'dark') => {
        onUpdateAccount({ ...account, certificateTheme: theme });
    };

    const handleCertFormatChange = (format: 'png' | 'jpeg') => {
        onUpdateAccount({ ...account, certificateFileFormat: format });
    };

    const handleDefaultCategoryChange = (category: 'Daily' | 'Weekly' | 'Monthly' | 'Yearly') => {
        onUpdateAccount({ ...account, defaultGoalCategory: category });
    };

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Certificate Preferences */}
            <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">Certificate & Goals</h2>
                
                <div className="p-6 border rounded-lg bg-gray-50/50 dark:bg-gray-900/20 dark:border-gray-700 mb-8 space-y-6">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">Share Certificate Style</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            Configure how your achievements are displayed when sharing.
                        </p>
                        
                        {/* P&L Display */}
                        <div className="mb-6">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">P&L Display Format</label>
                            <div className="flex gap-4">
                                {[
                                    { value: 'currency', label: 'Currency Only ($)' },
                                    { value: 'percent', label: 'Percentage Only (%)' },
                                    { value: 'both', label: 'Both ($ & %)' }
                                ].map((option) => (
                                    <label key={option.value} className="flex items-center gap-2 cursor-pointer p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-accent-500 transition-colors flex-1">
                                        <input 
                                            type="radio" 
                                            name="certPref" 
                                            checked={(account.certificatePreference || 'currency') === option.value}
                                            onChange={() => handleCertPrefChange(option.value as any)}
                                            className="text-accent-600 focus:ring-accent-500"
                                        />
                                        <span className="text-sm font-bold text-gray-700 dark:text-gray-200">{option.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Theme & Format Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Export Theme</label>
                                <div className="flex bg-gray-200 dark:bg-gray-800 p-1 rounded-lg">
                                    <button 
                                        onClick={() => handleCertThemeChange('light')}
                                        className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${!account.certificateTheme || account.certificateTheme === 'light' ? 'bg-white shadow text-gray-900' : 'text-gray-500 dark:text-gray-400'}`}
                                    >
                                        Light
                                    </button>
                                    <button 
                                        onClick={() => handleCertThemeChange('dark')}
                                        className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${account.certificateTheme === 'dark' ? 'bg-gray-900 shadow text-white' : 'text-gray-500 dark:text-gray-400'}`}
                                    >
                                        Dark
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">File Format</label>
                                <div className="flex bg-gray-200 dark:bg-gray-800 p-1 rounded-lg">
                                    <button 
                                        onClick={() => handleCertFormatChange('png')}
                                        className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${!account.certificateFileFormat || account.certificateFileFormat === 'png' ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}
                                    >
                                        PNG
                                    </button>
                                    <button 
                                        onClick={() => handleCertFormatChange('jpeg')}
                                        className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${account.certificateFileFormat === 'jpeg' ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}
                                    >
                                        JPG
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">Start Goal View</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            Select which goal timeframe opens by default on the Goals page.
                        </p>
                        <select 
                            value={account.defaultGoalCategory || 'Daily'} 
                            onChange={(e) => handleDefaultCategoryChange(e.target.value as any)}
                            className="glass-input w-full md:w-1/2 p-3 text-sm font-bold"
                        >
                            <option value="Daily">Daily Goals</option>
                            <option value="Weekly">Weekly Goals</option>
                            <option value="Monthly">Monthly Goals</option>
                            <option value="Yearly">Yearly Goals</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Goal Setting */}
            <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Performance Targets (Dashboard Widget)</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                    Set specific numerical targets to track your progress on the main dashboard.
                </p>

                <div className="glass-panel p-6 bg-white/60 dark:bg-white/5 mb-6">
                    <form onSubmit={handleAddGoal} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="md:col-span-1">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Goal Type</label>
                            <select 
                                value={newGoalType} 
                                onChange={(e) => setNewGoalType(e.target.value as GoalType)}
                                className="glass-input w-full p-2.5 text-sm"
                            >
                                <option value="balance">Account Balance</option>
                                <option value="monthly_pnl">Monthly P&L ($)</option>
                                <option value="total_profit">Total Profit ($)</option>
                                <option value="win_streak">Win Streak</option>
                            </select>
                        </div>
                        <div className="md:col-span-1">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Title</label>
                            <input 
                                type="text" 
                                value={newGoalTitle} 
                                onChange={(e) => setNewGoalTitle(e.target.value)} 
                                placeholder="e.g. Road to 100k" 
                                className="glass-input w-full p-2.5 text-sm"
                            />
                        </div>
                        <div className="md:col-span-1">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Target Value</label>
                            <input 
                                type="number" 
                                value={newGoalTarget} 
                                onChange={(e) => setNewGoalTarget(e.target.value)} 
                                placeholder="100000" 
                                className="glass-input w-full p-2.5 text-sm"
                            />
                        </div>
                        <div className="md:col-span-1">
                            <button type="submit" className="w-full bg-accent-600 hover:bg-accent-700 text-white font-bold py-2.5 rounded-lg transition-colors shadow-lg">
                                Add Goal
                            </button>
                        </div>
                    </form>
                </div>

                <div className="space-y-3">
                    {(!account.goals || account.goals.length === 0) && (
                        <p className="text-gray-500 italic text-center py-4">No widget goals set yet.</p>
                    )}
                    {account.goals?.map((goal) => (
                        <div key={goal.id} className="flex justify-between items-center bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-accent-100 dark:bg-accent-900/30 rounded-full text-accent-600 dark:text-accent-400">
                                    {goal.type === 'balance' && <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                                    {goal.type === 'monthly_pnl' && <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>}
                                    {goal.type === 'total_profit' && <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
                                    {goal.type === 'win_streak' && <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>}
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900 dark:text-gray-100">{goal.title}</h4>
                                    <p className="text-xs text-gray-500 uppercase tracking-wider mt-0.5">
                                        Target: {goal.target.toLocaleString()} {goal.unit === 'currency' ? account.currency : (goal.unit === 'percent' ? '%' : '')}
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => handleDeleteGoal(goal.id)}
                                className="text-gray-400 hover:text-red-500 transition-colors p-2"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default GoalSettings;
