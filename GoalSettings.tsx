
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { UserProfile, Account } from '../../types';

interface UserProfileSettingsProps {
    account: Account;
    onUpdateAccount: (account: Account) => void;
    currentUser: UserProfile;
}

const UserProfileSettings: React.FC<UserProfileSettingsProps> = ({ account, onUpdateAccount, currentUser }) => {
    const inputClasses = "w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-500";
    const labelClasses = "block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1";
    
    // State for searchable timezone dropdown
    const [timeZoneSearch, setTimeZoneSearch] = useState('');
    const [isTimeZoneDropdownOpen, setIsTimeZoneDropdownOpen] = useState(false);
    const timeZoneRef = useRef<HTMLDivElement>(null);

    // Generate a list of time zones supported by the browser's Intl API
    const timeZoneNames = useMemo(() => (Intl as any).supportedValuesOf('timeZone'), []);

    const filteredTimeZones = useMemo(() => {
        if (!timeZoneSearch) {
            return timeZoneNames;
        }
        return timeZoneNames.filter((tz: string) => 
            tz.toLowerCase().replace(/_/g, ' ').includes(timeZoneSearch.toLowerCase())
        );
    }, [timeZoneSearch, timeZoneNames]);

    // Effect to close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (timeZoneRef.current && !timeZoneRef.current.contains(event.target as Node)) {
                setIsTimeZoneDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);
    
    const handleTimeZoneSelect = (tz: string) => {
        onUpdateAccount({ ...account, timeZone: tz });
        setTimeZoneSearch(''); // Clear search after selection
        setIsTimeZoneDropdownOpen(false);
    };

    const currencies = [
        { code: 'USD', symbol: '$' },
        { code: 'EUR', symbol: '€' },
        { code: 'GBP', symbol: '£' },
        { code: 'NGN', symbol: '₦' },
        { code: 'JPY', symbol: '¥' },
        { code: 'CAD', symbol: 'C$' },
        { code: 'AUD', symbol: 'A$' },
        { code: 'CHF', symbol: 'Fr' },
        { code: 'NZD', symbol: 'NZ$' },
        { code: 'ZAR', symbol: 'R' },
        { code: 'INR', symbol: '₹' },
        { code: 'BRL', symbol: 'R$' },
        { code: 'HKD', symbol: 'HK$' },
        { code: 'SGD', symbol: 'S$' },
        { code: 'MXN', symbol: 'Mex$' },
    ].sort((a, b) => a.code.localeCompare(b.code));

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">User Profile & Account</h2>
            <div className="p-6 border rounded-lg bg-gray-50/50 dark:bg-gray-900/20 dark:border-gray-700 space-y-4">
                 <div>
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Account Details</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                        Logged in as <span className="font-medium">{currentUser.name}</span>.
                    </p>
                </div>
                <div>
                    <label htmlFor="accountName" className={labelClasses}>Account Name</label>
                    <input
                        id="accountName"
                        type="text"
                        value={account.name}
                        onChange={(e) => onUpdateAccount({ ...account, name: e.target.value })}
                        className={inputClasses}
                        placeholder="e.g., My Trading Account"
                    />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="accountSize" className={labelClasses}>Account Balance</label>
                        <input
                            id="accountSize"
                            type="number"
                            value={account.size}
                            onChange={(e) => onUpdateAccount({ ...account, size: parseFloat(e.target.value) || 0 })}
                            className={inputClasses}
                            placeholder="e.g., 25000"
                        />
                    </div>
                    <div>
                        <label htmlFor="currency" className={labelClasses}>Display Currency</label>
                        <select
                            id="currency"
                            value={account.currency}
                            onChange={(e) => onUpdateAccount({ ...account, currency: e.target.value })}
                            className={inputClasses}
                        >
                            {currencies.map(c => (
                                <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
                            ))}
                        </select>
                    </div>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    These values are used to calculate performance metrics and format P&L displays throughout the journal.
                </p>
                 <div>
                    <label htmlFor="timeZone" className={labelClasses}>Time Zone</label>
                    <div className="relative" ref={timeZoneRef}>
                        <input
                            id="timeZone"
                            type="text"
                            className={inputClasses}
                            value={isTimeZoneDropdownOpen ? timeZoneSearch : (account.timeZone || 'Browser Default')}
                            onChange={(e) => setTimeZoneSearch(e.target.value)}
                            onFocus={() => {
                                setTimeZoneSearch(''); // Clear current value to start searching
                                setIsTimeZoneDropdownOpen(true);
                            }}
                            placeholder="Search for a time zone..."
                        />
                        {isTimeZoneDropdownOpen && (
                            <ul className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                {filteredTimeZones.length > 0 ? (
                                    filteredTimeZones.map((tz: string) => (
                                        <li
                                            key={tz}
                                            className="px-3 py-2 text-sm text-gray-800 dark:text-gray-200 hover:bg-accent-100 dark:hover:bg-accent-700/30 cursor-pointer"
                                            onMouseDown={(e) => { // Use onMouseDown to fire before input's onBlur
                                                e.preventDefault();
                                                handleTimeZoneSelect(tz);
                                            }}
                                        >
                                            {tz.replace(/_/g, ' ')}
                                        </li>
                                    ))
                                ) : (
                                    <li className="px-3 py-2 text-sm text-gray-500">No time zones found.</li>
                                )}
                            </ul>
                        )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        All dates and times in the journal will be displayed in this time zone.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default UserProfileSettings;
