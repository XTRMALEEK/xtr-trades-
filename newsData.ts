import React from 'react';
import { UserProfile, Account } from '../types';

const AccountSelectionPage: React.FC<{
    accounts: Account[];
    onSelectAccount: (id: string) => void;
    onNavigateToCreateManual: () => void;
    currentUser: UserProfile;
    onLogout: () => void;
}> = ({ accounts, onSelectAccount, onNavigateToCreateManual, currentUser, onLogout }) => {

    // Deduplicate accounts by name (same name = same journal) — safety guard
    const uniqueAccounts = accounts.reduce<Account[]>((acc, cur) => {
        const exists = acc.find(a => a.name.toLowerCase().trim() === cur.name.toLowerCase().trim());
        if (!exists) acc.push(cur);
        return acc;
    }, []);

    return (
        <div className="min-h-screen bg-[#000000] flex flex-col items-center justify-center p-6 md:p-10 relative overflow-hidden">
            {/* Ambient */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.04)_0%,transparent_70%)] pointer-events-none" />
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent-600/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="absolute top-6 right-6 z-20">
                <button onClick={onLogout} className="text-gray-500 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5">
                    Sign Out
                </button>
            </div>

            <div className="relative z-10 w-full max-w-5xl animate-fade-in-up">
                <div className="text-center mb-12 md:mb-16">
                    <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 mb-6">
                        <span className="w-2 h-2 rounded-full bg-accent-400 inline-block" />
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">{currentUser.name}</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter mb-3">Select Journal</h1>
                    <p className="text-gray-500 text-sm">Choose a trading journal or create a new one.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
                    {uniqueAccounts.map((acc, idx) => {
                        const growthColor = acc.size > 0 ? 'text-emerald-400' : 'text-gray-400';
                        return (
                            <button
                                key={acc.id}
                                onClick={() => onSelectAccount(acc.id)}
                                style={{ animationDelay: `${idx * 60}ms` }}
                                className="animate-fade-in-up glass-card group p-6 md:p-8 text-left bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-accent-500/40 transition-all hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-accent-500/10"
                            >
                                <div className="flex items-start justify-between mb-6">
                                    <div className="w-11 h-11 rounded-2xl bg-accent-600/15 flex items-center justify-center group-hover:scale-110 transition-transform text-accent-400">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                                    </div>
                                    {acc.accountType && (
                                        <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500 border border-white/10 rounded-full px-2 py-0.5">{acc.accountType}</span>
                                    )}
                                </div>
                                <h3 className="text-xl font-black text-white mb-1 truncate">{acc.name}</h3>
                                <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-5">{acc.defaultAssetType ?? 'Multi-Asset'}</p>
                                <div className="pt-4 border-t border-white/[0.06]">
                                    <p className="text-[10px] text-gray-600 uppercase font-bold mb-1">Starting Balance</p>
                                    <p className={`text-lg font-mono font-bold ${growthColor}`}>${acc.size.toLocaleString()}</p>
                                </div>
                            </button>
                        );
                    })}

                    {/* Create new */}
                    <button
                        onClick={onNavigateToCreateManual}
                        className="glass-card group p-6 md:p-8 flex flex-col items-center justify-center text-center border-2 border-dashed border-white/10 hover:border-accent-500/40 bg-transparent hover:bg-white/[0.03] transition-all hover:-translate-y-1"
                    >
                        <div className="w-14 h-14 rounded-full border-2 border-white/15 flex items-center justify-center mb-4 group-hover:border-accent-500/60 group-hover:bg-accent-500/10 transition-all">
                            <svg className="w-6 h-6 text-white/40 group-hover:text-accent-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                        </div>
                        <h3 className="text-sm font-bold text-white/60 group-hover:text-white/90 uppercase tracking-wider transition-colors">New Journal</h3>
                        <p className="text-xs text-white/30 mt-1">Create trading account</p>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AccountSelectionPage;
