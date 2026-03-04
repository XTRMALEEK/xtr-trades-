
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Trade, UserProfile, AccentColor, TradeFilters, Account, Theme, ChecklistItem, PlaybookStrategy, AppNavigationPage } from './types';
import TradeDetailModal from './components/TradeDetailModal';
import FullTradeDetailView from './components/FullTradeDetailView';
import TradeEntryForm from './components/TradeEntryForm';
import BootUpPage from './components/BootUpPage';
import AccountSelectionPage from './pages/AccountSelectionPage';
import CreateManualAccountPage from './pages/CreateManualAccountPage';
import { useStickyState } from './hooks/useStickyState';
import { calculatePerformanceMetrics } from './utils/tradeCalculations';
import Navbar from './components/Navbar';
import DashboardPage from './pages/DashboardPage';
import CalendarPage from './pages/CalendarPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import CalculatorPage from './pages/CalculatorPage';
import NewsPage from './pages/NewsPage'; 
import ChecklistPage from './pages/ChecklistPage';
import DailyJournalPage from './pages/DailyJournalPage';
import PlaybookPage from './pages/PlaybookPage';
import GoalsPage from './pages/GoalsPage';
import { MARKET_SYMBOLS } from './utils/marketData';
import { DEFAULT_CHECKLIST_ITEMS } from './utils/checklistDefaults';
import { isInputActive, matchesShortcut, DEFAULT_APP_SHORTCUTS, ShortcutDef } from './utils/shortcuts';
import { useTheme } from './contexts/ThemeContext';

const colorThemes: Record<AccentColor, Record<number, string>> = {
  indigo: { 50:'#eef2ff',100:'#e0e7ff',200:'#c7d2fe',300:'#a5b4fc',400:'#818cf8',500:'#6366f1',600:'#4f46e5',700:'#4338ca',800:'#3730a3',900:'#312e81' },
  sky:    { 50:'#f0f9ff',100:'#e0f2fe',200:'#bae6fd',300:'#7dd3fc',400:'#38bdf8',500:'#0ea5e9',600:'#0284c7',700:'#0369a1',800:'#075985',900:'#0c4a6e' },
  rose:   { 50:'#fff1f2',100:'#ffe4e6',200:'#fecdd3',300:'#fda4af',400:'#fb7185',500:'#f43f5e',600:'#e11d48',700:'#be123c',800:'#9f1239',900:'#881337' },
  emerald:{ 50:'#ecfdf5',100:'#d1fae5',200:'#a7f3d0',300:'#6ee7b7',400:'#34d399',500:'#10b981',600:'#059669',700:'#047857',800:'#065f46',900:'#064e3b' },
  amber:  { 50:'#fffbeb',100:'#fef3c7',200:'#fde68a',300:'#fcd34d',400:'#fbbf24',500:'#f59e0b',600:'#d97706',700:'#b45309',800:'#92400e',900:'#78350f' },
  violet: { 50:'#f5f3ff',100:'#ede9fe',200:'#ddd6fe',300:'#c4b5fd',400:'#a78bfa',500:'#8b5cf6',600:'#7c3aed',700:'#6d28d9',800:'#5b21b6',900:'#4c1d95' },
  teal:   { 50:'#f0fdfa',100:'#ccfbf1',200:'#99f6e4',300:'#5eead4',400:'#2dd4bf',500:'#14b8a6',600:'#0d9488',700:'#0f766e',800:'#115e59',900:'#134e4a' },
  slate:  { 50:'#f8fafc',100:'#f1f5f9',200:'#e2e8f0',300:'#cbd5e1',400:'#94a3b8',500:'#64748b',600:'#475569',700:'#334155',800:'#1e293b',900:'#0f172a' },
};

const DEFAULT_PLAYBOOK: PlaybookStrategy[] = [
    {
        id: 'pb-1',
        title: 'Opening Range Breakout',
        description: 'A momentum strategy catching the breakout of the first 30 minutes range.',
        rules: {
            entry: 'Wait for the first 30-minute candle to close. Enter on a break of the high (long) or low (short). Volume must be above average.',
            exit: 'Take profit at 2R. Trail stop loss under VWAP.',
            risk: 'Risk 1% of account. Stop loss at the opposite end of the breakout candle.',
            invalidation: 'Price reverses back into the opening range and closes there.'
        },
        checklist: [
            { id: 'c1', text: 'Price is above VWAP (Long) or below (Short)', isChecked: false, isMandatory: true, category: 'Technical' },
            { id: 'c2', text: 'Volume is at least 150% of 20-period avg', isChecked: false, isMandatory: true, category: 'Technical' }
        ],
        lastUpdated: new Date().toISOString()
    }
];

const App: React.FC = () => {
  const { theme, setTheme, resolvedTheme } = useTheme();
  
  const [currentUser, setCurrentUser] = useStickyState<UserProfile | null>(null, 'currentUser');
  const userId = currentUser?.id ?? null;

  const [currentPage, setCurrentPage] = useStickyState<AppNavigationPage>('dashboard', 'ui_currentPage', userId);
  const [accounts, setAccounts] = useStickyState<Account[]>([], 'accounts', userId);
  const [selectedAccountId, setSelectedAccountId] = useStickyState<string | null>(null, 'selectedAccountId', userId);
  const [accentColor, setAccentColor] = useStickyState<AccentColor>('slate', 'themeAccentColor', userId);
  
  const [isCreatingManualAccount, setIsCreatingManualAccount] = useState(false);
  const [tradePanelEditingTrade, setTradePanelEditingTrade] = useState<Trade | null>(null);
  const [tradePanelInitialData, setTradePanelInitialData] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const initialSymbols = useMemo(() => MARKET_SYMBOLS, []);
  const initialStrategies = useMemo(() => ['Scalping', 'Day Trading', 'Swing Trading', 'Breakout', 'Reversal'], []);
  const initialTrades = useMemo(() => [], []);
  const initialChecklist = useMemo(() => DEFAULT_CHECKLIST_ITEMS, []);
  const initialDailyNotes = useMemo(() => ({}), []);
  const initialPlaybook = useMemo(() => DEFAULT_PLAYBOOK, []);

  const [trades, setTrades] = useStickyState<Trade[]>(initialTrades, 'trades', userId, selectedAccountId);
  const [symbols, setSymbols] = useStickyState<string[]>(initialSymbols, 'userSymbols', userId, selectedAccountId);
  const [strategies, setStrategies] = useStickyState<string[]>(initialStrategies, 'userStrategies', userId, selectedAccountId);
  const [dailyNotes, setDailyNotes] = useStickyState<Record<string, string>>(initialDailyNotes, 'dailyNotes', userId, selectedAccountId);
  const [checklistItems, setChecklistItems] = useStickyState<ChecklistItem[]>(initialChecklist, 'userChecklist', userId);
  const [activeChecklistStrategyId, setActiveChecklistStrategyId] = useStickyState<string>('general', 'activeChecklistStrategy', userId);
  const [playbookStrategies, setPlaybookStrategies] = useStickyState<PlaybookStrategy[]>(initialPlaybook, 'userPlaybook', userId);
  const [shortcuts, setShortcuts] = useStickyState<ShortcutDef[]>(DEFAULT_APP_SHORTCUTS, 'userShortcuts', userId);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTradeForDetail, setSelectedTradeForDetail] = useState<Trade | null>(null);
  const [filters, setFilters] = useStickyState<TradeFilters>({}, 'ui_dashboard_tradeFilters', userId, selectedAccountId);
  
  const [globalDisplayUnit, setGlobalDisplayUnit] = useStickyState<'currency' | 'percent'>('currency', 'ui_global_displayUnit', userId, selectedAccountId);

  const hasApiKey = useMemo(() => !!process.env.API_KEY, []);
  const selectedAccount = useMemo(() => accounts.find(acc => acc.id === selectedAccountId), [accounts, selectedAccountId]);

  // Apply Font Size and Accent Color
  useEffect(() => {
    const root = document.documentElement;
    let fontSize = '16px';
    // Base font size for fluid typography will scale, these modifiers can adjust the base clamp
    if (selectedAccount?.appFontSize === 'small') root.style.fontSize = '87.5%'; // ~14px base
    if (selectedAccount?.appFontSize === 'large') root.style.fontSize = '112.5%'; // ~18px base
    if (!selectedAccount?.appFontSize || selectedAccount?.appFontSize === 'medium') root.style.fontSize = '100%';
  }, [selectedAccount?.appFontSize]);
  
   useEffect(() => {
    if (!accentColor) return;
    const colorValues = colorThemes[accentColor];
    const root = document.documentElement;
    Object.entries(colorValues).forEach(([key, value]) => {
      root.style.setProperty(`--accent-${key}`, value);
    });
  }, [accentColor]);

  const handleUpdateAccount = (updatedAccount: Account) => {
    setAccounts(prev => prev.map(acc => acc.id === updatedAccount.id ? updatedAccount : acc));
  };

  const handleOpenTradePanel = useCallback((tradeToEdit?: Trade, initialData?: any) => {
      if (tradeToEdit) {
          setTradePanelEditingTrade(tradeToEdit);
          setTradePanelInitialData(null);
      } else {
          setTradePanelEditingTrade(null);
          setTradePanelInitialData(initialData || {});
      }
      setCurrentPage('trade_entry');
  }, []);

  const handleCloseTradePanel = () => {
      setTradePanelEditingTrade(null);
      setTradePanelInitialData(null);
      setCurrentPage('dashboard');
  };

  const handleDeleteTrade = (tradeId: string) => {
      if (window.confirm("Are you sure you want to delete this trade?")) {
          setTrades(prev => prev.filter(t => t.id !== tradeId));
          if (selectedTradeForDetail?.id === tradeId) setSelectedTradeForDetail(null);
          if (tradePanelEditingTrade?.id === tradeId) handleCloseTradePanel();
      }
  };

  const handleSaveTrade = (tradeData: Omit<Trade, 'id'>, id?: string) => {
    if (id) {
      const updatedTrade: Trade = { ...tradeData, id };
      setTrades(prev => prev.map(t => t.id === id ? updatedTrade : t));
    } else {
      const newTrade: Trade = { ...tradeData, id: new Date().toISOString() + Math.random() };
      setTrades(prevTrades => [...prevTrades, newTrade]);
    }
    handleCloseTradePanel();
  };

  // Shortcuts Logic
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (isInputActive()) return;
        
        shortcuts.forEach(s => {
            if (matchesShortcut(e, s.keys)) {
                e.preventDefault();
                switch (s.id) {
                    case 'nav_dashboard': setCurrentPage('dashboard'); break;
                    case 'nav_journal': setCurrentPage('daily_journal'); break;
                    case 'nav_goals': setCurrentPage('goals'); break;
                    case 'nav_playbook': setCurrentPage('playbook'); break;
                    case 'nav_checklist': setCurrentPage('checklist'); break;
                    case 'nav_news': setCurrentPage('news'); break;
                    case 'nav_tools': setCurrentPage('calculator'); break;
                    case 'nav_settings': setCurrentPage('settings'); break;
                    case 'act_new_trade': handleOpenTradePanel(); break;
                    case 'act_close_modal': 
                        setSelectedDate(null); 
                        setSelectedTradeForDetail(null); 
                        if (currentPage === 'trade_entry') handleCloseTradePanel(); 
                        if (currentPage === 'calendar') setCurrentPage('dashboard');
                        break;
                    case 'view_theme': 
                        setTheme(theme === 'light' ? 'dark' : 'light'); 
                        break;
                    case 'view_fullscreen': 
                        if (currentPage === 'dashboard') setCurrentPage('calendar'); 
                        else if (currentPage === 'calendar') setCurrentPage('dashboard');
                        break;
                }
            }
        });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts, handleOpenTradePanel, currentPage, theme, setTheme]);

  if (!currentUser) return <BootUpPage onLocalLogin={(u) => setCurrentUser({ id: 'local', name: u, email: '', picture: '' })} />;
  if (isCreatingManualAccount) return <CreateManualAccountPage existingAccounts={accounts} onCreate={(d) => { const a = { ...d, id: Date.now().toString(), currency: 'USD' }; setAccounts([...accounts, a as any]); setSelectedAccountId(a.id); setIsCreatingManualAccount(false); }} onBack={() => setIsCreatingManualAccount(false)} />;
  if (!selectedAccountId || !selectedAccount) return <AccountSelectionPage currentUser={currentUser} accounts={accounts} onLogout={() => setCurrentUser(null)} onNavigateToCreateManual={() => setIsCreatingManualAccount(true)} onSelectAccount={setSelectedAccountId} />;

  const isFullScreenPage = currentPage === 'calendar' || currentPage === 'trade_entry';

  return (
    <div className="min-h-screen font-sans relative bg-background text-text-primary transition-colors duration-300">
      
      {!isFullScreenPage && (
        <Navbar currentPage={currentPage} onNavigate={setCurrentPage} currentUser={currentUser} onLogout={() => setCurrentUser(null)} onSwitchAccount={() => setSelectedAccountId(null)} isMobileMenuOpen={isMobileMenuOpen} setIsMobileMenuOpen={setIsMobileMenuOpen} onOpenTradePanel={() => handleOpenTradePanel()} />
      )}
      
      <main className={`container mx-auto relative z-0 ${isFullScreenPage ? 'p-0 max-w-none' : 'px-4 sm:px-6 pt-28 pb-32 max-w-[1440px]'}`}>
        {currentPage === 'dashboard' && <DashboardPage userId={userId} theme={resolvedTheme} trades={trades} performanceMetrics={calculatePerformanceMetrics(trades, selectedAccount.size)} dailySummaries={[]} onDayClick={setSelectedDate} onSelectTrade={setSelectedTradeForDetail} isCalendarFullScreen={false} setIsCalendarFullScreen={() => setCurrentPage('calendar')} onSaveTrade={handleSaveTrade} onImportTrades={() => {}} symbols={symbols} strategies={strategies} filters={filters} onFilterChange={setFilters} account={selectedAccount} onUpdateAccount={handleUpdateAccount} hasApiKey={hasApiKey} onOpenTradePanel={handleOpenTradePanel} onDeleteTrade={handleDeleteTrade} displayUnit={globalDisplayUnit} onDisplayUnitChange={setGlobalDisplayUnit} />}
        {currentPage === 'calendar' && <CalendarPage trades={trades} account={selectedAccount} onDayClick={setSelectedDate} theme={resolvedTheme} onBack={() => setCurrentPage('dashboard')} displayUnit={globalDisplayUnit} />}
        {currentPage === 'daily_journal' && <DailyJournalPage userId={userId} selectedAccountId={selectedAccountId} trades={trades} account={selectedAccount} dailyNotes={dailyNotes} onSaveNote={(d, n) => setDailyNotes({ ...dailyNotes, [d]: n })} onSelectTrade={setSelectedTradeForDetail} onSaveTrade={handleSaveTrade} symbols={symbols} strategies={strategies} hasApiKey={hasApiKey} onOpenTradePanel={handleOpenTradePanel} onDeleteTrade={handleDeleteTrade} theme={resolvedTheme} defaultDisplayUnit={globalDisplayUnit} displayUnit={globalDisplayUnit} onDisplayUnitChange={setGlobalDisplayUnit} />}
        {currentPage === 'analytics' && <AnalyticsPage userId={userId} selectedAccountId={selectedAccountId} trades={trades} playbookStrategies={playbookStrategies} accountSize={selectedAccount.size} currency={selectedAccount.currency} defaultDisplayUnit={globalDisplayUnit} displayUnit={globalDisplayUnit} onDayClick={setSelectedDate} theme={resolvedTheme} onDisplayUnitChange={setGlobalDisplayUnit} />}
        {currentPage === 'goals' && <GoalsPage userId={userId} defaultCategory={selectedAccount.defaultGoalCategory} />}
        {currentPage === 'playbook' && <PlaybookPage userId={userId} strategies={playbookStrategies} setStrategies={setPlaybookStrategies} />}
        {currentPage === 'checklist' && <ChecklistPage items={checklistItems} setItems={setChecklistItems} strategies={playbookStrategies} setStrategies={setPlaybookStrategies} activeStrategyId={activeChecklistStrategyId} onStrategyChange={setActiveChecklistStrategyId} onLogTrade={(data) => handleOpenTradePanel(undefined, { notes: data.summary, grade: data.grade, checklistSnapshot: data.snapshot })} />}
        {currentPage === 'calculator' && <CalculatorPage userId={userId} account={selectedAccount} trades={trades} />}
        {currentPage === 'news' && <NewsPage userId={userId} account={selectedAccount} onUpdateAccount={handleUpdateAccount} />}
        {currentPage === 'settings' && <SettingsPage userId={userId} theme={theme} setTheme={setTheme} currentUser={currentUser} account={selectedAccount} onUpdateAccount={handleUpdateAccount} symbols={symbols} setSymbols={setSymbols} strategies={strategies} setStrategies={setStrategies} accentColor={accentColor} setAccentColor={setAccentColor} colorThemes={colorThemes} onClearData={() => {localStorage.clear(); window.location.reload();}} onDisconnectAccount={() => {}} trades={trades} shortcuts={shortcuts} setShortcuts={setShortcuts} onBackupComplete={() => {}} />}
        
        {currentPage === 'trade_entry' && (
            <div className="w-full min-h-screen animate-fade-in bg-background">
                <TradeEntryForm 
                    onSubmitTrade={handleSaveTrade} 
                    symbols={symbols} 
                    strategies={strategies} 
                    playbookStrategies={playbookStrategies}
                    defaultChecklistItems={checklistItems}
                    tradeToEdit={tradePanelEditingTrade} 
                    onCancelEdit={handleCloseTradePanel} 
                    hasApiKey={hasApiKey} 
                    defaultCommission={selectedAccount.defaultCommission}
                    defaultQuantity={selectedAccount.defaultQuantity}
                    defaultAssetType={selectedAccount.defaultAssetType}
                    initialDate={tradePanelInitialData?.entryDate}
                    initialData={tradePanelInitialData}
                    onDelete={() => tradePanelEditingTrade && handleDeleteTrade(tradePanelEditingTrade.id)}
                    accountBalance={selectedAccount.size}
                />
            </div>
        )}
      </main>

      {(selectedDate || selectedTradeForDetail) && (
          <TradeDetailModal 
              date={selectedDate || ''} 
              trades={trades.filter(t => t.entryDate.startsWith(selectedDate || ''))} 
              onClose={() => setSelectedDate(null)} 
              onSelectTrade={(t) => { setSelectedTradeForDetail(t); setSelectedDate(null); }} 
              currency={selectedAccount.currency} 
              timeZone={selectedAccount.timeZone} 
              onDeleteTrade={handleDeleteTrade}
          />
      )}

      {selectedTradeForDetail && <FullTradeDetailView userId={userId} trade={selectedTradeForDetail} onClose={() => setSelectedTradeForDetail(null)} onEdit={handleOpenTradePanel} theme={resolvedTheme} currency={selectedAccount.currency} timeZone={selectedAccount.timeZone} onDelete={() => handleDeleteTrade(selectedTradeForDetail.id)} certificatePreference={selectedAccount.certificatePreference} accountBalance={selectedAccount.size} displayUnit={globalDisplayUnit} />}
    </div>
  );
};

export default App;
