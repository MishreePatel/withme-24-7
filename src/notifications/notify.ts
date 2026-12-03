import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

/**
 * Local notifications only (free: no push server, no paid service).
 * Every call is wrapped so a denied permission can never crash the app.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'WithMe 24/7',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 300, 200, 300],
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/** Shows a notification after `seconds`. Returns its id, or null if it could not be scheduled. */
export async function scheduleIn(
  seconds: number,
  title: string,
  body: string,
  data: Record<string, unknown>
): Promise<string | null> {
  try {
    if (!(await ensureNotificationPermission())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(seconds)),
      },
    });
  } catch {
    return null;
  }
}

export async function cancelNotifications(ids: string[]): Promise<void> {
  for (const id of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // already gone
    }
  }
}

export { Notifications };
/**
 * Repeats every week. weekday: 1 = Sunday ... 7 = Saturday (Expo's numbering).
 * Returns the notification id, or null if it could not be scheduled.
 */
export async function scheduleWeekly(
  weekday: number,
  hour: number,
  minute: number,
  title: string,
  body: string,
  data: Record<string, unknown>
): Promise<string | null> {
  try {
    if (!(await ensureNotificationPermission())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour,
        minute,
      },
    });
  } catch {
    return null;
  }
}
