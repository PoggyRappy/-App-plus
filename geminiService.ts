import { GoogleGenAI, Type } from "@google/genai";
import { AISarsedData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const parseExpenseInput = async (text: string): Promise<AISarsedData> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Parse the following financial transaction text into structured data. 
      If the currency is not specified, default to TWD.
      If the date is not specified, return today's date in YYYY-MM-DD format.
      Infer the best category from the description (e.g., Food, Transport, Shopping, Entertainment, Income).
      
      Text: "${text}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: { type: Type.NUMBER, description: "The transaction amount" },
            currency: { type: Type.STRING, description: "The currency code (e.g., TWD, USD, JPY)" },
            category: { type: Type.STRING, description: "The category of the transaction" },
            description: { type: Type.STRING, description: "A brief description of the transaction" },
            date: { type: Type.STRING, description: "The date of transaction in YYYY-MM-DD format" }
          },
          required: ["amount", "currency", "category", "description", "date"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    return result as AISarsedData;
  } catch (error) {
    console.error("Error parsing expense input:", error);
    return {};
  }
};
