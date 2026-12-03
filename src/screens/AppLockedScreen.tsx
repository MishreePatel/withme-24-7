import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, BackHandler, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import { getLockRemainingMs, resetFailedAttempts } from '../security/loginLockout';

type Props = NativeStackScreenProps<RootStackParamList, 'AppLocked'>;

function formatTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/**
 * Shown after 3 failed Log In attempts. Android closes the app (BackHandler.exitApp);
 * an iPhone cannot close itself, so it stays on this locked screen until the lock ends.
 */
export default function AppLockedScreen({ navigation, route }: Props) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    // Block the Android back button while locked.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  // Android: close the app right after the lock starts.
  useEffect(() => {
    if (Platform.OS === 'android' && route.params?.justLocked) {
      const t = setTimeout(() => BackHandler.exitApp(), 3000);
      return () => clearTimeout(t);
    }
  }, [route.params?.justLocked]);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const left = await getLockRemainingMs();
      if (!alive) return;
      if (left <= 0) {
        await resetFailedAttempts();
        navigation.reset({ index: 1, routes: [{ name: 'Welcome' }, { name: 'Login' }] });
        return;
      }
      setRemaining(left);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.body}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed" size={64} color={colors.white} />
        </View>
        <Text style={styles.kicker}>APP LOCKED</Text>
        <Text style={styles.title}>Too many failed attempts.</Text>
        <Text style={styles.title}>The app is closing.</Text>
        <Text style={styles.text}>
          For your safety, Log In is locked. You can try again when the timer reaches zero.
        </Text>
        {remaining !== null ? <Text style={styles.timer}>{formatTime(remaining)}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center', gap: 12 },
  iconCircle: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: colors.sos,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  kicker: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 2, color: colors.sos },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.ink, textAlign: 'center' },
  text: { fontSize: 15, lineHeight: 22, color: colors.mutedText, textAlign: 'center', marginTop: 8 },
  timer: { fontSize: 48, fontWeight: '800', color: colors.sos, marginTop: 12 },
});