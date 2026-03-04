
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Theme } from '../types';

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    resolvedTheme: 'light' | 'dark'; // The actual visual theme currently applied
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [theme, setThemeState] = useState<Theme>(() => {
        try {
            const saved = window.localStorage.getItem('ui_theme_preference');
            // Validating saved theme to avoid invalid states
            if (saved === 'light' || saved === 'dark' || saved === 'dim' || saved === 'system') {
                return saved;
            }
            return 'system';
        } catch {
            return 'system';
        }
    });

    const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

    useEffect(() => {
        const root = document.documentElement;
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const applyTheme = () => {
            const systemDark = mediaQuery.matches;
            let effectiveTheme = theme;

            if (theme === 'system') {
                effectiveTheme = systemDark ? 'dark' : 'light';
            }

            // Remove all theme classes
            root.classList.remove('dark', 'light', 'dim', 'theme-dark', 'theme-light', 'theme-dim');

            if (effectiveTheme === 'dark') {
                root.classList.add('dark', 'theme-dark');
                root.style.colorScheme = 'dark';
                setResolvedTheme('dark');
            } else if (effectiveTheme === 'dim') {
                // dim is a dark variant — both .dark and .dim so Tailwind dark: utilities work
                root.classList.add('dark', 'dim', 'theme-dim');
                root.style.colorScheme = 'dark';
                setResolvedTheme('dark');
            } else {
                root.classList.add('light', 'theme-light');
                root.style.colorScheme = 'light';
                setResolvedTheme('light');
            }
        };

        applyTheme();
        
        // Persist
        window.localStorage.setItem('ui_theme_preference', theme);

        const listener = () => applyTheme();
        mediaQuery.addEventListener('change', listener);
        
        return () => mediaQuery.removeEventListener('change', listener);
    }, [theme]);

    return (
        <ThemeContext.Provider value={{ theme, setTheme: setThemeState, resolvedTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
