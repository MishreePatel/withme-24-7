import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import Logo from '../components/Logo';

type Props = NativeStackScreenProps<RootStackParamList, 'About'>;

export default function AboutScreen({ navigation }: Props) {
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

        <View style={styles.badge}>
          <Text style={styles.badgeText}>ABOUT US</Text>
        </View>

        <Text style={styles.title}>WithMe 24/7</Text>
        <Text style={styles.paragraph}>
          WithMe 24/7 is a personal safety app built around incident-triggered wellbeing
          aftercare. When something goes wrong, WithMe doesn't stop at the alert &mdash; it
          stays with you through automatic detection, multi-channel SOS, and structured
          post-incident check-ins that support recovery, not just response.
        </Text>

        <Text style={styles.sectionHeader}>What we're building</Text>
        <Text style={styles.paragraph}>
          Most safety apps end the moment help is called. WithMe 24/7 treats that as the
          beginning: connecting people to their trusted circle, tracking wellbeing over the
          days that follow, and giving families peace of mind that aftercare doesn't fall
          through the cracks.
        </Text>

        <Text style={styles.sectionHeader}>Where we are</Text>
        <Text style={styles.paragraph}>
          This build represents Sprint 3: account creation with strong passwords, secure
          login with device passcode, a lockout after 3 failed attempts, password reset, SOS
          alerts to your Trusted Circle, a Wellbeing Journal, Check-in and Safety Tips.
          Automatic detection and the remaining features are still in development.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 40,
  },
  backButton: {
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontSize: 16,
    color: colors.ink,
  },
  logoMark: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: colors.primary,
    borderWidth: 5,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 16,
  },
  badgeText: {
    fontFamily: fonts.label,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.primary,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 34,
    color: colors.ink,
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 24,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.mutedText,
  },
});