// Reads a photo of a pick-up / drop-off schedule with Gemini and sets weekly reminders.
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { callGemini } from './chatbot';
import { auth } from '../firebase/config';
import { cancelNotifications, scheduleWeekly } from '../notifications/notify';

export type ScheduleItem = {
  kind: 'pickup' | 'dropoff';
  weekday: number; // 1 = Sunday ... 7 = Saturday (Expo's numbering)
  hour: number; // 0-23
  minute: number; // 0-59
};

export type PickedImage = { base64: string; mime: string };

const DAY_NUMBER: Record<string, number> = { Sun: 1, Mon: 2, Tue: 3, Wed: 4, Thu: 5, Fri: 6, Sat: 7 };
const DAY_LONG = ['', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MAX_ITEMS = 20; // keeps room under the phone's limit on scheduled notifications

export function describeItem(item: ScheduleItem): string {
  const h12 = item.hour % 12 === 0 ? 12 : item.hour % 12;
  const mm = item.minute < 10 ? `0${item.minute}` : String(item.minute);
  const ampm = item.hour < 12 ? 'AM' : 'PM';
  const what = item.kind === 'pickup' ? 'pick-up' : 'drop-off';
  return `${DAY_LONG[item.weekday]} ${what} ${h12}:${mm} ${ampm}`;
}

/** Asks camera or library, then returns the picture as base64 (or null if cancelled). */
export function pickScheduleImage(): Promise<PickedImage | null> {
  return new Promise((resolve) => {
    const finish = (res: ImagePicker.ImagePickerResult) => {
      if (res.canceled || !res.assets?.[0]?.base64) return resolve(null);
      const a = res.assets[0];
      resolve({ base64: a.base64 as string, mime: a.mimeType ?? 'image/jpeg' });
    };
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], base64: true, quality: 0.3 };

    const camera = async () => {
      try {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Camera is off', 'Allow camera access for WithMe in your phone settings, or choose a photo from your library.');
          return resolve(null);
        }
        finish(await ImagePicker.launchCameraAsync(opts));
      } catch {
        resolve(null);
      }
    };
    const library = async () => {
      try {
        finish(await ImagePicker.launchImageLibraryAsync(opts));
      } catch {
        resolve(null);
      }
    };

    Alert.alert(
      'Schedule photo',
      'Take a clear photo of the schedule, or pick one you already have.',
      [
        { text: 'Take photo', onPress: camera },
        { text: 'Choose from library', onPress: library },
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
}

const PROMPT =
  'This is a photo of a child\'s school or daycare schedule. Find every drop-off and pick-up time. ' +
  'Return a JSON array. Each entry: kind ("dropoff" or "pickup"), days (array of "Mon","Tue","Wed","Thu","Fri","Sat","Sun"), ' +
  'time (24-hour "HH:MM"). Expand ranges like Mon-Fri into the individual days. ' +
  'If you are not sure about a time, leave that entry out. If there are no times, return [].';

export async function readSchedule(img: PickedImage): Promise<ScheduleItem[]> {
  const text = await callGemini({
    contents: [
      {
        role: 'user',
        parts: [{ text: PROMPT }, { inlineData: { mimeType: img.mime, data: img.base64 } }],
      },
    ],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            kind: { type: 'STRING', enum: ['dropoff', 'pickup'] },
            days: { type: 'ARRAY', items: { type: 'STRING' } },
            time: { type: 'STRING' },
          },
          required: ['kind', 'days', 'time'],
        },
      },
    },
  });

  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/```json|```/g, '').trim());
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const out: ScheduleItem[] = [];
  for (const e of raw as Array<{ kind?: string; days?: unknown; time?: string }>) {
    if (e.kind !== 'pickup' && e.kind !== 'dropoff') continue;
    const m = /^(\d{1,2}):(\d{2})$/.exec((e.time ?? '').trim());
    if (!m || !Array.isArray(e.days)) continue;
    const hour = Number(m[1]);
    const minute = Number(m[2]);
    if (hour > 23 || minute > 59) continue;
    for (const d of e.days) {
      const weekday = DAY_NUMBER[String(d).slice(0, 3)];
      if (!weekday) continue;
      const key = `${e.kind}-${weekday}-${hour}-${minute}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ kind: e.kind, weekday, hour, minute });
    }
  }
  out.sort((a, b) => a.weekday - b.weekday || a.hour - b.hour || a.minute - b.minute);
  return out.slice(0, MAX_ITEMS);
}

export type SavedReminder = { id: string; item: ScheduleItem };

// Lets other screens (like Kid-in-Car Reminder) refresh when reminders change.
const changeListeners = new Set<() => void>();
export function onRemindersChanged(cb: () => void): () => void {
  changeListeners.add(cb);
  return () => {
    changeListeners.delete(cb);
  };
}
function notifyChanged(): void {
  changeListeners.forEach((cb) => cb());
}

function storageKey(): string {
  return `withme_kid_schedule_${auth.currentUser?.uid ?? 'guest'}`;
}

async function readSaved(): Promise<{ saved: SavedReminder[]; legacyIds: string[] }> {
  try {
    const raw = await AsyncStorage.getItem(storageKey());
    if (!raw) return { saved: [], legacyIds: [] };
    const arr = JSON.parse(raw) as unknown[];
    const saved: SavedReminder[] = [];
    const legacyIds: string[] = [];
    for (const e of arr) {
      if (typeof e === 'string') legacyIds.push(e);
      else if (typeof e === 'object' && e !== null && 'id' in e && 'item' in e) saved.push(e as SavedReminder);
    }
    return { saved, legacyIds };
  } catch {
    return { saved: [], legacyIds: [] };
  }
}

async function writeSaved(saved: SavedReminder[]): Promise<void> {
  try {
    await AsyncStorage.setItem(storageKey(), JSON.stringify(saved));
    notifyChanged();
  } catch {
    // reminders still work
  }
}

/** The reminders currently set for this user, with their day and time. */
export async function loadScheduleReminders(): Promise<SavedReminder[]> {
  const { saved, legacyIds } = await readSaved();
  if (legacyIds.length > 0) {
    // Saved by an older version without times, so they cannot be shown. Remove them.
    await cancelNotifications(legacyIds);
    await writeSaved(saved);
  }
  return saved;
}

/** Replaces any earlier schedule reminders with these. Returns how many were set. */
export async function saveScheduleReminders(items: ScheduleItem[]): Promise<number> {
  const { saved, legacyIds } = await readSaved();
  await cancelNotifications([...legacyIds, ...saved.map((s) => s.id)]);
  const out: SavedReminder[] = [];
  for (const it of items) {
    const id = await scheduleWeekly(
      it.weekday,
      it.hour,
      it.minute,
      it.kind === 'pickup' ? 'Pick-up time' : 'Drop-off time',
      'Is your child in the car? Tap to start the Kid-in-Car Reminder.',
      { type: 'kidInCar' } // your existing notification handler opens Kid-in-Car Reminder
    );
    if (id) out.push({ id, item: it });
  }
  await writeSaved(out);
  return out.length;
}

/** Deletes one reminder. Returns the reminders that are left. */
export async function deleteScheduleReminder(id: string): Promise<SavedReminder[]> {
  await cancelNotifications([id]);
  const { saved } = await readSaved();
  const left = saved.filter((s) => s.id !== id);
  await writeSaved(left);
  return left;
}

export async function deleteAllScheduleReminders(): Promise<void> {
  const { saved, legacyIds } = await readSaved();
  await cancelNotifications([...legacyIds, ...saved.map((s) => s.id)]);
  await writeSaved([]);
}