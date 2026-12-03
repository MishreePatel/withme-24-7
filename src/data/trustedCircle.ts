import * as SecureStore from 'expo-secure-store';

/**
 * Trusted Circle storage. Contacts are saved on this phone, per account
 * (keyed by the user's uid), so no extra backend setup is needed for Sprint 2.
 * A later sprint can move this to Firestore so it follows the user across devices.
 *
 * There is no limit on how many people can be added. SecureStore only allows
 * about 2 KB per value, so contacts are stored in chunks of 10 under separate keys.
 */

export const MAX_NAME_LENGTH = 40;
export const MAX_PHONE_LENGTH = 20;
const CHUNK_SIZE = 10;

export type Contact = {
  id: string;
  name: string;
  phone: string;
};

const countKey = (uid: string) => `withme_tc_${uid}_n`;
const chunkKey = (uid: string, i: number) => `withme_tc_${uid}_${i}`;

export async function loadContacts(uid: string): Promise<Contact[]> {
  try {
    const rawCount = await SecureStore.getItemAsync(countKey(uid));
    const chunks = rawCount ? parseInt(rawCount, 10) : 0;
    const all: Contact[] = [];
    for (let i = 0; i < chunks; i++) {
      const raw = await SecureStore.getItemAsync(chunkKey(uid, i));
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) all.push(...(parsed as Contact[]));
    }
    return all;
  } catch {
    return [];
  }
}

export async function saveContacts(uid: string, contacts: Contact[]): Promise<void> {
  const oldCountRaw = await SecureStore.getItemAsync(countKey(uid));
  const oldChunks = oldCountRaw ? parseInt(oldCountRaw, 10) : 0;
  const newChunks = Math.ceil(contacts.length / CHUNK_SIZE);

  for (let i = 0; i < newChunks; i++) {
    const slice = contacts.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    await SecureStore.setItemAsync(chunkKey(uid, i), JSON.stringify(slice));
  }
  await SecureStore.setItemAsync(countKey(uid), String(newChunks));
  for (let i = newChunks; i < oldChunks; i++) {
    await SecureStore.deleteItemAsync(chunkKey(uid, i));
  }
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

/** "Anna, Mom and 3 more" so a long circle still fits in an alert. */
export function summarizeNames(contacts: Contact[], show = 3): string {
  const names = contacts.slice(0, show).map((c) => c.name);
  const rest = contacts.length - names.length;
  if (rest > 0) return `${names.join(', ')} and ${rest} more`;
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? '';
}
