export type ThemeId = 'mint' | 'navy' | 'midnight' | 'sunrise' | 'ocean' | 'amber';
export type ThemePreference = 'system' | 'light' | 'dark' | ThemeId;

export interface ThemePalette {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  unlockXp: number;
  isPremium: boolean;
  // Core canvas & surfaces
  bg: string;
  bgGradient: [string, string, string, string];
  surface: string;
  surfaceElevated: string;
  surfaceSoft: string;
  surfaceGlass: string;
  border: string;
  borderSoft: string;
  // Text
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  // Brand / primary accent
  primary: string;
  primaryStrong: string;
  primarySoft: string;
  primaryGradient: [string, string, string];
  moonGradient: [string, string, string];
  dialArcGradient: [string, string];
  // Semantic
  accent: string;
  accentSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  success: string;
  successSoft: string;
  // Chrome
  tabBarBg: string;
  tabInactiveBg: string;
  tabInactiveIcon: string;
  toggleTrackOff: string;
  shadowColor: string;
  sparkleColor: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  mint: {
    id: 'mint',
    name: 'Luminous Mint',
    tagline: 'Signature airy emerald & morning dew',
    isDark: false,
    unlockXp: 0,
    isPremium: false,
    bg: '#F7FBF8',
    bgGradient: ['#B7F4CC', '#DCFCE7', '#F2FAF5', '#F8FCFA'],
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#EEF8F1',
    surfaceGlass: 'rgba(255,255,255,0.78)',
    border: '#DCEFE3',
    borderSoft: '#EAF4EE',
    text: '#102018',
    textSecondary: '#486054',
    textMuted: '#7B8F84',
    textInverse: '#FFFFFF',
    primary: '#24CF6C',
    primaryStrong: '#13B457',
    primarySoft: '#E3FBEA',
    primaryGradient: ['#74EC9F', '#2AD870', '#16BE5D'],
    moonGradient: ['#C9FCE0', '#73EC9F', '#4AD985'],
    dialArcGradient: ['#A7F5C4', '#22CC6A'],
    accent: '#41B8F5',
    accentSoft: '#E6F5FE',
    warning: '#F59E0B',
    warningSoft: '#FEF3C7',
    danger: '#EF4444',
    dangerSoft: '#FEE2E2',
    info: '#3B82F6',
    infoSoft: '#DBEAFE',
    success: '#16A34A',
    successSoft: '#DCFCE7',
    tabBarBg: 'rgba(255,255,255,0.94)',
    tabInactiveBg: '#F1F8F3',
    tabInactiveIcon: '#1E2F26',
    toggleTrackOff: '#DCE7E0',
    shadowColor: '#199E52',
    sparkleColor: '#FFFFFF',
  },
  navy: {
    id: 'navy',
    name: 'Deep Navy',
    tagline: 'Calm midnight sky & soft electric blue',
    isDark: true,
    unlockXp: 0,
    isPremium: false,
    bg: '#081226',
    bgGradient: ['#0D2148', '#0A1935', '#081226', '#060E1E'],
    surface: '#11213E',
    surfaceElevated: '#172B4F',
    surfaceSoft: '#16294B',
    surfaceGlass: 'rgba(20,38,71,0.82)',
    border: '#223A65',
    borderSoft: '#1B2F54',
    text: '#F1F6FF',
    textSecondary: '#B3C6E7',
    textMuted: '#7890B9',
    textInverse: '#081226',
    primary: '#4CC9F0',
    primaryStrong: '#2FA7D6',
    primarySoft: '#133154',
    primaryGradient: ['#72EFDD', '#4CC9F0', '#3A86FF'],
    moonGradient: ['#C9F2FF', '#72DDF7', '#3A86FF'],
    dialArcGradient: ['#72EFDD', '#3A86FF'],
    accent: '#FF9F43',
    accentSoft: '#35261A',
    warning: '#FBBF24',
    warningSoft: '#352A14',
    danger: '#F87171',
    dangerSoft: '#3A1D24',
    info: '#60A5FA',
    infoSoft: '#192F54',
    success: '#34D399',
    successSoft: '#12332A',
    tabBarBg: 'rgba(17,33,62,0.95)',
    tabInactiveBg: '#192D51',
    tabInactiveIcon: '#C4D7F5',
    toggleTrackOff: '#23385D',
    shadowColor: '#000000',
    sparkleColor: '#E0F7FF',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Purple',
    tagline: 'Dreamy twilight indigo & lavender glow',
    isDark: true,
    unlockXp: 250,
    isPremium: false,
    bg: '#100B22',
    bgGradient: ['#2B1854', '#1A1138', '#100B22', '#0B0718'],
    surface: '#1D1539',
    surfaceElevated: '#261C49',
    surfaceSoft: '#221843',
    surfaceGlass: 'rgba(34,24,67,0.84)',
    border: '#362966',
    borderSoft: '#2B2054',
    text: '#F7F3FF',
    textSecondary: '#C8BBE9',
    textMuted: '#8F7EBC',
    textInverse: '#100B22',
    primary: '#A78BFA',
    primaryStrong: '#7C3AED',
    primarySoft: '#2A1D56',
    primaryGradient: ['#C4B5FD', '#9366FA', '#6D28D9'],
    moonGradient: ['#EDE9FE', '#C4B5FD', '#8B5CF6'],
    dialArcGradient: ['#F472B6', '#8B5CF6'],
    accent: '#FBBF24',
    accentSoft: '#382B19',
    warning: '#FBBF24',
    warningSoft: '#382B19',
    danger: '#FB7185',
    dangerSoft: '#3E1A2A',
    info: '#7DD3FC',
    infoSoft: '#19324B',
    success: '#34D399',
    successSoft: '#16352E',
    tabBarBg: 'rgba(29,21,57,0.95)',
    tabInactiveBg: '#271D4B',
    tabInactiveIcon: '#DDD6FE',
    toggleTrackOff: '#362A60',
    shadowColor: '#090414',
    sparkleColor: '#F5F3FF',
  },
  sunrise: {
    id: 'sunrise',
    name: 'Sunrise Glow',
    tagline: 'Radiant sunrise orange & warm golden dawn',
    isDark: false,
    unlockXp: 500,
    isPremium: false,
    bg: '#FFF9F4',
    bgGradient: ['#FFD5B0', '#FFEAD4', '#FFF6ED', '#FFFBF7'],
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#FFF2E6',
    surfaceGlass: 'rgba(255,255,255,0.82)',
    border: '#F4DFCE',
    borderSoft: '#FAEDE2',
    text: '#261810',
    textSecondary: '#6E4E3A',
    textMuted: '#9B7C68',
    textInverse: '#FFFFFF',
    primary: '#FF7A2F',
    primaryStrong: '#E65C14',
    primarySoft: '#FFF0E3',
    primaryGradient: ['#FFC45A', '#FF8A38', '#F25C19'],
    moonGradient: ['#FFF0B8', '#FFBE5C', '#FF7B2E'],
    dialArcGradient: ['#FCD34D', '#F97316'],
    accent: '#22C55E',
    accentSoft: '#E5F9EC',
    warning: '#EAB308',
    warningSoft: '#FEF9C3',
    danger: '#E11D48',
    dangerSoft: '#FFE4E6',
    info: '#3B82F6',
    infoSoft: '#DBEAFE',
    success: '#16A34A',
    successSoft: '#DCFCE7',
    tabBarBg: 'rgba(255,255,255,0.94)',
    tabInactiveBg: '#FFF3E8',
    tabInactiveIcon: '#3C2518',
    toggleTrackOff: '#EBDDD0',
    shadowColor: '#D9641B',
    sparkleColor: '#FFFFFF',
  },
  ocean: {
    id: 'ocean',
    name: 'Soft Ocean',
    tagline: 'Breezy coastal sky & tranquil azure',
    isDark: false,
    unlockXp: 750,
    isPremium: true,
    bg: '#F4FAFE',
    bgGradient: ['#B8E6FF', '#DDF3FF', '#F0F9FF', '#F7FCFF'],
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#EBF6FC',
    surfaceGlass: 'rgba(255,255,255,0.8)',
    border: '#D3E8F6',
    borderSoft: '#E6F2FA',
    text: '#0F2233',
    textSecondary: '#41617D',
    textMuted: '#728FA8',
    textInverse: '#FFFFFF',
    primary: '#1E9CEB',
    primaryStrong: '#0C7DC7',
    primarySoft: '#E0F2FE',
    primaryGradient: ['#6EE7F9', '#25AEF2', '#0E84D4'],
    moonGradient: ['#CFFAFE', '#67E8F9', '#22A8F0'],
    dialArcGradient: ['#7DD3FC', '#0284C7'],
    accent: '#22C55E',
    accentSoft: '#DCFCE7',
    warning: '#F59E0B',
    warningSoft: '#FEF3C7',
    danger: '#EF4444',
    dangerSoft: '#FEE2E2',
    info: '#2563EB',
    infoSoft: '#DBEAFE',
    success: '#059669',
    successSoft: '#D1FAE5',
    tabBarBg: 'rgba(255,255,255,0.94)',
    tabInactiveBg: '#EDF7FD',
    tabInactiveIcon: '#17344E',
    toggleTrackOff: '#D3E3EE',
    shadowColor: '#0E7BC4',
    sparkleColor: '#FFFFFF',
  },
  amber: {
    id: 'amber',
    name: 'Golden Honey',
    tagline: 'Warm sunshine yellow & morning energy',
    isDark: false,
    unlockXp: 1200,
    isPremium: true,
    bg: '#FFFCF2',
    bgGradient: ['#FFEBA1', '#FFF5CC', '#FFFBF0', '#FFFEFA'],
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#FFF7DB',
    surfaceGlass: 'rgba(255,255,255,0.82)',
    border: '#F3E5B5',
    borderSoft: '#F9F1D5',
    text: '#29210A',
    textSecondary: '#6C5926',
    textMuted: '#998755',
    textInverse: '#FFFFFF',
    primary: '#F59E0B',
    primaryStrong: '#D97706',
    primarySoft: '#FEF3C7',
    primaryGradient: ['#FDE047', '#FBBF24', '#F59E0B'],
    moonGradient: ['#FEF9C3', '#FDE047', '#F59E0B'],
    dialArcGradient: ['#FDE047', '#D97706'],
    accent: '#10B981',
    accentSoft: '#D1FAE5',
    warning: '#D97706',
    warningSoft: '#FEF3C7',
    danger: '#EF4444',
    dangerSoft: '#FEE2E2',
    info: '#3B82F6',
    infoSoft: '#DBEAFE',
    success: '#16A34A',
    successSoft: '#DCFCE7',
    tabBarBg: 'rgba(255,255,255,0.95)',
    tabInactiveBg: '#FFF8DE',
    tabInactiveIcon: '#3B2F0E',
    toggleTrackOff: '#EAE0BC',
    shadowColor: '#C48A08',
    sparkleColor: '#FFFFFF',
  },
};

export const THEME_LIST: ThemePalette[] = Object.values(THEMES);

export function resolveTheme(pref: ThemePreference, systemScheme: 'light' | 'dark' | null | undefined): ThemePalette {
  if (pref in THEMES) return THEMES[pref as ThemeId];
  if (pref === 'dark') return THEMES.navy;
  if (pref === 'light') return THEMES.mint;
  return systemScheme === 'dark' ? THEMES.navy : THEMES.mint;
}

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADII = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

export const CARD_SHADOW = (color = '#199E52', isDark = false) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: isDark ? 8 : 6 },
  shadowOpacity: isDark ? 0.35 : 0.08,
  shadowRadius: isDark ? 18 : 16,
  elevation: isDark ? 6 : 3,
});
