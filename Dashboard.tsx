
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface AIBacktesterProps {
    hasApiKey: boolean;
}

const AIBacktester: React.FC<AIBacktesterProps> = ({ hasApiKey }) => {
    // Input States
    const [rawTranscript, setRawTranscript] = useState('');
    const [refinedStrategy, setRefinedStrategy] = useState('');
    
    // Config States
    const [asset, setAsset] = useState('EUR/USD');
    const [timeframe, setTimeframe] = useState('1H');
    const [period, setPeriod] = useState('Last Year');
    
    // UI/Process States
    const [isRecording, setIsRecording] = useState(false);
    const [isStructuring, setIsStructuring] = useState(false);
    const [isSimulating, setIsSimulating] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        try {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            if (SpeechRecognition) {
                const recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.lang = 'en-US';

                recognition.onresult = (event: any) => {
                    let finalTranscript = '';
                    for (let i = event.resultIndex; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            finalTranscript += event.results[i][0].transcript;
                        }
                    }
                    if (finalTranscript) {
                        setRawTranscript(prev => prev + ' ' + finalTranscript);
                    }
                };
                
                recognition.onend = () => setIsRecording(false);
                recognitionRef.current = recognition;
            }
        } catch (e) {
            console.error("Speech Recognition not supported", e);
        }
    }, []);

    const toggleRecording = () => {
        if (!recognitionRef.current) {
            setError("Microphone not supported in this browser.");
            return;
        }
        if (isRecording) {
            recognitionRef.current.stop();
            setIsRecording(false);
        } else {
            setRawTranscript('');
            recognitionRef.current.start();
            setIsRecording(true);
            setError(null);
        }
    };

    const handleStructureStrategy = async () => {
        if (!hasApiKey) { setError("API Key required."); return; }
        if (!rawTranscript.trim()) { setError("Please record or type a strategy first."); return; }
        
        setIsStructuring(true);
        setError(null);
        
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const prompt = `
                I am describing a trading strategy verbally. Your job is to act as a professional quant researcher.
                Take my raw, unstructured spoken text and convert it into a formal, structured trading strategy definition.
                
                My Raw Text: "${rawTranscript}"

                Rules:
                1. Identify Entry Conditions.
                2. Identify Exit Conditions (Stop Loss, Take Profit).
                3. Identify Risk Management rules (Risk %, R:R).
                4. Identify Filters (Indicators, Timeframe nuances).
                5. If any information is missing, infer reasonable defaults based on standard professional trading practices for ${asset} on the ${timeframe} timeframe, but mention what you inferred.
                6. Output the result as a clean, concise paragraph and bullet points. Do NOT output JSON. This is for me to read and verify.
            `;
            
            const response: GenerateContentResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: { parts: [{ text: prompt }] },
            });
            
            setRefinedStrategy(response.text.trim());
        } catch (err) {
            setError("Failed to structure strategy. Please try again.");
            console.error(err);
        } finally {
            setIsStructuring(false);
        }
    };

    const runBacktest = async () => {
        if (!hasApiKey) { setError("API Key is required."); return; }
        // Use refined strategy if available, otherwise raw transcript
        const strategyToTest = refinedStrategy.trim() || rawTranscript.trim();

        if (!strategyToTest) { setError("No strategy to test."); return; }

        setIsSimulating(true);
        setError(null);
        setResult(null);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            const prompt = `
                You are a high-frequency trading simulation engine. 
                Simulate the following strategy on ${asset} (${timeframe}) over the period of "${period}".
                
                Strategy Description:
                "${strategyToTest}"

                Constraints:
                - Be realistic about spread, slippage, and fees.
                - Do not be overly optimistic.
                - Assume a starting equity of $10,000.

                CRITICAL OUTPUT REQUIREMENTS:
                Return a RAW JSON object (no markdown formatting, no code blocks) with this exact structure containing all these metrics:
                {
                    "metrics": {
                        "totalTrades": number,
                        "winRate": number (percentage, e.g. 55.5),
                        "profitFactor": number (Gross Profit / Gross Loss),
                        "sharpeRatio": number (Risk-adjusted return, e.g., 1.5),
                        "sortinoRatio": number (Downside risk-adjusted return, e.g., 2.0),
                        "maxDrawdownPercent": number (Maximum peak-to-valley percentage drop, e.g., 15.5),
                        "avgLoss": number (dollar amount, negative value),
                        "avgWin": number (dollar amount, positive value),
                        "avgProfit": number (net expectancy per trade),
                        "totalReturnPercent": number
                    },
                    "equityCurve": [
                        { "trade": 0, "equity": 10000 },
                        ... (generate approx 30 data points representing "The Trade")
                    ],
                    "analysis": "Short analysis of why it performed this way."
                }
            `;

            const response: GenerateContentResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: { parts: [{ text: prompt }] },
            });

            let jsonText = response.text.trim();
            if (jsonText.startsWith('```json')) {
                jsonText = jsonText.substring(7, jsonText.length - 3).trim();
            } else if (jsonText.startsWith('```')) {
                jsonText = jsonText.substring(3, jsonText.length - 3).trim();
            }

            const data = JSON.parse(jsonText);
            setResult(data);

        } catch (err) {
            setError("Simulation failed. Please try again.");
            console.error(err);
        } finally {
            setIsSimulating(false);
        }
    };

    const inputClasses = "w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-500";
    const labelClasses = "block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1";

    const MetricCard: React.FC<{ label: string; value: string | number; color?: string }> = ({ label, value, color }) => (
        <div className="bg-white/50 dark:bg-black/20 p-4 rounded-lg text-center border border-gray-100 dark:border-white/5">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">{label}</h4>
            <p className={`text-xl font-bold ${color || 'text-gray-900 dark:text-gray-100'}`}>{value}</p>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="glass-panel p-6">
                <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Voice-to-Strategy AI Backtester</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                    Speak your strategy naturally. The AI will structure it, then simulate its performance.
                </p>

                {/* Configuration Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div>
                        <label className={labelClasses}>Asset</label>
                        <select value={asset} onChange={e => setAsset(e.target.value)} className={inputClasses}>
                            <option>EUR/USD</option>
                            <option>GBP/JPY</option>
                            <option>XAU/USD</option>
                            <option>BTC/USD</option>
                            <option>AAPL</option>
                            <option>SPY</option>
                            <option>NQ Futures</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClasses}>Timeframe</label>
                        <select value={timeframe} onChange={e => setTimeframe(e.target.value)} className={inputClasses}>
                            <option>1M (Scalping)</option>
                            <option>5M</option>
                            <option>15M</option>
                            <option>1H</option>
                            <option>4H</option>
                            <option>1D (Swing)</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClasses}>Period</label>
                        <select value={period} onChange={e => setPeriod(e.target.value)} className={inputClasses}>
                            <option>Last Month</option>
                            <option>Last 3 Months</option>
                            <option>Last Year</option>
                            <option>Last 3 Years</option>
                            <option>2020 Bull Run</option>
                            <option>2008 Crash</option>
                        </select>
                    </div>
                </div>

                {/* Voice Input Section */}
                <div className="mb-6 space-y-4">
                    <div className="flex justify-between items-center">
                        <label className={labelClasses}>1. Dictate Strategy</label>
                        <button 
                            onClick={toggleRecording}
                            className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
                        >
                            {isRecording ? (
                                <>
                                    <span className="w-2 h-2 bg-white rounded-full"></span>
                                    Recording...
                                </>
                            ) : (
                                <>
                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>
                                    Start Mic
                                </>
                            )}
                        </button>
                    </div>
                    <textarea 
                        rows={3}
                        className={inputClasses}
                        placeholder="Click the mic and start talking... 'I want to buy when price hits the lower Bollinger Band...'"
                        value={rawTranscript}
                        onChange={e => setRawTranscript(e.target.value)}
                    />
                    
                    <button 
                        onClick={handleStructureStrategy}
                        disabled={isStructuring || !rawTranscript}
                        className="w-full py-2 rounded-lg border border-accent-500 text-accent-600 dark:text-accent-400 font-semibold hover:bg-accent-50 dark:hover:bg-accent-900/20 transition-colors flex justify-center items-center gap-2"
                    >
                         {isStructuring ? (
                             <span className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full"></span>
                         ) : (
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                         )}
                        2. Analyze & Structure
                    </button>
                </div>

                {/* Refined Output Section */}
                {refinedStrategy && (
                    <div className="mb-6 animate-fade-in">
                        <label className={labelClasses}>3. Formalized Strategy (Review)</label>
                        <div className="relative">
                            <textarea 
                                rows={6}
                                className={`${inputClasses} bg-accent-50/50 dark:bg-accent-900/10 border-accent-200 dark:border-accent-800 font-mono text-sm`}
                                value={refinedStrategy}
                                onChange={e => setRefinedStrategy(e.target.value)}
                            />
                            <div className="absolute top-2 right-2">
                                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">AI REFINED</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Simulation Trigger */}
                <button 
                    onClick={runBacktest} 
                    disabled={isSimulating || !hasApiKey || (!refinedStrategy && !rawTranscript)}
                    className="w-full glass-button bg-gradient-to-r from-accent-600 to-purple-600 hover:from-accent-500 hover:to-purple-500 py-4 text-lg font-bold flex items-center justify-center gap-2 shadow-xl"
                >
                    {isSimulating ? (
                        <>
                            <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            4. Running Simulation...
                        </>
                    ) : (
                        "4. Run Simulation"
                    )}
                </button>
                {!hasApiKey && <p className="text-red-500 text-xs mt-2 text-center">API Key required for simulation.</p>}
                {error && <p className="text-red-500 text-sm mt-4 text-center">{error}</p>}
            </div>

            {/* Results Section */}
            {result && (
                <div className="glass-panel p-6 animate-fade-in space-y-8 border-t-4 border-accent-500">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">Backtest Results</h3>
                    
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                        <MetricCard label="Win Rate" value={`${result.metrics.winRate}%`} color={result.metrics.winRate > 50 ? 'text-green-500' : 'text-gray-500'} />
                        <MetricCard label="Profit Factor" value={result.metrics.profitFactor.toFixed(2)} color={result.metrics.profitFactor > 1.5 ? 'text-green-500' : (result.metrics.profitFactor < 1 ? 'text-red-500' : 'text-gray-900 dark:text-gray-100')} />
                        <MetricCard label="Sharpe Ratio" value={result.metrics.sharpeRatio.toFixed(2)} />
                        <MetricCard label="Sortino Ratio" value={result.metrics.sortinoRatio.toFixed(2)} />
                        <MetricCard label="Max Drawdown" value={`${result.metrics.maxDrawdownPercent.toFixed(2)}%`} color="text-red-500" />
                        
                        <MetricCard label="Trades" value={result.metrics.totalTrades} />
                        <MetricCard label="Avg Win" value={`$${result.metrics.avgWin}`} color="text-green-500" />
                        <MetricCard label="Avg Loss" value={`$${result.metrics.avgLoss}`} color="text-red-500" />
                        <MetricCard label="Avg Profit" value={`$${result.metrics.avgProfit}`} color={result.metrics.avgProfit > 0 ? 'text-accent-500' : 'text-red-500'} />
                        <MetricCard label="Total Return" value={`${result.metrics.totalReturnPercent}%`} color={result.metrics.totalReturnPercent > 0 ? 'text-green-500' : 'text-red-500'} />
                    </div>

                    <div>
                         <h4 className="text-sm font-bold text-gray-500 uppercase mb-2">The Trade (Equity Curve)</h4>
                         <div className="h-64">
                             <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={result.equityCurve}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                    <XAxis dataKey="trade" stroke="#9ca3af" />
                                    <YAxis domain={['auto', 'auto']} stroke="#9ca3af" tickFormatter={(val) => `$${val}`} />
                                    <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: 'none' }} />
                                    <Line type="monotone" dataKey="equity" stroke="var(--accent-500)" strokeWidth={3} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="bg-accent-500/10 border border-accent-500/20 p-4 rounded-lg">
                        <h4 className="text-sm font-bold text-accent-600 mb-2">AI Analysis</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                            {result.analysis}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AIBacktester;
