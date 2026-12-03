import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Logo from '../components/Logo';
import { getLockRemainingMs } from '../security/loginLockout';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

const FEATURES: { icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { icon: 'pulse', label: 'Automatic\ndetection' },
  { icon: 'megaphone', label: 'Multi-channel\nSOS' },
  { icon: 'heart', label: 'Aftercare\ncheck-ins' },
];

export default function WelcomeScreen({ navigation }: Props) {
  // If the app is still locked from 3 failed Log In attempts, show the App Locked screen.
  useEffect(() => {
    getLockRemainingMs().then((left) => {
      if (left > 0) navigation.reset({ index: 0, routes: [{ name: 'AppLocked' }] });
    });
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.content}>
          <View style={styles.logoRow}>
            <Logo />
            <Text style={styles.wordmark}>WITHME 24/7</Text>
          </View>

          <Text style={styles.title}>Safety, on{'\n'}call — always.</Text>
          <Text style={styles.subtitle}>
            Incident-triggered wellbeing aftercare: automatic detection, multi-channel SOS,
            and post-incident check-ins, all in one place.
          </Text>

          <View style={styles.featureRow}>
            {FEATURES.map((f) => (
              <View key={f.icon} style={styles.feature}>
                <View style={styles.featureIcon}>
                  <Ionicons name={f.icon} size={34} color={colors.primary} />
                </View>
                <Text style={styles.featureLabel}>{f.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => navigation.navigate('SignUp')}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>Create Account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => navigation.navigate('Login')}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>I already have an account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.aboutLink}
            onPress={() => navigation.navigate('About')}
            accessibilityRole="link"
            accessibilityLabel="About Us"
          >
            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
            <Text style={styles.aboutLinkText}>About Us</Text>
          </TouchableOpacity>
        </View>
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
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 12,
  },
  logoRow: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoMark: {
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 7,
    borderColor: colors.accent,
  },
  wordmark: {
    fontFamily: fonts.label,
    fontSize: 16,
    letterSpacing: 4,
    color: colors.ink,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 42,
    lineHeight: 48,
    color: colors.ink,
    marginBottom: 14,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.mutedText,
  },
  featureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 28,
  },
  feature: {
    flex: 1,
    alignItems: 'center',
  },
  featureIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  featureLabel: {
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
    color: colors.ink,
    fontWeight: '500',
  },
  actions: {
    gap: 12,
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  aboutLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  aboutLinkText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});