
import React from 'react';
import { UserProfile, AppNavigationPage } from '../types';

interface NavbarProps {
    currentPage: AppNavigationPage;
    onNavigate: (page: AppNavigationPage) => void;
    currentUser: UserProfile;
    onLogout: () => void;
    onSwitchAccount: () => void;
    isMobileMenuOpen: boolean; 
    setIsMobileMenuOpen: (isOpen: boolean) => void; 
    onOpenTradePanel: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate, currentUser, onLogout, onSwitchAccount, isMobileMenuOpen, setIsMobileMenuOpen, onOpenTradePanel }) => {
    
    const getIcon = (iconName: string) => {
        const classes = "w-5 h-5";
        switch (iconName) {
            case 'dashboard': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
            case 'journal': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>;
            case 'analytics': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>;
            case 'playbook': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>;
            case 'checklist': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
            case 'news': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg>;
            case 'goals': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;
            case 'calculator': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>;
            case 'settings': return <svg className={classes} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
            default: return null;
        }
    };

    const NavItem = ({ page, label, iconKey }: { page: AppNavigationPage, label: string, iconKey: string }) => (
        <button 
            onClick={() => onNavigate(page)}
            className={`
                group relative flex items-center justify-center p-2.5 rounded-full transition-all duration-300
                ${currentPage === page ? 'text-black bg-white dark:text-white dark:bg-white/20 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/10'}
            `}
            title={label}
        >
            {getIcon(iconKey)}
        </button>
    );

    return (
        <>
            {/* Dynamic Island Floating Dock */}
            <header className="fixed top-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-500">
                <div className="glass-dock h-14 rounded-full px-2 flex items-center gap-2 shadow-float border border-white/20 dark:border-white/10 bg-white/80 dark:bg-surface/80 backdrop-blur-xl">
                    
                    {/* Brand */}
                    <button onClick={() => onNavigate('dashboard')} className="w-10 h-10 rounded-full flex items-center justify-center bg-black dark:bg-white text-white dark:text-black font-bold text-sm tracking-tighter ml-1 hover:scale-105 transition-transform">
                        XTR
                    </button>

                    {/* Divider */}
                    <div className="w-px h-6 bg-gray-300 dark:bg-white/10 mx-1"></div>

                    {/* Main Nav */}
                    <nav className="hidden md:flex items-center gap-1">
                        <NavItem page="dashboard" label="Home" iconKey="dashboard" />
                        <NavItem page="daily_journal" label="Journal" iconKey="journal" />
                        <NavItem page="analytics" label="Analytics" iconKey="analytics" />
                        <NavItem page="playbook" label="Playbook" iconKey="playbook" />
                        <NavItem page="checklist" label="Checklist" iconKey="checklist" />
                        <NavItem page="news" label="News" iconKey="news" />
                        <NavItem page="goals" label="Goals" iconKey="goals" />
                        <NavItem page="calculator" label="Tools" iconKey="calculator" />
                    </nav>

                    {/* Mobile Toggle */}
                    <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-gray-500 dark:text-white">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
                    </button>

                    {/* Divider */}
                    <div className="w-px h-6 bg-gray-300 dark:bg-white/10 mx-1"></div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mr-1">
                        <button 
                            onClick={onOpenTradePanel}
                            className="bg-accent-600 hover:bg-accent-700 text-white h-9 px-4 rounded-full text-sm font-semibold transition-all active:scale-95 shadow-sm"
                        >
                            Log
                        </button>
                        <button onClick={() => onNavigate('settings')} className="w-9 h-9 rounded-full bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 flex items-center justify-center text-gray-500 dark:text-gray-300 transition-colors">
                            {currentUser.picture ? <img src={currentUser.picture} className="w-full h-full rounded-full object-cover" /> : <span className="font-bold text-xs">{currentUser.name[0]}</span>}
                        </button>
                    </div>
                </div>
            </header>

            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-[60] bg-[#F5F5F7]/95 dark:bg-background/95 backdrop-blur-xl animate-fade-in flex flex-col p-6">
                    <div className="flex justify-between items-center mb-8">
                        <span className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">Menu</span>
                        <button onClick={() => setIsMobileMenuOpen(false)} className="w-10 h-10 rounded-full bg-gray-200 dark:bg-white/10 flex items-center justify-center text-gray-900 dark:text-white">✕</button>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { id: 'dashboard', label: 'Dashboard', iconKey: 'dashboard' },
                            { id: 'daily_journal', label: 'Journal', iconKey: 'journal' },
                            { id: 'analytics', label: 'Analytics', iconKey: 'analytics' },
                            { id: 'playbook', label: 'Playbook', iconKey: 'playbook' },
                            { id: 'checklist', label: 'Checklist', iconKey: 'checklist' },
                            { id: 'news', label: 'News', iconKey: 'news' },
                            { id: 'goals', label: 'Goals', iconKey: 'goals' },
                            { id: 'calculator', label: 'Tools', iconKey: 'calculator' },
                            { id: 'settings', label: 'Settings', iconKey: 'settings' }
                        ].map(item => (
                            <button 
                                key={item.id}
                                onClick={() => { onNavigate(item.id as AppNavigationPage); setIsMobileMenuOpen(false); }}
                                className="bg-white dark:bg-surface p-6 rounded-3xl flex flex-col items-center gap-3 active:scale-95 transition-transform shadow-apple border border-transparent dark:border-white/5"
                            >
                                <span className="text-gray-900 dark:text-white">{getIcon(item.iconKey)}</span>
                                <span className="font-medium text-sm text-gray-900 dark:text-white">{item.label}</span>
                            </button>
                        ))}
                    </div>

                    <button onClick={onLogout} className="mt-auto w-full py-4 bg-[#FF3B30] text-white font-semibold rounded-2xl active:scale-95 transition-transform">Sign Out</button>
                </div>
            )}
        </>
    );
};

export default Navbar;
