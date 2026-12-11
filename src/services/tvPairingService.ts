import { signInWithCustomToken } from 'firebase/auth';
import { firebaseAuth } from '../config/firebase';

const API_BASE = 'https://ballive-tv-pair.vercel.app/api';

export interface PairingCode {
  code: string;
  expiresAt: number;
}

export type PairingStatus =
  | { status: 'pending' }
  | { status: 'expired' }
  | { status: 'approved'; customToken: string };

async function postJson<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Request to ${path} failed`);
  }
  return data as T;
}

/**
 * Requests a fresh one-time pairing code from the Vercel API (free-tier serverless function —
 * no Firebase Blaze plan required). No auth needed — this is the unauthenticated side of the
 * Netflix/YouTube-style TV login flow.
 */
export async function createPairingCode(): Promise<PairingCode> {
  return postJson<PairingCode>('createPairingCode');
}

/**
 * Polls whether the code has been approved from the companion site yet. Once approved, the
 * response carries a short-lived Firebase custom token minted server-side (Admin SDK) — the TV
 * signs in with it directly via signInWithCustomToken, same Firebase project as mobile.
 */
export async function pollPairingStatus(code: string): Promise<PairingStatus> {
  return postJson<PairingStatus>('getPairingStatus', { code });
}

export async function completeTVSignIn(customToken: string): Promise<void> {
  await signInWithCustomToken(firebaseAuth, customToken);
}
