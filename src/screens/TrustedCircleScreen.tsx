import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Logo from '../components/Logo';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import { auth } from '../firebase/config';
import {
  Contact,
  MAX_NAME_LENGTH,
  MAX_PHONE_LENGTH,
  isValidPhone,
  loadContacts,
  saveContacts,
} from '../data/trustedCircle';

type Props = NativeStackScreenProps<RootStackParamList, 'TrustedCircle'>;

/** Shows a US number as (555) 123-4567 while typing. A number starting with + is left as typed. */
function formatPhoneInput(text: string): string {
  if (text.trim().startsWith('+')) return '+' + text.replace(/\D/g, '').slice(0, 15);
  const d = text.replace(/\D/g, '').slice(0, 10);
  if (d.length === 0) return '';
  if (d.length <= 3) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

/** What is saved: digits only (keeps a leading +), so texting always works. */
function toStoredPhone(text: string): string {
  const digits = text.replace(/\D/g, '');
  return text.trim().startsWith('+') ? '+' + digits : digits;
}

/** Contacts saved earlier in any format are shown the same way. */
function formatPhoneDisplay(stored: string): string {
  const digits = stored.replace(/\D/g, '');
  if (!stored.trim().startsWith('+') && digits.length === 10) return formatPhoneInput(digits);
  return stored;
}

export default function TrustedCircleScreen({ navigation }: Props) {
  const uid = auth.currentUser?.uid ?? '';

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (uid) loadContacts(uid).then(setContacts);
  }, [uid]);

  const persist = async (next: Contact[]) => {
    setContacts(next);
    try {
      await saveContacts(uid, next);
    } catch {
      setError('Could not save on this phone. Please try again.');
    }
  };

  const handleAdd = async () => {
    setError(null);
    if (!name.trim()) {
      setError('Please enter a name.');
      return;
    }
    const isInternational = phone.trim().startsWith('+');
    if (!isValidPhone(phone) || (!isInternational && phone.replace(/\D/g, '').length !== 10)) {
      setError('Please enter a 10-digit phone number, or start with + for another country.');
      return;
    }
    const contact: Contact = {
      id: String(Date.now()),
      name: name.trim(),
      phone: toStoredPhone(phone),
    };
    await persist([...contacts, contact]);
    setName('');
    setPhone('');
  };

  const handleRemove = (c: Contact) => {
    Alert.alert('Remove from Trusted Circle?', `${c.name} will no longer be alerted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => persist(contacts.filter((x) => x.id !== c.id)) },
    ]);
  };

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

          <Text style={styles.title}>Trusted Circle</Text>
          <Text style={styles.subtitle}>
            The people who will be alerted when you press SOS. Add as many as you like.
          </Text>

          {contacts.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="person-add-outline" size={32} color={colors.primary} />
              <Text style={styles.emptyText}>Nobody here yet. Add someone you trust below.</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {contacts.map((c) => (
                <View key={c.id} style={styles.contactRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{c.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contactName}>{c.name}</Text>
                    <Text style={styles.contactPhone}>{formatPhoneDisplay(c.phone)}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleRemove(c)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${c.name}`}
                    hitSlop={10}
                  >
                    <Ionicons name="trash-outline" size={22} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <Text style={styles.sectionTitle}>Add a person</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Full name"
            maxLength={MAX_NAME_LENGTH}
            placeholderTextColor={colors.mutedText}
          />

          <Text style={styles.label}>Phone number</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={(t) => setPhone(formatPhoneInput(t))}
            placeholder="(555) 123-4567"
            placeholderTextColor={colors.mutedText}
            keyboardType="phone-pad"
            maxLength={MAX_PHONE_LENGTH}
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleAdd}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>Add to Trusted Circle</Text>
          </TouchableOpacity>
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
  headerIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: { fontFamily: fonts.display, fontSize: 30, color: colors.ink, marginBottom: 8 },
  subtitle: { fontSize: 15, color: colors.mutedText, lineHeight: 22, marginBottom: 20 },
  emptyBox: {
    backgroundColor: colors.tint,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  emptyText: { color: colors.ink, fontSize: 14, textAlign: 'center' },
  list: { gap: 10, marginBottom: 8 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.tint,
    borderRadius: 14,
    padding: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: 18, fontWeight: '700' },
  contactName: { fontSize: 16, fontWeight: '700', color: colors.ink },
  contactPhone: { fontSize: 14, color: colors.mutedText, marginTop: 2 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.ink, marginTop: 24, marginBottom: 4 },
  errorBox: { backgroundColor: colors.errorBg, borderRadius: 8, padding: 12, marginTop: 8 },
  errorText: { color: colors.error, fontSize: 14 },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink, marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});