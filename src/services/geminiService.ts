import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from '../constants';

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const sendMessageToGemini = async (history: {role: string, parts: {text: string}[]}[], message: string) => {
  try {
    const model = 'gemini-2.5-flash';
    
    // Construct the full history with system instruction implicitly via the first turn or context
    // Since the SDK chat helper manages history, we can initialize it with a system instruction.
    
    const chat = ai.chats.create({
      model: model,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
      },
      history: history // Pass existing history if needed, or manage state externally
    });

    const result = await chat.sendMessage({ message });
    return result.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error communicating with the AI Architect. Please check your API key.";
  }
};
