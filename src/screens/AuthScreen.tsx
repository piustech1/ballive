import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  BackHandler,
} from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BalliveWordmark } from '../components/common/BalliveWordmark';
import { AuthVideoBackdrop } from '../components/common/AuthVideoBackdrop';
import { GlassTextInput } from '../components/common/GlassTextInput';
import { PrimaryAuthButton } from '../components/common/PrimaryAuthButton';
import { login, signUp, requestPasswordReset, AuthServiceError } from '../services/authService';
import { isFirebaseConfigured } from '../config/firebase';

type AuthMode = 'login' | 'signup';

/**
 * Hosts both Login and Sign Up over a single shared video backdrop (never remounted
 * when switching modes) and performs real Firebase authentication. Successful auth
 * flips the app's auth gate reactively via the onAuthStateChanged subscription in
 * App.tsx — this screen never force-navigates to Home itself.
 */
export const AuthScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<AuthMode>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Sign up fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  const contentOpacity = useRef(new Animated.Value(1)).current;
  const contentTranslateY = useRef(new Animated.Value(0)).current;

  const switchMode = useCallback(
    (nextMode: AuthMode) => {
      if (nextMode === mode || isSubmitting) return;
      setFormError(null);
      setResetNotice(null);

      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 0,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(contentTranslateY, {
          toValue: 10,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setMode(nextMode);
        contentTranslateY.setValue(-12);
        Animated.parallel([
          Animated.timing(contentOpacity, {
            toValue: 1,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(contentTranslateY, {
            toValue: 0,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
    },
    [mode, isSubmitting, contentOpacity, contentTranslateY]
  );

  // Hardware back on Sign Up returns to Login instead of exiting the app.
  React.useEffect(() => {
    const onBackPress = () => {
      if (mode === 'signup') {
        switchMode('login');
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [mode, switchMode]);

  const handleLogin = useCallback(async () => {
    if (isSubmitting) return;
    setFormError(null);
    setResetNotice(null);
    setIsSubmitting(true);
    try {
      await login({ identifier, password: loginPassword });
      // Success: onAuthStateChanged in App.tsx flips the gate to Home automatically.
    } catch (err) {
      setFormError(err instanceof AuthServiceError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }, [identifier, loginPassword, isSubmitting]);

  const handleSignUp = useCallback(async () => {
    if (isSubmitting) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      await signUp({ fullName, username, email, password: signupPassword });
      // Success: onAuthStateChanged in App.tsx flips the gate to Home automatically.
    } catch (err) {
      setFormError(err instanceof AuthServiceError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }, [fullName, username, email, signupPassword, isSubmitting]);

  const handleForgotPassword = useCallback(async () => {
    if (isSubmitting) return;
    setFormError(null);
    setResetNotice(null);
    try {
      await requestPasswordReset(identifier);
      setResetNotice('If an account exists for that email, a reset link has been sent.');
    } catch (err) {
      setFormError(err instanceof AuthServiceError ? err.message : 'Something went wrong. Please try again.');
    }
  }, [identifier, isSubmitting]);

  const isLoginValid = identifier.trim().length > 0 && loginPassword.length > 0;
  const isSignUpValid =
    fullName.trim().length > 0 &&
    username.trim().length >= 3 &&
    email.trim().length > 0 &&
    signupPassword.length >= 6;

  const safeTop = Math.max(insets.top, 18);
  const safeBottom = Math.max(insets.bottom, 18);

  return (
    <View style={styles.root}>
      <AuthVideoBackdrop />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={[styles.topBar, { paddingTop: safeTop + 10 }]}>
          {mode === 'signup' ? (
            <TouchableOpacity
              style={styles.backButton}
              activeOpacity={0.78}
              onPress={() => switchMode('login')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Back to Login"
            >
              <ChevronLeft size={20} color="#FFFFFF" strokeWidth={2.4} />
            </TouchableOpacity>
          ) : (
            <View style={styles.backButtonPlaceholder} />
          )}
          <View style={styles.topCenterSlot}>
            <BalliveWordmark width={104} />
          </View>
          <View style={styles.backButtonPlaceholder} />
        </View>

        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: safeBottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={{
              opacity: contentOpacity,
              transform: [{ translateY: contentTranslateY }],
            }}
          >
            {!isFirebaseConfigured && (
              <View style={styles.configBanner}>
                <Text style={styles.configBannerText}>
                  Authentication isn't configured yet. Add your Firebase keys to continue.
                </Text>
              </View>
            )}

            {mode === 'login' ? (
              <>
                <Text style={styles.headline}>Welcome Back!</Text>
                <Text style={styles.subtitle}>
                  Enter your details to continue watching the action.
                </Text>

                <View style={styles.form}>
                  <GlassTextInput
                    placeholder="Username or Email"
                    value={identifier}
                    onChangeText={setIdentifier}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    textContentType="username"
                    returnKeyType="next"
                  />
                  <GlassTextInput
                    placeholder="Password"
                    value={loginPassword}
                    onChangeText={setLoginPassword}
                    isPassword
                    autoCapitalize="none"
                    textContentType="password"
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                  />

                  <TouchableOpacity
                    onPress={handleForgotPassword}
                    style={styles.forgotPasswordBtn}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                  </TouchableOpacity>

                  {resetNotice ? <Text style={styles.noticeText}>{resetNotice}</Text> : null}
                  {formError ? <Text style={styles.errorBanner}>{formError}</Text> : null}

                  <View style={styles.ctaSpacer}>
                    <PrimaryAuthButton
                      label="Log In"
                      onPress={handleLogin}
                      loading={isSubmitting}
                      disabled={!isLoginValid || !isFirebaseConfigured}
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>Don't have an account? </Text>
                    <TouchableOpacity onPress={() => switchMode('signup')} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                      <Text style={styles.switchLink}>Sign up</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.headline}>Create Account</Text>
                <Text style={styles.subtitle}>
                  Join BALLIVE and never miss a moment of the action.
                </Text>

                <View style={styles.form}>
                  <GlassTextInput
                    placeholder="Full Name"
                    value={fullName}
                    onChangeText={setFullName}
                    autoCapitalize="words"
                    textContentType="name"
                    returnKeyType="next"
                  />
                  <GlassTextInput
                    placeholder="Username"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                  />
                  <GlassTextInput
                    placeholder="Email Address"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    returnKeyType="next"
                  />
                  <GlassTextInput
                    placeholder="Password"
                    value={signupPassword}
                    onChangeText={setSignupPassword}
                    isPassword
                    autoCapitalize="none"
                    textContentType="newPassword"
                    returnKeyType="done"
                    onSubmitEditing={handleSignUp}
                  />

                  {formError ? <Text style={styles.errorBanner}>{formError}</Text> : null}

                  <View style={styles.ctaSpacer}>
                    <PrimaryAuthButton
                      label="Sign Up"
                      onPress={handleSignUp}
                      loading={isSubmitting}
                      disabled={!isSignUpValid || !isFirebaseConfigured}
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>Already have an account? </Text>
                    <TouchableOpacity onPress={() => switchMode('login')} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                      <Text style={styles.switchLink}>Log in</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0D14',
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 2,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(18, 16, 28, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPlaceholder: {
    width: 38,
    height: 38,
  },
  topCenterSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
  },
  headline: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14.5,
    fontWeight: '500',
    color: 'rgba(236, 233, 250, 0.8)',
    lineHeight: 20,
    maxWidth: 320,
    marginBottom: 26,
  },
  form: {
    gap: 14,
  },
  forgotPasswordBtn: {
    alignSelf: 'flex-end',
    marginTop: -2,
  },
  forgotPasswordText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: 'rgba(236, 233, 250, 0.7)',
  },
  noticeText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#9EE6B8',
  },
  errorBanner: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FF8A8A',
  },
  configBanner: {
    backgroundColor: 'rgba(255, 171, 64, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 171, 64, 0.4)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
  },
  configBannerText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FFC877',
  },
  ctaSpacer: {
    marginTop: 6,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  switchText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: 'rgba(236, 233, 250, 0.7)',
  },
  switchLink: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#A58BFC',
  },
});

export default AuthScreen;
