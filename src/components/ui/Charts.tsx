import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg';

import { useAppTheme } from '@/hooks/useAppTheme';
import type { SleepEntry } from '@/types/models';

export function ProgressRing({
  size = 96,
  strokeWidth = 9,
  progress,
  label,
  sublabel,
  color,
}: {
  size?: number;
  strokeWidth?: number;
  progress: number; // 0..1
  label: string;
  sublabel?: string;
  color?: string;
}) {
  const theme = useAppTheme();
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, progress));
  const offset = circ * (1 - clamped);
  const stroke = color ?? theme.primary;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={theme.surfaceSoft}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontSize: size * 0.21, fontWeight: '800', color: theme.text, fontVariant: ['tabular-nums'] }}>
          {label}
        </Text>
        {sublabel ? (
          <Text style={{ fontSize: 10, fontWeight: '600', color: theme.textMuted }}>{sublabel}</Text>
        ) : null}
      </View>
    </View>
  );
}

export function HorizontalBar({ progress, color, height = 8 }: { progress: number; color?: string; height?: number }) {
  const theme = useAppTheme();
  const pct = Math.max(0, Math.min(100, progress * 100));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: theme.surfaceSoft, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height / 2, backgroundColor: color ?? theme.primary }} />
    </View>
  );
}

export function WeeklySleepBarChart({
  data,
  targetHours = 7.5,
  height = 176,
}: {
  data: { label: string; hours: number; quality: number }[];
  targetHours?: number;
  height?: number;
}) {
  const theme = useAppTheme();
  const width = 320;
  const padTop = 18;
  const padBottom = 26;
  const maxVal = Math.max(9.5, targetHours + 1.5, ...data.map((d) => d.hours));
  const chartH = height - padTop - padBottom;
  const slotW = width / Math.max(1, data.length);
  const barW = Math.min(26, slotW * 0.56);
  const targetY = padTop + chartH - (targetHours / maxVal) * chartH;

  return (
    <View style={{ width: '100%', alignItems: 'center' }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <SvgGradient id="barGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={theme.primaryGradient[0]} />
            <Stop offset="100%" stopColor={theme.primaryStrong} />
          </SvgGradient>
        </Defs>
        <Line
          x1={0}
          y1={targetY}
          x2={width}
          y2={targetY}
          stroke={theme.primary}
          strokeWidth={1.3}
          strokeDasharray="5 5"
          opacity={0.7}
        />
        {data.map((item, i) => {
          const h = Math.max(6, (item.hours / maxVal) * chartH);
          const x = i * slotW + (slotW - barW) / 2;
          const y = padTop + chartH - h;
          const met = item.hours >= targetHours - 0.25;
          return (
            <Rect
              key={`${item.label}_${i}`}
              x={x}
              y={y}
              width={barW}
              height={h}
              rx={barW / 2}
              fill={met ? 'url(#barGrad)' : theme.accent}
              opacity={met ? 1 : 0.65}
            />
          );
        })}
      </Svg>
      <View style={styles.barLabelRow}>
        {data.map((item, i) => (
          <View key={`lbl_${i}`} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>{item.hours.toFixed(1)}h</Text>
            <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function TrendLineChart({
  values,
  labels,
  color,
  height = 140,
}: {
  values: number[];
  labels: string[];
  color?: string;
  height?: number;
}) {
  const theme = useAppTheme();
  const c = color ?? theme.primary;
  if (!values.length) return null;
  const w = 320;
  const pad = 18;
  const min = Math.min(...values) * 0.9;
  const max = Math.max(...values, min + 1) * 1.05;
  const pts = values.map((v, i) => {
    const x = values.length === 1 ? w / 2 : pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / (max - min)) * (height - pad * 2);
    return { x, y, v };
  });
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = `${d} L ${pts[pts.length - 1].x.toFixed(1)} ${height - pad} L ${pts[0].x.toFixed(1)} ${height - pad} Z`;

  return (
    <View style={{ width: '100%' }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${w} ${height}`}>
        <Defs>
          <SvgGradient id="trendFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={c} stopOpacity={0.28} />
            <Stop offset="100%" stopColor={c} stopOpacity={0} />
          </SvgGradient>
        </Defs>
        <Path d={area} fill="url(#trendFill)" />
        <Path d={d} stroke={c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {pts.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={4.5} fill={theme.surface} stroke={c} strokeWidth={2.5} />
        ))}
      </Svg>
      <View style={styles.barLabelRow}>
        {labels.map((l, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: theme.textMuted, fontWeight: '600' }}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function CalendarHeatmap({ entries, targetMinutes }: { entries: SleepEntry[]; targetMinutes: number }) {
  const theme = useAppTheme();
  const recent = [...entries].slice(-28);
  return (
    <View style={styles.heatmapGrid}>
      {recent.map((e) => {
        const ratio = e.durationMinutes / Math.max(1, targetMinutes);
        const bg =
          ratio >= 0.98
            ? theme.primary
            : ratio >= 0.88
              ? theme.primaryGradient[0]
              : ratio >= 0.78
                ? theme.warning
                : theme.dangerSoft;
        return (
          <View key={e.id} style={[styles.heatCell, { backgroundColor: bg }]}>
            <Text style={{ fontSize: 9, fontWeight: '700', color: ratio >= 0.88 ? '#0B2315' : theme.text }}>
              {e.date.slice(8)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barLabelRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 4,
    paddingHorizontal: 6,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heatCell: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
