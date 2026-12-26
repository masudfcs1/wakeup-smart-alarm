import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import {
  AppHeader,
  EmeraldButton,
  GlowCard,
  PillBadge,
  SectionHeader,
} from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { audioEngine } from '@/services/audio';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { SoundItem } from '@/types/models';
import { formatSecondsTimer } from '@/utils/time';

const CATEGORIES: ('all' | 'favorites' | SoundItem['category'])[] = [
  'all', 'favorites', 'nature', 'birds', 'ocean', 'rain', 'piano', 'classical', 'energetic', 'motivational', 'noise', 'relaxing', 'custom',
];

const BREATH_PATTERNS = [
  { id: 'box', label: 'Box 4-4-4-4', phases: [['Inhale', 4], ['Hold', 4], ['Exhale', 4], ['Hold', 4]] as const },
  { id: 'relax', label: '4-7-8 Calm', phases: [['Inhale', 4], ['Hold', 7], ['Exhale', 8]] as const },
  { id: 'energize', label: 'Morning 4-2-4', phases: [['Inhale', 4], ['Hold', 2], ['Exhale', 4]] as const },
];

export default function RelaxScreen() {
  const theme = useAppTheme();
  const sounds = useWakeUpStore((s) => s.sounds);
  const playlists = useWakeUpStore((s) => s.playlists);
  const mixerLevels = useWakeUpStore((s) => s.mixerLevels);
  const mixerTimerEndAt = useWakeUpStore((s) => s.mixerTimerEndAt);
  const toggleFavoriteSound = useWakeUpStore((s) => s.toggleFavoriteSound);
  const toggleDownloadSound = useWakeUpStore((s) => s.toggleDownloadSound);
  const addCustomSound = useWakeUpStore((s) => s.addCustomSound);
  const createPlaylist = useWakeUpStore((s) => s.createPlaylist);
  const setMixerLevel = useWakeUpStore((s) => s.setMixerLevel);
  const stopAllMixerTracks = useWakeUpStore((s) => s.stopAllMixerTracks);
  const setMixerSleepTimer = useWakeUpStore((s) => s.setMixerSleepTimer);
  const pushToast = useWakeUpStore((s) => s.pushToast);

  const [tab, setTab] = useState<'library' | 'mixer' | 'breath'>('library');
  const [category, setCategory] = useState<'all' | 'favorites' | SoundItem['category']>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playlistName, setPlaylistName] = useState('');

  // Breathing state
  const [patternIdx, setPatternIdx] = useState(0);
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPhase, setBreathPhase] = useState('Ready');
  const [breathSecLeft, setBreathSecLeft] = useState(4);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const scale = useSharedValue(0.8);

  const pattern = BREATH_PATTERNS[patternIdx];

  useEffect(() => {
    if (!mixerTimerEndAt) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mixerTimerEndAt]);

  useEffect(() => {
    if (!breathRunning) {
      scale.value = withTiming(0.8, { duration: 400 });
      return;
    }
    let pIdx = 0;
    let remaining: number = pattern.phases[0][1];
    scale.value = withTiming(pattern.phases[0][0] === 'Inhale' ? 1.25 : 0.85, { duration: remaining * 1000, easing: Easing.inOut(Easing.sin) });

    const id = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        pIdx = (pIdx + 1) % pattern.phases.length;
        const [label, dur] = pattern.phases[pIdx];
        remaining = dur;
        setBreathPhase(label);
        if (label === 'Inhale') {
          scale.value = withTiming(1.25, { duration: dur * 1000, easing: Easing.inOut(Easing.sin) });
        } else if (label === 'Exhale') {
          scale.value = withTiming(0.75, { duration: dur * 1000, easing: Easing.inOut(Easing.sin) });
        }
      }
      setBreathSecLeft(remaining);
    }, 1000);
    return () => clearInterval(id);
  }, [breathRunning, pattern, scale]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const filtered = sounds.filter((s) => {
    if (category === 'all') return true;
    if (category === 'favorites') return s.isFavorite;
    return s.category === category;
  });

  const handlePreview = (s: SoundItem) => {
    if (playingId === s.id) {
      audioEngine.stopPreview();
      setPlayingId(null);
      return;
    }
    setPlayingId(s.id);
    void audioEngine.playPreview(s.assetKey, s.customUri, 0.85);
  };

  const handlePickAudioFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      addCustomSound({
        title: asset.name.replace(/\.[^/.]+$/, ''),
        subtitle: 'Uploaded custom audio',
        category: 'custom',
        durationSec: 30,
        isPremium: false,
        isRelaxation: true,
        isDownloaded: true,
        isFavorite: true,
        customUri: asset.uri,
        accentColor: theme.primary,
      });
    } catch {
      pushToast('File picker unavailable here — try saving a preset mix instead.', 'info');
    }
  };

  const activeMixTracks = Object.entries(mixerLevels).filter(([, v]) => v.active && v.volume > 0);
  const timerRemainingSec = mixerTimerEndAt ? Math.max(0, Math.round((mixerTimerEndAt - nowMs) / 1000)) : 0;

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <AppHeader
          title="Sounds & Relax"
          hideLeft
          rightIcon="cloud-upload-outline"
          onRightPress={() => void handlePickAudioFile()}
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Segment Switcher */}
          <View style={[styles.segment, { backgroundColor: theme.surfaceSoft }]}>
            {(
              [
                ['library', 'Sound Library'],
                ['mixer', 'Sleep Mixer'],
                ['breath', 'Breathing'],
              ] as const
            ).map(([id, lbl]) => {
              const active = tab === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => setTab(id)}
                  style={[styles.segBtn, active && { backgroundColor: theme.surface }]}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: active ? theme.text : theme.textMuted }}>
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {tab === 'library' && (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
                {CATEGORIES.map((c) => {
                  const active = category === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCategory(c)}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: active ? theme.primary : theme.surface,
                          borderColor: active ? theme.primary : theme.borderSoft,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : theme.textSecondary, textTransform: 'capitalize' }}>
                        {c}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={{ gap: 10, marginTop: 12 }}>
                {filtered.map((s) => {
                  const playing = playingId === s.id;
                  return (
                    <GlowCard key={s.id} style={styles.soundRow}>
                      <Pressable
                        onPress={() => handlePreview(s)}
                        style={[styles.playCircle, { backgroundColor: playing ? theme.primary : `${s.accentColor}22` }]}
                      >
                        <Ionicons name={playing ? 'pause' : 'play'} size={18} color={playing ? '#FFFFFF' : s.accentColor} />
                      </Pressable>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={{ fontSize: 15, fontWeight: '700', color: theme.text }}>{s.title}</Text>
                          {s.isPremium && <PillBadge label="Pro" bg={theme.warningSoft} color={theme.warning} />}
                        </View>
                        <Text style={{ fontSize: 12, color: theme.textMuted }}>{s.subtitle}</Text>
                      </View>
                      <Pressable onPress={() => toggleDownloadSound(s.id)} hitSlop={8}>
                        <Ionicons
                          name={s.isDownloaded ? 'cloud-done' : 'cloud-download-outline'}
                          size={19}
                          color={s.isDownloaded ? theme.primaryStrong : theme.textMuted}
                        />
                      </Pressable>
                      <Pressable onPress={() => toggleFavoriteSound(s.id)} hitSlop={8}>
                        <Ionicons
                          name={s.isFavorite ? 'heart' : 'heart-outline'}
                          size={20}
                          color={s.isFavorite ? '#EF4444' : theme.textMuted}
                        />
                      </Pressable>
                    </GlowCard>
                  );
                })}
              </View>

              <SectionHeader title="Curated Playlists" style={{ marginTop: 22 }} />
              <View style={{ gap: 10 }}>
                {playlists.map((pl) => (
                  <GlowCard key={pl.id} style={{ gap: 6 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: theme.text }}>{pl.name}</Text>
                    <Text style={{ fontSize: 12, color: theme.textMuted }}>{pl.description}</Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primaryStrong }}>
                      {pl.soundIds.length} tracks included
                    </Text>
                  </GlowCard>
                ))}
              </View>
            </>
          )}

          {tab === 'mixer' && (
            <View style={{ marginTop: 14, gap: 12 }}>
              <GlowCard style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>
                      Custom Ambient Mixer ({activeMixTracks.length} active)
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.textMuted }}>
                      {timerRemainingSec > 0 ? `Sleep timer: ${formatSecondsTimer(timerRemainingSec)}` : 'Layer multiple loops together offline'}
                    </Text>
                  </View>
                  {activeMixTracks.length > 0 && (
                    <Pressable onPress={stopAllMixerTracks} style={[styles.stopBtn, { backgroundColor: theme.dangerSoft }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.danger }}>Stop All</Text>
                    </Pressable>
                  )}
                </View>

                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary, marginTop: 4 }}>Sleep Timer</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {[5, 15, 30, 45, 60].map((m) => (
                    <Pressable
                      key={m}
                      onPress={() => setMixerSleepTimer(m)}
                      style={[styles.timerPill, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{m}m</Text>
                    </Pressable>
                  ))}
                  {mixerTimerEndAt && (
                    <Pressable onPress={() => setMixerSleepTimer(null)} style={[styles.timerPill, { backgroundColor: theme.dangerSoft }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.danger }}>Cancel</Text>
                    </Pressable>
                  )}
                </View>
              </GlowCard>

              {sounds.filter((s) => s.isRelaxation).map((s) => {
                const state = mixerLevels[s.id] ?? { volume: 0.6, active: false };
                return (
                  <GlowCard key={s.id} style={{ gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                        <View style={[styles.dot, { backgroundColor: s.accentColor }]} />
                        <View>
                          <Text style={{ fontSize: 15, fontWeight: '700', color: theme.text }}>{s.title}</Text>
                          <Text style={{ fontSize: 12, color: theme.textMuted }}>{s.category} · {Math.round(state.volume * 100)}%</Text>
                        </View>
                      </View>
                      <Pressable
                        onPress={() => setMixerLevel(s.id, state.volume || 0.6, !state.active)}
                        style={[
                          styles.mixToggle,
                          { backgroundColor: state.active ? theme.primary : theme.surfaceSoft },
                        ]}
                      >
                        <Ionicons name={state.active ? 'volume-high' : 'volume-mute'} size={18} color={state.active ? '#FFFFFF' : theme.textMuted} />
                      </Pressable>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {[0.2, 0.4, 0.6, 0.8, 1.0].map((lvl) => (
                        <Pressable
                          key={lvl}
                          onPress={() => setMixerLevel(s.id, lvl, true)}
                          style={[
                            styles.volStep,
                            {
                              backgroundColor: state.active && state.volume >= lvl - 0.05 ? s.accentColor : theme.surfaceSoft,
                            },
                          ]}
                        />
                      ))}
                    </View>
                  </GlowCard>
                );
              })}

              <GlowCard style={{ gap: 10 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>Save Current Mix as Playlist</Text>
                <TextInput
                  value={playlistName}
                  onChangeText={setPlaylistName}
                  placeholder="e.g., Rainy Study Night"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                />
                <EmeraldButton
                  title="Save Mix"
                  icon="bookmark-outline"
                  onPress={() => {
                    const ids = activeMixTracks.length ? activeMixTracks.map(([id]) => id) : ['snd_rain', 'snd_pink'];
                    createPlaylist(playlistName.trim() || 'Custom Calm Mix', 'Saved from Sleep Mixer', ids);
                    setPlaylistName('');
                  }}
                />
              </GlowCard>
            </View>
          )}

          {tab === 'breath' && (
            <View style={{ marginTop: 18, alignItems: 'center', gap: 18 }}>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {BREATH_PATTERNS.map((bp, idx) => (
                  <Pressable
                    key={bp.id}
                    onPress={() => {
                      setBreathRunning(false);
                      setPatternIdx(idx);
                    }}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: patternIdx === idx ? theme.primary : theme.surface,
                        borderColor: patternIdx === idx ? theme.primary : theme.borderSoft,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: patternIdx === idx ? '#FFFFFF' : theme.textSecondary }}>
                      {bp.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.orbArena}>
                <Animated.View style={[styles.orbOuter, { backgroundColor: `${theme.primary}22` }, orbStyle]}>
                  <View style={[styles.orbInner, { backgroundColor: theme.primary }]}>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>{breathRunning ? breathSecLeft : '•'}</Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>{breathPhase}</Text>
                  </View>
                </Animated.View>
              </View>

              <EmeraldButton
                title={breathRunning ? 'Pause Guided Breath' : 'Start Guided Breathing'}
                icon={breathRunning ? 'pause' : 'leaf-outline'}
                onPress={() => {
                  const next = !breathRunning;
                  if (next) {
                    setBreathPhase(pattern.phases[0][0]);
                    setBreathSecLeft(pattern.phases[0][1]);
                  } else {
                    setBreathPhase('Ready');
                  }
                  setBreathRunning(next);
                }}
                style={{ alignSelf: 'stretch' }}
              />
              <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center' }}>
                Slow nasal breathing reduces pre-sleep tension and pairs gently with Brown or Pink noise.
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 112 },
  segment: { flexDirection: 'row', borderRadius: RADII.pill, padding: 4, gap: 4, marginBottom: 10 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: RADII.pill },
  catScroll: { gap: 8, paddingVertical: 4 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADII.pill, borderWidth: 1 },
  soundRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  playCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  stopBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.pill },
  timerPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADII.pill, borderWidth: 1 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  mixToggle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  volStep: { flex: 1, height: 10, borderRadius: 5 },
  input: { height: 44, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  orbArena: { width: 250, height: 250, alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
  orbOuter: { width: 190, height: 190, borderRadius: 95, alignItems: 'center', justifyContent: 'center' },
  orbInner: { width: 126, height: 126, borderRadius: 63, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
