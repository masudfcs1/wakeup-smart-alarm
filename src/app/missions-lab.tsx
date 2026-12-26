import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MissionRunner } from '@/components/missions/MissionRunner';
import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, ConfettiCelebration, EmeraldButton, GlowCard, PillBadge, SectionHeader } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { createDefaultMission, MISSION_CATALOG } from '@/services/missions';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';
import type { MissionConfig, MissionType, RegisteredAsset } from '@/types/models';

export default function MissionsLabScreen() {
  const theme = useAppTheme();
  const registeredAssets = useWakeUpStore((s) => s.registeredAssets);
  const templates = useWakeUpStore((s) => s.customMissionTemplates);
  const addRegisteredAsset = useWakeUpStore((s) => s.addRegisteredAsset);
  const deleteRegisteredAsset = useWakeUpStore((s) => s.deleteRegisteredAsset);
  const saveCustomMissionTemplate = useWakeUpStore((s) => s.saveCustomMissionTemplate);
  const awardXp = useWakeUpStore((s) => s.awardXp);

  const [activePractice, setActivePractice] = useState<MissionConfig[] | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  // Custom builder state
  const [comboName, setComboName] = useState('');
  const [comboTypes, setComboTypes] = useState<MissionType[]>(['math', 'shake']);

  // Asset registration state
  const [assetKind, setAssetKind] = useState<RegisteredAsset['kind']>('qr');
  const [assetLabel, setAssetLabel] = useState('');
  const [assetLocation, setAssetLocation] = useState<RegisteredAsset['location']>('Bathroom');
  const [assetValue, setAssetValue] = useState('');

  const handlePracticeDone = () => {
    setCelebrate(true);
    awardXp(25, 'Mission practice');
    setActivePractice(null);
    setTimeout(() => setCelebrate(false), 1800);
  };

  return (
    <LuminousBackground>
      <ConfettiCelebration visible={celebrate} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader title="Mission Lab" onBack={() => router.back()} hideRight />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {activePractice ? (
            <View style={{ gap: 12 }}>
              <MissionRunner missions={activePractice} onAllComplete={handlePracticeDone} />
              <EmeraldButton title="Exit Practice" variant="secondary" onPress={() => setActivePractice(null)} />
            </View>
          ) : (
            <>
              <SectionHeader title="All 11 Wake-Up Missions (Tap to Practice)" />
              <View style={styles.grid}>
                {MISSION_CATALOG.map((m) => (
                  <Pressable
                    key={m.type}
                    onPress={() => setActivePractice([createDefaultMission(m.type, 'easy')])}
                    style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderSoft }]}
                  >
                    <View style={styles.cardTop}>
                      <Text style={{ fontSize: 26 }}>{m.emoji}</Text>
                      {m.isPremium && <PillBadge label="Pro" bg={theme.warningSoft} color={theme.warning} />}
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>{m.label}</Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{m.description}</Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: m.accentColor }}>+{m.baseXp} base XP →</Text>
                  </Pressable>
                ))}
              </View>

              {/* Custom Multi-Mission Combo Builder */}
              <SectionHeader title="Custom Mission Builder" style={{ marginTop: 22 }} />
              <GlowCard style={{ gap: 10 }}>
                <TextInput
                  value={comboName}
                  onChangeText={setComboName}
                  placeholder="Combo name (e.g., Exam Power Wake)"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {MISSION_CATALOG.map((m) => {
                    const sel = comboTypes.includes(m.type);
                    return (
                      <Pressable
                        key={m.type}
                        onPress={() =>
                          setComboTypes((prev) =>
                            prev.includes(m.type) ? prev.filter((x) => x !== m.type) : [...prev, m.type]
                          )
                        }
                        style={[styles.chip, { backgroundColor: sel ? theme.primary : theme.surfaceSoft }]}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: sel ? '#FFFFFF' : theme.textSecondary }}>
                          {m.emoji} {m.shortLabel}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <EmeraldButton
                    title="Save Combo"
                    onPress={() => {
                      if (!comboTypes.length) return;
                      saveCustomMissionTemplate(
                        comboName.trim() || `Combo (${comboTypes.join(' + ')})`,
                        `Stacked ${comboTypes.length} missions`,
                        comboTypes.map((t) => createDefaultMission(t, 'medium'))
                      );
                      setComboName('');
                    }}
                    style={{ flex: 1 }}
                  />
                  <EmeraldButton
                    title="Test"
                    variant="secondary"
                    onPress={() => comboTypes.length && setActivePractice(comboTypes.map((t) => createDefaultMission(t, 'easy')))}
                  />
                </View>

                {templates.map((tpl) => (
                  <View key={tpl.id} style={[styles.tplRow, { backgroundColor: theme.surfaceSoft }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>{tpl.name}</Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>{tpl.description}</Text>
                    </View>
                    <Pressable onPress={() => setActivePractice(tpl.missions)}>
                      <PillBadge label="Run" />
                    </Pressable>
                  </View>
                ))}
              </GlowCard>

              {/* Register QR / Barcode / Photo Targets */}
              <SectionHeader title="Registered Scan & Photo Targets" style={{ marginTop: 22 }} />
              <GlowCard style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['qr', 'barcode', 'photo'] as const).map((k) => (
                    <Pressable
                      key={k}
                      onPress={() => setAssetKind(k)}
                      style={[styles.chip, { backgroundColor: assetKind === k ? theme.primary : theme.surfaceSoft }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: assetKind === k ? '#FFFFFF' : theme.textSecondary, textTransform: 'uppercase' }}>
                        {k}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={assetLabel}
                  onChangeText={setAssetLabel}
                  placeholder="Target label (e.g., Coffee Mug QR)"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {(['Bathroom', 'Kitchen', 'Office', 'Bedroom', 'Gym', 'Custom'] as const).map((loc) => (
                    <Pressable
                      key={loc}
                      onPress={() => setAssetLocation(loc)}
                      style={[styles.chip, { backgroundColor: assetLocation === loc ? theme.primarySoft : theme.surfaceSoft }]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: assetLocation === loc ? theme.primaryStrong : theme.textMuted }}>{loc}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={assetValue}
                  onChangeText={setAssetValue}
                  placeholder={assetKind === 'photo' ? 'Photo signature tag (optional)' : 'QR / Barcode string'}
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}
                />
                <EmeraldButton
                  title="Register Target"
                  icon="add-circle-outline"
                  onPress={() => {
                    if (!assetLabel.trim()) return;
                    addRegisteredAsset({
                      kind: assetKind,
                      label: assetLabel.trim(),
                      location: assetLocation,
                      value: assetValue.trim() || `WAKEUP-${assetLocation.toUpperCase()}-${Date.now().toString().slice(-4)}`,
                      colorSignature: assetKind === 'photo' ? [0.4, 0.5, 0.3, 0.5, 0.6, 0.4, 0.3, 0.3, 0.25] : undefined,
                    });
                    setAssetLabel('');
                    setAssetValue('');
                  }}
                />
                {registeredAssets.map((a) => (
                  <View key={a.id} style={[styles.tplRow, { backgroundColor: theme.surfaceSoft }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                        [{a.kind.toUpperCase()}] {a.label} · {a.location}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>{a.value}</Text>
                    </View>
                    <Pressable onPress={() => deleteRegisteredAsset(a.id)}>
                      <Ionicons name="trash-outline" size={18} color={theme.danger} />
                    </Pressable>
                  </View>
                ))}
              </GlowCard>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 42 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48%', flexGrow: 1, minWidth: 155, borderRadius: 20, padding: 14, borderWidth: 1, gap: 6 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: { height: 46, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  chip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: RADII.pill },
  tplRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14 },
});
