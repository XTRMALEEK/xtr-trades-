
import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, Label, LabelList } from 'recharts';
import { Trade, TradeDirection, Theme } from '../types';

interface TradeExecutionChartProps {
  trade: Trade;
  theme: Theme;
  timeZone?: string;
}

// A custom shape for the entry/exit markers
const CustomDot = (props: any) => {
    const { cx, cy, payload, tradeDirection } = props;

    // Define colors based on direction
    const longColor = '#22c55e'; // green-500
    const shortColor = '#ef4444'; // red-500
    const exitColor = '#6b7280'; // gray-500
    const partialColor = '#f59e0b'; // amber-500
    const size = 6;

    if (payload.type === 'Entry') {
        const color = tradeDirection === TradeDirection.Long ? longColor : shortColor;
        if (tradeDirection === TradeDirection.Long) {
            // Upward triangle for Long entry
            return <path d={`M ${cx} ${cy - size} L ${cx - size} ${cy + size} L ${cx + size} ${cy + size} Z`} fill={color} />;
        } else {
            // Downward triangle for Short entry
            return <path d={`M ${cx} ${cy + size} L ${cx - size} ${cy - size} L ${cx + size} ${cy - size} Z`} fill={color} />;
        }
    }

    if (payload.type === 'Partial') {
        // Square for Partial
        return <rect x={cx - 4} y={cy - 4} width={8} height={8} fill={partialColor} />;
    }

    if (payload.type === 'Exit') {
        // Circle for Final Exit
        return <circle cx={cx} cy={cy} r={5} fill={exitColor} />;
    }

    return null;
};

const CustomLegend = ({ theme }: { theme: Theme}) => {
    const isDark = theme === 'dark' || theme === 'dim';
    const legendColor = isDark ? '#f3f4f6' : '#374151';
    const longColor = '#22c55e';
    const shortColor = '#ef4444';
    const partialColor = '#f59e0b';
    const exitColor = '#6b7280';
    
    const legendItemStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' };

    return (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', color: legendColor, paddingBottom: '20px', flexWrap: 'wrap' }}>
            <div style={legendItemStyle}>
                <svg width="12" height="12" viewBox="0 0 12 12">
                    <path d="M 6 2 L 2 10 L 10 10 Z" fill={longColor} />
                </svg>
                <span>Long Entry</span>
            </div>
            <div style={legendItemStyle}>
                <svg width="12" height="12" viewBox="0 0 12 12">
                    <path d="M 6 10 L 2 2 L 10 2 Z" fill={shortColor} />
                </svg>
                <span>Short Entry</span>
            </div>
            <div style={legendItemStyle}>
                <svg width="12" height="12" viewBox="0 0 12 12">
                    <rect x="2" y="2" width="8" height="8" fill={partialColor} />
                </svg>
                <span>Partial (TP)</span>
            </div>
             <div style={legendItemStyle}>
                <svg width="12" height="12" viewBox="0 0 12 12">
                    <circle cx="6" cy="6" r="4" fill={exitColor} />
                </svg>
                <span>Full Exit</span>
            </div>
        </div>
    );
};


const TradeExecutionChart: React.FC<TradeExecutionChartProps> = ({ trade, theme, timeZone }) => {
  const { entryPrice, exitPrice, entryDate, exitDate, stopLoss, takeProfit, direction, partials } = trade;

  if (!exitPrice || !exitDate) {
    return <div className="text-center text-gray-500 py-4">Trade is still open. Chart not available.</div>;
  }
  
  // Construct Chart Data
  let chartData = [
    { name: 'Entry', type: 'Entry', time: new Date(entryDate).getTime(), price: entryPrice, label: 'Entry' },
  ];

  if (partials && partials.length > 0) {
      // Add Partial Exits
      partials.forEach((p, idx) => {
          chartData.push({
              name: `TP${idx + 1}`,
              type: 'Partial',
              time: new Date(p.date).getTime(),
              price: p.price,
              label: `TP${idx + 1}`
          });
      });
      // The final exit might be the last partial if fully closed via partials
      // Or it might be a separate exit event. For visualization, if the last partial matches the exitDate, we rely on the partial point.
      // However, to ensure connectivity, we sort all points by time.
  } else {
      // Standard single exit
      chartData.push({ name: 'Exit', type: 'Exit', time: new Date(exitDate).getTime(), price: exitPrice, label: 'Exit' });
  }

  // Ensure sorting
  chartData.sort((a, b) => a.time - b.time);

  // If the last point isn't explicitly the final exit (and no partials cover it), add it?
  // Actually, standardizing on using 'Exit' label for the final point if it's not a partial is good.
  // But if we have partials, usually the last partial IS the exit.
  
  // Determine the Y-axis domain to fit all lines
  const prices = chartData.map(d => d.price);
  if (stopLoss) prices.push(stopLoss);
  if (takeProfit) prices.push(takeProfit);
  const yMin = Math.min(...prices);
  const yMax = Math.max(...prices);
  const yPadding = (yMax - yMin) * 0.2; // 20% padding

  const isDark = theme === 'dark' || theme === 'dim';
  const axisColor = isDark ? '#9ca3af' : '#6b7280';
  const gridColor = isDark ? '#374151' : '#e5e7eb';
  const tooltipStyle = isDark ? { backgroundColor: '#1f2937', border: `1px solid ${gridColor}`, color: '#f3f4f6' } : { backgroundColor: '#ffffff', border: `1px solid ${gridColor}` };

  return (
    <div className="pr-4">
        <ResponsiveContainer width="100%" height={300} minWidth={0}>
            <LineChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 0, bottom: 20 }}
            >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis
                    dataKey="time"
                    type="number"
                    domain={['auto', 'auto']}
                    tickCount={Math.max(2, Math.min(chartData.length, 7))}
                    tickFormatter={(unixTime) => new Date(unixTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone })}
                    stroke={axisColor}
                >
                    <Label value="Time" position="insideBottom" offset={-10} fill={axisColor} />
                </XAxis>
                <YAxis
                    type="number"
                    domain={[yMin - yPadding, yMax + yPadding]}
                    stroke={axisColor}
                    width={80}
                    tickFormatter={(price) => price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 5})}
                >
                     <Label value="Price" angle={-90} position="insideLeft" fill={axisColor} style={{ textAnchor: 'middle' }} />
                </YAxis>
                <Tooltip
                    contentStyle={tooltipStyle}
                    labelFormatter={(label) => new Date(label).toLocaleString(undefined, { timeZone })}
                    formatter={(value: number, name: string, props: any) => [value.toFixed(4), props.payload.label || name]}
                />
                <Legend verticalAlign="top" content={<CustomLegend theme={theme} />} />

                {/* SL, TP, and Entry Lines */}
                {stopLoss && (
                    <ReferenceLine y={stopLoss} stroke="#ef4444" strokeDasharray="4 4">
                        <Label value={`SL: ${stopLoss.toFixed(2)}`} position="right" fill="#ef4444" fontSize={12} />
                    </ReferenceLine>
                )}
                {takeProfit && (
                    <ReferenceLine y={takeProfit} stroke="#22c55e" strokeDasharray="4 4">
                        <Label value={`TP: ${takeProfit.toFixed(2)}`} position="right" fill="#22c55e" fontSize={12} />
                    </ReferenceLine>
                )}
                <ReferenceLine y={entryPrice} stroke={axisColor} strokeDasharray="2 2">
                     <Label value={`Entry: ${entryPrice.toFixed(2)}`} position="right" fill={axisColor} fontSize={12} />
                </ReferenceLine>

                {/* Trade Path Line */}
                <Line
                    type="linear"
                    dataKey="price"
                    stroke={direction === TradeDirection.Long ? "#22c55e" : "#ef4444"}
                    strokeWidth={2}
                    dot={<CustomDot tradeDirection={direction} />}
                    activeDot={{ r: 6 }}
                    name="Price Action"
                >
                    <LabelList dataKey="label" position="top" offset={10} style={{ fill: axisColor, fontSize: '10px', fontWeight: 'bold' }} />
                </Line>
            </LineChart>
        </ResponsiveContainer>
    </div>
  );
};

export default TradeExecutionChart;
