import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  MathMissionView,
  MemoryMissionView,
  PuzzleMissionView,
  TypingMissionView,
} from '@/components/missions/CognitiveMissions';
import {
  PhotoMissionView,
  ScannerMissionView,
  ShakeMissionView,
  SquatMissionView,
  VoiceMissionView,
  WalkingMissionView,
} from '@/components/missions/SensorAndCameraMissions';
import { PillBadge } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { escalateDifficulty, MISSION_META_MAP } from '@/services/missions';
import type { MissionConfig, MissionType } from '@/types/models';

export function MissionRunner({
  missions,
  snoozeEscalationCount = 0,
  inverted = false,
  onAllComplete,
}: {
  missions: MissionConfig[];
  snoozeEscalationCount?: number;
  inverted?: boolean;
  onAllComplete: (completed: MissionType[]) => void;
}) {
  const theme = useAppTheme();
  const [step, setStep] = useState(0);
  const current = missions[step];

  if (!current) {
    return null;
  }

  const effectiveMission: MissionConfig =
    snoozeEscalationCount > 0
      ? { ...current, difficulty: escalateDifficulty(current.difficulty) }
      : current;

  const meta = MISSION_META_MAP[current.type];

  const handleStepDone = () => {
    if (step + 1 >= missions.length) {
      onAllComplete(missions.map((m) => m.type));
    } else {
      setStep((s) => s + 1);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <PillBadge
          label={`Mission ${step + 1} of ${missions.length} · ${meta?.emoji ?? ''} ${meta?.shortLabel ?? current.type}`}
        />
        <PillBadge
          label={`Level: ${effectiveMission.difficulty}${snoozeEscalationCount > 0 ? ' ↑' : ''}`}
          bg={theme.warningSoft}
          color={theme.warning}
        />
      </View>

      <Text style={[styles.hint, { color: inverted ? 'rgba(244,247,238,0.92)' : theme.textSecondary }]}>{meta?.description}</Text>

      <View key={`${current.id}_${step}`}>
        {effectiveMission.type === 'math' && <MathMissionView config={effectiveMission} onComplete={handleStepDone} />}
        {effectiveMission.type === 'memory' && <MemoryMissionView config={effectiveMission} onComplete={handleStepDone} />}
        {effectiveMission.type === 'typing' && <TypingMissionView config={effectiveMission} onComplete={handleStepDone} />}
        {effectiveMission.type === 'puzzle' && <PuzzleMissionView config={effectiveMission} onComplete={handleStepDone} />}
        {effectiveMission.type === 'shake' && <ShakeMissionView config={effectiveMission} onComplete={handleStepDone} />}
        {effectiveMission.type === 'walking' && <WalkingMissionView config={effectiveMission} onComplete={handleStepDone} />}
        {effectiveMission.type === 'squat' && <SquatMissionView config={effectiveMission} onComplete={handleStepDone} />}
        {effectiveMission.type === 'qr' && <ScannerMissionView config={effectiveMission} kind="qr" onComplete={handleStepDone} />}
        {effectiveMission.type === 'barcode' && <ScannerMissionView config={effectiveMission} kind="barcode" onComplete={handleStepDone} />}
        {effectiveMission.type === 'photo' && <PhotoMissionView config={effectiveMission} onComplete={handleStepDone} />}
        {effectiveMission.type === 'voice' && <VoiceMissionView config={effectiveMission} onComplete={handleStepDone} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  hint: { fontSize: 13, fontWeight: '500' },
});
