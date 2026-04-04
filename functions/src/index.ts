import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { onDocumentCreated } from "firebase-functions/v2/firestore"; 
import { getApp, initializeApp } from "firebase-admin/app";                  
import { FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";             
import { getAuth } from "firebase-admin/auth";
import { getStorage } from "firebase-admin/storage";
import { Expo, ExpoPushMessage } from "expo-server-sdk";
import * as crypto from "crypto";

initializeApp();
const db = getFirestore();
const expo = new Expo();
const INVITE_NOTIFICATION_CHANNEL_ID = "focus-alerts-invites";
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === "true";

// Shared callable defaults keep security/perf behavior consistent across endpoints.
const callableOptions = {
  timeoutSeconds: 300,
  enforceAppCheck: ENFORCE_APP_CHECK,
};

type RateLimitConfig = {
  endpoint: string;
  maxRequests: number;
  windowSeconds: number;
};

/**
 * Lightweight Firestore-backed rate limiter for callable functions.
 */
const enforceRateLimit = async (
  request: { auth?: { uid?: string | null } | null; rawRequest?: { ip?: string } },
  config: RateLimitConfig,
) => {
  const uid = request.auth?.uid || "";
  const ip = String(request.rawRequest?.ip || "unknown");
  const actor = uid ? `uid:${uid}` : `ip:${ip}`;
  // Bucket requests into fixed windows (for example, 60-second slices).
  const bucket = Math.floor(Date.now() / (config.windowSeconds * 1000));

  const key = `${config.endpoint}:${actor}:${bucket}`;
  // Store hashed identifiers only so raw uid/ip values are not persisted in docs.
  const keyHash = crypto.createHash("sha256").update(key).digest("hex");
  const actorHash = crypto.createHash("sha256").update(actor).digest("hex");
  const ref = db.collection("_rate_limits").doc(keyHash);
  const expiresAt = Timestamp.fromMillis(Date.now() + config.windowSeconds * 1000);

  await db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    const previousCount = snapshot.exists ? Number(snapshot.get("count") || 0) : 0;
    const nextCount = previousCount + 1;

    if (nextCount > config.maxRequests) {
      throw new HttpsError("resource-exhausted", "Too many requests. Please try again shortly.");
    }

    tx.set(ref, {
      endpoint: config.endpoint,
      actorHash,
      count: nextCount,
      windowSeconds: config.windowSeconds,
      updatedAt: FieldValue.serverTimestamp(),
      expiresAt,
    }, { merge: true });
  });
};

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
    model: "gemini-3-flash-preview",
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
export const generateContentProxy = onCall(callableOptions, async (request) => {
  // Require authentication
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User must be signed in.");
  }

  await enforceRateLimit(request, {
    endpoint: "generateContentProxy",
    maxRequests: 20,
    windowSeconds: 60,
  });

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

  if (systemInstruction && systemInstruction.length > 5000) {
      throw new HttpsError("invalid-argument", "System instruction too long");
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
export const evaluateScoreProxy = onCall(callableOptions, async (request) => {
  // Require authentication
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User must be signed in.");
  }

  await enforceRateLimit(request, {
    endpoint: "evaluateScoreProxy",
    maxRequests: 10,
    windowSeconds: 60,
  });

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

  if (systemInstruction && systemInstruction.length > 5000) {
      throw new HttpsError("invalid-argument", "System instruction too long");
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
 * Creates a Pomodoro invitation with server-side recipient resolution.
 *
 * Request data:
 * - receiverEmail: required recipient email
 * - senderName: optional display name to show in notifications
 */
export const createPomodoroInvite = onCall(callableOptions, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "User must be signed in.");
  }

  await enforceRateLimit(request, {
    endpoint: "createPomodoroInvite",
    maxRequests: 30,
    windowSeconds: 60,
  });

  const rawReceiverEmail = String(request.data?.receiverEmail || "").trim();
  const receiverEmail = rawReceiverEmail.toLowerCase();
  const senderEmail = String(request.auth.token.email || "").trim();

  if (!receiverEmail) {
    throw new HttpsError("invalid-argument", "Receiver email is required.");
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(receiverEmail)) {
    throw new HttpsError("invalid-argument", "Receiver email is invalid.");
  }

  if (!senderEmail) {
    throw new HttpsError("failed-precondition", "Authenticated user email is missing.");
  }

  if (senderEmail.toLowerCase() === receiverEmail) {
    throw new HttpsError("invalid-argument", "You cannot invite yourself.");
  }

  const rawSenderName = String(request.data?.senderName || "A Friend").slice(0, 50);
  const senderName = rawSenderName.replace(/[\n\r\t]/g, " ").trim() || "A Friend";

  const usersRef = db.collection("users");
  const userSnapshots = await Promise.all([
    usersRef.where("emailLower", "==", receiverEmail).get(),
    usersRef.where("email", "==", receiverEmail).get(),
    rawReceiverEmail !== receiverEmail
      ? usersRef.where("email", "==", rawReceiverEmail).get()
      : Promise.resolve(null),
  ]);

  const matchedUsers = new Map<string, FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>>();
  for (const querySnapshot of userSnapshots) {
    if (!querySnapshot) continue;
    for (const userDoc of querySnapshot.docs) {
      matchedUsers.set(userDoc.id, userDoc);
    }
  }

  if (matchedUsers.size === 0) {
    throw new HttpsError("not-found", "No account found for this email.");
  }

  if (matchedUsers.size > 1) {
    logger.warn("Multiple user docs matched invite receiver email", {
      receiverEmail,
      matchCount: matchedUsers.size,
    });
  }

  const receiverUser = matchedUsers.values().next().value;
  if (!receiverUser) {
    throw new HttpsError("internal", "Failed to resolve invite recipient.");
  }

  const invitationRef = await db.collection("invitations").add({
    senderEmail,
    senderUid: request.auth.uid,
    senderName,
    receiverEmail,
    receiverUid: receiverUser.id,
    status: "pending",
    createdAt: Date.now(),
  });

  logger.log("Pomodoro invitation created", {
    inviteId: invitationRef.id,
    senderUid: request.auth.uid,
    receiverUid: receiverUser.id,
  });

  return {
    inviteId: invitationRef.id,
  };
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
  const recipientUid = String(inviteData.receiverUid || '').trim();
  const rawRecipientEmail = String(inviteData.receiverEmail || '').trim();
  const recipientEmail = rawRecipientEmail.toLowerCase();
    // Sanitize display name to prevent spoofing in notification body
    const rawSenderName = String(inviteData.senderName || inviteData.senderEmail || 'Someone').slice(0, 50);
    const senderName = rawSenderName.replace(/[\n\r\t]/g, ' ');

    if (!recipientUid && !recipientEmail) {
        logger.error("No receiver identity found in invite", { inviteId: event.params.inviteId });
        return;
    }

    // 2. Find recipient user documents. Prefer receiverUid, fallback to email lookups for legacy docs.
    const usersRef = db.collection('users');
    const matchedUsers = new Map<string, FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>>();

    if (recipientUid) {
      const userSnapshot = await usersRef.doc(recipientUid).get();
      if (userSnapshot.exists) {
        matchedUsers.set(userSnapshot.id, userSnapshot);
      } else {
        logger.warn("receiverUid did not resolve to a user doc", {
          inviteId: event.params.inviteId,
          recipientUid,
        });
      }
    }

    if (matchedUsers.size === 0 && recipientEmail) {
      const userSnapshots = await Promise.all([
        usersRef.where('emailLower', '==', recipientEmail).get(),
        usersRef.where('email', '==', recipientEmail).get(),
        rawRecipientEmail !== recipientEmail
          ? usersRef.where('email', '==', rawRecipientEmail).get()
          : Promise.resolve(null),
      ]);

      for (const querySnapshot of userSnapshots) {
        if (!querySnapshot) continue;
        for (const userDoc of querySnapshot.docs) {
          matchedUsers.set(userDoc.id, userDoc);
        }
      }
    }

    if (matchedUsers.size === 0) {
        logger.log("No user found for invite recipient", {
          inviteId: event.params.inviteId,
          recipientUid,
          recipientEmail,
        });
        return;
    }

    const resolvedRecipientUid = recipientUid || Array.from(matchedUsers.keys())[0] || '';

    // 3. Gather all unique, valid Expo tokens for matched users.
    const tokenToUserIds = new Map<string, string[]>();
    for (const [userId, userDoc] of matchedUsers.entries()) {
      if (!userDoc.exists) {
        continue;
      }

      const userData = userDoc.data();
      const pushTokenRaw = userData?.pushToken;
      const pushToken = typeof pushTokenRaw === 'string' ? pushTokenRaw.trim() : '';

      if (!pushToken) {
        continue;
      }

      if (!Expo.isExpoPushToken(pushToken)) {
        logger.error(`Push token ${pushToken} is not a valid Expo push token`, { userId, inviteId: event.params.inviteId });
        continue;
      }

      const linkedUsers = tokenToUserIds.get(pushToken) || [];
      linkedUsers.push(userId);
      tokenToUserIds.set(pushToken, linkedUsers);
    }

    const pushTokens = Array.from(tokenToUserIds.keys());
    if (pushTokens.length === 0) {
        logger.error("No valid Expo push token found for invite recipient", {
          recipientUid: resolvedRecipientUid,
          recipientEmail,
          matchedUserCount: matchedUsers.size,
          inviteId: event.params.inviteId,
        });
        return;
    }

    const clearInvalidToken = async (token: string, reason: string) => {
      const linkedUserIds = tokenToUserIds.get(token) || [];
      if (linkedUserIds.length === 0) return;

      await Promise.all(
        linkedUserIds.map((userId) => (
          db.collection('users').doc(userId).set({ pushToken: null }, { merge: true })
        ))
      );

      logger.warn("Cleared invalid Expo token from user docs", {
        inviteId: event.params.inviteId,
        reason,
        userIds: linkedUserIds,
      });
    };

    const notificationData: Record<string, string> = {
      inviteId: event.params.inviteId,
    };
    if (resolvedRecipientUid) {
      notificationData.recipientUid = resolvedRecipientUid;
    }

    // 4. Send the Message! 📨
    const messages: ExpoPushMessage[] = pushTokens.map((pushToken) => ({
        to: pushToken,
        sound: 'default',
        channelId: INVITE_NOTIFICATION_CHANNEL_ID,
        priority: 'high',
        title: 'New Invitation! 📬',
        body: `${senderName} wants to focus with you!`,
        data: notificationData,
    }));

    try {
        const tickets = await expo.sendPushNotificationsAsync(messages);
        logger.log("Expo push ticket response", {
          tickets,
          inviteId: event.params.inviteId,
          recipientUid: resolvedRecipientUid,
          recipientEmail,
          tokenCount: pushTokens.length,
        });

        const receiptIdToToken = new Map<string, string>();
        for (let index = 0; index < tickets.length; index += 1) {
          const ticket = tickets[index];
          const token = pushTokens[index];
          if (!ticket || !token) continue;

          if (ticket.status === "ok" && ticket.id) {
            receiptIdToToken.set(ticket.id, token);
            continue;
          }

          if (ticket.status === "error") {
            logger.error("Expo push ticket error", {
              inviteId: event.params.inviteId,
              token,
              details: ticket.details,
              message: ticket.message,
            });

            const errorCode = String(ticket.details?.error || "");
            if (errorCode === "DeviceNotRegistered") {
              await clearInvalidToken(token, "DeviceNotRegistered(ticket)");
            }
          }
        }

        const receiptIds = Array.from(receiptIdToToken.keys());

        if (receiptIds.length > 0) {
          const receiptIdChunks = expo.chunkPushNotificationReceiptIds(receiptIds);
          for (const chunk of receiptIdChunks) {
            const receipts = await expo.getPushNotificationReceiptsAsync(chunk);
            for (const [receiptId, receipt] of Object.entries(receipts)) {
              if (receipt.status === "error") {
                const token = receiptIdToToken.get(receiptId);
                logger.error("Expo push receipt error", {
                  inviteId: event.params.inviteId,
                  receiptId,
                  token,
                  details: receipt.details,
                  message: receipt.message,
                });

                const errorCode = String(receipt.details?.error || "");
                if (token && errorCode === "DeviceNotRegistered") {
                  await clearInvalidToken(token, "DeviceNotRegistered(receipt)");
                }
              }
            }
          }
        }

        logger.log("Notification send flow completed", { inviteId: event.params.inviteId });
    } catch (error) {
        logger.error("Error sending notification", error);
    }
});

/**
 * Deletes all known user-associated data and the authenticated account itself.
 *
 * Deletes:
 * - users/{uid}
 * - study_history where userId == uid
 * - invitations where senderEmail/receiverEmail match account email
 * - storage files under profilePictures/{uid}/
 * - Firebase Authentication user record
 */
export const deleteMyAccountAndData = onCall(callableOptions, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "User must be signed in.");
  }

  await enforceRateLimit(request, {
    endpoint: "deleteMyAccountAndData",
    maxRequests: 2,
    windowSeconds: 3600,
  });

  const uid = request.auth.uid;
  const adminAuth = getAuth();
  const storage = getStorage();

  const isIgnorableStorageError = (error: unknown): boolean => {
    if (!error || typeof error !== "object") {
      return false;
    }

    const candidate = error as { code?: string | number; message?: string };
    const code = String(candidate.code || "").toLowerCase();
    const message = String(candidate.message || "").toLowerCase();

    return (
      code.includes("bucket-not-found") ||
      code.includes("not-found") ||
      code === "404" ||
      message.includes("bucket") && message.includes("not found")
    );
  };

  const deleteProfilePicturesAcrossBuckets = async (userId: string) => {
    const appProjectId = getApp().options.projectId || process.env.GCLOUD_PROJECT || "";

    const bucketNames = new Set<string>();

    if (appProjectId) {
      bucketNames.add(`${appProjectId}.appspot.com`);
      bucketNames.add(`${appProjectId}.firebasestorage.app`);
    }

    try {
      const defaultBucketName = storage.bucket().name;
      if (defaultBucketName) {
        bucketNames.add(defaultBucketName);
      }
    } catch {
    }

    const deletionTargets = Array.from(bucketNames);

    for (const bucketName of deletionTargets) {
      try {
        await storage.bucket(bucketName).deleteFiles({ prefix: `profilePictures/${userId}/` });
      } catch (error) {
        if (!isIgnorableStorageError(error)) {
          throw error;
        }
      }
    }
  };

  const deleteDocsFromQuery = async (query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData>) => {
    while (true) {
      const snapshot = await query.limit(500).get();
      if (snapshot.empty) {
        break;
      }

      const batch = db.batch();
      snapshot.docs.forEach((documentSnapshot) => batch.delete(documentSnapshot.ref));
      await batch.commit();

      if (snapshot.size < 500) {
        break;
      }
    }
  };

  try {
    const userRecord = await adminAuth.getUser(uid);
    const rawEmail = userRecord.email?.trim();
    const normalizedEmail = rawEmail?.toLowerCase();

    await deleteDocsFromQuery(db.collection("study_history").where("userId", "==", uid));

    const invitationDocIds = new Set<string>();
    const invitationRefs: FirebaseFirestore.DocumentReference<FirebaseFirestore.DocumentData>[] = [];

    if (rawEmail) {
      const emailVariants = new Set<string>([rawEmail]);
      if (normalizedEmail) {
        emailVariants.add(normalizedEmail);
      }

      for (const email of emailVariants) {
        const senderSnapshot = await db.collection("invitations").where("senderEmail", "==", email).get();
        senderSnapshot.docs.forEach((documentSnapshot) => {
          if (!invitationDocIds.has(documentSnapshot.id)) {
            invitationDocIds.add(documentSnapshot.id);
            invitationRefs.push(documentSnapshot.ref);
          }
        });

        const receiverSnapshot = await db.collection("invitations").where("receiverEmail", "==", email).get();
        receiverSnapshot.docs.forEach((documentSnapshot) => {
          if (!invitationDocIds.has(documentSnapshot.id)) {
            invitationDocIds.add(documentSnapshot.id);
            invitationRefs.push(documentSnapshot.ref);
          }
        });
      }
    }

    if (invitationRefs.length > 0) {
      for (let index = 0; index < invitationRefs.length; index += 500) {
        const batch = db.batch();
        invitationRefs.slice(index, index + 500).forEach((reference) => batch.delete(reference));
        await batch.commit();
      }
    }

    await db.recursiveDelete(db.collection("users").doc(uid));

    await deleteProfilePicturesAcrossBuckets(uid);

    await adminAuth.deleteUser(uid);

    logger.log("Account and associated data deleted", { uid });
    return { success: true };
  } catch (error) {
    logger.error("Account deletion failed", { uid, error });
    throw new HttpsError("internal", "Failed to delete account and associated data.");
  }
});