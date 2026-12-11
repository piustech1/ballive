import React, { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { auth } from './firebase';

type Step = 'code' | 'auth' | 'approving' | 'success' | 'error';
type AuthMode = 'login' | 'signup';

function getInitialCode(): string {
  const params = new URLSearchParams(window.location.search);
  return (params.get('code') || '').toUpperCase().slice(0, 6);
}

function friendlyAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'That email address doesn’t look right.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with that email — try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

export default function App() {
  const [code, setCode] = useState(getInitialCode());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('code');
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, u => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (code.length === 6 && user) {
      approve();
    } else if (code.length === 6 && !user) {
      setStep('auth');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user]);

  async function approve() {
    setStep('approving');
    setResultMessage(null);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/approvePairing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ code }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not approve this code — it may have expired.');
      }
      setStep('success');
    } catch (err: any) {
      setStep('error');
      setResultMessage(err?.message || 'Could not approve this code — it may have expired.');
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setFormError(friendlyAuthError(err?.code || ''));
    } finally {
      setSubmitting(false);
    }
  }

  function handleCodeContinue(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return;
    if (user) {
      approve();
    } else {
      setStep('auth');
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.wordmark}>ballive</div>

        {step === 'code' && (
          <form onSubmit={handleCodeContinue}>
            <h1 style={styles.title}>Sign in your TV</h1>
            <p style={styles.subtitle}>Enter the 6-character code shown on your television.</p>
            <input
              style={styles.codeInput}
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
              placeholder="XXXXXX"
              autoFocus
              autoCapitalize="characters"
              autoCorrect="off"
            />
            <button style={styles.primaryButton} type="submit" disabled={code.length !== 6}>
              Continue
            </button>
          </form>
        )}

        {step === 'auth' && (
          <form onSubmit={handleAuthSubmit}>
            <h1 style={styles.title}>{mode === 'login' ? 'Sign in' : 'Create your account'}</h1>
            <p style={styles.subtitle}>
              Code <strong style={{ color: '#fff' }}>{code}</strong> — sign in with your BALLIVE account to finish.
            </p>
            <input
              style={styles.input}
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email"
              autoComplete="email"
              required
            />
            <input
              style={styles.input}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
            {formError && <p style={styles.errorText}>{formError}</p>}
            <button style={styles.primaryButton} type="submit" disabled={submitting}>
              {submitting ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
            <button
              type="button"
              style={styles.linkButton}
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setFormError(null);
              }}
            >
              {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </form>
        )}

        {step === 'approving' && (
          <div style={styles.statusBlock}>
            <div style={styles.spinner} />
            <p style={styles.subtitle}>Confirming on your TV…</p>
          </div>
        )}

        {step === 'success' && (
          <div style={styles.statusBlock}>
            <div style={styles.successIcon}>✓</div>
            <h1 style={styles.title}>Your TV is ready</h1>
            <p style={styles.subtitle}>You can put your phone away — BALLIVE is loading on your television.</p>
          </div>
        )}

        {step === 'error' && (
          <div style={styles.statusBlock}>
            <h1 style={styles.title}>Couldn’t finish sign in</h1>
            <p style={styles.errorText}>{resultMessage}</p>
            <button
              style={styles.primaryButton}
              onClick={() => {
                setStep('code');
                setCode('');
              }}
            >
              Start over
            </button>
          </div>
        )}

        {user && step !== 'approving' && step !== 'success' && (
          <button style={styles.linkButton} onClick={() => signOut(auth)}>
            Not {user.email}? Sign out
          </button>
        )}
      </div>
    </div>
  );
}

const violet = '#7952FC';

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#0E0D14',
    fontFamily: "'Hanken Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    background: '#181524',
    borderRadius: 20,
    padding: '36px 32px',
    boxShadow: '0 30px 60px -20px rgba(0,0,0,0.5)',
  },
  wordmark: {
    fontSize: 22,
    fontWeight: 800,
    color: '#fff',
    letterSpacing: 0.5,
    marginBottom: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: 800,
    color: '#fff',
    margin: '0 0 8px',
  },
  subtitle: {
    fontSize: 14,
    color: '#9A97B8',
    lineHeight: 1.5,
    margin: '0 0 24px',
  },
  codeInput: {
    width: '100%',
    boxSizing: 'border-box',
    fontSize: 28,
    fontWeight: 800,
    letterSpacing: 6,
    textAlign: 'center',
    color: '#fff',
    background: '#131020',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: '16px 12px',
    marginBottom: 20,
    textTransform: 'uppercase',
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    fontSize: 15,
    color: '#fff',
    background: '#131020',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: '14px 16px',
    marginBottom: 12,
  },
  primaryButton: {
    width: '100%',
    fontSize: 15,
    fontWeight: 700,
    color: '#fff',
    background: violet,
    border: 'none',
    borderRadius: 12,
    padding: '14px 0',
    cursor: 'pointer',
    marginTop: 4,
  },
  linkButton: {
    display: 'block',
    width: '100%',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: 600,
    color: '#9A97B8',
    background: 'transparent',
    border: 'none',
    padding: '14px 0 0',
    cursor: 'pointer',
  },
  errorText: {
    fontSize: 13,
    color: '#FF8A8A',
    marginBottom: 16,
    lineHeight: 1.5,
  },
  statusBlock: {
    textAlign: 'center',
  },
  spinner: {
    width: 32,
    height: 32,
    margin: '0 auto 20px',
    borderRadius: '50%',
    border: `3px solid rgba(121,82,252,0.25)`,
    borderTopColor: violet,
    animation: 'spin 0.8s linear infinite',
  },
  successIcon: {
    width: 56,
    height: 56,
    margin: '0 auto 20px',
    borderRadius: '50%',
    background: '#22C55E',
    color: '#fff',
    fontSize: 28,
    fontWeight: 800,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};
