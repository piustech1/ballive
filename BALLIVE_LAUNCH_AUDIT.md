# BALLIVE — Launch Readiness Audit & Phased Remediation Plan

**Date:** 2026-12-14
**Repository:** `/Users/piustech/Desktop/ballive 2`
**Remote:** `https://github.com/piustech1/ballive.git`
**Branch:** `main`
**HEAD:** `77db0c4` — `fix: add explicit .js extensions to relative API imports (Node ESM requires them)`
**Working tree:** clean except for the pre-existing TV work listed in §9. Nothing in the app was modified during this audit.

---

## 1. Scope & Method

This was a **read-only audit**. No application code, config, dependency, Firebase, Android, or backend files were changed.

Audited areas:

- Project identity, Git state, build configuration, release pipeline
- Fullscreen / landscape video path
- Match identity, duplicate elimination, and match-status normalization from data ingestion through screen rendering
- Profile social links
- Backend / Firebase / API dependencies
- Test and verification posture
- OpenCode + ECC installation state

**Not executed:** the app was not built, installed, or run; no test suite exists to run; no device or emulator verification was performed. Any statement about runtime behavior is source-level evidence, not a device-confirmed result.

---

## 2. What BALLIVE Actually Is

BALLIVE is **not** a native Kotlin app. It is an **Expo / React Native** application with a native Android shell:

| Layer | Technology |
|---|---|
| Runtime | Expo SDK 52, React Native 0.76.6, React 18.3.1, Hermes |
| Language | TypeScript |
| Navigation | Custom `NavigationContext` stack + `PersistentTabsLayer` (not React Navigation) |
| Playback | `react-native-webview` + HTML5/HLS.js player inside `LiveStreamPlayer` |
| Secondary video | `expo-video` used for onboarding/auth backdrop video, not the live player |
| Auth / data | Firebase Auth + Realtime Database (`firebase` 13.x) |
| Backend | Flask service in `backend/app.py`, Docker/Render deployment |
| Push | Firebase Cloud Functions in `functions/`, **not deployed** |
| Android | `compileSdk 35`, `targetSdk 34`, `minSdk 24`, `versionCode 77`, `versionName 2.12.0` |
| CI | One workflow: `.github/workflows/android-release.yml` |

Entry points:

- `index.js` → `App.tsx`
- `App.tsx` → splash/onboarding/auth gate → `PersistentTabsLayer` + `DetailScreenHost`
- Live playback screen: `src/screens/LiveStreamDetailsScreen.tsx`
- Player component: `src/components/player/LiveStreamPlayer.tsx`

---

## 3. ECC Installation Verification (OpenCode)

ECC was installed from `https://github.com/affaan-m/ECC` into the existing OpenCode configuration.

| Item | Verified state |
|---|---|
| ECC checkout | `~/dev-tools/ECC`, HEAD `a708b41a`, version `2.2.3` |
| Build | `npm install --ignore-scripts` (304 packages) and `npm run build:opencode` succeeded; `.opencode/dist/` created |
| Config backup | `/Users/piustech/.config/opencode.backup-20261214-132944` |
| Install target | `~/.config/opencode` |
| Install command | `./install.sh --profile full --target opencode --enable-hooks` |
| Result | 1,226 operations, `installedAt: 2026-12-14T21:29:45.536Z` |
| Preserved file | `service.json` preserved |
| Installed surface | `opencode.json` (valid schema), default agent `build`, 27 agents, 26 commands, 327 skills, 105 command dirs |
| Plugin | Loaded from `plugins/ecc-hooks.ts`; OpenCode 2.5.1 logs show no plugin errors (only unrelated `models.opencode.ai` DNS failures) |
| Hooks | Installed under `~/.config/opencode/hooks` |
| State file | `ecc-install-state.json` present |

ECC is installed and loadable. No app behavior was changed by ECC.

---

## 4. Executive Summary

**Verdict: not launch-ready yet.**

The app is functionally rich, but four issues are launch-blocking or launch-critical:

1. **Release distribution is unsafe** — the release build is signed with the debug keystore, `targetSdk` is below current Play requirements, and CI silently falls back to a debug APK.
2. **Landscape fullscreen is not hardened** — the current path works in principle, but it lacks cutout/safe-area handling for controls, relies on fixed offsets, uses `contain`-only video sizing, and is coupled to one screen/global state.
3. **Duplicate fixtures are still possible at the data layer** — some screens deduplicate with canonical identity, but the service caches and several screens do not. Provider IDs differ for the same real fixture, and live lists are deduplicated only by provider ID.
4. **Status normalization is good but not centralized enough** — the canonical utility exists, yet services and screens apply their own fallbacks and elapsed-time cutoffs. Extra-time matches and stale "LIVE" flags are the concrete risk.

Two additional high-impact gaps:

5. **No automated tests or test script exist.** Regressions cannot be proven fixed.
6. **Third-party API keys are shipped in the JS bundle** and cleartext HTTP is enabled.

The good news: the codebase already contains the right primitives — `normalizeMatchStatus`, `getCanonicalEventId`, `isSameFixture`, `deduplicateMatchups`, `hasMatchEnded`, a serious image cache, and a native edge-to-edge helper. The remediation is mostly **consolidation and hardening**, not a rewrite.

---

## 5. Findings (Severity-Ranked)

### P0 — Release blockers

#### P0-1. Release build signs with the debug keystore

**Evidence:** `android/app/build.gradle` — `buildTypes.release.signingConfig signingConfigs.debug`; the only signing config is `debug` with `debug.keystore`.

**Impact:** The published APK is signed with a publicly known debug key. Google Play will reject it for production; any future properly signed build cannot upgrade it; the signing identity is not under the project's control.

**Files:** `android/app/build.gradle`, CI secrets, keystore provisioning.

**Fix direction:** Add a `release` signing config sourced from environment variables / CI secrets, fail the build when absent, rotate away from debug signing, and document the keystore backup procedure.

#### P0-2. `targetSdkVersion` is 34

**Evidence:** `android/build.gradle` — `targetSdkVersion 34` while `compileSdkVersion 35`.

**Impact:** As of the current Play requirements, new apps and updates must target Android 15 (API 35) or later; the exact minimum changes over time. A target-34 build is at risk of rejection or forced compatibility behavior. This must be confirmed against the current Play Console requirement before submission.

**Files:** `android/build.gradle`, `app.json` if Expo prebuild regenerates it.

**Fix direction:** Raise `targetSdkVersion` to the currently required level, run a full regression pass on edge-to-edge, predictive back, notifications, and WebView behavior, and verify on Android 14/15/16 devices.

#### P0-3. CI can publish a debug APK as the release artifact

**Evidence:** `.github/workflows/android-release.yml` — after `assembleRelease`, the artifact step does:

```bash
if [ -f android/app/build/outputs/apk/release/app-release.apk ]; then
  cp ... release-output/BALLIVE.apk
else
  cp android/app/build/outputs/apk/debug/app-debug.apk release-output/BALLIVE.apk
fi
```

The workflow also runs no tests, no type check, and no lint. It triggers on every push to `main` and defaults the release tag to `v2.12.0`.

**Impact:** A failed release build can silently ship a debug APK. Repeated pushes can overwrite a release. There is no quality gate between `main` and a published artifact.

**Files:** `.github/workflows/android-release.yml`.

**Fix direction:** Remove the debug fallback, require `assembleRelease` success, add type check/lint/tests before packaging, make release publication tag-driven or manual only, and separate "build artifact" from "publish release."

---

### P1 — Launch-critical

#### P1-1. Landscape fullscreen is functional but not production-hardened

**Current flow (source-verified):**

- `LiveStreamDetailsScreen.handleEnterFullscreen()` locks `LANDSCAPE`, then sets global `isFullscreen = true`.
- `SystemBarsModule.setFullscreen(true)` applies `LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS` (API 30+) / `SHORT_EDGES`, hides system bars, and uses transient-by-swipe behavior.
- `App.tsx` swaps the root to a fullscreen container and hides bottom navigation.
- `LiveStreamPlayer` renders a full-screen wrapper; the HTML `<video>` uses `object-fit: contain` inside a 100%-height viewport.
- Exit restores `PORTRAIT_UP` and portrait edge-to-edge bars.

**Gaps found:**

1. **No safe-area/cutout inset handling for fullscreen controls.** `topOverlayFullscreen` uses fixed `top: 16, left: 20, right: 20`; the exit button and title can sit under a notch or camera cutout in landscape. `LiveStreamDetailsScreen` uses `useSafeAreaInsets()` only for the portrait header, not for fullscreen chrome. This directly matches the reported "cutout/safe areas" problem.
2. **Aspect-ratio policy is implicit.** The player is `contain` in both inline and fullscreen. That preserves the source aspect ratio but leaves letterbox bars; there is no orientation-aware sizing, no `cover` option, and no handling for source resolutions that are not 16:9. "Correct aspect ratio" needs an explicit policy and a test matrix.
3. **Fullscreen state is global and screen-coupled.** `isFullscreen` lives in `NavigationContext` and is set by `LiveStreamDetailsScreen`. Rotation changes, app background/foreground, navigation, and hardware back all need to converge on the same exit path. Current unmount cleanup is present but defensive and duplicated across callbacks/effects.
4. **Android-only native bars.** On Android the native module hides system bars; on iOS only `StatusBar.setHidden` is used, so the home indicator and edge behavior are not equivalent. If iOS is a target, this needs a cross-platform policy.
5. **`MatchDetailsScreen` has no player.** "Watch Live Stream" navigates to `LiveStreamDetails`, so this is not a broken path, but it means fullscreen is reachable only through one screen. Any future inline player on Match Details would duplicate the same logic.
6. **No orientation-change listener.** If the user rotates manually while not in fullscreen, layout relies on flex and the inline 16:9 calculation. There is no explicit handling for orientation-driven remeasurement or control repositioning.

**Files to change:** `src/screens/LiveStreamDetailsScreen.tsx`, `src/components/player/LiveStreamPlayer.tsx`, `src/navigation/NavigationContext.tsx`, `App.tsx`, `android/app/src/main/java/com/piustech/ballive/SystemBarsModule.kt`, possibly `android/app/src/main/AndroidManifest.xml` and `app.json`.

**Acceptance direction:** Entering fullscreen from a live stream must fill the physical screen in landscape, hide status/navigation bars, keep the video at the correct aspect ratio without clipping essential content, keep all custom controls reachable and clear of cutouts, survive rotation/app-backgrounding, and restore portrait bars on every exit path (button, hardware back, unmount, navigation).

#### P1-2. Duplicate fixtures can still reach the UI

**Canonical primitives already exist** in `src/utils/matchStatus.ts`:

- `getCanonicalEventId()` — provider-agnostic identity from sorted team names + calendar day.
- `isSameFixture()` — direct/reversed team match with an 18-hour tolerance.
- `deduplicateMatchups()` — canonical-key + ID dedup.

**Where dedup is applied:** `CategoryMatchesScreen`, `AllLiveStreamsScreen`, `MatchDetailsScreen`, `LiveStreamDetailsScreen`.

**Where it is missing or weaker:**

- `streamingApiService.getLiveMatches()` builds live entries from DAG catalogs and Football-Data. `seenMatchIds` is keyed by provider ID (`m.id`, `fb-live-${m.id}`). The same real fixture can arrive as a DAG item and a Football-Data item with different IDs, and both survive. There is no canonical dedup pass before `cachedLiveMatches` is written.
- Upcoming dedup uses cleaned home/away team keys, not the canonical event ID, and does not include the kickoff day in the key. Two different fixtures between the same clubs on different days could collapse; the same fixture with different provider spellings may not collapse.
- `sportsApiService` scoreboard dedup uses `m.id` only. Match IDs are league-scoped (`espn-${cfg.league}-${ev.id}`), so the same ESPN event surfacing under two league feeds can produce two IDs.
- `getRecentFinishedFixtures` and `getCompetitionFixtures` dedup by `m.id` only.
- `HomeScreen` and `DiscoverScreen` do **not** call `deduplicateMatchups`; they sort and filter, so duplicates from the cache flow straight through.
- `MatchOfTheDay`, TV screens, and some category merge paths rely on their own logic.

**Impact:** Duplicate cards on Home/Discover, duplicate live entries in "All Live", duplicate related matches, and inconsistent counts. This is exactly the user-reported duplicate-match symptom.

**Files to change:** `src/services/streamingApiService.ts`, `src/services/sportsApiService.ts`, `src/utils/matchStatus.ts` (only if the canonical key needs a sport/competition tiebreaker), `src/screens/HomeScreen.tsx`, `src/screens/DiscoverScreen.tsx`, `src/screens/AllLiveStreamsScreen.tsx`, `src/screens/CategoryMatchesScreen.tsx`, `src/features/home/*`, TV screens if they consume the same caches.

**Acceptance direction:** Dedup once at the data layer before caches/listeners fire, then keep screen-level dedup as a defensive second pass. Add tests for same-ID, different-provider, reversed-home/away, same-teams-different-day, and cross-competition cases.

#### P1-3. Status handling is correct in principle but fragmented in practice

**Canonical utility:** `normalizeMatchStatus()` in `src/utils/matchStatus.ts` is authoritative and conservative:

- Future kickoff → `UPCOMING`.
- `state/post`, `completed`, `FT`, `FINAL`, `AET`, postponed/cancelled/suspended/abandoned → `FT`.
- Explicit in-play states/periods/minute → `LIVE`.
- Elapsed-time cutoff (140 min soccer, 180 basketball/hockey, 240 combat/NFL) → `FT` when the server is not `in`.

**Fragmentation found:**

- `streamingApiService` has its own `isTrulyLive` gate combining `matchedEspn.isLive`, `releaseInfo === 'LIVE'`, title prefixes, and a 140-minute `isPastMaxDuration` cutoff. A legitimate extra-time/penalty match can cross the cutoff while still live.
- `streamingApiService.convertLiveMatchToMatchup()` normalizes status, but the raw live list can still carry `status: 'LIVE'` from DAG release metadata when ESPN matching fails.
- `LiveStreamDetailsScreen` has a fallback `isLive` heuristic: `minute > 0 && minute <= 130`. An upcoming match that retained a stale minute could be treated as live.
- `MatchDetailsScreen` and `HomeScreen` have local `isLive`/`isFinished` derivations in addition to the canonical utility.
- `hasMatchEnded()` uses a different elapsed-time policy (150/190/245 min + 75 min) than `normalizeMatchStatus()` (140/180/240 min). Two utilities can disagree about the same fixture.
- Football-Data's live endpoint only returns `IN_PLAY`/`PAUSED`; if it lags, a finished match can remain in cache until the elapsed cutoff or an eviction probe.
- Playoff/extra-time fixtures are the highest-risk category because their real duration exceeds the soccer cutoff.

**Impact:** A finished match can stay "LIVE" and keep a stream tile; a live extra-time match can vanish or be relabeled; status labels can differ between Home, Match Details, and Live Stream Details.

**Files to change:** `src/utils/matchStatus.ts` (single sport-aware duration policy), `src/services/streamingApiService.ts`, `src/services/sportsApiService.ts`, `src/screens/LiveStreamDetailsScreen.tsx`, `src/screens/MatchDetailsScreen.tsx`, `src/screens/HomeScreen.tsx`, `src/screens/DiscoverScreen.tsx`, `src/features/home/LiveStreamsSection.tsx` if it derives status.

**Acceptance direction:** One normalization function, one duration policy, one `isLive`/`isFinished` derivation at the boundary. Screens consume normalized fields, not raw provider strings. Add tests for halftime, extra time, penalties, postponement, abandonment, stale ESPN `in`, and a match whose kickoff is >150 minutes ago but still legitimately live.

#### P1-4. Third-party API keys are hardcoded in the client bundle

**Evidence:** `src/config/api.ts`:

- `FOOTBALL_DATA_API_KEY: 'db6d…6687'`
- `NEWS_API_KEY: 'dd18…d563'`

`backend/app.py` also defaults `FOOTBALL_DATA_API_KEY` to the same value when the environment variable is missing.

**Impact:** The keys are extractable from the APK. They can be rate-limited, revoked, or abused, and rotation requires an app update. This is a real secret-management finding even though Firebase client config is expected to be public.

**Files:** `src/config/api.ts`, `backend/app.py`, any calls to Football-Data/NewsAPI from the client, `.env` handling, CI secrets.

**Fix direction:** Proxy those providers through the Flask backend (or Firebase Functions), keep keys server-side only, add rate limiting, and rotate the exposed keys. If a direct client call is unavoidable, document it as a public quota-limited key and add per-install abuse controls.

#### P1-5. No automated tests or test script

**Evidence:** `package.json` has scripts only `start`, `android`, `ios`, `prebuild`, `build:android`; devDependencies only `@babel/core`, `@types/react`, `typescript`. No Jest/Vitest config, no `__tests__`, no test files found.

**Impact:** The dedup, status, and fullscreen work cannot be proven fixed. Every future change is a regression risk. The 80% coverage requirement in the project standards cannot be measured.

**Fix direction:** Add `jest-expo` + `@testing-library/react-native` (or a lightweight `node:test` setup for pure utilities), a `test` script, and a `test:coverage` script. Start with the pure utilities (`matchStatus`, `fixtureValidator`, `competitionResolverService`) and service conversion logic; add component tests for the player controls and fullscreen state; add a small E2E/device checklist for orientation.

---

### P2 — Important, not necessarily launch-blocking

#### P2-1. Push notifications are implemented but not deployed or device-verified

**Evidence:** `functions/README.md` explicitly states the code is complete but has not been deployed and real device delivery has not been verified. `android/app/google-services.json` is absent; the Gradle Firebase plugin is not applied. The README lists the required Blaze plan, FCM app registration, and manual deploy steps.

**Impact:** The in-app notifications screen and "Notify When Live" promise may not produce real pushes. This is a feature-truth issue: the UI can imply a capability that is not live.

**Files:** `functions/index.js`, `functions/README.md`, `android/build.gradle`, `android/app/build.gradle`, `android/app/google-services.json`, `src/services/notificationService.ts`, `src/screens/NotificationsScreen.tsx`.

**Decision needed:** Deploy and verify before launch, or gate/disable the notification UI until the backend is live.

#### P2-2. Profile community links are placeholders

**Evidence:** `src/screens/ProfileScreen.tsx` — WhatsApp card opens `https://whatsapp.com`, TikTok card opens `https://tiktok.com`; labels are "WhatsApp Channel" / "TikTok Community". Official icons are already imported and used.

**Impact:** Users tap the cards and land on generic homepages instead of BALLIVE's channels. This is the Phase Six task.

**Files:** `src/screens/ProfileScreen.tsx` (links, labels, accessibility labels), optionally a shared `src/constants/social.ts`.

**Required values:** WhatsApp `https://whatsapp.com/channel/0029VbEbsB3GpLHWFbK6sL0Q`; TikTok `https://www.tiktok.com/@boris.the.lazy.dude`. Use `Linking.canOpenURL`/`openURL` with a graceful fallback, keep official icons, no emoji.

#### P2-3. Cleartext HTTP and broad Android permissions

**Evidence:** `AndroidManifest.xml` — `android:usesCleartextTraffic="true"`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `SYSTEM_ALERT_WINDOW`, `RECEIVE_BOOT_COMPLETED`, `allowBackup="true"`.

**Impact:** Cleartext traffic allows unencrypted streams/API calls and weakens transport security. `SYSTEM_ALERT_WINDOW` and storage permissions attract Play policy scrutiny and may be unnecessary. `allowBackup` can expose auth state depending on backup rules.

**Files:** `android/app/src/main/AndroidManifest.xml`.

**Fix direction:** Remove `usesCleartextTraffic` unless a confirmed HTTP-only stream host requires it; scope it with a network security config if it is unavoidable. Remove unused permissions. Add backup rules or set `allowBackup="false"` if profile/auth data should not be backed up.

#### P2-4. CI/release hygiene

**Evidence:** `.github/workflows/android-release.yml`:

- Runs on every push to `main`.
- No type check, lint, or tests.
- Defaults the release tag to `v2.12.0`.
- Publishes a GitHub Release on ordinary pushes.
- Uses `npm install --legacy-peer-deps` rather than a locked install.

**Impact:** Low-quality or broken builds can be published; peer-dependency drift can break reproducibility.

**Files:** `.github/workflows/android-release.yml`, `package-lock.json`.

**Fix direction:** Add a `verify` job (type check, lint, tests, release build), use `npm ci`, make publication manual/tag-only, and separate build artifacts from releases.

#### P2-5. Backend and third-party host dependency risk

**Evidence:** `backend/app.py` is a Flask service with many endpoints and a hardcoded key fallback. The client also depends on `dag.s-u.in`, `cdnlivetv.tv`, ESPN, Football-Data, NewsAPI, and TheSportsDB. There is no visible retry/timeout policy at the backend boundary in the audited snippets.

**Impact:** A provider outage, rate limit, or DNS failure can degrade live data or streams. Third-party terms of use and stream redistribution rights are also a legal/launch risk that should be reviewed separately.

**Files:** `backend/app.py`, `backend/requirements.txt`, `src/config/api.ts`, `src/services/*`.

**Fix direction:** Confirm provider terms, add timeouts/retries/backoff, add health checks and observability, and ensure the backend's key fallback is removed.

---

### P3 — Performance and polish

- `src/services/sportsApiService.ts` (3,018 lines) and `streamingApiService.ts` (1,618 lines) are very large. They work, but they are hard to test and easy to regress. Extract pure mapping/normalization functions into smaller modules as part of the dedup/status work; do not rewrite the architecture.
- `imageCacheService` is well-designed (two-level index, priority queue, atomic downloads). Keep it; use it consistently and avoid duplicate image loads in new work.
- Screens such as `MatchDetailsScreen` (1,822 lines) carry heavy derived state. The Phase Four/Three changes should extract pure selectors rather than add more inline logic.
- The WebView player uses a CDN-hosted `hls.js`. A CDN outage or CSP change can break playback. Consider bundling/pinning the script or documenting the dependency.
- The player HTML has native `<video controls>` plus custom React Native overlay controls. This can produce duplicated or conflicting control surfaces. Decide on one primary control model in Phase Two.

---

## 6. Phased Remediation Plan

Phases follow the requested order. Each phase ends with a verification gate; no phase starts before the previous gate is approved.

### Phase One — Audit & approval (this document)

**Status:** complete, awaiting approval.

**Deliverables:** this audit, the file/module list, the test strategy, and the stop point.

---

### Phase Two — Landscape fullscreen player

**Goal:** Make fullscreen playback genuinely full-screen, immersive, cutout-safe, correctly proportioned, and controllable on every exit path — without replacing the player architecture.

**Primary files:**

- `src/screens/LiveStreamDetailsScreen.tsx`
- `src/components/player/LiveStreamPlayer.tsx`
- `src/navigation/NavigationContext.tsx`
- `App.tsx`
- `android/app/src/main/java/com/piustech/ballive/SystemBarsModule.kt`
- `android/app/src/main/AndroidManifest.xml` (only if orientation/config changes are required)
- `app.json` (only if Expo orientation config must change)

**Approach:**

1. Extract a `useVideoFullscreen` hook or a small fullscreen controller that owns: orientation lock, native bar visibility, global `isFullscreen`, hardware back, unmount cleanup, app-state changes, and a single `exitFullscreen()` path.
2. Replace fixed fullscreen control offsets with `useSafeAreaInsets()` + cutout-aware padding. Ensure the title, mirror pill, and exit button never sit under a notch/camera cutout.
3. Define an explicit aspect-ratio policy: default `contain` for broadcast integrity; optionally a user-facing `cover`/fit toggle only if the product wants it. Keep the inline player at 16:9; make fullscreen orientation-aware and re-measure on rotation.
4. Decide on one control surface: either rely on the native `<video controls>` or hide them and use the RN overlay consistently. Do not ship both competing.
5. Make `SystemBarsModule` idempotent and safe on API 24–36; verify `LAYOUT_IN_DISPLAY_CUTOUT_MODE_*` behavior on notched devices.
6. Ensure every exit path restores `PORTRAIT_UP`, portrait edge-to-edge bars, and the bottom tab bar.
7. Keep the existing WebView, stream URL resolution, mirror switching, buffering watchdog, and offline/ended surfaces unchanged.

**Tests / verification:**

- Unit-test the fullscreen controller state machine (enter → rotate → background → resume → exit; enter → hardware back; enter → unmount).
- Component-test that controls receive safe-area padding and that the exit callback is invoked.
- Manual device matrix: notched Android phone, punch-hole Android phone, Android tablet, small phone, Android 14/15/16; rotate during playback; background/foreground; exit via button, back, and navigation.
- Verify no regression in inline playback, mirror switching, and "Broadcast Ended or Offline".

**Acceptance criteria:**

- Fullscreen fills the physical display in landscape with system bars hidden.
- Video keeps its correct aspect ratio; no unintended cropping or stretching.
- All controls are reachable and clear of cutouts/safe areas.
- Exit always restores portrait and the tab bar.
- No WebView reload or stream reset solely from entering/exiting fullscreen.

---

### Phase Three — Duplicate matches at the data layer

**Goal:** One canonical identity per real fixture; deduplicate before data reaches caches/listeners; keep screen dedup as a defensive second pass.

**Primary files:**

- `src/utils/matchStatus.ts` (`getCanonicalEventId`, `deduplicateMatchups`; add tests, adjust key only if evidence requires)
- `src/services/streamingApiService.ts` (live list, upcoming list, cache writes, `convertLiveMatchToMatchup`)
- `src/services/sportsApiService.ts` (scoreboard, competition fixtures, recent finished, generated IDs)
- `src/screens/HomeScreen.tsx`
- `src/screens/DiscoverScreen.tsx`
- `src/screens/AllLiveStreamsScreen.tsx`
- `src/screens/CategoryMatchesScreen.tsx`
- `src/screens/MatchDetailsScreen.tsx`
- `src/screens/LiveStreamDetailsScreen.tsx`
- `src/features/home/LiveStreamsSection.tsx` and related home selectors
- TV screens only if they consume the same caches

**Approach:**

1. Add a single `deduplicateForDisplay()` / canonical merge helper that preserves the richest record (live > upcoming > finished; has stream > no stream; verified artwork > placeholder).
2. Apply canonical dedup in `streamingApiService` before assigning `cachedLiveMatches` / `cachedUpcomingMatches` and before notifying listeners.
3. Apply canonical dedup in `sportsApiService` at the scoreboard/competition/recent-finished boundaries, not just per-league ID sets.
4. Expand the canonical key only if needed: sport + sorted teams + EAT calendar day is the current policy. Add competition as a tiebreaker only when the same teams can legitimately play twice in a day (rare; document the decision).
5. Replace upcoming's cleaned-team-key dedup with the canonical key.
6. Add a final defensive `deduplicateMatchups` in Home/Discover and any remaining list consumers.
7. Preserve the existing API/DTO shapes; do not rename fields or change navigation contracts.

**Tests:**

- Same provider ID → one result.
- Same fixture from DAG + Football-Data with different IDs → one result.
- Reversed home/away spellings → one result.
- Same teams on different days → two results.
- Same teams in different competitions on the same day → documented behavior (likely two results if genuinely different fixtures).
- Dedup preserves the live record over the upcoming record and the stream-bearing record over the placeholder.

**Acceptance criteria:**

- No duplicate fixture cards on Home, Discover, All Live, Category, Match Details, or Live Stream Details.
- Counts and "More Matches" lists are stable.
- No valid fixture is dropped by an over-aggressive key.

---

### Phase Four — Correct finished/live status

**Goal:** One status derivation, one duration policy, consistent labels everywhere.

**Primary files:**

- `src/utils/matchStatus.ts` (`normalizeMatchStatus`, `hasMatchEnded`; unify duration policy)
- `src/services/streamingApiService.ts`
- `src/services/sportsApiService.ts`
- `src/screens/LiveStreamDetailsScreen.tsx`
- `src/screens/MatchDetailsScreen.tsx`
- `src/screens/HomeScreen.tsx`
- `src/screens/DiscoverScreen.tsx`
- Any component that reads `status`, `isLive`, `isFinished`, `playTime`, or `minute`

**Approach:**

1. Define sport-aware maximum durations in one place, including extra time and penalties for knockout soccer. Use a generous "unknown/live" window rather than evicting a legitimately live match.
2. Make `normalizeMatchStatus` the only status derivation. Screens should consume normalized `status`/`isLive`/`isFinished` fields, not re-derive from raw provider strings.
3. Remove or narrow heuristic fallbacks such as `minute > 0 && minute <= 130`; if a fallback is needed, require corroborating live evidence.
4. Ensure `hasMatchEnded` delegates to the same duration policy as `normalizeMatchStatus`.
5. Fix the streaming service's `isTrulyLive` gate so authoritative live state wins over stale release metadata; do not evict an extra-time match at 140 minutes.
6. Ensure finished matches are evicted from live caches and stream tiles, and that the UI shows a clear FT/ended state without a playable stream.
7. Keep the existing "Broadcast Ended or Offline" and "Match Concluded" surfaces.

**Tests:**

- Upcoming → kickoff passes → live → halftime → full time.
- Extra time + penalties remains live until the final whistle.
- Postponed/cancelled/suspended/abandoned → finished/void, not live.
- Stale ESPN `in` + kickoff >150 minutes ago → finished.
- Stale DAG `releaseInfo: LIVE` + authoritative FT → finished.
- Same fixture shows the same status on Home, Match Details, and Live Stream Details.
- Upcoming match with a stale minute is not marked live.

**Acceptance criteria:**

- No finished match remains "LIVE" or playable.
- No live match disappears solely because it passed a regulation-time cutoff.
- Status labels and colors are consistent across every surface.

---

### Phase Five — Performance and smoothness

**Goal:** Improve perceived speed and scrolling without architectural replacement.

**Primary files:**

- `src/services/imageCacheService.ts` (use consistently; do not replace)
- `src/services/matchArtworkEnricher.ts`
- `src/services/startupPreloader.ts`
- `src/screens/HomeScreen.tsx`, `DiscoverScreen.tsx`, `MatchDetailsScreen.tsx`, `LiveStreamDetailsScreen.tsx`
- Heavy list components in `src/features/*`
- `src/services/sportsApiService.ts` / `streamingApiService.ts` (extract pure mapping and memoize)

**Approach:**

1. Profile startup, tab switch, list scroll, and detail open with the existing app on a mid-range Android device.
2. Reduce unnecessary re-renders: stable selectors, memoized derived lists, `React.memo` on heavy cards, `useCallback` for handlers passed to lists.
3. Avoid duplicate network/image work: canonical dedup first, then image cache priorities.
4. Cap concurrent enrichment and keep background probes off the critical path.
5. Extract large pure mapping blocks from the 1,600–3,000-line services into focused modules only where it reduces risk for Phases Three/Four.
6. Do not add a new state-management library or rewrite navigation.

**Acceptance criteria:**

- Cold start and tab switch are measurably no worse than baseline; scroll is smooth on a mid-range device.
- No new duplicate fetches or image downloads introduced.
- No regression in live updates or stream playback.

---

### Phase Six — Profile social links

**Goal:** Wire the real WhatsApp and TikTok destinations with recognizable icons, no emojis, and a safe external-link fallback.

**Primary files:**

- `src/screens/ProfileScreen.tsx`
- Optional: `src/constants/social.ts` for shared URLs/labels

**Changes:**

- WhatsApp: `https://whatsapp.com/channel/0029VbEbsB3GpLHWFbK6sL0Q`, label "WhatsApp Channel", accessibility label "Join BALLIVE on WhatsApp".
- TikTok: `https://www.tiktok.com/@boris.the.lazy.dude`, label "TikTok", accessibility label "Follow BALLIVE on TikTok".
- Keep `WhatsAppOfficialIcon` and `TikTokOfficialIcon`; no emoji.
- Use a shared `openExternalUrl()` helper with `Linking.canOpenURL`/`openURL` and a graceful failure state (alert or in-app fallback). Do not swallow errors silently.
- Keep the existing card layout and responsive sizing.

**Tests:**

- Unit-test the URL constants and the external-link helper's success/failure branches.
- Component-test that each card calls the helper with the correct URL and has the correct accessibility label.
- Manual check that both links open in the browser/app on Android.

---

### Phase Seven — Verification and release gate

**Goal:** Prove the changes work; do not claim unexecuted tests.

**Steps:**

1. Add the test tooling and scripts (from Phase One/P1-5).
2. Run, in order:
   - `npx tsc --noEmit`
   - lint (add ESLint if absent)
   - unit/integration tests with coverage
   - `./gradlew :app:assembleRelease` with a real release keystore
3. Manual device matrix:
   - Android 14/15/16, notched and punch-hole phones, tablet
   - Live stream: inline → fullscreen → rotate → background → resume → exit
   - Finished match: no live tile, no playable stream, FT labels consistent
   - Duplicate fixture scenarios: DAG + Football-Data, reversed teams, cross-league
   - Profile links: both destinations, offline/failure fallback
4. Produce a verification report with exact commands, results, and any unverified items.
5. Only after the gate passes: commit, tag, and publish. No automatic push until explicitly approved.

---

## 7. Files / Modules to Modify (Consolidated)

| Phase | File | Why |
|---|---|---|
| 2 | `src/screens/LiveStreamDetailsScreen.tsx` | Fullscreen entry/exit, safe-area controls, orientation, cleanup |
| 2 | `src/components/player/LiveStreamPlayer.tsx` | Fullscreen sizing, aspect ratio, control surface |
| 2 | `src/navigation/NavigationContext.tsx` | Single fullscreen state/exit path |
| 2 | `App.tsx` | Fullscreen root and tab-bar hiding |
| 2 | `android/app/src/main/java/com/piustech/ballive/SystemBarsModule.kt` | Immersive bars, cutout modes, idempotency |
| 2 | `android/app/src/main/AndroidManifest.xml` | Orientation/config only if required |
| 2 | `app.json` | Orientation config only if required |
| 3 | `src/utils/matchStatus.ts` | Canonical identity/dedup; tests |
| 3 | `src/services/streamingApiService.ts` | Dedup before cache/listener writes |
| 3 | `src/services/sportsApiService.ts` | Dedup at scoreboard/competition/finished boundaries |
| 3 | `src/screens/HomeScreen.tsx`, `DiscoverScreen.tsx` | Defensive dedup |
| 3 | `src/screens/AllLiveStreamsScreen.tsx`, `CategoryMatchesScreen.tsx` | Consistent dedup |
| 3 | `src/screens/MatchDetailsScreen.tsx`, `LiveStreamDetailsScreen.tsx` | Related-match dedup |
| 4 | `src/utils/matchStatus.ts` | Single duration policy; normalized fields |
| 4 | `src/services/streamingApiService.ts` | `isTrulyLive`, eviction, extra time |
| 4 | `src/services/sportsApiService.ts` | Status mapping, finished index |
| 4 | `src/screens/LiveStreamDetailsScreen.tsx`, `MatchDetailsScreen.tsx`, `HomeScreen.tsx`, `DiscoverScreen.tsx` | Consume normalized status only |
| 5 | `src/services/imageCacheService.ts`, `matchArtworkEnricher.ts`, `startupPreloader.ts` | Consistent, bounded enrichment |
| 5 | Heavy screens/features | Memoization, render reduction |
| 6 | `src/screens/ProfileScreen.tsx` | Real URLs, labels, external-link fallback |
| 6 | `src/constants/social.ts` (new, optional) | Shared URLs/labels |
| 7 | `package.json`, test config, `.github/workflows/android-release.yml` | Test tooling, type/lint/test gate |
| 7 | `android/app/build.gradle`, `android/build.gradle` | Release signing, target SDK |
| 7 | `android/app/src/main/AndroidManifest.xml` | Cleartext/permissions/backup |
| 7 | `src/config/api.ts`, `backend/app.py` | Remove hardcoded keys; proxy/rotate |
| 7 | `functions/*`, Gradle Firebase plugin, `google-services.json` | Deploy or gate notifications |

---

## 8. Test Strategy & Tooling

**Recommended stack:** `jest-expo` preset + `@testing-library/react-native` + `@testing-library/jest-native` (or the current equivalent). For pure TypeScript utilities, plain Jest is sufficient. For the Flask backend, `pytest` + `requests` mocks if backend changes are in scope.

**Test pyramid for this work:**

1. **Unit (highest value):**
   - `matchStatus`: normalization, duration policy, canonical IDs, dedup, `hasMatchEnded`.
   - `fixtureValidator`, `competitionResolverService`, `sportBackgroundResolver`.
   - Service mapping/conversion functions extracted or exported for testing.
2. **Integration:**
   - `streamingApiService` and `sportsApiService` with mocked `fetch`/ESPN/Football-Data/DAG responses: duplicate merge, status transitions, cache writes, listener notifications.
3. **Component:**
   - Fullscreen controller/player controls: safe-area padding, exit callback, aspect-ratio styles, no duplicate control surfaces.
   - Profile cards: correct URLs, accessibility labels, failure fallback.
4. **Manual device matrix (required for fullscreen):**
   - Notch/punch-hole, Android 14/15/16, rotation, background/resume, hardware back, stream mirror switch.
5. **Optional E2E:** Playwright is **not** appropriate for this native app unless a web target exists. Use a device/emulator script or a manual checklist; do not claim Playwright coverage for native screens.

**Coverage policy:** target ≥80% for the pure utilities and service conversion modules touched in Phases Three/Four. Do not chase coverage on large legacy screens; extract pure logic first.

**No false claims:** every phase report must state exactly which commands ran, which passed, and which were not run.

---

## 9. Work Preservation Guardrails

These pre-existing uncommitted changes must be preserved and must not be overwritten, reverted, or reformatted during the remediation:

**Modified:**

- `src/tv/components/TVFocusable.tsx`
- `src/tv/components/TVFrostedHeader.tsx`
- `src/tv/components/TVGlassNav.tsx`
- `src/tv/screens/TVHomeScreen.tsx`
- `src/tv/screens/TVNewsScreen.tsx`
- `src/tv/screens/TVSplashScreen.tsx`

**Untracked:**

- `backend/STREAMING_API_PLAYBOOK.md`
- `src/tv/components/TVMatchOfTheDayBento.tsx`

**Rules for all phases:**

- No `git pull`, merge, rebase, reset, or force-push.
- No automatic commit or push; ask before each commit.
- Do not touch TV files unless a phase explicitly requires it.
- Keep the existing custom navigation, streaming integrations, and visual language.
- Prefer targeted edits and small modules over rewrites.
- Before any phase, re-check `git status` and record the current HEAD.

---

## 10. Decisions Needed Before Phase Two

1. **Aspect ratio policy:** Is `contain` (letterbox, no cropping) the required default for fullscreen, or should the player offer `cover`/fill for certain streams? "Correct aspect ratio" needs a concrete definition.
2. **iOS scope:** Is iOS a launch target? If yes, the fullscreen system-bar strategy needs an iOS-specific implementation, not just the Android module.
3. **Notification truth:** Deploy Firebase Functions before launch, or hide/disable notification promises until deployed?
4. **Release path:** Google Play, direct APK distribution, or both? This determines the target SDK, signing, and CI gate requirements.
5. **Key rotation:** Are the exposed Football-Data/NewsAPI keys already rotated, and is a backend proxy acceptable for launch?
6. **Dedup policy:** When the same teams play twice on the same calendar day in different competitions, should both fixtures be shown? The current canonical key would collapse them; this needs a product decision.

---

## 11. Stop Point

This audit and plan are complete. **No app changes have been made.** The next step is approval of:

- Phase Two scope and the aspect-ratio policy,
- the test tooling choice,
- the release/signing approach,
- and the notification/key decisions above.

Once approved, Phase Two will begin with the fullscreen controller and device verification, and will stop again before Phase Three.
