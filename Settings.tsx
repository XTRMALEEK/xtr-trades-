
import React from 'react';
import { Account } from '../../types';

interface NotificationSettingsProps {
    account: Account;
    onUpdateAccount: (account: Account) => void;
}

const Toggle: React.FC<{ label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }> = ({ label, description, checked, onChange }) => (
    <div className="flex items-center justify-between py-4">
        <div className="flex-grow pr-4">
            <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">{label}</h4>
            <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
        </div>
        <button
            onClick={() => onChange(!checked)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${checked ? 'bg-accent-600' : 'bg-gray-200 dark:bg-gray-700'}`}
        >
            <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-5' : 'translate-x-0'}`}
            />
        </button>
    </div>
);

const NotificationSettings: React.FC<NotificationSettingsProps> = ({ account, onUpdateAccount }) => {
    
    const notifications = account.notifications || {
        dailySummary: false,
        riskAlerts: true,
        weeklyReport: false,
        backupReminder: true // Default to true
    };

    const handleToggle = (key: keyof typeof notifications, value: boolean) => {
        onUpdateAccount({
            ...account,
            notifications: {
                ...notifications,
                [key]: value
            }
        });
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Notifications</h2>
            
            <div className="p-6 border rounded-lg bg-gray-50/50 dark:bg-gray-900/20 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
                <Toggle 
                    label="Risk Management Alerts" 
                    description="Receive an immediate visual alert on the dashboard if you exceed your daily loss or drawdown limits."
                    checked={notifications.riskAlerts}
                    onChange={(v) => handleToggle('riskAlerts', v)}
                />
                <Toggle 
                    label="Backup Reminder on Exit" 
                    description="If you have unsaved changes, the browser will ask you to confirm before closing the tab."
                    checked={notifications.backupReminder !== false} // Default true if undefined
                    onChange={(v) => handleToggle('backupReminder', v)}
                />
                <Toggle 
                    label="Daily Summary Email" 
                    description="Get a summary of your daily P&L and trade stats sent to your email at market close. (Simulated)"
                    checked={notifications.dailySummary}
                    onChange={(v) => handleToggle('dailySummary', v)}
                />
                <Toggle 
                    label="Weekly Performance Report" 
                    description="Receive a detailed breakdown of your weekly trading performance every Sunday. (Simulated)"
                    checked={notifications.weeklyReport}
                    onChange={(v) => handleToggle('weeklyReport', v)}
                />
            </div>
            
             <p className="text-xs text-gray-400 dark:text-gray-500 italic mt-4">
                * Note: Email notifications are simulated in this version of the app. Risk alerts are fully functional within the dashboard.
            </p>
        </div>
    );
};

export default NotificationSettings;
