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

You'll need your own Vercel account for this step — sign in at vercel.com first.

```bash
npm install -g vercel
cd tv-pair-web
vercel
```

Follow the prompts (link or create a project, accept the detected Vite settings).
Vercel will give you a URL like `ballive-tv-xxxx.vercel.app`.

### Two things to update after your first deploy

1. **Firebase authorized domains** — Firebase Console → Authentication → Settings →
   Authorized domains → Add your Vercel domain. Without this, sign-in/sign-up on
   this site will fail with `auth/unauthorized-domain`.
2. **The TV app's `PAIRING_HOST`** — open
   `../src/tv/screens/TVAuthPairingScreen.tsx` and update the `PAIRING_HOST`
   constant to your real Vercel domain (it's currently a placeholder,
   `ballive-tv.vercel.app`). This is what's shown on the TV screen and encoded
   into the QR code.

Once you're ready for a permanent domain instead of the vercel.app one, add it
under the Vercel project's Domains tab and repeat both steps above with the new
domain.
