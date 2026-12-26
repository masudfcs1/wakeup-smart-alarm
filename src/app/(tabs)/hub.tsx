import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, GlowCard, PillBadge, SectionHeader } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';

export default function HubScreen() {
  const theme = useAppTheme();
  const user = useWakeUpStore((s) => s.user);
  const subscription = useWakeUpStore((s) => s.subscription);
  const gamification = useWakeUpStore((s) => s.gamification);
  const habits = useWakeUpStore((s) => s.habits);
  const reminders = useWakeUpStore((s) => s.reminders);
  const groups = useWakeUpStore((s) => s.sharedGroups);
  const adminRole = useWakeUpStore((s) => s.admin.activeRole);

  const modules = [
    { title: 'AI Sleep Assistant', sub: 'Natural-language alarm creator & weekly reports', icon: 'sparkles' as const, color: '#567241', route: '/assistant' as const, badge: 'Smart' },
    { title: 'Mission Lab & Builder', sub: 'Preview all 11 wake-up missions & combos', icon: 'game-controller' as const, color: '#C97B27', route: '/missions-lab' as const, badge: '11 types' },
    { title: 'Habits & Morning Routines', sub: `${habits.length} daily habits & checklists`, icon: 'checkbox' as const, color: '#4B7880', route: '/habits' as const },
    { title: 'Achievements & Themes', sub: `Level ${gamification.level} · ${gamification.xp} XP · Leaderboard`, icon: 'trophy' as const, color: '#7A688A', route: '/gamification' as const },
    { title: 'Family, Couple & Team', sub: `${groups.length} shared alarm groups & parental mode`, icon: 'people' as const, color: '#B86455', route: '/social' as const },
    { title: 'Calendar, Reminders & Timers', sub: `${reminders.filter((r) => !r.completed).length} active reminders & countdowns`, icon: 'calendar' as const, color: '#3F7280', route: '/calendar' as const },
    { title: 'Widgets & Quick Actions', sub: 'Home & Lock Screen widget previews', icon: 'apps' as const, color: '#173A29', route: '/widgets' as const },
    { title: 'WakeUp Pro Plans', sub: subscription.tier === 'premium' ? 'Pro Active (local)' : 'Free plan · Start 7-day trial', icon: 'diamond' as const, color: '#B8643B', route: '/subscription' as const, badge: subscription.tier === 'premium' ? 'PRO' : 'Free' },
    { title: 'Settings & Travel Modes', sub: 'Themes, language, export, accessibility', icon: 'settings' as const, color: '#6E7A70', route: '/settings' as const },
    { title: 'Admin Console (RBAC)', sub: `Role: ${adminRole} · Analytics, flags, tickets`, icon: 'shield-checkmark' as const, color: '#B84D3D', route: '/admin' as const, badge: 'Admin' },
  ];

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <AppHeader
          title="WakeUp Hub"
          hideLeft
          rightIcon="person-circle-outline"
          onRightPress={() => router.push('/auth')}
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Profile Summary Card */}
          <GlowCard onPress={() => router.push('/auth')} style={styles.profileCard}>
            <View style={[styles.avatar, { backgroundColor: user?.avatarColor ?? theme.primary }]}>
              <Text style={{ fontSize: 26 }}>{user?.avatarEmoji ?? '🌙'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: theme.text }}>
                  {user?.name ?? 'Sign in / Guest'}
                </Text>
                {subscription.tier === 'premium' && <PillBadge label="PRO" icon="diamond" bg={theme.warningSoft} color={theme.warning} />}
              </View>
              <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
                {user?.email ?? 'Tap to sign in, register, or view onboarding'}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primaryStrong, marginTop: 4 }}>
                🔥 {gamification.currentStreak}-day streak · ⚡ {gamification.xp} XP · 100% Local Storage
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.textMuted} />
          </GlowCard>

          <SectionHeader title="All Modules" style={{ marginTop: 18 }} />

          <View style={styles.grid}>
            {modules.map((m) => (
              <Pressable
                key={m.title}
                onPress={() => router.push(m.route)}
                style={({ pressed }) => [
                  styles.tile,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.borderSoft,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={styles.tileTop}>
                  <View style={[styles.iconBox, { backgroundColor: `${m.color}1F` }]}>
                    <Ionicons name={m.icon} size={22} color={m.color} />
                  </View>
                  {m.badge && <PillBadge label={m.badge} color={m.color} bg={`${m.color}18`} />}
                </View>
                <Text style={[styles.tileTitle, { color: theme.text }]} numberOfLines={2}>
                  {m.title}
                </Text>
                <Text style={[styles.tileSub, { color: theme.textMuted }]} numberOfLines={2}>
                  {m.sub}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 112 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '48%',
    flexGrow: 1,
    minWidth: 155,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    gap: 8,
  },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBox: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  tileSub: { fontSize: 12, lineHeight: 16 },
});
