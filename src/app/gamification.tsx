import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HorizontalBar, ProgressRing } from '@/components/ui/Charts';
import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, GlowCard, MetricTile, PillBadge } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII, THEME_LIST } from '@/theme/tokens';

export default function GamificationScreen() {
  const theme = useAppTheme();
  const g = useWakeUpStore((s) => s.gamification);
  const settings = useWakeUpStore((s) => s.settings);
  const subscription = useWakeUpStore((s) => s.subscription);
  const toggleJoinChallenge = useWakeUpStore((s) => s.toggleJoinChallenge);
  const unlockTheme = useWakeUpStore((s) => s.unlockTheme);
  const pushToast = useWakeUpStore((s) => s.pushToast);

  const [tab, setTab] = useState<'badges' | 'challenges' | 'leaderboard' | 'themes'>('badges');
  const xpInLevel = g.xp % 250;

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="Rewards & Themes" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Level Hero */}
          <LinearGradient colors={theme.primaryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <ProgressRing size={88} progress={xpInLevel / 250} label={`L${g.level}`} sublabel={`${xpInLevel}/250`} color="#FFFFFF" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800' }}>{g.xp} Total XP</Text>
              <Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 13, marginTop: 2 }}>
                🔥 {g.currentStreak}d streak · Best {g.longestStreak}d
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 4 }}>
                {g.totalMissionsCompleted} missions · Fastest {g.fastestDismissSec}s
              </Text>
            </View>
          </LinearGradient>

          <View style={styles.row2}>
            <MetricTile icon="shield-checkmark" label="Consistency" value={`${g.consistencyScore}%`} tint={theme.primary} />
            <MetricTile icon="trending-up" label="Productivity" value={`${g.productivityScore}/100`} tint={theme.accent} />
          </View>

          <View style={[styles.segment, { backgroundColor: theme.surfaceSoft }]}>
            {(
              [
                ['badges', 'Badges'],
                ['challenges', 'Challenges'],
                ['leaderboard', 'Ranks'],
                ['themes', 'Themes'],
              ] as const
            ).map(([id, lbl]) => (
              <Pressable key={id} onPress={() => setTab(id)} style={[styles.segBtn, tab === id && { backgroundColor: theme.surface }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: tab === id ? theme.text : theme.textMuted }}>{lbl}</Text>
              </Pressable>
            ))}
          </View>

          {tab === 'badges' && (
            <View style={styles.grid}>
              {g.achievements.map((a) => (
                <GlowCard key={a.id} style={[styles.badgeCard, { opacity: a.unlocked ? 1 : 0.72 }]}>
                  <Text style={{ fontSize: 32 }}>{a.icon}</Text>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text, textAlign: 'center' }}>{a.title}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted, textAlign: 'center' }}>{a.description}</Text>
                  <View style={{ width: '100%' }}>
                    <HorizontalBar progress={a.progress / a.target} height={6} />
                  </View>
                  <PillBadge
                    label={a.unlocked ? `Unlocked · +${a.xpReward} XP` : `${a.progress}/${a.target} · +${a.xpReward}`}
                    bg={a.unlocked ? theme.primarySoft : theme.surfaceSoft}
                    color={a.unlocked ? theme.primaryStrong : theme.textMuted}
                  />
                </GlowCard>
              ))}
            </View>
          )}

          {tab === 'challenges' && (
            <View style={{ gap: 12 }}>
              {g.challenges.map((c) => (
                <GlowCard key={c.id} style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <PillBadge label={`${c.period.toUpperCase()} · +${c.rewardXp} XP`} />
                    <Pressable
                      onPress={() => toggleJoinChallenge(c.id)}
                      style={[styles.joinBtn, { backgroundColor: c.joined ? theme.primarySoft : theme.primary }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: c.joined ? theme.primaryStrong : '#FFFFFF' }}>
                        {c.joined ? 'Joined ✓' : 'Join'}
                      </Text>
                    </Pressable>
                  </View>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>{c.title}</Text>
                  <Text style={{ fontSize: 12.5, color: theme.textMuted }}>{c.description}</Text>
                  <HorizontalBar progress={c.progress / c.target} height={8} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>{c.progress} / {c.target}</Text>
                </GlowCard>
              ))}
            </View>
          )}

          {tab === 'leaderboard' && (
            <View style={{ gap: 10 }}>
              {g.leaderboard.map((row, idx) => (
                <GlowCard
                  key={row.id}
                  style={[
                    styles.lbRow,
                    row.isCurrentUser ? { borderColor: theme.primary, borderWidth: 1.5 } : {},
                  ]}
                >
                  <Text style={{ width: 28, fontSize: 16, fontWeight: '800', color: idx < 3 ? '#F59E0B' : theme.textMuted }}>
                    #{idx + 1}
                  </Text>
                  <Text style={{ fontSize: 26 }}>{row.avatarEmoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>
                      {row.name}{row.isCurrentUser ? ' (You)' : ''}
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.textMuted }}>
                      Level {row.level} · 🔥 {row.streak}d · {row.consistencyScore}% steady
                    </Text>
                  </View>
                  <PillBadge label={`${row.xp} XP`} />
                </GlowCard>
              ))}
            </View>
          )}

          {tab === 'themes' && (
            <View style={{ gap: 12 }}>
              {THEME_LIST.map((tp) => {
                const active = settings.themePreference === tp.id;
                const unlocked = settings.unlockedThemeIds.includes(tp.id) || g.xp >= tp.unlockXp || subscription.tier === 'premium';
                return (
                  <GlowCard key={tp.id} style={styles.themeRow}>
                    <LinearGradient colors={tp.primaryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.swatch} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>{tp.name}</Text>
                        {tp.isDark && <PillBadge label="Dark" bg={theme.surfaceSoft} color={theme.textSecondary} />}
                        {tp.isPremium && <PillBadge label="Pro" bg={theme.warningSoft} color={theme.warning} />}
                      </View>
                      <Text style={{ fontSize: 12, color: theme.textMuted }}>{tp.tagline}</Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        if (!unlocked) {
                          pushToast(`Earn ${tp.unlockXp} XP or activate Pro to unlock ${tp.name}`, 'warning');
                          return;
                        }
                        unlockTheme(tp.id);
                      }}
                      style={[styles.joinBtn, { backgroundColor: active ? theme.primaryStrong : unlocked ? theme.primarySoft : theme.surfaceSoft }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : unlocked ? theme.primaryStrong : theme.textMuted }}>
                        {active ? 'Active' : unlocked ? 'Apply' : `${tp.unlockXp} XP`}
                      </Text>
                    </Pressable>
                  </GlowCard>
                );
              })}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  hero: { borderRadius: 26, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  row2: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: RADII.pill, gap: 4, marginBottom: 14 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: RADII.pill },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badgeCard: { width: '48%', flexGrow: 1, minWidth: 150, alignItems: 'center', gap: 8, paddingVertical: 16 },
  joinBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADII.pill },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  themeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  swatch: { width: 44, height: 44, borderRadius: 14 },
});
