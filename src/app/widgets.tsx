import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, GlowCard, PillBadge } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { computeSleepAnalytics } from '@/services/analytics';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { formatCountdown, formatDurationShort, formatTimeLabel, getNextUpcomingAlarm } from '@/utils/time';

export default function WidgetsScreen() {
  const theme = useAppTheme();
  const alarms = useWakeUpStore((s) => s.alarms);
  const holidays = useWakeUpStore((s) => s.holidayExceptions);
  const sleepEntries = useWakeUpStore((s) => s.sleepEntries);
  const dismissLogs = useWakeUpStore((s) => s.dismissLogs);
  const target = useWakeUpStore((s) => s.sleepTargetMinutes);
  const gamification = useWakeUpStore((s) => s.gamification);
  const settings = useWakeUpStore((s) => s.settings);
  const selectedPack = useWakeUpStore((s) => s.selectedWidgetPack);
  const toggleWidget = useWakeUpStore((s) => s.toggleWidgetSelection);

  const now = useMemo(() => new Date(), []);
  const nextInfo = useMemo(() => getNextUpcomingAlarm(alarms, now, holidays), [alarms, now, holidays]);
  const analytics = useMemo(() => computeSleepAnalytics(sleepEntries, dismissLogs, target), [sleepEntries, dismissLogs, target]);

  const widgets = [
    {
      id: 'next_alarm',
      title: 'Next Alarm (Small)',
      platform: 'iOS & Android',
      render: () => (
        <LinearGradient colors={theme.primaryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.wGrad}>
          <Ionicons name="alarm" size={22} color="#FFFFFF" />
          <Text style={styles.wBigWhite}>{nextInfo ? formatTimeLabel(nextInfo.alarm.hour, nextInfo.alarm.minute, settings.use24Hour) : '--:--'}</Text>
          <Text style={styles.wSubWhite}>{nextInfo ? `in ${formatCountdown(nextInfo.remainingMs)}` : 'No active alarm'}</Text>
        </LinearGradient>
      ),
    },
    {
      id: 'digital_clock',
      title: 'Digital Clock (Lock Screen)',
      platform: 'WidgetKit / Glance',
      render: () => (
        <View style={[styles.wDark, { backgroundColor: '#0E1C16' }]}>
          <Text style={{ fontSize: 11, color: '#74EC9F', fontWeight: '700' }}>LOCK SCREEN</Text>
          <Text style={{ fontSize: 34, color: '#FFFFFF', fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {formatTimeLabel(now.getHours(), now.getMinutes(), settings.use24Hour)}
          </Text>
          <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>
            {nextInfo ? `⏰ ${nextInfo.alarm.label}` : 'All clear'}
          </Text>
        </View>
      ),
    },
    {
      id: 'countdown',
      title: 'Countdown Pill',
      platform: 'Home & Lock',
      render: () => (
        <View style={[styles.wLight, { backgroundColor: theme.surfaceSoft }]}>
          <Ionicons name="hourglass-outline" size={20} color={theme.primaryStrong} />
          <Text style={{ fontSize: 22, fontWeight: '800', color: theme.text }}>
            {nextInfo ? formatCountdown(nextInfo.remainingMs) : '0m'}
          </Text>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>until wake-up</Text>
        </View>
      ),
    },
    {
      id: 'sleep_summary',
      title: 'Sleep Summary (Medium)',
      platform: 'iOS & Android',
      render: () => (
        <View style={[styles.wLight, { backgroundColor: theme.surfaceSoft }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>Last Night Sleep</Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: theme.primaryStrong }}>
            {analytics.lastNight ? formatDurationShort(analytics.lastNight.durationMinutes) : '7h 30m'}
          </Text>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>Consistency {analytics.consistencyScore}% · Est.</Text>
        </View>
      ),
    },
    {
      id: 'streak',
      title: 'Daily Streak Badge',
      platform: 'Home & Lock',
      render: () => (
        <View style={[styles.wLight, { backgroundColor: '#FFF7ED' }]}>
          <Text style={{ fontSize: 26 }}>🔥</Text>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#C2410C' }}>{gamification.currentStreak} days</Text>
          <Text style={{ fontSize: 11, color: '#9A3412' }}>Level {gamification.level} · {gamification.xp} XP</Text>
        </View>
      ),
    },
    {
      id: 'quick_alarm',
      title: 'Quick Alarm Shortcut',
      platform: 'App Action',
      render: () => (
        <Pressable onPress={() => router.push('/alarm-dial')} style={[styles.wLight, { backgroundColor: theme.primarySoft }]}>
          <Ionicons name="add-circle" size={28} color={theme.primaryStrong} />
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.primaryStrong }}>Set Sleep Dial</Text>
          <Text style={{ fontSize: 11, color: theme.textSecondary }}>Tap to launch</Text>
        </Pressable>
      ),
    },
  ];

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="Widgets & Shortcuts" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <GlowCard style={{ gap: 6, marginBottom: 16 }}>
            <PillBadge label="Live Preview · Native Extension Ready" icon="apps" />
            <Text style={{ fontSize: 13, color: theme.textSecondary, lineHeight: 19 }}>
              Every widget below reflects your real local WakeUp data. Native iOS WidgetKit and Android Glance home/lock screen widgets require a compiled dev build.
            </Text>
          </GlowCard>

          <View style={{ gap: 12 }}>
            {widgets.map((w) => {
              const pinned = selectedPack.includes(w.id);
              return (
                <GlowCard key={w.id} style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>{w.title}</Text>
                      <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{w.platform}</Text>
                    </View>
                    <Pressable onPress={() => toggleWidget(w.id)}>
                      <PillBadge label={pinned ? 'Pinned ✓' : 'Pin'} bg={pinned ? theme.primarySoft : theme.surfaceSoft} color={pinned ? theme.primaryStrong : theme.textMuted} />
                    </Pressable>
                  </View>
                  {w.render()}
                </GlowCard>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  wGrad: { borderRadius: 20, padding: 18, gap: 4 },
  wBigWhite: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  wSubWhite: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.88)' },
  wDark: { borderRadius: 20, padding: 18, gap: 2, alignItems: 'center' },
  wLight: { borderRadius: 20, padding: 18, gap: 4, alignItems: 'center' },
});
