
export enum TradeDirection {
  Long = 'Long',
  Short = 'Short',
}

export enum AssetType {
  Stock = 'Stock',
  Option = 'Option',
  Future = 'Future',
  Forex = 'Forex',
  Crypto = 'Crypto',
}

export enum TradeStatus {
  Open = 'Open',
  Closed = 'Closed',
  Partial = 'Partial',
  Win = 'Win', 
  Loss = 'Loss', 
}

export enum MarketSession {
  Premarket = 'Pre-Market',
  Regular = 'Regular',
  AfterHours = 'After-Hours',
  London = 'London',
  NewYork = 'New York',
  Tokyo = 'Tokyo',
  Sydney = 'Sydney',
}

export interface PartialExit {
    id: string;
    date: string;
    price: number;
    quantity: number;
}

export interface Trade {
  id: string;
  // Core Details
  entryDate: string; 
  exitDate?: string;
  ticker: string;
  assetType: AssetType;
  instrumentClass?: string;
  direction: TradeDirection;
  quantity: number; 
  status: TradeStatus;

  // Price & Targets
  entryPrice: number;
  exitPrice?: number;
  stopLoss?: number;
  takeProfit?: number;

  // Partial Exits
  partials?: PartialExit[];

  // Commissions
  commission: number;

  // Options/Futures Specific
  contractMultiplier?: number;
  expirationDate?: string;
  strikePrice?: number;

  // Performance & Risk
  risk?: number; 
  rewardToRiskRatio?: number;
  rMultiple?: number;
  netPnl?: number;

  // Analysis & Notes
  strategy: string;
  tradeSetup?: string;
  entryReason?: string;
  exitReason?: string;
  notes: string;
  tags?: string; 
  planVsActual?: string;
  grade?: string; // Synchronized from Checklist
  checklistSnapshot?: ChecklistItem[]; // Full snapshot of checklist at time of trade
  outcomeType?: string; // e.g. Break Even, Full TP, 1:3

  // Context & Psychology (New)
  confidence?: number; // 1-5 Scale
  mood?: string; // e.g., Calm, Anxious, FOMO
  timeframe?: string; // e.g., 5m, 1H
  marketCondition?: string; // e.g., Trending, Choppy

  // Meta Info
  screenshot?: string;
  magic?: number; 
}

export interface DailySummary {
  date: string;
  pnl: number;
  tradeCount: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  picture: string;
}

export type GoalType = 'balance' | 'monthly_pnl' | 'win_streak' | 'total_profit' | 'trade_count';

// Simple Goal for Dashboard Widget
export interface Goal {
    id: string;
    title: string;
    type: GoalType;
    target: number;
    current?: number; // Calculated dynamically
    unit: 'currency' | 'percent' | 'number';
}

// Complex Goal for Goals Page
export interface SubTask {
    id: string;
    text: string;
    isCompleted: boolean;
}

export interface RichGoal {
    id: string;
    title: string;
    description?: string;
    category: 'Daily' | 'Weekly' | 'Monthly' | 'Yearly' | 'Long Term';
    status: 'Not Started' | 'In Progress' | 'Completed';
    startDate?: string; // For tracking time elapsed
    deadline?: string;
    subTasks: SubTask[];
    progress: number; // 0-100 manual or calculated
    image?: string; // Optional motivation image
}

export interface VisionBoardItem {
    id: string;
    imageUrl: string;
    title?: string;
    deadline?: string; // ISO Date String
    caption?: string;
    width?: number; // For masonry layout simulation (1 or 2 columns)
    height?: number;
}

// Updated Account interface
export interface Account {
  id: string;
  name: string;
  size: number; // balance
  currency: string;
  accountType?: string; // e.g. "Funded", "Personal"
  defaultAssetType?: AssetType; // e.g. "Forex", "Crypto" - Controls UI defaults
  
  // User Preferences
  newsCurrencies?: string[];
  defaultNewsImpacts?: NewsImpact[]; // Preferences for news impact filter
  dashboardChartStyle?: 'block' | 'hash'; // 'block' = Area, 'hash' = Dashed Line
  timeZone?: string;
  tableDensity?: 'compact' | 'comfortable';
  defaultDisplayUnit?: 'currency' | 'percent'; // Default view for PnL
  privacyStyle?: 'blur' | 'mask'; // 'blur' = CSS Blur, 'mask' = ****
  privacyMode?: 'visible' | 'hidden'; // Default state for sensitive data
  appFontSize?: 'small' | 'medium' | 'large';
  
  // Certificate Settings
  certificatePreference?: 'currency' | 'percent' | 'both';
  certificateTheme?: 'light' | 'dark';
  certificateFileFormat?: 'png' | 'jpeg';

  defaultGoalCategory?: 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';
  
  // Goals (Simple Dashboard Goals)
  goals?: Goal[];

  // Security
  security?: AccountSecurity;

  // Risk Management
  dailyLossLimit?: number; // Maximum allowed loss per day
  maxDrawdownLimit?: number; // Maximum total drawdown allowed

  // Default Entry Settings
  defaultCommission?: number;
  defaultQuantity?: number;

  // Notifications
  notifications?: {
      dailySummary: boolean;
      riskAlerts: boolean;
      weeklyReport: boolean;
      backupReminder: boolean;
  };
}

export interface TradeFilters {
  ticker?: string;
  direction?: TradeDirection | 'all';
  assetType?: AssetType | 'all';
  outcome?: 'win' | 'loss' | 'all';
  startDate?: string;
  endDate?: string;
}

export type AccentColor = 'indigo' | 'sky' | 'rose' | 'emerald' | 'amber' | 'violet' | 'teal' | 'slate';
export type Theme = 'light' | 'dark' | 'dim' | 'system';

export type NewsImpact = 'High' | 'Medium' | 'Low';

export type EconomicEvent = {
    id: string;
    timestamp: string;
    currency: string;
    impact: NewsImpact;
    event: string;
    actual?: string;
    forecast?: string;
    previous?: string;
};

// Checklist Types
export type ChecklistCategory = 'Strategy' | string;

export interface ChecklistItem {
    id: string;
    text: string;
    category: ChecklistCategory;
    isChecked: boolean;
    isMandatory?: boolean; // If true, highlights red if unchecked
}

// Playbook Types
export interface PlaybookStrategy {
    id: string;
    title: string;
    description: string;
    rules: {
        entry: string;
        exit: string;
        risk: string;
        invalidation: string;
    };
    image?: string;
    checklist?: ChecklistItem[]; // Synchronized Checklist Template
    tags?: string[];
    lastUpdated: string;
}

export type AppNavigationPage = 'dashboard' | 'daily_journal' | 'analytics' | 'goals' | 'playbook' | 'settings' | 'calculator' | 'news' | 'checklist' | 'calendar' | 'trade_entry';

// ─── DPI (Daily Performance Index) ───────────────────────────────────────────

export interface DailyPerformanceIndex {
  date: string;            // YYYY-MM-DD
  score: number;           // 0–100 composite
  winRate: number;
  profitFactor: number;
  avgRMultiple: number;
  disciplineScore: number; // checklist completion %
  tradeCount: number;
  pnl: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
}

// ─── Yearly Bucket Architecture ───────────────────────────────────────────────

export interface MonthlyBucket {
  month: number;           // 1–12
  year: number;
  targetPnl?: number;      // User-set monthly target
  actualPnl: number;
  tradeCount: number;
  winCount: number;
  lossCount: number;
  winRate: number;
  profitFactor: number;
  dpiAvg: number;
  bestDay?: string;        // YYYY-MM-DD
  worstDay?: string;
  maxDrawdown: number;
  notes?: string;
}

export interface YearlyBucket {
  year: number;
  targetPnl?: number;      // Annual target
  months: MonthlyBucket[];
  summary?: {
    totalPnl: number;
    bestMonth: number;
    worstMonth: number;
    avgMonthlyPnl: number;
    totalTradeCount: number;
    overallWinRate: number;
  };
}

// ─── Security ─────────────────────────────────────────────────────────────────

export interface AccountSecurity {
  isPinProtected: boolean;
  pinHash?: string;        // Simple hash of PIN (not crypto-grade, just obfuscation)
  lastUnlocked?: string;   // ISO timestamp — session unlock
  failedAttempts?: number;
  lockedUntil?: string;    // ISO timestamp — brute-force lockout
}
