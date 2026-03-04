
import React, { useMemo, useState } from 'react';
import { Trade, Theme, TradeStatus } from '../types';
import { calculatePerformanceMetrics, formatMinutesToHuman } from '../utils/tradeCalculations';
import { 
    getTimeSessionAnalytics, getLifecycleAnalytics, 
    getRiskCapitalAnalytics, getBehavioralAnalytics, 
    getDistributionAnalytics, getAdvancedPartialAnalytics, getDrawdownAnalytics,
    getDirectionalAnalytics, getAdvancedRiskMetrics, getMonthlyAnalytics,
    getRDistribution, getWinLossDistribution, getRiskRewardScatter, getPartialEfficiency, getStreakTimeline
} from '../utils/analyticsUtils';
import { 
    ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
    BarChart, Bar, Cell, PieChart, Pie, ScatterChart, Scatter, LineChart, Line,
    ReferenceLine, ComposedChart, Legend, RadialBarChart, RadialBar
} from 'recharts';

interface AnalyticsViewProps {
    trades: Trade[];
    theme: Theme;
    displayUnit?: 'currency' | 'percent';
    accountSize?: number;
}

// --- UTILS ---
const formatCurrency = (val: number | undefined | null) => {
    if (val === undefined || val === null || isNaN(val)) return '$0';
    return val.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 });
};
const formatNumber = (val: number | undefined | null, dec = 2) => {
    if (val === undefined || val === null || isNaN(val)) return '0';
    return val.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
};

// --- COMPONENTS ---

const SectionHeader: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
    <div className="mb-6 flex items-baseline gap-3 border-b border-gray-200 dark:border-white/10 pb-2">
        <h2 className="text-xl font-black uppercase tracking-tight text-gray-900 dark:text-white">{title}</h2>
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">{subtitle}</span>
    </div>
);

const Card: React.FC<{ children: React.ReactNode; className?: string; title?: string }> = ({ children, className = '', title }) => (
    <div className={`bg-white dark:bg-[#0A0A0A] border border-gray-200 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 ${className}`}>
        {title && <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-4">{title}</h3>}
        {children}
    </div>
);

const MetricCard: React.FC<{ label: string; value: string; sub?: string; trend?: number; inverse?: boolean }> = ({ label, value, sub, trend, inverse }) => {
    const isPositive = trend && trend > 0;
    const colorClass = !trend ? 'text-gray-900 dark:text-white' : 
        (isPositive && !inverse) || (!isPositive && inverse) ? 'text-emerald-500' : 'text-red-500';
    
    return (
        <div className="flex flex-col">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1">{label}</span>
            <div className={`text-2xl font-black tracking-tight ${colorClass}`}>{value}</div>
            {sub && <span className="text-[10px] font-mono text-gray-500 mt-1">{sub}</span>}
        </div>
    );
};

// --- MAIN VIEW ---

const AnalyticsView: React.FC<AnalyticsViewProps> = ({ trades, theme, displayUnit = 'currency', accountSize = 10000 }) => {
    const [equityMode, setEquityMode] = useState<'balance' | 'drawdown'>('balance');

    const closedTrades = useMemo(() => trades.filter(t => t.status === TradeStatus.Closed).sort((a, b) => new Date(a.entryDate).getTime() - new Date(b.entryDate).getTime()), [trades]);
    
    // Analytics Hooks
    const metrics = useMemo(() => calculatePerformanceMetrics(closedTrades, accountSize), [closedTrades, accountSize]);
    const timeStats = useMemo(() => getTimeSessionAnalytics(closedTrades), [closedTrades]);
    const lifecycle = useMemo(() => getLifecycleAnalytics(closedTrades), [closedTrades]);
    const risk = useMemo(() => getRiskCapitalAnalytics(closedTrades), [closedTrades]);
    const advancedRisk = useMemo(() => getAdvancedRiskMetrics(closedTrades, accountSize), [closedTrades, accountSize]);
    const behavior = useMemo(() => getBehavioralAnalytics(closedTrades), [closedTrades]);
    const dist = useMemo(() => getDistributionAnalytics(closedTrades), [closedTrades]);
    const partials = useMemo(() => getAdvancedPartialAnalytics(closedTrades), [closedTrades]);
    const drawdown = useMemo(() => getDrawdownAnalytics(closedTrades, accountSize), [closedTrades, accountSize]);
    const directional = useMemo(() => getDirectionalAnalytics(closedTrades), [closedTrades]);
    const monthlyData = useMemo(() => getMonthlyAnalytics(closedTrades), [closedTrades]);
    
    // New Visual Data
    const rDist = useMemo(() => getRDistribution(closedTrades), [closedTrades]);
    const winLossDist = useMemo(() => getWinLossDistribution(closedTrades), [closedTrades]);
    const scatter = useMemo(() => getRiskRewardScatter(closedTrades), [closedTrades]);
    const partialEfficiency = useMemo(() => getPartialEfficiency(closedTrades), [closedTrades]);
    const streakTimeline = useMemo(() => getStreakTimeline(closedTrades), [closedTrades]);

    const isDark = theme === 'dark' || theme === 'dim';
    const chartColor = isDark ? '#fff' : '#000';
    const gridColor = isDark ? '#222' : '#eee';
    const tooltipStyle = { backgroundColor: isDark ? '#000' : '#fff', border: `1px solid ${isDark ? '#333' : '#eee'}`, borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' };

    // --- 1. HERO SECTION ---
    const HeroSection = () => (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            <Card className="md:col-span-1 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <svg className="w-16 h-16" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.34-.87-2.57-2.49-2.97V5H10.9v1.69c-1.51.32-2.72 1.3-2.72 2.81 0 1.79 1.49 2.69 3.66 3.21 1.95.46 2.34 1.15 2.34 1.87 0 .53-.39 1.39-2.1 1.39-1.6 0-2.23-.72-2.32-1.64H8.04c.1 1.7 1.36 2.66 2.86 2.97V19h2.34v-1.67c1.52-.29 2.72-1.16 2.73-2.77-.01-2.2-1.9-2.96-3.66-3.42z"/></svg>
                </div>
                <MetricCard 
                    label="Net P&L" 
                    value={formatCurrency(metrics.totalPnl)} 
                    sub={`${metrics.totalTrades} Trades`} 
                    trend={metrics.totalPnl}
                />
                <div className="mt-4 h-1 w-full bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
                    <div className={`h-full ${metrics.totalPnl >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`} style={{ width: '100%' }}></div>
                </div>
            </Card>

            <Card className="md:col-span-1 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                    <MetricCard label="Win Rate" value={`${metrics.winRate.toFixed(1)}%`} />
                    <div className="h-12 w-12">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={[{ value: metrics.winRate }, { value: 100 - metrics.winRate }]} innerRadius={18} outerRadius={24} startAngle={90} endAngle={-270} dataKey="value">
                                    <Cell fill={metrics.winRate > 50 ? '#10b981' : '#ef4444'} />
                                    <Cell fill={isDark ? '#333' : '#eee'} />
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="text-[9px] text-gray-400 mt-2">
                    <span className="text-emerald-500 font-bold">{metrics.totalWins} W</span> / <span className="text-red-500 font-bold">{metrics.totalLosses} L</span>
                </div>
            </Card>

            <Card className="md:col-span-1">
                <MetricCard label="Profit Factor" value={isFinite(metrics.profitFactor) ? metrics.profitFactor.toFixed(2) : '∞'} />
                <div className="mt-4 flex gap-1 h-1.5 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-white/10">
                    <div className="bg-emerald-500" style={{ flex: metrics.grossProfit }}></div>
                    <div className="bg-red-500" style={{ flex: Math.abs(metrics.grossLoss) }}></div>
                </div>
                <div className="flex justify-between mt-1 text-[9px] text-gray-400 font-mono">
                    <span>${formatNumber(metrics.grossProfit, 0)}</span>
                    <span>${formatNumber(Math.abs(metrics.grossLoss), 0)}</span>
                </div>
            </Card>

            <Card className="md:col-span-1">
                <MetricCard label="Expectancy" value={formatCurrency(metrics.tradeExpectancy)} sub="Per Trade" trend={metrics.tradeExpectancy} />
                <div className="h-8 mt-2 opacity-50">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={metrics.equityCurve.slice(-20)}>
                            <Line type="monotone" dataKey="pnl" stroke={metrics.tradeExpectancy >= 0 ? '#10b981' : '#ef4444'} strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </Card>
        </div>
    );

    // --- 2. EQUITY SECTION ---
    const EquitySection = () => (
        <div className="mb-12">
            <SectionHeader title="Equity & Drawdown" subtitle="Account Health" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 h-[400px]" title="Account Growth">
                    <div className="absolute top-6 right-6 flex gap-2 z-10">
                        <button onClick={() => setEquityMode('balance')} className={`px-3 py-1 text-[10px] font-bold uppercase rounded-full transition-colors ${equityMode === 'balance' ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-gray-100 text-gray-400 dark:bg-white/5'}`}>Balance</button>
                        <button onClick={() => setEquityMode('drawdown')} className={`px-3 py-1 text-[10px] font-bold uppercase rounded-full transition-colors ${equityMode === 'drawdown' ? 'bg-black text-white dark:bg-white dark:text-black' : 'bg-gray-100 text-gray-400 dark:bg-white/5'}`}>Drawdown</button>
                    </div>
                    <ResponsiveContainer width="100%" height="100%">
                        {equityMode === 'balance' ? (
                            <AreaChart data={metrics.equityCurve}>
                                <defs>
                                    <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={chartColor} stopOpacity={0.1}/>
                                        <stop offset="95%" stopColor={chartColor} stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke={gridColor} vertical={false} strokeDasharray="3 3" />
                                <XAxis dataKey="name" stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} minTickGap={30} />
                                <YAxis stroke="#666" tick={{fontSize: 10}} tickFormatter={(v) => `$${v/1000}k`} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatCurrency(v)} />
                                <Area type="monotone" dataKey="equity" stroke={chartColor} strokeWidth={2} fill="url(#colorEquity)" />
                            </AreaChart>
                        ) : (
                            <AreaChart data={drawdown.drawdownCurve}>
                                <defs>
                                    <linearGradient id="colorDd" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke={gridColor} vertical={false} strokeDasharray="3 3" />
                                <XAxis dataKey="trade" stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                                <YAxis stroke="#666" tick={{fontSize: 10}} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
                                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${v.toFixed(2)}%`} />
                                <Area type="step" dataKey="drawdown" stroke="#ef4444" strokeWidth={2} fill="url(#colorDd)" />
                            </AreaChart>
                        )}
                    </ResponsiveContainer>
                </Card>

                <div className="space-y-6">
                    <Card title="Risk Exposure" className="h-[190px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={metrics.equityCurve.slice(-20)}>
                                <XAxis dataKey="name" hide />
                                <YAxis yAxisId="left" hide domain={['auto', 'auto']} />
                                <YAxis yAxisId="right" hide orientation="right" />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Bar yAxisId="right" dataKey="pnl" fill="#888" opacity={0.3} barSize={4} />
                                <Line yAxisId="left" type="monotone" dataKey="equity" stroke={chartColor} strokeWidth={2} dot={false} />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </Card>
                    <Card title="Drawdown Stats" className="h-[190px] flex flex-col justify-center gap-4">
                        <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-2">
                            <span className="text-xs font-bold text-gray-500">Max Drawdown</span>
                            <span className="text-lg font-black text-red-500">{metrics.maxDrawdown.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-2">
                            <span className="text-xs font-bold text-gray-500">Current DD</span>
                            <span className="text-lg font-black text-gray-900 dark:text-white">{drawdown.currentDrawdown.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-gray-500">Recovery Factor</span>
                            <span className="text-lg font-black text-emerald-500">{(Math.abs(metrics.totalPnl / (metrics.maxDrawdown * accountSize / 100))).toFixed(2)}</span>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );

    // --- 3. RISK LAB ---
    const RiskLab = () => (
        <div className="mb-12">
            <SectionHeader title="Risk & Distribution Lab" subtitle="Statistical Analysis" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card title="R-Multiple Distribution" className="lg:col-span-2 h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={rDist}>
                            <CartesianGrid stroke={gridColor} vertical={false} strokeDasharray="3 3" />
                            <XAxis dataKey="range" stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                            <YAxis stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={tooltipStyle} cursor={{fill: 'rgba(0,0,0,0.05)'}} />
                            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                {rDist.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.range.includes('-') ? '#ef4444' : '#10b981'} opacity={0.8} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </Card>

                <Card title="Win/Loss Magnitude" className="h-[300px]">
                    <div className="h-full flex flex-col justify-center gap-6">
                        <div>
                            <div className="flex justify-between text-xs font-bold mb-2">
                                <span className="text-emerald-500">AVG WIN</span>
                                <span className="text-emerald-500">{formatCurrency(metrics.averageProfit)}</span>
                            </div>
                            <div className="w-full bg-gray-100 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: '60%' }}></div>
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between text-xs font-bold mb-2">
                                <span className="text-red-500">AVG LOSS</span>
                                <span className="text-red-500">{formatCurrency(Math.abs(metrics.averageLoss))}</span>
                            </div>
                            <div className="w-full bg-gray-100 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                                <div className="h-full bg-red-500" style={{ width: '40%' }}></div>
                            </div>
                        </div>
                        <div className="pt-4 border-t border-gray-100 dark:border-white/5">
                            <div className="flex justify-between text-xs font-bold mb-1">
                                <span className="text-gray-400">LARGEST WIN</span>
                                <span className="text-white">{formatCurrency(metrics.largestWin)}</span>
                            </div>
                            <div className="flex justify-between text-xs font-bold">
                                <span className="text-gray-400">LARGEST LOSS</span>
                                <span className="text-white">{formatCurrency(metrics.largestLoss)}</span>
                            </div>
                        </div>
                    </div>
                </Card>

                <Card title="Risk vs Reward" className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: -20 }}>
                            <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                            <XAxis type="number" dataKey="risk" name="Risk" unit="$" stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                            <YAxis type="number" dataKey="reward" name="Reward" unit="$" stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                            <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={tooltipStyle} />
                            <Scatter name="Trades" data={scatter} fill="#8884d8">
                                {scatter.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.isWin ? '#10b981' : '#ef4444'} />
                                ))}
                            </Scatter>
                        </ScatterChart>
                    </ResponsiveContainer>
                </Card>
            </div>
        </div>
    );

    // --- 4. PARTIALS LAB ---
    const PartialsLab = () => (
        <div className="mb-12">
            <SectionHeader title="Partials & Scaling" subtitle="Trade Management" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card title="Partial Efficiency" className="h-[250px] flex flex-col items-center justify-center">
                    <div className="relative w-40 h-40">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={[{ value: partialEfficiency }, { value: 100 - partialEfficiency }]}
                                    cx="50%"
                                    cy="50%"
                                    startAngle={180}
                                    endAngle={0}
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={0}
                                    dataKey="value"
                                >
                                    <Cell fill={partialEfficiency > 70 ? '#10b981' : partialEfficiency > 40 ? '#f59e0b' : '#ef4444'} />
                                    <Cell fill={isDark ? '#222' : '#eee'} />
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pt-10">
                            <span className="text-3xl font-black">{partialEfficiency.toFixed(0)}%</span>
                            <span className="text-[9px] font-bold uppercase text-gray-400">Efficiency</span>
                        </div>
                    </div>
                </Card>

                <Card title="Scaling Frequency" className="h-[250px]">
                    <div className="flex flex-col justify-center h-full gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-full border-4 border-emerald-500 flex items-center justify-center text-xl font-black">
                                {partials.percentTradesWithPartials.toFixed(0)}%
                            </div>
                            <div>
                                <div className="text-sm font-bold">Trades Scaled</div>
                                <div className="text-xs text-gray-400">Frequency of partials</div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 mt-4">
                            <div>
                                <div className="text-[10px] uppercase text-gray-400 font-bold">Avg Count</div>
                                <div className="text-xl font-black">{partials.avgPartialsPerTrade.toFixed(1)}</div>
                            </div>
                            <div>
                                <div className="text-[10px] uppercase text-gray-400 font-bold">Avg Size</div>
                                <div className="text-xl font-black">{partials.avgPartialSizePercent.toFixed(0)}%</div>
                            </div>
                        </div>
                    </div>
                </Card>

                <Card title="Profit Distribution" className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={[
                                    { name: 'Secured (Partials)', value: partials.profitSecured },
                                    { name: 'Runners (Final)', value: partials.profitFromRunners }
                                ]}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={60}
                                dataKey="value"
                            >
                                <Cell fill="#10b981" />
                                <Cell fill="#3b82f6" />
                            </Pie>
                            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatCurrency(v)} />
                            <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{fontSize: '10px'}}/>
                        </PieChart>
                    </ResponsiveContainer>
                </Card>
            </div>
        </div>
    );

    // --- 5. TIME LAB ---
    const TimeLab = () => (
        <div className="mb-12">
            <SectionHeader title="Time & Consistency" subtitle="Temporal Analysis" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card title="Hourly Heatmap" className="lg:col-span-2 h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={timeStats.hourlyChartData}>
                            <CartesianGrid stroke={gridColor} vertical={false} strokeDasharray="3 3" />
                            <XAxis dataKey="hourLabel" stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatCurrency(v)} />
                            <Bar dataKey="pnl" radius={[2, 2, 2, 2]}>
                                {timeStats.hourlyChartData.map((e, i) => (
                                    <Cell key={i} fill={e.pnl >= 0 ? '#10b981' : '#ef4444'} opacity={Math.min(1, Math.abs(e.pnl) / (metrics.averageProfit * 2) + 0.3)} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </Card>

                <Card title="Streak Timeline" className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={streakTimeline}>
                            <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                            <XAxis dataKey="tradeIndex" stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                            <YAxis stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={tooltipStyle} />
                            <ReferenceLine y={0} stroke="#666" />
                            <Line type="stepAfter" dataKey="streak" stroke={chartColor} strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </Card>

                <Card title="Monthly Returns" className="lg:col-span-3">
                    <div className="overflow-x-auto">
                        <table className="w-full text-right border-collapse">
                            <thead>
                                <tr>
                                    <th className="text-left p-3 text-[10px] font-bold uppercase text-gray-400">Year</th>
                                    {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
                                        <th key={m} className="p-3 text-[10px] font-bold uppercase text-gray-400">{m}</th>
                                    ))}
                                    <th className="p-3 text-[10px] font-bold uppercase text-white">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {monthlyData.map(row => (
                                    <tr key={row.year} className="border-b border-gray-100 dark:border-white/5 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                                        <td className="text-left p-3 text-xs font-bold font-mono text-black dark:text-white">{row.year}</td>
                                        {Array.from({ length: 12 }).map((_, i) => {
                                            const val = row.months[i];
                                            return (
                                                <td key={i} className={`p-3 text-xs font-mono ${!val ? 'text-gray-300 dark:text-gray-800' : val > 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                                    {val ? formatNumber(val, 0) : '-'}
                                                </td>
                                            );
                                        })}
                                        <td className={`p-3 text-xs font-bold font-mono ${row.total >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                            {formatCurrency(row.total)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </div>
    );

    // --- 6. ADVANCED METRICS ---
    const AdvancedMetrics = () => (
        <div className="mb-12">
            <SectionHeader title="Advanced Metrics" subtitle="Deep Dive" />
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card className="flex flex-col justify-between h-32">
                    <MetricCard label="Sharpe Ratio" value={advancedRisk.sqn.toFixed(2)} sub="Risk Adjusted Return" />
                    <div className={`h-1 w-full rounded-full ${advancedRisk.sqn > 1 ? 'bg-emerald-500' : 'bg-yellow-500'}`}></div>
                </Card>
                <Card className="flex flex-col justify-between h-32">
                    <MetricCard label="Kelly Criterion" value={`${advancedRisk.kelly.toFixed(1)}%`} sub="Optimal Risk" />
                    <div className={`h-1 w-full rounded-full ${advancedRisk.kelly > 0 ? 'bg-blue-500' : 'bg-gray-500'}`}></div>
                </Card>
                <Card className="flex flex-col justify-between h-32">
                    <MetricCard label="Ulcer Index" value={advancedRisk.ulcerIndex.toFixed(2)} sub="Downside Risk" inverse />
                    <div className={`h-1 w-full rounded-full ${advancedRisk.ulcerIndex < 5 ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                </Card>
                <Card className="flex flex-col justify-between h-32">
                    <MetricCard label="Max Drawdown" value={`${metrics.maxDrawdown.toFixed(2)}%`} sub="Peak to Trough" inverse />
                    <div className={`h-1 w-full rounded-full ${metrics.maxDrawdown < 10 ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                </Card>
                <Card className="flex flex-col justify-between h-32">
                    <MetricCard label="Profit Factor" value={metrics.profitFactor.toFixed(2)} sub="Gross Win / Gross Loss" />
                    <div className={`h-1 w-full rounded-full ${metrics.profitFactor > 1.5 ? 'bg-emerald-500' : 'bg-yellow-500'}`}></div>
                </Card>
            </div>
        </div>
    );

    return (
        <div className="max-w-[1600px] mx-auto pb-24 font-sans text-gray-900 dark:text-gray-100 animate-fade-in">
            <HeroSection />
            <EquitySection />
            <RiskLab />
            <PartialsLab />
            <TimeLab />
            <AdvancedMetrics />
            
            <div className="text-center mt-12 opacity-30 text-[10px] uppercase font-mono tracking-widest">
                XTR Analytics Engine v2.0 // Performance Lab
            </div>
        </div>
    );
};

export default AnalyticsView;
