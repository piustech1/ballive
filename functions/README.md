# Deploying the BALLIVE notification backend

This is the server-side half of push notifications: a scheduled Cloud Function
that polls match data, detects status transitions for followed teams/
competitions, sends FCM pushes, and writes the in-app notification inbox.

**The code here is complete and real — it has not been deployed, and real
device delivery has not been verified.** Follow every step below before
expecting a notification to actually arrive on a phone.

## 1. One-time Firebase Console steps

1. **Upgrade to the Blaze (pay-as-you-go) plan.** Cloud Functions requires it
   for outbound network calls (fetching match data). The free tier covers a
   generous number of invocations/month — a 5-minute schedule is nowhere near
   the limit — but the plan itself must be Blaze.
   Console → your `ballive` project → ⚙️ **Usage and billing** → **Modify plan**.
2. **Register an Android app for FCM** (if you haven't already): Project
   Settings → General → **Add app** → Android, package name
   `com.piustech.ballive`. Download the generated **`google-services.json`**.
3. Place that file at **`android/app/google-services.json`** in this repo.
   Send it to me (or drop it in yourself) and I'll wire the two remaining
   native Gradle lines (`android/build.gradle` classpath +
   `android/app/build.gradle` plugin application) in the same change — I've
   deliberately left those two lines out so the CI build doesn't break with a
   missing json file in the meantime.

## 2. Install the Firebase CLI and deploy

```bash
npm install -g firebase-tools
firebase login
cd "ballive 2"          # repo root, where firebase.json lives
firebase deploy --only functions,database
```

This deploys:
- `evaluateMatches` — the scheduled function (every 5 minutes)
- `sendCustomNotification` — the future Admin Panel's callable function (not
  reachable from the mobile app yet, and gated behind a claim that doesn't
  exist yet — see step 3)
- `database.rules.json` — Realtime Database security rules covering the new
  `deviceTokens`, `notifications`, and `matchStatusCache` paths, alongside the
  existing `usernames`/`users` rules from auth

## 3. Granting yourself admin access (for the future Admin Panel)

`sendCustomNotification` checks `request.auth.token.admin === true`. Nothing
sets that claim yet — it's intentionally not wired to anything in the mobile
app. When you build the Admin Panel, grant it to your own account once via a
small one-off script run with the Firebase Admin SDK:

```js
admin.auth().setCustomUserClaims('<your-uid>', { admin: true });
```

## 4. Verifying it's actually working

- `firebase functions:log` — tails real execution logs after deploy.
- Realtime Database console → `matchStatusCache` — should start populating
  with match ids within a few minutes of a scheduled match being live.
- Follow a team with an upcoming/live match on a real device (Expo Go does
  **not** support this — needs a real build, since `expo-notifications`
  requires native FCM) and confirm a push arrives.

## Why this shape

- Follow matching uses **real team/competition names**, not the mobile app's
  internal normalized ids — this Node project can't share those TypeScript
  alias tables, so `src/services/profileStorage.ts` mirrors both ids and
  names to `/users/{uid}/follows` for exactly this reason.
- Every notification is written to `/notifications/{uid}` (the in-app inbox)
  **regardless of whether the push itself succeeds** — so a user who denied
  notification permission, or whose token went stale, still sees the update
  when they open the app.
- Device tokens with a `registration-token-not-registered` error are pruned
  automatically on send failure, so stale tokens don't accumulate.
