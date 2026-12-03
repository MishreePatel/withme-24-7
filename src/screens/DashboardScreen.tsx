import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import { auth } from '../firebase/config';
import { getDueStep } from '../data/aftercare';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

type QuickAction = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  blurb: string;
};

const QUICK_ACTIONS: QuickAction[] = [
  { icon: 'people', title: 'Trusted Circle', blurb: 'People who are alerted when you need help' },
  { icon: 'book', title: 'Wellbeing Journal', blurb: 'Write down how you are feeling' },
  { icon: 'checkmark-circle', title: 'Check-in', blurb: 'Let your circle know you are safe' },
  { icon: 'bulb', title: 'Safety Tips', blurb: 'Short guides for staying safe' },
  { icon: 'heart', title: 'Aftercare Check-in', blurb: 'We check on you after an SOS alert' },
  { icon: 'car', title: 'Kid-in-Car Reminder', blurb: 'Never forget a child in the back seat' },
];

export default function DashboardScreen({ navigation }: Props) {
  const fullName = auth.currentUser?.displayName?.trim() ?? '';
  const firstName = fullName ? fullName.split(' ')[0] : '';

  const [dueLabel, setDueLabel] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      getDueStep(uid).then((step) => setDueLabel(step ? step.label : null));
    }, [])
  );

  const handleLogOut = async () => {
    // "Remember me" is kept on purpose, so Face ID can sign the user back in next time.
    await auth.signOut();
    navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
  };

  const handleSos = () => {
    navigation.navigate('SosAlert');
  };

  const handleQuickAction = (title: string) => {
    if (title === 'Trusted Circle') {
      navigation.navigate('TrustedCircle');
      return;
    }
    if (title === 'Wellbeing Journal') {
      navigation.navigate('WellbeingJournal');
      return;
    }
    if (title === 'Check-in') {
      navigation.navigate('CheckIn');
      return;
    }
    if (title === 'Aftercare Check-in') {
      navigation.navigate('AftercareCheckIn');
      return;
    }
    if (title === 'Kid-in-Car Reminder') {
      navigation.navigate('KidInCar');
      return;
    }
    if (title === 'Safety Tips') {
      navigation.navigate('SafetyTips');
      return;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{firstName ? `Hi, ${firstName}` : 'Hi there'}</Text>
            <Text style={styles.greetingSub}>You&apos;re protected. We&apos;re with you 24/7.</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutPill}
            onPress={handleLogOut}
            accessibilityRole="button"
            accessibilityLabel="Log out"
          >
            <Ionicons name="log-out-outline" size={20} color={colors.primary} />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sosWrap}>
          <View style={styles.sosRingOuter}>
            <View style={styles.sosRingInner}>
              <TouchableOpacity
                style={styles.sosButton}
                onPress={handleSos}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="SOS emergency button"
              >
                <Ionicons name="warning" size={48} color={colors.white} />
                <Text style={styles.sosText}>SOS</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.sosHint}>Press if you need help</Text>
        </View>

        {dueLabel ? (
          <TouchableOpacity
            style={styles.dueBanner}
            onPress={() => navigation.navigate('AftercareCheckIn')}
            accessibilityRole="button"
          >
            <Ionicons name="heart" size={24} color={colors.white} />
            <View style={{ flex: 1 }}>
              <Text style={styles.dueTitle}>Your {dueLabel} is ready</Text>
              <Text style={styles.dueSub}>Tap to let us know how you are doing.</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={colors.white} />
          </TouchableOpacity>
        ) : null}

        <Text style={styles.sectionTitle}>Quick actions</Text>
        <View style={styles.grid}>
          {QUICK_ACTIONS.map((a) => (
            <TouchableOpacity
              key={a.title}
              style={styles.card}
              onPress={() => handleQuickAction(a.title)}
              accessibilityRole="button"
              accessibilityLabel={a.title}
            >
              <View style={styles.cardIcon}>
                <Ionicons name={a.icon} size={30} color={colors.white} />
              </View>
              <Text style={styles.cardTitle}>{a.title}</Text>
              <Text style={styles.cardBlurb}>{a.blurb}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  dueTitle: { color: colors.white, fontSize: 15, fontWeight: '700' },
  dueSub: { color: colors.white, fontSize: 13, marginTop: 2 },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  greeting: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.ink,
  },
  greetingSub: {
    fontSize: 14,
    color: colors.mutedText,
    marginTop: 4,
  },
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
  },
  logoutText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  sosWrap: {
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 28,
  },
  sosRingOuter: {
    width: 248,
    height: 248,
    borderRadius: 124,
    backgroundColor: '#fdecec',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosRingInner: {
    width: 216,
    height: 216,
    borderRadius: 108,
    backgroundColor: '#f9cfcf',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosButton: {
    width: 184,
    height: 184,
    borderRadius: 92,
    backgroundColor: colors.sos,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.sos,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  sosText: {
    color: colors.white,
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: 4,
    marginTop: 2,
  },
  sosHint: {
    marginTop: 14,
    fontSize: 14,
    color: colors.mutedText,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  card: {
    width: '48%',
    backgroundColor: colors.tint,
    borderRadius: 18,
    padding: 16,
    minHeight: 160,
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 4,
  },
  cardBlurb: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.mutedText,
  },
});