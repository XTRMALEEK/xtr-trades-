
import React, { useState, useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface EquitySimulatorProps {
    initialBalance: number;
    winRate?: number;
    avgWin?: number;
    avgLoss?: number;
}

const EquitySimulator: React.FC<EquitySimulatorProps> = ({ initialBalance, winRate = 50, avgWin = 200, avgLoss = 100 }) => {
    const [simWinRate, setSimWinRate] = useState(winRate.toFixed(1));
    const [simAvgWin, setSimAvgWin] = useState(avgWin.toFixed(2));
    const [simAvgLoss, setSimAvgLoss] = useState(avgLoss.toFixed(2));
    const [numTrades, setNumTrades] = useState(50);
    const [numSimulations, setNumSimulations] = useState(1); // Keeping it simple with 1 line for now, but structure allows more

    const simulationData = useMemo(() => {
        const rate = parseFloat(simWinRate) / 100;
        const win = parseFloat(simAvgWin);
        const loss = parseFloat(simAvgLoss);
        
        if (isNaN(rate) || isNaN(win) || isNaN(loss)) return [];

        const dataPoints = [];
        let currentBalance = initialBalance;

        dataPoints.push({ trade: 0, balance: currentBalance });

        for (let i = 1; i <= numTrades; i++) {
            const isWin = Math.random() < rate;
            const pnl = isWin ? win : -loss;
            currentBalance += pnl;
            dataPoints.push({ trade: i, balance: currentBalance });
        }
        return dataPoints;
    }, [simWinRate, simAvgWin, simAvgLoss, numTrades, initialBalance, numSimulations]); // Added numSimulations to trigger re-render on "Run"

    const handleRun = () => {
        // Toggle state just to trigger memo regeneration with new random seeds
        setNumSimulations(prev => prev + 1);
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mt-8">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Equity Simulator</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Project future growth based on your metrics.</p>
                </div>
                <button onClick={handleRun} className="bg-accent-600 hover:bg-accent-700 text-white font-bold py-2 px-4 rounded-md transition">
                    Run Simulation
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Win Rate (%)</label>
                        <input 
                            type="number" 
                            value={simWinRate} 
                            onChange={e => setSimWinRate(e.target.value)} 
                            className="mt-1 w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Avg Win ($)</label>
                        <input 
                            type="number" 
                            value={simAvgWin} 
                            onChange={e => setSimAvgWin(e.target.value)} 
                            className="mt-1 w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2"
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Avg Loss ($)</label>
                        <input 
                            type="number" 
                            value={simAvgLoss} 
                            onChange={e => setSimAvgLoss(e.target.value)} 
                            className="mt-1 w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Trades to Simulate</label>
                         <input 
                            type="range" 
                            min="10" 
                            max="200" 
                            value={numTrades} 
                            onChange={e => setNumTrades(parseInt(e.target.value))} 
                            className="w-full mt-2"
                        />
                        <div className="text-right text-xs text-gray-500">{numTrades} trades</div>
                    </div>
                </div>

                <div className="lg:col-span-2">
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={simulationData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis dataKey="trade" stroke="#9ca3af" />
                            <YAxis domain={['auto', 'auto']} stroke="#9ca3af" tickFormatter={(val) => `$${val}`} />
                            <Tooltip formatter={(val: number) => `$${val.toFixed(2)}`} />
                            <Line type="monotone" dataKey="balance" stroke="#6366f1" strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default EquitySimulator;
