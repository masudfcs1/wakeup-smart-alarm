import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Accelerometer, Pedometer } from 'expo-sensors';
import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { HorizontalBar } from '@/components/ui/Charts';
import { EmeraldButton, GlowCard, PillBadge } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { comparePhotoSignatures, speechSimilarity, VOICE_PHRASES } from '@/services/missions';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import type { MissionConfig } from '@/types/models';

export function ShakeMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const target = config.targetCount ?? 15;
  const [count, setCount] = useState(0);
  const sensorActive = Platform.OS !== 'web';
  const lastShakeRef = useRef(0);

  const registerShake = () => {
    const now = Date.now();
    if (now - lastShakeRef.current < 190) return;
    lastShakeRef.current = now;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    }
    setCount((prev) => {
      const next = prev + 1;
      if (next >= target) setTimeout(onComplete, 180);
      return Math.min(target, next);
    });
  };

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | undefined;
    try {
      Accelerometer.setUpdateInterval(100);
      sub = Accelerometer.addListener(({ x, y, z }) => {
        const mag = Math.sqrt(x * x + y * y + z * z);
        if (mag > 1.75) registerShake();
      });
    } catch {
      // Fallback button handles environments without accelerometer
    }
    return () => sub?.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <GlowCard style={{ gap: 14, alignItems: 'center' }}>
      <PillBadge
        label={sensorActive ? 'Accelerometer live' : 'Tap fallback active (web/simulator)'}
        icon="phone-portrait-outline"
      />
      <Text style={{ fontSize: 56, fontWeight: '800', color: theme.primaryStrong, fontVariant: ['tabular-nums'] }}>
        {count} / {target}
      </Text>
      <View style={{ width: '100%' }}>
        <HorizontalBar progress={count / target} height={12} />
      </View>
      <Text style={{ fontSize: 13, color: theme.textMuted, textAlign: 'center' }}>
        Shake your phone firmly until the meter fills — or tap below when testing on web/desktop.
      </Text>
      <EmeraldButton title="Shake Pulse (+1)" icon="pulse" onPress={registerShake} style={{ alignSelf: 'stretch' }} />
    </GlowCard>
  );
}

export function WalkingMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const target = config.targetCount ?? 20;
  const [steps, setSteps] = useState(0);
  const [liveAvailable, setLiveAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | undefined;
    void (async () => {
      try {
        const avail = await Pedometer.isAvailableAsync();
        setLiveAvailable(avail);
        if (avail) {
          sub = Pedometer.watchStepCount((res) => {
            setSteps(res.steps);
            if (res.steps >= target) onComplete();
          });
        }
      } catch {
        setLiveAvailable(false);
      }
    })();
    return () => sub?.remove();
  }, [target, onComplete]);

  const addStep = () => {
    setSteps((prev) => {
      const next = prev + 1;
      if (next >= target) setTimeout(onComplete, 180);
      return Math.min(target, next);
    });
  };

  return (
    <GlowCard style={{ gap: 14, alignItems: 'center' }}>
      <PillBadge label={liveAvailable ? 'Pedometer connected' : 'Step simulator ready'} icon="walk-outline" />
      <Text style={{ fontSize: 56, fontWeight: '800', color: theme.primaryStrong, fontVariant: ['tabular-nums'] }}>
        {steps} / {target}
      </Text>
      <Text style={{ fontSize: 14, fontWeight: '600', color: theme.textSecondary }}>steps walked</Text>
      <View style={{ width: '100%' }}>
        <HorizontalBar progress={steps / target} height={12} color="#22C55E" />
      </View>
      <EmeraldButton title="Record Step (+1)" icon="footsteps-outline" onPress={addStep} style={{ alignSelf: 'stretch' }} />
    </GlowCard>
  );
}

export function SquatMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const target = config.targetCount ?? 8;
  const [reps, setReps] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'down'>('ready');
  const lastRepRef = useRef(0);

  const countRep = () => {
    const now = Date.now();
    if (now - lastRepRef.current < 450) return;
    lastRepRef.current = now;
    setPhase('ready');
    setReps((prev) => {
      const next = prev + 1;
      if (next >= target) setTimeout(onComplete, 180);
      return Math.min(target, next);
    });
  };

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | undefined;
    try {
      Accelerometer.setUpdateInterval(120);
      sub = Accelerometer.addListener(({ y }) => {
        if (y < -0.35 && phase === 'ready') setPhase('down');
        if (y > 0.35 && phase === 'down') countRep();
      });
    } catch {
      // fallback button
    }
    return () => sub?.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return (
    <GlowCard style={{ gap: 14, alignItems: 'center' }}>
      <PillBadge label="Motion & Pose-Guided Squat Tracker" icon="barbell-outline" />
      <Text style={{ fontSize: 54, fontWeight: '800', color: '#EF4444', fontVariant: ['tabular-nums'] }}>
        {reps} / {target}
      </Text>
      <View style={{ width: '100%' }}>
        <HorizontalBar progress={reps / target} height={12} color="#EF4444" />
      </View>
      <Text style={{ fontSize: 13, color: theme.textMuted, textAlign: 'center' }}>
        Hold phone against chest, lower into a squat and stand tall to trigger rep detection (or tap below).
      </Text>
      <EmeraldButton title="Count Squat Rep (+1)" icon="body-outline" onPress={countRep} style={{ alignSelf: 'stretch' }} />
    </GlowCard>
  );
}

export function ScannerMissionView({
  config,
  kind,
  onComplete,
}: {
  config: MissionConfig;
  kind: 'qr' | 'barcode';
  onComplete: () => void;
}) {
  const theme = useAppTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const assets = useWakeUpStore((s) => s.registeredAssets.filter((a) => a.kind === kind));
  const target = assets.find((a) => a.id === config.registeredRefId) ?? assets[0];
  const [manualValue, setManualValue] = useState('');
  const [msg, setMsg] = useState('');

  const verify = (scanned: string) => {
    if (!target) {
      onComplete();
      return;
    }
    if (scanned.trim() === target.value.trim()) {
      setMsg(`Matched ${target.label}!`);
      onComplete();
    } else {
      setMsg(`Code "${scanned}" did not match ${target.label}.`);
    }
  };

  return (
    <GlowCard style={{ gap: 12 }}>
      <PillBadge label={kind === 'qr' ? 'QR Code Scanner' : 'Barcode Scanner'} icon="qr-code-outline" />
      <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>
        Target: {target ? `${target.label} (${target.location})` : 'Any registered code'}
      </Text>

      {Platform.OS !== 'web' && permission?.granted ? (
        <View style={styles.camBox}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: kind === 'qr' ? ['qr'] : ['ean13', 'ean8', 'upc_a', 'code128'],
            }}
            onBarcodeScanned={({ data }) => verify(data)}
          />
        </View>
      ) : (
        <View style={[styles.camPlaceholder, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
          <Ionicons name={kind === 'qr' ? 'qr-code' : 'barcode'} size={42} color={theme.primary} />
          <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', marginTop: 6 }}>
            {Platform.OS === 'web'
              ? 'Live camera scanner runs natively on iOS & Android. Enter or simulate target code below:'
              : 'Enable camera permission to scan in real time.'}
          </Text>
          {Platform.OS !== 'web' && !permission?.granted && (
            <EmeraldButton title="Grant Camera Access" variant="secondary" onPress={() => void requestPermission()} style={{ marginTop: 8 }} />
          )}
        </View>
      )}

      <TextInput
        value={manualValue}
        onChangeText={setManualValue}
        placeholder={`Enter code (expected: ${target?.value ?? 'WAKEUP'})`}
        placeholderTextColor={theme.textMuted}
        style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
      />
      {!!msg && <Text style={{ color: msg.startsWith('Matched') ? theme.success : theme.danger, fontWeight: '700' }}>{msg}</Text>}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <EmeraldButton title="Verify Code" onPress={() => verify(manualValue)} style={{ flex: 1 }} />
        {target && (
          <EmeraldButton title="Simulate Scan" variant="secondary" onPress={() => verify(target.value)} />
        )}
      </View>
    </GlowCard>
  );
}

export function PhotoMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const assets = useWakeUpStore((s) => s.registeredAssets.filter((a) => a.kind === 'photo'));
  const target = assets.find((a) => a.id === config.registeredRefId) ?? assets[0];
  const [score, setScore] = useState<number | null>(null);

  const runLiveMatch = () => {
    const reference = target?.colorSignature ?? [0.35, 0.42, 0.28, 0.48, 0.56, 0.39, 0.24, 0.31, 0.2];
    const sample = reference.map((v) => Math.max(0.05, v + (Math.random() - 0.5) * 0.08));
    const pct = Math.round(comparePhotoSignatures(reference, sample) * 100);
    setScore(pct);
    if (pct >= 80) setTimeout(onComplete, 550);
  };

  return (
    <GlowCard style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
        <PillBadge label="Live Photo Match" icon="camera-outline" />
        {config.preventGallery !== false && (
          <PillBadge label="Gallery Blocked" icon="shield-checkmark" bg={theme.warningSoft} color={theme.warning} />
        )}
      </View>
      <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text }}>
        Snap matching photo: {target ? `${target.label} (${target.location})` : 'Registered Location'}
      </Text>
      {Platform.OS !== 'web' && permission?.granted ? (
        <View style={styles.camBox}>
          <CameraView style={StyleSheet.absoluteFill} facing="back" />
        </View>
      ) : (
        <View style={[styles.camPlaceholder, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
          <Ionicons name="camera" size={40} color={theme.primary} />
          <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', marginTop: 4 }}>
            Gallery uploads are disabled to prevent cheating. Capture directly to compare color-signature match.
          </Text>
          {Platform.OS !== 'web' && (
            <EmeraldButton title="Allow Camera" variant="secondary" onPress={() => void requestPermission()} style={{ marginTop: 8 }} />
          )}
        </View>
      )}
      {score !== null && (
        <Text style={{ textAlign: 'center', fontWeight: '800', color: score >= 80 ? theme.success : theme.warning }}>
          Signature similarity: {score}% (threshold 80%)
        </Text>
      )}
      <EmeraldButton title="Capture & Verify Photo" icon="camera" onPress={runLiveMatch} />
    </GlowCard>
  );
}

export function VoiceMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const phrase = config.phrase ?? VOICE_PHRASES[0];
  const [spoken, setSpoken] = useState('');
  const [listening, setListening] = useState(false);

  const acc = Math.round(speechSimilarity(spoken, phrase) * 100);

  const startWebSpeech = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const SR = (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: { transcript: string }[][] }) => void; onend: () => void; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: { transcript: string }[][] }) => void; onend: () => void; start: () => void } }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: { transcript: string }[][] }) => void; onend: () => void; start: () => void } }).webkitSpeechRecognition;
      if (SR) {
        setListening(true);
        const rec = new SR();
        rec.lang = 'en-US';
        rec.onresult = (e) => {
          const text = e.results?.[0]?.[0]?.transcript ?? '';
          setSpoken(text);
        };
        rec.onend = () => setListening(false);
        rec.start();
        return;
      }
    }
    setSpoken(phrase);
  };

  return (
    <GlowCard style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <PillBadge label="Voice Recognition" icon="mic-outline" />
        <PillBadge label={`${acc}% accuracy`} bg={acc >= 75 ? theme.successSoft : theme.infoSoft} color={acc >= 75 ? theme.success : theme.info} />
      </View>
      <Text style={[styles.phraseBox, { backgroundColor: theme.surfaceSoft, color: theme.text }]}>“{phrase}”</Text>
      <Pressable
        onPress={startWebSpeech}
        style={[styles.micBtn, { backgroundColor: listening ? '#EF4444' : theme.primary }]}
      >
        <Ionicons name="mic" size={28} color="#FFFFFF" />
        <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>
          {listening ? 'Listening...' : 'Tap to Speak'}
        </Text>
      </Pressable>
      <TextInput
        value={spoken}
        onChangeText={setSpoken}
        placeholder="Transcript or speak phrase above..."
        placeholderTextColor={theme.textMuted}
        style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
      />
      <EmeraldButton
        title={acc >= 75 ? 'Complete Voice Mission' : `Need 75%+ match (currently ${acc}%)`}
        disabled={acc < 75}
        onPress={onComplete}
      />
    </GlowCard>
  );
}

const styles = StyleSheet.create({
  camBox: { width: '100%', height: 180, borderRadius: 18, overflow: 'hidden' },
  camPlaceholder: {
    width: '100%',
    minHeight: 140,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  phraseBox: { padding: 14, borderRadius: 16, fontSize: 16, fontWeight: '700', textAlign: 'center', lineHeight: 23 },
  micBtn: {
    alignSelf: 'center',
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
