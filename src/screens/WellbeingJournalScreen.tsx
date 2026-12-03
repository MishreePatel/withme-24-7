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
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fonts } from '../theme/colors';
import Logo from '../components/Logo';
import { auth } from '../firebase/config';
import {
  JournalEntry,
  MAX_ENTRY_LENGTH,
  MOODS,
  Mood,
  loadEntries,
  saveEntries,
} from '../data/journal';

type Props = NativeStackScreenProps<RootStackParamList, 'WellbeingJournal'>;

function formatDate(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' · ' +
    d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export default function WellbeingJournalScreen({ navigation, route }: Props) {
  const uid = auth.currentUser?.uid ?? '';
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [mood, setMood] = useState<Mood | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    loadEntries(uid).then(setEntries);
  }, [uid]);

  const persist = async (next: JournalEntry[]) => {
    setEntries(next);
    try {
      await saveEntries(uid, next);
    } catch {
      Alert.alert('Could not save', 'Your journal could not be saved on this phone.');
    }
  };

  const handleSave = async () => {
    setError(null);
    if (!mood) {
      setError('Please choose how you are feeling.');
      return;
    }
    if (!text.trim()) {
      setError('Please write a few words first.');
      return;
    }
    const entry: JournalEntry = {
      id: String(Date.now()),
      mood,
      text: text.trim(),
      createdAt: Date.now(),
    };
    await persist([entry, ...entries]);
    setMood(null);
    setText('');
  };

  const handleDelete = (e: JournalEntry) => {
    Alert.alert('Delete this entry?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => persist(entries.filter((x) => x.id !== e.id)) },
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

          <Text style={styles.title}>Wellbeing Journal</Text>
          <Text style={styles.subtitle}>
            {route.params?.afterSos
              ? 'That was a stressful moment. Write down how you are feeling. Only you can see this.'
              : 'Write down how you are feeling. Entries stay on this phone and only you can see them.'}
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>How are you feeling?</Text>
          <View style={styles.moodRow}>
            {MOODS.map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.moodChip, mood === m && styles.moodChipOn]}
                onPress={() => setMood(m)}
                accessibilityRole="button"
                accessibilityState={{ selected: mood === m }}
              >
                <Text style={[styles.moodText, mood === m && styles.moodTextOn]}>{m}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>What is on your mind?</Text>
          <TextInput
            style={styles.textArea}
            value={text}
            onChangeText={setText}
            placeholder="Write here…"
            placeholderTextColor={colors.mutedText}
            multiline
            maxLength={MAX_ENTRY_LENGTH}
            textAlignVertical="top"
          />
          <Text style={styles.counter}>
            {text.length} / {MAX_ENTRY_LENGTH}
          </Text>

          <TouchableOpacity style={styles.primaryButton} onPress={handleSave} accessibilityRole="button">
            <Text style={styles.primaryButtonText}>Save Entry</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Past entries</Text>
          {entries.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="book-outline" size={32} color={colors.primary} />
              <Text style={styles.emptyText}>No entries yet.</Text>
            </View>
          ) : (
            entries.map((e) => (
              <View key={e.id} style={styles.entry}>
                <View style={styles.entryTop}>
                  <View style={styles.entryMood}>
                    <Text style={styles.entryMoodText}>{e.mood}</Text>
                  </View>
                  <Text style={styles.entryDate}>{formatDate(e.createdAt)}</Text>
                  <TouchableOpacity
                    onPress={() => handleDelete(e)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Delete entry"
                  >
                    <Ionicons name="trash-outline" size={20} color={colors.error} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.entryText}>{e.text}</Text>
              </View>
            ))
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
  label: { fontSize: 14, fontWeight: '600', color: colors.ink, marginBottom: 8, marginTop: 4 },
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  moodChip: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  moodChipOn: { backgroundColor: colors.primary },
  moodText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  moodTextOn: { color: colors.white },
  textArea: {
    minHeight: 130,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: colors.ink,
  },
  counter: { alignSelf: 'flex-end', fontSize: 12, color: colors.mutedText, marginTop: 4, marginBottom: 12 },
  primaryButton: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.ink, marginTop: 28, marginBottom: 12 },
  emptyBox: { backgroundColor: colors.tint, borderRadius: 14, padding: 24, alignItems: 'center', gap: 10 },
  emptyText: { color: colors.ink, fontSize: 14 },
  entry: { backgroundColor: colors.tint, borderRadius: 14, padding: 14, marginBottom: 10 },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  entryMood: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  entryMoodText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  entryDate: { flex: 1, fontSize: 12, color: colors.mutedText },
  entryText: { fontSize: 15, lineHeight: 22, color: colors.ink },
});