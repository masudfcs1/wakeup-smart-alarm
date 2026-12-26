import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { ProgressRing } from '@/components/ui/Charts';
import {
  EmeraldButton,
  GlowCard,
  GlowToggle,
  MetricTile,
  PillBadge,
  SectionHeader,
} from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { getDailyMotivationalMessage } from '@/services/aiAssistant';
import {
  computeSleepAnalytics,
  getLocalWeatherBrief,
  getSmartCalendarSuggestion,
} from '@/services/analytics';
import { t } from '@/services/i18n';
import { MISSION_META_MAP } from '@/services/missions';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import {
  describeRepeatRule,
  formatClockParts,
  formatCountdown,
  formatDurationShort,
  formatTimeLabel,
  getNextUpcomingAlarm,
} from '@/utils/time';

export default function HomeScreen() {
  const theme = useAppTheme();
  const [now, setNow] = useState(() => new Date());

  const user = useWakeUpStore((s) => s.user);
  const alarms = useWakeUpStore((s) => s.alarms);
  const holidayExceptions = useWakeUpStore((s) => s.holidayExceptions);
  const sleepEntries = useWakeUpStore((s) => s.sleepEntries);
  const dismissLogs = useWakeUpStore((s) => s.dismissLogs);
  const sleepTargetMinutes = useWakeUpStore((s) => s.sleepTargetMinutes);
  const gamification = useWakeUpStore((s) => s.gamification);
  const reminders = useWakeUpStore((s) => s.reminders);
  const settings = useWakeUpStore((s) => s.settings);
  const banners = useWakeUpStore((s) => s.admin.banners);
  const toggleAlarm = useWakeUpStore((s) => s.toggleAlarm);
  const triggerAlarmNow = useWakeUpStore((s) => s.triggerAlarmNow);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const travelOffset = settings.travelMode.enabled ? settings.travelMode.shiftHours : 0;
  const nextInfo = useMemo(
    () => getNextUpcomingAlarm(alarms, now, holidayExceptions, travelOffset),
    [alarms, now, holidayExceptions, travelOffset]
  );
  const analytics = useMemo(
    () => computeSleepAnalytics(sleepEntries, dismissLogs, sleepTargetMinutes),
    [sleepEntries, dismissLogs, sleepTargetMinutes]
  );
  const weather = useMemo(() => getLocalWeatherBrief(settings.weatherCity, now), [settings.weatherCity, now]);
  const calSuggestion = useMemo(
    () => getSmartCalendarSuggestion(reminders, alarms, settings.commuteMinutes),
    [reminders, alarms, settings.commuteMinutes]
  );

  const liveClock = formatClockParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const activeAlarms = alarms.filter((a) => a.enabled);
  const greeting = now.getHours() < 12 ? t(settings.language, 'goodMorning') : now.getHours() < 18 ? 'Good afternoon' : t(settings.language, 'goodEvening');
  const firstName = user?.name?.split(' ')[0] || 'Sleeper';
  const activeBanner = banners.find((b) => b.active);
  const quote = getDailyMotivationalMessage(now);

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          {/* Top Greeting Bar */}
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.dateText, { color: theme.textSecondary }]}>
                {format(now, 'EEEE, MMM d')}
              </Text>
              <Text style={[styles.greetText, { color: theme.text }]} numberOfLines={1}>
                {greeting}, {firstName}
              </Text>
            </View>
            <View style={styles.topIcons}>
              <Pressable
                accessibilityLabel="AI Sleep Assistant"
                onPress={() => router.push('/assistant')}
                style={[styles.iconCircle, { backgroundColor: theme.surface, borderColor: theme.borderSoft }]}
              >
                <Ionicons name="sparkles" size={19} color={theme.primary} />
              </Pressable>
              <Pressable
                accessibilityLabel="Settings"
                onPress={() => router.push('/settings')}
                style={[styles.iconCircle, { backgroundColor: theme.surface, borderColor: theme.borderSoft }]}
              >
                <Ionicons name="settings-outline" size={20} color={theme.text} />
              </Pressable>
            </View>
          </View>

          {/* Hero Live Clock + Next Alarm Deep Forest Pine Card */}
          <LinearGradient
            colors={theme.heroDark}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, { shadowColor: theme.shadowColor }]}
          >
            <View style={styles.heroSparkleDot1} />
            <View style={styles.heroSparkleDot2} />
            <View style={styles.heroTopLine}>
              <View style={[styles.heroPill, { backgroundColor: 'rgba(211,226,179,0.22)' }]}>
                <Ionicons name="alarm" size={13} color={theme.surfaceMatcha} />
                <Text style={[styles.heroPillText, { color: theme.isDark ? '#FFFFFF' : '#EBF2DF' }]}>
                  {nextInfo ? `${t(settings.language, 'nextAlarm')} · ${formatCountdown(nextInfo.remainingMs)}` : 'No active alarm'}
                </Text>
              </View>
              <Text style={styles.heroSecBadge}>:{String(now.getSeconds()).padStart(2, '0')}</Text>
            </View>

            <View style={styles.clockRow}>
              <Text style={styles.heroClock}>{liveClock.time}</Text>
              {liveClock.period ? <Text style={styles.heroMeridiem}>{liveClock.period}</Text> : null}
            </View>

            <View style={styles.heroFooter}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroSubLabel}>
                  {nextInfo ? nextInfo.alarm.label : 'Tap Set Alarm to build your wake rhythm'}
                </Text>
                <Text style={styles.heroSubMeta}>
                  {nextInfo
                    ? `${formatTimeLabel(nextInfo.alarm.hour, nextInfo.alarm.minute, settings.use24Hour)} · ${describeRepeatRule(nextInfo.alarm)}`
                    : `${activeAlarms.length} active · Target ${formatDurationShort(sleepTargetMinutes)}`}
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  nextInfo ? triggerAlarmNow(nextInfo.alarm.id) : router.push('/alarm-dial')
                }
                style={[styles.heroActionBtn, { backgroundColor: '#FFFFFF' }]}
              >
                <Ionicons name={nextInfo ? 'play' : 'add'} size={15} color={theme.primaryStrong} />
                <Text style={[styles.heroActionText, { color: theme.primaryStrong }]}>{nextInfo ? 'Test Ring' : 'New'}</Text>
              </Pressable>
            </View>
          </LinearGradient>

          {/* Quick Actions Strip */}
          <View style={styles.quickRow}>
            {[
              { label: 'Sleep Dial', icon: 'time-outline' as const, route: '/alarm-dial' as const, color: theme.primary },
              { label: 'AI Coach', icon: 'chatbubbles-outline' as const, route: '/assistant' as const, color: theme.info },
              { label: 'Missions', icon: 'flash-outline' as const, route: '/missions-lab' as const, color: theme.warning },
              { label: 'Habits', icon: 'checkmark-circle-outline' as const, route: '/habits' as const, color: theme.primaryStrong },
            ].map((item) => (
              <Pressable
                key={item.label}
                onPress={() => router.push(item.route)}
                style={[styles.quickChip, { backgroundColor: theme.surface, borderColor: theme.borderSoft }]}
              >
                <View style={[styles.quickIcon, { backgroundColor: `${item.color}1E` }]}>
                  <Ionicons name={item.icon} size={18} color={item.color} />
                </View>
                <Text style={[styles.quickLabel, { color: theme.text }]} numberOfLines={1}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Sleep Health Overview + Progress Rings */}
          <SectionHeader title="Sleep & Wake Health" actionLabel="Analytics" onAction={() => router.push('/(tabs)/sleep')} />
          <GlowCard style={styles.healthCard}>
            <View style={styles.ringRow}>
              <ProgressRing
                size={92}
                progress={Math.min(1, (analytics.lastNight?.durationMinutes ?? 450) / sleepTargetMinutes)}
                label={analytics.lastNight ? formatDurationShort(analytics.lastNight.durationMinutes).replace(' ', '\n').split('\n')[0] : '7h'}
                sublabel="Last night"
                color={theme.primary}
              />
              <ProgressRing
                size={92}
                progress={gamification.productivityScore / 100}
                label={`${gamification.productivityScore}`}
                sublabel="Productivity"
                color={theme.accent}
              />
              <ProgressRing
                size={92}
                progress={analytics.consistencyScore / 100}
                label={`${analytics.consistencyScore}%`}
                sublabel="Consistency"
                color={theme.warning}
              />
            </View>
            <View style={[styles.disclaimerLine, { borderTopColor: theme.borderSoft }]}>
              <Ionicons name="information-circle-outline" size={14} color={theme.textMuted} />
              <Text style={[styles.disclaimerText, { color: theme.textMuted }]}>
                Target {formatDurationShort(sleepTargetMinutes)} · Estimated local insights, not medical diagnostics.
              </Text>
            </View>
          </GlowCard>

          {/* Metrics Grid */}
          <View style={styles.metricRow}>
            <MetricTile
              icon="flame"
              label="Wake Streak"
              value={`${gamification.currentStreak} days`}
              sub={`Best ${gamification.longestStreak}d · Lvl ${gamification.level}`}
              tint={theme.warning}
              onPress={() => router.push('/gamification')}
            />
            <MetricTile
              icon="sunny"
              label="Weather Wake Brief"
              value={`${weather.tempC}°C ${weather.emoji}`}
              sub={weather.condition}
              tint={theme.info}
            />
          </View>

          {/* Editorial Matcha Leaf Motivational Callout (matching center phone quote card!) */}
          {settings.motivationalQuotesEnabled && (
            <Pressable
              onPress={() => router.push('/assistant')}
              style={[
                styles.matchaQuoteCard,
                { backgroundColor: theme.surfaceMatcha, borderColor: theme.borderSoft },
              ]}
            >
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.quoteMark, { color: theme.primaryStrong }]}>“</Text>
                <Text style={[styles.quoteText, { color: theme.text }]}>{quote}</Text>
                <Text style={[styles.calBrief, { color: theme.textSecondary }]}>
                  {calSuggestion.headline} — {calSuggestion.recommendedWakeTime ? `wake by ${calSuggestion.recommendedWakeTime}` : 'steady rhythm'}
                </Text>
              </View>
              <View style={[styles.quoteCircleBtn, { backgroundColor: theme.primaryStrong }]}>
                <Ionicons name="play" size={18} color="#FFFFFF" />
              </View>
            </Pressable>
          )}

          {/* Active Alarms Preview */}
          <SectionHeader
            title={`${t(settings.language, 'activeAlarms')} (${activeAlarms.length})`}
            actionLabel={t(settings.language, 'seeAll')}
            onAction={() => router.push('/(tabs)/alarms')}
            style={{ marginTop: 14 }}
          />
          <View style={{ gap: 10 }}>
            {(activeAlarms.length > 0 ? activeAlarms : alarms).slice(0, 3).map((alarm, idx) => {
              const p = formatClockParts(alarm.hour, alarm.minute, settings.use24Hour);
              const isWarm = idx % 2 === 1;
              return (
                <GlowCard
                  key={alarm.id}
                  onPress={() => router.push({ pathname: '/alarm-editor', params: { id: alarm.id } })}
                  style={[
                    styles.alarmRow,
                    { backgroundColor: isWarm ? theme.surfaceCream : theme.surfaceSoft },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
                      <Text style={[styles.alarmTime, { color: theme.text }]}>{p.time}</Text>
                      {p.period ? (
                        <Text style={[styles.alarmPeriod, { color: theme.textSecondary }]}>{p.period}</Text>
                      ) : null}
                      {alarm.missions[0] ? (
                        <Text style={{ fontSize: 13, marginLeft: 4 }}>
                          {MISSION_META_MAP[alarm.missions[0].type]?.emoji}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={[styles.alarmMeta, { color: theme.textMuted }]}>
                      {alarm.label} · {describeRepeatRule(alarm)}
                    </Text>
                  </View>
                  <GlowToggle
                    value={alarm.enabled}
                    onValueChange={() => void toggleAlarm(alarm.id)}
                    accessibilityLabel={`Toggle ${alarm.label}`}
                  />
                </GlowCard>
              );
            })}
          </View>

          {/* Active Admin Promo Banner */}
          {activeBanner && (
            <GlowCard
              onPress={() => router.push('/gamification')}
              style={[styles.bannerCard, { borderColor: `${activeBanner.color}44`, marginTop: 16 }]}
            >
              <View style={[styles.bannerDot, { backgroundColor: activeBanner.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bannerTitle, { color: theme.text }]}>{activeBanner.title}</Text>
                <Text style={[styles.bannerSub, { color: theme.textMuted }]}>{activeBanner.subtitle}</Text>
              </View>
              <PillBadge label={activeBanner.ctaText} color={activeBanner.color} bg={`${activeBanner.color}1C`} />
            </GlowCard>
          )}

          {/* Quick Add Button */}
          <EmeraldButton
            title={t(settings.language, 'setAlarm')}
            icon="alarm-outline"
            onPress={() => router.push('/alarm-dial')}
            style={{ marginTop: 18 }}
          />
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 112 },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 12 },
  dateText: { fontSize: 13, fontWeight: '600', letterSpacing: 0.2 },
  greetText: { fontSize: 25, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
  topIcons: { flexDirection: 'row', gap: 10 },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 28,
    padding: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.26,
    shadowRadius: 20,
    elevation: 7,
  },
  heroSparkleDot1: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255,255,255,0.16)',
    top: -36,
    right: -24,
  },
  heroSparkleDot2: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.75)',
    top: 30,
    right: 68,
  },
  heroTopLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  heroPillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  heroSecBadge: { color: 'rgba(255,255,255,0.86)', fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  clockRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 14, marginBottom: 12 },
  heroClock: { color: '#FFFFFF', fontSize: 52, fontWeight: '800', letterSpacing: -1.8, fontVariant: ['tabular-nums'] },
  heroMeridiem: { color: 'rgba(255,255,255,0.9)', fontSize: 20, fontWeight: '700' },
  heroFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  heroSubLabel: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  heroSubMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '500', marginTop: 2 },
  heroActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
  },
  heroActionText: { color: '#173A29', fontSize: 12, fontWeight: '800' },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  quickChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
  },
  quickIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 11, fontWeight: '700' },
  healthCard: { marginBottom: 14 },
  ringRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 6 },
  disclaimerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  disclaimerText: { fontSize: 11, flex: 1 },
  metricRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  matchaQuoteCard: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  quoteMark: { fontSize: 28, fontWeight: '800', lineHeight: 24, marginBottom: -4 },
  quoteCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteText: { fontSize: 15, fontWeight: '700', lineHeight: 21 },
  calBrief: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  alarmRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  alarmTime: { fontSize: 23, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  alarmPeriod: { fontSize: 13, fontWeight: '700' },
  alarmMeta: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  bannerCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bannerDot: { width: 10, height: 10, borderRadius: 5 },
  bannerTitle: { fontSize: 14, fontWeight: '700' },
  bannerSub: { fontSize: 12, marginTop: 2 },
});
