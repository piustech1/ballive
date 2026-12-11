import admin from 'firebase-admin';

/**
 * Shared Admin SDK init for the pairing API routes (Vercel serverless functions, Node runtime).
 * Free-tier alternative to Firebase Cloud Functions, which require the Blaze plan (a card on
 * file) purely to enable the APIs — Vercel's Hobby tier needs no billing at all. Same
 * `firebase-admin` library, same project, just a different trusted-server host.
 *
 * Expects FIREBASE_SERVICE_ACCOUNT (the full downloaded service-account JSON, as one env var)
 * set in the Vercel project's Environment Variables.
 */
function getAdminApp(): admin.app.App {
  if (admin.apps.length > 0) {
    return admin.apps[0] as admin.app.App;
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT environment variable is not set.');
  }

  const serviceAccount = JSON.parse(raw);

  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: 'https://ballive-default-rtdb.firebaseio.com',
  });
}

export function getDb() {
  return getAdminApp().database();
}

export function getAdminAuth() {
  return getAdminApp().auth();
}

/** Verifies the caller's Firebase ID token (sent as "Bearer <token>") and returns their uid. */
export async function requireAuth(authorizationHeader: string | undefined): Promise<string> {
  const token = authorizationHeader?.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    throw new Error('UNAUTHENTICATED');
  }
  const decoded = await getAdminAuth().verifyIdToken(token);
  return decoded.uid;
}
