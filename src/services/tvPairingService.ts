import { getFunctions, httpsCallable } from 'firebase/functions';
import { signInWithCustomToken } from 'firebase/auth';
import app, { firebaseAuth } from '../config/firebase';

const functions = getFunctions(app);

export interface PairingCode {
  code: string;
  expiresAt: number;
}

export type PairingStatus =
  | { status: 'pending' }
  | { status: 'expired' }
  | { status: 'approved'; customToken: string };

/**
 * Requests a fresh one-time pairing code from the Cloud Function. No auth required — this is
 * the unauthenticated side of the Netflix/YouTube-style TV login flow.
 */
export async function createPairingCode(): Promise<PairingCode> {
  const call = httpsCallable<unknown, PairingCode>(functions, 'createPairingCode');
  const result = await call();
  return result.data;
}

/**
 * Polls whether the code has been approved from the companion site yet. Once approved, the
 * response carries a short-lived Firebase custom token minted server-side (Admin SDK) — the TV
 * signs in with it directly via signInWithCustomToken, same Firebase project as mobile.
 */
export async function pollPairingStatus(code: string): Promise<PairingStatus> {
  const call = httpsCallable<{ code: string }, PairingStatus>(functions, 'getPairingStatus');
  const result = await call({ code });
  return result.data;
}

export async function completeTVSignIn(customToken: string): Promise<void> {
  await signInWithCustomToken(firebaseAuth, customToken);
}
