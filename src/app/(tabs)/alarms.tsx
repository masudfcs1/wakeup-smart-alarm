import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import {
  AppHeader,
  EmeraldButton,
  EmptyState,
  GlowCard,
  GlowToggle,
  PillBadge,
  SectionHeader,
} from '@/components/ui/Primitives';
import { SparklingCrescentMoon } from '@/components/ui/SparklingCrescentMoon';
import { useAppTheme } from '@/hooks/useAppTheme';
import { t } from '@/services/i18n';
import { MISSION_META_MAP } from '@/services/missions';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import {
  computeSleepDurationMinutes,
  describeRepeatRule,
  formatClockParts,
  formatDurationHeroParts,
  getNextUpcomingAlarm,
} from '@/utils/time';

export default function AlarmsScreen() {
  const theme = useAppTheme();
  const alarms = useWakeUpStore((s) => s.alarms);
  const holidayExceptions = useWakeUpStore((s) => s.holidayExceptions);
  const sleepTargetMinutes = useWakeUpStore((s) => s.sleepTargetMinutes);
  const settings = useWakeUpStore((s) => s.settings);
  const toggleAlarm = useWakeUpStore((s) => s.toggleAlarm);
  const duplicateAlarm = useWakeUpStore((s) => s.duplicateAlarm);
  const deleteAlarm = useWakeUpStore((s) => s.deleteAlarm);
  const triggerAlarmNow = useWakeUpStore((s) => s.triggerAlarmNow);
  const addHolidayException = useWakeUpStore((s) => s.addHolidayException);
  const removeHolidayException = useWakeUpStore((s) => s.removeHolidayException);

  const [showAll, setShowAll] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'missions'>('all');
  const [holidayDate, setHolidayDate] = useState('2027-01-15');
  const [holidayLabel, setHolidayLabel] = useState('');
  const [showHolidayForm, setShowHolidayForm] = useState(false);

  const nextInfo = useMemo(
    () => getNextUpcomingAlarm(alarms, new Date(), holidayExceptions, settings.travelMode.enabled ? settings.travelMode.shiftHours : 0),
    [alarms, holidayExceptions, settings.travelMode]
  );

  const heroSleepMinutes = nextInfo
    ? computeSleepDurationMinutes(
        nextInfo.alarm.bedtimeHour,
        nextInfo.alarm.bedtimeMinute,
        nextInfo.alarm.hour,
        nextInfo.alarm.minute
      )
    : sleepTargetMinutes;
  const heroParts = formatDurationHeroParts(heroSleepMinutes);

  const filteredAlarms = alarms.filter((a) => {
    if (filterMode === 'active') return a.enabled;
    if (filterMode === 'missions') return a.missions.length > 0;
    return true;
  });
  const displayed = showAll ? filteredAlarms : filteredAlarms.slice(0, 4);

  const handleConfirmToggle = (id: string) => {
    const alarm = alarms.find((a) => a.id === id);
    if (!alarm) return;
    if (alarm.enabled && alarm.snooze.confirmDisableHard && alarm.missions.some((m) => m.difficulty === 'hard' || m.difficulty === 'expert')) {
      Alert.alert(
        'Disable strict alarm?',
        `"${alarm.label}" uses an anti-cheat hard mission lock. Are you sure you want to turn it off?`,
        [
          { text: 'Keep On', style: 'cancel' },
          { text: 'Disable', style: 'destructive', onPress: () => void toggleAlarm(id) },
        ]
      );
      return;
    }
    void toggleAlarm(id);
  };

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <AppHeader
          title={t(settings.language, 'alarm')}
          leftIcon="time-outline"
          onBack={() => router.push('/alarm-dial')}
          rightIcon="settings-outline"
          onRightPress={() => router.push('/settings')}
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Hero Luminous Sparkling Crescent Moon (directly inspired by uploaded design!) */}
          <Pressable onPress={() => router.push('/alarm-dial')} style={styles.heroCenter}>
            <SparklingCrescentMoon size={172} />
            <Text style={[styles.sleepCaption, { color: theme.textMuted }]}>
              {t(settings.language, 'sleepTime')}
            </Text>
            <View style={styles.heroTimeRow}>
              <Text style={[styles.heroBigDigit, { color: theme.text }]}>{heroParts.hours}</Text>
              <Text style={[styles.heroUnit, { color: theme.text }]}>hr</Text>
              <Text style={[styles.heroBigDigit, { color: theme.text }]}>{heroParts.mins}</Text>
              <Text style={[styles.heroUnit, { color: theme.text }]}>min</Text>
            </View>
            <Text style={[styles.heroHint, { color: theme.primaryStrong }]}>
              Tap moon or dial icon to drag bedtime & wake time →
            </Text>
          </Pressable>

          {/* Filter Pills */}
          <View style={styles.filterRow}>
            {[
              { id: 'all' as const, label: `All (${alarms.length})` },
              { id: 'active' as const, label: `Active (${alarms.filter((a) => a.enabled).length})` },
              { id: 'missions' as const, label: 'With Missions' },
            ].map((f) => {
              const active = filterMode === f.id;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setFilterMode(f.id)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? theme.primary : theme.surface,
                      borderColor: active ? theme.primary : theme.borderSoft,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : theme.textSecondary }}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <SectionHeader
            title={t(settings.language, 'alarm')}
            actionLabel={showAll ? 'Show less' : t(settings.language, 'seeAll')}
            onAction={() => setShowAll((v) => !v)}
          />

          {displayed.length === 0 ? (
            <EmptyState
              emoji="🌙"
              title="No alarms here yet"
              message="Create an alarm using the interactive circular Sleep Dial or customize every mission option."
              ctaLabel="Open Sleep Dial"
              onCta={() => router.push('/alarm-dial')}
            />
          ) : (
            <View style={{ gap: 12 }}>
              {displayed.map((alarm, idx) => {
                const p = formatClockParts(alarm.hour, alarm.minute, settings.use24Hour);
                const cardBg = idx % 2 === 1 ? theme.surfaceCream : theme.surface;
                return (
                  <GlowCard key={alarm.id} style={[styles.alarmCard, { backgroundColor: cardBg }]}>
                    <View style={styles.alarmMainRow}>
                      <Pressable
                        onPress={() => router.push({ pathname: '/alarm-editor', params: { id: alarm.id } })}
                        style={{ flex: 1 }}
                      >
                        <View style={styles.timeRow}>
                          <Text style={[styles.alarmTime, { color: alarm.enabled ? theme.text : theme.textMuted }]}>
                            {p.time}
                          </Text>
                          {p.period ? (
                            <Text style={[styles.alarmPeriod, { color: alarm.enabled ? theme.text : theme.textMuted }]}>
                              {p.period}
                            </Text>
                          ) : null}
                          {alarm.wakeWindowMinutes > 0 && (
                            <PillBadge label={`±${alarm.wakeWindowMinutes}m`} icon="sparkles" />
                          )}
                        </View>
                        <Text style={[styles.alarmSub, { color: theme.textMuted }]}>
                          {describeRepeatRule(alarm)} · {alarm.label}
                        </Text>
                        <View style={styles.badgeLine}>
                          {alarm.missions.map((m) => (
                            <PillBadge
                              key={m.id}
                              label={`${MISSION_META_MAP[m.type]?.emoji ?? '⚡'} ${MISSION_META_MAP[m.type]?.shortLabel ?? m.type}`}
                              bg={theme.surfaceSoft}
                              color={theme.textSecondary}
                            />
                          ))}
                          {alarm.emergencyBackupEnabled && (
                            <PillBadge label="Backup" icon="shield-checkmark" bg={theme.infoSoft} color={theme.info} />
                          )}
                          {alarm.skipHolidays && (
                            <PillBadge label="Holiday skip" bg={theme.warningSoft} color={theme.warning} />
                          )}
                        </View>
                      </Pressable>

                      <GlowToggle
                        value={alarm.enabled}
                        onValueChange={() => handleConfirmToggle(alarm.id)}
                        accessibilityLabel={`Toggle ${alarm.label}`}
                      />
                    </View>

                    {/* Quick Action Bar */}
                    <View style={[styles.actionsRow, { borderTopColor: theme.borderSoft }]}>
                      <Pressable onPress={() => triggerAlarmNow(alarm.id)} style={styles.miniAction}>
                        <Ionicons name="play-circle-outline" size={16} color={theme.primaryStrong} />
                        <Text style={[styles.miniText, { color: theme.primaryStrong }]}>Ring</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => router.push({ pathname: '/alarm-editor', params: { id: alarm.id } })}
                        style={styles.miniAction}
                      >
                        <Ionicons name="create-outline" size={16} color={theme.textSecondary} />
                        <Text style={[styles.miniText, { color: theme.textSecondary }]}>Edit</Text>
                      </Pressable>
                      <Pressable onPress={() => void duplicateAlarm(alarm.id)} style={styles.miniAction}>
                        <Ionicons name="copy-outline" size={16} color={theme.textSecondary} />
                        <Text style={[styles.miniText, { color: theme.textSecondary }]}>Duplicate</Text>
                      </Pressable>
                      <Pressable onPress={() => void deleteAlarm(alarm.id)} style={styles.miniAction}>
                        <Ionicons name="trash-outline" size={16} color={theme.danger} />
                        <Text style={[styles.miniText, { color: theme.danger }]}>Delete</Text>
                      </Pressable>
                    </View>
                  </GlowCard>
                );
              })}
            </View>
          )}

          {/* Create CTAs */}
          <View style={styles.ctaPair}>
            <EmeraldButton
              title={t(settings.language, 'setAlarm')}
              icon="alarm-outline"
              onPress={() => router.push('/alarm-dial')}
              style={{ flex: 1 }}
            />
            <EmeraldButton
              title="Detailed"
              variant="secondary"
              icon="options-outline"
              onPress={() => router.push('/alarm-editor')}
            />
          </View>

          {/* Holiday & Special-Day Exceptions */}
          <SectionHeader
            title={`Holiday Exceptions (${holidayExceptions.length})`}
            actionLabel={showHolidayForm ? 'Close' : '+ Add day'}
            onAction={() => setShowHolidayForm((v) => !v)}
            style={{ marginTop: 22 }}
          />
          {showHolidayForm && (
            <GlowCard style={{ marginBottom: 12, gap: 10 }}>
              <TextInput
                value={holidayDate}
                onChangeText={setHolidayDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
              />
              <TextInput
                value={holidayLabel}
                onChangeText={setHolidayLabel}
                placeholder="Holiday or special day name"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
              />
              <EmeraldButton
                title="Save Holiday Skip"
                onPress={() => {
                  if (!holidayLabel.trim()) return;
                  addHolidayException(holidayDate.trim(), holidayLabel.trim(), true);
                  setHolidayLabel('');
                  setShowHolidayForm(false);
                }}
              />
            </GlowCard>
          )}
          <GlowCard style={{ gap: 10 }}>
            <Text style={{ fontSize: 12, color: theme.textMuted }}>
              Timezone: {settings.timezone}
              {settings.travelMode.enabled ? ` · Travel Shift ${settings.travelMode.shiftHours}h` : ''}
            </Text>
            {holidayExceptions.map((h) => (
              <View key={h.id} style={styles.holRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>{h.label}</Text>
                  <Text style={{ fontSize: 12, color: theme.textMuted }}>
                    {h.date} · {h.skipAlarms ? 'Skips repeating alarms' : 'Normal schedule'}
                  </Text>
                </View>
                <Pressable onPress={() => removeHolidayException(h.id)} hitSlop={8}>
                  <Ionicons name="close-circle-outline" size={20} color={theme.textMuted} />
                </Pressable>
              </View>
            ))}
          </GlowCard>
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 112 },
  heroCenter: { alignItems: 'center', marginTop: 4, marginBottom: 18 },
  sleepCaption: { fontSize: 14, fontWeight: '500', marginTop: 4 },
  heroTimeRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 2 },
  heroBigDigit: { fontSize: 44, fontWeight: '800', letterSpacing: -1.4, fontVariant: ['tabular-nums'] },
  heroUnit: { fontSize: 22, fontWeight: '600', marginHorizontal: 4 },
  heroHint: { fontSize: 12, fontWeight: '600', marginTop: 6 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  alarmCard: { gap: 12 },
  alarmMainRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  timeRow: { flexDirection: 'row', alignItems: 'baseline', gap: 5, flexWrap: 'wrap' },
  alarmTime: { fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -0.6 },
  alarmPeriod: { fontSize: 13, fontWeight: '700' },
  alarmSub: { fontSize: 13, fontWeight: '500', marginTop: 2 },
  badgeLine: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  miniAction: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2 },
  miniText: { fontSize: 12, fontWeight: '700' },
  ctaPair: { flexDirection: 'row', gap: 10, marginTop: 18 },
  input: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  holRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
