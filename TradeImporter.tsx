import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { Trade } from '../types';
import { calculatePnl } from '../utils/tradeCalculations';

interface DashboardProps {
  trades: Trade[];
  theme: 'light' | 'dark';
}

const PIE_COLORS = ['#16a34a', '#dc2626']; // green-600, red-600

const Dashboard: React.FC<DashboardProps> = ({ trades, theme }) => {
  const wins = trades.filter(trade => calculatePnl(trade) > 0).length;
  const losses = trades.filter(trade => calculatePnl(trade) < 0).length;

  const winLossData = React.useMemo(() => {
    if (wins === 0 && losses === 0) return [];
    return [
      { name: 'Wins', value: wins },
      { name: 'Losses', value: losses },
    ];
  }, [wins, losses]);
  
  const strategyData = React.useMemo(() => {
      const performance: {[key: string]: { pnl: number, count: number }} = {};
      trades.forEach(trade => {
        if (!performance[trade.strategy]) {
            performance[trade.strategy] = { pnl: 0, count: 0 };
        }
        const pnl = calculatePnl(trade);
        performance[trade.strategy]!.pnl += pnl;
        performance[trade.strategy]!.count += 1;
      });

      return Object.entries(performance).map(([strategy, data]) => ({
          name: strategy,
          pnl: data.pnl,
          count: data.count,
      }));
  }, [trades]);
  
  const axisColor = theme === 'dark' ? '#9ca3af' : '#6b7280'; // gray-400 vs gray-500
  const gridColor = theme === 'dark' ? '#374151' : '#e5e7eb'; // gray-700 vs gray-200
  const tooltipStyle = theme === 'dark' ? { backgroundColor: '#1f2937', border: `1px solid #374151`, color: '#f3f4f6' } : { backgroundColor: '#ffffff', border: `1px solid #e5e7eb` };
  const legendColor = theme === 'dark' ? '#f3f4f6' : '#374151';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Win/Loss Ratio</h3>
        <ResponsiveContainer width="100%" height={300}>
            <PieChart>
            <Pie 
                data={winLossData} 
                dataKey="value" 
                nameKey="name" 
                cx="50%" 
                cy="50%" 
                outerRadius={100} 
                fill="#8884d8" 
                labelLine={false}
                label={({ name, percent }) => `${name} ${(Number(percent || 0) * 100).toFixed(0)}%`}
            >
                {winLossData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ color: legendColor }} />
            </PieChart>
        </ResponsiveContainer>
    </div>

    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Performance by Strategy</h3>
        <ResponsiveContainer width="100%" height={300}>
            <BarChart data={strategyData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="name" stroke={axisColor} />
                <YAxis stroke={axisColor} tickFormatter={(value) => `$${value !== undefined && value !== null ? value.toLocaleString() : '0'}`}/>
                <Tooltip contentStyle={tooltipStyle}/>
                <Legend wrapperStyle={{ color: legendColor }} />
                <Bar dataKey="pnl" name="Total P/L">
                    {strategyData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.pnl > 0 ? '#16a34a' : '#dc2626'} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    </div>
   </div>
  );
};

export default Dashboard;