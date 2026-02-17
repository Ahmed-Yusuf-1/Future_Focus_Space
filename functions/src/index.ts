import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { onDocumentCreated } from "firebase-functions/v2/firestore"; 
import { initializeApp } from "firebase-admin/app";                  
import { getFirestore } from "firebase-admin/firestore";             
import { Expo, ExpoPushMessage } from "expo-server-sdk";

initializeApp();
const db = getFirestore();
const expo = new Expo();

const API_KEY = process.env.GEMINI_API_KEY;

/**
 * Creates and configures the Gemini model used by callable functions.
 *
 * @param systemInstruction Optional system-level guidance for model behavior.
 * @throws HttpsError when the API key is missing from environment configuration.
 */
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

/**
 * Generates structured AI content for authenticated clients.
 *
 * Request data:
 * - prompt: required user prompt string
 * - systemInstruction: optional system instruction string
 */
export const generateContentProxy = onCall({ timeoutSeconds: 300 }, async (request) => {
  // Require authentication
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User must be signed in.");
  }

  const { prompt, systemInstruction } = request.data;
  
  if (!prompt || typeof prompt !== 'string') {
      throw new HttpsError("invalid-argument", "Missing or invalid prompt");
  }

  // Limit prompt length to prevent abuse
  if (prompt.length > 5000) {
      throw new HttpsError("invalid-argument", "Prompt too long");
  }

  if (systemInstruction && typeof systemInstruction !== 'string') {
      throw new HttpsError("invalid-argument", "Invalid system instruction");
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

/**
 * Evaluates assessment input (text and/or audio) and returns AI-generated scoring output.
 *
 * Request data:
 * - prompt: optional text answer payload
 * - audio: optional base64-encoded m4a audio
 * - systemInstruction: optional system instruction string
 */
export const evaluateScoreProxy = onCall({ timeoutSeconds: 300 }, async (request) => {
  // Require authentication
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User must be signed in.");
  }

  const { prompt, audio, systemInstruction } = request.data;

  if (!prompt && !audio) {
      throw new HttpsError("invalid-argument", "Missing data to evaluate");
  }

  if (prompt && typeof prompt !== 'string') {
      throw new HttpsError("invalid-argument", "Invalid prompt");
  }

  // Limit audio size to prevent abuse (~10MB base64)
  if (audio && typeof audio === 'string' && audio.length > 10 * 1024 * 1024) {
      throw new HttpsError("invalid-argument", "Audio data too large");
  }

  if (systemInstruction && typeof systemInstruction !== 'string') {
      throw new HttpsError("invalid-argument", "Invalid system instruction");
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

/**
 * Firestore trigger that sends an Expo push notification when a new invitation is created.
 *
 * Trigger: invitations/{inviteId} document create
 */
export const sendInviteNotification = onDocumentCreated("invitations/{inviteId}", async (event) => {
    // 1. Get the data from the new invitation
    const snapshot = event.data;
    if (!snapshot) {
        return; // No data, nothing to do
    }
    
    const inviteData = snapshot.data();
    const recipientEmail = inviteData.receiverEmail;
    const senderName = inviteData.senderName || inviteData.senderEmail;

    if (!recipientEmail) {
        logger.error("No receiver email found in invite");
        return;
    }

    // 2. Find the recipient in our "Phone Book" (Users collection)
    // We search for the user who owns this email address
    const usersRef = db.collection('users');
    const querySnapshot = await usersRef.where('email', '==', recipientEmail).get();

    if (querySnapshot.empty) {
        logger.log(`No user found with email: ${recipientEmail}`);
        return;
    }

    // 3. Get their Push Token
    // (We assume the first match is the right user)
    const userDoc = querySnapshot.docs[0].data();
    const pushToken = userDoc.pushToken;

    if (!Expo.isExpoPushToken(pushToken)) {
        logger.error(`Push token ${pushToken} is not a valid Expo push token`);
        return;
    }

    // 4. Send the Message! 📨
    const messages: ExpoPushMessage[] = [];
    messages.push({
        to: pushToken,
        sound: 'default',
        channelId: 'focus-alerts',
        priority: 'high',
        title: 'New Invitation! 📬',
        body: `${senderName} wants to focus with you!`,
        data: { inviteId: event.params.inviteId }, // We can use this later to open the specific invite
    });

    try {
        await expo.sendPushNotificationsAsync(messages);
        logger.log("Notification sent successfully!");
    } catch (error) {
        logger.error("Error sending notification", error);
    }
});