import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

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
        locations={[0, 0.24, 0.56, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {showSparkles && (
        <View pointerEvents="none" style={styles.sparkleLayer}>
          <View style={[styles.sp, { top: 44, left: '16%' }]}>
            <SparkleStar size={12} color={theme.sparkleColor} opacity={0.7} />
          </View>
          <View style={[styles.sp, { top: 78, right: '14%' }]}>
            <SparkleStar size={10} color={theme.sparkleColor} opacity={0.6} />
          </View>
          <View style={[styles.sp, { top: 122, left: '30%' }]}>
            <SparkleStar size={8} color={theme.sparkleColor} opacity={0.55} />
          </View>
          <View style={[styles.sp, { top: 150, right: '26%' }]}>
            <SparkleStar size={14} color={theme.sparkleColor} opacity={0.5} />
          </View>
        </View>
      )}
      {children}
    </View>
  );
}

export { SparkleStar };

const styles = StyleSheet.create({
  root: { flex: 1 },
  sparkleLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
    overflow: 'hidden',
  },
  sp: { position: 'absolute' },
});
