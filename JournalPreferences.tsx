
import React from 'react';
import { Account } from '../../types';

interface ConnectedAccountSettingsProps {
    account: Account;
    onUpdateAccount?: (account: Account) => void; // Made optional to maintain compatibility if parent doesn't pass it yet, but we need it
    onDisconnect: () => void;
}

const ConnectedAccountSettings: React.FC<ConnectedAccountSettingsProps> = ({ account, onDisconnect, onUpdateAccount }) => {
    const inputClasses = "w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-500";
    const labelClasses = "block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1";

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Account Settings</h2>
             <div className="p-6 border rounded-lg bg-gray-50/50 dark:bg-gray-900/20 dark:border-gray-700 space-y-6">
                 <div>
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">{account.name}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        This is a manual journal. All trades must be entered by hand or via the AI-powered import tool.
                    </p>
                </div>

                {/* Risk Management Section */}
                {onUpdateAccount && (
                    <div className="border-t dark:border-gray-700 pt-4">
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">Risk Management Controls</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label htmlFor="dailyLossLimit" className={labelClasses}>Daily Loss Limit ($)</label>
                                <input
                                    id="dailyLossLimit"
                                    type="number"
                                    value={account.dailyLossLimit || ''}
                                    onChange={(e) => onUpdateAccount({ ...account, dailyLossLimit: parseFloat(e.target.value) || undefined })}
                                    className={inputClasses}
                                    placeholder="e.g. 500"
                                />
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    The dashboard will show a critical warning if your daily loss exceeds this amount.
                                </p>
                            </div>
                            <div>
                                <label htmlFor="maxDrawdownLimit" className={labelClasses}>Max Drawdown Limit (%)</label>
                                <input
                                    id="maxDrawdownLimit"
                                    type="number"
                                    value={account.maxDrawdownLimit || ''}
                                    onChange={(e) => onUpdateAccount({ ...account, maxDrawdownLimit: parseFloat(e.target.value) || undefined })}
                                    className={inputClasses}
                                    placeholder="e.g. 10"
                                />
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    Receive a warning if your total account drawdown exceeds this percentage.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                <div className="border-t dark:border-gray-700 pt-4">
                    <h3 className="text-lg font-semibold text-red-600 mb-2">Danger Zone</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        This will permanently delete this journal and all of its trade data. This action cannot be undone.
                    </p>
                    <button 
                        onClick={onDisconnect}
                        className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-300"
                    >
                        Delete Journal
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConnectedAccountSettings;
