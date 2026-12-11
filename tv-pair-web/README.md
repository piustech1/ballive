# BALLIVE TV Sign In

The companion web page for signing in to the BALLIVE Android TV app — the same
device-pairing flow Netflix/YouTube use: the TV shows a code (and a QR code),
you open this site on your phone, sign in with your existing BALLIVE account,
and the TV signs itself in automatically.

Talks to the same Firebase project as the mobile and TV apps, through three
Cloud Functions (`createPairingCode`, `getPairingStatus`, `approvePairing` in
`../functions/index.js`) — no separate backend.

## Run locally

```bash
cd tv-pair-web
npm install
npm run dev
```

## Deploy to Vercel

Deployed as a Vercel project (`ballive-tv-pair`, imported from this repo with
Root Directory set to `tv-pair-web`) connected to GitHub — every push to `main`
auto-deploys. Live at **ballive-tv-pair.vercel.app**.

### After any future redeploy to a *different* domain

1. **Firebase authorized domains** — Firebase Console → Authentication → Settings →
   Authorized domains → Add the domain. Without this, sign-in/sign-up on this
   site fails with `auth/unauthorized-domain`.
2. **The TV app's `PAIRING_HOST`** — update the constant in
   `../src/tv/screens/TVAuthPairingScreen.tsx` to match. This is what's shown on
   the TV screen and encoded into the QR code.
