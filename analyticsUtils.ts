
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Trade } from '../types';

const getAiClient = (): GoogleGenAI => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new Error("API Key not configured. Please set the API_KEY environment variable to use AI features.");
    }
    return new GoogleGenAI({ apiKey });
};


// This function will be called from the TradeEntryForm
export const parseTradeScreenshot = async (base64Image: string, mimeType: string): Promise<Partial<Omit<Trade, 'id'> & { netPnl: number }>> => {
    const ai = getAiClient();
    
    const prompt = `
        Analyze this trading platform screenshot and extract the details for the executed trade. Return a single JSON object with the extracted information.

        **JSON Object Structure & Instructions:**
        - "ticker": string (e.g., "AAPL", "EURUSD"). Required.
        - "direction": string ("Long" or "Short"). Infer from "BUY", "SELL", or position direction indicators. Required.
        - "entryPrice": number. Required.
        - "exitPrice": number. Optional, if visible and P/L is NOT visible.
        - "quantity": number (e.g., shares, contracts, lots). Required.
        - "netPnl": number. Optional, extract the final Profit/Loss value if it is explicitly shown.
        - "entryDate": string (ISO 8601 format, e.g., "2023-10-27T14:30:00.000Z"). Extract the full date and time if possible. If only time is visible, assume today's date.
        - "exitDate": string (ISO 8601 format). Optional.
        - "stopLoss": number. Optional, if visible on the chart or in order details.
        - "takeProfit": number. Optional, if visible.
        - "assetType": string (Infer from the ticker or platform context. e.g., "Stock", "Forex", "Crypto", "Option", "Future").
        - "status": string (If both entry and exit are visible, it's "Closed", otherwise default to "Open").

        **CRITICAL INSTRUCTIONS:**
        1.  **Prioritize P/L:** If a Profit/Loss value (P/L, Profit, etc.) is clearly visible in the image, extract it as the \`netPnl\` field.
        2.  **P/L over Exit Price:** If you successfully extract a \`netPnl\` value, **DO NOT** extract an \`exitPrice\`. The application will calculate the correct \`exitPrice\` based on the profit you provide. This is the preferred behavior. If no P/L is visible, then you can extract the \`exitPrice\`.
        3.  **Precision:** Be precise. Only extract data that is clearly visible in the image. Do not invent or guess values.
        4.  **Required Fields:** If a value is not present in the image, omit the key from the JSON object. The only required fields are ticker, direction, entryPrice, and quantity.
        5.  **Output Format:** The output MUST be a single, raw JSON object. Do not include any other text, explanations, or markdown formatting like \`\`\`json.
    `;

    const imagePart = {
        inlineData: {
            data: base64Image,
            mimeType: mimeType,
        },
    };

    const textPart = {
        text: prompt,
    };

    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [imagePart, textPart] },
        });

        let jsonText = response.text.trim();
        if (jsonText.startsWith('```json')) {
            jsonText = jsonText.substring(7, jsonText.length - 3).trim();
        } else if (jsonText.startsWith('```')) {
            jsonText = jsonText.substring(3, jsonText.length - 3).trim();
        }
        
        const parsedTrade = JSON.parse(jsonText);

        if (typeof parsedTrade !== 'object' || parsedTrade === null || Array.isArray(parsedTrade)) {
            throw new Error("AI did not return a valid JSON object.");
        }
        
        return parsedTrade;

    } catch (error) {
        console.error("AI Screenshot Parsing Error:", error);
        throw new Error("The AI failed to analyze the screenshot. Please ensure the image is clear and shows trade details.");
    }
};


export const parseTradesFromCsv = async (csvContent: string): Promise<(Omit<Trade, 'id'> & { netPnl?: number })[]> => {
    const ai = getAiClient();

    const prompt = `
        Analyze the following CSV content which represents a list of financial trades. Convert this data into a JSON array of trade objects.

        **CSV Content:**
        \`\`\`csv
        ${csvContent}
        \`\`\`

        **JSON Object Structure & Instructions:**
        Each object in the array must conform to the following structure. Infer the values from the CSV columns.
        - "ticker": string (e.g., "AAPL", "EUR/USD").
        - "direction": string ("Long" or "Short").
        - "entryPrice": number.
        - "exitPrice": number. IMPORTANT: Only extract this if "netPnl" is NOT available.
        - "quantity": number (e.g., shares, contracts, lots).
        - "commission": number (defaults to 0 if not present).
        - "entryDate": string (ISO 8601 format, e.g., "2023-10-27T14:30:00.000Z"). Convert any date/time format found in the CSV.
        - "exitDate": string (ISO 8601 format).
        - "assetType": string (Infer from ticker. e.g., "Stock", "Forex", "Crypto").
        - "status": string ("Closed" if exit date/price is present, otherwise "Open").
        - "strategy": string (If a strategy/comment column exists, use it. Otherwise, default to "Imported").
        - "notes": string (Use any available comment or notes column).
        - "netPnl": number. Extract the final Profit/Loss value if it is explicitly shown.
        
        **CRITICAL INSTRUCTIONS:**
        1.  **Prioritize P/L:** If a Profit/Loss value (P/L, Profit, etc.) is clearly visible, extract it as the \`netPnl\` field.
        2.  **P/L over Exit Price:** If you successfully extract a \`netPnl\` value, **DO NOT** extract an \`exitPrice\`. The application will calculate the correct \`exitPrice\` based on the profit you provide.
        3.  **Analyze Headers:** intelligently map the CSV columns to the JSON fields, even if the names aren't exact matches (e.g., 'Symbol' -> 'ticker', 'Open Time' -> 'entryDate').
        4.  **Handle Various Formats:** Dates can be in various formats (e.g., "MM/DD/YYYY HH:mm", "YYYY.MM.DD HH:mm:ss"). Correctly parse them into ISO 8601 strings.
        5.  **Clean Data:** Remove currency symbols ($), commas in numbers, and other non-numeric characters from price and quantity fields.
        6.  **Output Format:** The output MUST be a single, raw JSON array. Do not include any other text, explanations, or markdown formatting like \`\`\`json.
        7.  **Empty Array for Failure:** If the CSV is empty or cannot be parsed, return an empty array \`[]\`.
    `;
    
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [{ text: prompt }] },
        });

        let jsonText = response.text.trim();
        if (jsonText.startsWith('```json')) {
            jsonText = jsonText.substring(7, jsonText.length - 3).trim();
        } else if (jsonText.startsWith('```')) {
            jsonText = jsonText.substring(3, jsonText.length - 3).trim();
        }

        const parsedTrades = JSON.parse(jsonText);

        if (!Array.isArray(parsedTrades)) {
            throw new Error("AI did not return a valid JSON array.");
        }

        return parsedTrades;

    } catch (error) {
        console.error("AI CSV Parsing Error:", error);
        throw new Error("The AI failed to analyze the CSV file. Please ensure it is well-formed.");
    }
};

export const parseTradesFromHtml = async (htmlContent: string): Promise<(Omit<Trade, 'id'> & { netPnl?: number })[]> => {
    const ai = getAiClient();

    const prompt = `
        Analyze the following HTML content which represents a list of financial trades, likely from a broker's account statement. Convert this data into a JSON array of trade objects.

        **HTML Content:**
        \`\`\`html
        ${htmlContent}
        \`\`\`

        **JSON Object Structure & Instructions:**
        Each object in the array must conform to the following structure. Infer values from the HTML table cells (<td>) or other relevant tags. Fill out as many fields as possible.
        - "ticker": string (e.g., "AAPL", "EUR/USD").
        - "direction": string ("Long" or "Short"). Look for terms like "BUY", "SELL".
        - "entryPrice": number.
        - "exitPrice": number. IMPORTANT: Only extract this if "netPnl" is NOT available.
        - "quantity": number (e.g., shares, contracts, lots).
        - "commission": number (defaults to 0 if not present).
        - "entryDate": string (ISO 8601 format, e.g., "2023-10-27T14:30:00.000Z"). Convert any date/time format found in the HTML.
        - "exitDate": string (ISO 8601 format).
        - "assetType": string (Infer from ticker. e.g., "Stock", "Forex", "Crypto").
        - "status": string ("Closed" if exit date/price is present, otherwise "Open").
        - "strategy": string (If a strategy/comment column exists, use it. Otherwise, default to "Imported").
        - "notes": string (Use any available comment or notes column).
        - "netPnl": number. Extract the final Profit/Loss value if it is explicitly shown.
        - "stopLoss": number. Optional, if a stop loss level is mentioned.
        - "takeProfit": number. Optional, if a take profit level is mentioned.
        - "tradeSetup": string. Optional, if a setup description is provided.
        - "tags": string. Optional, comma-separated tags if mentioned.
        
        **CRITICAL INSTRUCTIONS:**
        1.  **Prioritize P/L:** If a Profit/Loss value (P/L, Profit, etc.) is clearly visible in the HTML, extract it as the \`netPnl\` field.
        2.  **P/L over Exit Price:** If you successfully extract a \`netPnl\` value, **DO NOT** extract an \`exitPrice\`. The application will calculate the correct \`exitPrice\` based on the profit you provide. This is the preferred behavior. If no P/L is visible, then you can extract the \`exitPrice\`.
        3.  **Analyze Structure:** Intelligently map the HTML table columns (<th>, <td>) to the JSON fields. The data is likely inside a <table> element.
        4.  **Clean Data:** Remove currency symbols ($), commas in numbers, and other non-numeric characters from price and quantity fields. Clean HTML tags from the data.
        5.  **Output Format:** The output MUST be a single, raw JSON array. Do not include any other text, explanations, or markdown formatting like \`\`\`json.
        6.  **Empty Array for Failure:** If the HTML is empty or cannot be parsed, return an empty array \`[]\`.
    `;
    
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [{ text: prompt }] },
        });

        let jsonText = response.text.trim();
        if (jsonText.startsWith('```json')) {
            jsonText = jsonText.substring(7, jsonText.length - 3).trim();
        } else if (jsonText.startsWith('```')) {
            jsonText = jsonText.substring(3, jsonText.length - 3).trim();
        }

        const parsedTrades = JSON.parse(jsonText);

        if (!Array.isArray(parsedTrades)) {
            throw new Error("AI did not return a valid JSON array.");
        }

        return parsedTrades;

    } catch (error) {
        console.error("AI HTML Parsing Error:", error);
        throw new Error("The AI failed to analyze the HTML file. Please ensure it contains a valid trade history table.");
    }
};

export const fetchCurrentPrice = async (instrument: string): Promise<string> => {
    const ai = getAiClient();
    const prompt = `What is the current market price for ${instrument}? Provide only the numerical value, nothing else. For example: 1.07582`;
    
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [{ text: prompt }] },
        });

        const priceText = response.text.trim().replace(/[^0-9.]/g, ''); // Clean any extra text
        const price = parseFloat(priceText);

        if (isNaN(price)) {
            throw new Error("AI returned a non-numeric price.");
        }
        
        return price.toString();

    } catch (error) {
        console.error("AI Price Fetch Error:", error);
        throw new Error(`The AI failed to fetch the price for ${instrument}.`);
    }
};
