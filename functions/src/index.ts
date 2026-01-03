import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.GEMINI_API_KEY;

// HELPER: centralized AI setup to avoid repetition
const getAIModel = () => {
  if (!API_KEY) {
    logger.error("API Key is missing in environment variables!");
    throw new HttpsError("internal", "Server configuration error.");
  }
  const genAI = new GoogleGenerativeAI(API_KEY);
  return genAI.getGenerativeModel({ 
    model: "gemini-2.5-flash",
    // FORCE JSON for everything. This prevents Markdown/Text failures.
    generationConfig: { responseMimeType: "application/json" }
  });
};

// 1. CONTENT GENERATOR
// Increased timeout to 300s to handle large quiz generation
export const generateContentProxy = onCall({ timeoutSeconds: 300 }, async (request) => {
  const { prompt } = request.data;
  
  if (!prompt) {
      throw new HttpsError("invalid-argument", "Missing prompt");
  }

  const model = getAIModel();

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
  const { prompt, audio } = request.data;

  // Validate inputs before calling AI
  if (!prompt && !audio) {
      throw new HttpsError("invalid-argument", "Missing data to evaluate");
  }

  const model = getAIModel();

  try {
    const parts = [];
    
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