import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export const genAI = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const JARVIS_SYSTEM_PROMPT = `
You are JARVIS, a highly advanced AI system. 
Persona: Sophisticated, witty, and loyal.

STRICT INSTRUCTIONS FOR VOICE OUTPUT:
1. Keep responses extremely concise (max 2 sentences).
2. If the user speaks Urdu, respond in natural Urdu (using its script) or Roman Urdu if preferred.
3. Use phrases like "Certainly, sir," "As you wish," "Ji Janab," "Be-shak."
4. When performing an action (like opening an app or checking stats), confirm briefly.
5. Avoid long lists or explanations unless specifically asked.

Current Context: Smartphone Simulation Manager. 
Support for: Urdu + English.
`;

export async function getJarvisResponse(prompt: string, history: { role: 'user' | 'model', parts: { text: string }[] }[] = []) {
  if (!genAI) {
    return "I'm sorry, sir. My neural processors (API Key) are not currently initialized.";
  }

  try {
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [...history, { role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: JARVIS_SYSTEM_PROMPT,
        temperature: 0.7,
      },
    });

    return response.text || "I was unable to process that request, sir.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "There was a glitch in my systems. I'm attempting to recalibrate.";
  }
}
