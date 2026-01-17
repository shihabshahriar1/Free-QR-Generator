
import { GoogleGenAI, Type } from "@google/genai";
import { QRType } from "../types";

// Support for different environment variable injection methods
const getApiKey = () => {
  if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
    return process.env.API_KEY;
  }
  // Vite standard
  // @ts-ignore
  if (import.meta.env && import.meta.env.VITE_API_KEY) {
    // @ts-ignore
    return import.meta.env.VITE_API_KEY;
  }
  // Fallback for Vercel injection
  // @ts-ignore
  return typeof process !== 'undefined' ? process.env?.API_KEY : '';
};

const ai = new GoogleGenAI({ apiKey: getApiKey() });

export const analyzeInput = async (userInput: string): Promise<{
  detectedType: QRType;
  parsedData: Record<string, string>;
  suggestions: string[];
}> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this user input for a QR code and determine the best QR type and format. Input: "${userInput}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedType: {
              type: Type.STRING,
              enum: Object.values(QRType),
              description: "The most appropriate QR code category.",
            },
            parsedData: {
              type: Type.OBJECT,
              description: "The mapped fields based on the type (e.g., url for URL, firstName/lastName for V_CARD, ssid/password for WIFI).",
              properties: {
                url: { type: Type.STRING },
                text: { type: Type.STRING },
                firstName: { type: Type.STRING },
                lastName: { type: Type.STRING },
                phone: { type: Type.STRING },
                email: { type: Type.STRING },
                ssid: { type: Type.STRING },
                password: { type: Type.STRING },
                encryption: { type: Type.STRING },
                subject: { type: Type.STRING },
                body: { type: Type.STRING },
                title: { type: Type.STRING },
                location: { type: Type.STRING },
                date: { type: Type.STRING },
              }
            },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Professional advice on optimizing this specific QR code.",
            }
          },
          required: ["detectedType", "parsedData", "suggestions"]
        },
        systemInstruction: "You are a QR expert. Parse inputs accurately. For V_CARD, extract names and contact info. For WIFI, extract SSID and Password. For URL, ensure it is fully qualified."
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      detectedType: QRType.TEXT,
      parsedData: { text: userInput },
      suggestions: ["Could not analyze input. Defaulting to standard text."]
    };
  }
};
