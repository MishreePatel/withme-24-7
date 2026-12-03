import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Wellbeing Journal storage. Entries are saved on this phone, per account
 * (keyed by the user's uid), newest first.
 */
export const MAX_ENTRY_LENGTH = 1000;

export const MOODS = ['Great', 'Okay', 'Anxious', 'Low', 'Scared'] as const;
export type Mood = (typeof MOODS)[number];

export type JournalEntry = {
  id: string;
  mood: Mood;
  text: string;
  createdAt: number;
};

const key = (uid: string) => `withme_journal_${uid}`;

export async function loadEntries(uid: string): Promise<JournalEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as JournalEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveEntries(uid: string, entries: JournalEntry[]): Promise<void> {
  await AsyncStorage.setItem(key(uid), JSON.stringify(entries));
}