import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import Logo from '../components/Logo';

type Props = NativeStackScreenProps<RootStackParamList, 'SafetyTips'>;

type Tip = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  points: string[];
};

const TIPS: Tip[] = [
  {
    icon: 'walk',
    title: 'Walking alone',
    points: [
      'Stay on well-lit, busy streets and tell someone your route.',
      'Keep one earbud out so you can hear what is around you.',
      'Walk with confidence and keep your phone ready, not buried in a bag.',
      'If you feel followed, go into a shop or public place and call someone.',
    ],
  },
  {
    icon: 'car',
    title: 'Rides and driving',
    points: [
      'Check the car and driver details before getting into a ride.',
      'Sit in the back seat and share your trip with a friend.',
      'Park in well-lit areas and have your keys in hand before you reach the car.',
      'Look inside and around the car before you get in.',
    ],
  },
  {
    icon: 'home',
    title: 'At home',
    points: [
      'Keep doors and windows locked, even when you are home.',
      'Do not open the door to someone you do not know.',
      'Keep your Trusted Circle up to date.',
    ],
  },
  {
    icon: 'moon',
    title: 'Going out',
    points: [
      'Tell a friend where you are going and when you expect to be back.',
      'Watch your drink and never accept one you did not see poured.',
      'Plan how you will get home before you go out.',
      'Use Check-in to let your circle know you got home safe.',
    ],
  },
  {
    icon: 'phone-portrait',
    title: 'Using WithMe 24/7',
    points: [
      'Add at least one person to your Trusted Circle so SOS knows who to alert.',
      'Press SOS and wait for the countdown, or press Send now to alert right away.',
      'Pressed by mistake? Tap Cancel during the countdown.',
      'After an incident, write in your Wellbeing Journal to process how you feel.',
    ],
  },
  {
    icon: 'call',
    title: 'In an emergency',
    points: [
      'If you are in immediate danger, call 911 (or your local emergency number) first.',
      'Stay on the line and give your location as clearly as you can.',
      'Get to a safe, public place if you can.',
    ],
  },
];

export default function SafetyTipsScreen({ navigation }: Props) {
  const [open, setOpen] = useState<number | null>(0);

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

        <Text style={styles.title}>Safety Tips</Text>
        <Text style={styles.subtitle}>Short guides for staying safe. Tap a topic to open it.</Text>

        {TIPS.map((t, i) => {
          const isOpen = open === i;
          return (
            <View key={t.title} style={styles.card}>
              <TouchableOpacity
                style={styles.cardHeader}
                onPress={() => setOpen(isOpen ? null : i)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
              >
                <View style={styles.cardIcon}>
                  <Ionicons name={t.icon} size={22} color={colors.white} />
                </View>
                <Text style={styles.cardTitle}>{t.title}</Text>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.primary} />
              </TouchableOpacity>
              {isOpen ? (
                <View style={styles.points}>
                  {t.points.map((p) => (
                    <View key={p} style={styles.pointRow}>
                      <Text style={styles.bullet}>•</Text>
                      <Text style={styles.pointText}>{p}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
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
  card: { backgroundColor: colors.tint, borderRadius: 16, marginBottom: 12, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.ink },
  points: { paddingHorizontal: 16, paddingBottom: 14, gap: 8 },
  pointRow: { flexDirection: 'row', gap: 8 },
  bullet: { fontSize: 15, color: colors.primary, lineHeight: 22 },
  pointText: { flex: 1, fontSize: 15, lineHeight: 22, color: colors.ink },
});