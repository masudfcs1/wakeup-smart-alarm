import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CalendarHeatmap,
  TrendLineChart,
  WeeklySleepBarChart,
} from '@/components/ui/Charts';
import { LuminousBackground } from '@/components/ui/LuminousBackground';
import {
  AppHeader,
  EmeraldButton,
  GlowCard,
  GlowToggle,
  MetricTile,
  PillBadge,
  SectionHeader,
} from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { computeSleepAnalytics } from '@/services/analytics';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { SleepEntry } from '@/types/models';
import { formatDurationShort } from '@/utils/time';

const FACTORS = ['No caffeine after 2PM', 'Consistent bedtime', 'Exercise', 'Late screen time', 'Meditation', 'Cool room', 'Herbal tea'];
const MOODS: SleepEntry['mood'][] = ['refreshed', 'good', 'okay', 'groggy', 'tired'];

export default function SleepScreen() {
  const theme = useAppTheme();
  const sleepEntries = useWakeUpStore((s) => s.sleepEntries);
  const dismissLogs = useWakeUpStore((s) => s.dismissLogs);
  const sleepTargetMinutes = useWakeUpStore((s) => s.sleepTargetMinutes);
  const activeStart = useWakeUpStore((s) => s.activeSleepSessionStart);
  const health = useWakeUpStore((s) => s.healthIntegration);
  const startSleepSession = useWakeUpStore((s) => s.startSleepSession);
  const endSleepSession = useWakeUpStore((s) => s.endSleepSession);
  const logSleepEntry = useWakeUpStore((s) => s.logSleepEntry);
  const deleteSleepEntry = useWakeUpStore((s) => s.deleteSleepEntry);
  const setSleepTarget = useWakeUpStore((s) => s.setSleepTarget);
  const simulateHealthSync = useWakeUpStore((s) => s.simulateHealthSync);
  const updateHealthIntegration = useWakeUpStore((s) => s.updateHealthIntegration);

  const [chartTab, setChartTab] = useState<'week' | 'month' | 'calendar'>('week');
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [manualHours, setManualHours] = useState('7.5');
  const [manualQuality, setManualQuality] = useState(4);
  const [manualMood, setManualMood] = useState<SleepEntry['mood']>('good');
  const [manualNotes, setManualNotes] = useState('');
  const [manualFactors, setManualFactors] = useState<string[]>(['Consistent bedtime']);

  const analytics = useMemo(
    () => computeSleepAnalytics(sleepEntries, dismissLogs, sleepTargetMinutes),
    [sleepEntries, dismissLogs, sleepTargetMinutes]
  );

  const recentJournal = useMemo(() => [...sleepEntries].reverse().slice(0, 6), [sleepEntries]);

  const handleSaveManual = () => {
    const hrs = Math.max(1, Math.min(16, parseFloat(manualHours) || 7.5));
    const durMin = Math.round(hrs * 60);
    const wake = new Date();
    const bed = new Date(wake.getTime() - durMin * 60_000);
    if (activeStart) {
      endSleepSession(manualQuality, manualMood, manualNotes, manualFactors);
    } else {
      logSleepEntry({
        date: format(wake, 'yyyy-MM-dd'),
        bedtimeIso: bed.toISOString(),
        wakeIso: wake.toISOString(),
        durationMinutes: durMin,
        quality: manualQuality,
        mood: manualMood,
        notes: manualNotes.trim() || 'Logged manually in WakeUp.',
        factors: manualFactors,
        source: 'manual',
        estimatedWakeEfficiency: Math.min(96, Math.max(60, 65 + manualQuality * 6)),
        isEstimated: true,
      });
    }
    setManualNotes('');
    setLogModalOpen(false);
  };

  const toggleFactor = (f: string) => {
    setManualFactors((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <AppHeader
          title="Sleep Analytics"
          hideLeft
          rightIcon="sparkles-outline"
          onRightPress={() => router.push('/assistant')}
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Live Sleep Recorder Hero */}
          <LinearGradient
            colors={theme.heroDark}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, { shadowColor: theme.shadowColor }]}
          >
            <View style={{ flex: 1 }}>
              <PillBadge label={activeStart ? 'Recording sleep...' : 'Sleep Tracker'} bg="rgba(255,255,255,0.22)" color="#FFFFFF" />
              <Text style={styles.heroTitle}>
                {activeStart ? `Started ${format(new Date(activeStart), 'HH:mm')}` : `Bedtime Coach: ${analytics.recommendedBedtime}`}
              </Text>
              <Text style={styles.heroSub}>
                Goal: {formatDurationShort(sleepTargetMinutes)} · Avg: {formatDurationShort(analytics.weeklyAvgMinutes)}
              </Text>
            </View>
            <View style={styles.heroBtns}>
              <Pressable
                onPress={() => (activeStart ? setLogModalOpen(true) : startSleepSession())}
                style={styles.heroWhiteBtn}
              >
                <Ionicons name={activeStart ? 'stop' : 'moon'} size={16} color={theme.primaryStrong} />
                <Text style={[styles.heroWhiteText, { color: theme.primaryStrong }]}>{activeStart ? 'Wake Up' : 'Sleep Now'}</Text>
              </Pressable>
              <Pressable onPress={() => setLogModalOpen(true)} style={styles.heroGhostBtn}>
                <Text style={styles.heroGhostText}>+ Log</Text>
              </Pressable>
            </View>
          </LinearGradient>

          {/* Accuracy Disclaimer */}
          <GlowCard style={styles.disclaimerCard}>
            <Ionicons name="shield-checkmark-outline" size={18} color={theme.info} />
            <Text style={[styles.disclaimerText, { color: theme.textSecondary }]}>
              Sleep duration, debt, and wake-efficiency scores are local estimates derived from logged timing — not medically validated sleep-stage measurements.
            </Text>
          </GlowCard>

          {/* Key Analytics Tiles */}
          <View style={styles.gridRow}>
            <MetricTile
              icon="hourglass-outline"
              label="Est. Sleep Debt (7d)"
              value={formatDurationShort(analytics.sleepDebtMinutes)}
              sub={analytics.sleepDebtMinutes <= 45 ? 'Well rested' : 'Aim earlier tonight'}
              tint={analytics.sleepDebtMinutes > 90 ? '#F59E0B' : theme.primary}
            />
            <MetricTile
              icon="pulse-outline"
              label="Consistency"
              value={`${analytics.consistencyScore}%`}
              sub={`${analytics.goalHitCount7d}/7 nights hit goal`}
              tint="#41B8F5"
            />
          </View>
          <View style={[styles.gridRow, { marginTop: 12 }]}>
            <MetricTile
              icon="star-outline"
              label="Avg Quality"
              value={`${analytics.avgQuality} / 5`}
              sub={`Wake perf ${analytics.wakePerformanceScore}/100`}
              tint="#A78BFA"
            />
            <MetricTile
              icon="alarm-outline"
              label="Snooze Rate"
              value={`${analytics.snoozeRatePct}%`}
              sub={`${dismissLogs.length} dismissals tracked`}
              tint="#F97316"
            />
          </View>

          {/* Sleep Target Adjuster */}
          <GlowCard style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>Nightly Sleep Target</Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>{formatDurationShort(sleepTargetMinutes)}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => setSleepTarget(sleepTargetMinutes - 15)} style={[styles.stepBtn, { backgroundColor: theme.surfaceSoft }]}>
                <Ionicons name="remove" size={18} color={theme.text} />
              </Pressable>
              <Pressable onPress={() => setSleepTarget(sleepTargetMinutes + 15)} style={[styles.stepBtn, { backgroundColor: theme.primarySoft }]}>
                <Ionicons name="add" size={18} color={theme.primaryStrong} />
              </Pressable>
            </View>
          </GlowCard>

          {/* Charts Switcher */}
          <SectionHeader title="Trends & History" style={{ marginTop: 20 }} />
          <View style={[styles.segment, { backgroundColor: theme.surfaceSoft }]}>
            {(
              [
                ['week', 'Weekly'],
                ['month', 'Monthly'],
                ['calendar', 'Calendar'],
              ] as const
            ).map(([id, lbl]) => {
              const active = chartTab === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => setChartTab(id)}
                  style={[styles.segBtn, active && { backgroundColor: theme.surface }]}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: active ? theme.text : theme.textMuted }}>
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <GlowCard style={{ marginTop: 12 }}>
            {chartTab === 'week' && (
              <>
                <Text style={[styles.chartTitle, { color: theme.text }]}>Last 7 Nights vs Target ({(sleepTargetMinutes / 60).toFixed(1)}h)</Text>
                <WeeklySleepBarChart
                  data={analytics.weeklySeries}
                  targetHours={sleepTargetMinutes / 60}
                />
              </>
            )}
            {chartTab === 'month' && (
              <>
                <Text style={[styles.chartTitle, { color: theme.text }]}>Weekly Average Duration (4 Weeks)</Text>
                <TrendLineChart
                  values={analytics.monthlySeries.map((m) => m.hours)}
                  labels={analytics.monthlySeries.map((m) => `${m.label} (${m.hours}h)`)}
                  color={theme.primary}
                />
              </>
            )}
            {chartTab === 'calendar' && (
              <>
                <Text style={[styles.chartTitle, { color: theme.text }]}>28-Day Goal Attainment Heatmap</Text>
                <CalendarHeatmap entries={sleepEntries} targetMinutes={sleepTargetMinutes} />
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                  <PillBadge label="On target" bg={theme.primary} color="#0B2315" />
                  <PillBadge label="Close" bg={theme.primaryGradient[0]} color="#0B2315" />
                  <PillBadge label="Short" bg={theme.warning} color="#0B2315" />
                  <PillBadge label="Debt night" bg={theme.dangerSoft} color={theme.danger} />
                </View>
              </>
            )}
          </GlowCard>

          {/* Health Platform Integrations */}
          <SectionHeader title="Health Integrations" style={{ marginTop: 22 }} />
          <GlowCard style={{ gap: 12 }}>
            <View style={styles.healthRow}>
              <View style={[styles.healthIcon, { backgroundColor: '#FFE4E6' }]}>
                <Ionicons name="heart" size={18} color="#E11D48" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>Apple HealthKit</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  {health.appleHealthConnected ? 'Connected (local sync preview)' : 'iOS dev build bridge ready'}
                </Text>
              </View>
              <Pressable
                onPress={() => simulateHealthSync('apple')}
                style={[styles.syncBtn, { backgroundColor: health.appleHealthConnected ? theme.primarySoft : theme.surfaceSoft }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: health.appleHealthConnected ? theme.primaryStrong : theme.text }}>
                  {health.appleHealthConnected ? 'Synced' : 'Connect'}
                </Text>
              </Pressable>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.borderSoft }]} />
            <View style={styles.healthRow}>
              <View style={[styles.healthIcon, { backgroundColor: '#E7EFE0' }]}>
                <Ionicons name="fitness" size={18} color="#4B6B39" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>Android Health Connect</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  {health.healthConnectConnected ? 'Connected (local sync preview)' : 'Android dev build bridge ready'}
                </Text>
              </View>
              <Pressable
                onPress={() => simulateHealthSync('android')}
                style={[styles.syncBtn, { backgroundColor: health.healthConnectConnected ? theme.primarySoft : theme.surfaceSoft }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: health.healthConnectConnected ? theme.primaryStrong : theme.text }}>
                  {health.healthConnectConnected ? 'Synced' : 'Connect'}
                </Text>
              </Pressable>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.borderSoft }]} />
            <View style={styles.healthRow}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text, flex: 1 }}>Auto-import sleep window</Text>
              <GlowToggle
                value={health.autoImportSleep}
                onValueChange={(v) => updateHealthIntegration({ autoImportSleep: v })}
              />
            </View>
          </GlowCard>

          {/* Sleep Quality Journal */}
          <SectionHeader
            title="Sleep Quality Journal"
            actionLabel="+ New entry"
            onAction={() => setLogModalOpen(true)}
            style={{ marginTop: 22 }}
          />
          <View style={{ gap: 10 }}>
            {recentJournal.map((e) => (
              <GlowCard key={e.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>
                      {formatDurationShort(e.durationMinutes)}
                    </Text>
                    <PillBadge label={e.mood} />
                    <PillBadge label={`Est. ${e.estimatedWakeEfficiency}%`} bg={theme.surfaceSoft} color={theme.textSecondary} />
                  </View>
                  <Pressable onPress={() => deleteSleepEntry(e.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={16} color={theme.textMuted} />
                  </Pressable>
                </View>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  {e.date} · Quality {'★'.repeat(e.quality)}{'☆'.repeat(5 - e.quality)} · {e.source}
                </Text>
                <Text style={{ fontSize: 13, color: theme.textSecondary }}>{e.notes}</Text>
                {e.factors.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                    {e.factors.map((f) => (
                      <PillBadge key={f} label={f} bg={theme.surfaceSoft} color={theme.textMuted} />
                    ))}
                  </View>
                )}
              </GlowCard>
            ))}
          </View>
        </ScrollView>

        {/* Manual Sleep Log / End Session Modal */}
        <Modal visible={logModalOpen} transparent animationType="slide" onRequestClose={() => setLogModalOpen(false)}>
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalSheet, { backgroundColor: theme.surface }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {activeStart ? 'Finish Sleep Session' : 'Log Sleep Night'}
              </Text>
              {!activeStart && (
                <>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>Duration (hours)</Text>
                  <TextInput
                    value={manualHours}
                    onChangeText={setManualHours}
                    keyboardType="decimal-pad"
                    style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                  />
                </>
              )}
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>Quality Rating</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {[1, 2, 3, 4, 5].map((q) => (
                  <Pressable
                    key={q}
                    onPress={() => setManualQuality(q)}
                    style={[styles.ratingBtn, { backgroundColor: manualQuality >= q ? theme.primarySoft : theme.surfaceSoft }]}
                  >
                    <Text style={{ fontSize: 18, color: manualQuality >= q ? '#F59E0B' : theme.textMuted }}>★</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>Morning Mood</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {MOODS.map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setManualMood(m)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: manualMood === m ? theme.primary : theme.surfaceSoft,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: manualMood === m ? '#FFFFFF' : theme.textSecondary }}>
                      {m}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>Factors</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {FACTORS.map((f) => {
                  const sel = manualFactors.includes(f);
                  return (
                    <Pressable
                      key={f}
                      onPress={() => toggleFactor(f)}
                      style={[styles.chip, { backgroundColor: sel ? theme.primarySoft : theme.surfaceSoft, borderColor: sel ? theme.primary : 'transparent', borderWidth: 1 }]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '600', color: sel ? theme.primaryStrong : theme.textMuted }}>{f}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={manualNotes}
                onChangeText={setManualNotes}
                placeholder="Notes about last night's rest..."
                placeholderTextColor={theme.textMuted}
                multiline
                style={[styles.input, { height: 74, textAlignVertical: 'top', paddingTop: 10, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <EmeraldButton title="Cancel" variant="secondary" onPress={() => setLogModalOpen(false)} style={{ flex: 1 }} />
                <EmeraldButton title="Save Entry" onPress={handleSaveManual} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 112 },
  heroCard: {
    borderRadius: 26,
    padding: 20,
    gap: 14,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 6,
  },
  heroTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', marginTop: 8 },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontSize: 13, fontWeight: '600', marginTop: 2 },
  heroBtns: { flexDirection: 'row', gap: 10 },
  heroWhiteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.pill,
  },
  heroWhiteText: { color: '#173A29', fontSize: 13, fontWeight: '800' },
  heroGhostBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  heroGhostText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  disclaimerCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14, padding: 12 },
  disclaimerText: { flex: 1, fontSize: 11.5, lineHeight: 16 },
  gridRow: { flexDirection: 'row', gap: 12 },
  stepBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', borderRadius: RADII.pill, padding: 4, gap: 4 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: RADII.pill },
  chartTitle: { fontSize: 14, fontWeight: '700', marginBottom: 10 },
  healthRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  healthIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  syncBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADII.pill },
  divider: { height: 1 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 12, maxHeight: '90%' },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  input: { height: 46, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  ratingBtn: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADII.pill },
});
