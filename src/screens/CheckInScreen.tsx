import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as SMS from 'expo-sms';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import Logo from '../components/Logo';
import { auth } from '../firebase/config';
import { Contact, loadContacts, summarizeNames } from '../data/trustedCircle';

type Props = NativeStackScreenProps<RootStackParamList, 'CheckIn'>;

type Status = 'idle' | 'sent' | 'cancelled' | 'unavailable';

export default function CheckInScreen({ navigation }: Props) {
  const uid = auth.currentUser?.uid ?? '';
  const firstName = auth.currentUser?.displayName?.trim().split(' ')[0] ?? '';
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => setContacts(uid ? await loadContacts(uid) : []))();
  }, [uid]);

  const sendCheckIn = async () => {
    if (!contacts || contacts.length === 0) return;
    setBusy(true);
    const message = `${firstName ? `${firstName}: ` : ''}I'm safe. Checking in from WithMe 24/7.`;
    try {
      if (!(await SMS.isAvailableAsync())) {
        setStatus('unavailable');
      } else {
        const { result } = await SMS.sendSMSAsync(contacts.map((c) => c.phone), message);
        setStatus(result === 'cancelled' ? 'cancelled' : 'sent');
      }
    } catch {
      setStatus('unavailable');
    }
    setBusy(false);
  };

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

        <Text style={styles.title}>Check-in</Text>
        <Text style={styles.subtitle}>Let your Trusted Circle know you are safe.</Text>

        {contacts === null ? (
          <ActivityIndicator color={colors.primary} />
        ) : contacts.length === 0 ? (
          <View style={styles.box}>
            <Ionicons name="people-outline" size={32} color={colors.primary} />
            <Text style={styles.boxText}>
              Your Trusted Circle is empty. Add someone so you have a person to check in with.
            </Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.replace('TrustedCircle')}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>Open Trusted Circle</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.box}>
              <Text style={styles.boxLabel}>Message</Text>
              <Text style={styles.boxText}>
                &ldquo;{firstName ? `${firstName}: ` : ''}I&apos;m safe. Checking in from WithMe 24/7.&rdquo;
              </Text>
              <Text style={styles.boxLabel}>Will be sent to</Text>
              <Text style={styles.boxText}>{summarizeNames(contacts)}</Text>
            </View>

            {status === 'sent' ? (
              <Text style={styles.okText}>Check-in message handed to Messages. Thank you!</Text>
            ) : null}
            {status === 'cancelled' ? (
              <Text style={styles.errText}>You closed the message before sending it. Nobody was told.</Text>
            ) : null}
            {status === 'unavailable' ? (
              <Text style={styles.errText}>
                This device can&apos;t send text messages (for example an emulator). Try on a real phone.
              </Text>
            ) : null}

            <TouchableOpacity
              style={[styles.primaryButton, busy && { opacity: 0.6 }]}
              onPress={sendCheckIn}
              disabled={busy}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>I&apos;m Safe — Send Check-in</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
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
  box: { backgroundColor: colors.tint, borderRadius: 14, padding: 18, gap: 8, marginBottom: 16 },
  boxLabel: { fontFamily: fonts.label, fontSize: 12, letterSpacing: 1, color: colors.mutedText },
  boxText: { fontSize: 15, lineHeight: 22, color: colors.ink },
  primaryButton: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  okText: { color: colors.primaryDark, fontSize: 14, fontWeight: '600', marginBottom: 12 },
  errText: { color: colors.error, fontSize: 14, marginBottom: 12 },
});