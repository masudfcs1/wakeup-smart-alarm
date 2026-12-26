import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HorizontalBar } from '@/components/ui/Charts';
import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, EmeraldButton, GlowCard, PillBadge, SectionHeader } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { Habit } from '@/types/models';
import { formatDateKey } from '@/utils/time';

const CAT_ICONS: Record<Habit['category'], { emoji: string; color: string }> = {
  hydration: { emoji: '💧', color: '#38BDF8' },
  exercise: { emoji: '🏃', color: '#24CF6C' },
  meditation: { emoji: '🧘', color: '#A78BFA' },
  reading: { emoji: '📚', color: '#F59E0B' },
  journal: { emoji: '✍️', color: '#F472B6' },
  task: { emoji: '✅', color: '#10B981' },
};

export default function HabitsScreen() {
  const theme = useAppTheme();
  const habits = useWakeUpStore((s) => s.habits);
  const routines = useWakeUpStore((s) => s.routines);
  const toggleHabitToday = useWakeUpStore((s) => s.toggleHabitToday);
  const addHabit = useWakeUpStore((s) => s.addHabit);
  const deleteHabit = useWakeUpStore((s) => s.deleteHabit);
  const toggleRoutineStep = useWakeUpStore((s) => s.toggleRoutineStep);
  const setActiveRoutine = useWakeUpStore((s) => s.setActiveRoutine);

  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [newCat, setNewCat] = useState<Habit['category']>('hydration');

  const todayKey = formatDateKey(new Date());
  const doneCount = habits.filter((h) => h.completedDates.includes(todayKey)).length;
  const pct = habits.length ? doneCount / habits.length : 0;

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="Habits & Routines" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <GlowCard style={{ gap: 10, marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>Today&apos;s Morning Checklist</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>{doneCount} of {habits.length} completed</Text>
              </View>
              <PillBadge label={`${Math.round(pct * 100)}%`} icon="flame" />
            </View>
            <HorizontalBar progress={pct} height={10} />
          </GlowCard>

          <SectionHeader title="Daily Habits" />
          <View style={{ gap: 10 }}>
            {habits.map((h) => {
              const done = h.completedDates.includes(todayKey);
              return (
                <GlowCard key={h.id} style={styles.habitRow}>
                  <Pressable onPress={() => toggleHabitToday(h.id)} style={[styles.checkCircle, { backgroundColor: done ? h.color : theme.surfaceSoft, borderColor: done ? h.color : theme.border }]}>
                    {done && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: theme.text, textDecorationLine: done ? 'line-through' : 'none' }}>
                      {h.icon} {h.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.textMuted }}>
                      {h.targetText}{h.reminderTime ? ` · ${h.reminderTime}` : ''} · 🔥 {h.streak}d streak (best {h.bestStreak}d)
                    </Text>
                  </View>
                  <Pressable onPress={() => deleteHabit(h.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={17} color={theme.textMuted} />
                  </Pressable>
                </GlowCard>
              );
            })}
          </View>

          <SectionHeader title="Add Custom Habit" style={{ marginTop: 20 }} />
          <GlowCard style={{ gap: 10 }}>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Habit name (e.g., Cold shower)"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
            />
            <TextInput
              value={newTarget}
              onChangeText={setNewTarget}
              placeholder="Goal (e.g., 2 minutes)"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {(Object.keys(CAT_ICONS) as Habit['category'][]).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setNewCat(c)}
                  style={[styles.chip, { backgroundColor: newCat === c ? theme.primary : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: newCat === c ? '#FFFFFF' : theme.textSecondary, textTransform: 'capitalize' }}>
                    {CAT_ICONS[c].emoji} {c}
                  </Text>
                </Pressable>
              ))}
            </View>
            <EmeraldButton
              title="Add Habit"
              icon="add-circle-outline"
              onPress={() => {
                if (!newTitle.trim()) return;
                addHabit({
                  title: newTitle.trim(),
                  category: newCat,
                  icon: CAT_ICONS[newCat].emoji,
                  color: CAT_ICONS[newCat].color,
                  targetText: newTarget.trim() || 'Daily',
                });
                setNewTitle('');
                setNewTarget('');
              }}
            />
          </GlowCard>

          <SectionHeader title="Morning Routines" style={{ marginTop: 22 }} />
          <View style={{ gap: 12 }}>
            {routines.map((r) => (
              <GlowCard key={r.id} style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>{r.name}</Text>
                    <Text style={{ fontSize: 12, color: theme.textMuted }}>{r.description}</Text>
                  </View>
                  <Pressable onPress={() => setActiveRoutine(r.id)}>
                    <PillBadge label={r.isActive ? 'Active' : 'Activate'} bg={r.isActive ? theme.primarySoft : theme.surfaceSoft} color={r.isActive ? theme.primaryStrong : theme.textMuted} />
                  </Pressable>
                </View>
                {r.steps.map((st) => (
                  <Pressable
                    key={st.id}
                    onPress={() => toggleRoutineStep(r.id, st.id)}
                    style={[styles.stepRow, { backgroundColor: theme.surfaceSoft }]}
                  >
                    <Ionicons name={st.completedToday ? 'checkbox' : 'square-outline'} size={20} color={st.completedToday ? theme.primary : theme.textMuted} />
                    <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '600', color: theme.text }}>{st.icon} {st.title}</Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>{st.durationMin}m</Text>
                  </Pressable>
                ))}
              </GlowCard>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  habitRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  checkCircle: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  input: { height: 44, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  chip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: RADII.pill },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 14 },
});
