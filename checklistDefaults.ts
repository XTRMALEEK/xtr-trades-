import React, { useState } from 'react';
import { AssetType, Account } from '../types';

interface CreateManualAccountPageProps {
    onCreate: (details: { name: string; type: string; size: number; defaultAssetType: AssetType }) => void;
    onBack: () => void;
    existingAccounts?: Account[];
}

const CreateManualAccountPage: React.FC<CreateManualAccountPageProps> = ({ onCreate, onBack, existingAccounts = [] }) => {
    const [name, setName] = useState('');
    const [type, setType] = useState('');
    const [size, setSize] = useState('');
    const [defaultAssetType, setDefaultAssetType] = useState<AssetType>(AssetType.Forex);
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const trimmedName = name.trim();
        const accountSize = parseFloat(size);

        if (!trimmedName) { setError('Account name is required.'); return; }
        if (isNaN(accountSize) || accountSize <= 0) { setError('Please enter a valid positive account size.'); return; }

        // Prevent duplicate journal names (case-insensitive)
        const isDuplicate = existingAccounts.some(a => a.name.toLowerCase().trim() === trimmedName.toLowerCase());
        if (isDuplicate) {
            setError(`A journal named "${trimmedName}" already exists. Please choose a different name.`);
            return;
        }

        onCreate({ name: trimmedName, type: type.trim(), size: accountSize, defaultAssetType });
    };

    const inputCls = "w-full bg-gray-50 dark:bg-surface-raised border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:border-transparent transition-all text-sm";
    const labelCls = "block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2";

    return (
        <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#000000] flex items-center justify-center p-4 font-sans">
            <div className="w-full max-w-md bg-white dark:bg-surface rounded-3xl shadow-2xl p-8 animate-fade-in-up border border-gray-100 dark:border-white/10">
                <div className="flex items-center gap-3 mb-8">
                    <button onClick={onBack} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-500 dark:text-gray-400">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    </button>
                    <div>
                        <h2 className="text-xl font-black text-gray-900 dark:text-white">New Trading Journal</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Configure your account settings</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className={labelCls}>Journal Name *</label>
                        <input type="text" value={name} onChange={e => { setName(e.target.value); setError(''); }} className={inputCls} placeholder="e.g. Forex Main, Prop Firm A" required autoFocus />
                    </div>

                    <div>
                        <label className={labelCls}>Primary Market *</label>
                        <select value={defaultAssetType} onChange={e => setDefaultAssetType(e.target.value as AssetType)} className={inputCls}>
                            {Object.values(AssetType).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                        <p className="text-[11px] text-gray-400 dark:text-gray-600 mt-1.5">Sets trade entry defaults for this market.</p>
                    </div>

                    <div>
                        <label className={labelCls}>Account Type</label>
                        <input type="text" value={type} onChange={e => setType(e.target.value)} className={inputCls} placeholder="e.g. Funded, Personal, Challenge" />
                    </div>

                    <div>
                        <label className={labelCls}>Starting Balance *</label>
                        <div className="relative">
                            <span className="absolute inset-y-0 left-4 flex items-center text-gray-400 dark:text-gray-500 text-sm font-bold">$</span>
                            <input type="number" value={size} onChange={e => { setSize(e.target.value); setError(''); }} className={inputCls + ' pl-8'} placeholder="100,000" required min="0.01" step="any" />
                        </div>
                    </div>

                    {error && (
                        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 animate-fade-in">
                            <p className="text-xs text-red-600 dark:text-red-400 font-semibold">{error}</p>
                        </div>
                    )}

                    <div className="pt-2">
                        <button type="submit" className="w-full h-13 py-3.5 bg-accent-600 hover:bg-accent-500 active:scale-[0.98] text-white font-bold text-sm uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-accent-500/20">
                            Create Journal
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateManualAccountPage;
