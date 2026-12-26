import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Platform,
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
  GlowCard,
  GlowToggle,
  PillBadge,
} from '@/components/ui/Primitives';
import { SparklingCrescentMoon } from '@/components/ui/SparklingCrescentMoon';
import { useAppTheme } from '@/hooks/useAppTheme';
import { requestNotificationPermissions } from '@/services/notifications';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { WakeGoal } from '@/types/models';
import { loginSchema, registerSchema, resetPasswordSchema, type LoginInput, type RegisterInput } from '@/utils/validation';

const GOALS: { id: WakeGoal; label: string; emoji: string }[] = [
  { id: 'early_riser', label: 'Early Riser', emoji: '🌅' },
  { id: 'deep_sleep', label: 'Deeper Sleep', emoji: '🌙' },
  { id: 'study_focus', label: 'Study Focus', emoji: '📚' },
  { id: 'fitness', label: 'Morning Fitness', emoji: '🏃' },
  { id: 'reduce_snooze', label: 'Stop Snoozing', emoji: '⚡' },
  { id: 'shift_balance', label: 'Shift Balance', emoji: '🔄' },
];

export default function AuthAndOnboardingScreen() {
  const theme = useAppTheme();
  const user = useWakeUpStore((s) => s.user);
  const onboarding = useWakeUpStore((s) => s.onboarding);
  const sounds = useWakeUpStore((s) => s.sounds);
  const signInEmail = useWakeUpStore((s) => s.signInEmail);
  const registerEmail = useWakeUpStore((s) => s.registerEmail);
  const signInSocial = useWakeUpStore((s) => s.signInSocial);
  const resetPasswordLocal = useWakeUpStore((s) => s.resetPasswordLocal);
  const signOut = useWakeUpStore((s) => s.signOut);
  const updateOnboarding = useWakeUpStore((s) => s.updateOnboarding);
  const completeOnboarding = useWakeUpStore((s) => s.completeOnboarding);
  const pushToast = useWakeUpStore((s) => s.pushToast);

  const [mode, setMode] = useState<'onboarding' | 'login' | 'register' | 'reset'>(
    user ? 'onboarding' : 'login'
  );
  const [onboardStep, setOnboardStep] = useState(0);
  const [authError, setAuthError] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');

  const loginForm = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'maya@wakeup.app', password: '' },
  });

  const regForm = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const handleLogin = loginForm.handleSubmit((data) => {
    setAuthError('');
    const res = signInEmail(data.email, data.password);
    if (!res.ok) {
      setAuthError(res.error ?? 'Sign in failed');
      return;
    }
    router.back();
  });

  const handleRegister = regForm.handleSubmit((data) => {
    setAuthError('');
    const res = registerEmail(data.name, data.email, data.password);
    if (!res.ok) {
      setAuthError(res.error ?? 'Registration failed');
      return;
    }
    setMode('onboarding');
    setOnboardStep(0);
  });

  const handleReset = () => {
    setAuthError('');
    const parsed = resetPasswordSchema.safeParse({ email: resetEmail, newPassword: resetNewPass });
    if (!parsed.success) {
      setAuthError(parsed.error.issues[0]?.message ?? 'Invalid input');
      return;
    }
    const res = resetPasswordLocal(parsed.data.email, parsed.data.newPassword);
    if (!res.ok) {
      setAuthError(res.error ?? 'Reset failed');
      return;
    }
    setMode('login');
  };

  const toggleGoal = (goal: WakeGoal) => {
    const exists = onboarding.wakeGoals.includes(goal);
    updateOnboarding({
      wakeGoals: exists ? onboarding.wakeGoals.filter((g) => g !== goal) : [...onboarding.wakeGoals, goal],
    });
  };

  const requestBiometric = async (enable: boolean) => {
    if (!enable) {
      updateOnboarding({ biometricEnabled: false });
      return;
    }
    if (Platform.OS === 'web') {
      updateOnboarding({ biometricEnabled: true });
      pushToast('Biometric lock enabled (native Face ID / Fingerprint)', 'info');
      return;
    }
    const hasHw = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHw || !enrolled) {
      pushToast('No biometric enrolled on this device yet.', 'warning');
      return;
    }
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Enable WakeUp Biometric Lock' });
    updateOnboarding({ biometricEnabled: res.success });
  };

  const requestNotif = async () => {
    const status = await requestNotificationPermissions();
    updateOnboarding({ permissions: { ...onboarding.permissions, notifications: status } });
    pushToast(`Notifications: ${status}`, status === 'granted' ? 'success' : 'warning');
  };

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader
          title={mode === 'onboarding' ? 'Welcome & Setup' : mode === 'register' ? 'Create Account' : mode === 'reset' ? 'Reset Password' : 'Account'}
          onBack={() => router.back()}
          hideRight
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={styles.heroWrap}>
            <SparklingCrescentMoon size={120} />
            <PillBadge label="Local Private Auth · No Backend Required" icon="shield-checkmark" />
          </View>

          {/* Mode Tabs */}
          <View style={[styles.tabRow, { backgroundColor: theme.surfaceSoft }]}>
            {(
              [
                ['onboarding', 'Setup'],
                ['login', 'Sign In'],
                ['register', 'Register'],
              ] as const
            ).map(([m, lbl]) => (
              <Pressable
                key={m}
                onPress={() => {
                  setAuthError('');
                  setMode(m);
                }}
                style={[styles.tabBtn, mode === m && { backgroundColor: theme.surface }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: mode === m ? theme.text : theme.textMuted }}>{lbl}</Text>
              </Pressable>
            ))}
          </View>

          {user && mode !== 'onboarding' && (
            <GlowCard style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>Signed in as {user.name}</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>{user.email} · {user.provider}</Text>
              </View>
              <Pressable onPress={signOut} style={[styles.outBtn, { backgroundColor: theme.dangerSoft }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.danger }}>Sign Out</Text>
              </Pressable>
            </GlowCard>
          )}

          {mode === 'login' && (
            <GlowCard style={{ gap: 12 }}>
              <Controller
                control={loginForm.control}
                name="email"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="Email address"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                  />
                )}
              />
              {loginForm.formState.errors.email && (
                <Text style={{ color: theme.danger, fontSize: 12 }}>{loginForm.formState.errors.email.message}</Text>
              )}
              <Controller
                control={loginForm.control}
                name="password"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    secureTextEntry
                    placeholder="Password (demo: wakeup123)"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                  />
                )}
              />
              {loginForm.formState.errors.password && (
                <Text style={{ color: theme.danger, fontSize: 12 }}>{loginForm.formState.errors.password.message}</Text>
              )}
              {!!authError && <Text style={{ color: theme.danger, fontSize: 12 }}>{authError}</Text>}

              <EmeraldButton title="Sign In Locally" icon="log-in-outline" onPress={handleLogin} />

              <Pressable onPress={() => setMode('reset')} style={{ alignItems: 'center', paddingVertical: 4 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: theme.primaryStrong }}>Forgot password?</Text>
              </Pressable>

              <View style={styles.socialRow}>
                <EmeraldButton title="Google" variant="secondary" icon="logo-google" onPress={() => { signInSocial('google'); router.back(); }} style={{ flex: 1 }} />
                <EmeraldButton title="Apple" variant="secondary" icon="logo-apple" onPress={() => { signInSocial('apple'); router.back(); }} style={{ flex: 1 }} />
              </View>
              <EmeraldButton title="Continue as Guest" variant="ghost" icon="person-outline" onPress={() => { signInSocial('guest'); router.back(); }} />
            </GlowCard>
          )}

          {mode === 'register' && (
            <GlowCard style={{ gap: 12 }}>
              <Controller
                control={regForm.control}
                name="name"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="Full name"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                  />
                )}
              />
              <Controller
                control={regForm.control}
                name="email"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="Email address"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                  />
                )}
              />
              <Controller
                control={regForm.control}
                name="password"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    secureTextEntry
                    placeholder="Create password (6+ chars)"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                  />
                )}
              />
              {!!authError && <Text style={{ color: theme.danger, fontSize: 12 }}>{authError}</Text>}
              <EmeraldButton title="Create Local Account" icon="person-add-outline" onPress={handleRegister} />
            </GlowCard>
          )}

          {mode === 'reset' && (
            <GlowCard style={{ gap: 12 }}>
              <TextInput
                value={resetEmail}
                onChangeText={setResetEmail}
                autoCapitalize="none"
                placeholder="Account email"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
              />
              <TextInput
                value={resetNewPass}
                onChangeText={setResetNewPass}
                secureTextEntry
                placeholder="New password (6+ chars)"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
              />
              {!!authError && <Text style={{ color: theme.danger, fontSize: 12 }}>{authError}</Text>}
              <EmeraldButton title="Update Password" onPress={handleReset} />
            </GlowCard>
          )}

          {mode === 'onboarding' && (
            <GlowCard style={{ gap: 16 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[0, 1, 2].map((step) => (
                  <View
                    key={step}
                    style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: step <= onboardStep ? theme.primary : theme.surfaceSoft }}
                  />
                ))}
              </View>

              {onboardStep === 0 && (
                <>
                  <Text style={[styles.stepTitle, { color: theme.text }]}>1. Select your wake-up goals</Text>
                  <View style={styles.goalGrid}>
                    {GOALS.map((g) => {
                      const active = onboarding.wakeGoals.includes(g.id);
                      return (
                        <Pressable
                          key={g.id}
                          onPress={() => toggleGoal(g.id)}
                          style={[
                            styles.goalTile,
                            {
                              backgroundColor: active ? theme.primarySoft : theme.surfaceSoft,
                              borderColor: active ? theme.primary : 'transparent',
                            },
                          ]}
                        >
                          <Text style={{ fontSize: 22 }}>{g.emoji}</Text>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: active ? theme.primaryStrong : theme.text }}>{g.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}

              {onboardStep === 1 && (
                <>
                  <Text style={[styles.stepTitle, { color: theme.text }]}>2. Preferred alarm sound</Text>
                  <View style={{ gap: 8 }}>
                    {sounds.slice(0, 6).map((s) => {
                      const active = onboarding.preferredSoundId === s.id;
                      return (
                        <Pressable
                          key={s.id}
                          onPress={() => updateOnboarding({ preferredSoundId: s.id })}
                          style={[styles.soundOpt, { backgroundColor: active ? theme.primarySoft : theme.surfaceSoft, borderColor: active ? theme.primary : 'transparent' }]}
                        >
                          <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={18} color={active ? theme.primaryStrong : theme.textMuted} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>{s.title}</Text>
                            <Text style={{ fontSize: 12, color: theme.textMuted }}>{s.subtitle}</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}

              {onboardStep === 2 && (
                <>
                  <Text style={[styles.stepTitle, { color: theme.text }]}>3. Permissions & Security</Text>
                  <View style={styles.permRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>Alarm Notifications</Text>
                      <Text style={{ fontSize: 12, color: theme.textMuted }}>Status: {onboarding.permissions.notifications}</Text>
                    </View>
                    <EmeraldButton title="Allow" variant="secondary" onPress={() => void requestNotif()} />
                  </View>
                  <View style={styles.permRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>Biometric App Lock</Text>
                      <Text style={{ fontSize: 12, color: theme.textMuted }}>Face ID / Fingerprint protection</Text>
                    </View>
                    <GlowToggle value={onboarding.biometricEnabled} onValueChange={(v) => void requestBiometric(v)} />
                  </View>
                </>
              )}

              <View style={{ flexDirection: 'row', gap: 10 }}>
                {onboardStep > 0 && (
                  <EmeraldButton title="Back" variant="secondary" onPress={() => setOnboardStep((v) => v - 1)} style={{ flex: 1 }} />
                )}
                <EmeraldButton
                  title={onboardStep < 2 ? 'Next Step' : 'Finish Setup'}
                  icon={onboardStep < 2 ? 'arrow-forward' : 'checkmark-circle'}
                  onPress={() => {
                    if (onboardStep < 2) {
                      setOnboardStep((v) => v + 1);
                    } else {
                      completeOnboarding();
                      router.back();
                    }
                  }}
                  style={{ flex: 1 }}
                />
              </View>
            </GlowCard>
          )}
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  heroWrap: { alignItems: 'center', marginBottom: 14, gap: 6 },
  tabRow: { flexDirection: 'row', padding: 4, borderRadius: RADII.pill, gap: 4, marginBottom: 14 },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: RADII.pill },
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  socialRow: { flexDirection: 'row', gap: 10 },
  outBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADII.pill },
  stepTitle: { fontSize: 17, fontWeight: '800' },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  goalTile: { width: '48%', flexGrow: 1, padding: 14, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', gap: 6 },
  soundOpt: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1.5 },
  permRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
