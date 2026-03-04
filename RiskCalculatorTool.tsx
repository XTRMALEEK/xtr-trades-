
import React from 'react';
import { Trade, TradeDirection } from '../types';
import { calculatePnl } from '../utils/tradeCalculations';

interface CertificateProps {
    trade: Trade;
    displayMode?: 'currency' | 'percent' | 'both';
    accountBalance: number;
    theme?: 'light' | 'dark';
}

const Certificate: React.FC<CertificateProps> = ({ trade, displayMode = 'currency', accountBalance, theme = 'light' }) => {
    const pnl = calculatePnl(trade);
    const isWin = pnl >= 0;
    const isDark = theme === 'dark';

    // Theme Configuration
    const colors = {
        bgStart: isDark ? '#020617' : '#f8fafc',
        bgEnd: isDark ? '#0f172a' : '#e2e8f0',
        cardBg: isDark ? '#1e293b' : '#ffffff',
        cardBorder: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.6)',
        textPrimary: isDark ? '#f8fafc' : '#0f172a',
        textSecondary: isDark ? '#94a3b8' : '#64748b',
        accentGlow: isDark ? '#6366f1' : '#a5b4fc',
        success: '#10b981',
        danger: '#f43f5e',
        glassShineStart: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.8)',
        glassShineEnd: isDark ? 'rgba(255,255,255,0.0)' : 'rgba(255,255,255,0.1)'
    };

    const directionColor = trade.direction === TradeDirection.Long ? colors.success : colors.danger;
    const pnlColor = isWin ? colors.success : colors.danger;
    const pnlPrefix = pnl > 0 ? '+' : '';
    const dateStr = new Date(trade.entryDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    
    const formatPrice = (price: number | undefined | null) => {
        if (price === undefined || price === null) return 'N/A';
        if (price > 1000) return price.toFixed(2);
        if (price < 10) return price.toFixed(4);
        return price.toFixed(3);
    };

    // PnL Logic
    let pnlText = '';
    const currencyStr = pnl.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
    
    let percentVal = 0;
    if (accountBalance > 0) {
        percentVal = (pnl / accountBalance) * 100;
    }
    const percentStr = `${percentVal > 0 ? '+' : ''}${percentVal.toFixed(2)}%`;

    let mainText = '';
    let subText = '';

    if (displayMode === 'percent') {
        mainText = percentStr;
        subText = 'Return on Account';
    } else if (displayMode === 'both') {
        mainText = currencyStr;
        subText = `${percentStr} Return`;
    } else {
        mainText = currencyStr;
        subText = 'Net Profit / Loss';
    }
    
    if (pnl > 0 && displayMode !== 'percent') mainText = `+${mainText}`;

    return (
        <svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
            <style>
                {`
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
                    .font-sans { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }
                `}
            </style>

            <defs>
                {/* Background Gradient */}
                <linearGradient id="bg-grad" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor={colors.bgStart} />
                    <stop offset="1" stopColor={colors.bgEnd} />
                </linearGradient>
                
                {/* Glass Blur Filter */}
                <filter id="glass-blur" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="40" />
                </filter>
                
                {/* Subtle Grain Filter for texture */}
                <filter id="grain">
                    <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" stitchTiles="stitch"/>
                    <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.05 0"/>
                </filter>

                {/* Card Shine */}
                <linearGradient id="card-shine" x1="0" y1="0" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={colors.glassShineStart} />
                    <stop offset="100%" stopColor={colors.glassShineEnd} />
                </linearGradient>
                
                {/* PnL Gradient Text */}
                <linearGradient id="pnl-grad" x1="0" y1="0" x2="0" y2="100%">
                    <stop offset="0%" stopColor={pnlColor} />
                    <stop offset="100%" stopColor={pnlColor} stopOpacity="0.8" />
                </linearGradient>
            </defs>

            {/* --- LAYOUT --- */}

            {/* Background */}
            <rect width="1200" height="630" fill="url(#bg-grad)" />
            
            {/* Ambient Glow Orbs */}
            <circle cx="0" cy="0" r="500" fill={colors.accentGlow} opacity="0.15" filter="url(#glass-blur)" />
            <circle cx="1200" cy="630" r="400" fill={pnlColor} opacity="0.1" filter="url(#glass-blur)" />

            {/* Main Glass Card */}
            <rect x="50" y="50" width="1100" height="530" rx="40" fill={colors.cardBg} fillOpacity={isDark ? "0.6" : "0.4"} stroke={colors.cardBorder} strokeWidth="2" />
            <rect x="50" y="50" width="1100" height="530" rx="40" fill="url(#card-shine)" style={{mixBlendMode: 'overlay'}} />

            {/* --- HEADER --- */}
            <g transform="translate(100, 120)">
                {/* Logo Area */}
                <rect x="0" y="0" width="48" height="48" rx="12" fill="url(#pnl-grad)" />
                <text x="24" y="34" textAnchor="middle" className="font-sans" fontSize="24" fontWeight="800" fill="white">X</text>
                
                <text x="64" y="35" className="font-sans" fontSize="28" fontWeight="700" fill={colors.textPrimary} letterSpacing="-0.5">XTR <tspan fill={colors.textSecondary} fontWeight="400">TRADES</tspan></text>
                
                {/* Verified Badge */}
                <g transform="translate(850, 0)">
                    <rect width="150" height="48" rx="24" fill={colors.textPrimary} fillOpacity="0.05" stroke={colors.cardBorder} strokeWidth="1" />
                    <circle cx="24" cy="24" r="8" fill={colors.accentGlow} />
                    <path d="M20 24 L23 27 L28 21" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <text x="40" y="30" className="font-sans" fontSize="14" fontWeight="700" fill={colors.textPrimary} letterSpacing="1">VERIFIED</text>
                </g>
            </g>

            {/* --- MAIN CONTENT --- */}
            
            {/* Ticker & Strategy */}
            <g transform="translate(100, 250)">
                <text className="font-sans" fontSize="80" fontWeight="900" fill={colors.textPrimary} letterSpacing="-3">{trade.ticker}</text>
                
                {/* Tags */}
                <g transform="translate(0, 40)">
                    <rect width="90" height="32" rx="8" fill={directionColor} />
                    <text x="45" y="21" textAnchor="middle" className="font-sans" fontSize="14" fontWeight="800" fill="white" style={{ textTransform: 'uppercase' }}>
                        {trade.direction}
                    </text>
                    
                    <rect x="100" y="0" width="140" height="32" rx="8" fill={colors.textPrimary} fillOpacity="0.05" />
                    <text x="170" y="21" textAnchor="middle" className="font-sans" fontSize="14" fontWeight="600" fill={colors.textSecondary} style={{ textTransform: 'uppercase' }}>
                        {trade.assetType}
                    </text>
                </g>
            </g>

            {/* PnL Display - Right Aligned */}
            <g transform="translate(1100, 250)">
                <text textAnchor="end" className="font-sans" fontSize="80" fontWeight="800" fill="url(#pnl-grad)" letterSpacing="-2" style={{ textShadow: `0 10px 30px ${pnlColor}33` }}>
                    {mainText}
                </text>
                <text textAnchor="end" y="45" className="font-sans" fontSize="24" fontWeight="500" fill={colors.textSecondary}>
                    {subText}
                </text>
            </g>

            {/* Divider Line */}
            <line x1="100" y1="360" x2="1100" y2="360" stroke={colors.textSecondary} strokeOpacity="0.2" strokeWidth="1" strokeDasharray="8 8" />

            {/* --- GRID DETAILS --- */}
            <g transform="translate(100, 440)">
                {/* Column 1 */}
                <g>
                    <text className="font-sans" fontSize="14" fontWeight="700" fill={colors.textSecondary} style={{ textTransform: 'uppercase', letterSpacing: '1px' }}>Entry Price</text>
                    <text y="35" className="font-sans" fontSize="32" fontWeight="600" fill={colors.textPrimary}>{formatPrice(trade.entryPrice)}</text>
                </g>

                {/* Column 2 */}
                <g transform="translate(250, 0)">
                    <text className="font-sans" fontSize="14" fontWeight="700" fill={colors.textSecondary} style={{ textTransform: 'uppercase', letterSpacing: '1px' }}>Exit Price</text>
                    <text y="35" className="font-sans" fontSize="32" fontWeight="600" fill={colors.textPrimary}>{formatPrice(trade.exitPrice)}</text>
                </g>

                {/* Column 3 */}
                <g transform="translate(500, 0)">
                    <text className="font-sans" fontSize="14" fontWeight="700" fill={colors.textSecondary} style={{ textTransform: 'uppercase', letterSpacing: '1px' }}>Execution</text>
                    <text y="35" className="font-sans" fontSize="32" fontWeight="600" fill={colors.textPrimary}>{dateStr}</text>
                </g>
                
                {/* Column 4 - Strategy (if fits) */}
                <g transform="translate(750, 0)">
                    <text className="font-sans" fontSize="14" fontWeight="700" fill={colors.textSecondary} style={{ textTransform: 'uppercase', letterSpacing: '1px' }}>Strategy</text>
                    <text y="35" className="font-sans" fontSize="32" fontWeight="600" fill={colors.textPrimary}>{trade.strategy}</text>
                </g>
            </g>

            {/* Footer */}
            <rect x="50" y="530" width="1100" height="50" rx="0" fill="transparent" /> {/* Spacer */}
            <text x="600" y="550" textAnchor="middle" className="font-sans" fontSize="14" fontWeight="500" fill={colors.textSecondary} letterSpacing="0.5">
                EXECUTION CERTIFICATE • XTR TRADES JOURNAL
            </text>

        </svg>
    );
};

export default Certificate;
