import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import Logo from '../components/Logo';
import { auth } from '../firebase/config';
import { AftercareStep, completeStep, endAftercare, getDueStep, hasActiveIncident } from '../data/aftercare';
import { JournalEntry, MOODS, Mood, loadEntries, saveEntries } from '../data/journal';
import { scheduleIn } from '../notifications/notify';

type Props = NativeStackScreenProps<RootStackParamList, 'AftercareCheckIn'>;

const NEEDS_SUPPORT: Mood[] = ['Anxious', 'Low', 'Scared'];

export default function AftercareCheckInScreen({ navigation }: Props) {
  const uid = auth.currentUser?.uid ?? '';
  const [step, setStep] = useState<AftercareStep | null>(null);
  const [active, setActive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [safe, setSafe] = useState<boolean | null>(null);
  const [mood, setMood] = useState<Mood | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState<'step' | 'all' | null>(null);

  const refresh = useCallback(async () => {
    if (!uid) return;
    setStep(await getDueStep(uid));
    setActive(await hasActiveIncident(uid));
    setLoaded(true);
  }, [uid]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const call = (number: string) => Linking.openURL(`tel:${number}`).catch(() => undefined);

  const handleSubmit = async () => {
    setError(null);
    if (safe === null) {
      setError('Please tell us whether you are safe right now.');
      return;
    }
    if (!mood) {
      setError('Please choose how you are feeling.');
      return;
    }

    // Every check-in is also written to the Wellbeing Journal.
    const entry: JournalEntry = {
      id: String(Date.now()),
      mood,
      text: `Aftercare check-in (${step ? step.label : 'extra check-in'}). ${
        safe ? 'I am safe.' : 'I do not feel safe.'
      }${note.trim() ? ` ${note.trim()}` : ''}`,
      createdAt: Date.now(),
    };
    try {
      const existing = await loadEntries(uid);
      await saveEntries(uid, [entry, ...existing]);
    } catch {
      // journal is best effort
    }

    if (step) {
      const allDone = await completeStep(uid, step.key);
      setFinished(allDone ? 'all' : 'step');
    } else {
      setFinished('step');
    }
  };

  const handleEnd = () => {
    Alert.alert('Stop aftercare check-ins?', 'WithMe will stop reminding you about your last SOS alert.', [
      { text: 'Keep them', style: 'cancel' },
      {
        text: 'Stop',
        style: 'destructive',
        onPress: async () => {
          await endAftercare(uid);
          navigation.goBack();
        },
      },
    ]);
  };

  const handleTestReminder = async () => {
    const id = await scheduleIn(
      10,
      'WithMe 24/7 check-in',
      'How are you doing? Tap to check in.',
      { type: 'aftercare' }
    );
    Alert.alert(
      id ? 'Reminder set' : 'Notifications are off',
      id
        ? 'You will get a check-in reminder in 10 seconds. Leave the app or stay here.'
        : 'Allow notifications for WithMe 24/7 in your phone settings.'
    );
  };

  const needsSupport = (mood !== null && NEEDS_SUPPORT.includes(mood)) || safe === false;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.backButtonText}>{'←'} Back</Text>
          </TouchableOpacity>

          <Logo />

          <Text style={styles.title}>Aftercare Check-in</Text>

          {!loaded ? null : finished ? (
            <View style={styles.box}>
              <Ionicons name="checkmark-circle" size={44} color={colors.primary} />
              <Text style={styles.boxTitle}>
                {finished === 'all' ? 'Aftercare complete' : 'Check-in saved'}
              </Text>
              <Text style={styles.boxText}>
                {finished === 'all'
                  ? 'That was your last scheduled check-in. We hope you are doing well. You can always check in again.'
                  : 'Thank you. Your answers were also saved in your Wellbeing Journal. We will check on you again later.'}
              </Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.goBack()}>
                <Text style={styles.primaryButtonText}>Back to Dashboard</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.subtitle}>
                {step
                  ? `${step.label}. Taking a minute to see how you are after your SOS alert.`
                  : active
                  ? 'Your next scheduled check-in is not due yet, but you can check in now.'
                  : 'No SOS alert is being followed up. After you send one, WithMe checks on you 30 minutes, 24 hours and 3 days later. You can also check in any time.'}
              </Text>

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Are you safe right now?</Text>
              <View style={styles.row}>
                {[true, false].map((v) => (
                  <TouchableOpacity
                    key={String(v)}
                    style={[styles.chip, safe === v && (v ? styles.chipOn : styles.chipDanger)]}
                    onPress={() => setSafe(v)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: safe === v }}
                  >
                    <Text style={[styles.chipText, safe === v && styles.chipTextOn]}>{v ? 'Yes' : 'No'}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>How are you feeling?</Text>
              <View style={styles.row}>
                {MOODS.map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chip, mood === m && styles.chipOn]}
                    onPress={() => setMood(m)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: mood === m }}
                  >
                    <Text style={[styles.chipText, mood === m && styles.chipTextOn]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Anything you want to add? (optional)</Text>
              <TextInput
                style={styles.textArea}
                value={note}
                onChangeText={setNote}
                placeholder="Write here…"
                placeholderTextColor={colors.mutedText}
                multiline
                maxLength={500}
                textAlignVertical="top"
              />

              {needsSupport ? (
                <View style={styles.supportBox}>
                  <Text style={styles.supportTitle}>Support is available</Text>
                  {safe === false ? (
                    <TouchableOpacity style={styles.dangerButton} onPress={() => call('911')} accessibilityRole="button">
                      <Ionicons name="call" size={20} color={colors.white} />
                      <Text style={styles.dangerButtonText}>Call 911</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity style={styles.outlineButton} onPress={() => call('988')} accessibilityRole="button">
                    <Ionicons name="call-outline" size={20} color={colors.primary} />
                    <Text style={styles.outlineButtonText}>Call 988 (Suicide &amp; Crisis Lifeline, US)</Text>
                  </TouchableOpacity>
                  <Text style={styles.supportText}>
                    Talking to someone you trust can help. Your Trusted Circle is only a message away.
                  </Text>
                </View>
              ) : null}

              <TouchableOpacity style={styles.primaryButton} onPress={handleSubmit} accessibilityRole="button">
                <Text style={styles.primaryButtonText}>Save Check-in</Text>
              </TouchableOpacity>

              {active ? (
                <TouchableOpacity style={styles.linkButton} onPress={handleEnd}>
                  <Text style={styles.linkText}>Stop aftercare check-ins</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.linkButton} onPress={handleTestReminder}>
                  <Text style={styles.linkText}>Send me a test reminder in 10 seconds</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  backButton: { marginTop: 8, marginBottom: 16, alignSelf: 'flex-start' },
  backButtonText: { fontSize: 16, color: colors.ink },
  title: { fontFamily: fonts.display, fontSize: 30, color: colors.ink, marginBottom: 8 },
  subtitle: { fontSize: 15, color: colors.mutedText, lineHeight: 22, marginBottom: 20 },
  errorBox: { backgroundColor: colors.errorBg, borderRadius: 10, padding: 12, marginBottom: 14 },
  errorText: { color: colors.error, fontSize: 14 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink, marginBottom: 8, marginTop: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 8 },
  chipOn: { backgroundColor: colors.primary },
  chipDanger: { backgroundColor: colors.sos, borderColor: colors.sos },
  chipText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  chipTextOn: { color: colors.white },
  textArea: {
    minHeight: 90,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: colors.ink,
    marginBottom: 14,
  },
  supportBox: { backgroundColor: colors.tint, borderRadius: 14, padding: 16, gap: 10, marginBottom: 16 },
  supportTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  supportText: { fontSize: 14, lineHeight: 20, color: colors.mutedText },
  dangerButton: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.sos,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButtonText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  outlineButton: {
    flexDirection: 'row',
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButtonText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  primaryButton: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  linkButton: { paddingVertical: 14, alignItems: 'center' },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  box: { backgroundColor: colors.tint, borderRadius: 14, padding: 22, alignItems: 'center', gap: 10 },
  boxTitle: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  boxText: { fontSize: 15, lineHeight: 22, color: colors.ink, textAlign: 'center', marginBottom: 6 },
});