import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MissionRunner } from '@/components/missions/MissionRunner';
import { ConfettiCelebration, EmeraldButton, GlowCard, PillBadge } from '@/components/ui/Primitives';
import { getLocalWeatherBrief } from '@/services/analytics';
import { audioEngine } from '@/services/audio';
import { createDefaultMission } from '@/services/missions';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { AlarmThemeId, MissionType } from '@/types/models';
import { formatClockParts } from '@/utils/time';

const ALARM_GRADIENTS: Record<AlarmThemeId, [string, string, string]> = {
  mint: ['#3F5D37', '#24422C', '#14291E'],
  sunrise: ['#D8935B', '#B8643B', '#6A331C'],
  midnight: ['#3D2966', '#251844', '#100B22'],
  ocean: ['#5B8C99', '#3B6E7C', '#1D3E48'],
  aurora: ['#7D9C6A', '#4B7880', '#1B3A32'],
  sunset: ['#C97B67', '#9F4D3F', '#4E221D'],
};

export default function RingingScreen() {
  const ringingAlarmId = useWakeUpStore((s) => s.ringingAlarmId);
  const alarms = useWakeUpStore((s) => s.alarms);
  const sounds = useWakeUpStore((s) => s.sounds);
  const settings = useWakeUpStore((s) => s.settings);
  const activeSnoozeCount = useWakeUpStore((s) => s.activeSnoozeCount);
  const snoozeActiveAlarm = useWakeUpStore((s) => s.snoozeActiveAlarm);
  const completeActiveAlarm = useWakeUpStore((s) => s.completeActiveAlarm);

  const alarm = useMemo(
    () => alarms.find((a) => a.id === ringingAlarmId) ?? alarms[0],
    [alarms, ringingAlarmId]
  );

  const [mode, setMode] = useState<'ring' | 'mission' | 'snooze_mini' | 'done'>('ring');
  const [torchFlash, setTorchFlash] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(0);
  const [now, setNow] = useState(() => new Date());

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.14, { duration: 680, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.96, { duration: 680, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Audio, vibration, flashlight pulse, and spoken announcement
  useEffect(() => {
    if (!alarm) return;
    if (alarm.soundEnabled) {
      const snd = sounds.find((s) => s.id === alarm.soundId);
      void audioEngine.startAlarmLoop(snd?.assetKey, snd?.customUri, alarm.volume, alarm.gradualVolume, alarm.gradualVolumeSec);
    }
    if (alarm.voiceAnnouncement) {
      const t = setTimeout(() => {
        audioEngine.speak(alarm.voiceText || `Good morning! Time for ${alarm.label}.`);
      }, 900);
      return () => {
        clearTimeout(t);
        audioEngine.stopAlarmLoop();
        audioEngine.stopSpeech();
      };
    }
    return () => {
      audioEngine.stopAlarmLoop();
      audioEngine.stopSpeech();
    };
  }, [alarm, sounds]);

  useEffect(() => {
    if (!alarm?.vibration || Platform.OS === 'web' || mode === 'done') return;
    Vibration.vibrate([0, 450, 250, 450], true);
    return () => Vibration.cancel();
  }, [alarm?.vibration, mode]);

  useEffect(() => {
    if (!alarm?.flashlight || mode === 'done') return;
    const id = setInterval(() => setTorchFlash((f) => !f), 550);
    return () => clearInterval(id);
  }, [alarm?.flashlight, mode]);

  if (!alarm) {
    return (
      <View style={styles.fallback}>
        <EmeraldButton title="Return Home" onPress={() => router.replace('/(tabs)')} />
      </View>
    );
  }

  const grad = ALARM_GRADIENTS[alarm.sunriseTheme] ?? ALARM_GRADIENTS.mint;
  const clock = formatClockParts(now.getHours(), now.getMinutes(), settings.use24Hour);
  const weather = getLocalWeatherBrief(settings.weatherCity, now);
  const canSnooze = alarm.snooze.enabled && activeSnoozeCount < alarm.snooze.maxAttempts;

  const finishAlarm = (method: 'mission' | 'emergency' | 'quick', completed: MissionType[]) => {
    const res = completeActiveAlarm(method, completed);
    setXpAwarded(res.xpEarned);
    setMode('done');
  };

  const handleEmergency = () => {
    if (Platform.OS === 'web') {
      finishAlarm('emergency', []);
      return;
    }
    Alert.alert(
      'Emergency Dismiss?',
      'This skips your active wake-up mission and records an anti-cheat note in your wake log.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Dismiss Anyway', style: 'destructive', onPress: () => finishAlarm('emergency', []) },
      ]
    );
  };

  return (
    <LinearGradient colors={grad} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.root}>
      {torchFlash && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.28)' }]} />}
      <ConfettiCelebration visible={mode === 'done'} />

      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            mode !== 'ring' && { justifyContent: 'flex-start', gap: 18 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topBadgeRow}>
            <PillBadge label={alarm.label} icon="alarm" bg="rgba(255,255,255,0.24)" color="#FFFFFF" />
            {alarm.snooze.maxAttempts > 0 && (
              <PillBadge
                label={`Snoozes ${activeSnoozeCount}/${alarm.snooze.maxAttempts}`}
                bg="rgba(255,255,255,0.2)"
                color="#FFFFFF"
              />
            )}
          </View>

          {mode === 'ring' && (
            <View style={styles.centerBlock}>
              <Animated.View style={[styles.pulseOuter, pulseStyle]}>
                <View style={styles.pulseInner}>
                  <Ionicons name="alarm" size={56} color="#0D3A21" />
                </View>
              </Animated.View>

              <Text style={styles.bigClock}>{clock.time}</Text>
              {clock.period ? <Text style={styles.meridiem}>{clock.period}</Text> : null}

              {alarm.weatherMessageEnabled && (
                <View style={styles.weatherPill}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                    {weather.emoji} {weather.tempC}°C · {weather.tip}
                  </Text>
                </View>
              )}

              <View style={styles.btnStack}>
                <Pressable
                  onPress={() => {
                    if (alarm.missions.length > 0) setMode('mission');
                    else finishAlarm('quick', []);
                  }}
                  style={styles.primaryRingBtn}
                >
                  <Ionicons name={alarm.missions.length > 0 ? 'flash' : 'checkmark-circle'} size={22} color="#173A29" />
                  <Text style={styles.primaryRingText}>
                    {alarm.missions.length > 0 ? `Start Wake Mission (${alarm.missions.length})` : 'Dismiss Alarm'}
                  </Text>
                </Pressable>

                {canSnooze ? (
                  <Pressable
                    onPress={() => {
                      if (alarm.snooze.requireMiniMission) setMode('snooze_mini');
                      else {
                        snoozeActiveAlarm();
                        router.replace('/(tabs)');
                      }
                    }}
                    style={styles.snoozeBtn}
                  >
                    <Ionicons name="bed-outline" size={20} color="#FFFFFF" />
                    <Text style={styles.snoozeText}>
                      Snooze {alarm.snooze.durationMinutes}m{alarm.snooze.requireMiniMission ? ' (mini mission)' : ''}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={{ color: 'rgba(255,255,255,0.86)', textAlign: 'center', fontWeight: '600' }}>
                    Snooze disabled / limit reached — complete your mission!
                  </Text>
                )}

                {alarm.snooze.emergencyDismissEnabled && (
                  <Pressable onPress={handleEmergency} style={{ alignSelf: 'center', marginTop: 8, paddingVertical: 6 }}>
                    <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 12, fontWeight: '700', textDecorationLine: 'underline' }}>
                      Emergency dismiss (logged)
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {mode === 'mission' && (
            <View style={{ gap: 12, marginTop: 14 }}>
              <MissionRunner
                missions={alarm.missions}
                snoozeEscalationCount={alarm.snooze.escalateDifficulty ? activeSnoozeCount : 0}
                inverted
                onAllComplete={(completed) => finishAlarm('mission', completed)}
              />
              <Pressable onPress={() => setMode('ring')} style={{ alignSelf: 'center', padding: 8 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>← Back to alarm screen</Text>
              </Pressable>
            </View>
          )}

          {mode === 'snooze_mini' && (
            <View style={{ gap: 12, marginTop: 14 }}>
              <Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 15, fontWeight: '700' }}>
                Complete mini math challenge to unlock Snooze
              </Text>
              <MissionRunner
                missions={[createDefaultMission('math', 'easy')]}
                inverted
                onAllComplete={() => {
                  snoozeActiveAlarm();
                  router.replace('/(tabs)');
                }}
              />
            </View>
          )}

          {mode === 'done' && (
            <GlowCard style={styles.doneCard}>
              <Text style={{ fontSize: 58 }}>🌅</Text>
              <Text style={{ fontSize: 26, fontWeight: '800', color: '#102018', textAlign: 'center' }}>
                Good Morning!
              </Text>
              <Text style={{ fontSize: 15, color: '#486054', textAlign: 'center' }}>
                You conquered your wake-up mission and earned +{xpAwarded} XP toward your streak.
              </Text>
              <EmeraldButton
                title="Launch Morning Routine"
                icon="checkbox-outline"
                onPress={() => router.replace('/habits')}
                style={{ alignSelf: 'stretch', marginTop: 8 }}
              />
              <EmeraldButton
                title="Back to Dashboard"
                variant="secondary"
                onPress={() => router.replace('/(tabs)')}
                style={{ alignSelf: 'stretch' }}
              />
            </GlowCard>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fallback: { flex: 1, justifyContent: 'center', padding: 24 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 16, justifyContent: 'space-between' },
  topBadgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  centerBlock: { alignItems: 'center', marginVertical: 24, gap: 10 },
  pulseOuter: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  pulseInner: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigClock: { fontSize: 72, fontWeight: '800', color: '#FFFFFF', letterSpacing: -2.4, fontVariant: ['tabular-nums'] },
  meridiem: { fontSize: 22, fontWeight: '800', color: 'rgba(255,255,255,0.9)', marginTop: -12 },
  weatherPill: {
    backgroundColor: 'rgba(0,0,0,0.18)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    marginTop: 6,
  },
  btnStack: { width: '100%', gap: 12, marginTop: 22 },
  primaryRingBtn: {
    height: 60,
    borderRadius: RADII.pill,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryRingText: { color: '#173A29', fontSize: 17, fontWeight: '800' },
  snoozeBtn: {
    height: 52,
    borderRadius: RADII.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  snoozeText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  doneCard: { marginVertical: 40, alignItems: 'center', gap: 12, paddingVertical: 32, paddingHorizontal: 24, backgroundColor: '#FFFFFF' },
});
