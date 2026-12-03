import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, fonts } from '../theme/colors';
import { askWithMe, ChatMsg } from '../ai/chatbot';
import {
  pickScheduleImage,
  readSchedule,
  saveScheduleReminders,
  loadScheduleReminders,
  deleteScheduleReminder,
  deleteAllScheduleReminders,
  describeItem,
  ScheduleItem,
  SavedReminder,
} from '../ai/schedule';

// The AI-enabled Helper button shows only on the Dashboard and the pages reached from it.
const SCREEN_NAMES: Record<string, string> = {
  Dashboard: 'Dashboard',
  TrustedCircle: 'Trusted Circle',
  WellbeingJournal: 'Wellbeing Journal',
  SafetyTips: 'Safety Tips',
  CheckIn: 'Check-in',
  AftercareCheckIn: 'Aftercare Check-in',
  KidInCar: 'Kid-in-Car Reminder',
};
// When the user is back on one of these (e.g. after logging out), the chat is cleared.
const PRE_LOGIN = new Set(['Welcome', 'Login', 'SignUp', 'ForgotPassword', 'ResetPassword', 'AppLocked']);

const GREETING: ChatMsg = {
  role: 'model',
  text:
    'Hi! I am the AI-enabled helper of WithMe 24/7. Ask me anything about the app. ' +
    'Tap the camera to turn a photo of your child\'s pick-up and drop-off schedule into reminders, ' +
    'or tap the list icon to see and delete your reminders.',
};

type Props = { routeName: string | undefined };

export default function AiHelper({ routeName }: Props) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<ChatMsg[]>([GREETING]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<ScheduleItem[] | null>(null);
  const [showList, setShowList] = useState(false);
  const [reminders, setReminders] = useState<SavedReminder[]>([]);
  const listRef = useRef<FlatList<ChatMsg>>(null);

  useEffect(() => {
    if (routeName && PRE_LOGIN.has(routeName)) {
      setOpen(false);
      setMsgs([GREETING]);
      setInput('');
      setPending(null);
      setBusy(false);
      setShowList(false);
      setReminders([]);
    }
  }, [routeName]);

  const screenName = routeName ? SCREEN_NAMES[routeName] : undefined;
  if (!screenName) return null;

  const add = (m: ChatMsg) => setMsgs((prev) => [...prev, m]);

  const refreshList = async () => {
    setReminders(await loadScheduleReminders());
  };

  const toggleList = async () => {
    if (showList) {
      setShowList(false);
      return;
    }
    await refreshList();
    setShowList(true);
  };

  const askDelete = (r: SavedReminder) => {
    Alert.alert('Delete reminder?', describeItem(r.item), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => setReminders(await deleteScheduleReminder(r.id)),
      },
    ]);
  };

  const askDeleteAll = () => {
    Alert.alert('Delete all reminders?', 'This removes every pick-up and drop-off reminder.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete all',
        style: 'destructive',
        onPress: async () => {
          await deleteAllScheduleReminders();
          setReminders([]);
        },
      },
    ]);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    const next: ChatMsg[] = [...msgs, { role: 'user', text }];
    setMsgs(next);
    setInput('');
    setBusy(true);
    // The first message is the on-screen greeting, so it is not sent to the AI.
    const reply = await askWithMe(next.slice(1), screenName);
    add({ role: 'model', text: reply });
    setBusy(false);
  };

  const runPhoto = async () => {
    setBusy(true);
    try {
      const img = await pickScheduleImage();
      if (!img) return;
      add({ role: 'user', text: '(Schedule photo)' });
      const items = await readSchedule(img);
      if (items.length === 0) {
        add({
          role: 'model',
          text: 'I could not find any pick-up or drop-off times in that photo. Try a clearer, closer photo of the schedule.',
        });
      } else {
        add({
          role: 'model',
          text:
            'I found these times:\n' +
            items.map(describeItem).join('\n') +
            '\n\nThe AI can misread handwriting, so please check them. Should I set weekly reminders? ' +
            '(This replaces any reminders you set before.)',
        });
        setPending(items);
      }
    } catch {
      add({
        role: 'model',
        text: 'Sorry, I could not read that photo. Check your internet connection and try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const onCamera = () => {
    if (busy) return;
    Alert.alert(
      'Send schedule photo?',
      'The photo is sent to Google\'s Gemini AI to read the times. Only use a photo you are comfortable sharing.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Choose photo', onPress: runPhoto },
      ]
    );
  };

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    const n = await saveScheduleReminders(pending);
    setPending(null);
    add({
      role: 'model',
      text:
        n > 0
          ? `Done. ${n} weekly reminder${n === 1 ? ' is' : 's are'} set. Your list is open below, and you can delete any of them. When one goes off, tap it to open Kid-in-Car Reminder.`
          : 'I could not set the reminders. Please allow notifications for WithMe in your phone settings and try again.',
    });
    await refreshList();
    setShowList(true);
    setBusy(false);
  };

  const cancelPending = () => {
    setPending(null);
    add({ role: 'model', text: 'No problem, nothing was saved. Send a clearer photo whenever you like.' });
  };

  return (
    <>
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Open AI-enabled Helper"
      >
        <Text style={styles.fabText}>AI-enabled Helper</Text>
      </TouchableOpacity>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>AI-enabled Helper</Text>
              <TouchableOpacity
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close AI-enabled Helper"
              >
                <Ionicons name="close" size={26} color={colors.ink} />
              </TouchableOpacity>
            </View>

            <FlatList
              ref={listRef}
              data={msgs}
              keyExtractor={(_, i) => String(i)}
              contentContainerStyle={styles.list}
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
              renderItem={({ item }) => (
                <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.botBubble]}>
                  <Text style={item.role === 'user' ? styles.userText : styles.botText}>{item.text}</Text>
                </View>
              )}
              ListFooterComponent={
                busy ? (
                  <View style={[styles.bubble, styles.botBubble]}>
                    <ActivityIndicator color={colors.primary} />
                  </View>
                ) : null
              }
            />

            {showList ? (
              <View style={styles.listPanel}>
                <View style={styles.listHeader}>
                  <Text style={styles.listTitle}>My reminders</Text>
                  {reminders.length > 0 ? (
                    <TouchableOpacity onPress={askDeleteAll} accessibilityRole="button">
                      <Text style={styles.deleteAll}>Delete all</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                {reminders.length === 0 ? (
                  <Text style={styles.emptyText}>No reminders set. Tap the camera to add a schedule.</Text>
                ) : (
                  <ScrollView style={styles.listScroll}>
                    {reminders.map((r) => (
                      <View key={r.id} style={styles.listRow}>
                        <Text style={styles.listText}>{describeItem(r.item)}</Text>
                        <TouchableOpacity
                          onPress={() => askDelete(r)}
                          accessibilityRole="button"
                          accessibilityLabel={`Delete ${describeItem(r.item)}`}
                        >
                          <Ionicons name="trash-outline" size={22} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>
            ) : null}

            {pending ? (
              <View style={styles.confirmRow}>
                <TouchableOpacity style={styles.confirmYes} onPress={confirm} disabled={busy}>
                  <Text style={styles.confirmYesText}>Set reminders</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.confirmNo} onPress={cancelPending} disabled={busy}>
                  <Text style={styles.confirmNoText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <View style={styles.inputRow}>
              <TouchableOpacity
                onPress={onCamera}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Add schedule photo"
              >
                <Ionicons name="camera-outline" size={26} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={toggleList}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Show my reminders"
              >
                <Ionicons name={showList ? 'list' : 'list-outline'} size={26} color={colors.primary} />
              </TouchableOpacity>
              <TextInput
                style={styles.input}
                value={input}
                onChangeText={setInput}
                placeholder="Ask about WithMe 24/7"
                placeholderTextColor={colors.mutedText}
                onSubmitEditing={send}
                returnKeyType="send"
                multiline={false}
              />
              <TouchableOpacity
                onPress={send}
                style={styles.sendButton}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel="Send message"
              >
                <Ionicons name="send" size={20} color={colors.white} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 24,
    paddingHorizontal: 18,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    height: '78%',
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  list: { paddingHorizontal: 16, paddingBottom: 8, gap: 10 },
  bubble: { maxWidth: '86%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  botBubble: { alignSelf: 'flex-start', backgroundColor: colors.tint },
  userBubble: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  botText: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  userText: { color: colors.white, fontSize: 15, lineHeight: 21 },
  listPanel: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.tint,
  },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  listTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  deleteAll: { fontSize: 14, fontWeight: '600', color: colors.error },
  emptyText: { fontSize: 14, color: colors.mutedText, lineHeight: 20 },
  listScroll: { maxHeight: 170 },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.tint,
  },
  listText: { fontSize: 15, color: colors.ink },
  confirmRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 8 },
  confirmYes: { flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  confirmYesText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  confirmNo: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  confirmNoText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingTop: 10 },
  iconButton: { padding: 4 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: colors.white,
    marginHorizontal: 4,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
