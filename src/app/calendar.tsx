import { Ionicons } from '@expo/vector-icons';
import { addDays, format } from 'date-fns';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, EmeraldButton, GlowCard, PillBadge, SectionHeader } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { ReminderEvent } from '@/types/models';
import { formatDateKey, formatSecondsTimer } from '@/utils/time';

const REM_CATS: ReminderEvent['category'][] = ['event', 'exam', 'work', 'medication', 'meeting', 'birthday', 'task'];

export default function CalendarScreen() {
  const theme = useAppTheme();
  const reminders = useWakeUpStore((s) => s.reminders);
  const countdowns = useWakeUpStore((s) => s.countdowns);
  const addReminder = useWakeUpStore((s) => s.addReminder);
  const toggleReminderComplete = useWakeUpStore((s) => s.toggleReminderComplete);
  const deleteReminder = useWakeUpStore((s) => s.deleteReminder);
  const addCountdown = useWakeUpStore((s) => s.addCountdown);
  const toggleCountdown = useWakeUpStore((s) => s.toggleCountdown);
  const resetCountdown = useWakeUpStore((s) => s.resetCountdown);
  const deleteCountdown = useWakeUpStore((s) => s.deleteCountdown);

  const [tab, setTab] = useState<'reminders' | 'timers'>('reminders');
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(new Date(), i)), []);
  const [selectedDate, setSelectedDate] = useState(formatDateKey(new Date()));
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:30');
  const [cat, setCat] = useState<ReminderEvent['category']>('task');
  const [timerLabel, setTimerLabel] = useState('');
  const [timerMin, setTimerMin] = useState('15');

  const sortedReminders = [...reminders].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="Calendar & Timers" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={[styles.segment, { backgroundColor: theme.surfaceSoft }]}>
            <Pressable onPress={() => setTab('reminders')} style={[styles.segBtn, tab === 'reminders' && { backgroundColor: theme.surface }]}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: tab === 'reminders' ? theme.text : theme.textMuted }}>Smart Reminders</Text>
            </Pressable>
            <Pressable onPress={() => setTab('timers')} style={[styles.segBtn, tab === 'timers' && { backgroundColor: theme.surface }]}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: tab === 'timers' ? theme.text : theme.textMuted }}>Countdowns ({countdowns.length})</Text>
            </Pressable>
          </View>

          {tab === 'reminders' && (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
                {weekDays.map((d) => {
                  const key = formatDateKey(d);
                  const active = selectedDate === key;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => setSelectedDate(key)}
                      style={[styles.dayPill, { backgroundColor: active ? theme.primary : theme.surface, borderColor: active ? theme.primary : theme.borderSoft }]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: active ? 'rgba(255,255,255,0.85)' : theme.textMuted }}>{format(d, 'EEE')}</Text>
                      <Text style={{ fontSize: 17, fontWeight: '800', color: active ? '#FFFFFF' : theme.text }}>{format(d, 'd')}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <GlowCard style={{ gap: 10, marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>Quick Reminder ({selectedDate})</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Exam, meeting, meds, birthday..."
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                  />
                  <TextInput
                    value={time}
                    onChangeText={setTime}
                    placeholder="09:30"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { width: 78, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                  />
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {REM_CATS.map((c) => (
                    <Pressable key={c} onPress={() => setCat(c)} style={[styles.chip, { backgroundColor: cat === c ? theme.primary : theme.surfaceSoft }]}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: cat === c ? '#FFFFFF' : theme.textSecondary, textTransform: 'capitalize' }}>{c}</Text>
                    </Pressable>
                  ))}
                </View>
                <EmeraldButton
                  title="Schedule Reminder"
                  icon="notifications-outline"
                  onPress={() => {
                    if (!title.trim()) return;
                    addReminder({
                      title: title.trim(),
                      description: `Scheduled for ${selectedDate}`,
                      category: cat,
                      date: selectedDate,
                      time: /^\d{2}:\d{2}$/.test(time) ? time : '09:00',
                      repeat: 'none',
                      notifyBeforeMin: 15,
                    });
                    setTitle('');
                  }}
                />
              </GlowCard>

              <SectionHeader title="All Upcoming Reminders" />
              <View style={{ gap: 10 }}>
                {sortedReminders.map((r) => (
                  <GlowCard key={r.id} style={styles.remRow}>
                    <Pressable onPress={() => toggleReminderComplete(r.id)}>
                      <Ionicons name={r.completed ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={r.completed ? theme.primary : theme.textMuted} />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontSize: 14.5, fontWeight: '700', color: theme.text, textDecorationLine: r.completed ? 'line-through' : 'none' }}>
                          {r.title}
                        </Text>
                        <PillBadge label={r.category} />
                      </View>
                      <Text style={{ fontSize: 12, color: theme.textMuted }}>{r.date} · {r.time} · {r.repeat}</Text>
                    </View>
                    <Pressable onPress={() => deleteReminder(r.id)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={17} color={theme.textMuted} />
                    </Pressable>
                  </GlowCard>
                ))}
              </View>
            </>
          )}

          {tab === 'timers' && (
            <>
              <GlowCard style={{ gap: 10, marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>New Countdown Timer</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={timerLabel}
                    onChangeText={setTimerLabel}
                    placeholder="Label (e.g., Tea steep)"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                  />
                  <TextInput
                    value={timerMin}
                    onChangeText={setTimerMin}
                    keyboardType="number-pad"
                    placeholder="Min"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { width: 70, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                  />
                </View>
                <EmeraldButton
                  title="Add Timer"
                  icon="timer-outline"
                  onPress={() => {
                    const m = Math.max(1, parseInt(timerMin, 10) || 10);
                    addCountdown(timerLabel.trim() || `${m}m Timer`, m * 60, theme.primary);
                    setTimerLabel('');
                  }}
                />
              </GlowCard>

              <View style={{ gap: 12 }}>
                {countdowns.map((c) => (
                  <GlowCard key={c.id} style={styles.timerCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textSecondary }}>{c.label}</Text>
                      <Text style={{ fontSize: 36, fontWeight: '800', color: c.presetColor, fontVariant: ['tabular-nums'] }}>
                        {formatSecondsTimer(c.remainingSec)}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable onPress={() => toggleCountdown(c.id)} style={[styles.iconBtn, { backgroundColor: c.running ? theme.warningSoft : theme.primarySoft }]}>
                        <Ionicons name={c.running ? 'pause' : 'play'} size={20} color={c.running ? theme.warning : theme.primaryStrong} />
                      </Pressable>
                      <Pressable onPress={() => resetCountdown(c.id)} style={[styles.iconBtn, { backgroundColor: theme.surfaceSoft }]}>
                        <Ionicons name="refresh" size={18} color={theme.text} />
                      </Pressable>
                      <Pressable onPress={() => deleteCountdown(c.id)} style={[styles.iconBtn, { backgroundColor: theme.dangerSoft }]}>
                        <Ionicons name="trash-outline" size={18} color={theme.danger} />
                      </Pressable>
                    </View>
                  </GlowCard>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: RADII.pill, gap: 4, marginBottom: 14 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: RADII.pill },
  dayPill: { width: 52, height: 64, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  input: { height: 44, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: RADII.pill },
  remRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timerCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
