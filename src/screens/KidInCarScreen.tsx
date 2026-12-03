import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Vibration, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import Logo from '../components/Logo';
import {
  describeItem,
  loadScheduleReminders,
  deleteScheduleReminder,
  deleteAllScheduleReminders,
  onRemindersChanged,
  SavedReminder,
} from '../ai/schedule';
import { auth } from '../firebase/config';
import { cancelNotifications, ensureNotificationPermission, scheduleIn } from '../notifications/notify';

type Props = NativeStackScreenProps<RootStackParamList, 'KidInCar'>;

type Session = { ids: string[]; startedAt: number; intervalMin: number };

const INTERVAL_CHOICES = [1, 5, 10]; // minutes (1 minute is handy for a demo)
const DEFAULT_INTERVAL = 5;
const MAX_REMINDERS = 24;

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export default function KidInCarScreen({ navigation }: Props) {
  const uid = auth.currentUser?.uid ?? 'guest';
  const storageKey = `withme_kid_in_car_${uid}`;

  const [session, setSession] = useState<Session | null>(null);
  const [intervalMin, setIntervalMin] = useState(DEFAULT_INTERVAL);
  const [now, setNow] = useState(Date.now());
  const [info, setInfo] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const lastBuzz = useRef(0);
  const [schedule, setSchedule] = useState<SavedReminder[]>([]);

  // Show the scheduled pick-up and drop-off reminders; refresh when they change.
  useEffect(() => {
    const load = () => {
      loadScheduleReminders().then(setSchedule);
    };
    load();
    const off = onRemindersChanged(load);
    const unsub = navigation.addListener('focus', load);
    return () => {
      off();
      unsub();
    };
  }, [navigation]);

  const askDelete = (r: SavedReminder) => {
    Alert.alert('Delete reminder?', describeItem(r.item), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => setSchedule(await deleteScheduleReminder(r.id)),
      },
    ]);
  };

  const askDeleteAll = () => {
    Alert.alert('Delete all reminders?', 'This removes every scheduled pick-up and drop-off reminder.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete all',
        style: 'destructive',
        onPress: async () => {
          await deleteAllScheduleReminders();
          setSchedule([]);
        },
      },
    ]);
  };

  // Reminders keep going after you leave this screen, so pick up a running session.
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) {
          const s = JSON.parse(raw) as Session;
          const ageMs = Date.now() - s.startedAt;
          if (ageMs < 3 * 60 * 60 * 1000) {
            lastBuzz.current = Math.floor(ageMs / (s.intervalMin * 60000));
            setIntervalMin(s.intervalMin);
            setSession(s);
          } else {
            await AsyncStorage.removeItem(storageKey);
          }
        }
      } catch {
        // nothing saved
      }
      setLoaded(true);
    })();
  }, [storageKey]);

  // Tick every second while reminders are running; buzz when a reminder is due.
  useEffect(() => {
    if (!session) return;
    const t = setInterval(() => {
      const current = Date.now();
      setNow(current);
      const n = Math.floor((current - session.startedAt) / (session.intervalMin * 60000));
      if (n > lastBuzz.current) {
        lastBuzz.current = n;
        Vibration.vibrate([0, 500, 250, 500, 250, 500]);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [session]);

  const startReminders = async () => {
    setInfo(null);
    const granted = await ensureNotificationPermission();
    if (!granted) {
      setInfo('Notifications are off, so reminders only show while WithMe is open. You can turn them on in Settings.');
    }

    const count = Math.min(MAX_REMINDERS, Math.floor(120 / intervalMin));
    const ids: string[] = [];
    if (granted) {
      for (let i = 1; i <= count; i++) {
        const id = await scheduleIn(
          i * intervalMin * 60,
          'Your child is in the car',
          `Don't forget your child. Reminder every ${intervalMin} min.`,
          { type: 'kidInCar' }
        );
        if (id) ids.push(id);
      }
    }
    const s: Session = { ids, startedAt: Date.now(), intervalMin };
    lastBuzz.current = 0;
    setNow(Date.now());
    setSession(s);
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(s));
    } catch {
      // still works while the app is open
    }
  };

  const stopReminders = async () => {
    const ids = session?.ids ?? [];
    setSession(null);
    Vibration.cancel();
    await cancelNotifications(ids);
    try {
      await AsyncStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const elapsed = session ? now - session.startedAt : 0;
  const periodMs = (session?.intervalMin ?? intervalMin) * 60000;
  const nextInSec = session ? Math.max(0, Math.ceil((periodMs - (elapsed % periodMs)) / 1000)) : 0;
  const remindersSent = session ? Math.floor(elapsed / periodMs) : 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={styles.backButtonText}>{'←'} Back</Text>
        </TouchableOpacity>

        <Logo />
        <Text style={styles.title}>Kid-in-Car Reminder</Text>

        {!loaded ? null : session ? (
          <>
            <View style={styles.statusCircle}>
              <Ionicons name="car" size={56} color={colors.white} />
            </View>
            <Text style={styles.runningTitle}>Your child is in the car</Text>
            <Text style={styles.subtitleCenter}>
              Do not leave without them. WithMe reminds you every {session.intervalMin} minute
              {session.intervalMin === 1 ? '' : 's'}.
            </Text>

            <View style={styles.box}>
              <Text style={styles.boxLabel}>Next reminder in</Text>
              <Text style={styles.timer}>
                {pad(Math.floor(nextInSec / 60))}:{pad(nextInSec % 60)}
              </Text>
              <Text style={styles.boxLabel}>
                Reminders so far: {remindersSent}
              </Text>
            </View>

            {info ? <Text style={styles.infoText}>{info}</Text> : null}

            <TouchableOpacity style={styles.primaryButton} onPress={stopReminders} accessibilityRole="button">
              <Text style={styles.primaryButtonText}>My child is out of the car</Text>
            </TouchableOpacity>
            <Text style={styles.hint}>
              You can close this screen. Reminders keep coming until you tap the button above.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.subtitle}>
              Putting a child in the car? Start the reminder. WithMe will remind you that your child
              is in the car every few minutes, so they are never forgotten.
            </Text>

            <Text style={styles.label}>Remind me every</Text>
            <View style={styles.chipRow}>
              {INTERVAL_CHOICES.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.chip, intervalMin === m && styles.chipOn]}
                  onPress={() => setIntervalMin(m)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: intervalMin === m }}
                >
                  <Text style={[styles.chipText, intervalMin === m && styles.chipTextOn]}>
                    {m} min
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {info ? <Text style={styles.infoText}>{info}</Text> : null}

            <TouchableOpacity style={styles.primaryButton} onPress={startReminders} accessibilityRole="button">
              <Text style={styles.primaryButtonText}>My child is in the car</Text>
            </TouchableOpacity>
            <Text style={styles.hint}>No extra hardware needed. Uses notifications on your phone.</Text>
          </>
        )}
      <View style={styles.scheduleBox}>
          <View style={styles.scheduleHeader}>
            <Text style={styles.scheduleTitle}>Scheduled reminders</Text>
            {schedule.length > 0 ? (
              <TouchableOpacity onPress={askDeleteAll} accessibilityRole="button">
                <Text style={styles.scheduleDeleteAll}>Delete all</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          {schedule.length === 0 ? (
            <Text style={styles.scheduleEmpty}>
              No schedule yet. Tap the AI button and send a photo of your child's pick-up and drop-off schedule.
            </Text>
          ) : (
            schedule.map((r) => (
              <View key={r.id} style={styles.scheduleRow}>
                <Text style={styles.scheduleText}>{describeItem(r.item)}</Text>
                <TouchableOpacity
                  onPress={() => askDelete(r)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${describeItem(r.item)}`}
                >
                  <Ionicons name="trash-outline" size={22} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scheduleBox: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 16,
    marginTop: 28,
    borderWidth: 1,
    borderColor: colors.tint,
  },
  scheduleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  scheduleTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  scheduleDeleteAll: { fontSize: 14, fontWeight: '600', color: colors.error },
  scheduleEmpty: { fontSize: 14, color: colors.mutedText, lineHeight: 20 },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.tint,
  },
  scheduleText: { fontSize: 15, color: colors.ink },
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40, flexGrow: 1 },
  backButton: { marginTop: 8, marginBottom: 16, alignSelf: 'flex-start' },
  backButtonText: { fontSize: 16, color: colors.ink },
  title: { fontFamily: fonts.display, fontSize: 30, color: colors.ink, marginBottom: 8 },
  subtitle: { fontSize: 15, color: colors.mutedText, lineHeight: 22, marginBottom: 20 },
  subtitleCenter: { fontSize: 15, color: colors.mutedText, lineHeight: 22, marginBottom: 20, textAlign: 'center' },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink, marginBottom: 8 },
  chipRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  chipOn: { backgroundColor: colors.primary },
  chipText: { color: colors.primary, fontWeight: '600', fontSize: 15 },
  chipTextOn: { color: colors.white },
  statusCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: 12,
  },
  runningTitle: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: 8,
  },
  box: {
    backgroundColor: colors.tint,
    borderRadius: 14,
    padding: 18,
    gap: 6,
    marginBottom: 18,
    alignItems: 'center',
  },
  boxLabel: { fontSize: 14, color: colors.mutedText },
  timer: { fontSize: 48, fontWeight: '800', color: colors.primary },
  infoText: { color: colors.error, fontSize: 14, lineHeight: 20, marginBottom: 12 },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 13, color: colors.mutedText, textAlign: 'center', marginTop: 14, lineHeight: 19 },
});