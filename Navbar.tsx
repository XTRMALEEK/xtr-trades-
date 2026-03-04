
import React, { useState, useEffect, useLayoutEffect } from 'react';

interface WalkthroughProps {
    onNavigate: (page: any) => void;
    onComplete: () => void;
    onSkip: () => void;
    onStepChange?: (stepIndex: number, totalSteps: number) => void;
}

const STEPS = [
    {
        title: "XTR TRADES Terminal",
        description: "Welcome to your professional trading command center. This tutorial will show you around the mobile interface.",
        page: 'dashboard',
        position: 'center',
        targetId: null
    },
    {
        title: "Global Navigation",
        description: "Tap the Menu icon (≡) in the top-left or top-right to access all sections: Dashboard, Journal, Playbook, and Tools.",
        page: 'dashboard',
        position: 'top',
        targetId: 'mobile-menu-toggle' // or 'desktop-nav' for larger screens logic
    },
    {
        title: "The Dashboard",
        description: "Your home screen. View your Equity Curve, Win Rate, and key stats here. Scroll down for the calendar view.",
        page: 'dashboard',
        position: 'bottom',
        targetId: 'dashboard-stats'
    },
    {
        title: "Log a Trade",
        description: "Tap the '+ Log Trade' button in the header to quickly record a position or upload a screenshot.",
        page: 'dashboard',
        position: 'top',
        targetId: 'log-trade-btn'
    },
    {
        title: "The Trade Channel",
        description: "Navigate to 'Journal' to view your feed. This is your trade channel where you can review daily performance notes.",
        page: 'daily_journal',
        position: 'bottom',
        targetId: 'nav-item-daily_journal'
    },
    {
        title: "Playbook Strategies",
        description: "Define your edge in the Playbook. Create strategies with specific rules for Entry, Exit, and Risk.",
        page: 'playbook',
        position: 'bottom',
        targetId: 'nav-item-playbook'
    },
    {
        title: "Execution Checklist",
        description: "Use the Checklist before every trade. Enforce discipline by verifying your setup rules.",
        page: 'checklist',
        position: 'bottom',
        targetId: 'nav-item-checklist'
    },
    {
        title: "Economic News",
        description: "Check the News tab for high-impact events. Filter by currency to see what affects your pairs.",
        page: 'news',
        position: 'bottom',
        targetId: 'nav-item-news'
    },
    {
        title: "Tools & Calculators",
        description: "Access Position Size, P/L, and Risk calculators instantly in the Tools section.",
        page: 'calculator',
        position: 'bottom',
        targetId: 'nav-item-calculator'
    },
    {
        title: "Settings & Data",
        description: "Configure your profile, theme, and backup your data in Settings.",
        page: 'settings',
        position: 'bottom',
        targetId: 'nav-item-settings'
    },
    {
        title: "Ready to Trade",
        description: "You're all set. Consistency is key. Start by logging your first trade now.",
        page: 'dashboard',
        position: 'center',
        targetId: null
    }
];

const Walkthrough: React.FC<WalkthroughProps> = ({ onNavigate, onComplete, onSkip, onStepChange }) => {
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [highlightStyle, setHighlightStyle] = useState<React.CSSProperties | null>(null);
    const step = STEPS[currentStepIndex];
    const isLastStep = currentStepIndex === STEPS.length - 1;

    useEffect(() => {
        onNavigate(step.page);
        if (onStepChange) {
            onStepChange(currentStepIndex, STEPS.length);
        }
    }, [currentStepIndex, onNavigate, step.page, onStepChange]);

    // Highlighter Logic
    useLayoutEffect(() => {
        const updateHighlight = () => {
            if (!step.targetId) {
                setHighlightStyle(null);
                return;
            }

            const element = document.getElementById(step.targetId);
            if (element) {
                const rect = element.getBoundingClientRect();
                setHighlightStyle({
                    top: rect.top - 8,
                    left: rect.left - 8,
                    width: rect.width + 16,
                    height: rect.height + 16,
                    position: 'fixed',
                    zIndex: 105, // Above backdrop (100)
                });
            } else {
                setHighlightStyle(null);
            }
        };

        // Delay to allow for DOM updates/animations (e.g. menu opening)
        const timeout = setTimeout(updateHighlight, 300);
        window.addEventListener('resize', updateHighlight);
        
        return () => {
            clearTimeout(timeout);
            window.removeEventListener('resize', updateHighlight);
        };
    }, [step.targetId, currentStepIndex]); // Re-run on step change

    const handleNext = () => {
        if (isLastStep) {
            onComplete();
        } else {
            setCurrentStepIndex(prev => prev + 1);
        }
    };

    const handleBack = () => {
        if (currentStepIndex > 0) {
            setCurrentStepIndex(prev => prev - 1);
        }
    };

    const getPositionClasses = (pos: string) => {
        // Mobile-first responsive positioning
        switch(pos) {
            case 'center': 
                return "top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2";
            case 'top': 
                return "top-32 left-1/2 transform -translate-x-1/2 md:top-32 md:right-12 md:left-auto md:transform-none";
            case 'bottom': 
                return "bottom-12 left-1/2 transform -translate-x-1/2 md:bottom-12 md:right-12 md:left-auto md:transform-none";
            default: 
                return "bottom-12 left-1/2 transform -translate-x-1/2";
        }
    };

    const positionClasses = getPositionClasses(step.position);
    
    // Only show the global backdrop if we are NOT highlighting a specific element.
    // When highlighting, the shadow of the highlighter provides the dimming effect, 
    // ensuring the target element itself remains clear (no overlay/blur on top of it).
    const showGlobalBackdrop = !highlightStyle;

    return (
        <div className="fixed inset-0 z-[100] pointer-events-none">
            {/* Backdrop: Only shown for non-highlight steps to prevent double-layering/blurring issues */}
            {showGlobalBackdrop && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto transition-opacity duration-500" />
            )}

            {/* Dynamic Highlighter Box */}
            {highlightStyle && (
                <div 
                    className="absolute border-2 border-accent-400 rounded-xl box-content pointer-events-none transition-all duration-300 ease-out"
                    style={{
                        ...highlightStyle,
                        // Create a massive shadow to dim everything OUTSIDE the box. 
                        // The box itself (the hole) remains transparent, revealing the underlying element clearly.
                        boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.6), 0 0 20px rgba(99, 102, 241, 0.5)' 
                    }}
                />
            )}

            <div className={`absolute pointer-events-auto w-[90%] max-w-md p-1 transition-all duration-500 ease-in-out z-[110] ${positionClasses}`}>
                <div className="glass bg-white/90 dark:bg-gray-900/90 border border-white/20 dark:border-white/10 shadow-2xl backdrop-blur-xl p-6 rounded-2xl relative overflow-hidden group">
                    
                    {/* Decorative Background */}
                    <div className="absolute -top-20 -right-20 w-40 h-40 bg-accent-500/20 rounded-full blur-[50px] group-hover:bg-accent-500/30 transition-all duration-700"></div>
                    
                    {/* Header */}
                    <div className="flex justify-between items-start mb-4 relative z-10">
                        <div className="flex items-center gap-3">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-accent-600 text-white text-sm font-bold shadow-lg ring-2 ring-white/20">
                                {currentStepIndex + 1}
                            </span>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                                {step.title}
                            </h3>
                        </div>
                        <button 
                            onClick={onSkip}
                            className="text-xs font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white transition-colors px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5"
                        >
                            Skip
                        </button>
                    </div>

                    {/* Content */}
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-8 leading-relaxed relative z-10 min-h-[60px]">
                        {step.description}
                    </p>

                    {/* Progress Bar */}
                    <div className="w-full bg-gray-200 dark:bg-gray-700 h-1 rounded-full mb-6 overflow-hidden">
                        <div 
                            className="bg-accent-600 h-full rounded-full transition-all duration-300 ease-out shadow-[0_0_10px_rgba(var(--accent-500),0.5)]"
                            style={{ width: `${((currentStepIndex + 1) / STEPS.length) * 100}%` }}
                        ></div>
                    </div>

                    {/* Controls */}
                    <div className="flex justify-between items-center relative z-10">
                        <button 
                            onClick={handleBack}
                            disabled={currentStepIndex === 0}
                            className={`text-sm font-bold px-4 py-2 rounded-lg transition-colors ${currentStepIndex === 0 ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed' : 'text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10'}`}
                        >
                            Back
                        </button>
                        <button 
                            onClick={handleNext}
                            className="bg-accent-600 hover:bg-accent-700 text-white text-sm font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-accent-500/30 hover:shadow-accent-500/50 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
                        >
                            {isLastStep ? "Let's Go!" : "Next Step"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Walkthrough;
