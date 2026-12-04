/**
 * BALLIVE Firebase Configuration
 * Powers real user authentication (email/password) and the minimal account
 * profile store (username + full name) backing the Login / Sign Up screens.
 *
 * Fill in the values below from: Firebase Console -> Project Settings -> General
 * -> Your apps -> Web app config. These are public client identifiers (safe to
 * ship in the app bundle) — they are not secrets.
 */
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, Auth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: 'AIzaSyCjSZMpQwbsFceAjhw7CjYdTGgmmpYPKLQ',
  authDomain: 'ballive.firebaseapp.com',
  databaseURL: 'https://ballive-default-rtdb.firebaseio.com',
  projectId: 'ballive',
  storageBucket: 'ballive.firebasestorage.app',
  messagingSenderId: '876479770500',
  appId: '1:876479770500:web:8f586b0a0c0739567cb7d1',
};

export const isFirebaseConfigured = true;

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// initializeAuth throws if called twice (e.g. Fast Refresh) — fall back to getAuth via getApp() reuse.
let auth: Auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  // Already initialized (hot reload) — re-import lazily to avoid a require cycle at module scope.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  auth = require('firebase/auth').getAuth(app);
}

export const firebaseAuth = auth;
export const firebaseDb = getDatabase(app);
export default app;
