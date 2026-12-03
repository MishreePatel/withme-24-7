import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import { loginWithEmail } from '../firebase/auth';
import Logo from '../components/Logo';
import {
  MAX_ATTEMPTS,
  getFailedAttempts,
  getLockRemainingMs,
  recordFailedAttempt,
  resetFailedAttempts,
} from '../security/loginLockout';
import {
  authenticateUser,
  clearSavedCredentials,
  getSavedCredentials,
  getUnlockLabel,
  isBiometricAvailable,
  saveCredentials,
  type SavedCredentials,
} from '../security/rememberMe';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [unlockLabel, setUnlockLabel] = useState('device passcode');
  const [attemptMessage, setAttemptMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedCredentials | null>(null);

  const goToDashboard = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Dashboard' }] });
  };

  const goToAppLocked = (justLocked: boolean) => {
    navigation.reset({ index: 0, routes: [{ name: 'AppLocked', params: { justLocked } }] });
  };

  const attemptText = (n: number): string => {
    if (n === 1) return `Incorrect email or password. Attempt 1 of ${MAX_ATTEMPTS}.`;
    if (n === 2) return `Attempt 2 of ${MAX_ATTEMPTS}. One chance left.`;
    return `Attempt ${MAX_ATTEMPTS} of ${MAX_ATTEMPTS}. Too many failed attempts`;
  };

  const signInWithSaved = async (creds: SavedCredentials) => {
    const ok = await authenticateUser();
    if (!ok) return; // user cancelled; they can type their password instead

    setSubmitting(true);
    const result = await loginWithEmail(creds.email, creds.password);
    setSubmitting(false);

    if (!result.success) {
      // e.g. the password was changed since it was saved
      await clearSavedCredentials();
      setSaved(null);
      setRememberMe(false);
      setError('Your saved login is out of date. Please log in with your password.');
      return;
    }
    await resetFailedAttempts();
    goToDashboard();
  };

  // On open: if a login was remembered and the phone can verify the user, offer it
  // straight away so the user doesn't have to type anything.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Still locked from earlier failed attempts? Go straight to the App Locked screen.
      if ((await getLockRemainingMs()) > 0) {
        if (!cancelled) goToAppLocked(false);
        return;
      }
      const label = await getUnlockLabel();
      if (cancelled) return;
      setUnlockLabel(label);
      const failed = await getFailedAttempts();
      if (!cancelled && failed > 0 && failed < MAX_ATTEMPTS) setAttemptMessage(attemptText(failed));

      const [creds, available] = await Promise.all([
        getSavedCredentials(),
        isBiometricAvailable(),
      ]);
      if (cancelled || !creds || !available) return;

      setSaved(creds);
      setEmail(creds.email);
      setRememberMe(true);
      signInWithSaved(creds);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = async () => {
    setError(null);
    setAttemptMessage(null);

    if ((await getLockRemainingMs()) > 0) {
      goToAppLocked(false);
      return;
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length === 0) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    const result = await loginWithEmail(email, password);
    setSubmitting(false);

    if (!result.success) {
      if (result.wrongCredentials) {
        const { attempts, locked } = await recordFailedAttempt();
        if (locked) {
          goToAppLocked(true);
          return;
        }
        setAttemptMessage(attemptText(attempts));
      } else {
        setError(result.message);
      }
      return;
    }

    await resetFailedAttempts();

    if (rememberMe) {
      if (await isBiometricAvailable()) {
        await saveCredentials(email, password);
      } else {
        Alert.alert(
          'Remember me unavailable',
          'This phone has no device passcode set up, so your login could not be saved.',
          [{ text: 'OK', onPress: goToDashboard }]
        );
        return;
      }
    } else {
      await clearSavedCredentials();
    }

    goToDashboard();
  };

  const handleUseDifferentAccount = async () => {
    await clearSavedCredentials();
    setSaved(null);
    setEmail('');
    setPassword('');
    setRememberMe(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.backButtonText}>{'←'} Back</Text>
          </TouchableOpacity>

          <Logo />

          <Text style={styles.title}>Log In</Text>
          <Text style={styles.subtitle}>Log In to continue to WithMe 24/7.</Text>

          {saved ? (
            <View style={styles.biometricBlock}>
              <TouchableOpacity
                style={styles.biometricButton}
                onPress={() => signInWithSaved(saved)}
                disabled={submitting}
                accessibilityRole="button"
                accessibilityLabel={`Log In with ${unlockLabel}`}
              >
                <Ionicons name="keypad-outline" size={34} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.biometricTitle}>Log In with {unlockLabel}</Text>
                  <Text style={styles.biometricSub}>{saved.email}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleUseDifferentAccount}>
                <Text style={styles.differentAccount}>Use a different account</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.mutedText}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor={colors.mutedText}
              secureTextEntry={!showPassword}
              textContentType="password"
            />
            <TouchableOpacity
              onPress={() => setShowPassword((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              <Text style={styles.showHideText}>{showPassword ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>

          {attemptMessage ? (
            <Text style={styles.attemptText} accessibilityLiveRegion="polite">
              {attemptMessage}
            </Text>
          ) : null}

          <View style={styles.rowBetween}>
            <TouchableOpacity
              style={styles.rememberMeRow}
              onPress={() => setRememberMe((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: rememberMe }}
            >
              <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                {rememberMe && <Text style={styles.checkboxMark}>✓</Text>}
              </View>
              <Text style={styles.rememberMeText}>Remember me</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>
          {rememberMe ? (
            <Text style={styles.rememberHint}>next time, log in with {unlockLabel}.</Text>
          ) : null}

          <TouchableOpacity
            style={[styles.primaryButton, submitting && styles.primaryButtonDisabled]}
            onPress={handleLogin}
            disabled={submitting}
            accessibilityRole="button"
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Log In</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Don&apos;t have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
              <Text style={styles.footerLink}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  attemptText: { color: colors.error, fontSize: 14, fontWeight: '600', marginTop: 8 },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    flexGrow: 1,
  },
  backButton: {
    marginTop: 8,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontSize: 16,
    color: colors.ink,
  },
  headerIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: colors.ink,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: colors.mutedText,
    marginBottom: 24,
  },
  biometricBlock: {
    marginBottom: 8,
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.tint,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  biometricTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  biometricSub: {
    fontSize: 13,
    color: colors.mutedText,
    marginTop: 2,
  },
  differentAccount: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },
  errorBox: {
    backgroundColor: colors.errorBg,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    marginTop: 8,
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  showHideText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  rememberMeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
  },
  checkboxMark: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  rememberMeText: {
    fontSize: 14,
    color: colors.ink,
  },
  rememberHint: {
    fontSize: 12,
    color: colors.mutedText,
    marginBottom: 16,
  },
  forgotText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 14,
    color: colors.mutedText,
  },
  footerLink: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
});