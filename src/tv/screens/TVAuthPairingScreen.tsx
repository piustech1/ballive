import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { BalliveWordmark } from '../../components/common/BalliveWordmark';
import { TVAuthVideoBackdrop } from '../components/TVAuthVideoBackdrop';
import { TVFocusable } from '../components/TVFocusable';
import { TVType, TV_SAFE_MARGIN } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import {
  createPairingCode,
  pollPairingStatus,
  completeTVSignIn,
} from '../../services/tvPairingService';

const POLL_INTERVAL_MS = 3000;
const PAIRING_HOST = 'ballive-tv-pair.vercel.app';

export const TVAuthPairingScreen: React.FC = () => {
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  const requestNewCode = useCallback(async () => {
    setError(null);
    try {
      const result = await createPairingCode();
      if (!isMountedRef.current) return;
      setCode(result.code);
      setExpiresAt(result.expiresAt);
    } catch {
      if (isMountedRef.current) {
        setError('Could not reach BALLIVE. Check the TV’s internet connection and try again.');
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    requestNewCode();
    return () => {
      isMountedRef.current = false;
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [requestNewCode]);

  useEffect(() => {
    if (!code) return;

    pollRef.current = setInterval(async () => {
      if (!isMountedRef.current) return;

      if (expiresAt && Date.now() > expiresAt) {
        if (pollRef.current) clearInterval(pollRef.current);
        requestNewCode();
        return;
      }

      try {
        const result = await pollPairingStatus(code);
        if (!isMountedRef.current) return;

        if (result.status === 'approved') {
          if (pollRef.current) clearInterval(pollRef.current);
          setIsSigningIn(true);
          await completeTVSignIn(result.customToken);
        } else if (result.status === 'expired') {
          if (pollRef.current) clearInterval(pollRef.current);
          requestNewCode();
        }
      } catch {
        // transient network hiccup — the interval just tries again
      }
    }, POLL_INTERVAL_MS);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [code, expiresAt, requestNewCode]);

  return (
    <View style={styles.container}>
      <TVAuthVideoBackdrop />
      <View style={styles.content}>
        <View style={styles.left}>
          <BalliveWordmark width={170} style={{ marginBottom: 28 }} />
          <Text style={styles.title}>Sign in with your phone</Text>
          <Text style={styles.subtitle}>
            Go to <Text style={styles.subtitleStrong}>{PAIRING_HOST}</Text> on your phone or computer and
            enter this code to continue.
          </Text>

          {error ? (
            <View style={styles.errorBlock}>
              <Text style={styles.errorText}>{error}</Text>
              <TVFocusable style={styles.retryButton} onPress={requestNewCode} accessibilityRole="button">
                <Text style={styles.retryText}>Try again</Text>
              </TVFocusable>
            </View>
          ) : isSigningIn ? (
            <View style={styles.statusRow}>
              <ActivityIndicator color={Colors.categoryPremierLeague} />
              <Text style={styles.statusText}>Signed in — loading BALLIVE…</Text>
            </View>
          ) : code ? (
            <>
              <View style={styles.codeRow}>
                {code.split('').map((char, i) => (
                  <View key={i} style={styles.codeBox}>
                    <Text style={styles.codeChar}>{char}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.statusRow}>
                <View style={styles.pulseDot} />
                <Text style={styles.statusText}>Waiting for confirmation…</Text>
              </View>
            </>
          ) : (
            <View style={styles.statusRow}>
              <ActivityIndicator color={Colors.categoryPremierLeague} />
              <Text style={styles.statusText}>Generating your code…</Text>
            </View>
          )}
        </View>

        {code && !isSigningIn && !error ? (
          <View style={styles.qrWrap}>
            <View style={styles.qrCard}>
              <QRCode value={`https://${PAIRING_HOST}?code=${code}`} size={180} backgroundColor="#FFFFFF" color="#0E0D14" />
            </View>
            <Text style={styles.qrCaption}>Or scan with your phone camera</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: TV_SAFE_MARGIN,
  },
  left: {
    maxWidth: '52%',
  },
  title: {
    fontSize: TVType.title,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: TVType.bodySmall,
    color: Colors.textSecondary,
    lineHeight: 26,
    marginBottom: 32,
    maxWidth: 520,
  },
  subtitleStrong: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  codeRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 28,
  },
  codeBox: {
    width: 56,
    height: 72,
    borderRadius: 10,
    backgroundColor: Colors.surfaceCard,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeChar: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pulseDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.categoryPremierLeague,
  },
  statusText: {
    fontSize: TVType.caption,
    color: Colors.textMuted,
  },
  errorBlock: {
    maxWidth: 480,
  },
  errorText: {
    fontSize: TVType.bodySmall,
    color: '#FF8A8A',
    marginBottom: 18,
    lineHeight: 24,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    backgroundColor: Colors.categoryPremierLeague,
  },
  retryText: {
    fontSize: TVType.bodySmall,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  qrWrap: {
    marginLeft: 'auto',
    alignItems: 'center',
    gap: 14,
  },
  qrCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  qrCaption: {
    fontSize: TVType.micro,
    color: Colors.textMuted,
    fontWeight: '600',
  },
});

export default TVAuthPairingScreen;
