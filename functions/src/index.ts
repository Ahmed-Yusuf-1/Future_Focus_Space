import { onCall } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { GoogleGenerativeAI } from "@google/generative-ai";

// This allows us to access the key securely from the environment variables
const API_KEY = process.env.GEMINI_API_KEY;

export const generateContentProxy = onCall(async (request) => {
  // 1. Extract the prompt from the incoming app request
  // We expect the app to send an object like: { prompt: "Explain history..." }
  const { prompt } = request.data;

  if (!API_KEY) {
    logger.error("API Key is missing in environment variables!");
    throw new Error("Internal Server Error: Key not configured.");
  }

  // 2. Initialize Gemini (Server-Side)
  const genAI = new GoogleGenerativeAI(API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); // Or 2.5 if available to you

  try {
    // 3. Generate Content
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // 4. Send just the result back to the user
    return { text };
    
  } catch (error) {
    logger.error("Gemini API Error", error);
    throw new Error("Failed to fetch from Gemini.");
  }
});