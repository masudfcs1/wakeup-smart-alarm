import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import {
  AppHeader,
  EmeraldButton,
  GlowCard,
  GlowToggle,
  PillBadge,
  SectionHeader,
} from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { createDefaultMission, MISSION_CATALOG, MISSION_META_MAP } from '@/services/missions';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { AlarmThemeId, Difficulty, MissionConfig, MissionType, RepeatType } from '@/types/models';
import { pad2, WEEKDAY_MIN } from '@/utils/time';

const REPEAT_OPTIONS: { id: RepeatType; label: string }[] = [
  { id: 'once', label: 'Once' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekdays', label: 'Mon–Fri' },
  { id: 'workdays', label: 'Workdays' },
  { id: 'weekends', label: 'Weekends' },
  { id: 'custom', label: 'Custom' },
  { id: 'interval', label: 'Interval' },
  { id: 'shift', label: 'Shift' },
];

const SUNRISE_THEMES: { id: AlarmThemeId; label: string; color: string }[] = [
  { id: 'mint', label: 'Botanical Sage', color: '#567241' },
  { id: 'sunrise', label: 'Terracotta', color: '#B8643B' },
  { id: 'midnight', label: 'Midnight Plum', color: '#6E58A6' },
  { id: 'ocean', label: 'Eucalyptus', color: '#3F7280' },
  { id: 'aurora', label: 'Forest Mist', color: '#214A36' },
  { id: 'sunset', label: 'Clay Rose', color: '#B84D3D' },
];

export default function AlarmEditorScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useWakeUpStore((s) => s.alarms.find((a) => a.id === id));
  const sounds = useWakeUpStore((s) => s.sounds);
  const templates = useWakeUpStore((s) => s.customMissionTemplates);
  const settings = useWakeUpStore((s) => s.settings);
  const addAlarm = useWakeUpStore((s) => s.addAlarm);
  const updateAlarm = useWakeUpStore((s) => s.updateAlarm);
  const deleteAlarm = useWakeUpStore((s) => s.deleteAlarm);
  const disabledMissionTypes = useWakeUpStore((s) => s.admin.disabledMissionTypes);

  const [label, setLabel] = useState(existing?.label ?? 'Morning Wake-Up');
  const [hour, setHour] = useState(existing?.hour ?? 7);
  const [minute, setMinute] = useState(existing?.minute ?? 0);
  const [repeatType, setRepeatType] = useState<RepeatType>(existing?.repeatType ?? 'weekdays');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(existing?.daysOfWeek ?? [1, 2, 3, 4, 5]);
  const [intervalDays, setIntervalDays] = useState(String(existing?.intervalDays ?? 2));
  const [skipHolidays, setSkipHolidays] = useState(existing?.skipHolidays ?? true);
  const [soundEnabled, setSoundEnabled] = useState(existing?.soundEnabled ?? true);
  const [soundId, setSoundId] = useState(existing?.soundId ?? settings.defaultSoundId);
  const [customMusicLabel, setCustomMusicLabel] = useState(existing?.customMusicLabel ?? '');
  const [customMusicUrl, setCustomMusicUrl] = useState(existing?.customMusicUrl ?? '');
  const [volume, setVolume] = useState(existing?.volume ?? settings.defaultVolume);
  const [gradualVolume, setGradualVolume] = useState(existing?.gradualVolume ?? true);
  const [vibration, setVibration] = useState(existing?.vibration ?? true);
  const [flashlight, setFlashlight] = useState(existing?.flashlight ?? false);
  const [voiceAnnouncement, setVoiceAnnouncement] = useState(existing?.voiceAnnouncement ?? true);
  const [voiceText, setVoiceText] = useState(existing?.voiceText ?? 'Good morning! Rise and shine.');
  const [weatherMessageEnabled, setWeatherMessageEnabled] = useState(existing?.weatherMessageEnabled ?? true);
  const [sunriseTheme, setSunriseTheme] = useState<AlarmThemeId>(existing?.sunriseTheme ?? 'mint');
  const [wakeWindowMinutes, setWakeWindowMinutes] = useState(existing?.wakeWindowMinutes ?? 15);
  const [emergencyBackupEnabled, setEmergencyBackupEnabled] = useState(existing?.emergencyBackupEnabled ?? true);
  const [snoozeEnabled, setSnoozeEnabled] = useState(existing?.snooze.enabled ?? true);
  const [snoozeMax, setSnoozeMax] = useState(existing?.snooze.maxAttempts ?? 2);
  const [snoozeDur, setSnoozeDur] = useState(existing?.snooze.durationMinutes ?? 5);
  const [snoozeMini, setSnoozeMini] = useState(existing?.snooze.requireMiniMission ?? false);
  const [snoozeEscalate, setSnoozeEscalate] = useState(existing?.snooze.escalateDifficulty ?? true);
  const [confirmHard, setConfirmHard] = useState(existing?.snooze.confirmDisableHard ?? true);
  const [missions, setMissions] = useState<MissionConfig[]>(existing?.missions ?? [createDefaultMission('math', 'medium')]);

  const toggleDay = (d: number) => {
    setDaysOfWeek((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
    setRepeatType('custom');
  };

  const addMission = (type: MissionType) => {
    setMissions((prev) => [...prev, createDefaultMission(type, 'medium')]);
  };

  const setMissionDifficulty = (mId: string, diff: Difficulty) => {
    setMissions((prev) => prev.map((m) => (m.id === mId ? { ...m, difficulty: diff } : m)));
  };

  const handleSave = async () => {
    const payload = {
      label: label.trim() || 'WakeUp Alarm',
      hour,
      minute,
      bedtimeHour: (hour - 8 + 24) % 24,
      bedtimeMinute: minute,
      enabled: existing?.enabled ?? true,
      repeatType,
      daysOfWeek:
        repeatType === 'weekdays' || repeatType === 'workdays'
          ? [1, 2, 3, 4, 5]
          : repeatType === 'weekends'
            ? [0, 6]
            : repeatType === 'daily'
              ? [0, 1, 2, 3, 4, 5, 6]
              : daysOfWeek,
      intervalDays: repeatType === 'interval' ? Math.max(1, parseInt(intervalDays, 10) || 2) : undefined,
      timezone: settings.timezone,
      skipHolidays,
      snooze: {
        enabled: snoozeEnabled,
        maxAttempts: snoozeMax,
        durationMinutes: snoozeDur,
        requireMiniMission: snoozeMini,
        escalateDifficulty: snoozeEscalate,
        emergencyDismissEnabled: true,
        confirmDisableHard: confirmHard,
      },
      volume,
      gradualVolume,
      gradualVolumeSec: 30,
      soundEnabled,
      soundId,
      customMusicLabel: customMusicLabel.trim() || undefined,
      customMusicUrl: customMusicUrl.trim() || undefined,
      vibration,
      flashlight,
      voiceAnnouncement,
      voiceText: voiceText.trim(),
      weatherMessageEnabled,
      sunriseTheme,
      wakeWindowMinutes,
      emergencyBackupEnabled,
      emergencyBackupOffsetMin: 10,
      missions,
    };

    if (existing) {
      await updateAlarm(existing.id, payload);
    } else {
      await addAlarm(payload);
    }
    router.back();
  };

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader
          title={existing ? 'Edit Alarm' : 'New Alarm'}
          onBack={() => router.back()}
          rightIcon={existing ? 'trash-outline' : 'time-outline'}
          onRightPress={() => {
            if (existing) {
              void deleteAlarm(existing.id).then(() => router.back());
            } else {
              router.replace('/alarm-dial');
            }
          }}
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Time Stepper Hero */}
          <GlowCard style={styles.timeCard}>
            <View style={styles.stepperCol}>
              <Pressable onPress={() => setHour((h) => (h + 1) % 24)} style={[styles.stepArrow, { backgroundColor: theme.surfaceSoft }]}>
                <Ionicons name="chevron-up" size={22} color={theme.text} />
              </Pressable>
              <Text style={[styles.timeDigit, { color: theme.text }]}>{pad2(hour)}</Text>
              <Pressable onPress={() => setHour((h) => (h + 23) % 24)} style={[styles.stepArrow, { backgroundColor: theme.surfaceSoft }]}>
                <Ionicons name="chevron-down" size={22} color={theme.text} />
              </Pressable>
            </View>
            <Text style={[styles.timeColon, { color: theme.primary }]}>:</Text>
            <View style={styles.stepperCol}>
              <Pressable onPress={() => setMinute((m) => (m + 5) % 60)} style={[styles.stepArrow, { backgroundColor: theme.surfaceSoft }]}>
                <Ionicons name="chevron-up" size={22} color={theme.text} />
              </Pressable>
              <Text style={[styles.timeDigit, { color: theme.text }]}>{pad2(minute)}</Text>
              <Pressable onPress={() => setMinute((m) => (m + 55) % 60)} style={[styles.stepArrow, { backgroundColor: theme.surfaceSoft }]}>
                <Ionicons name="chevron-down" size={22} color={theme.text} />
              </Pressable>
            </View>
          </GlowCard>

          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder="Alarm label (e.g., Morning Run)"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.text, backgroundColor: theme.surface, borderColor: theme.borderSoft, marginTop: 12 }]}
          />

          {/* Repeat Schedule */}
          <SectionHeader title="Repeat Schedule" style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 12 }}>
            <View style={styles.chipWrap}>
              {REPEAT_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.id}
                  onPress={() => setRepeatType(opt.id)}
                  style={[styles.chip, { backgroundColor: repeatType === opt.id ? theme.primary : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: repeatType === opt.id ? '#FFFFFF' : theme.textSecondary }}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {WEEKDAY_MIN.map((ch, d) => {
                const active = daysOfWeek.includes(d);
                return (
                  <Pressable
                    key={d}
                    onPress={() => toggleDay(d)}
                    style={[styles.dayCircle, { backgroundColor: active ? theme.primary : theme.surfaceSoft }]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '800', color: active ? '#FFFFFF' : theme.textSecondary }}>
                      {ch}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {repeatType === 'interval' && (
              <TextInput
                value={intervalDays}
                onChangeText={setIntervalDays}
                keyboardType="number-pad"
                placeholder="Every N days"
                style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
              />
            )}
            <View style={styles.toggleRow}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text }}>Skip holiday exceptions</Text>
              <GlowToggle value={skipHolidays} onValueChange={setSkipHolidays} />
            </View>
          </GlowCard>

          {/* Wake-Up Missions (Multi-mission stack!) */}
          <SectionHeader title={`Wake-Up Missions (${missions.length})`} style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 12 }}>
            {missions.map((m) => (
              <View key={m.id} style={[styles.missionItem, { backgroundColor: theme.surfaceSoft }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>
                    {MISSION_META_MAP[m.type]?.emoji} {MISSION_META_MAP[m.type]?.label}
                  </Text>
                  <Pressable onPress={() => setMissions((prev) => prev.filter((x) => x.id !== m.id))}>
                    <Ionicons name="close-circle" size={20} color={theme.danger} />
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                  {(['easy', 'medium', 'hard', 'expert'] as Difficulty[]).map((d) => (
                    <Pressable
                      key={d}
                      onPress={() => setMissionDifficulty(m.id, d)}
                      style={[styles.diffPill, { backgroundColor: m.difficulty === d ? theme.primary : theme.surface }]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: m.difficulty === d ? '#FFFFFF' : theme.textMuted, textTransform: 'capitalize' }}>
                        {d}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}

            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>Add Mission to Stack</Text>
            <View style={styles.chipWrap}>
              {MISSION_CATALOG.filter((m) => !disabledMissionTypes.includes(m.type)).map((m) => (
                <Pressable
                  key={m.type}
                  onPress={() => addMission(m.type)}
                  style={[styles.chip, { backgroundColor: theme.primarySoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.primaryStrong }}>
                    {m.emoji} +{m.shortLabel}
                  </Text>
                </Pressable>
              ))}
            </View>
            {templates.length > 0 && (
              <>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>Apply Saved Combo</Text>
                <View style={styles.chipWrap}>
                  {templates.map((tpl) => (
                    <Pressable
                      key={tpl.id}
                      onPress={() => setMissions(tpl.missions.map((mm, i) => ({ ...mm, id: `${mm.id}_${Date.now()}_${i}` })))}
                      style={[styles.chip, { backgroundColor: theme.infoSoft }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.info }}>{tpl.name}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </GlowCard>

          {/* Sound, Music & Wake Features */}
          <SectionHeader title="Sound & Sensory" style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 12 }}>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Alarm Sound</Text>
              <GlowToggle value={soundEnabled} onValueChange={setSoundEnabled} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {sounds.filter((s) => !s.isRelaxation || s.category === 'birds' || s.category === 'rain').map((sn) => (
                <Pressable
                  key={sn.id}
                  onPress={() => setSoundId(sn.id)}
                  style={[styles.chip, { backgroundColor: soundId === sn.id ? theme.primary : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: soundId === sn.id ? '#FFFFFF' : theme.textSecondary }}>
                    {sn.title}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>Volume {Math.round(volume * 100)}%</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[0.3, 0.5, 0.7, 0.85, 1.0].map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setVolume(v)}
                    style={[styles.volPill, { backgroundColor: Math.abs(volume - v) < 0.08 ? theme.primary : theme.surfaceSoft }]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: Math.abs(volume - v) < 0.08 ? '#FFFFFF' : theme.textSecondary }}>
                      {Math.round(v * 100)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <TextInput
              value={customMusicLabel}
              onChangeText={setCustomMusicLabel}
              placeholder="Optional Spotify/Music track label"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
            />
            <TextInput
              value={customMusicUrl}
              onChangeText={setCustomMusicUrl}
              placeholder="Spotify/Apple Music deep link (optional)"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
            />
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Gradual volume ramp (30s)</Text>
              <GlowToggle value={gradualVolume} onValueChange={setGradualVolume} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Vibration</Text>
              <GlowToggle value={vibration} onValueChange={setVibration} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Flashlight strobe</Text>
              <GlowToggle value={flashlight} onValueChange={setFlashlight} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Voice announcement</Text>
              <GlowToggle value={voiceAnnouncement} onValueChange={setVoiceAnnouncement} />
            </View>
            {voiceAnnouncement && (
              <TextInput
                value={voiceText}
                onChangeText={setVoiceText}
                placeholder="Phrase spoken on wake-up"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
              />
            )}
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Weather wake-up message</Text>
              <GlowToggle value={weatherMessageEnabled} onValueChange={setWeatherMessageEnabled} />
            </View>
          </GlowCard>

          {/* Sunrise Theme & Smart Intelligence */}
          <SectionHeader title="Sunrise Theme & Smart Window" style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 12 }}>
            <View style={styles.chipWrap}>
              {SUNRISE_THEMES.map((tItem) => (
                <Pressable
                  key={tItem.id}
                  onPress={() => setSunriseTheme(tItem.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: sunriseTheme === tItem.id ? tItem.color : theme.surfaceSoft,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: sunriseTheme === tItem.id ? '#FFFFFF' : theme.textSecondary }}>
                    {tItem.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>
              Optional Smart Wake-Up Window: {wakeWindowMinutes === 0 ? 'Exact time' : `±${wakeWindowMinutes} min`}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[0, 10, 15, 20, 30].map((w) => (
                <Pressable
                  key={w}
                  onPress={() => setWakeWindowMinutes(w)}
                  style={[styles.chip, { backgroundColor: wakeWindowMinutes === w ? theme.primary : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: wakeWindowMinutes === w ? '#FFFFFF' : theme.textSecondary }}>
                    {w === 0 ? 'Off' : `${w}m`}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Emergency backup alarm (+10m)</Text>
              <GlowToggle value={emergencyBackupEnabled} onValueChange={setEmergencyBackupEnabled} />
            </View>
          </GlowCard>

          {/* Smart Snooze & Anti-Cheat */}
          <SectionHeader title="Smart Snooze & Anti-Cheat" style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 12 }}>
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Allow snooze</Text>
              <GlowToggle value={snoozeEnabled} onValueChange={setSnoozeEnabled} />
            </View>
            {snoozeEnabled && (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 13, color: theme.textSecondary }}>Max attempts</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {[1, 2, 3, 5].map((n) => (
                      <Pressable
                        key={n}
                        onPress={() => setSnoozeMax(n)}
                        style={[styles.volPill, { backgroundColor: snoozeMax === n ? theme.primary : theme.surfaceSoft }]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: snoozeMax === n ? '#FFFFFF' : theme.textSecondary }}>{n}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 13, color: theme.textSecondary }}>Duration (min)</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {[3, 5, 10, 15].map((n) => (
                      <Pressable
                        key={n}
                        onPress={() => setSnoozeDur(n)}
                        style={[styles.volPill, { backgroundColor: snoozeDur === n ? theme.primary : theme.surfaceSoft }]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: snoozeDur === n ? '#FFFFFF' : theme.textSecondary }}>{n}m</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                <View style={styles.toggleRow}>
                  <Text style={styles.rowLabel(theme)}>Mini mission before snoozing</Text>
                  <GlowToggle value={snoozeMini} onValueChange={setSnoozeMini} />
                </View>
                <View style={styles.toggleRow}>
                  <Text style={styles.rowLabel(theme)}>Escalate difficulty after snooze</Text>
                  <GlowToggle value={snoozeEscalate} onValueChange={setSnoozeEscalate} />
                </View>
              </>
            )}
            <View style={styles.toggleRow}>
              <Text style={styles.rowLabel(theme)}>Confirm before disabling hard alarms</Text>
              <GlowToggle value={confirmHard} onValueChange={setConfirmHard} />
            </View>
            <PillBadge label="Emergency bypass always logs anti-cheat audit" icon="shield-outline" bg={theme.warningSoft} color={theme.warning} />
          </GlowCard>

          <EmeraldButton
            title={existing ? 'Save Alarm Changes' : 'Create & Schedule Alarm'}
            icon="checkmark-circle"
            onPress={() => void handleSave()}
            style={{ marginTop: 22 }}
          />
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = {
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  timeCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, paddingVertical: 20 },
  stepperCol: { alignItems: 'center', gap: 10 },
  stepArrow: { width: 52, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  timeDigit: { fontSize: 54, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  timeColon: { fontSize: 44, fontWeight: '800', marginBottom: 4 },
  input: { height: 48, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.pill },
  dayCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: (theme: { text: string }) => ({ fontSize: 14, fontWeight: '600' as const, color: theme.text, flex: 1, marginRight: 10 }),
  missionItem: { padding: 12, borderRadius: 16 },
  diffPill: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: RADII.pill },
  volPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADII.pill },
} as const;
