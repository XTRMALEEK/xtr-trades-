import React, { useState } from 'react';

const inputClasses = "w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-500";
const labelClasses = "block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1";

export const CompoundingCalculator: React.FC = () => {
    const [principal, setPrincipal] = useState('10000');
    const [rate, setRate] = useState('5');
    const [months, setMonths] = useState('12');
    const [monthlyContribution, setMonthlyContribution] = useState('0');

    const result = React.useMemo(() => {
        const p = parseFloat(principal);
        const r = parseFloat(rate) / 100;
        const t = parseInt(months);
        const pmt = parseFloat(monthlyContribution);
        
        if (isNaN(p) || isNaN(r) || isNaN(t) || isNaN(pmt)) return null;

        let futureValue = p;
        for(let i=0; i<t; i++) {
            futureValue = (futureValue + pmt) * (1 + r);
        }
        return futureValue;
    }, [principal, rate, months, monthlyContribution]);

    return (
        <div>
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Compound Growth Calculator</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                     <div>
                        <label className={labelClasses}>Starting Balance ($)</label>
                        <input type="number" value={principal} onChange={e => setPrincipal(e.target.value)} className={inputClasses} />
                    </div>
                     <div>
                        <label className={labelClasses}>Monthly Return (%)</label>
                        <input type="number" value={rate} onChange={e => setRate(e.target.value)} className={inputClasses} />
                    </div>
                     <div>
                        <label className={labelClasses}>Duration (Months)</label>
                        <input type="number" value={months} onChange={e => setMonths(e.target.value)} className={inputClasses} />
                    </div>
                    <div>
                        <label className={labelClasses}>Monthly Contribution ($)</label>
                        <input type="number" value={monthlyContribution} onChange={e => setMonthlyContribution(e.target.value)} className={inputClasses} />
                    </div>
                </div>
                <div className="flex flex-col justify-center items-center bg-gray-50 dark:bg-gray-800/50 rounded-xl p-8 border dark:border-gray-700">
                    <h3 className="text-gray-500 dark:text-gray-400 text-sm font-bold uppercase mb-2">Projected Balance</h3>
                    <p className="text-4xl font-extrabold text-accent-600 dark:text-accent-400">
                        {result ? result.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) : '-'}
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                        Total Profit: {result ? (result - parseFloat(principal) - (parseFloat(monthlyContribution) * parseInt(months))).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) : '-'}
                    </p>
                </div>
            </div>
        </div>
    );
};

export const FibonacciCalculator: React.FC = () => {
    const [high, setHigh] = useState('');
    const [low, setLow] = useState('');
    const [trend, setTrend] = useState<'uptrend' | 'downtrend'>('uptrend');

    const levels = React.useMemo(() => {
        const h = parseFloat(high);
        const l = parseFloat(low);
        if (isNaN(h) || isNaN(l)) return null;
        
        const diff = h - l;
        if (trend === 'uptrend') {
            // Retracements go down from High
            return {
                '0% (High)': h,
                '23.6%': h - (diff * 0.236),
                '38.2%': h - (diff * 0.382),
                '50.0%': h - (diff * 0.5),
                '61.8%': h - (diff * 0.618),
                '78.6%': h - (diff * 0.786),
                '100% (Low)': l,
                '161.8% (Ext)': h + (diff * 0.618)
            };
        } else {
             // Retracements go up from Low
             return {
                '0% (Low)': l,
                '23.6%': l + (diff * 0.236),
                '38.2%': l + (diff * 0.382),
                '50.0%': l + (diff * 0.5),
                '61.8%': l + (diff * 0.618),
                '78.6%': l + (diff * 0.786),
                '100% (High)': h,
                '161.8% (Ext)': l - (diff * 0.618)
            };
        }
    }, [high, low, trend]);

    return (
        <div>
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Fibonacci Retracement</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <div>
                        <label className={labelClasses}>Swing High</label>
                        <input type="number" value={high} onChange={e => setHigh(e.target.value)} className={inputClasses} placeholder="Price" />
                    </div>
                    <div>
                        <label className={labelClasses}>Swing Low</label>
                        <input type="number" value={low} onChange={e => setLow(e.target.value)} className={inputClasses} placeholder="Price" />
                    </div>
                     <div>
                        <label className={labelClasses}>Trend Direction</label>
                        <div className="flex gap-2">
                            <button onClick={() => setTrend('uptrend')} className={`flex-1 py-2 rounded font-bold text-sm ${trend === 'uptrend' ? 'bg-green-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'}`}>Uptrend</button>
                            <button onClick={() => setTrend('downtrend')} className={`flex-1 py-2 rounded font-bold text-sm ${trend === 'downtrend' ? 'bg-red-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'}`}>Downtrend</button>
                        </div>
                    </div>
                </div>
                <div className="space-y-2">
                    {levels && Object.entries(levels).map(([level, price]) => (
                        <div key={level} className="flex justify-between items-center p-3 rounded bg-white dark:bg-gray-800 border dark:border-gray-700">
                            <span className="text-sm font-bold text-gray-500">{level}</span>
                            <span className="text-lg font-mono font-bold text-gray-900 dark:text-gray-100">{(price as number).toFixed(5)}</span>
                        </div>
                    ))}
                    {!levels && <p className="text-gray-500 text-center py-10">Enter High and Low prices to see levels.</p>}
                </div>
            </div>
        </div>
    );
};