import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFunctions } from 'firebase/functions';

// Same public BALLIVE Firebase project as the mobile/TV app (src/config/firebase.ts) —
// these are public client identifiers, safe to ship, not secrets.
const firebaseConfig = {
  apiKey: 'AIzaSyCjSZMpQwbsFceAjhw7CjYdTGgmmpYPKLQ',
  authDomain: 'ballive.firebaseapp.com',
  databaseURL: 'https://ballive-default-rtdb.firebaseio.com',
  projectId: 'ballive',
  storageBucket: 'ballive.firebasestorage.app',
  messagingSenderId: '876479770500',
  appId: '1:876479770500:web:8f586b0a0c0739567cb7d1',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const functions = getFunctions(app);
