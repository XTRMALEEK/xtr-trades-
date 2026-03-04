
import React from 'react';
import { AccentColor, Theme, Account } from '../../types';

interface DashboardPreferencesProps {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    accentColor: AccentColor;
    setAccentColor: (color: AccentColor) => void;
    colorThemes: Record<AccentColor, Record<number, string>>;
    account: Account;
    onUpdateAccount: (account: Account) => void;
}

const ThemeOption: React.FC<{
    value: Theme;
    current: Theme;
    onClick: (value: Theme) => void;
    label: string;
}> = ({ value, current, onClick, label }) => (
    <button
        onClick={() => onClick(value)}
        className={`flex-1 py-4 px-6 text-sm font-bold uppercase tracking-widest rounded-2xl transition-all duration-300 ${
            current === value
                ? 'bg-accent-600 text-white shadow-lg shadow-accent-500/30'
                : 'glass-button hover:bg-white/10 dark:hover:bg-white/5'
        }`}
        aria-pressed={current === value}
    >
        {label}
    </button>
);

const RadioGroup: React.FC<{
    title: string;
    description: string;
    options: { value: string; label: string }[];
    currentValue: string;
    onChange: (val: any) => void;
}> = ({ title, description, options, currentValue, onChange }) => (
    <div className="glass-panel p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 uppercase tracking-wide">{title}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 font-medium">{description}</p>
        <div className="flex gap-4">
            {options.map((option) => (
                <label key={option.value} className="flex items-center gap-3 cursor-pointer group">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${currentValue === option.value ? 'border-accent-500' : 'border-gray-400 dark:border-gray-600'}`}>
                        {currentValue === option.value && <div className="w-2.5 h-2.5 rounded-full bg-accent-500"></div>}
                    </div>
                    <input 
                        type="radio" 
                        name={title.replace(/\s/g, '')}
                        checked={currentValue === option.value} 
                        onChange={() => onChange(option.value)}
                        className="hidden"
                    />
                    <span className={`text-sm font-bold transition-colors ${currentValue === option.value ? 'text-accent-500' : 'text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white'}`}>{option.label}</span>
                </label>
            ))}
        </div>
    </div>
);


const DashboardPreferences: React.FC<DashboardPreferencesProps> = ({ theme, setTheme, accentColor, setAccentColor, colorThemes, account, onUpdateAccount }) => {
    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-black text-gray-900 dark:text-white uppercase tracking-tighter">Appearance</h2>
            
            <div className="glass-panel p-6">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 uppercase tracking-wide">Interface Theme</h3>
                 <div className="flex flex-col sm:flex-row items-center gap-4">
                    <ThemeOption value="light" current={theme} onClick={setTheme} label="Light" />
                    <ThemeOption value="dark" current={theme} onClick={setTheme} label="Dark" />
                    <ThemeOption value="system" current={theme} onClick={setTheme} label="System" />
                </div>
            </div>

            <div className="glass-panel p-6">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 uppercase tracking-wide">Accent Color</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {(Object.keys(colorThemes) as AccentColor[]).map(color => (
                        <button
                            key={color}
                            onClick={() => setAccentColor(color)}
                            className={`h-14 w-full rounded-2xl capitalize text-sm font-bold flex items-center justify-center transition-all shadow-md ${accentColor === color ? 'ring-4 ring-offset-2 ring-offset-transparent ring-white/20 scale-105' : 'opacity-80 hover:opacity-100 hover:scale-105'}`}
                            style={{ 
                                backgroundColor: colorThemes[color][500], 
                                color: 'white', 
                                boxShadow: accentColor === color ? `0 0 20px ${colorThemes[color][500]}66` : 'none'
                            } as React.CSSProperties}
                        >
                            {color}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <RadioGroup 
                    title="Privacy Mode"
                    description="Hide balance on login?"
                    currentValue={account.privacyMode || 'visible'}
                    onChange={(val) => onUpdateAccount({ ...account, privacyMode: val })}
                    options={[
                        { value: 'visible', label: 'Visible' },
                        { value: 'hidden', label: 'Hidden' },
                    ]}
                />

                <RadioGroup 
                    title="Privacy Style"
                    description="Hidden data visual style"
                    currentValue={account.privacyStyle || 'blur'}
                    onChange={(val) => onUpdateAccount({ ...account, privacyStyle: val })}
                    options={[
                        { value: 'blur', label: 'Blur' },
                        { value: 'mask', label: 'Mask (****)' },
                    ]}
                />
            </div>

            <RadioGroup 
                title="Equity Chart"
                description="Visual style for performance graphs"
                currentValue={account.dashboardChartStyle || 'block'}
                onChange={(val) => onUpdateAccount({ ...account, dashboardChartStyle: val })}
                options={[
                    { value: 'block', label: 'Area (Filled)' },
                    { value: 'hash', label: 'Line (Clean)' },
                ]}
            />
        </div>
    );
};

export default DashboardPreferences;
