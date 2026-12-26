import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Line, Stop, Path } from 'react-native-svg';

import { useAppTheme } from '@/hooks/useAppTheme';
import {
  angleDegToMinutes,
  computeSleepDurationMinutes,
  describeArcPath,
  formatDurationShort,
  minutesToAngleDeg,
  polarToCartesian,
} from '@/utils/time';

interface Props {
  bedtimeHour: number;
  bedtimeMinute: number;
  wakeHour: number;
  wakeMinute: number;
  onChangeBedtime: (hour: number, minute: number) => void;
  onChangeWake: (hour: number, minute: number) => void;
  size?: number;
}

export function SleepClockDial({
  bedtimeHour,
  bedtimeMinute,
  wakeHour,
  wakeMinute,
  onChangeBedtime,
  onChangeWake,
  size = 286,
}: Props) {
  const theme = useAppTheme();
  const [dragging, setDragging] = useState<'bed' | 'wake' | null>(null);
  const draggingRef = useRef<'bed' | 'wake' | null>(null);
  const lastMinRef = useRef<number>(-1);

  const cx = size / 2;
  const cy = size / 2;
  const outerRingRadius = size * 0.41;
  const trackWidth = 28;
  const innerFaceRadius = outerRingRadius - 30;

  const bedTotal = bedtimeHour * 60 + bedtimeMinute;
  const wakeTotal = wakeHour * 60 + wakeMinute;
  const bedAngle = minutesToAngleDeg(bedTotal);
  const wakeAngle = minutesToAngleDeg(wakeTotal);

  const bedPos = polarToCartesian(cx, cy, outerRingRadius, bedAngle);
  const wakePos = polarToCartesian(cx, cy, outerRingRadius, wakeAngle);
  const arcPath = describeArcPath(cx, cy, outerRingRadius, bedAngle, wakeAngle);
  const durationMin = computeSleepDurationMinutes(bedtimeHour, bedtimeMinute, wakeHour, wakeMinute);

  const ticks = useMemo(() => {
    return Array.from({ length: 24 }, (_, idx) => {
      const ang = (idx / 24) * 360 - 90;
      const isMajor = idx % 6 === 0;
      const isMid = idx % 2 === 0;
      const r1 = innerFaceRadius - (isMajor ? 10 : isMid ? 6 : 4);
      const r2 = innerFaceRadius;
      return {
        idx,
        p1: polarToCartesian(cx, cy, r1, ang),
        p2: polarToCartesian(cx, cy, r2, ang),
        major: isMajor,
      };
    });
  }, [cx, cy, innerFaceRadius]);

  const handleTouch = (lx: number, ly: number, isStart: boolean) => {
    if (isStart) {
      const dBed = Math.hypot(lx - bedPos.x, ly - bedPos.y);
      const dWake = Math.hypot(lx - wakePos.x, ly - wakePos.y);
      const pick = dBed <= dWake ? 'bed' : 'wake';
      draggingRef.current = pick;
      setDragging(pick);
    }
    const mode = draggingRef.current;
    if (!mode) return;
    const deg = (Math.atan2(ly - cy, lx - cx) * 180) / Math.PI;
    const snapped = angleDegToMinutes(deg, 5);
    if (snapped === lastMinRef.current) return;
    lastMinRef.current = snapped;
    const h = Math.floor(snapped / 60);
    const m = snapped % 60;
    if (Platform.OS !== 'web' && snapped % 15 === 0) {
      void Haptics.selectionAsync().catch(() => undefined);
    }
    if (mode === 'bed') {
      onChangeBedtime(h, m);
    } else {
      onChangeWake(h, m);
    }
  };

  // Mid-arc sparkle positions
  let sweep = wakeAngle - bedAngle;
  if (sweep <= 0) sweep += 360;
  const sparkle1 = polarToCartesian(cx, cy, outerRingRadius, bedAngle + sweep * 0.32);
  const sparkle2 = polarToCartesian(cx, cy, outerRingRadius + 4, bedAngle + sweep * 0.62);

  return (
    <View
      style={[styles.container, { width: size, height: size }]}
      accessibilityLabel={`Sleep duration dial: ${formatDurationShort(durationMin)}. Drag handles to adjust bedtime and wake time.`}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(evt) => {
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY, true);
      }}
      onResponderMove={(evt) => {
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY, false);
      }}
      onResponderRelease={() => {
        draggingRef.current = null;
        setDragging(null);
      }}
      onResponderTerminate={() => {
        draggingRef.current = null;
        setDragging(null);
      }}
    >
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id="dialArc" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={theme.dialArcGradient[0]} />
            <Stop offset="100%" stopColor={theme.dialArcGradient[1]} />
          </SvgGradient>
        </Defs>

        {/* Outer soft ring base */}
        <Circle
          cx={cx}
          cy={cy}
          r={outerRingRadius}
          stroke={theme.isDark ? theme.surfaceSoft : '#EFF4F1'}
          strokeWidth={trackWidth}
          fill="none"
        />

        {/* Inner luminous clock face */}
        <Circle
          cx={cx}
          cy={cy}
          r={outerRingRadius - trackWidth / 2 - 2}
          fill={theme.surface}
        />

        {/* Clock ticks */}
        {ticks.map((t) => (
          <Line
            key={t.idx}
            x1={t.p1.x}
            y1={t.p1.y}
            x2={t.p2.x}
            y2={t.p2.y}
            stroke={t.major ? theme.textSecondary : theme.border}
            strokeWidth={t.major ? 2.2 : 1.4}
            strokeLinecap="round"
          />
        ))}

        {/* Active emerald-mint sleep duration arc */}
        <Path
          d={arcPath}
          stroke="url(#dialArc)"
          strokeWidth={trackWidth}
          strokeLinecap="round"
          fill="none"
        />

        {/* Tiny luminous dots inside arc */}
        <Circle cx={sparkle1.x} cy={sparkle1.y} r={2.8} fill="#FFFFFF" opacity={0.85} />
        <Circle cx={sparkle2.x} cy={sparkle2.y} r={2} fill="#FFFFFF" opacity={0.75} />
      </Svg>

      {/* Center Readout */}
      <View pointerEvents="none" style={styles.centerText}>
        <Text style={[styles.caption, { color: theme.textMuted }]}>Sleep duration</Text>
        <Text style={[styles.duration, { color: theme.text }]}>{formatDurationShort(durationMin)}</Text>
        <View style={styles.iconRow}>
          <Ionicons name="flash" size={14} color={theme.textMuted} />
          <Ionicons name="radio-outline" size={14} color={theme.textMuted} />
        </View>
      </View>

      {/* Bedtime Handle */}
      <View
        pointerEvents="none"
        style={[
          styles.handle,
          {
            left: bedPos.x - 18,
            top: bedPos.y - 18,
            backgroundColor: theme.surface,
            borderColor: dragging === 'bed' ? theme.primary : theme.borderSoft,
            transform: [{ scale: dragging === 'bed' ? 1.12 : 1 }],
            shadowColor: theme.shadowColor,
          },
        ]}
      >
        <Ionicons name="moon" size={16} color={theme.primary} />
      </View>

      {/* Wake Handle */}
      <View
        pointerEvents="none"
        style={[
          styles.handle,
          {
            left: wakePos.x - 18,
            top: wakePos.y - 18,
            backgroundColor: theme.surface,
            borderColor: dragging === 'wake' ? theme.primary : theme.borderSoft,
            transform: [{ scale: dragging === 'wake' ? 1.12 : 1 }],
            shadowColor: theme.shadowColor,
          },
        ]}
      >
        <Ionicons name="alarm" size={17} color={theme.primary} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    // @ts-expect-error web touchAction prevents scroll hijacking while dragging the dial
    touchAction: 'none',
    userSelect: 'none',
  },
  centerText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  caption: {
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  duration: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  handle: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
});
