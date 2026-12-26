import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/useAppTheme';
import { t } from '@/services/i18n';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { CARD_SHADOW, RADII } from '@/theme/tokens';

interface TabBarLiteProps {
  state: { index: number; routes: { key: string; name: string }[] };
  emitter: {
    emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
}

const TAB_CONFIG: Record<
  string,
  { icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap; labelKey: 'home' | 'alarm' | 'sleep' | 'relax' | 'hub' }
> = {
  index: { icon: 'home-outline', activeIcon: 'home', labelKey: 'home' },
  alarms: { icon: 'alarm-outline', activeIcon: 'alarm', labelKey: 'alarm' },
  sleep: { icon: 'moon-outline', activeIcon: 'moon', labelKey: 'sleep' },
  relax: { icon: 'musical-notes-outline', activeIcon: 'musical-notes', labelKey: 'relax' },
  hub: { icon: 'grid-outline', activeIcon: 'grid', labelKey: 'hub' },
};

export function FloatingTabBar({ state, emitter, navigateToTab }: TabBarLiteProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const lang = useWakeUpStore((s) => s.settings.language);
  const bottomOffset = Math.max(insets.bottom, Platform.OS === 'web' ? 14 : 10);

  return (
    <View pointerEvents="box-none" style={[styles.outer, { bottom: bottomOffset }]}>
      <View
        style={[
          styles.capsule,
          { backgroundColor: theme.tabBarBg, borderColor: theme.borderSoft },
          CARD_SHADOW(theme.shadowColor, theme.isDark),
        ]}
      >
        {state.routes.map((route, idx) => {
          const isFocused = state.index === idx;
          const cfg = TAB_CONFIG[route.name] ?? {
            icon: 'ellipse-outline' as const,
            activeIcon: 'ellipse' as const,
            labelKey: 'home' as const,
          };
          const label = t(lang, cfg.labelKey);

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          if (isFocused) {
            return (
              <Pressable key={route.key} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: true }}>
                <LinearGradient
                  colors={theme.primaryGradient}
                  start={{ x: 0, y: 0.1 }}
                  end={{ x: 1, y: 0.9 }}
                  style={[styles.activePill, { shadowColor: theme.primaryStrong }]}
                >
                  <Ionicons name={cfg.activeIcon} size={19} color="#FFFFFF" />
                  <Text style={styles.activeLabel} numberOfLines={1}>
                    {label}
                  </Text>
                </LinearGradient>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: false }}
              style={({ pressed }) => [
                styles.inactiveCircle,
                { backgroundColor: theme.tabInactiveBg, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Ionicons name={cfg.icon} size={20} color={theme.tabInactiveIcon} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 440,
    borderRadius: RADII.pill,
    padding: 7,
    borderWidth: 1,
    gap: 6,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: RADII.pill,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 4,
  },
  activeLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  inactiveCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
