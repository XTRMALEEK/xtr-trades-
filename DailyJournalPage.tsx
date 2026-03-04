
import React, { useState } from 'react';
import { UserProfile, AccentColor, Account, Theme, Trade } from '../types';
import { ShortcutDef } from '../utils/shortcuts';
import UserProfileSettings from '../components/settings/UserProfileSettings';
import JournalPreferences from '../components/settings/JournalPreferences';
import DashboardPreferences from '../components/settings/DashboardPreferences';
import DataPrivacySettings from '../components/settings/DataPrivacySettings';
import ConnectedAccountSettings from '../components/settings/ConnectedAccountSettings';
import NewsPreferences from '../components/settings/NewsPreferences';
import NotificationSettings from '../components/settings/NotificationSettings';
import KeyboardShortcutsSettings from '../components/settings/KeyboardShortcutsSettings';
import GoalSettings from '../components/settings/GoalSettings';
import { useStickyState } from '../hooks/useStickyState';

interface SettingsPageProps {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    currentUser: UserProfile;
    account: Account;
    onUpdateAccount: (account: Account) => void;
    symbols: string[];
    setSymbols: (symbols: string[]) => void;
    strategies: string[];
    setStrategies: (strategies: string[]) => void;
    accentColor: AccentColor;
    setAccentColor: (color: AccentColor) => void;
    colorThemes: Record<AccentColor, Record<number, string>>;
    onClearData: () => void;
    onDisconnectAccount: () => void;
    trades: Trade[];
    shortcuts: ShortcutDef[];
    setShortcuts: (shortcuts: ShortcutDef[]) => void;
    onBackupComplete: () => void;
    userId?: string | null;
}

type SettingsSection = 'profile' | 'journal' | 'goals' | 'dashboard' | 'notifications' | 'account' | 'news' | 'data' | 'shortcuts';

const NavItem: React.FC<{ section: SettingsSection, activeSection: SettingsSection, setActiveSection: (s: SettingsSection) => void, children: React.ReactNode }> = ({ section, activeSection, setActiveSection, children }) => (
    <button
        onClick={() => setActiveSection(section)}
        className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all whitespace-nowrap ${activeSection === section ? 'bg-white shadow text-gray-900 dark:bg-white/10 dark:text-white' : 'text-gray-600 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-white/5'}`}
    >
        {children}
    </button>
);

const SettingsPage: React.FC<SettingsPageProps> = (props) => {
    const { userId } = props;
    const [activeSection, setActiveSection] = useStickyState<SettingsSection>('profile', 'ui_settings_activeSection', userId);

    const renderSection = () => {
        switch (activeSection) {
            case 'profile': return <UserProfileSettings currentUser={props.currentUser} account={props.account} onUpdateAccount={props.onUpdateAccount} />;
            case 'journal': return <JournalPreferences symbols={props.symbols} setSymbols={props.setSymbols} strategies={props.strategies} setStrategies={props.setStrategies} account={props.account} onUpdateAccount={props.onUpdateAccount} />;
            case 'goals': return <GoalSettings account={props.account} onUpdateAccount={props.onUpdateAccount} />;
            case 'dashboard': return <DashboardPreferences accentColor={props.accentColor} setAccentColor={props.setAccentColor} colorThemes={props.colorThemes} theme={props.theme} setTheme={props.setTheme} account={props.account} onUpdateAccount={props.onUpdateAccount} />;
            case 'notifications': return <NotificationSettings account={props.account} onUpdateAccount={props.onUpdateAccount} />;
            case 'account': return <ConnectedAccountSettings account={props.account} onUpdateAccount={props.onUpdateAccount} onDisconnect={props.onDisconnectAccount} />;
            case 'news': return <NewsPreferences account={props.account} onUpdateAccount={props.onUpdateAccount} />;
            case 'data': return <DataPrivacySettings onClearData={props.onClearData} trades={props.trades} onBackupComplete={props.onBackupComplete} />;
            case 'shortcuts': return <KeyboardShortcutsSettings shortcuts={props.shortcuts} setShortcuts={props.setShortcuts} />;
            default: return null;
        }
    };

    return (
        <div className="max-w-6xl mx-auto animate-fade-in pb-20">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Settings</h1>
            <div className="flex flex-col md:flex-row gap-6">
                <aside className="w-full md:w-64 flex-shrink-0">
                    <nav className="flex md:flex-col overflow-x-auto space-x-2 md:space-x-0 md:space-y-1 glass-panel p-2 bg-white/30 dark:bg-black/20 hide-scrollbar">
                        <NavItem section="profile" activeSection={activeSection} setActiveSection={setActiveSection}>Profile</NavItem>
                        <NavItem section="journal" activeSection={activeSection} setActiveSection={setActiveSection}>Journal</NavItem>
                        <NavItem section="goals" activeSection={activeSection} setActiveSection={setActiveSection}>Goals & Certs</NavItem>
                        <NavItem section="dashboard" activeSection={activeSection} setActiveSection={setActiveSection}>Appearance</NavItem>
                        <NavItem section="shortcuts" activeSection={activeSection} setActiveSection={setActiveSection}>Shortcuts</NavItem>
                        <NavItem section="notifications" activeSection={activeSection} setActiveSection={setActiveSection}>Notifications</NavItem>
                        <NavItem section="news" activeSection={activeSection} setActiveSection={setActiveSection}>News</NavItem>
                        <NavItem section="account" activeSection={activeSection} setActiveSection={setActiveSection}>Account</NavItem>
                        <NavItem section="data" activeSection={activeSection} setActiveSection={setActiveSection}>Data & Privacy</NavItem>
                    </nav>
                </aside>
                <main className="flex-1 glass-panel p-4 md:p-8 bg-white/60 dark:bg-black/40 min-h-[500px]">
                    {renderSection()}
                </main>
            </div>
        </div>
    );
};

export default SettingsPage;
