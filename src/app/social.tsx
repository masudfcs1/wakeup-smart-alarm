import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, EmeraldButton, GlowCard, GlowToggle, PillBadge, SectionHeader } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { SharedGroup } from '@/types/models';

export default function SocialScreen() {
  const theme = useAppTheme();
  const groups = useWakeUpStore((s) => s.sharedGroups);
  const createSharedGroup = useWakeUpStore((s) => s.createSharedGroup);
  const toggleSharedGroupAlarm = useWakeUpStore((s) => s.toggleSharedGroupAlarm);
  const toggleParentalControls = useWakeUpStore((s) => s.toggleParentalControls);
  const addGroupMember = useWakeUpStore((s) => s.addGroupMember);
  const nudgeGroupMember = useWakeUpStore((s) => s.nudgeGroupMember);

  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<SharedGroup['kind']>('family');
  const [newTime, setNewTime] = useState('07:00');
  const [memberInputs, setMemberInputs] = useState<Record<string, string>>({});

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="Shared Alarms & Family" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <GlowCard style={{ gap: 10, marginBottom: 18 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>Create Shared Wake Group</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['family', 'couple', 'team'] as const).map((k) => (
                <Pressable
                  key={k}
                  onPress={() => setNewKind(k)}
                  style={[styles.chip, { backgroundColor: newKind === k ? theme.primary : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: newKind === k ? '#FFFFFF' : theme.textSecondary, textTransform: 'capitalize' }}>
                    {k}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                placeholder="Group name..."
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
              />
              <TextInput
                value={newTime}
                onChangeText={setNewTime}
                placeholder="07:00"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { width: 82, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
              />
            </View>
            <EmeraldButton
              title="Create Group"
              icon="people-outline"
              onPress={() => {
                if (!newName.trim()) return;
                createSharedGroup(newName.trim(), newKind, newTime.trim() || '07:00');
                setNewName('');
              }}
            />
          </GlowCard>

          <SectionHeader title={`Active Groups (${groups.length})`} />
          <View style={{ gap: 14 }}>
            {groups.map((g) => (
              <GlowCard key={g.id} style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 17, fontWeight: '800', color: theme.text }}>{g.name}</Text>
                      <PillBadge label={g.kind.toUpperCase()} />
                    </View>
                    <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
                      Shared Alarm {g.sharedAlarmTime} · Invite code: {g.inviteCode}
                    </Text>
                  </View>
                  <GlowToggle value={g.alarmEnabled} onValueChange={() => toggleSharedGroupAlarm(g.id)} />
                </View>

                <View style={{ gap: 8 }}>
                  {g.members.map((m) => (
                    <View key={m.id} style={[styles.memRow, { backgroundColor: theme.surfaceSoft }]}>
                      <Text style={{ fontSize: 22 }}>{m.avatarEmoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>
                          {m.name} {m.role === 'child' ? '· Child' : m.role === 'owner' ? '· Host' : ''}
                        </Text>
                        <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                          {m.awakeToday ? `Awake ${m.lastWakeTime ?? 'today'}` : 'Still sleeping'} · 🔥 {m.streak}d
                        </Text>
                      </View>
                      {!m.awakeToday ? (
                        <Pressable onPress={() => nudgeGroupMember(g.id, m.id)} style={[styles.nudgeBtn, { backgroundColor: theme.warningSoft }]}>
                          <Text style={{ fontSize: 11, fontWeight: '800', color: theme.warning }}>Nudge</Text>
                        </Pressable>
                      ) : (
                        <Ionicons name="checkmark-circle" size={20} color={theme.success} />
                      )}
                    </View>
                  ))}
                </View>

                {/* Add member inline */}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={memberInputs[g.id] ?? ''}
                    onChangeText={(txt) => setMemberInputs((p) => ({ ...p, [g.id]: txt }))}
                    placeholder="Add member name..."
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { flex: 1, height: 40, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                  />
                  <Pressable
                    onPress={() => {
                      const val = (memberInputs[g.id] ?? '').trim();
                      if (!val) return;
                      addGroupMember(g.id, val, g.kind === 'family' ? 'child' : 'member', '😊');
                      setMemberInputs((p) => ({ ...p, [g.id]: '' }));
                    }}
                    style={[styles.addBtn, { backgroundColor: theme.primarySoft }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.primaryStrong }}>+ Add</Text>
                  </Pressable>
                </View>

                {g.kind === 'family' && (
                  <View style={[styles.parentRow, { borderTopColor: theme.borderSoft }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>Parental Controls</Text>
                      <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                        Bedtime lock {g.bedtimeLockTime ?? '22:00'} · Max {g.maxSnoozeAllowed ?? 1} snooze
                      </Text>
                    </View>
                    <GlowToggle
                      value={g.parentalControlsEnabled}
                      onValueChange={(v) => toggleParentalControls(g.id, v, g.bedtimeLockTime ?? '22:00', g.maxSnoozeAllowed ?? 1)}
                    />
                  </View>
                )}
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
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADII.pill },
  input: { height: 44, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  memRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14 },
  nudgeBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADII.pill },
  addBtn: { paddingHorizontal: 14, borderRadius: 14, justifyContent: 'center' },
  parentRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 10, borderTopWidth: 1 },
});
