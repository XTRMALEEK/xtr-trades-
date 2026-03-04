import React, { useState } from 'react';
import { AccentColor } from '../types';

interface SettingsPanelProps {
    isOpen: boolean;
    onClose: () => void;
    
    // Theme Settings
    accentColor: AccentColor;
    setAccentColor: (color: AccentColor) => void;
    colorThemes: Record<AccentColor, Record<number, string>>;

    // General Settings
    accountSize: number;
    setAccountSize: (size: number) => void;
    symbols: string[];
    setSymbols: (symbols: string[]) => void;
    strategies: string[];
    setStrategies: (strategies: string[]) => void;
    accounts: string[];
    setAccounts: (accounts: string[]) => void;

    // Filter Settings
    accountNames: string[];
    selectedAccount: string;
    setSelectedAccount: (account: string) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
    isOpen, 
    onClose, 
    accentColor, 
    setAccentColor, 
    colorThemes,
    accountSize,
    setAccountSize,
    symbols,
    setSymbols,
    strategies,
    setStrategies,
    accounts,
    setAccounts,
    accountNames,
    selectedAccount,
    setSelectedAccount
}) => {
    const [newSymbol, setNewSymbol] = useState('');
    const [newStrategy, setNewStrategy] = useState('');
    const [newAccount, setNewAccount] = useState('');

    const handleAddSymbol = (e: React.FormEvent) => {
        e.preventDefault();
        if (newSymbol && !symbols.includes(newSymbol.toUpperCase())) {
            setSymbols([...symbols, newSymbol.toUpperCase()].sort());
            setNewSymbol('');
        }
    };
    
    const handleRemoveSymbol = (symbolToRemove: string) => {
        setSymbols(symbols.filter(s => s !== symbolToRemove));
    };

    const handleAddStrategy = (e: React.FormEvent) => {
        e.preventDefault();
        if (newStrategy && !strategies.includes(newStrategy)) {
            setStrategies([...strategies, newStrategy].sort());
            setNewStrategy('');
        }
    };

    const handleRemoveStrategy = (strategyToRemove: string) => {
        setStrategies(strategies.filter(s => s !== strategyToRemove));
    };

    const handleAddAccount = (e: React.FormEvent) => {
        e.preventDefault();
        if (newAccount && !accounts.includes(newAccount)) {
            setAccounts([...accounts, newAccount].sort());
            setNewAccount('');
        }
    };

    const handleRemoveAccount = (accountToRemove: string) => {
        setAccounts(accounts.filter(a => a !== accountToRemove));
    };

    const inputClasses = "w-full bg-gray-50 border border-gray-300 rounded-md px-3 py-2 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-accent-500";
    const labelClasses = "block text-sm font-medium text-gray-600 mb-1";
    const buttonClasses = "bg-accent-600 hover:bg-accent-700 text-white font-semibold py-2 px-4 rounded-md transition duration-300";

    const ListItem: React.FC<{text: string; onRemove: () => void}> = ({text, onRemove}) => (
        <div className="flex justify-between items-center bg-gray-100 p-2 rounded-md">
            <span className="text-sm font-medium text-gray-800">{text}</span>
            <button onClick={onRemove} className="text-red-500 hover:text-red-700 font-bold text-lg">&times;</button>
        </div>
    );
  
  return (
    <>
      {/* Overlay */}
      <div 
        className={`fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      ></div>

      {/* Side Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-sm bg-white shadow-lg z-50 transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'} flex flex-col`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-panel-title"
      >
        <header className="flex justify-between items-center p-4 border-b border-gray-200 flex-shrink-0">
          <h2 id="settings-panel-title" className="text-xl font-bold text-gray-900">Settings & Filters</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl font-bold">&times;</button>
        </header>

        <div className="overflow-y-auto p-6 space-y-8 flex-grow">
          {/* Theme Customization */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Accent Color</h3>
            <div className="grid grid-cols-4 gap-3">
              {(Object.keys(colorThemes) as AccentColor[]).map(color => (
                <button
                  key={color}
                  onClick={() => setAccentColor(color)}
                  className={`h-12 w-full rounded-lg capitalize text-sm font-semibold flex items-center justify-center transition-all ${accentColor === color ? 'ring-2 ring-offset-2' : ''}`}
                  style={{ 
                    backgroundColor: colorThemes[color][500], 
                    color: 'white', 
                    // FIX: 'ringColor' is not a valid style property. Replaced with '--tw-ring-color' to set the CSS custom property used by Tailwind's ring utilities.
                    '--tw-ring-color': colorThemes[color][500] 
                  } as React.CSSProperties}
                  aria-label={`Set theme to ${color}`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
          
          {/* Account Filter */}
          <div>
            <label htmlFor="accountFilter" className={labelClasses}>Filter by Account</label>
            <select
                id="accountFilter"
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className={inputClasses}
            >
                {accountNames.map(name => (
                    <option key={name} value={name}>{name === 'all' ? 'All Accounts' : name}</option>
                ))}
            </select>
          </div>

          {/* Account Size */}
          <div>
              <label htmlFor="accountSize" className={labelClasses}>Account Size ($)</label>
              <input 
                  id="accountSize" 
                  type="number" 
                  value={accountSize} 
                  onChange={(e) => setAccountSize(parseFloat(e.target.value) || 0)} 
                  className={inputClasses}
                  placeholder="e.g., 25000"
              />
          </div>

          {/* My Accounts */}
          <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">My Accounts</h3>
              <form onSubmit={handleAddAccount} className="flex gap-2 mb-3">
                  <input type="text" value={newAccount} onChange={e => setNewAccount(e.target.value)} placeholder="Add new account" className={inputClasses}/>
                  <button type="submit" className={buttonClasses}>Add</button>
              </form>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                  {accounts.map(acc => <ListItem key={acc} text={acc} onRemove={() => handleRemoveAccount(acc)} />)}
              </div>
          </div>

          {/* My Symbols */}
          <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">My Symbols</h3>
              <form onSubmit={handleAddSymbol} className="flex gap-2 mb-3">
                  <input type="text" value={newSymbol} onChange={e => setNewSymbol(e.target.value)} placeholder="Add new symbol" className={inputClasses}/>
                  <button type="submit" className={buttonClasses}>Add</button>
              </form>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                  {symbols.map(s => <ListItem key={s} text={s} onRemove={() => handleRemoveSymbol(s)} />)}
              </div>
          </div>

          {/* My Strategies */}
          <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">My Strategies</h3>
              <form onSubmit={handleAddStrategy} className="flex gap-2 mb-3">
                  <input type="text" value={newStrategy} onChange={e => setNewStrategy(e.target.value)} placeholder="Add new strategy" className={inputClasses}/>
                  <button type="submit" className={buttonClasses}>Add</button>
              </form>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                  {strategies.map(s => <ListItem key={s} text={s} onRemove={() => handleRemoveStrategy(s)} />)}
              </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SettingsPanel;