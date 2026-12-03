import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import { auth } from '../firebase/config';
import { Contact, loadContacts, summarizeNames } from '../data/trustedCircle';
import { startAftercare } from '../data/aftercare';

type Props = NativeStackScreenProps<RootStackParamList, 'SosAlert'>;

const COUNTDOWN_SECONDS = 5;
const LOCATION_TIMEOUT_MS = 8000;

type Phase = 'loading' | 'empty' | 'countdown' | 'sending' | 'ready' | 'notsent' | 'unavailable';

/** Current position, or null if permission is denied or it takes too long. */
async function getLocationLink(): Promise<string | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return null;

    const fresh = Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), LOCATION_TIMEOUT_MS)),
    ]);
    const pos = (await fresh) ?? (await Location.getLastKnownPositionAsync());
    if (!pos) return null;
    const { latitude, longitude } = pos.coords;
    return `https://maps.google.com/?q=${latitude},${longitude}`;
  } catch {
    return null;
  }
}

export default function SosAlertScreen({ navigation }: Props) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [hadLocation, setHadLocation] = useState(false);
  const cancelled = useRef(false);

  const firstName = auth.currentUser?.displayName?.trim().split(' ')[0] ?? '';

  useEffect(() => {
    cancelled.current = false;
    const uid = auth.currentUser?.uid ?? '';
    (async () => {
      const list = uid ? await loadContacts(uid) : [];
      if (cancelled.current) return;
      setContacts(list);
      setPhase(list.length === 0 ? 'empty' : 'countdown');
    })();
    return () => {
      cancelled.current = true;
    };
  }, []);

  const sendAlert = useCallback(async () => {
    setPhase('sending');
    const link = await getLocationLink();
    if (cancelled.current) return;
    setHadLocation(Boolean(link));

    const who = firstName ? `${firstName}: ` : '';
    const message =
      `${who}SOS from WithMe 24/7. I need help.` +
      (link ? ` My location: ${link}` : ' (My location was not available.)');

    try {
      if (!(await SMS.isAvailableAsync())) {
        setPhase('unavailable');
        return;
      }
      const { result } = await SMS.sendSMSAsync(
        contacts.map((c) => c.phone),
        message
      );
      if (cancelled.current) return;
      if (result !== 'cancelled') {
        // Aftercare: WithMe checks on the user 30 minutes, 24 hours and 3 days later.
        await startAftercare(auth.currentUser?.uid ?? '');
      }
      if (cancelled.current) return;
      setPhase(result === 'cancelled' ? 'notsent' : 'ready');
    } catch {
      if (!cancelled.current) setPhase('unavailable');
    }
  }, [contacts, firstName]);

  // Countdown tick.
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (secondsLeft <= 0) {
      sendAlert();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secondsLeft, sendAlert]);

  const retry = () => {
    setSecondsLeft(COUNTDOWN_SECONDS);
    setPhase('countdown');
  };

  const close = () => navigation.goBack();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.body}>
        {phase === 'loading' || phase === 'sending' ? (
          <>
            <ActivityIndicator size="large" color={colors.sos} />
            <Text style={styles.title}>{phase === 'sending' ? 'Getting your location…' : ' '}</Text>
          </>
        ) : null}

        {phase === 'empty' ? (
          <>
            <View style={[styles.iconCircle, { backgroundColor: colors.primary }]}>
              <Ionicons name="people" size={56} color={colors.white} />
            </View>
            <Text style={styles.title}>Your Trusted Circle is empty</Text>
            <Text style={styles.text}>
              Nobody would be alerted. Add at least one person so SOS knows who to message.
            </Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.replace('TrustedCircle')}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>Open Trusted Circle</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkButton} onPress={close}>
              <Text style={styles.linkText}>Back to Dashboard</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {phase === 'countdown' ? (
          <>
            <Text style={styles.kicker}>SOS ALERT</Text>
            <View style={styles.countRing}>
              <Text style={styles.countNumber}>{secondsLeft}</Text>
              <Text style={styles.countUnit}>{secondsLeft === 1 ? 'second' : 'seconds'}</Text>
            </View>
            <Text style={styles.title}>Alerting your Trusted Circle</Text>
            <Text style={styles.text}>
              {summarizeNames(contacts)} will get a message with your location. Pressed by
              mistake? Cancel now.
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={sendAlert} accessibilityRole="button">
              <Text style={styles.primaryButtonText}>Send now</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={close} accessibilityRole="button">
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {phase === 'ready' ? (
          <>
            <View style={[styles.iconCircle, { backgroundColor: colors.primary }]}>
              <Ionicons name="checkmark" size={60} color={colors.white} />
            </View>
            <Text style={styles.title}>Alert prepared</Text>
            <Text style={styles.text}>
              {hadLocation
                ? 'Your message with your location was handed to Messages for your Trusted Circle.'
                : 'Your message was handed to Messages, but your location was not available.'}
              {'\n\n'}WithMe will check on you in 30 minutes.
            </Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.replace('WellbeingJournal', { afterSos: true })}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>Write in your Wellbeing Journal</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkButton} onPress={close}>
              <Text style={styles.linkText}>Done</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {phase === 'notsent' ? (
          <>
            <View style={[styles.iconCircle, { backgroundColor: colors.sos }]}>
              <Ionicons name="alert" size={60} color={colors.white} />
            </View>
            <Text style={styles.title}>Message not sent</Text>
            <Text style={styles.text}>You closed the message before sending it. Nobody was alerted.</Text>
            <TouchableOpacity style={styles.primaryButton} onPress={retry} accessibilityRole="button">
              <Text style={styles.primaryButtonText}>Try again</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.linkButton} onPress={close}>
              <Text style={styles.linkText}>Back to Dashboard</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {phase === 'unavailable' ? (
          <>
            <View style={[styles.iconCircle, { backgroundColor: colors.sos }]}>
              <Ionicons name="alert" size={60} color={colors.white} />
            </View>
            <Text style={styles.title}>Can&apos;t send messages here</Text>
            <Text style={styles.text}>
              This device can&apos;t send text messages (for example an emulator). Try on a real phone.
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={close} accessibilityRole="button">
              <Text style={styles.primaryButtonText}>Back to Dashboard</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center', gap: 14 },
  kicker: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 2, color: colors.sos },
  countRing: {
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#fdecec',
    borderWidth: 8,
    borderColor: colors.sos,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  countNumber: { fontSize: 76, fontWeight: '800', color: colors.sos, lineHeight: 84 },
  countUnit: { fontSize: 20, fontWeight: '700', color: colors.sos, marginTop: -4 },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.ink, textAlign: 'center' },
  text: { fontSize: 15, lineHeight: 22, color: colors.mutedText, textAlign: 'center' },
  primaryButton: {
    alignSelf: 'stretch',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  cancelButton: {
    alignSelf: 'stretch',
    borderWidth: 2,
    borderColor: colors.sos,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  cancelText: { color: colors.sos, fontSize: 18, fontWeight: '700' },
  linkButton: { paddingVertical: 8 },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
});