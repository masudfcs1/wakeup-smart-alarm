import type { ThemeId, ThemePreference } from '@/theme/tokens';

export type LanguageCode = 'en' | 'es' | 'bn' | 'fr' | 'ar';
export type RepeatType =
  | 'once'
  | 'daily'
  | 'weekdays'
  | 'weekends'
  | 'workdays'
  | 'custom'
  | 'interval'
  | 'shift';

export type MissionType =
  | 'math'
  | 'shake'
  | 'photo'
  | 'qr'
  | 'barcode'
  | 'memory'
  | 'typing'
  | 'walking'
  | 'squat'
  | 'voice'
  | 'puzzle';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type MemoryVariant = 'number' | 'color' | 'pattern' | 'cards';
export type PuzzleVariant = 'sliding' | 'jigsaw' | 'word' | 'logic';
export type AlarmThemeId = 'mint' | 'sunrise' | 'midnight' | 'ocean' | 'aurora' | 'sunset';
export type AdminRole = 'SUPER_ADMIN' | 'ADMIN' | 'SUPPORT' | 'CONTENT_MANAGER' | 'ANALYST';
export type PlanTier = 'free' | 'premium';
export type WakeGoal =
  | 'early_riser'
  | 'deep_sleep'
  | 'study_focus'
  | 'fitness'
  | 'reduce_snooze'
  | 'shift_balance';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatarEmoji: string;
  avatarColor: string;
  provider: 'email' | 'google' | 'apple' | 'guest';
  isGuest: boolean;
  bio: string;
  role: AdminRole;
  createdAt: string;
  lastSyncedAt: string;
}

export interface OnboardingState {
  completed: boolean;
  currentStep: number;
  wakeGoals: WakeGoal[];
  preferredSoundId: string;
  bedtimeHour: number;
  bedtimeMinute: number;
  wakeHour: number;
  wakeMinute: number;
  sleepTargetMinutes: number;
  biometricEnabled: boolean;
  permissions: {
    notifications: 'unknown' | 'granted' | 'denied';
    camera: 'unknown' | 'granted' | 'denied';
    motion: 'unknown' | 'granted' | 'denied';
    microphone: 'unknown' | 'granted' | 'denied';
  };
}

export interface MissionConfig {
  id: string;
  type: MissionType;
  difficulty: Difficulty;
  // Type-specific settings
  questionCount?: number; // math
  timeLimitSec?: number; // math / memory / puzzle
  penaltySec?: number; // math wrong answer penalty
  operations?: ('add' | 'sub' | 'mul' | 'div')[]; // math
  targetCount?: number; // shake / walking / squat
  registeredRefId?: string; // photo / qr / barcode
  registeredLabel?: string; // photo / qr / barcode
  preventGallery?: boolean; // photo
  memoryVariant?: MemoryVariant;
  puzzleVariant?: PuzzleVariant;
  phrase?: string; // voice / typing
  rounds?: number; // memory / typing / puzzle
}

export interface CustomMissionTemplate {
  id: string;
  name: string;
  description: string;
  missions: MissionConfig[];
  createdAt: string;
}

export interface SmartSnoozeConfig {
  enabled: boolean;
  maxAttempts: number;
  durationMinutes: number;
  requireMiniMission: boolean;
  escalateDifficulty: boolean;
  emergencyDismissEnabled: boolean;
  confirmDisableHard: boolean;
}

export interface HolidayException {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  skipAlarms: boolean;
}

export interface Alarm {
  id: string;
  label: string;
  hour: number; // 0-23
  minute: number; // 0-59
  bedtimeHour: number;
  bedtimeMinute: number;
  enabled: boolean;
  repeatType: RepeatType;
  daysOfWeek: number[]; // 0=Sun..6=Sat
  intervalDays?: number; // for interval
  shiftPattern?: { onDays: number; offDays: number; startDate: string };
  oneTimeDate?: string; // YYYY-MM-DD
  timezone: string;
  skipHolidays: boolean;
  snooze: SmartSnoozeConfig;
  volume: number; // 0..1
  gradualVolume: boolean;
  gradualVolumeSec: number;
  soundEnabled: boolean;
  soundId: string;
  customMusicLabel?: string;
  customMusicUrl?: string;
  vibration: boolean;
  flashlight: boolean;
  voiceAnnouncement: boolean;
  voiceText?: string;
  weatherMessageEnabled: boolean;
  sunriseTheme: AlarmThemeId;
  wakeWindowMinutes: number; // 0 = exact, 10-45 = smart window
  emergencyBackupEnabled: boolean;
  emergencyBackupOffsetMin: number;
  missions: MissionConfig[];
  sharedGroupId?: string;
  modeTag?: 'travel' | 'exam' | 'deep_work' | 'shift' | 'couple' | 'family' | 'team';
  notificationIds: string[];
  snoozeCountTotal: number;
  dismissCountTotal: number;
  lastTriggeredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisteredAsset {
  id: string;
  kind: 'photo' | 'qr' | 'barcode';
  label: string;
  location: 'Bathroom' | 'Kitchen' | 'Office' | 'Bedroom' | 'Gym' | 'Custom';
  value: string; // QR/barcode string OR photo signature hash
  photoUri?: string;
  colorSignature?: number[]; // 9-bin coarse color fingerprint for photo comparison
  createdAt: string;
}

export interface DismissLog {
  id: string;
  alarmId: string;
  alarmLabel: string;
  scheduledFor: string;
  dismissedAt: string;
  snoozesUsed: number;
  missionsCompleted: MissionType[];
  durationSec: number;
  method: 'mission' | 'emergency' | 'snooze_limit' | 'quick';
  suspicious: boolean;
  suspiciousReason?: string;
  xpEarned: number;
}

export interface SleepEntry {
  id: string;
  date: string; // YYYY-MM-DD (wake date)
  bedtimeIso: string;
  wakeIso: string;
  durationMinutes: number;
  quality: number; // 1..5
  mood: 'refreshed' | 'good' | 'okay' | 'groggy' | 'tired';
  notes: string;
  factors: string[];
  source: 'manual' | 'timer' | 'healthkit_sim' | 'healthconnect_sim';
  estimatedWakeEfficiency: number; // 0..100 clearly tagged as estimated
  isEstimated: boolean;
}

export interface HealthIntegration {
  appleHealthConnected: boolean;
  healthConnectConnected: boolean;
  lastSyncedAt?: string;
  autoImportSleep: boolean;
  disclaimerAccepted: boolean;
}

export interface SoundItem {
  id: string;
  title: string;
  subtitle: string;
  category:
    | 'nature'
    | 'birds'
    | 'ocean'
    | 'rain'
    | 'forest'
    | 'piano'
    | 'classical'
    | 'relaxing'
    | 'energetic'
    | 'motivational'
    | 'noise'
    | 'custom';
  durationSec: number;
  isPremium: boolean;
  isRelaxation: boolean;
  isDownloaded: boolean;
  isFavorite: boolean;
  assetKey?: string;
  customUri?: string;
  accentColor: string;
}

export interface SoundPlaylist {
  id: string;
  name: string;
  description: string;
  soundIds: string[];
  createdAt: string;
}

export interface MixerChannel {
  soundId: string;
  title: string;
  volume: number; // 0..1
  active: boolean;
}

export interface Habit {
  id: string;
  title: string;
  category: 'hydration' | 'exercise' | 'meditation' | 'reading' | 'journal' | 'task';
  icon: string;
  targetText: string;
  reminderTime?: string; // HH:mm
  streak: number;
  bestStreak: number;
  completedDates: string[]; // YYYY-MM-DD
  color: string;
}

export interface RoutineStep {
  id: string;
  title: string;
  durationMin: number;
  icon: string;
  completedToday: boolean;
}

export interface MorningRoutine {
  id: string;
  name: string;
  description: string;
  modeTag: 'standard' | 'deep_work' | 'exam' | 'fitness' | 'calm';
  steps: RoutineStep[];
  isActive: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  unlocked: boolean;
  unlockedAt?: string;
  progress: number;
  target: number;
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  period: 'weekly' | 'monthly';
  category: 'streak' | 'mission' | 'sleep' | 'habit' | 'social';
  progress: number;
  target: number;
  rewardXp: number;
  joined: boolean;
  completed: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  avatarEmoji: string;
  xp: number;
  level: number;
  streak: number;
  consistencyScore: number;
  isCurrentUser?: boolean;
}

export interface SharedGroupMember {
  id: string;
  name: string;
  avatarEmoji: string;
  role: 'owner' | 'member' | 'child';
  awakeToday: boolean;
  lastWakeTime?: string;
  streak: number;
}

export interface SharedGroup {
  id: string;
  name: string;
  kind: 'family' | 'couple' | 'team';
  inviteCode: string;
  sharedAlarmTime: string; // HH:mm
  alarmEnabled: boolean;
  parentalControlsEnabled: boolean;
  bedtimeLockTime?: string;
  maxSnoozeAllowed?: number;
  members: SharedGroupMember[];
}

export interface ReminderEvent {
  id: string;
  title: string;
  description: string;
  category: 'event' | 'exam' | 'work' | 'medication' | 'meeting' | 'birthday' | 'task';
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  repeat: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  completed: boolean;
  notifyBeforeMin: number;
}

export interface CountdownTimer {
  id: string;
  label: string;
  durationSec: number;
  remainingSec: number;
  running: boolean;
  endTimestamp?: number;
  presetColor: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedAlarm?: NLAlarmDraft;
  confirmedAlarmId?: string;
  reportData?: {
    avgHours: number;
    consistency: number;
    snoozeRate: number;
    topInsight: string;
  };
}

export interface NLAlarmDraft {
  label: string;
  hour: number;
  minute: number;
  repeatType: RepeatType;
  daysOfWeek: number[];
  missionType?: MissionType;
  wakeWindowMinutes?: number;
  summary: string;
}

export interface SubscriptionState {
  tier: PlanTier;
  trialActive: boolean;
  trialEndsAt?: string;
  billingCycle: 'monthly' | 'yearly';
  renewsAt?: string;
  autoRenew: boolean;
  lastRestoredAt?: string;
  purchaseHistory: {
    id: string;
    plan: string;
    amount: string;
    date: string;
    status: 'active' | 'trial' | 'restored' | 'cancelled';
  }[];
}

export interface AppSettings {
  themePreference: ThemePreference;
  unlockedThemeIds: ThemeId[];
  use24Hour: boolean;
  language: LanguageCode;
  defaultSoundId: string;
  defaultVolume: number;
  vibrationEnabled: boolean;
  notificationsEnabled: boolean;
  soundAlertsEnabled: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  largeText: boolean;
  screenReaderHints: boolean;
  privacyAnalytics: boolean;
  cloudSyncSimulated: boolean;
  timezone: string;
  // Advanced modes (Section 21)
  travelMode: {
    enabled: boolean;
    homeTimezone: string;
    destinationTimezone: string;
    shiftHours: number;
    arrivalDate: string;
  };
  shiftWorkerMode: {
    enabled: boolean;
    onDays: number;
    offDays: number;
    shiftStart: string;
    anchorDate: string;
  };
  examPrepMode: {
    enabled: boolean;
    examName: string;
    examDate: string;
    dailyStudyGoalHrs: number;
  };
  deepWorkMode: {
    enabled: boolean;
    focusStartTime: string;
    blockMinutes: number;
  };
  commuteMinutes: number;
  calendarAwareEnabled: boolean;
  trafficAlertEnabled: boolean;
  weatherCity: string;
  motivationalQuotesEnabled: boolean;
}

export interface GamificationState {
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastWakeDate?: string;
  totalMissionsCompleted: number;
  fastestDismissSec: number;
  consistencyScore: number;
  productivityScore: number;
  achievements: Achievement[];
  challenges: Challenge[];
  leaderboard: LeaderboardEntry[];
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  plan: PlanTier;
  role: AdminRole;
  status: 'active' | 'suspended';
  streak: number;
  lastActive: string;
  joinedAt: string;
  monthlySpend: number;
}

export interface SupportTicket {
  id: string;
  userEmail: string;
  subject: string;
  message: string;
  category: 'alarm' | 'mission' | 'billing' | 'sleep' | 'feedback';
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
}

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  active: boolean;
  color: string;
  impressions: number;
}

export interface FeatureFlag {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  rolloutPct: number;
}

export interface AppVersionRecord {
  version: string;
  platform: 'ios' | 'android' | 'all';
  minSupported: string;
  status: 'live' | 'beta' | 'deprecated';
  releaseNotes: string;
  releasedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  role: AdminRole;
  action: string;
  target: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface AdminState {
  activeRole: AdminRole;
  users: AdminUserRecord[];
  tickets: SupportTicket[];
  banners: PromoBanner[];
  featureFlags: FeatureFlag[];
  versions: AppVersionRecord[];
  auditLogs: AuditLogEntry[];
  disabledMissionTypes: MissionType[];
  planPricing: {
    monthlyPrice: number;
    yearlyPrice: number;
    trialDays: number;
  };
  aiQueriesCount: number;
  broadcastHistory: { id: string; title: string; body: string; audience: string; sentAt: string }[];
}

export interface WakeUpDatabase {
  schemaVersion: number;
  user: AuthUser | null;
  accounts: AuthUser[];
  onboarding: OnboardingState;
  alarms: Alarm[];
  holidayExceptions: HolidayException[];
  registeredAssets: RegisteredAsset[];
  customMissionTemplates: CustomMissionTemplate[];
  dismissLogs: DismissLog[];
  sleepEntries: SleepEntry[];
  sleepTargetMinutes: number;
  activeSleepSessionStart?: string;
  healthIntegration: HealthIntegration;
  sounds: SoundItem[];
  playlists: SoundPlaylist[];
  habits: Habit[];
  routines: MorningRoutine[];
  gamification: GamificationState;
  sharedGroups: SharedGroup[];
  reminders: ReminderEvent[];
  countdowns: CountdownTimer[];
  chatMessages: ChatMessage[];
  subscription: SubscriptionState;
  settings: AppSettings;
  admin: AdminState;
  selectedWidgetPack: string[];
}
