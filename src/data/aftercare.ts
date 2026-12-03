import AsyncStorage from '@react-native-async-storage/async-storage';

import { cancelNotifications, scheduleIn } from '../notifications/notify';

/**
 * Post-incident aftercare. After an SOS alert is sent, WithMe checks on the user
 * three times (30 minutes, 24 hours and 3 days later) with a notification and an
 * in-app banner. Everything is stored on this phone, per account.
 */
export type AftercareStep = { key: string; label: string; delaySec: number };

export const AFTERCARE_STEPS: AftercareStep[] = [
  { key: '30min', label: '30-minute check-in', delaySec: 30 * 60 },
  { key: '24h', label: '24-hour check-in', delaySec: 24 * 60 * 60 },
  { key: '3d', label: '3-day check-in', delaySec: 3 * 24 * 60 * 60 },
];

type Incident = { sentAt: number; done: string[]; notifIds: string[] };

const key = (uid: string) => `withme_aftercare_${uid}`;

async function load(uid: string): Promise<Incident | null> {
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    return raw ? (JSON.parse(raw) as Incident) : null;
  } catch {
    return null;
  }
}

async function save(uid: string, incident: Incident | null): Promise<void> {
  try {
    if (incident) await AsyncStorage.setItem(key(uid), JSON.stringify(incident));
    else await AsyncStorage.removeItem(key(uid));
  } catch {
    // best effort
  }
}

/** Call right after an SOS alert is sent. Starts (or restarts) the aftercare plan. */
export async function startAftercare(uid: string): Promise<void> {
  if (!uid) return;
  const old = await load(uid);
  if (old) await cancelNotifications(old.notifIds);

  const ids: string[] = [];
  for (const s of AFTERCARE_STEPS) {
    const id = await scheduleIn(
      s.delaySec,
      'WithMe 24/7 check-in',
      'How are you doing after your SOS alert? Tap to check in.',
      { type: 'aftercare', step: s.key }
    );
    if (id) ids.push(id);
  }
  await save(uid, { sentAt: Date.now(), done: [], notifIds: ids });
}

/** The first step that is due and not yet done, or null. */
export async function getDueStep(uid: string): Promise<AftercareStep | null> {
  const inc = await load(uid);
  if (!inc) return null;
  const now = Date.now();
  return (
    AFTERCARE_STEPS.find((s) => !inc.done.includes(s.key) && inc.sentAt + s.delaySec * 1000 <= now) ??
    null
  );
}

export async function hasActiveIncident(uid: string): Promise<boolean> {
  return (await load(uid)) !== null;
}

/** Marks a step done. After the last step the incident is closed. */
export async function completeStep(uid: string, stepKey: string): Promise<boolean> {
  const inc = await load(uid);
  if (!inc) return false;
  const done = inc.done.includes(stepKey) ? inc.done : [...inc.done, stepKey];
  if (done.length >= AFTERCARE_STEPS.length) {
    await cancelNotifications(inc.notifIds);
    await save(uid, null);
    return true; // aftercare finished
  }
  await save(uid, { ...inc, done });
  return false;
}

/** Ends aftercare early (for example, the user says they no longer need it). */
export async function endAftercare(uid: string): Promise<void> {
  const inc = await load(uid);
  if (inc) await cancelNotifications(inc.notifIds);
  await save(uid, null);
}