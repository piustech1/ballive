/**
 * BALLIVE Authentication Service
 * Thin wrapper around Firebase Auth (email/password) + a minimal Firestore
 * profile/username store, so Login accepts either a username or an email
 * exactly as specified for the Login screen.
 */
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  ref,
  get,
  set,
  serverTimestamp,
} from 'firebase/database';
import { firebaseAuth, firebaseDb, isFirebaseConfigured } from '../config/firebase';

export class AuthServiceError extends Error {
  constructor(message: string, public code: string = 'unknown') {
    super(message);
  }
}

function assertConfigured() {
  if (!isFirebaseConfigured) {
    throw new AuthServiceError(
      'Authentication is not configured yet. Add your Firebase project keys to src/config/firebase.ts.',
      'not-configured'
    );
  }
}

const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function friendlyAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect username/email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/email-already-in-use':
      return 'That email is already registered. Try logging in instead.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

export interface SignUpInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export interface LoginInput {
  identifier: string; // username OR email
  password: string;
}

/** Looks up the email bound to a username, used to resolve Login's "Username or Email" field. */
async function resolveEmailForIdentifier(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (looksLikeEmail(trimmed)) {
    return trimmed.toLowerCase();
  }
  const usernameLower = normalizeUsername(trimmed);
  const snapshot = await get(ref(firebaseDb, `usernames/${usernameLower}`));
  if (!snapshot.exists()) {
    throw new AuthServiceError('Incorrect username/email or password.', 'auth/invalid-credential');
  }
  const email = snapshot.val()?.email;
  if (!email) {
    throw new AuthServiceError('Incorrect username/email or password.', 'auth/invalid-credential');
  }
  return email as string;
}

export async function login({ identifier, password }: LoginInput): Promise<void> {
  assertConfigured();
  if (!identifier.trim() || !password) {
    throw new AuthServiceError('Enter your username/email and password.', 'validation');
  }

  let email: string;
  try {
    email = await resolveEmailForIdentifier(identifier);
  } catch (err) {
    if (err instanceof AuthServiceError) throw err;
    throw new AuthServiceError('Unable to reach BALLIVE servers. Check your connection.', 'network');
  }

  try {
    await signInWithEmailAndPassword(firebaseAuth, email, password);
  } catch (err: any) {
    throw new AuthServiceError(friendlyAuthError(err?.code), err?.code || 'unknown');
  }
}

export async function signUp({ fullName, username, email, password }: SignUpInput): Promise<void> {
  assertConfigured();

  const cleanName = fullName.trim();
  const usernameLower = normalizeUsername(username);
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName) {
    throw new AuthServiceError('Enter your full name.', 'validation');
  }
  if (!USERNAME_PATTERN.test(usernameLower)) {
    throw new AuthServiceError('Username must be 3-20 characters: letters, numbers, "_" or ".".', 'validation');
  }
  if (!looksLikeEmail(cleanEmail)) {
    throw new AuthServiceError('Enter a valid email address.', 'validation');
  }
  if (password.length < 6) {
    throw new AuthServiceError('Password must be at least 6 characters.', 'validation');
  }

  const existingUsername = await get(ref(firebaseDb, `usernames/${usernameLower}`));
  if (existingUsername.exists()) {
    throw new AuthServiceError('That username is already taken.', 'username-taken');
  }

  let createdUser: FirebaseUser | null = null;
  try {
    const credential = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, password);
    createdUser = credential.user;
    await updateProfile(credential.user, { displayName: cleanName });

    await set(ref(firebaseDb, `usernames/${usernameLower}`), {
      uid: credential.user.uid,
      email: cleanEmail,
    });
    await set(ref(firebaseDb, `users/${credential.user.uid}`), {
      fullName: cleanName,
      username: usernameLower,
      email: cleanEmail,
      createdAt: serverTimestamp(),
    });
  } catch (err: any) {
    // Roll back the freshly created auth account if profile provisioning failed,
    // so a half-created account never blocks the email/username from being retried.
    if (createdUser) {
      try {
        await createdUser.delete();
      } catch {
        // best-effort rollback only
      }
    }
    if (err instanceof AuthServiceError) throw err;
    throw new AuthServiceError(friendlyAuthError(err?.code), err?.code || 'unknown');
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  assertConfigured();
  if (!looksLikeEmail(email)) {
    throw new AuthServiceError('Enter your email address above first.', 'validation');
  }
  try {
    await sendPasswordResetEmail(firebaseAuth, email.trim().toLowerCase());
  } catch (err: any) {
    throw new AuthServiceError(friendlyAuthError(err?.code), err?.code || 'unknown');
  }
}

export async function logout(): Promise<void> {
  assertConfigured();
  await signOut(firebaseAuth);
}

export function subscribeToAuthState(callback: (user: FirebaseUser | null) => void): () => void {
  if (!isFirebaseConfigured) {
    // No backend configured: never block the app behind a spinner — treat as logged out.
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(firebaseAuth, callback);
}

export function getCurrentUser(): FirebaseUser | null {
  return isFirebaseConfigured ? firebaseAuth.currentUser : null;
}
