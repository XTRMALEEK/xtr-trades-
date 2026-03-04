import React, { useState, useRef } from 'react';
import { Trade } from '../types';
import { parseTradesFromCsv, parseTradesFromHtml } from '../utils/aiUtils';

interface TradeImporterProps {
  onImport: (trades: Omit<Trade, 'id'>[]) => void;
}

const TradeImporter: React.FC<TradeImporterProps> = ({ onImport }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setIsLoading(true);
      setError(null);

      const reader = new FileReader();
      reader.onload = async (e) => {
          try {
              const content = e.target?.result as string;
              if (!content) throw new Error("Could not read file content.");

              let trades: Omit<Trade, 'id'>[] = [];
              if (file.type === 'text/csv') {
                  trades = await parseTradesFromCsv(content);
              } else if (file.type === 'text/html') {
                  trades = await parseTradesFromHtml(content);
              } else {
                   throw new Error("Unsupported file type. Please upload a CSV or HTML file.");
              }

              if (trades.length > 0) {
                  onImport(trades);
              } else {
                  setError("No valid trades were found in the file.");
              }
          } catch (err) {
              const message = err instanceof Error ? err.message : "An unknown error occurred during import.";
              setError(message);
          } finally {
              setIsLoading(false);
          }
      };
      reader.onerror = () => {
          setError("Failed to read the file.");
          setIsLoading(false);
      };
      reader.readAsText(file);
      
      event.target.value = ''; // Reset file input
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-full">
      <h2 className="text-xl font-bold mb-2 text-gray-900 dark:text-gray-100">AI-Powered Import</h2>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Upload a CSV or HTML file and the AI will automatically log your trades.</p>
      
       <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv,.html"
            className="hidden"
            aria-hidden="true"
        />
      <button 
        onClick={() => fileInputRef.current?.click()}
        disabled={isLoading}
        className="w-full bg-accent-600 hover:bg-accent-700 text-white font-bold py-3 px-4 rounded-md transition duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-wait"
        title="Import from CSV or HTML"
      >
        {isLoading ? 'Processing...' : 'Import Trades'}
      </button>
      {error && <p className="text-xs text-red-500 text-center mt-2">{error}</p>}
    </div>
  );
};

export default TradeImporter;