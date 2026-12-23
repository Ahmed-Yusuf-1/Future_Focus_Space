# Server and data: what we looked up

Read in December 2026 for Target 2.

## Gemini

- `gemini-3-flash-preview`, which the app used, is still a preview. Google
  recommends `gemini-3.6-flash`. It takes audio (m4a, 32 tokens a second) and can
  be held to a JSON schema, but the answer still has to be checked.
  <https://ai.google.dev/gemini-api/docs/models>
- Price for a million tokens: 0.75 dollars in and 3.75 out until the end of 2026,
  then twice that. `gemini-3.5-flash-lite` costs 0.30 and 2.50.
  <https://ai.google.dev/gemini-api/docs/pricing>
- The package `@google/generative-ai` has had no support since 2025-11-30.
  `@google/genai` replaces it.
- Terms, in effect since 2026-03-23: <https://ai.google.dev/gemini-api/terms>
  - Without billing, Google may use what people send to improve its products,
    and humans may read it. With billing it may not.
  - In the EEA, Switzerland and the UK, apps for the public need billing.
  - Not for apps "directed towards or likely to be accessed by" people under 18.
- Requests and answers are kept for 55 days to detect misuse, and not used for
  training. <https://ai.google.dev/gemini-api/docs/usage-policies>

## Firebase

- App Check proves that a call comes from the app. For callable functions it has
  to be turned on in code, for Firestore and Storage in the console. Its beta
  against repeated use of one proof is not worth a slower call here yet.
  <https://firebase.google.com/docs/app-check>
- An ID token stays valid for up to an hour, also after its account was deleted
  or its address was confirmed.
  <https://firebase.google.com/docs/auth/admin/verify-id-tokens>
- Keys belong into Secret Manager, not into `.env`.
  <https://firebase.google.com/docs/functions/config-env>
- Rules stop after 1,000 evaluated expressions. Ours use less than half.
  <https://firebase.google.com/docs/firestore/quotas#security_rules>
- Documents with an end date are deleted within about a day after it.
  <https://firebase.google.com/docs/firestore/ttl>
- Sign-in keeps IP addresses for a few weeks, and removes the rest within 180
  days after an account is deleted.
  <https://firebase.google.com/support/privacy>

## Notifications

- Expo does not store what a notification says. Whether a phone still has the
  app is only known some 15 minutes after sending, and the answer is kept for a
  day. <https://docs.expo.dev/push-notifications/sending-notifications/>

## Stores

- Google Play asks for account deletion in the app **and** on a web page.
  <https://support.google.com/googleplay/android-developer/answer/13327111>
- Apps with AI answers may need a way to report one inside the app.
  <https://support.google.com/googleplay/android-developer/answer/14094294>
- The privacy policy has to name a contact, the kinds of data, who gets them, how
  long they stay and how to delete them.
  <https://support.google.com/googleplay/android-developer/answer/10144311>
