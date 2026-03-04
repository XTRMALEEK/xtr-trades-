import React, { useMemo, useState } from 'react';
import { Trade, DailyPerformanceIndex, TradeStatus } from '../types';
import { calculateDPI, dpiGradeColor, buildYearlyBucket } from '../utils/analyticsUtils';
import { calculatePnl } from '../utils/tradeCalculations';
import { ResponsiveContainer, LineChart, Line, Tooltip, XAxis, YAxis, CartesianGrid, BarChart, Bar, Cell } from 'recharts';

interface DPIWidgetProps {
    trades: Trade[];
    accountSize: number;
    theme: 'light' | 'dark';
    displayUnit: 'currency' | 'percent';
}

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const GradeRing: React.FC<{ score: number; grade: string; size?: number }> = ({ score, grade, size = 80 }) => {
    const r = (size / 2) - 6;
    const circ = 2 * Math.PI * r;
    const dash = (score / 100) * circ;
    const color = dpiGradeColor(grade);
    return (
        <svg width={size} height={size} className="rotate-[-90deg]">
            <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-gray-200)" strokeWidth="5" />
            <circle
                cx={size/2} cy={size/2} r={r} fill="none"
                stroke={color} strokeWidth="5"
                strokeDasharray={`${dash} ${circ}`}
                strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 0.6s cubic-bezier(0.16,1,0.3,1)' }}
            />
            <text
                x={size/2} y={size/2 + 1}
                textAnchor="middle" dominantBaseline="middle"
                style={{ fill: color, fontSize: size * 0.26, fontWeight: 800, transform: `rotate(90deg)`, transformOrigin: `${size/2}px ${size/2}px` }}
            >
                {grade}
            </text>
            <text
                x={size/2} y={size/2 + size * 0.18}
                textAnchor="middle" dominantBaseline="middle"
                style={{ fill: 'var(--text-tertiary)', fontSize: size * 0.14, fontWeight: 600, transform: `rotate(90deg)`, transformOrigin: `${size/2}px ${size/2}px` }}
            >
                {Math.round(score)}
            </text>
        </svg>
    );
};

const StatBadge: React.FC<{ label: string; value: string; color?: string }> = ({ label, value, color }) => (
    <div className="flex flex-col items-center p-2 rounded-xl bg-gray-50 dark:bg-gray-100/5">
        <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">{label}</span>
        <span className="text-sm font-bold mt-0.5" style={color ? { color } : undefined}>{value}</span>
    </div>
);

const DPIWidget: React.FC<DPIWidgetProps> = ({ trades, accountSize, theme, displayUnit }) => {
    const [view, setView] = useState<'today' | 'history' | 'year'>('today');
    const axisColor = theme === 'dark' ? '#636366' : '#AEAEB2';

    // ── Today's DPI ────────────────────────────────────────────────────────
    const todayKey = (() => {
        const d = new Date();
        const off = d.getTimezoneOffset();
        return new Date(d.getTime() - off * 60000).toISOString().split('T')[0];
    })();
    const todayTrades = useMemo(() => trades.filter(t => t.entryDate.startsWith(todayKey)), [trades, todayKey]);
    const todayDPI = useMemo(() => calculateDPI(todayTrades), [todayTrades]);

    // ── Rolling 30-day DPI history ────────────────────────────────────────
    const dpiHistory = useMemo(() => {
        const grouped: Record<string, Trade[]> = {};
        trades.forEach(t => {
            const k = t.entryDate.split('T')[0];
            if (!grouped[k]) grouped[k] = [];
            grouped[k].push(t);
        });
        return Object.entries(grouped)
            .map(([date, ts]) => ({ date, ...calculateDPI(ts) }))
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-30);
    }, [trades]);

    // ── Current year bucket ───────────────────────────────────────────────
    const currentYear = new Date().getFullYear();
    const yearBucket = useMemo(() => buildYearlyBucket(trades, currentYear), [trades, currentYear]);

    const fmt = (v: number) => displayUnit === 'percent'
        ? `${accountSize > 0 ? ((v / accountSize) * 100).toFixed(2) : '0.00'}%`
        : `$${v.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

    const tabCls = (t: string) =>
        `px-3 py-1.5 text-xs font-bold rounded-md transition-all whitespace-nowrap ${view === t ? 'bg-white shadow-sm text-gray-900 dark:bg-accent-600 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`;

    return (
        <div className="glass-card p-4 md:p-5 bg-white dark:bg-surface animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Daily Performance Index
                    </h3>
                    <p className="text-xs text-gray-400 dark:text-gray-600 mt-0.5">DPI — Composite trading quality score</p>
                </div>
                <div className="flex gap-1 p-1 bg-gray-100 dark:bg-white/5 rounded-lg">
                    <button onClick={() => setView('today')} className={tabCls('today')}>Today</button>
                    <button onClick={() => setView('history')} className={tabCls('history')}>History</button>
                    <button onClick={() => setView('year')} className={tabCls('year')}>{currentYear}</button>
                </div>
            </div>

            {/* ── TODAY ── */}
            {view === 'today' && (
                <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="flex-shrink-0">
                        <GradeRing score={todayDPI.score} grade={todayDPI.grade} size={100} />
                    </div>
                    <div className="flex-1 w-full">
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            <StatBadge label="Win Rate" value={`${todayDPI.winRate.toFixed(0)}%`} color={todayDPI.winRate >= 50 ? '#10b981' : '#ef4444'} />
                            <StatBadge label="P.Factor" value={todayDPI.profitFactor > 0 ? todayDPI.profitFactor.toFixed(2) : '—'} color={todayDPI.profitFactor >= 1.5 ? '#10b981' : todayDPI.profitFactor >= 1 ? '#f59e0b' : '#ef4444'} />
                            <StatBadge label="Avg R" value={todayDPI.avgRMultiple !== 0 ? todayDPI.avgRMultiple.toFixed(2) : '—'} color={todayDPI.avgRMultiple > 0 ? '#10b981' : '#ef4444'} />
                            <StatBadge label="Trades" value={String(todayDPI.tradeCount)} />
                            <StatBadge label="P&L" value={fmt(todayDPI.pnl)} color={todayDPI.pnl > 0 ? '#10b981' : todayDPI.pnl < 0 ? '#ef4444' : undefined} />
                        </div>
                        {/* Score bar */}
                        <div className="mt-3">
                            <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                                <span>DPI Score</span>
                                <span style={{ color: dpiGradeColor(todayDPI.grade) }}>{Math.round(todayDPI.score)} / 100</span>
                            </div>
                            <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-100/10 overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all duration-700"
                                    style={{ width: `${todayDPI.score}%`, background: `linear-gradient(90deg, var(--accent-500), ${dpiGradeColor(todayDPI.grade)})` }}
                                />
                            </div>
                        </div>
                        {todayTrades.length === 0 && (
                            <p className="text-xs text-gray-400 mt-3 italic text-center">No trades logged today yet.</p>
                        )}
                    </div>
                </div>
            )}

            {/* ── HISTORY ── */}
            {view === 'history' && (
                <div>
                    {dpiHistory.length === 0 ? (
                        <p className="text-sm text-gray-400 text-center py-8">Not enough data yet. Log some trades to see DPI history.</p>
                    ) : (
                        <>
                            <ResponsiveContainer width="100%" height={180}>
                                <LineChart data={dpiHistory}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'} vertical={false} />
                                    <XAxis dataKey="date" stroke={axisColor} tick={{ fontSize: 9 }} tickLine={false} axisLine={false}
                                        tickFormatter={v => { const d = new Date(v+'T12:00:00'); return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`; }} />
                                    <YAxis domain={[0, 100]} stroke={axisColor} tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.2)', fontSize: 11 }}
                                        formatter={(v: number, _: string, entry: any) => [`${v.toFixed(1)} (${entry.payload.grade})`, 'DPI Score']}
                                    />
                                    <Line type="monotone" dataKey="score" stroke="var(--accent-500)" strokeWidth={2.5} dot={(props) => {
                                        const { cx, cy, payload } = props;
                                        return <circle key={payload.date} cx={cx} cy={cy} r={4} fill={dpiGradeColor(payload.grade)} stroke="none" />;
                                    }} />
                                </LineChart>
                            </ResponsiveContainer>
                            <div className="mt-3 grid grid-cols-6 gap-1">
                                {['S','A','B','C','D','F'].map(g => (
                                    <div key={g} className="flex items-center gap-1 text-[10px] text-gray-400">
                                        <span className="w-2 h-2 rounded-full inline-block" style={{ background: dpiGradeColor(g) }}/>
                                        <span>{g}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* ── YEARLY BUCKET ── */}
            {view === 'year' && (
                <div>
                    {yearBucket.summary && (
                        <div className="grid grid-cols-3 gap-2 mb-4">
                            <div className="p-2 rounded-xl bg-gray-50 dark:bg-white/5 text-center">
                                <p className="text-[10px] uppercase font-bold text-gray-400">Year P&L</p>
                                <p className={`text-sm font-bold mt-0.5 ${yearBucket.summary.totalPnl >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>{fmt(yearBucket.summary.totalPnl)}</p>
                            </div>
                            <div className="p-2 rounded-xl bg-gray-50 dark:bg-white/5 text-center">
                                <p className="text-[10px] uppercase font-bold text-gray-400">Win Rate</p>
                                <p className="text-sm font-bold mt-0.5 text-blue-500">{yearBucket.summary.overallWinRate.toFixed(1)}%</p>
                            </div>
                            <div className="p-2 rounded-xl bg-gray-50 dark:bg-white/5 text-center">
                                <p className="text-[10px] uppercase font-bold text-gray-400">Total Trades</p>
                                <p className="text-sm font-bold mt-0.5 text-gray-700 dark:text-gray-300">{yearBucket.summary.totalTradeCount}</p>
                            </div>
                        </div>
                    )}
                    <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={yearBucket.months} barSize={18}>
                            <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'} vertical={false} />
                            <XAxis dataKey="month" stroke={axisColor} tick={{ fontSize: 9 }} tickLine={false} axisLine={false}
                                tickFormatter={m => MONTH_NAMES[m - 1]} />
                            <YAxis stroke={axisColor} tick={{ fontSize: 9 }} tickLine={false} axisLine={false}
                                tickFormatter={v => displayUnit === 'percent' && accountSize > 0 ? `${((v / accountSize) * 100).toFixed(1)}%` : `${v >= 0 ? '' : '-'}$${Math.abs(v) >= 1000 ? (Math.abs(v)/1000).toFixed(1)+'k' : Math.abs(v).toFixed(0)}`} />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.2)', fontSize: 11 }}
                                formatter={(v: number, _: string, entry: any) => [fmt(v), `${MONTH_NAMES[entry.payload.month - 1]} — ${entry.payload.tradeCount} trades`]}
                            />
                            <Bar dataKey="actualPnl" radius={[4, 4, 2, 2]}>
                                {yearBucket.months.map((m, i) => (
                                    <Cell key={i} fill={m.actualPnl > 0 ? '#10b981' : m.actualPnl < 0 ? '#ef4444' : '#8E8E93'} fillOpacity={m.tradeCount === 0 ? 0.2 : 0.9} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                    <div className="mt-3 grid grid-cols-4 gap-2">
                        {yearBucket.months.filter(m => m.tradeCount > 0).slice(-4).map(m => (
                            <div key={m.month} className="p-2 rounded-xl bg-gray-50 dark:bg-white/5">
                                <p className="text-[10px] font-bold text-gray-400 uppercase">{MONTH_NAMES[m.month-1]}</p>
                                <p className={`text-xs font-bold ${m.actualPnl >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>{fmt(m.actualPnl)}</p>
                                <p className="text-[10px] text-gray-400">{m.winRate.toFixed(0)}% WR</p>
                            </div>
                        ))}
                        {yearBucket.months.filter(m => m.tradeCount > 0).length === 0 && (
                            <p className="col-span-4 text-xs text-gray-400 italic text-center py-2">No trades recorded in {currentYear}.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DPIWidget;
