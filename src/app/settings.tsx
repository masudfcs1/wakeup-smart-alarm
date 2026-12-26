import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, EmeraldButton, GlowCard, GlowToggle, PillBadge, SectionHeader } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { LANGUAGES } from '@/services/i18n';
import { exportDatabaseJson, getStorageEngineLabel } from '@/storage/database';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII, THEME_LIST, type ThemePreference } from '@/theme/tokens';

export default function SettingsScreen() {
  const theme = useAppTheme();
  const state = useWakeUpStore();
  const { user, settings, updateProfile, updateSettings, factoryReset, deleteAccount, pushToast, importBackupJson } = state;

  const [name, setName] = useState(user?.name ?? '');
  const [city, setCity] = useState(settings.weatherCity);
  const [backupJsonInput, setBackupJsonInput] = useState('');
  const [showImport, setShowImport] = useState(false);

  const handleExport = async () => {
    const json = await exportDatabaseJson(state);
    try {
      await Clipboard.setStringAsync(json);
      pushToast('Full local JSON backup copied to clipboard!', 'success');
    } catch {
      pushToast(`Backup ready (${Math.round(json.length / 1024)} KB)`, 'info');
    }
  };

  const confirmReset = () => {
    if (Platform.OS === 'web') {
      void factoryReset();
      return;
    }
    Alert.alert('Reset local data?', 'This restores fresh seed data on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => void factoryReset() },
    ]);
  };

  const confirmDelete = () => {
    if (Platform.OS === 'web') {
      void deleteAccount().then(() => router.replace('/auth'));
      return;
    }
    Alert.alert('Delete account & erase data?', 'All local alarms, history, and profiles will be erased.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteAccount().then(() => router.replace('/auth')) },
    ]);
  };

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="Settings & Modes" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Profile */}
          <SectionHeader title="Profile" />
          <GlowCard style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ fontSize: 32 }}>{user?.avatarEmoji ?? '🌿'}</Text>
              <View style={{ flex: 1 }}>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Your display name"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                />
              </View>
              <Pressable onPress={() => { updateProfile({ name: name.trim() || 'Sleeper' }); pushToast('Profile updated', 'success'); }}>
                <PillBadge label="Save" />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {['🌿', '🌙', '☀️', '🚀', '🦋', '🎧', '⚡'].map((em) => (
                <Pressable
                  key={em}
                  onPress={() => updateProfile({ avatarEmoji: em })}
                  style={[styles.emojiBtn, { backgroundColor: user?.avatarEmoji === em ? theme.primarySoft : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 18 }}>{em}</Text>
                </Pressable>
              ))}
            </View>
          </GlowCard>

          {/* Theme Switcher */}
          <SectionHeader title="Appearance & Theme" style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 10 }}>
            <View style={styles.chipWrap}>
              {(['system', 'light', 'dark'] as ThemePreference[]).map((pref) => (
                <Pressable
                  key={pref}
                  onPress={() => updateSettings({ themePreference: pref })}
                  style={[styles.chip, { backgroundColor: settings.themePreference === pref ? theme.primary : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: settings.themePreference === pref ? '#FFFFFF' : theme.textSecondary, textTransform: 'capitalize' }}>
                    {pref}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.chipWrap}>
              {THEME_LIST.map((tp) => (
                <Pressable
                  key={tp.id}
                  onPress={() => updateSettings({ themePreference: tp.id })}
                  style={[styles.chip, { backgroundColor: settings.themePreference === tp.id ? tp.primary : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: settings.themePreference === tp.id ? '#FFFFFF' : theme.textSecondary }}>
                    {tp.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </GlowCard>

          {/* Time & Language */}
          <SectionHeader title="Preferences & Language" style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 12 }}>
            <View style={styles.row}>
              <Text style={styles.label(theme)}>24-Hour Time Format</Text>
              <GlowToggle value={settings.use24Hour} onValueChange={(v) => updateSettings({ use24Hour: v })} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label(theme)}>Vibration Feedback</Text>
              <GlowToggle value={settings.vibrationEnabled} onValueChange={(v) => updateSettings({ vibrationEnabled: v })} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label(theme)}>Local Notifications</Text>
              <GlowToggle value={settings.notificationsEnabled} onValueChange={(v) => updateSettings({ notificationsEnabled: v })} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label(theme)}>Daily Motivational Spark</Text>
              <GlowToggle value={settings.motivationalQuotesEnabled} onValueChange={(v) => updateSettings({ motivationalQuotesEnabled: v })} />
            </View>
            <View style={styles.chipWrap}>
              {LANGUAGES.map((l) => (
                <Pressable
                  key={l.code}
                  onPress={() => updateSettings({ language: l.code })}
                  style={[styles.chip, { backgroundColor: settings.language === l.code ? theme.primary : theme.surfaceSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: settings.language === l.code ? '#FFFFFF' : theme.textSecondary }}>
                    {l.native}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="Weather city"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
              />
              <Pressable onPress={() => { updateSettings({ weatherCity: city.trim() || 'Local' }); pushToast('City saved', 'success'); }} style={[styles.saveCity, { backgroundColor: theme.primarySoft }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.primaryStrong }}>Set City</Text>
              </Pressable>
            </View>
          </GlowCard>

          {/* Advanced Lifestyle Modes (Section 21) */}
          <SectionHeader title="Smart Lifestyle Modes" style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 12 }}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label(theme)}>✈️ Travel & Jet Lag Mode</Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>Shifts alarm preview by {settings.travelMode.shiftHours}h ({settings.travelMode.destinationTimezone})</Text>
              </View>
              <GlowToggle
                value={settings.travelMode.enabled}
                onValueChange={(v) => updateSettings({ travelMode: { ...settings.travelMode, enabled: v } })}
              />
            </View>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label(theme)}>🔄 Shift-Worker Schedule</Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{settings.shiftWorkerMode.onDays} on / {settings.shiftWorkerMode.offDays} off rotation</Text>
              </View>
              <GlowToggle
                value={settings.shiftWorkerMode.enabled}
                onValueChange={(v) => updateSettings({ shiftWorkerMode: { ...settings.shiftWorkerMode, enabled: v } })}
              />
            </View>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label(theme)}>📚 Exam Preparation Mode</Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{settings.examPrepMode.examName} · {settings.examPrepMode.dailyStudyGoalHrs}h/day goal</Text>
              </View>
              <GlowToggle
                value={settings.examPrepMode.enabled}
                onValueChange={(v) => updateSettings({ examPrepMode: { ...settings.examPrepMode, enabled: v } })}
              />
            </View>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label(theme)}>🧠 Deep Work Morning Mode</Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>Focus block at {settings.deepWorkMode.focusStartTime} ({settings.deepWorkMode.blockMinutes}m)</Text>
              </View>
              <GlowToggle
                value={settings.deepWorkMode.enabled}
                onValueChange={(v) => updateSettings({ deepWorkMode: { ...settings.deepWorkMode, enabled: v } })}
              />
            </View>
          </GlowCard>

          {/* Accessibility & Privacy */}
          <SectionHeader title="Accessibility & Privacy" style={{ marginTop: 18 }} />
          <GlowCard style={{ gap: 12 }}>
            <View style={styles.row}>
              <Text style={styles.label(theme)}>Reduced Motion</Text>
              <GlowToggle value={settings.reducedMotion} onValueChange={(v) => updateSettings({ reducedMotion: v })} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label(theme)}>Larger Accessible Text</Text>
              <GlowToggle value={settings.largeText} onValueChange={(v) => updateSettings({ largeText: v })} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label(theme)}>High Contrast Hints</Text>
              <GlowToggle value={settings.highContrast} onValueChange={(v) => updateSettings({ highContrast: v })} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label(theme)}>Simulated Cloud Sync Status</Text>
              <GlowToggle value={settings.cloudSyncSimulated} onValueChange={(v) => updateSettings({ cloudSyncSimulated: v })} />
            </View>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>Engine: {getStorageEngineLabel()}</Text>
          </GlowCard>

          {/* Data Export / Import / Account Controls */}
          <SectionHeader title="Data & Backup" style={{ marginTop: 18 }} />
          <View style={{ gap: 10 }}>
            <EmeraldButton title="Export Local Backup (JSON)" icon="download-outline" onPress={() => void handleExport()} />
            <EmeraldButton title={showImport ? 'Hide Import Box' : 'Import JSON Backup'} variant="secondary" icon="push-outline" onPress={() => setShowImport((v) => !v)} />
            {showImport && (
              <GlowCard style={{ gap: 10 }}>
                <TextInput
                  value={backupJsonInput}
                  onChangeText={setBackupJsonInput}
                  placeholder="Paste exported JSON backup..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 10, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                />
                <EmeraldButton
                  title="Restore Backup"
                  onPress={() => {
                    const res = importBackupJson(backupJsonInput);
                    if (!res.ok) pushToast(res.error ?? 'Import failed', 'error');
                    else { setBackupJsonInput(''); setShowImport(false); }
                  }}
                />
              </GlowCard>
            )}
            <EmeraldButton title="Reset to Seed Defaults" variant="secondary" icon="refresh-outline" onPress={confirmReset} />
            <EmeraldButton title="Delete Local Account & Wipe Data" variant="danger" icon="trash-outline" onPress={confirmDelete} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = {
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  input: { height: 44, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  emojiBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const },
  chipWrap: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.pill },
  row: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 10 },
  label: (theme: { text: string }) => ({ fontSize: 14, fontWeight: '600' as const, color: theme.text, flex: 1 }),
  saveCity: { paddingHorizontal: 14, borderRadius: 14, justifyContent: 'center' as const },
} as const;
