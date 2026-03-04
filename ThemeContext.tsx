
import React from 'react';

interface RankCertificateProps {
    rank: string;
    level: number;
    archetype: string;
    stats: {
        execution: number;
        riskMgmt: number;
        discipline: number;
        consistency: number;
    };
    metrics: {
        totalTrades: number;
        winRate: number;
        totalPnl: number;
    };
    theme?: 'light' | 'dark';
    displayUnit?: 'currency' | 'percent';
    accountSize?: number;
}

const RankCertificate: React.FC<RankCertificateProps> = ({ 
    rank, level, archetype, stats, metrics, theme = 'light', displayUnit = 'currency', accountSize = 10000 
}) => {
    const isDark = theme === 'dark';

    // --- 1. Theme Configuration ---
    const colors = {
        bgStart: isDark ? '#020617' : '#f8fafc',
        bgEnd: isDark ? '#0f172a' : '#e2e8f0',
        cardBg: isDark ? '#1e293b' : '#ffffff',
        cardBorder: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
        textPrimary: isDark ? '#f8fafc' : '#0f172a',
        textSecondary: isDark ? '#94a3b8' : '#64748b',
        glassShineStart: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.9)',
        glassShineEnd: isDark ? 'rgba(255,255,255,0.0)' : 'rgba(255,255,255,0.2)'
    };

    // --- 2. Rank Colors (Matched to TraderRankCard) ---
    const getRankColors = (r: string) => {
        const lower = r.toLowerCase();
        if (lower.includes('grand')) return { fill: '#F43F5E', stroke: '#D32F2F' }; // Red
        if (lower.includes('master')) return { fill: '#A855F7', stroke: '#9C27B0' }; // Purple
        if (lower.includes('diamond')) return { fill: '#E3F2FD', stroke: '#2196F3' }; // Blue tint
        if (lower.includes('platinum')) return { fill: '#E0F7FA', stroke: '#00BCD4' }; // Cyan tint
        if (lower.includes('gold')) return { fill: '#FFD700', stroke: '#B8860B' }; // Gold
        if (lower.includes('silver')) return { fill: '#E0E0E0', stroke: '#757575' }; // Silver
        return { fill: '#CD7F32', stroke: '#8B4513' }; // Bronze
    };

    // --- 3. Badge Path Logic (Identical to TraderRankCard) ---
    // Returns { path: string, overlay: string | null } to construct the complex shape
    const getBadgeShapes = (tier: string) => {
        const lower = tier.toLowerCase();
        if (lower.includes('grand')) {
            return [
                { d: "M50 15 L75 25 L70 70 L50 95 L30 70 L25 25 Z", type: 'base' },
                { d: "M75 25 Q95 10 95 40 Q85 70 70 70", type: 'stroke' }, // Wing R
                { d: "M25 25 Q5 10 5 40 Q15 70 30 70", type: 'stroke' }, // Wing L
                { d: "M50 15 L50 95", type: 'stroke' }
            ];
        }
        if (lower.includes('master')) {
            return [
                { d: "M20 40 L80 40 L80 70 C80 90 50 100 50 100 C50 100 20 90 20 70 Z", type: 'base' },
                { d: "M20 40 L20 20 L35 30 L50 10 L65 30 L80 20 L80 40", type: 'base' }, // Crown
            ];
        }
        if (lower.includes('diamond')) {
            return [
                { d: "M50 5 L95 40 L50 100 L5 40 Z", type: 'base' },
                { d: "M5 40 L95 40", type: 'stroke' },
                { d: "M50 5 L50 100", type: 'stroke' },
                { d: "M28 22 L72 22", type: 'stroke' }
            ];
        }
        if (lower.includes('platinum')) {
            return [
                { d: "M50 5 L95 20 L85 85 L50 100 L15 85 L5 20 Z", type: 'base' },
                { d: "M50 5 L50 100", type: 'stroke' },
                { d: "M5 20 L95 20", type: 'stroke' },
                { d: "M35 35 L65 35 L65 65 L35 65 Z", type: 'stroke' } // Inner rect simulated path
            ];
        }
        if (lower.includes('gold')) {
            return [
                { d: "M50 5 L62 35 L95 35 L70 55 L80 85 L50 65 L20 85 L30 55 L5 35 L38 35 Z", type: 'base' }
            ];
        }
        if (lower.includes('silver')) {
            return [
                { d: "M50 5 L90 25 L90 65 L50 95 L10 65 L10 25 Z", type: 'base' },
                { d: "M10 25 L50 50 L90 25", type: 'stroke' },
                { d: "M10 65 L50 95 L90 65", type: 'stroke' }
            ];
        }
        // Bronze
        return [
            { d: "M50 95 C20 80 10 30 10 30 L90 30 C90 30 80 80 50 95 Z", type: 'base' },
            { d: "M50 30 L50 95", type: 'stroke' }
        ];
    };

    const rankColors = getRankColors(rank);
    const badgeShapes = getBadgeShapes(rank);
    const dateStr = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

    // --- 3. Number Formatting ---
    const formatMetric = (num: number, type: 'currency' | 'percent' | 'number') => {
        if (type === 'percent') return `${num.toFixed(1)}%`;
        const abs = Math.abs(num);
        let val = '';
        if (abs >= 1000000) val = (abs / 1000000).toFixed(1) + 'M';
        else if (abs >= 1000) val = (abs / 1000).toFixed(1) + 'k';
        else val = abs.toFixed(0);
        if (type === 'currency') return `${num < 0 ? '-' : (num > 0 ? '+' : '')}$${val}`;
        return val;
    };

    const displayPnl = displayUnit === 'percent' 
        ? (metrics.totalPnl / accountSize) * 100 
        : metrics.totalPnl;

    return (
        <svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
            <style>
                {`
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
                    .font-sans { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }
                `}
            </style>

            <defs>
                <linearGradient id="bg-grad-rank" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor={colors.bgStart} />
                    <stop offset="1" stopColor={colors.bgEnd} />
                </linearGradient>
                
                <filter id="glass-blur-rank" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="40" />
                </filter>

                <linearGradient id="card-shine-rank" x1="0" y1="0" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={colors.glassShineStart} />
                    <stop offset="100%" stopColor={colors.glassShineEnd} />
                </linearGradient>
                
                <linearGradient id="rank-grad" x1="0" y1="0" x2="0" y2="100%">
                    <stop offset="0%" stopColor={rankColors.fill} />
                    <stop offset="100%" stopColor={rankColors.stroke} />
                </linearGradient>
            </defs>

            {/* Background */}
            <rect width="1200" height="630" fill="url(#bg-grad-rank)" />
            
            {/* Glow Orbs */}
            <circle cx="100" cy="100" r="400" fill={rankColors.fill} opacity="0.15" filter="url(#glass-blur-rank)" />
            <circle cx="1100" cy="530" r="300" fill={rankColors.fill} opacity="0.1" filter="url(#glass-blur-rank)" />

            {/* Main Glass Card */}
            <rect x="50" y="50" width="1100" height="530" rx="40" fill={colors.cardBg} fillOpacity={isDark ? "0.6" : "0.85"} stroke={colors.cardBorder} strokeWidth="2" />
            <rect x="50" y="50" width="1100" height="530" rx="40" fill="url(#card-shine-rank)" style={{mixBlendMode: 'overlay'}} />

            {/* --- TOP HEADER --- */}
            <g transform="translate(100, 100)">
                <rect x="0" y="0" width="48" height="48" rx="12" fill="url(#rank-grad)" />
                <text x="24" y="34" textAnchor="middle" className="font-sans" fontSize="24" fontWeight="800" fill="white">X</text>
                <text x="64" y="35" className="font-sans" fontSize="24" fontWeight="700" fill={colors.textPrimary} letterSpacing="-0.5">XTR <tspan fill={colors.textSecondary} fontWeight="400">TRADER PROFILE</tspan></text>
                
                {/* Level Badge */}
                <g transform="translate(880, 0)">
                    <rect width="120" height="40" rx="20" fill={colors.textPrimary} fillOpacity="0.05" stroke={colors.cardBorder} strokeWidth="1" />
                    <text x="60" y="26" textAnchor="middle" className="font-sans" fontSize="14" fontWeight="700" fill={colors.textPrimary} letterSpacing="1">LEVEL {level}</text>
                </g>
            </g>

            {/* --- LEFT: RANK & BADGE --- */}
            <g transform="translate(100, 220)">
                <text className="font-sans" fontSize="14" fontWeight="700" fill={colors.textSecondary} letterSpacing="2" style={{ textTransform: 'uppercase' }}>Current Rank</text>
                
                {/* Rank Badge Construction */}
                <g transform="translate(0, 40)">
                    {/* Badge Glow */}
                    <circle cx="40" cy="40" r="60" fill={rankColors.fill} opacity="0.2" filter="url(#glass-blur-rank)" />
                    
                    {/* Unique Badge Shape Paths */}
                    <g transform="translate(-10, -10) scale(1)">
                        {badgeShapes.map((shape, idx) => (
                            <path 
                                key={idx}
                                d={shape.d} 
                                fill={shape.type === 'base' ? rankColors.fill : 'none'} 
                                stroke={rankColors.stroke} 
                                strokeWidth={shape.type === 'base' ? "4" : "2"} 
                                strokeLinejoin="round" 
                            />
                        ))}
                    </g>
                </g>

                {/* Rank Name */}
                <text x="100" y="70" className="font-sans" fontSize="72" fontWeight="900" fill="url(#rank-grad)" letterSpacing="-2">{rank}</text>
                
                <text x="100" y="110" className="font-sans" fontSize="20" fontWeight="500" fill={colors.textPrimary} letterSpacing="0.5">
                    The <tspan fontWeight="800" fill={rankColors.fill}>{archetype}</tspan> Archetype
                </text>
            </g>

            {/* --- CENTER: ATTRIBUTE HEX (SIMULATED VISUAL) --- */}
            <g transform="translate(850, 230)">
                {/* 
                   Simplified Hex Radar for Certificate Static Export
                */}
                <circle cx="100" cy="100" r="100" fill={colors.textPrimary} fillOpacity="0.03" stroke={colors.textSecondary} strokeWidth="1" strokeDasharray="4 4" />
                <circle cx="100" cy="100" r="70" fill={colors.textPrimary} fillOpacity="0.03" stroke={colors.textSecondary} strokeWidth="1" strokeDasharray="4 4" />
                <circle cx="100" cy="100" r="35" fill={colors.textPrimary} fillOpacity="0.03" stroke={colors.textSecondary} strokeWidth="1" strokeDasharray="4 4" />
                
                {/* Axis Lines */}
                <line x1="100" y1="0" x2="100" y2="200" stroke={colors.textSecondary} strokeWidth="1" opacity="0.2" />
                <line x1="0" y1="100" x2="200" y2="100" stroke={colors.textSecondary} strokeWidth="1" opacity="0.2" />

                {/* Data Polygon */}
                <polygon 
                    points={`
                        100,${100 - stats.execution} 
                        ${100 + stats.riskMgmt},100 
                        100,${100 + stats.discipline} 
                        ${100 - stats.consistency},100
                    `}
                    fill={rankColors.fill}
                    fillOpacity="0.4"
                    stroke={rankColors.stroke}
                    strokeWidth="2"
                />
                
                {/* Labels */}
                <text x="100" y="-15" textAnchor="middle" className="font-sans" fontSize="10" fontWeight="bold" fill={colors.textSecondary}>EXE</text>
                <text x="215" y="105" textAnchor="start" className="font-sans" fontSize="10" fontWeight="bold" fill={colors.textSecondary}>RISK</text>
                <text x="100" y="220" textAnchor="middle" className="font-sans" fontSize="10" fontWeight="bold" fill={colors.textSecondary}>DISC</text>
                <text x="-15" y="105" textAnchor="end" className="font-sans" fontSize="10" fontWeight="bold" fill={colors.textSecondary}>CONS</text>
            </g>

            {/* --- RIGHT: KEY METRICS --- */}
            <g transform="translate(600, 200)">
                {/* PnL */}
                <g>
                    <text className="font-sans" fontSize="12" fontWeight="700" fill={colors.textSecondary} style={{ textTransform: 'uppercase', letterSpacing: '1px' }}>Net P&L</text>
                    <text y="30" className="font-sans" fontSize="32" fontWeight="700" fill={displayPnl >= 0 ? '#10b981' : '#f43f5e'}>
                        {formatMetric(displayPnl, displayUnit as 'currency' | 'percent')}
                    </text>
                </g>
                
                {/* Win Rate */}
                <g transform="translate(0, 80)">
                    <text className="font-sans" fontSize="12" fontWeight="700" fill={colors.textSecondary} style={{ textTransform: 'uppercase', letterSpacing: '1px' }}>Win Rate</text>
                    <text y="30" className="font-sans" fontSize="32" fontWeight="700" fill={colors.textPrimary}>{formatMetric(metrics.winRate, 'percent')}</text>
                </g>

                {/* Trades */}
                <g transform="translate(0, 160)">
                    <text className="font-sans" fontSize="12" fontWeight="700" fill={colors.textSecondary} style={{ textTransform: 'uppercase', letterSpacing: '1px' }}>Trades</text>
                    <text y="30" className="font-sans" fontSize="32" fontWeight="700" fill={colors.textPrimary}>{formatMetric(metrics.totalTrades, 'number')}</text>
                </g>
            </g>

            {/* Divider */}
            <line x1="100" y1="420" x2="1100" y2="420" stroke={colors.textSecondary} strokeOpacity="0.2" strokeWidth="1" strokeDasharray="8 8" />

            {/* --- BOTTOM: ATTRIBUTES BARS --- */}
            <g transform="translate(100, 480)">
                {/* Execution */}
                <g>
                    <text className="font-sans" fontSize="12" fontWeight="700" fill={colors.textPrimary} style={{ textTransform: 'uppercase' }}>Execution</text>
                    <rect y="15" width="180" height="6" rx="3" fill={colors.textPrimary} fillOpacity="0.1" />
                    <rect y="15" width={Math.max(10, 180 * (stats.execution / 100))} height="6" rx="3" fill={rankColors.fill} />
                    <text x="200" y="22" className="font-sans" fontSize="14" fontWeight="800" fill={colors.textPrimary}>{Math.round(stats.execution)}</text>
                </g>

                {/* Risk Mgmt - Shortened Text */}
                <g transform="translate(260, 0)">
                    <text className="font-sans" fontSize="12" fontWeight="700" fill={colors.textPrimary} style={{ textTransform: 'uppercase' }}>Risk Mgmt</text>
                    <rect y="15" width="180" height="6" rx="3" fill={colors.textPrimary} fillOpacity="0.1" />
                    <rect y="15" width={Math.max(10, 180 * (stats.riskMgmt / 100))} height="6" rx="3" fill={rankColors.fill} />
                    <text x="200" y="22" className="font-sans" fontSize="14" fontWeight="800" fill={colors.textPrimary}>{Math.round(stats.riskMgmt)}</text>
                </g>

                {/* Discipline */}
                <g transform="translate(520, 0)">
                    <text className="font-sans" fontSize="12" fontWeight="700" fill={colors.textPrimary} style={{ textTransform: 'uppercase' }}>Discipline</text>
                    <rect y="15" width="180" height="6" rx="3" fill={colors.textPrimary} fillOpacity="0.1" />
                    <rect y="15" width={Math.max(10, 180 * (stats.discipline / 100))} height="6" rx="3" fill={rankColors.fill} />
                    <text x="200" y="22" className="font-sans" fontSize="14" fontWeight="800" fill={colors.textPrimary}>{Math.round(stats.discipline)}</text>
                </g>

                {/* Consistency - Moved to fit */}
                <g transform="translate(780, 0)">
                    <text className="font-sans" fontSize="12" fontWeight="700" fill={colors.textPrimary} style={{ textTransform: 'uppercase' }}>Consistency</text>
                    <rect y="15" width="180" height="6" rx="3" fill={colors.textPrimary} fillOpacity="0.1" />
                    <rect y="15" width={Math.max(10, 180 * (stats.consistency / 100))} height="6" rx="3" fill={rankColors.fill} />
                    <text x="200" y="22" className="font-sans" fontSize="14" fontWeight="800" fill={colors.textPrimary}>{Math.round(stats.consistency)}</text>
                </g>
            </g>

            {/* Footer */}
            <text x="600" y="570" textAnchor="middle" className="font-sans" fontSize="12" fontWeight="500" fill={colors.textSecondary} letterSpacing="1" opacity="0.7">
                OFFICIAL TRADER STATUS CERTIFICATION • {dateStr.toUpperCase()}
            </text>
        </svg>
    );
};

export default RankCertificate;
