import { useColorScheme } from 'react-native';

import { useWakeUpStore } from '@/store/useWakeUpStore';
import { resolveTheme, type ThemePalette } from '@/theme/tokens';

export function useAppTheme(): ThemePalette {
  const sys = useColorScheme();
  const pref = useWakeUpStore((s) => s.settings.themePreference);
  return resolveTheme(pref, sys);
}

export function useFontScale(): number {
  const large = useWakeUpStore((s) => s.settings.largeText);
  return large ? 1.14 : 1;
}
