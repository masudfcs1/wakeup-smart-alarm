import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';

export function SparklingCrescentMoon({ size = 186 }: { size?: number }) {
  const theme = useAppTheme();
  const reducedMotion = useWakeUpStore((s) => s.settings.reducedMotion);
  const floatY = useSharedValue(0);
  const twinkle = useSharedValue(0.82);

  useEffect(() => {
    if (reducedMotion) return;
    floatY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    twinkle.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.5, { duration: 2200, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      false
    );
  }, [reducedMotion, floatY, twinkle]);

  const moonStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: twinkle.value,
  }));

  return (
    <View style={[styles.wrap, { width: size + 40, height: size + 24 }]}>
      <Animated.View style={[styles.moonBox, moonStyle]}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={theme.surfaceMatcha} stopOpacity={theme.isDark ? 0.3 : 0.65} />
              <Stop offset="100%" stopColor={theme.surfaceMatcha} stopOpacity={0} />
            </RadialGradient>
            <SvgGradient id="moonFill" x1="12%" y1="10%" x2="88%" y2="90%">
              <Stop offset="0%" stopColor={theme.moonGradient[0]} />
              <Stop offset="52%" stopColor={theme.moonGradient[1]} />
              <Stop offset="100%" stopColor={theme.moonGradient[2]} />
            </SvgGradient>
          </Defs>
          <Circle cx="100" cy="100" r="92" fill="url(#moonHalo)" />
          <Circle cx="100" cy="100" r="76" fill="none" stroke={theme.blobColor} strokeWidth="1.4" strokeDasharray="6 9" opacity={0.65} />
          <Path
            d="M 106 24 C 57 26 24 68 30 116 C 36 160 76 188 122 178 C 146 173 166 158 176 138 C 142 150 100 132 88 94 C 80 69 88 42 106 24 Z"
            fill="url(#moonFill)"
          />
          <Circle cx="128" cy="82" r="10" fill={theme.warning} opacity={0.85} />
          <Circle cx="52" cy="128" r="2.6" fill="#FFFFFF" opacity={0.8} />
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sparkleStyle]}>
        <View style={{ position: 'absolute', top: 20, right: 26 }}>
          <Svg width={15} height={15} viewBox="0 0 24 24">
            <Path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" fill={theme.primary} opacity={0.55} />
          </Svg>
        </View>
        <View style={{ position: 'absolute', bottom: 44, left: 18 }}>
          <Svg width={12} height={12} viewBox="0 0 24 24">
            <Path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" fill={theme.primary} opacity={0.42} />
          </Svg>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  moonBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
