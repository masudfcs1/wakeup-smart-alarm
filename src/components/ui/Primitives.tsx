import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { CARD_SHADOW, RADII } from '@/theme/tokens';

export function AppHeader({
  title,
  onBack,
  rightIcon = 'settings-outline',
  onRightPress,
  leftIcon = 'chevron-back',
  hideLeft = false,
  hideRight = false,
}: {
  title: string;
  onBack?: () => void;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightPress?: () => void;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  hideLeft?: boolean;
  hideRight?: boolean;
}) {
  const theme = useAppTheme();
  return (
    <View style={styles.header}>
      {hideLeft ? (
        <View style={styles.headerCircleSpacer} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          style={({ pressed }) => [
            styles.headerCircle,
            { backgroundColor: theme.surface, opacity: pressed ? 0.78 : 1 },
            CARD_SHADOW(theme.shadowColor, theme.isDark),
          ]}
        >
          <Ionicons name={leftIcon} size={21} color={theme.text} />
        </Pressable>
      )}
      <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
        {title}
      </Text>
      {hideRight ? (
        <View style={styles.headerCircleSpacer} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Action"
          onPress={onRightPress}
          style={({ pressed }) => [
            styles.headerCircle,
            { backgroundColor: theme.surface, opacity: pressed ? 0.78 : 1 },
            CARD_SHADOW(theme.shadowColor, theme.isDark),
          ]}
        >
          <Ionicons name={rightIcon} size={20} color={theme.text} />
        </Pressable>
      )}
    </View>
  );
}

export function GlowCard({
  children,
  style,
  padded = true,
  onPress,
}: {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  padded?: boolean;
  onPress?: () => void;
}) {
  const theme = useAppTheme();
  const baseStyle: ViewStyle = {
    backgroundColor: theme.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: theme.borderSoft,
    padding: padded ? 16 : 0,
    ...CARD_SHADOW(theme.shadowColor, theme.isDark),
  };
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [baseStyle, style, { transform: [{ scale: pressed ? 0.985 : 1 }] }]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[baseStyle, style]}>{children}</View>;
}

export function GlowToggle({
  value,
  onValueChange,
  accessibilityLabel,
}: {
  value: boolean;
  onValueChange: (next: boolean) => void;
  accessibilityLabel?: string;
}) {
  const theme = useAppTheme();
  const offset = useSharedValue(value ? 22 : 2);

  useEffect(() => {
    offset.value = withSpring(value ? 22 : 2, { damping: 16, stiffness: 200 });
  }, [value, offset]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }));

  const handlePress = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    onValueChange(!value);
  };

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      onPress={handlePress}
      style={styles.toggleWrap}
    >
      {value ? (
        <LinearGradient
          colors={theme.primaryGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.toggleTrack, { shadowColor: theme.primary, shadowOpacity: 0.35, shadowRadius: 8 }]}
        >
          <Animated.View style={[styles.toggleThumb, thumbStyle]} />
        </LinearGradient>
      ) : (
        <View style={[styles.toggleTrack, { backgroundColor: theme.toggleTrackOff }]}>
          <Animated.View style={[styles.toggleThumb, thumbStyle, { backgroundColor: '#FFFFFF' }]} />
        </View>
      )}
    </Pressable>
  );
}

export function EmeraldButton({
  title,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const theme = useAppTheme();
  const onTap = () => {
    if (disabled) return;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    onPress();
  };

  if (variant === 'primary') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        disabled={disabled}
        onPress={onTap}
        style={({ pressed }) => [
          styles.ctaShadow,
          { shadowColor: theme.primary, opacity: disabled ? 0.55 : pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
          style,
        ]}
      >
        <LinearGradient
          colors={theme.primaryGradient}
          start={{ x: 0, y: 0.2 }}
          end={{ x: 1, y: 0.8 }}
          style={styles.ctaGradient}
        >
          <View style={[styles.btnDot, { top: 10, left: '18%' }]} />
          <View style={[styles.btnDot, { bottom: 10, right: '20%' }]} />
          {icon && <Ionicons name={icon} size={19} color="#FFFFFF" />}
          <Text style={styles.ctaText}>{title}</Text>
        </LinearGradient>
      </Pressable>
    );
  }

  const bg =
    variant === 'danger'
      ? theme.dangerSoft
      : variant === 'ghost'
        ? 'transparent'
        : theme.surfaceSoft;
  const fg =
    variant === 'danger'
      ? theme.danger
      : variant === 'ghost'
        ? theme.primaryStrong
        : theme.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onTap}
      style={({ pressed }) => [
        styles.altBtn,
        {
          backgroundColor: bg,
          borderColor: variant === 'ghost' ? 'transparent' : theme.border,
          opacity: disabled ? 0.55 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={fg} />}
      <Text style={[styles.altBtnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}) {
  const theme = useAppTheme();
  return (
    <View style={[styles.secRow, style]}>
      <Text style={[styles.secTitle, { color: theme.text }]}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={[styles.secAction, { color: theme.textMuted }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function PillBadge({
  label,
  color,
  bg,
  icon,
}: {
  label: string;
  color?: string;
  bg?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const theme = useAppTheme();
  return (
    <View style={[styles.pill, { backgroundColor: bg ?? theme.primarySoft }]}>
      {icon && <Ionicons name={icon} size={12} color={color ?? theme.primaryStrong} />}
      <Text style={[styles.pillText, { color: color ?? theme.primaryStrong }]}>{label}</Text>
    </View>
  );
}

export function MetricTile({
  label,
  value,
  sub,
  icon,
  tint,
  onPress,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint?: string;
  onPress?: () => void;
}) {
  const theme = useAppTheme();
  const c = tint ?? theme.primary;
  return (
    <GlowCard onPress={onPress} style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: `${c}20` }]}>
        <Ionicons name={icon} size={18} color={c} />
      </View>
      <Text style={[styles.metricValue, { color: theme.text }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
        {label}
      </Text>
      {sub ? (
        <Text style={[styles.metricSub, { color: c }]} numberOfLines={1}>
          {sub}
        </Text>
      ) : null}
    </GlowCard>
  );
}

export function EmptyState({
  emoji,
  title,
  message,
  ctaLabel,
  onCta,
}: {
  emoji: string;
  title: string;
  message: string;
  ctaLabel?: string;
  onCta?: () => void;
}) {
  const theme = useAppTheme();
  return (
    <GlowCard style={styles.emptyCard}>
      <Text style={{ fontSize: 40, marginBottom: 8 }}>{emoji}</Text>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.emptyMsg, { color: theme.textMuted }]}>{message}</Text>
      {ctaLabel && onCta ? (
        <EmeraldButton title={ctaLabel} onPress={onCta} style={{ marginTop: 14, alignSelf: 'stretch' }} />
      ) : null}
    </GlowCard>
  );
}

export function SkeletonBlock({ height = 70, radius = 20 }: { height?: number; radius?: number }) {
  const theme = useAppTheme();
  const op = useSharedValue(0.45);
  useEffect(() => {
    op.value = withRepeat(withSequence(withTiming(0.85, { duration: 700 }), withTiming(0.45, { duration: 700 })), -1, false);
  }, [op]);
  const s = useAnimatedStyle(() => ({ opacity: op.value }));
  return (
    <Animated.View
      style={[
        { height, borderRadius: radius, backgroundColor: theme.surfaceSoft, marginBottom: 12 },
        s,
      ]}
    />
  );
}

export function ToastOverlay() {
  const theme = useAppTheme();
  const toasts = useWakeUpStore((s) => s.toasts);
  const dismiss = useWakeUpStore((s) => s.dismissToast);
  if (!toasts.length) return null;

  return (
    <View pointerEvents="box-none" style={styles.toastContainer}>
      {toasts.map((t) => {
        const bg =
          t.tone === 'success'
            ? theme.primaryStrong
            : t.tone === 'error'
              ? theme.danger
              : t.tone === 'warning'
                ? theme.warning
                : '#102018';
        return (
          <Pressable
            key={t.id}
            onPress={() => dismiss(t.id)}
            style={[styles.toastPill, { backgroundColor: bg }]}
          >
            <Text style={styles.toastText}>{t.text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const CONFETTI_COLORS = ['#567241', '#173A29', '#D3E2B3', '#C97B27', '#4E7A82', '#E0B96B'];

function ConfettiPiece({ index }: { index: number }) {
  const y = useSharedValue(-20);
  const rot = useSharedValue(0);
  const op = useSharedValue(1);
  const leftPct = (index * 17) % 96;
  const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];

  useEffect(() => {
    const delay = (index % 8) * 60;
    y.value = withDelay(delay, withTiming(520, { duration: 1500 + (index % 5) * 180, easing: Easing.out(Easing.quad) }));
    rot.value = withDelay(delay, withTiming(index % 2 === 0 ? 540 : -480, { duration: 1600 }));
    op.value = withDelay(delay + 900, withTiming(0, { duration: 600 }));
  }, [index, y, rot, op]);

  const style = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [{ translateY: y.value }, { rotate: `${rot.value}deg` }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: `${leftPct}%`,
          width: index % 3 === 0 ? 11 : 8,
          height: index % 2 === 0 ? 11 : 16,
          borderRadius: 3,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

export function ConfettiCelebration({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: 24 }, (_, i) => (
        <ConfettiPiece key={i} index={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCircleSpacer: { width: 44, height: 44 },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  toggleWrap: { justifyContent: 'center' },
  toggleTrack: {
    width: 50,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 3 },
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 3,
    elevation: 2,
  },
  ctaShadow: {
    borderRadius: RADII.pill,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 6,
  },
  ctaGradient: {
    height: 56,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  btnDot: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  altBtn: {
    height: 48,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    borderWidth: 1,
  },
  altBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  secRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 4,
  },
  secTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  secAction: {
    fontSize: 13,
    fontWeight: '600',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricCard: {
    flex: 1,
    minWidth: 135,
    padding: 14,
  },
  metricIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  metricSub: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 24,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptyMsg: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  toastContainer: {
    position: 'absolute',
    top: 56,
    left: 20,
    right: 20,
    zIndex: 999,
    alignItems: 'center',
    gap: 8,
  },
  toastPill: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADII.pill,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
