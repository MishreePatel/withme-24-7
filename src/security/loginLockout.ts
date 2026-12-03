import * as SecureStore from 'expo-secure-store';

/**
 * Sprint 3: 3 failed Log In attempts lock the app.
 * Both the failed-attempt counter and the lock-until time live in SecureStore, so
 * force-quitting and reopening the app does not clear the lock.
 */
export const MAX_ATTEMPTS = 3;
export const LOCKOUT_MINUTES = 5;

const ATTEMPTS_KEY = 'withme_login_attempts';
const LOCK_UNTIL_KEY = 'withme_login_lock_until';

export async function getFailedAttempts(): Promise<number> {
  try {
    const raw = await SecureStore.getItemAsync(ATTEMPTS_KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

/** Counts one failed attempt. Locks the app on the 3rd. Returns the new count. */
export async function recordFailedAttempt(): Promise<{ attempts: number; locked: boolean }> {
  const attempts = (await getFailedAttempts()) + 1;
  try {
    await SecureStore.setItemAsync(ATTEMPTS_KEY, String(attempts));
    if (attempts >= MAX_ATTEMPTS) {
      const until = Date.now() + LOCKOUT_MINUTES * 60 * 1000;
      await SecureStore.setItemAsync(LOCK_UNTIL_KEY, String(until));
    }
  } catch {
    // storage failed; still report the in-memory result
  }
  return { attempts, locked: attempts >= MAX_ATTEMPTS };
}

/** A successful Log In (or a finished lockout) starts the count over. */
export async function resetFailedAttempts(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(ATTEMPTS_KEY);
    await SecureStore.deleteItemAsync(LOCK_UNTIL_KEY);
  } catch {
    // ignore
  }
}

/** Milliseconds left on the lock, or 0 when the app is not locked. */
export async function getLockRemainingMs(): Promise<number> {
  try {
    const raw = await SecureStore.getItemAsync(LOCK_UNTIL_KEY);
    if (!raw) return 0;
    const until = parseInt(raw, 10);
    if (!Number.isFinite(until)) return 0;
    const left = until - Date.now();
    if (left <= 0) {
      await resetFailedAttempts();
      return 0;
    }
    return left;
  } catch {
    return 0;
  }
}