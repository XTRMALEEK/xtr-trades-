import React from 'react';
import { TradeFilters, TradeDirection, AssetType } from '../types';

interface TradeHistoryFiltersProps {
    filters: TradeFilters;
    onFilterChange: (filters: TradeFilters) => void;
}

const TradeHistoryFilters: React.FC<TradeHistoryFiltersProps> = ({ filters, onFilterChange }) => {
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        onFilterChange({
            ...filters,
            [name]: value === 'all' ? undefined : value,
        });
    };
    
    const inputClasses = "w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-500";
    const labelClasses = "block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1";

    return (
        <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 mb-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                    <label htmlFor="ticker-filter" className={labelClasses}>Ticker</label>
                    <input
                        id="ticker-filter"
                        name="ticker"
                        type="text"
                        placeholder="e.g., AAPL"
                        value={filters.ticker || ''}
                        onChange={handleInputChange}
                        className={inputClasses}
                    />
                </div>
                <div>
                    <label htmlFor="direction-filter" className={labelClasses}>Direction</label>
                    <select
                        id="direction-filter"
                        name="direction"
                        value={filters.direction || 'all'}
                        onChange={handleInputChange}
                        className={inputClasses}
                    >
                        <option value="all">All Directions</option>
                        {Object.values(TradeDirection).map(dir => (
                            <option key={dir} value={dir}>{dir}</option>
                        ))}
                    </select>
                </div>
                 <div>
                    <label htmlFor="assetType-filter" className={labelClasses}>Asset Type</label>
                    <select
                        id="assetType-filter"
                        name="assetType"
                        value={filters.assetType || 'all'}
                        onChange={handleInputChange}
                        className={inputClasses}
                    >
                        <option value="all">All Assets</option>
                        {Object.values(AssetType).map(type => (
                            <option key={type} value={type}>{type}</option>
                        ))}
                    </select>
                </div>
                 <div>
                    <label htmlFor="outcome-filter" className={labelClasses}>Outcome</label>
                    <select
                        id="outcome-filter"
                        name="outcome"
                        value={filters.outcome || 'all'}
                        onChange={handleInputChange}
                        className={inputClasses}
                    >
                        <option value="all">All Outcomes</option>
                        <option value="win">Win</option>
                        <option value="loss">Loss</option>
                    </select>
                </div>
            </div>
        </div>
    );
};

export default TradeHistoryFilters;