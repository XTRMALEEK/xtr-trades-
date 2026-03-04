
import React, { useRef, useState } from 'react';
import { Trade } from '../../types';

interface DataPrivacySettingsProps {
    onClearData: () => void;
    trades: Trade[];
    onBackupComplete: () => void;
}

const DataPrivacySettings: React.FC<DataPrivacySettingsProps> = ({ onClearData, trades, onBackupComplete }) => {
    const restoreInputRef = useRef<HTMLInputElement>(null);
    const [restoreError, setRestoreError] = useState<string | null>(null);
    
    // --- CSV Export (Trades Only) ---
    const handleExportCsv = () => {
        if (trades.length === 0) {
            alert("No trades to export.");
            return;
        }

        const headers = [
            'ID', 'Entry Date', 'Exit Date', 'Ticker', 'Asset Type', 'Direction', 'Quantity', 
            'Status', 'Entry Price', 'Exit Price', 'Net P/L', 'Commission', 'Strategy', 'Notes'
        ];

        const csvRows = trades.map(t => [
            t.id,
            t.entryDate,
            t.exitDate || '',
            t.ticker,
            t.assetType,
            t.direction,
            t.quantity,
            t.status,
            t.entryPrice,
            t.exitPrice || '',
            t.netPnl || '',
            t.commission,
            `"${(t.strategy || '').replace(/"/g, '""')}"`,
            `"${(t.notes || '').replace(/"/g, '""')}"`
        ].join(','));

        const csvContent = [headers.join(','), ...csvRows].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `xtr_trades_export_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Notify parent that data is technically backed up (at least the trades)
        // Although JSON is the full backup, exporting CSV is often enough for users to feel safe.
        onBackupComplete();
    };

    // --- Full System Backup (JSON) ---
    const handleFullBackup = () => {
        try {
            // Collect everything from LocalStorage
            const backupData: Record<string, string> = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key) {
                    const value = localStorage.getItem(key);
                    if (value) backupData[key] = value;
                }
            }

            // Wrap in a meta object for validation
            const payload = {
                meta: {
                    version: '1.0',
                    appName: 'XTR_TRADES',
                    timestamp: new Date().toISOString(),
                    itemCount: Object.keys(backupData).length
                },
                data: backupData
            };

            const jsonContent = JSON.stringify(payload, null, 2);
            const blob = new Blob([jsonContent], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            // Use .xtr extension (or .json) to signify specific app data
            link.setAttribute('download', `xtr_full_backup_${new Date().toISOString().slice(0,10)}.json`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // Notify parent that data is safe
            onBackupComplete();

        } catch (err) {
            console.error(err);
            alert("Failed to generate backup.");
        }
    };

    // --- Full System Restore ---
    const handleRestoreClick = () => {
        if (window.confirm("WARNING: This will overwrite ALL current data, settings, and trades with the backup file. This cannot be undone. Are you sure?")) {
            restoreInputRef.current?.click();
        }
    };

    const processRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const content = event.target?.result as string;
                const parsed = JSON.parse(content);

                // Basic validation
                if (!parsed.meta || parsed.meta.appName !== 'XTR_TRADES' || !parsed.data) {
                    throw new Error("Invalid backup file. Missing XTR signature.");
                }

                // Perform Restore
                localStorage.clear();
                Object.entries(parsed.data).forEach(([key, value]) => {
                    localStorage.setItem(key, value as string);
                });

                alert("Restore successful! The app will now reload.");
                window.location.reload();

            } catch (err) {
                console.error(err);
                setRestoreError("Failed to restore. The file might be corrupted or from an incompatible version.");
            }
        };
        reader.readAsText(file);
        // Reset input
        e.target.value = '';
    };

    const handleResetUi = () => {
        if (window.confirm("Are you sure you want to reset all UI preferences? This will reset filters, view modes, and theme settings to default, but will NOT affect your trade data.")) {
            for (let i = localStorage.length - 1; i >= 0; i--) {
                const key = localStorage.key(i);
                if (key && key.startsWith('ui_')) {
                    localStorage.removeItem(key);
                }
            }
            alert("UI preferences have been reset. The app will now reload.");
            window.location.reload();
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Data & Privacy</h2>
            
            {/* Full System Backup Section */}
            <div className="p-6 border rounded-lg bg-indigo-50/50 dark:bg-indigo-900/10 border-indigo-200 dark:border-indigo-800 space-y-4">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-indigo-100 dark:bg-indigo-800 rounded-full text-indigo-600 dark:text-indigo-300">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Full System Backup & Restore</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            Save everything: Trades, Settings, Dark Mode preference, Checklists, and Photos. 
                            Use this file to migrate your entire journal to a new device or browser.
                        </p>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 pt-2">
                    <button 
                        onClick={handleFullBackup}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl transition duration-300 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        Download Full Backup
                    </button>
                    
                    <button 
                        onClick={handleRestoreClick}
                        className="flex-1 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 font-bold py-3 px-4 rounded-xl transition duration-300 flex items-center justify-center gap-2"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m-4-4v12" /></svg>
                        Restore from File
                    </button>
                    
                    <input 
                        type="file" 
                        ref={restoreInputRef} 
                        onChange={processRestoreFile} 
                        accept=".json" 
                        className="hidden" 
                    />
                </div>
                {restoreError && (
                    <div className="p-3 bg-red-100 text-red-700 rounded-lg text-sm font-medium text-center">
                        {restoreError}
                    </div>
                )}
            </div>

            {/* CSV Export Section */}
            <div className="p-6 border rounded-lg bg-gray-50/50 dark:bg-gray-900/20 dark:border-gray-700 space-y-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">Interface Reset</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Restore all UI settings (filters, view modes, etc.) to their defaults without affecting your trade data.</p>
                    <button 
                        onClick={handleResetUi}
                        className="glass-button bg-amber-100 dark:bg-amber-900/20 hover:bg-amber-200 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-400 font-bold py-2 px-4 rounded-md transition duration-300"
                    >
                        Reset UI Preferences
                    </button>
                </div>
            </div>

            {/* Danger Zone */}
            <div className="p-6 border border-red-200 dark:border-red-900/30 rounded-lg bg-red-50/50 dark:bg-red-900/10">
                <h3 className="text-lg font-semibold text-red-600 mb-2">Danger Zone</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Permanently delete all of your trade data from this device. This action cannot be undone.</p>
                <button 
                    onClick={onClearData}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-300 shadow-lg shadow-red-600/20"
                >
                    Clear All Data
                </button>
            </div>
        </div>
    );
};

export default DataPrivacySettings;
