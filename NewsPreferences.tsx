
import React, { useState, useEffect } from 'react';
import { ShortcutDef, DEFAULT_APP_SHORTCUTS } from '../../utils/shortcuts';

interface KeyboardShortcutsSettingsProps {
    shortcuts: ShortcutDef[];
    setShortcuts: (shortcuts: ShortcutDef[]) => void;
}

const KeyboardShortcutsSettings: React.FC<KeyboardShortcutsSettingsProps> = ({ shortcuts, setShortcuts }) => {
    const [recordingId, setRecordingId] = useState<string | null>(null);
    
    // Group by category
    const categories = ['Navigation', 'Actions', 'View', 'Data'];

    const handleReset = () => {
        if(window.confirm('Reset all shortcuts to default?')) {
            setShortcuts(DEFAULT_APP_SHORTCUTS);
        }
    };

    // Key Recording Logic
    useEffect(() => {
        if (!recordingId) return;

        const handleRecordKeyDown = (e: KeyboardEvent) => {
            e.preventDefault();
            e.stopPropagation();

            const keys: string[] = [];
            if (e.ctrlKey || e.metaKey) keys.push('Ctrl');
            if (e.shiftKey) keys.push('Shift');
            if (e.altKey) keys.push('Alt');

            // Don't record if only modifiers are pressed
            if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;

            // Handle special keys
            let key = e.key;
            if (key === ' ') key = 'Space';
            if (key.length === 1) key = key.toUpperCase();
            
            keys.push(key);

            // Update state
            const newKeys = keys;
            setShortcuts(shortcuts.map(s => s.id === recordingId ? { ...s, keys: newKeys } : s));
            setRecordingId(null);
        };

        window.addEventListener('keydown', handleRecordKeyDown);
        return () => window.removeEventListener('keydown', handleRecordKeyDown);
    }, [recordingId, shortcuts, setShortcuts]);

    const KeyCap: React.FC<{ k: string }> = ({ k }) => (
        <span className="inline-flex items-center justify-center min-w-[24px] px-2 py-1 mx-0.5 text-xs font-bold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 border-b-2 border-gray-300 dark:border-gray-900 rounded-md font-mono shadow-sm">
            {k}
        </span>
    );

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Keyboard Shortcuts</h2>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Customize your workflow. Click any shortcut to record a new key combination.
                    </p>
                </div>
                <button onClick={handleReset} className="text-sm font-bold text-red-500 hover:text-red-700 border border-red-200 dark:border-red-900/30 px-3 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors">
                    Reset Defaults
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {categories.map(cat => {
                    const categoryShortcuts = shortcuts.filter(s => s.category === cat);
                    if (categoryShortcuts.length === 0) return null;

                    return (
                        <div key={cat} className="p-6 border rounded-lg bg-gray-50/50 dark:bg-gray-900/20 dark:border-gray-700">
                            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">
                                {cat}
                            </h3>
                            <div className="space-y-3">
                                {categoryShortcuts.map((s: ShortcutDef) => {
                                    const isRecording = recordingId === s.id;
                                    return (
                                        <div 
                                            key={s.id} 
                                            className={`flex justify-between items-center p-2 rounded-lg transition-colors cursor-pointer ${isRecording ? 'bg-accent-100 dark:bg-accent-900/30 border border-accent-500 ring-2 ring-accent-500/20' : 'hover:bg-white dark:hover:bg-gray-800'}`}
                                            onClick={() => setRecordingId(s.id)}
                                        >
                                            <span className="text-sm text-gray-600 dark:text-gray-300 font-medium">
                                                {s.description}
                                            </span>
                                            <div className="flex items-center">
                                                {isRecording ? (
                                                    <span className="text-xs font-bold text-accent-600 animate-pulse">Press keys...</span>
                                                ) : (
                                                    s.keys.map((k, i) => (
                                                        <React.Fragment key={i}>
                                                            <KeyCap k={k} />
                                                            {i < s.keys.length - 1 && <span className="text-gray-400 text-xs mx-1">+</span>}
                                                        </React.Fragment>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
            
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-lg flex gap-3 items-center">
                <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-full text-blue-600 dark:text-blue-300">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <p className="text-sm text-blue-800 dark:text-blue-200">
                    Shortcuts are disabled while typing in input fields.
                </p>
            </div>
        </div>
    );
};

export default KeyboardShortcutsSettings;
