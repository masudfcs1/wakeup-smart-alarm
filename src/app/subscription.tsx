import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, EmeraldButton, GlowCard, PillBadge } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';

const PERKS = [
  ['Unlimited Advanced Missions', true, true],
  ['AI Sleep Assistant & NL Alarms', false, true],
  ['Full Sound Mixer & Brown Noise', false, true],
  ['Photo / Barcode / Walk / Squat / Voice', false, true],
  ['Detailed Debt & Consistency Reports', false, true],
  ['Ocean & Golden Honey Themes', false, true],
  ['Multiple Smart Routines', false, true],
  ['Cloud Backup Export Tools', true, true],
] as const;

export default function SubscriptionScreen() {
  const theme = useAppTheme();
  const sub = useWakeUpStore((s) => s.subscription);
  const pricing = useWakeUpStore((s) => s.admin.planPricing);
  const startTrial = useWakeUpStore((s) => s.startTrial);
  const subscribePlan = useWakeUpStore((s) => s.subscribePlan);
  const cancelSubscription = useWakeUpStore((s) => s.cancelSubscription);
  const restorePurchases = useWakeUpStore((s) => s.restorePurchases);

  const [cycle, setCycle] = useState<'yearly' | 'monthly'>('yearly');

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="WakeUp Pro" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <LinearGradient colors={theme.primaryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <PillBadge label="Local Billing Simulation · No Real Charge" bg="rgba(255,255,255,0.24)" color="#FFFFFF" />
            <Text style={styles.heroTitle}>
              {sub.tier === 'premium' ? 'Pro Plan Active' : 'Unlock Your Calmest Mornings'}
            </Text>
            <Text style={styles.heroSub}>
              {sub.tier === 'premium'
                ? `${sub.trialActive ? 'Trial active' : `Billed ${sub.billingCycle}`} · Full access unlocked locally.`
                : `Includes ${pricing.trialDays}-day free trial. Native StoreKit / Google Play IAP plugs in on store builds.`}
            </Text>
          </LinearGradient>

          <View style={[styles.segment, { backgroundColor: theme.surfaceSoft }]}>
            <Pressable onPress={() => setCycle('yearly')} style={[styles.segBtn, cycle === 'yearly' && { backgroundColor: theme.surface }]}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: cycle === 'yearly' ? theme.text : theme.textMuted }}>
                Yearly · ${pricing.yearlyPrice}/yr (Save 42%)
              </Text>
            </Pressable>
            <Pressable onPress={() => setCycle('monthly')} style={[styles.segBtn, cycle === 'monthly' && { backgroundColor: theme.surface }]}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: cycle === 'monthly' ? theme.text : theme.textMuted }}>
                ${pricing.monthlyPrice}/mo
              </Text>
            </Pressable>
          </View>

          <GlowCard style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: theme.borderSoft }}>
              <Text style={{ flex: 1, fontSize: 12, fontWeight: '800', color: theme.textMuted }}>FEATURE</Text>
              <Text style={{ width: 52, textAlign: 'center', fontSize: 12, fontWeight: '800', color: theme.textMuted }}>FREE</Text>
              <Text style={{ width: 52, textAlign: 'center', fontSize: 12, fontWeight: '800', color: theme.primaryStrong }}>PRO</Text>
            </View>
            {PERKS.map(([name, free, pro]) => (
              <View key={name} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontSize: 13, color: theme.text }}>{name}</Text>
                <View style={{ width: 52, alignItems: 'center' }}>
                  <Ionicons name={free ? 'checkmark-circle' : 'close-circle-outline'} size={18} color={free ? theme.success : theme.textMuted} />
                </View>
                <View style={{ width: 52, alignItems: 'center' }}>
                  <Ionicons name={pro ? 'checkmark-circle' : 'close-circle-outline'} size={18} color={theme.primary} />
                </View>
              </View>
            ))}
          </GlowCard>

          <View style={{ gap: 10, marginTop: 18 }}>
            {sub.tier === 'free' ? (
              <>
                <EmeraldButton title={`Start ${pricing.trialDays}-Day Free Trial`} icon="sparkles" onPress={() => startTrial(cycle)} />
                <EmeraldButton
                  title={`Activate Pro (${cycle === 'yearly' ? `$${pricing.yearlyPrice}/yr` : `$${pricing.monthlyPrice}/mo`})`}
                  variant="secondary"
                  onPress={() => subscribePlan('premium', cycle)}
                />
              </>
            ) : (
              <EmeraldButton title="Cancel Local Subscription" variant="danger" onPress={cancelSubscription} />
            )}
            <EmeraldButton title="Restore Purchases" variant="ghost" icon="refresh" onPress={restorePurchases} />
          </View>

          {sub.purchaseHistory.length > 0 && (
            <GlowCard style={{ marginTop: 16, gap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>Local Billing History</Text>
              {sub.purchaseHistory.map((p) => (
                <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 12.5, color: theme.textSecondary }}>{p.plan} · {p.date}</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>{p.amount}</Text>
                </View>
              ))}
            </GlowCard>
          )}
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  hero: { borderRadius: 26, padding: 22, gap: 8, marginBottom: 14 },
  heroTitle: { color: '#FFFFFF', fontSize: 25, fontWeight: '800' },
  heroSub: { color: 'rgba(255,255,255,0.9)', fontSize: 13, lineHeight: 19 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: RADII.pill, gap: 4, marginBottom: 14 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8, borderRadius: RADII.pill },
});
