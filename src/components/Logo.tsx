import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme/colors';

/**
 * The WithMe 24/7 logo. Every page uses this one component, so the logo is always
 * centered and always exactly the same size.
 */
export const LOGO_SIZE = 120;

export default function Logo() {
  return (
    <View style={styles.logo} accessibilityRole="image" accessibilityLabel="WithMe 24/7 logo">
      <Ionicons name="shield-checkmark" size={64} color={colors.white} />
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    backgroundColor: colors.primary,
    borderWidth: 6,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
});