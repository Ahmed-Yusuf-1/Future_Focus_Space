import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.GEMINI_API_KEY;

// HELPER: Now accepts an optional systemInstruction string
const getAIModel = (systemInstruction?: string) => {
  if (!API_KEY) {
    logger.error("API Key is missing in environment variables!");
    throw new HttpsError("internal", "Server configuration error.");
  }
  const genAI = new GoogleGenerativeAI(API_KEY);
  
  // We pass the system instruction here, at initialization
  return genAI.getGenerativeModel({ 
    model: "gemini-2.5-flash",
    systemInstruction: systemInstruction ? systemInstruction : undefined,
    generationConfig: { responseMimeType: "application/json" }
  });
};

// 1. CONTENT GENERATOR
export const generateContentProxy = onCall({ timeoutSeconds: 300 }, async (request) => {
  // We now expect 'systemInstruction' to be sent separately
  const { prompt, systemInstruction } = request.data;
  
  if (!prompt) {
      throw new HttpsError("invalid-argument", "Missing prompt");
  }

  // Pass the instruction to the helper
  const model = getAIModel(systemInstruction);

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return { text: response.text() };
    
  } catch (error) {
    logger.error("Gemini Generate Error", error);
    throw new HttpsError("internal", "Failed to generate content.");
  }
});

// 2. SCORE EVALUATOR
export const evaluateScoreProxy = onCall({ timeoutSeconds: 300 }, async (request) => {
  const { prompt, audio, systemInstruction } = request.data;

  if (!prompt && !audio) {
      throw new HttpsError("invalid-argument", "Missing data to evaluate");
  }

  // Pass the instruction to the helper
  const model = getAIModel(systemInstruction);

  try {
    const parts = [];
    
    // The prompt here is now ONLY the user data (User Answers), not the rules.
    if (prompt) parts.push({ text: prompt });

    if (audio) {
      parts.push({
        inlineData: {
          mimeType: "audio/m4a",
          data: audio
        }
      });
    }

    const result = await model.generateContent({
        contents: [{ role: "user", parts }]
    });

    const response = await result.response;
    return { text: response.text() };

  } catch (error) {
    logger.error("Gemini Grading Error", error);
    throw new HttpsError("internal", "Failed to grade assessment.");
  }
});