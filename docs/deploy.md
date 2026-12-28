# Going live

The database rules, the functions and the app go live separately. App versions
that people already have keep calling the server, so the server goes first. It
was tried with version 1.0.4, which keeps working.

Everything here runs in the project folder, signed in with `firebase login`.

## Before the first deployment of Target 2

1. **Gemini key.** Create it at <https://aistudio.google.com/apikey> inside the
   Google Cloud project of this app, which has billing. Only then do Google's
   terms for paid use apply, and the privacy policy says that they do. Under
   Credentials in the Google Cloud console, limit it to the Generative Language
   API. Then save it as a secret, which asks for the key:

   ```bash
   firebase functions:secrets:set GEMINI_API_KEY
   ```

   Remove `GEMINI_API_KEY` from `functions/.env`. Both at once stops the
   deployment.
2. **App Check off for the first days.** Put `ENFORCE_APP_CHECK=false` into
   `functions/.env`. When the line is missing, it is on.
3. **Look at the console.** Compare Firestore > Rules and Storage > Rules with
   the files here. If there are collections besides `users`, `study_history` and
   `invitations`, no app version can reach them after this.
4. **Budget.** Set an alert in Google Cloud under Billing > Budgets. The
   functions stop at 1,500 AI answers a day for everybody together
   (`AI_DAILY_LIMIT`).

## Deploy

One after the other, and look at the output each time.

```bash
npm run test:server
firebase deploy --only firestore,storage
firebase deploy --only functions
```

If Firebase offers to delete indexes, answer no and look at what they are for.

Then try it with a test account: make a quiz, record an explanation, invite a
second account, upload a picture, delete the account. In the console, the
account, its pictures and its documents must be gone. If the deletion fails, the
service account of the functions is probably missing "Storage Admin" or
"Firebase Authentication Admin".

Once, afterwards: invitations and `_rate_limits` from before have no end date,
so nothing removes them. This deletes them, and ends sessions that are running:

```bash
firebase firestore:delete invitations --recursive
firebase firestore:delete _rate_limits --recursive
```

## Release the app

1. Raise `version` in `app.json`. Versions up to 1.0.4 are treated as old.
2. Publish `PRIVACY_POLICY.md` and `DELETE_ACCOUNT.md` on focusspace.dev. The
   second needs a page `delete-account.html`, a copy of `privacy.html` with the
   other file name in `data-doc`.
3. In the Play Console, update **Data safety**: email address, name, photos,
   voice recordings (processed, not stored), other content that people write,
   and device ids for notifications. Enter the deletion page. Declare that the
   app uses AI.
4. In the Play Console, declare **exact alarms** (`USE_EXACT_ALARM`): the app is a
   timer and a calendar that reminds of events. If Google refuses, take
   `./plugins/withExactAlarms` out of `app.json`, see `docs/research/timer.md`.
5. Decide on ages first, see the decisions in `plan.md`.

## Turn App Check on

App Check refuses calls that do not come from the real app.

1. In Firebase > App Check, register the Android app with Play Integrity. It
   needs the SHA-256 of the key that Google Play signs with (Play Console > App
   integrity). For iOS, register App Attest and a DeviceCheck key.
2. Replace the debug token (Manage debug tokens), and put the new one into
   `.env`. It is for test builds on your own phone only.
3. After a few days with the new version, read the log. `"app":"VALID"` is a
   call with proof, `"app":"MISSING"` one without:

   ```bash
   firebase functions:log --only createQuiz
   ```

4. When nearly all are valid, remove `ENFORCE_APP_CHECK=false` and deploy the
   functions again. Then press Enforce for Firestore and Storage in the console.
   Authentication can follow once iOS works.

## If something goes wrong

- **Rules:** the console keeps every earlier version under Rules, and one click
  brings it back.
- **Functions:** check out the commit before, and deploy again. If people get
  "We could not confirm that this is you", set `ENFORCE_APP_CHECK=false` first.
- **Gemini model retired:** set `GEMINI_MODEL` in `functions/.env` and deploy.
- **Too many or too few AI answers:** `AI_DAILY_LIMIT`, in the same way.

## Remove later

`generateContentProxy` and `evaluateScoreProxy` only serve versions up to 1.0.4.
When the Play Console shows that nobody uses those, delete them from
`functions/src/ai/functions.ts`.
