import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { useAppTheme } from '@/hooks/useAppTheme';

function SparkleStar({ size, color, opacity = 0.75 }: { size: number; color: string; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ opacity }}>
      <Path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" fill={color} />
    </Svg>
  );
}

interface Props {
  children: React.ReactNode;
  style?: ViewStyle;
  showSparkles?: boolean;
  overrideGradient?: [string, string, string, string];
}

export function LuminousBackground({ children, style, showSparkles = true, overrideGradient }: Props) {
  const theme = useAppTheme();
  const colors = overrideGradient ?? theme.bgGradient;

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }, style]}>
      <LinearGradient
        colors={colors}
        locations={[0, 0.28, 0.62, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {showSparkles && (
        <View pointerEvents="none" style={styles.organicLayer}>
          {/* Calm sweeping botanical shapes matching the editorial sage wellness look */}
          <Svg width="100%" height="100%" viewBox="0 0 420 340" preserveAspectRatio="xMidYMin slice">
            <Ellipse cx="48" cy="36" rx="148" ry="112" fill={theme.blobColor} opacity={theme.isDark ? 0.22 : 0.34} />
            <Circle cx="386" cy="118" r="126" fill={theme.blobWarmColor} opacity={theme.isDark ? 0.16 : 0.55} />
            <Path
              d="M -20 260 Q 110 190 220 250 T 450 220"
              fill="none"
              stroke={theme.blobColor}
              strokeWidth="1.5"
              opacity={theme.isDark ? 0.25 : 0.45}
            />
            <Circle cx="94" cy="96" r="4" fill={theme.sparkleColor} opacity={0.8} />
            <Circle cx="330" cy="64" r="3" fill={theme.sparkleColor} opacity={0.75} />
          </Svg>
        </View>
      )}
      {children}
    </View>
  );
}

export { SparkleStar };

const styles = StyleSheet.create({
  root: { flex: 1 },
  organicLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 340,
    overflow: 'hidden',
  },
});
