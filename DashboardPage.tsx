import React, { useState, useRef } from 'react';

interface BootUpPageProps {
    onLocalLogin: (username: string) => void;
}

const simpleHash = (str: string): string => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = (h * 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
};

const BootUpPage: React.FC<BootUpPageProps> = ({ onLocalLogin }) => {
    const [username, setUsername] = useState('');
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [step, setStep] = useState<'identity' | 'pin_create' | 'pin_enter'>('identity');
    const [error, setError] = useState('');
    const [pinAttempts, setPinAttempts] = useState(0);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const MAX_ATTEMPTS = 5;

    const PIN_KEY = (u: string) => `xtr_pin_${simpleHash(u.toLowerCase().trim())}`;
    const LOCK_KEY = (u: string) => `xtr_lock_${simpleHash(u.toLowerCase().trim())}`;

    const isLocked = (u: string) => {
        const t = localStorage.getItem(LOCK_KEY(u));
        if (!t) return false;
        if (Date.now() < Number(t)) return true;
        localStorage.removeItem(LOCK_KEY(u));
        return false;
    };

    const lockoutSecs = (u: string) => {
        const t = localStorage.getItem(LOCK_KEY(u));
        return t ? Math.max(0, Math.round((Number(t) - Date.now()) / 1000)) : 0;
    };

    const handleIdentitySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const name = username.trim();
        if (!name) return;
        setError('');
        if (isLocked(name)) { setError(`Too many attempts. Locked for ${lockoutSecs(name)}s.`); return; }
        setStep(localStorage.getItem(PIN_KEY(name)) ? 'pin_enter' : 'pin_create');
    };

    const handlePinCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (pin.length < 4) { setError('PIN must be at least 4 characters.'); return; }
        if (pin !== confirmPin) { setError('PINs do not match.'); return; }
        localStorage.setItem(PIN_KEY(username.trim()), simpleHash(pin));
        onLocalLogin(username.trim());
    };

    const handlePinEnter = (e: React.FormEvent) => {
        e.preventDefault();
        const name = username.trim();
        const stored = localStorage.getItem(PIN_KEY(name));
        if (stored === simpleHash(pin)) {
            localStorage.removeItem(LOCK_KEY(name));
            onLocalLogin(name);
        } else {
            const attempts = pinAttempts + 1;
            setPinAttempts(attempts);
            const remaining = MAX_ATTEMPTS - attempts;
            if (attempts >= MAX_ATTEMPTS) {
                localStorage.setItem(LOCK_KEY(name), String(Date.now() + 5 * 60 * 1000));
                setError('Too many failed attempts. Locked for 5 minutes.');
            } else {
                setError(`Incorrect PIN. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`);
            }
            setPin('');
        }
    };

    const processRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsProcessing(true);
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const parsed = JSON.parse(event.target?.result as string);
                if (!parsed.data) throw new Error();
                if (window.confirm('Restore backup? Current data will be overwritten.')) {
                    const secKeys = Object.keys(localStorage).filter(k => k.startsWith('xtr_pin_') || k.startsWith('xtr_lock_'));
                    const saved: Record<string, string> = {};
                    secKeys.forEach(k => { saved[k] = localStorage.getItem(k)!; });
                    localStorage.clear();
                    Object.entries(parsed.data).forEach(([k, v]) => localStorage.setItem(k, v as string));
                    Object.entries(saved).forEach(([k, v]) => localStorage.setItem(k, v));
                    window.location.reload();
                }
            } catch { alert('Invalid backup file.'); }
            finally { setIsProcessing(false); }
        };
        reader.readAsText(file);
    };

    const inputCls = "w-full h-14 pl-12 pr-4 bg-white dark:bg-surface border border-gray-200 dark:border-white/10 rounded-2xl text-base font-semibold text-gray-900 dark:text-white focus:border-accent-500 focus:ring-4 focus:ring-accent-500/10 transition-all outline-none placeholder-gray-400 dark:placeholder-gray-600 shadow-sm";

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] font-sans relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent-500/8 rounded-full blur-[140px] pointer-events-none" />
            <div className="w-full max-w-[380px] animate-fade-in-up flex flex-col items-center relative z-10">
                {/* Logo */}
                <div className="mb-10 relative group">
                    <div className="absolute inset-0 bg-accent-500 blur-2xl opacity-15 group-hover:opacity-30 transition-opacity duration-1000 rounded-3xl" />
                    <div className="relative w-24 h-24 bg-white dark:bg-surface rounded-[1.8rem] shadow-2xl flex items-center justify-center border border-gray-200 dark:border-white/10">
                        <span className="text-3xl font-black tracking-tighter text-black dark:text-white">XTR</span>
                    </div>
                </div>

                {/* Step: Identity */}
                {step === 'identity' && (
                    <>
                        <div className="text-center mb-10">
                            <h1 className="text-3xl font-black tracking-tight text-black dark:text-white mb-2">Welcome Back</h1>
                            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Enter your trading identity to continue.</p>
                        </div>
                        <form onSubmit={handleIdentitySubmit} className="w-full space-y-4">
                            <div className="group relative">
                                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                    <svg className="w-5 h-5 text-gray-400 group-focus-within:text-accent-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                </div>
                                <input type="text" value={username} onChange={e => setUsername(e.target.value)} className={inputCls} placeholder="Trading Name" required autoFocus autoComplete="username" />
                            </div>
                            {error && <p className="text-xs text-red-500 font-semibold text-center animate-fade-in">{error}</p>}
                            <button type="submit" className="w-full h-14 bg-accent-600 hover:bg-accent-500 active:scale-[0.98] text-white font-bold text-sm uppercase tracking-widest rounded-2xl transition-all shadow-lg flex items-center justify-center gap-3 group">
                                <span>Continue</span>
                                <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
                            </button>
                        </form>
                    </>
                )}

                {/* Step: Create PIN */}
                {step === 'pin_create' && (
                    <>
                        <div className="text-center mb-8">
                            <h1 className="text-2xl font-black tracking-tight text-black dark:text-white mb-2">Secure Your Journal</h1>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Create a PIN to protect <span className="font-bold text-gray-700 dark:text-gray-200">{username}</span>'s data.</p>
                        </div>
                        <form onSubmit={handlePinCreate} className="w-full space-y-3">
                            {[{ val: pin, set: setPin, ph: 'Create PIN (min 4 chars)', ac: 'new-password' }, { val: confirmPin, set: setConfirmPin, ph: 'Confirm PIN', ac: 'new-password' }].map((f, i) => (
                                <div key={i} className="group relative">
                                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                        <svg className="w-5 h-5 text-gray-400 group-focus-within:text-accent-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                    </div>
                                    <input type="password" value={f.val} onChange={e => f.set(e.target.value)} className={inputCls} placeholder={f.ph} required autoFocus={i === 0} autoComplete={f.ac} />
                                </div>
                            ))}
                            {error && <p className="text-xs text-red-500 font-semibold text-center">{error}</p>}
                            <button type="submit" className="w-full h-14 bg-accent-600 hover:bg-accent-500 active:scale-[0.98] text-white font-bold text-sm uppercase tracking-widest rounded-2xl transition-all shadow-lg">Set PIN &amp; Enter</button>
                            <button type="button" onClick={() => onLocalLogin(username.trim())} className="w-full text-center text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors py-1 font-medium">Skip for now (not recommended)</button>
                        </form>
                    </>
                )}

                {/* Step: Enter PIN */}
                {step === 'pin_enter' && (
                    <>
                        <div className="text-center mb-8">
                            <h1 className="text-2xl font-black tracking-tight text-black dark:text-white mb-2">Enter PIN</h1>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Welcome back, <span className="font-bold text-gray-700 dark:text-gray-200">{username}</span>.</p>
                        </div>
                        <form onSubmit={handlePinEnter} className="w-full space-y-4">
                            <div className="group relative">
                                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                    <svg className="w-5 h-5 text-gray-400 group-focus-within:text-accent-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                </div>
                                <input type="password" value={pin} onChange={e => { setPin(e.target.value); setError(''); }} className={inputCls} placeholder="Your PIN" required autoFocus autoComplete="current-password" />
                            </div>
                            {error && <p className="text-xs text-red-500 font-semibold text-center animate-fade-in">{error}</p>}
                            <button type="submit" disabled={pinAttempts >= MAX_ATTEMPTS} className="w-full h-14 bg-accent-600 hover:bg-accent-500 active:scale-[0.98] text-white font-bold text-sm uppercase tracking-widest rounded-2xl transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed">Unlock</button>
                            <button type="button" onClick={() => { setStep('identity'); setPin(''); setError(''); setPinAttempts(0); }} className="w-full text-center text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 py-1 font-medium transition-colors">← Use a different name</button>
                        </form>
                    </>
                )}

                {/* System Options */}
                <div className="mt-14 w-full text-center">
                    <div className="relative flex py-4 items-center">
                        <div className="flex-grow border-t border-gray-200 dark:border-white/10" />
                        <span className="flex-shrink-0 mx-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">System Options</span>
                        <div className="flex-grow border-t border-gray-200 dark:border-white/10" />
                    </div>
                    <button onClick={() => fileInputRef.current?.click()} disabled={isProcessing} className="flex items-center justify-center gap-2 mx-auto px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-800 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-all">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        {isProcessing ? 'Restoring...' : 'Restore Backup'}
                    </button>
                    <input type="file" ref={fileInputRef} onChange={processRestoreFile} accept=".json" className="hidden" />
                </div>
            </div>
            <div className="absolute bottom-6 text-[10px] font-bold text-gray-400 dark:text-gray-600 uppercase tracking-[0.2em]">XTR Trades • v2.0</div>
        </div>
    );
};

export default BootUpPage;
