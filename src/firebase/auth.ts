import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  updateProfile,
} from 'firebase/auth';
import { auth } from './config';

export type AuthResult =
  | { success: true }
  | { success: false; message: string; wrongCredentials?: boolean };

function friendlyError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'That email address looks invalid.';
    case 'auth/weak-password':
      return 'Password must be at least 15 characters with an uppercase letter, a lowercase letter, a digit and a special character.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again in a moment.';
    case 'auth/invalid-action-code':
      return 'That reset link is invalid or has already been used. Request a new one.';
    case 'auth/expired-action-code':
      return 'That reset link has expired. Request a new one.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

export async function signUpWithEmail(
  firstName: string,
  lastName: string,
  email: string,
  password: string
): Promise<AuthResult> {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: `${firstName} ${lastName}`.trim() });
    return { success: true };
  } catch (err) {
    return { success: false, message: friendlyError(err) };
  }
}

export async function loginWithEmail(email: string, password: string): Promise<AuthResult> {
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password);
    return { success: true };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    const wrongCredentials = ['auth/user-not-found', 'auth/wrong-password', 'auth/invalid-credential'].includes(code);
    return { success: false, message: friendlyError(err), wrongCredentials };
  }
}

export async function sendResetEmail(email: string): Promise<AuthResult> {
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return { success: true };
  } catch (err) {
    return { success: false, message: friendlyError(err) };
  }
}

/** The reset email contains a link with oobCode=XXXX. Accept the bare code or the whole pasted link. */
export function extractResetCode(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/[?&]oobCode=([^&\s]+)/);
  return match ? decodeURIComponent(match[1]) : trimmed;
}

/** Checks the code, then sets the new password. */
export async function resetPasswordWithCode(
  codeOrLink: string,
  newPassword: string
): Promise<AuthResult> {
  try {
    const code = extractResetCode(codeOrLink);
    await verifyPasswordResetCode(auth, code);
    await confirmPasswordReset(auth, code, newPassword);
    return { success: true };
  } catch (err) {
    return { success: false, message: friendlyError(err) };
  }
}