import React, { useEffect, useRef, memo } from 'react';

// This is necessary for TypeScript to know about the TradingView object on the window
declare global {
  interface Window {
    TradingView: any;
  }
}

interface TradingViewWidgetProps {
  theme?: 'light' | 'dark';
}

const TradingViewWidgetComponent: React.FC<TradingViewWidgetProps> = ({ theme = 'light' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isScriptAdded = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Clear previous widget if theme changes
    container.innerHTML = '';

    const createWidget = () => {
      if (window.TradingView && container) {
        new window.TradingView.widget({
          autosize: true,
          symbol: 'SPY',
          interval: 'D',
          timezone: 'Etc/UTC',
          theme: theme,
          style: '1',
          locale: 'en',
          toolbar_bg: '#f1f3f6',
          enable_publishing: false,
          allow_symbol_change: true,
          container_id: container.id,
        });
      }
    };
    
    if (!isScriptAdded.current) {
        const script = document.createElement('script');
        script.src = 'https://s3.tradingview.com/tv.js';
        script.type = 'text/javascript';
        script.async = true;
        script.onload = () => {
          createWidget();
          isScriptAdded.current = true;
        };
        document.head.appendChild(script);
    } else {
        createWidget();
    }

  }, [theme]); // Re-run effect when theme changes

  return (
    <div className="tradingview-widget-container h-full w-full">
      <div 
        id={`tradingview_widget_${Math.random().toString(36).substr(2, 9)}`} 
        ref={containerRef} 
        className="h-full w-full"
      />
    </div>
  );
}

export default memo(TradingViewWidgetComponent);