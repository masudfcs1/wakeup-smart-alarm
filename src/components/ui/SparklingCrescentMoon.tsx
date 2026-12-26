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
  const twinkle = useSharedValue(0.8);

  useEffect(() => {
    if (reducedMotion) return;
    floatY.value = withRepeat(
      withSequence(
        withTiming(-7, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2800, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    twinkle.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.45, { duration: 1900, easing: Easing.inOut(Easing.quad) })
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
              <Stop offset="0%" stopColor={theme.moonGradient[1]} stopOpacity={theme.isDark ? 0.35 : 0.25} />
              <Stop offset="100%" stopColor={theme.moonGradient[1]} stopOpacity={0} />
            </RadialGradient>
            <SvgGradient id="moonFill" x1="15%" y1="10%" x2="85%" y2="90%">
              <Stop offset="0%" stopColor={theme.moonGradient[0]} />
              <Stop offset="52%" stopColor={theme.moonGradient[1]} />
              <Stop offset="100%" stopColor={theme.moonGradient[2]} />
            </SvgGradient>
          </Defs>
          <Circle cx="100" cy="100" r="92" fill="url(#moonHalo)" />
          <Path
            d="M 106 24 C 57 26 24 68 30 116 C 36 160 76 188 122 178 C 146 173 166 158 176 138 C 142 150 100 132 88 94 C 80 69 88 42 106 24 Z"
            fill="url(#moonFill)"
          />
          {/* Subtle inner sparkles */}
          <Path d="M62 86 L65 93 L72 96 L65 99 L62 106 L59 99 L52 96 L59 93 Z" fill="#FFFFFF" opacity={0.85} />
          <Circle cx="52" cy="128" r="2.6" fill="#FFFFFF" opacity={0.75} />
          <Circle cx="118" cy="156" r="2.2" fill="#FFFFFF" opacity={0.7} />
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sparkleStyle]}>
        <View style={{ position: 'absolute', top: 18, right: 26 }}>
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" fill={theme.sparkleColor} />
          </Svg>
        </View>
        <View style={{ position: 'absolute', top: 64, right: 44 }}>
          <Svg width={12} height={12} viewBox="0 0 24 24">
            <Path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" fill={theme.sparkleColor} />
          </Svg>
        </View>
        <View style={{ position: 'absolute', bottom: 44, left: 16 }}>
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" fill={theme.sparkleColor} />
          </Svg>
        </View>
        <View style={{ position: 'absolute', top: 38, left: 26 }}>
          <Svg width={10} height={10} viewBox="0 0 24 24">
            <Path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5Z" fill={theme.sparkleColor} />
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
