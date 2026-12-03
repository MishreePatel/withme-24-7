/**
 * Sprint 3 password rule (Create Account and Reset Password only):
 * at least 15 characters, with one uppercase letter, one lowercase letter,
 * one digit and one special character.
 */
export const MIN_PASSWORD_LENGTH = 15;

export const PASSWORD_RULE_TEXT =
  'At least 15 characters, with one uppercase letter, one lowercase letter, one digit and one special character.';

/** Returns an error message, or null when the password meets every rule. */
export function checkPasswordRules(password: string): string | null {
  const missing: string[] = [];
  if (password.length < MIN_PASSWORD_LENGTH) missing.push(`at least ${MIN_PASSWORD_LENGTH} characters`);
  if (!/[A-Z]/.test(password)) missing.push('one uppercase letter');
  if (!/[a-z]/.test(password)) missing.push('one lowercase letter');
  if (!/[0-9]/.test(password)) missing.push('one digit');
  if (!/[^A-Za-z0-9]/.test(password)) missing.push('one special character');
  if (missing.length === 0) return null;
  return `Password needs ${missing.join(', ')}.`;
}