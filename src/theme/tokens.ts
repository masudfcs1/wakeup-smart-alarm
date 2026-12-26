export type ThemeId = 'sage' | 'navy' | 'midnight' | 'sunrise' | 'ocean' | 'amber';
export type ThemePreference = 'system' | 'light' | 'dark' | 'mint' | ThemeId;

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
  surfaceCream: string;
  surfaceMatcha: string;
  surfaceGlass: string;
  heroDark: [string, string, string];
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
  blobColor: string;
  blobWarmColor: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  sage: {
    id: 'sage',
    name: 'Botanical Sage',
    tagline: 'Moss olive, deep forest pine, matcha & warm linen',
    isDark: false,
    unlockXp: 0,
    isPremium: false,
    bg: '#F7F8F5',
    bgGradient: ['#DCE4D6', '#ECF0E8', '#F6F7F4', '#FAFBF8'],
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#F3F1EA',
    surfaceCream: '#EDE8DC',
    surfaceMatcha: '#D3E2B3',
    surfaceGlass: 'rgba(255,255,255,0.88)',
    heroDark: ['#214A36', '#163727', '#0F271B'],
    border: '#DFE3D9',
    borderSoft: '#ECEEE7',
    text: '#14211A',
    textSecondary: '#445248',
    textMuted: '#78847B',
    textInverse: '#FFFFFF',
    primary: '#567241',
    primaryStrong: '#173A29',
    primarySoft: '#E7EFE0',
    primaryGradient: ['#6E8B53', '#557140', '#3E572E'],
    moonGradient: ['#DDE8CC', '#A6BD8F', '#5E7A47'],
    dialArcGradient: ['#CBDCA9', '#536E3E'],
    accent: '#4E7A82',
    accentSoft: '#E5EFF0',
    warning: '#C97B27',
    warningSoft: '#FAF0E2',
    danger: '#B84D3D',
    dangerSoft: '#F8EAE6',
    info: '#4B7880',
    infoSoft: '#E6EFF0',
    success: '#4B6B39',
    successSoft: '#E8F0E1',
    tabBarBg: 'rgba(255,255,255,0.96)',
    tabInactiveBg: '#F1F2EC',
    tabInactiveIcon: '#6E7A70',
    toggleTrackOff: '#DADFD3',
    shadowColor: '#1E3426',
    sparkleColor: '#D6E4BD',
    blobColor: '#C8D6C0',
    blobWarmColor: '#EAE4D4',
  },
  navy: {
    id: 'navy',
    name: 'Deep Navy',
    tagline: 'Calm midnight sky & soft slate blue',
    isDark: true,
    unlockXp: 0,
    isPremium: false,
    bg: '#081226',
    bgGradient: ['#0D2148', '#0A1935', '#081226', '#060E1E'],
    surface: '#11213E',
    surfaceElevated: '#172B4F',
    surfaceSoft: '#16294B',
    surfaceCream: '#1A2D4F',
    surfaceMatcha: '#1C3650',
    surfaceGlass: 'rgba(20,38,71,0.84)',
    heroDark: ['#1E3E72', '#122A52', '#0B1D3B'],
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
    accent: '#E8A84C',
    accentSoft: '#35261A',
    warning: '#E8B84C',
    warningSoft: '#352A14',
    danger: '#E57A6D',
    dangerSoft: '#3A1D24',
    info: '#60A5FA',
    infoSoft: '#192F54',
    success: '#78B78E',
    successSoft: '#12332A',
    tabBarBg: 'rgba(17,33,62,0.96)',
    tabInactiveBg: '#192D51',
    tabInactiveIcon: '#A8BEE0',
    toggleTrackOff: '#23385D',
    shadowColor: '#000000',
    sparkleColor: '#D6F3FF',
    blobColor: '#17315C',
    blobWarmColor: '#132747',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Plum',
    tagline: 'Dreamy twilight indigo & soft lavender',
    isDark: true,
    unlockXp: 250,
    isPremium: false,
    bg: '#110D22',
    bgGradient: ['#2B1B50', '#1C1338', '#110D22', '#0B0817'],
    surface: '#1D1638',
    surfaceElevated: '#261D48',
    surfaceSoft: '#231A43',
    surfaceCream: '#281F4A',
    surfaceMatcha: '#31255C',
    surfaceGlass: 'rgba(34,24,67,0.84)',
    heroDark: ['#3E2972', '#26184C', '#180E33'],
    border: '#362A64',
    borderSoft: '#2B2054',
    text: '#F7F3FF',
    textSecondary: '#C8BBE9',
    textMuted: '#8F7EBC',
    textInverse: '#110D22',
    primary: '#A78BFA',
    primaryStrong: '#7C3AED',
    primarySoft: '#2A1D56',
    primaryGradient: ['#C4B5FD', '#9366FA', '#6D28D9'],
    moonGradient: ['#EDE9FE', '#C4B5FD', '#8B5CF6'],
    dialArcGradient: ['#D8B4FE', '#7C3AED'],
    accent: '#E8B84C',
    accentSoft: '#382B19',
    warning: '#E8B84C',
    warningSoft: '#382B19',
    danger: '#E87C8E',
    dangerSoft: '#3E1A2A',
    info: '#7DD3FC',
    infoSoft: '#19324B',
    success: '#7CC49A',
    successSoft: '#16352E',
    tabBarBg: 'rgba(29,22,56,0.96)',
    tabInactiveBg: '#271E4A',
    tabInactiveIcon: '#C6B9E8',
    toggleTrackOff: '#362A60',
    shadowColor: '#090414',
    sparkleColor: '#F5F3FF',
    blobColor: '#2E1F59',
    blobWarmColor: '#241845',
  },
  sunrise: {
    id: 'sunrise',
    name: 'Terracotta Dawn',
    tagline: 'Warm clay sunrise, sand & soft espresso',
    isDark: false,
    unlockXp: 500,
    isPremium: false,
    bg: '#FAF7F2',
    bgGradient: ['#F2DEC9', '#F7EBDD', '#FAF6F0', '#FCFAF7'],
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#F4EDE4',
    surfaceCream: '#ECE3D6',
    surfaceMatcha: '#F5DEC4',
    surfaceGlass: 'rgba(255,255,255,0.88)',
    heroDark: ['#5C3321', '#422316', '#2E180F'],
    border: '#E9DDD0',
    borderSoft: '#F2E9DF',
    text: '#281C15',
    textSecondary: '#665044',
    textMuted: '#937C6F',
    textInverse: '#FFFFFF',
    primary: '#B8643B',
    primaryStrong: '#522C1B',
    primarySoft: '#F7E9E0',
    primaryGradient: ['#D88E5E', '#BD693E', '#974E2B'],
    moonGradient: ['#FBE5C8', '#E0A373', '#BD693E'],
    dialArcGradient: ['#ECC299', '#B8643B'],
    accent: '#557140',
    accentSoft: '#E8EFE1',
    warning: '#C98A2B',
    warningSoft: '#FBF1DE',
    danger: '#B84B45',
    dangerSoft: '#F9E6E5',
    info: '#4F7785',
    infoSoft: '#E7F0F3',
    success: '#557140',
    successSoft: '#E8EFE1',
    tabBarBg: 'rgba(255,255,255,0.96)',
    tabInactiveBg: '#F4EEE7',
    tabInactiveIcon: '#8A7367',
    toggleTrackOff: '#E4D8CC',
    shadowColor: '#522C1B',
    sparkleColor: '#F3DFC8',
    blobColor: '#EBD9C5',
    blobWarmColor: '#EFE7DC',
  },
  ocean: {
    id: 'ocean',
    name: 'Eucalyptus Mist',
    tagline: 'Breezy slate blue, stone & crisp linen',
    isDark: false,
    unlockXp: 750,
    isPremium: true,
    bg: '#F4F7F8',
    bgGradient: ['#D3E2E6', '#E5EEF0', '#F2F6F7', '#F8FAFA'],
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#ECF1F2',
    surfaceCream: '#E5ECEE',
    surfaceMatcha: '#CFE1E4',
    surfaceGlass: 'rgba(255,255,255,0.88)',
    heroDark: ['#224954', '#183740', '#10272E'],
    border: '#D5E0E3',
    borderSoft: '#E5ECEE',
    text: '#132429',
    textSecondary: '#435C63',
    textMuted: '#738A91',
    textInverse: '#FFFFFF',
    primary: '#3F7280',
    primaryStrong: '#1A3A43',
    primarySoft: '#E2EDF0',
    primaryGradient: ['#6196A3', '#3F7280', '#2D5561'],
    moonGradient: ['#CFE3E8', '#8EB4BE', '#3F7280'],
    dialArcGradient: ['#A8CAD2', '#3F7280'],
    accent: '#567241',
    accentSoft: '#E7EFE0',
    warning: '#C98A2B',
    warningSoft: '#FBF1DE',
    danger: '#B84D3D',
    dangerSoft: '#F8EAE6',
    info: '#3F7280',
    infoSoft: '#E2EDF0',
    success: '#4B6B39',
    successSoft: '#E8F0E1',
    tabBarBg: 'rgba(255,255,255,0.96)',
    tabInactiveBg: '#EDF2F3',
    tabInactiveIcon: '#6E858C',
    toggleTrackOff: '#D1DDE0',
    shadowColor: '#1A3A43',
    sparkleColor: '#D4E6EA',
    blobColor: '#C9DCE0',
    blobWarmColor: '#E5E9E6',
  },
  amber: {
    id: 'amber',
    name: 'Oat & Honey',
    tagline: 'Warm golden oat, muted honey & olive ink',
    isDark: false,
    unlockXp: 1200,
    isPremium: true,
    bg: '#FAF8F1',
    bgGradient: ['#F2E8C8', '#F6F0DD', '#F9F6EC', '#FCFBF6'],
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSoft: '#F3EFE2',
    surfaceCream: '#EAE3CE',
    surfaceMatcha: '#E6E2B8',
    surfaceGlass: 'rgba(255,255,255,0.88)',
    heroDark: ['#4B4223', '#383118', '#26210F'],
    border: '#E6DFC9',
    borderSoft: '#EFEAD9',
    text: '#262111',
    textSecondary: '#61583B',
    textMuted: '#8F8668',
    textInverse: '#FFFFFF',
    primary: '#9A8233',
    primaryStrong: '#42391C',
    primarySoft: '#F3EEDB',
    primaryGradient: ['#BEA654', '#9A8233', '#7A6623'],
    moonGradient: ['#F4EBCA', '#D4BE73', '#9A8233'],
    dialArcGradient: ['#E2D399', '#9A8233'],
    accent: '#567241',
    accentSoft: '#E7EFE0',
    warning: '#B87A1E',
    warningSoft: '#FBF0D9',
    danger: '#B84D3D',
    dangerSoft: '#F8EAE6',
    info: '#4F7785',
    infoSoft: '#E7F0F3',
    success: '#557140',
    successSoft: '#E8EFE1',
    tabBarBg: 'rgba(255,255,255,0.96)',
    tabInactiveBg: '#F4F0E4',
    tabInactiveIcon: '#877E62',
    toggleTrackOff: '#E1DAC3',
    shadowColor: '#42391C',
    sparkleColor: '#EDE4C2',
    blobColor: '#E5DCC0',
    blobWarmColor: '#EFECE0',
  },
};

export const THEME_LIST: ThemePalette[] = Object.values(THEMES);

export function resolveTheme(pref: ThemePreference, systemScheme: 'light' | 'dark' | null | undefined): ThemePalette {
  if (pref === 'mint') return THEMES.sage;
  if (pref in THEMES) return THEMES[pref as ThemeId];
  if (pref === 'dark') return THEMES.navy;
  if (pref === 'light') return THEMES.sage;
  return systemScheme === 'dark' ? THEMES.navy : THEMES.sage;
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

export const CARD_SHADOW = (color = '#1E3426', isDark = false) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: isDark ? 8 : 6 },
  shadowOpacity: isDark ? 0.34 : 0.06,
  shadowRadius: isDark ? 18 : 16,
  elevation: isDark ? 6 : 2,
});
