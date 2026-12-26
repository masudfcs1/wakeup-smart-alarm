import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WeeklySleepBarChart } from '@/components/ui/Charts';
import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, EmeraldButton, GlowCard, GlowToggle, MetricTile, PillBadge, SectionHeader } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { MISSION_CATALOG } from '@/services/missions';
import { ADMIN_ROLES, hasAdminPermission } from '@/services/rbac';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';

type AdminTab = 'overview' | 'users' | 'content' | 'flags' | 'tickets' | 'audit';

export default function AdminScreen() {
  const theme = useAppTheme();
  const admin = useWakeUpStore((s) => s.admin);
  const alarms = useWakeUpStore((s) => s.alarms);
  const sleepEntries = useWakeUpStore((s) => s.sleepEntries);
  const setAdminRole = useWakeUpStore((s) => s.setAdminRole);
  const toggleAdminUserStatus = useWakeUpStore((s) => s.toggleAdminUserStatus);
  const setAdminUserPlan = useWakeUpStore((s) => s.setAdminUserPlan);
  const updateTicketStatus = useWakeUpStore((s) => s.updateTicketStatus);
  const submitSupportTicket = useWakeUpStore((s) => s.submitSupportTicket);
  const addPromoBanner = useWakeUpStore((s) => s.addPromoBanner);
  const togglePromoBanner = useWakeUpStore((s) => s.togglePromoBanner);
  const deletePromoBanner = useWakeUpStore((s) => s.deletePromoBanner);
  const toggleFeatureFlag = useWakeUpStore((s) => s.toggleFeatureFlag);
  const toggleMissionEnabledAdmin = useWakeUpStore((s) => s.toggleMissionEnabledAdmin);
  const sendBroadcastAdmin = useWakeUpStore((s) => s.sendBroadcastAdmin);
  const updatePricingAdmin = useWakeUpStore((s) => s.updatePricingAdmin);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bcTitle, setBcTitle] = useState('');
  const [bcBody, setBcBody] = useState('');
  const [ticketSubj, setTicketSubj] = useState('');
  const [priceMo, setPriceMo] = useState(String(admin.planPricing.monthlyPrice));
  const [priceYr, setPriceYr] = useState(String(admin.planPricing.yearlyPrice));

  const role = admin.activeRole;
  const activeUsers = admin.users.filter((u) => u.status === 'active').length;
  const proUsers = admin.users.filter((u) => u.plan === 'premium').length;
  const mrr = admin.users.reduce((sum, u) => sum + u.monthlySpend, 0);

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="Admin Console (Local RBAC)" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Role Switcher */}
          <GlowCard style={{ gap: 8, marginBottom: 14 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>
              ACTIVE ROLE (enforces real permission checks below)
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {ADMIN_ROLES.map((r) => (
                <Pressable
                  key={r.role}
                  onPress={() => setAdminRole(r.role)}
                  style={[styles.chip, { backgroundColor: role === r.role ? r.color : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: role === r.role ? '#FFFFFF' : theme.textSecondary }}>
                    {r.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </GlowCard>

          {/* Nav Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
            {(
              [
                ['overview', 'Overview'],
                ['users', 'Users'],
                ['content', 'Content & Missions'],
                ['flags', 'Flags & Versions'],
                ['tickets', 'Tickets'],
                ['audit', 'Audit Log'],
              ] as const
            ).map(([id, lbl]) => (
              <Pressable
                key={id}
                onPress={() => setTab(id)}
                style={[styles.chip, { backgroundColor: tab === id ? theme.primary : theme.surface, borderWidth: 1, borderColor: tab === id ? theme.primary : theme.borderSoft }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: tab === id ? '#FFFFFF' : theme.textSecondary }}>{lbl}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {tab === 'overview' && (
            <View style={{ gap: 12 }}>
              <View style={styles.row2}>
                <MetricTile icon="people" label="Registered Users" value={`${admin.users.length}`} sub={`${activeUsers} active · DAU ${Math.max(1, activeUsers - 1)}`} tint={theme.primary} />
                <MetricTile icon="diamond" label="Paid Subscribers" value={`${proUsers}`} sub={`MRR $${mrr.toFixed(2)}`} tint="#F59E0B" />
              </View>
              <View style={styles.row2}>
                <MetricTile icon="sparkles" label="AI Queries" value={`${admin.aiQueriesCount}`} sub="Local NL Engine" tint="#41B8F5" />
                <MetricTile icon="pulse" label="System Health" value="100% Local" sub={`${alarms.length} alarms · ${sleepEntries.length} logs`} tint="#10B981" />
              </View>
              <GlowCard>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text, marginBottom: 8 }}>Recent Active Engagement (Hours/Day)</Text>
                <WeeklySleepBarChart
                  data={[
                    { label: 'M', hours: 6.2, quality: 4 },
                    { label: 'T', hours: 7.4, quality: 4 },
                    { label: 'W', hours: 6.8, quality: 3 },
                    { label: 'T', hours: 8.1, quality: 5 },
                    { label: 'F', hours: 7.7, quality: 4 },
                    { label: 'S', hours: 8.9, quality: 5 },
                    { label: 'S', hours: 8.2, quality: 5 },
                  ]}
                  targetHours={7}
                />
              </GlowCard>

              {hasAdminPermission(role, 'manage_billing') && (
                <GlowCard style={{ gap: 10 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>Plan Pricing Controls (Super Admin)</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput value={priceMo} onChangeText={setPriceMo} keyboardType="decimal-pad" style={[styles.input, { flex: 1, minWidth: 0, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]} placeholder="Monthly $" />
                    <TextInput value={priceYr} onChangeText={setPriceYr} keyboardType="decimal-pad" style={[styles.input, { flex: 1, minWidth: 0, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]} placeholder="Yearly $" />
                  </View>
                  <EmeraldButton
                    title="Update Plan Pricing"
                    onPress={() => updatePricingAdmin(parseFloat(priceMo) || 9.99, parseFloat(priceYr) || 69.99, admin.planPricing.trialDays)}
                  />
                </GlowCard>
              )}
            </View>
          )}

          {tab === 'users' && (
            <View style={{ gap: 10 }}>
              {!hasAdminPermission(role, 'manage_users') && (
                <PillBadge label="Read-only view for current role" bg={theme.warningSoft} color={theme.warning} />
              )}
              {admin.users.map((u) => (
                <GlowCard key={u.id} style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>{u.name}</Text>
                      <Text style={{ fontSize: 12, color: theme.textMuted }}>{u.email} · {u.role} · 🔥 {u.streak}d</Text>
                    </View>
                    <PillBadge
                      label={u.status.toUpperCase()}
                      bg={u.status === 'active' ? theme.successSoft : theme.dangerSoft}
                      color={u.status === 'active' ? theme.success : theme.danger}
                    />
                  </View>
                  {hasAdminPermission(role, 'manage_users') && (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable onPress={() => toggleAdminUserStatus(u.id)} style={[styles.actionBtn, { backgroundColor: u.status === 'active' ? theme.dangerSoft : theme.primarySoft }]}>
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: u.status === 'active' ? theme.danger : theme.primaryStrong }}>
                          {u.status === 'active' ? 'Suspend' : 'Restore'}
                        </Text>
                      </Pressable>
                      <Pressable onPress={() => setAdminUserPlan(u.id, u.plan === 'premium' ? 'free' : 'premium')} style={[styles.actionBtn, { backgroundColor: theme.surfaceSoft }]}>
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.text }}>
                          Plan: {u.plan.toUpperCase()} ⇄
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </GlowCard>
              ))}
            </View>
          )}

          {tab === 'content' && (
            <View style={{ gap: 14 }}>
              <SectionHeader title="Mission Availability" />
              <GlowCard style={{ gap: 10 }}>
                {MISSION_CATALOG.map((m) => {
                  const enabled = !admin.disabledMissionTypes.includes(m.type);
                  return (
                    <View key={m.type} style={styles.toggleRow}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text }}>{m.emoji} {m.label}</Text>
                      <GlowToggle
                        value={enabled}
                        onValueChange={() => {
                          if (!hasAdminPermission(role, 'manage_content')) return;
                          toggleMissionEnabledAdmin(m.type);
                        }}
                      />
                    </View>
                  );
                })}
              </GlowCard>

              <SectionHeader title="Promotional Banners" />
              {hasAdminPermission(role, 'manage_content') && (
                <GlowCard style={{ gap: 8 }}>
                  <TextInput value={bannerTitle} onChangeText={setBannerTitle} placeholder="Banner title..." placeholderTextColor={theme.textMuted} style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]} />
                  <EmeraldButton
                    title="Add Banner"
                    onPress={() => {
                      if (!bannerTitle.trim()) return;
                      addPromoBanner({ title: bannerTitle.trim(), subtitle: 'Promoted on Home Dashboard', ctaText: 'Open', active: true, color: theme.primary });
                      setBannerTitle('');
                    }}
                  />
                </GlowCard>
              )}
              {admin.banners.map((b) => (
                <GlowCard key={b.id} style={styles.toggleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>{b.title}</Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{b.impressions} impressions</Text>
                  </View>
                  <GlowToggle value={b.active} onValueChange={() => hasAdminPermission(role, 'manage_content') && togglePromoBanner(b.id)} />
                  {hasAdminPermission(role, 'manage_content') && (
                    <Pressable onPress={() => deletePromoBanner(b.id)} style={{ marginLeft: 6 }}>
                      <Text style={{ color: theme.danger, fontWeight: '800' }}>✕</Text>
                    </Pressable>
                  )}
                </GlowCard>
              ))}

              {hasAdminPermission(role, 'send_broadcast') && (
                <GlowCard style={{ gap: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>Send Notification Broadcast</Text>
                  <TextInput value={bcTitle} onChangeText={setBcTitle} placeholder="Title" placeholderTextColor={theme.textMuted} style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]} />
                  <TextInput value={bcBody} onChangeText={setBcBody} placeholder="Message body" placeholderTextColor={theme.textMuted} style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]} />
                  <EmeraldButton
                    title="Queue Local Broadcast"
                    onPress={() => {
                      if (!bcTitle.trim()) return;
                      sendBroadcastAdmin(bcTitle.trim(), bcBody.trim(), 'All active users');
                      setBcTitle('');
                      setBcBody('');
                    }}
                  />
                </GlowCard>
              )}
            </View>
          )}

          {tab === 'flags' && (
            <View style={{ gap: 12 }}>
              <SectionHeader title="Feature Flags" />
              {admin.featureFlags.map((f) => (
                <GlowCard key={f.key} style={styles.toggleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>{f.label} ({f.rolloutPct}%)</Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{f.description}</Text>
                  </View>
                  <GlowToggle value={f.enabled} onValueChange={() => hasAdminPermission(role, 'manage_flags') && toggleFeatureFlag(f.key)} />
                </GlowCard>
              ))}
              <SectionHeader title="App Version Matrix" style={{ marginTop: 10 }} />
              {admin.versions.map((v) => (
                <GlowCard key={v.version} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>v{v.version} · {v.platform}</Text>
                    <PillBadge label={v.status.toUpperCase()} />
                  </View>
                  <Text style={{ fontSize: 12, color: theme.textMuted }}>{v.releaseNotes}</Text>
                </GlowCard>
              ))}
            </View>
          )}

          {tab === 'tickets' && (
            <View style={{ gap: 10 }}>
              <GlowCard style={{ gap: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>Submit Feedback / Support Ticket</Text>
                <TextInput value={ticketSubj} onChangeText={setTicketSubj} placeholder="Subject..." placeholderTextColor={theme.textMuted} style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]} />
                <EmeraldButton
                  title="Submit Ticket"
                  onPress={() => {
                    if (!ticketSubj.trim()) return;
                    submitSupportTicket({ userEmail: 'maya@wakeup.app', subject: ticketSubj.trim(), message: 'Submitted from Admin Console', category: 'feedback', priority: 'low' });
                    setTicketSubj('');
                  }}
                />
              </GlowCard>
              {admin.tickets.map((tkt) => (
                <GlowCard key={tkt.id} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text, flex: 1 }}>{tkt.subject}</Text>
                    <PillBadge label={tkt.status} />
                  </View>
                  <Text style={{ fontSize: 12, color: theme.textMuted }}>{tkt.userEmail} · {tkt.category} · {tkt.createdAt}</Text>
                  <Text style={{ fontSize: 12.5, color: theme.textSecondary }}>{tkt.message}</Text>
                  {hasAdminPermission(role, 'manage_tickets') && (
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {(['open', 'in_progress', 'resolved'] as const).map((st) => (
                        <Pressable key={st} onPress={() => updateTicketStatus(tkt.id, st)} style={[styles.actionBtn, { backgroundColor: tkt.status === st ? theme.primary : theme.surfaceSoft }]}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: tkt.status === st ? '#FFFFFF' : theme.textSecondary }}>{st}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </GlowCard>
              ))}
            </View>
          )}

          {tab === 'audit' && (
            <View style={{ gap: 8 }}>
              {hasAdminPermission(role, 'view_audit') ? (
                admin.auditLogs.map((a) => (
                  <GlowCard key={a.id} style={{ gap: 3, padding: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>{a.action}</Text>
                      <PillBadge label={a.severity} bg={a.severity === 'warning' ? theme.warningSoft : theme.surfaceSoft} color={a.severity === 'warning' ? theme.warning : theme.textMuted} />
                    </View>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>Target: {a.target}</Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>{a.actor} ({a.role}) · {a.timestamp.slice(0, 16).replace('T', ' ')}</Text>
                  </GlowCard>
                ))
              ) : (
                <GlowCard>
                  <Text style={{ color: theme.danger, fontWeight: '700' }}>
                    Access denied: {role} does not have `view_audit` permission.
                  </Text>
                </GlowCard>
              )}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.pill },
  row2: { flexDirection: 'row', gap: 12 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.pill },
  input: { height: 44, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
});
