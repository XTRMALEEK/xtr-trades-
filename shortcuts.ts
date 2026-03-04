import { TradeDirection } from '../types';

interface PairInfo {
  pipDecimal: number;
  isJpyPair: boolean;
}

// Gets the number of decimal places for a pip for a given currency pair
export const getPairInfo = (pair: string): PairInfo => {
  const isJpyPair = pair.toUpperCase().includes('JPY');
  return {
    pipDecimal: isJpyPair ? 0.01 : 0.0001,
    isJpyPair,
  };
};

// Calculates the difference in pips between two prices
export const calculatePipDifference = (entry: number, exit: number, pair: string): number => {
  if (entry <= 0 || exit <= 0) return 0;
  const { pipDecimal } = getPairInfo(pair);
  return Math.abs(entry - exit) / pipDecimal;
};

// Calculates the value of a single pip in USD for P/L calculations
export const calculatePipValue = (pair: string, lotSize: number, exitPrice: number): number => {
    if (lotSize <= 0) return 0;
    
    const { pipDecimal } = getPairInfo(pair);
    const parts = pair.split('/');
    const quoteCurrency = parts[1]?.toUpperCase();

    const units = lotSize * 100000;
    const valueInQuote = pipDecimal * units;

    if (quoteCurrency === 'USD') {
        return valueInQuote;
    }
    // For pairs like USD/JPY, USD/CAD, where USD is the base currency
    if (pair.toUpperCase().startsWith('USD/') && exitPrice > 0) {
        return valueInQuote / exitPrice;
    }

    // For cross pairs, this is a simplification.
    return valueInQuote;
};

// Calculates the Profit and Loss
export const calculateForexPnl = (
  entry: number,
  exit: number,
  lotSize: number,
  direction: TradeDirection,
  pair: string
): { pnl: number, pips: number, pipValue: number } => {
  if (entry <= 0 || exit <= 0 || lotSize <= 0) return { pnl: 0, pips: 0, pipValue: 0 };

  const pips = calculatePipDifference(entry, exit, pair);
  const pipValue = calculatePipValue(pair, lotSize, exit);
  
  let pnl = pips * pipValue;

  const isProfit = (direction === TradeDirection.Long && exit > entry) || (direction === TradeDirection.Short && exit < entry);
  
  if (!isProfit) {
    pnl = -pnl;
  }
  
  return { pnl, pips, pipValue };
};

// Calculates pip value for position sizing
export const calculatePipValueForSizing = (pair: string, currentPrice: number, accountCurrency: string = 'USD'): { value: number, warning?: string } => {
    if (currentPrice <= 0) return { value: 0 };
    
    const { pipDecimal } = getPairInfo(pair);
    const parts = pair.split('/');
    const baseCurrency = (parts[0] || '').toUpperCase();
    const quoteCurrency = (parts[1] || '').toUpperCase();

    const pipValueInQuoteCurrency = pipDecimal * 100000; // For a standard lot (100,000 units)

    if (quoteCurrency === accountCurrency) {
        return { value: pipValueInQuoteCurrency };
    } 
    
    if (baseCurrency === accountCurrency) {
        return { value: pipValueInQuoteCurrency / currentPrice };
    } 
    
    return { 
        value: pipValueInQuoteCurrency,
        warning: `Approximation for cross-pair. Assumes 1:1 conversion for ${quoteCurrency} to ${accountCurrency}.`
    };
};

// Calculates position size in lots
export const calculatePositionSize = (
    accountBalance: number,
    riskValue: number,
    riskType: 'percent' | 'money',
    stopLossPips: number,
    pair: string,
    currentPrice: number
) => {
    const moneyAtRisk = riskType === 'percent' ? (riskValue / 100) * accountBalance : riskValue;
    const { value: pipValuePerLot } = calculatePipValueForSizing(pair, currentPrice);

    if (pipValuePerLot <= 0 || stopLossPips <= 0) {
        return { lotSize: 0, units: 0, moneyAtRisk };
    }

    const stopLossValuePerLot = stopLossPips * pipValuePerLot;
    const lotSize = moneyAtRisk / stopLossValuePerLot;

    return {
        lotSize,
        units: lotSize * 100000,
        moneyAtRisk,
    };
}
