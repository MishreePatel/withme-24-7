import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import Constants, { ExecutionEnvironment } from 'expo-constants';

// "Remember me": after one normal login, the email + password are kept in the phone's
// secure storage (iOS Keychain / Android Keystore). On later launches the phone's own
// biometric check (Face ID) releases them and the app signs in. The app never sees the
// face scan; it only gets a yes/no from the operating system.

const EMAIL_KEY = 'withme_saved_email';
const PASSWORD_KEY = 'withme_saved_password';

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export type SavedCredentials = { email: string; password: string };

// Face ID is not supported inside Expo Go: iOS falls back to the device passcode there.
// It works for real in a development build / standalone build.
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** True if this phone has biometric hardware AND the user has enrolled a face/fingerprint. */
export async function isBiometricAvailable(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;
    return await LocalAuthentication.isEnrolledAsync();
  } catch {
    return false;
  }
}

/** Human-friendly name for what the phone will ask for, e.g. "Face ID". */
export async function getUnlockLabel(): Promise<string> {
  // Sprint 3: always "device passcode" (no Face ID wording anywhere in the app).
  return 'device passcode';
}

// Kept for reference: the old, device-specific labels.
async function getDetailedUnlockLabel(): Promise<string> {
  if (isExpoGo) return 'device passcode';
  try {
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return Platform.OS === 'ios' ? 'Face ID' : 'face unlock';
    }
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return 'fingerprint';
    }
  } catch {
    // fall through
  }
  return 'device unlock';
}

export async function saveCredentials(email: string, password: string): Promise<void> {
  await SecureStore.setItemAsync(EMAIL_KEY, email.trim(), STORE_OPTIONS);
  await SecureStore.setItemAsync(PASSWORD_KEY, password, STORE_OPTIONS);
}

export async function getSavedCredentials(): Promise<SavedCredentials | null> {
  try {
    const email = await SecureStore.getItemAsync(EMAIL_KEY, STORE_OPTIONS);
    const password = await SecureStore.getItemAsync(PASSWORD_KEY, STORE_OPTIONS);
    if (email && password) return { email, password };
    return null;
  } catch {
    return null;
  }
}

export async function clearSavedCredentials(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(EMAIL_KEY, STORE_OPTIONS);
    await SecureStore.deleteItemAsync(PASSWORD_KEY, STORE_OPTIONS);
  } catch {
    // nothing stored, nothing to clear
  }
}

/** Shows the phone's Face ID / biometric prompt. Resolves true only if the user passes it. */
export async function authenticateUser(): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Log In to WithMe 24/7',
      cancelLabel: 'Use password',
    });
    return result.success;
  } catch {
    return false;
  }
}