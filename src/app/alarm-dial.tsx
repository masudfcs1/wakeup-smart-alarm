import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import {
  AppHeader,
  EmeraldButton,
  GlowCard,
  GlowToggle,
} from '@/components/ui/Primitives';
import { SleepClockDial } from '@/components/ui/SleepClockDial';
import { useAppTheme } from '@/hooks/useAppTheme';
import { t } from '@/services/i18n';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { RepeatType } from '@/types/models';
import { pad2 } from '@/utils/time';

export default function AlarmDialScreen() {
  const theme = useAppTheme();
  const settings = useWakeUpStore((s) => s.settings);
  const onboarding = useWakeUpStore((s) => s.onboarding);
  const addAlarm = useWakeUpStore((s) => s.addAlarm);
  const setSleepTarget = useWakeUpStore((s) => s.setSleepTarget);

  const [bedHour, setBedHour] = useState(onboarding.bedtimeHour ?? 23);
  const [bedMinute, setBedMinute] = useState(onboarding.bedtimeMinute ?? 0);
  const [wakeHour, setWakeHour] = useState(onboarding.wakeHour ?? 7);
  const [wakeMinute, setWakeMinute] = useState(onboarding.wakeMinute ?? 0);
  const [activePill, setActivePill] = useState<'bed' | 'wake'>('bed');
  const [snoozeEnabled, setSnoozeEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [repeatType, setRepeatType] = useState<RepeatType>('weekdays');

  const adjustTime = (deltaMin: number) => {
    if (activePill === 'bed') {
      const total = ((bedHour * 60 + bedMinute + deltaMin) % 1440 + 1440) % 1440;
      setBedHour(Math.floor(total / 60));
      setBedMinute(total % 60);
    } else {
      const total = ((wakeHour * 60 + wakeMinute + deltaMin) % 1440 + 1440) % 1440;
      setWakeHour(Math.floor(total / 60));
      setWakeMinute(total % 60);
    }
  };

  const handleSave = async () => {
    const dur = ((wakeHour * 60 + wakeMinute) - (bedHour * 60 + bedMinute) + 1440) % 1440 || 480;
    setSleepTarget(dur);
    const days =
      repeatType === 'weekdays'
        ? [1, 2, 3, 4, 5]
        : repeatType === 'weekends'
          ? [0, 6]
          : repeatType === 'daily'
            ? [0, 1, 2, 3, 4, 5, 6]
            : [];
    await addAlarm({
      label: repeatType === 'weekdays' ? 'Weekday Sleep Goal' : 'Smart Dial Alarm',
      hour: wakeHour,
      minute: wakeMinute,
      bedtimeHour: bedHour,
      bedtimeMinute: bedMinute,
      enabled: true,
      repeatType,
      daysOfWeek: days,
      timezone: settings.timezone,
      skipHolidays: true,
      snooze: {
        enabled: snoozeEnabled,
        maxAttempts: snoozeEnabled ? 2 : 0,
        durationMinutes: 5,
        requireMiniMission: false,
        escalateDifficulty: true,
        emergencyDismissEnabled: true,
        confirmDisableHard: false,
      },
      volume: settings.defaultVolume,
      gradualVolume: true,
      gradualVolumeSec: 30,
      soundEnabled,
      soundId: settings.defaultSoundId,
      vibration: settings.vibrationEnabled,
      flashlight: false,
      voiceAnnouncement: true,
      weatherMessageEnabled: true,
      sunriseTheme: 'mint',
      wakeWindowMinutes: 15,
      emergencyBackupEnabled: true,
      emergencyBackupOffsetMin: 10,
      missions: [{ id: `ms_dial_${Date.now()}`, type: 'math', difficulty: 'easy', questionCount: 2, timeLimitSec: 60, operations: ['add', 'sub'] }],
    });
    router.back();
  };

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader
          title="Time"
          onBack={() => router.back()}
          rightIcon="options-outline"
          onRightPress={() => router.push('/alarm-editor')}
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Dual Bedtime / Wake Up Pills (matching LEFT phone screen in uploaded design!) */}
          <View style={styles.pillPair}>
            <Pressable onPress={() => setActivePill('bed')} style={{ flex: 1 }}>
              {activePill === 'bed' ? (
                <LinearGradient
                  colors={theme.primaryGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.timePill, { shadowColor: theme.primary, shadowOpacity: 0.25, shadowRadius: 12 }]}
                >
                  <View style={styles.pillLabelRow}>
                    <Ionicons name="moon" size={14} color="#FFFFFF" />
                    <Text style={[styles.pillTitle, { color: '#FFFFFF' }]}>{t(settings.language, 'bedtime')}</Text>
                  </View>
                  <Text style={[styles.pillClock, { color: '#FFFFFF' }]}>
                    {pad2(bedHour)}:{pad2(bedMinute)}
                  </Text>
                </LinearGradient>
              ) : (
                <View style={[styles.timePill, { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.borderSoft, shadowOpacity: 0.08, shadowRadius: 10, shadowColor: theme.shadowColor }]}>
                  <View style={styles.pillLabelRow}>
                    <Ionicons name="moon" size={14} color={theme.textSecondary} />
                    <Text style={[styles.pillTitle, { color: theme.textSecondary }]}>{t(settings.language, 'bedtime')}</Text>
                  </View>
                  <Text style={[styles.pillClock, { color: theme.text }]}>
                    {pad2(bedHour)}:{pad2(bedMinute)}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable onPress={() => setActivePill('wake')} style={{ flex: 1 }}>
              {activePill === 'wake' ? (
                <LinearGradient
                  colors={theme.primaryGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.timePill, { shadowColor: theme.primary, shadowOpacity: 0.25, shadowRadius: 12 }]}
                >
                  <View style={styles.pillLabelRow}>
                    <Ionicons name="sunny" size={15} color="#FFFFFF" />
                    <Text style={[styles.pillTitle, { color: '#FFFFFF' }]}>{t(settings.language, 'wakeUp')}</Text>
                  </View>
                  <Text style={[styles.pillClock, { color: '#FFFFFF' }]}>
                    {pad2(wakeHour)}:{pad2(wakeMinute)}
                  </Text>
                </LinearGradient>
              ) : (
                <View style={[styles.timePill, { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.borderSoft, shadowOpacity: 0.08, shadowRadius: 10, shadowColor: theme.shadowColor }]}>
                  <View style={styles.pillLabelRow}>
                    <Ionicons name="sunny" size={15} color={theme.text} />
                    <Text style={[styles.pillTitle, { color: theme.textSecondary }]}>{t(settings.language, 'wakeUp')}</Text>
                  </View>
                  <Text style={[styles.pillClock, { color: theme.text }]}>
                    {pad2(wakeHour)}:{pad2(wakeMinute)}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>

          {/* Interactive Draggable Sleep Duration Dial */}
          <View style={styles.dialWrap}>
            <SleepClockDial
              bedtimeHour={bedHour}
              bedtimeMinute={bedMinute}
              wakeHour={wakeHour}
              wakeMinute={wakeMinute}
              onChangeBedtime={(h, m) => {
                setActivePill('bed');
                setBedHour(h);
                setBedMinute(m);
              }}
              onChangeWake={(h, m) => {
                setActivePill('wake');
                setWakeHour(h);
                setWakeMinute(m);
              }}
              size={292}
            />
          </View>

          {/* Fine Nudge Controls for keyboard/precision accessibility */}
          <View style={styles.nudgeRow}>
            {[-30, -15, -5, +5, +15, +30].map((d) => (
              <Pressable
                key={d}
                onPress={() => adjustTime(d)}
                style={[styles.nudgeChip, { backgroundColor: theme.surface, borderColor: theme.borderSoft }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>
                  {d > 0 ? `+${d}m` : `${d}m`}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Repeat Schedule Pills */}
          <View style={styles.repeatRow}>
            {(
              [
                ['weekdays', 'Mon-Fri'],
                ['daily', 'Daily'],
                ['weekends', 'Weekends'],
                ['once', 'Once'],
              ] as const
            ).map(([val, lbl]) => {
              const active = repeatType === val;
              return (
                <Pressable
                  key={val}
                  onPress={() => setRepeatType(val)}
                  style={[
                    styles.repeatChip,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surface,
                      borderColor: active ? theme.primary : theme.borderSoft,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? theme.primaryStrong : theme.textSecondary }}>
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Snooze & Alarm Sound Card (exact match to LEFT screen in uploaded reference!) */}
          <GlowCard style={styles.toggleCard}>
            <View style={styles.toggleRow}>
              <Text style={[styles.toggleLabel, { color: theme.text }]}>
                {t(settings.language, 'snooze')}
              </Text>
              <GlowToggle value={snoozeEnabled} onValueChange={setSnoozeEnabled} accessibilityLabel="Toggle snooze" />
            </View>
            <View style={[styles.divider, { backgroundColor: theme.borderSoft }]} />
            <View style={styles.toggleRow}>
              <Text style={[styles.toggleLabel, { color: theme.text }]}>
                {t(settings.language, 'alarmSound')}
              </Text>
              <GlowToggle value={soundEnabled} onValueChange={setSoundEnabled} accessibilityLabel="Toggle alarm sound" />
            </View>
          </GlowCard>

          <EmeraldButton
            title={t(settings.language, 'setAlarm')}
            icon="alarm"
            onPress={() => void handleSave()}
            style={{ marginTop: 18 }}
          />
          <Pressable
            onPress={() => router.push('/alarm-editor')}
            style={{ alignItems: 'center', marginTop: 14, paddingVertical: 6 }}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.primaryStrong }}>
              Customize missions, ringtone, anti-cheat & more →
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 34 },
  pillPair: { flexDirection: 'row', gap: 14, marginTop: 6, marginBottom: 14 },
  timePill: {
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  pillLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  pillTitle: { fontSize: 13, fontWeight: '600' },
  pillClock: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -0.3 },
  dialWrap: { alignItems: 'center', marginVertical: 10 },
  nudgeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 4, marginBottom: 12 },
  nudgeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  repeatRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  repeatChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  toggleCard: { paddingVertical: 6 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  toggleLabel: { fontSize: 16, fontWeight: '600' },
  divider: { height: 1 },
});
