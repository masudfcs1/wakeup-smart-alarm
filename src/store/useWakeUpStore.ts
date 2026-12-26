import { format } from 'date-fns';
import { create } from 'zustand';

import { generateLocalAssistantReply } from '@/services/aiAssistant';
import { audioEngine } from '@/services/audio';
import { computeMissionXp, evaluateDismissSuspicion } from '@/services/missions';
import { cancelScheduledNotifications, scheduleAlarmNotifications } from '@/services/notifications';
import {
  clearAllStorage,
  loadDatabase,
  resetDatabase,
  scheduleSaveDatabase,
} from '@/storage/database';
import { createSeedDatabase, hashPasswordLocal } from '@/storage/seed';
import type {
  AdminRole,
  Alarm,
  AppSettings,
  AuditLogEntry,
  AuthUser,
  CountdownTimer,
  CustomMissionTemplate,
  Habit,
  HolidayException,
  MissionConfig,
  MissionType,
  MorningRoutine,
  OnboardingState,
  PlanTier,
  PromoBanner,
  RegisteredAsset,
  ReminderEvent,
  SharedGroup,
  SleepEntry,
  SoundItem,
  SoundPlaylist,
  SupportTicket,
  WakeUpDatabase,
} from '@/types/models';
import type { ThemeId } from '@/theme/tokens';
import { formatDateKey } from '@/utils/time';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface WakeUpStore extends WakeUpDatabase {
  hydrated: boolean;
  ringingAlarmId: string | null;
  activeSnoozeCount: number;
  ringStartedAt: number | null;
  toasts: ToastMessage[];
  mixerLevels: Record<string, { volume: number; active: boolean }>;
  mixerTimerEndAt: number | null;

  // Lifecycle & toast
  hydrate: () => Promise<void>;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  importBackupJson: (jsonStr: string) => { ok: boolean; error?: string };
  factoryReset: () => Promise<void>;

  // Auth & Onboarding
  signInEmail: (email: string, password: string) => { ok: boolean; error?: string };
  registerEmail: (name: string, email: string, password: string) => { ok: boolean; error?: string };
  signInSocial: (provider: 'google' | 'apple' | 'guest') => void;
  resetPasswordLocal: (email: string, newPassword: string) => { ok: boolean; error?: string };
  signOut: () => void;
  deleteAccount: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<AuthUser, 'name' | 'bio' | 'avatarEmoji' | 'avatarColor'>>) => void;
  updateOnboarding: (patch: Partial<OnboardingState>) => void;
  completeOnboarding: () => void;

  // Alarms
  addAlarm: (alarm: Omit<Alarm, 'id' | 'createdAt' | 'updatedAt' | 'notificationIds' | 'snoozeCountTotal' | 'dismissCountTotal'>) => Promise<Alarm>;
  updateAlarm: (id: string, patch: Partial<Alarm>) => Promise<void>;
  toggleAlarm: (id: string) => Promise<void>;
  duplicateAlarm: (id: string) => Promise<Alarm | null>;
  deleteAlarm: (id: string) => Promise<void>;
  addHolidayException: (date: string, label: string, skipAlarms: boolean) => void;
  removeHolidayException: (id: string) => void;

  // Ringing & Missions
  triggerAlarmNow: (alarmId: string) => void;
  snoozeActiveAlarm: () => void;
  completeActiveAlarm: (method: 'mission' | 'emergency' | 'quick', missionsCompleted: MissionType[]) => { xpEarned: number; suspicious: boolean };
  addRegisteredAsset: (asset: Omit<RegisteredAsset, 'id' | 'createdAt'>) => RegisteredAsset;
  deleteRegisteredAsset: (id: string) => void;
  saveCustomMissionTemplate: (name: string, description: string, missions: MissionConfig[]) => void;
  deleteCustomMissionTemplate: (id: string) => void;

  // Sleep & Health
  setSleepTarget: (minutes: number) => void;
  startSleepSession: () => void;
  endSleepSession: (quality: number, mood: SleepEntry['mood'], notes: string, factors: string[]) => SleepEntry | null;
  logSleepEntry: (entry: Omit<SleepEntry, 'id'>) => void;
  deleteSleepEntry: (id: string) => void;
  updateHealthIntegration: (patch: Partial<WakeUpDatabase['healthIntegration']>) => void;
  simulateHealthSync: (platform: 'apple' | 'android') => void;

  // Sounds & Mixer
  toggleFavoriteSound: (id: string) => void;
  toggleDownloadSound: (id: string) => void;
  addCustomSound: (sound: Omit<SoundItem, 'id'>) => void;
  deleteSound: (id: string) => void;
  createPlaylist: (name: string, description: string, soundIds: string[]) => void;
  setMixerLevel: (soundId: string, volume: number, active: boolean) => void;
  stopAllMixerTracks: () => void;
  setMixerSleepTimer: (minutes: number | null) => void;

  // Habits & Routines
  toggleHabitToday: (habitId: string) => void;
  addHabit: (habit: Omit<Habit, 'id' | 'streak' | 'bestStreak' | 'completedDates'>) => void;
  deleteHabit: (id: string) => void;
  toggleRoutineStep: (routineId: string, stepId: string) => void;
  setActiveRoutine: (routineId: string) => void;
  addRoutine: (routine: Omit<MorningRoutine, 'id'>) => void;

  // Gamification & Social
  awardXp: (amount: number, reason?: string) => void;
  toggleJoinChallenge: (id: string) => void;
  unlockTheme: (themeId: ThemeId) => boolean;
  createSharedGroup: (name: string, kind: SharedGroup['kind'], alarmTime: string) => void;
  toggleSharedGroupAlarm: (groupId: string) => void;
  toggleParentalControls: (groupId: string, enabled: boolean, bedtimeLock?: string, maxSnooze?: number) => void;
  addGroupMember: (groupId: string, name: string, role: 'member' | 'child', emoji: string) => void;
  nudgeGroupMember: (groupId: string, memberId: string) => void;

  // Calendar Reminders & Countdowns
  addReminder: (rem: Omit<ReminderEvent, 'id' | 'completed'>) => void;
  toggleReminderComplete: (id: string) => void;
  deleteReminder: (id: string) => void;
  addCountdown: (label: string, durationSec: number, color: string) => void;
  toggleCountdown: (id: string) => void;
  resetCountdown: (id: string) => void;
  deleteCountdown: (id: string) => void;
  tickCountdowns: () => void;

  // AI Assistant
  sendAssistantMessage: (text: string) => void;
  confirmAssistantAlarm: (messageId: string) => Promise<void>;
  clearChatHistory: () => void;

  // Subscription & Settings
  startTrial: (cycle: 'monthly' | 'yearly') => void;
  subscribePlan: (tier: PlanTier, cycle: 'monthly' | 'yearly') => void;
  cancelSubscription: () => void;
  restorePurchases: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleWidgetSelection: (widgetId: string) => void;

  // Admin Console
  setAdminRole: (role: AdminRole) => void;
  toggleAdminUserStatus: (userId: string) => void;
  setAdminUserPlan: (userId: string, plan: PlanTier) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  submitSupportTicket: (ticket: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => void;
  addPromoBanner: (banner: Omit<PromoBanner, 'id' | 'impressions'>) => void;
  togglePromoBanner: (id: string) => void;
  deletePromoBanner: (id: string) => void;
  toggleFeatureFlag: (key: string) => void;
  setFeatureFlagRollout: (key: string, pct: number) => void;
  toggleMissionEnabledAdmin: (type: MissionType) => void;
  updatePricingAdmin: (monthly: number, yearly: number, trialDays: number) => void;
  sendBroadcastAdmin: (title: string, body: string, audience: string) => void;
}

function pickDb(s: WakeUpStore): WakeUpDatabase {
  return {
    schemaVersion: s.schemaVersion,
    user: s.user,
    accounts: s.accounts,
    onboarding: s.onboarding,
    alarms: s.alarms,
    holidayExceptions: s.holidayExceptions,
    registeredAssets: s.registeredAssets,
    customMissionTemplates: s.customMissionTemplates,
    dismissLogs: s.dismissLogs,
    sleepEntries: s.sleepEntries,
    sleepTargetMinutes: s.sleepTargetMinutes,
    activeSleepSessionStart: s.activeSleepSessionStart,
    healthIntegration: s.healthIntegration,
    sounds: s.sounds,
    playlists: s.playlists,
    habits: s.habits,
    routines: s.routines,
    gamification: s.gamification,
    sharedGroups: s.sharedGroups,
    reminders: s.reminders,
    countdowns: s.countdowns,
    chatMessages: s.chatMessages,
    subscription: s.subscription,
    settings: s.settings,
    admin: s.admin,
    selectedWidgetPack: s.selectedWidgetPack,
  };
}

function appendAudit(state: WakeUpStore, action: string, target: string, severity: AuditLogEntry['severity'] = 'info'): AuditLogEntry[] {
  const entry: AuditLogEntry = {
    id: `aud_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    actor: state.user?.name || 'Local Operator',
    role: state.admin.activeRole,
    action,
    target,
    timestamp: new Date().toISOString(),
    severity,
  };
  return [entry, ...state.admin.auditLogs].slice(0, 60);
}

const seedInit = createSeedDatabase();

export const useWakeUpStore = create<WakeUpStore>((set, get) => {
  const persist = (immediate = false) => {
    void scheduleSaveDatabase(pickDb(get()), immediate);
  };

  const computeLevel = (xp: number) => Math.max(1, Math.floor(xp / 250) + 1);

  return {
    ...seedInit,
    hydrated: false,
    ringingAlarmId: null,
    activeSnoozeCount: 0,
    ringStartedAt: null,
    toasts: [],
    mixerLevels: {},
    mixerTimerEndAt: null,

    hydrate: async () => {
      const db = await loadDatabase();
      set({ ...db, hydrated: true });
    },

    pushToast: (text, tone = 'info') => {
      const id = `tst_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
      setTimeout(() => {
        get().dismissToast(id);
      }, 3200);
    },

    dismissToast: (id) => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    },

    importBackupJson: (jsonStr) => {
      try {
        const parsed = JSON.parse(jsonStr) as Partial<WakeUpDatabase>;
        if (!Array.isArray(parsed.alarms) || !Array.isArray(parsed.sleepEntries) || !parsed.settings) {
          return { ok: false, error: 'Invalid backup structure (missing alarms, sleepEntries, or settings).' };
        }
        const base = createSeedDatabase();
        set({
          ...base,
          ...parsed,
          hydrated: true,
        });
        persist(true);
        get().pushToast('Backup restored from JSON', 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON backup file.' };
      }
    },

    factoryReset: async () => {
      audioEngine.stopAlarmLoop();
      audioEngine.stopAllMixer();
      const fresh = await resetDatabase();
      set({ ...fresh, hydrated: true, ringingAlarmId: null, mixerLevels: {}, mixerTimerEndAt: null });
      get().pushToast('Local data reset to fresh defaults', 'info');
    },

    // Auth & Onboarding
    signInEmail: (email, password) => {
      const norm = email.trim().toLowerCase();
      const hash = hashPasswordLocal(password);
      const found = get().accounts.find((a) => a.email.toLowerCase() === norm && a.passwordHash === hash);
      if (!found) {
        // Also allow demo account check clarity
        return { ok: false, error: 'Email or password does not match local account. Demo: maya@wakeup.app / wakeup123' };
      }
      set({ user: { ...found, lastSyncedAt: new Date().toISOString() } });
      persist(true);
      get().pushToast(`Welcome back, ${found.name}!`, 'success');
      return { ok: true };
    },

    registerEmail: (name, email, password) => {
      const norm = email.trim().toLowerCase();
      if (get().accounts.some((a) => a.email.toLowerCase() === norm)) {
        return { ok: false, error: 'An account with this email already exists locally.' };
      }
      const user: AuthUser = {
        id: `usr_${Date.now()}`,
        name: name.trim(),
        email: norm,
        passwordHash: hashPasswordLocal(password),
        avatarEmoji: '🌱',
        avatarColor: '#567241',
        provider: 'email',
        isGuest: false,
        bio: 'Building calm mornings with WakeUp.',
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
        lastSyncedAt: new Date().toISOString(),
      };
      set((s) => ({
        user,
        accounts: [...s.accounts, user],
        onboarding: { ...s.onboarding, completed: false, currentStep: 0 },
      }));
      persist(true);
      get().pushToast('Account created locally!', 'success');
      return { ok: true };
    },

    signInSocial: (provider) => {
      const now = new Date().toISOString();
      const user: AuthUser =
        provider === 'guest'
          ? {
              id: `guest_${Date.now()}`,
              name: 'Guest Sleeper',
              email: 'guest@local.device',
              passwordHash: '',
              avatarEmoji: '🌙',
              avatarColor: '#41B8F5',
              provider: 'guest',
              isGuest: true,
              bio: 'Exploring WakeUp privately on this device.',
              role: 'SUPER_ADMIN',
              createdAt: now,
              lastSyncedAt: now,
            }
          : {
              id: `${provider}_${Date.now()}`,
              name: provider === 'google' ? 'Google Member' : 'Apple Member',
              email: provider === 'google' ? 'member@gmail.com' : 'member@icloud.com',
              passwordHash: '',
              avatarEmoji: provider === 'google' ? '☀️' : '🍏',
              avatarColor: provider === 'google' ? '#567241' : '#14211A',
              provider,
              isGuest: false,
              bio: `Signed in via simulated ${provider} local profile.`,
              role: 'SUPER_ADMIN',
              createdAt: now,
              lastSyncedAt: now,
            };
      set((s) => ({
        user,
        accounts: provider === 'guest' ? s.accounts : [...s.accounts, user],
      }));
      persist(true);
      get().pushToast(`Signed in as ${user.name}`, 'success');
    },

    resetPasswordLocal: (email, newPassword) => {
      const norm = email.trim().toLowerCase();
      const idx = get().accounts.findIndex((a) => a.email.toLowerCase() === norm);
      if (idx === -1) return { ok: false, error: 'No local account found with that email.' };
      const accounts = [...get().accounts];
      accounts[idx] = { ...accounts[idx], passwordHash: hashPasswordLocal(newPassword) };
      set({ accounts });
      persist(true);
      get().pushToast('Local password updated!', 'success');
      return { ok: true };
    },

    signOut: () => {
      set({ user: null });
      persist(true);
      get().pushToast('Signed out locally', 'info');
    },

    deleteAccount: async () => {
      audioEngine.stopAlarmLoop();
      audioEngine.stopAllMixer();
      await clearAllStorage();
      const fresh = createSeedDatabase();
      fresh.user = null;
      fresh.onboarding.completed = false;
      set({ ...fresh, hydrated: true, ringingAlarmId: null });
      await scheduleSaveDatabase(fresh, true);
      get().pushToast('Local account & data permanently erased', 'warning');
    },

    updateProfile: (patch) => {
      set((s) => {
        if (!s.user) return s;
        const updated = { ...s.user, ...patch, lastSyncedAt: new Date().toISOString() };
        return {
          user: updated,
          accounts: s.accounts.map((a) => (a.id === updated.id ? updated : a)),
        };
      });
      persist(true);
    },

    updateOnboarding: (patch) => {
      set((s) => ({ onboarding: { ...s.onboarding, ...patch } }));
      persist();
    },

    completeOnboarding: () => {
      set((s) => ({
        onboarding: { ...s.onboarding, completed: true },
        sleepTargetMinutes: s.onboarding.sleepTargetMinutes || s.sleepTargetMinutes,
        settings: { ...s.settings, defaultSoundId: s.onboarding.preferredSoundId || s.settings.defaultSoundId },
      }));
      persist(true);
      get().pushToast('Welcome to WakeUp!', 'success');
    },

    // Alarms
    addAlarm: async (alarmInput) => {
      const now = new Date().toISOString();
      const alarm: Alarm = {
        ...alarmInput,
        id: `alm_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        notificationIds: [],
        snoozeCountTotal: 0,
        dismissCountTotal: 0,
        createdAt: now,
        updatedAt: now,
      };
      const offset = get().settings.travelMode.enabled ? get().settings.travelMode.shiftHours : 0;
      const notificationIds = await scheduleAlarmNotifications(alarm, get().holidayExceptions, offset);
      const saved = { ...alarm, notificationIds };
      set((s) => ({ alarms: [saved, ...s.alarms] }));
      persist(true);
      get().pushToast(`Alarm "${saved.label}" scheduled`, 'success');
      return saved;
    },

    updateAlarm: async (id, patch) => {
      const target = get().alarms.find((a) => a.id === id);
      if (!target) return;
      const merged: Alarm = { ...target, ...patch, updatedAt: new Date().toISOString() };
      const offset = get().settings.travelMode.enabled ? get().settings.travelMode.shiftHours : 0;
      const notificationIds = await scheduleAlarmNotifications(merged, get().holidayExceptions, offset);
      merged.notificationIds = notificationIds;
      set((s) => ({ alarms: s.alarms.map((a) => (a.id === id ? merged : a)) }));
      persist(true);
    },

    toggleAlarm: async (id) => {
      const target = get().alarms.find((a) => a.id === id);
      if (!target) return;
      const nextEnabled = !target.enabled;
      await get().updateAlarm(id, { enabled: nextEnabled });
      get().pushToast(nextEnabled ? `${target.label} turned on` : `${target.label} turned off`, nextEnabled ? 'success' : 'info');
    },

    duplicateAlarm: async (id) => {
      const target = get().alarms.find((a) => a.id === id);
      if (!target) return null;
      const { id: _id, createdAt: _c, updatedAt: _u, notificationIds: _n, snoozeCountTotal: _s, dismissCountTotal: _d, ...rest } = target;
      return get().addAlarm({ ...rest, label: `${target.label} (Copy)`, enabled: false });
    },

    deleteAlarm: async (id) => {
      const target = get().alarms.find((a) => a.id === id);
      if (target?.notificationIds?.length) {
        await cancelScheduledNotifications(target.notificationIds);
      }
      set((s) => ({ alarms: s.alarms.filter((a) => a.id !== id) }));
      persist(true);
      get().pushToast('Alarm deleted', 'info');
    },

    addHolidayException: (date, label, skipAlarms) => {
      const entry: HolidayException = { id: `hol_${Date.now()}`, date, label, skipAlarms };
      set((s) => ({ holidayExceptions: [...s.holidayExceptions, entry] }));
      persist(true);
      get().pushToast(`Added date exception: ${label}`, 'success');
    },

    removeHolidayException: (id) => {
      set((s) => ({ holidayExceptions: s.holidayExceptions.filter((h) => h.id !== id) }));
      persist(true);
    },

    // Ringing & Missions
    triggerAlarmNow: (alarmId) => {
      set({
        ringingAlarmId: alarmId,
        activeSnoozeCount: 0,
        ringStartedAt: Date.now(),
      });
    },

    snoozeActiveAlarm: () => {
      const { ringingAlarmId, activeSnoozeCount, alarms } = get();
      if (!ringingAlarmId) return;
      const alarm = alarms.find((a) => a.id === ringingAlarmId);
      audioEngine.stopAlarmLoop();
      audioEngine.stopSpeech();
      set((s) => ({
        ringingAlarmId: null,
        activeSnoozeCount: activeSnoozeCount + 1,
        alarms: s.alarms.map((a) =>
          a.id === ringingAlarmId ? { ...a, snoozeCountTotal: a.snoozeCountTotal + 1 } : a
        ),
      }));
      persist(true);
      get().pushToast(`Snoozed for ${alarm?.snooze.durationMinutes ?? 5} minutes`, 'warning');
    },

    completeActiveAlarm: (method, missionsCompleted) => {
      const s = get();
      const alarm = s.alarms.find((a) => a.id === s.ringingAlarmId);
      const durationSec = s.ringStartedAt ? Math.max(1, Math.round((Date.now() - s.ringStartedAt) / 1000)) : 20;
      const suspiciousEval = evaluateDismissSuspicion(
        durationSec,
        alarm?.missions ?? [],
        method,
        s.activeSnoozeCount
      );
      const xpEarned = method === 'emergency' ? 5 : computeMissionXp(alarm?.missions ?? [], s.activeSnoozeCount);
      const todayKey = formatDateKey(new Date());

      audioEngine.stopAlarmLoop();
      audioEngine.stopSpeech();

      const log = {
        id: `log_${Date.now()}`,
        alarmId: alarm?.id ?? 'unknown',
        alarmLabel: alarm?.label ?? 'WakeUp Alarm',
        scheduledFor: new Date().toISOString(),
        dismissedAt: new Date().toISOString(),
        snoozesUsed: s.activeSnoozeCount,
        missionsCompleted,
        durationSec,
        method,
        suspicious: suspiciousEval.suspicious,
        suspiciousReason: suspiciousEval.reason,
        xpEarned,
      };

      const nextXp = s.gamification.xp + xpEarned;
      const alreadyCountedToday = s.gamification.lastWakeDate === todayKey;
      const nextStreak = alreadyCountedToday ? s.gamification.currentStreak : s.gamification.currentStreak + 1;
      const nextAchievements = s.gamification.achievements.map((ach) => {
        if (ach.id === 'ach_4' && s.activeSnoozeCount === 0) {
          const prog = Math.min(ach.target, ach.progress + 1);
          return { ...ach, progress: prog, unlocked: prog >= ach.target, unlockedAt: prog >= ach.target ? new Date().toISOString() : ach.unlockedAt };
        }
        if (ach.id === 'ach_5' && missionsCompleted.includes('walking')) {
          const prog = Math.min(ach.target, ach.progress + 1);
          return { ...ach, progress: prog, unlocked: prog >= ach.target, unlockedAt: prog >= ach.target ? new Date().toISOString() : ach.unlockedAt };
        }
        if (ach.id === 'ach_6') {
          const prog = Math.min(ach.target, nextStreak);
          return { ...ach, progress: prog, unlocked: prog >= ach.target, unlockedAt: prog >= ach.target ? new Date().toISOString() : ach.unlockedAt };
        }
        return ach;
      });

      const nextLeaderboard = s.gamification.leaderboard
        .map((row) =>
          row.isCurrentUser ? { ...row, xp: nextXp, level: computeLevel(nextXp), streak: nextStreak } : row
        )
        .sort((a, b) => b.xp - a.xp);

      set({
        ringingAlarmId: null,
        activeSnoozeCount: 0,
        ringStartedAt: null,
        dismissLogs: [log, ...s.dismissLogs].slice(0, 120),
        alarms: s.alarms.map((a) =>
          a.id === alarm?.id
            ? { ...a, dismissCountTotal: a.dismissCountTotal + 1, lastTriggeredAt: new Date().toISOString() }
            : a
        ),
        gamification: {
          ...s.gamification,
          xp: nextXp,
          level: computeLevel(nextXp),
          currentStreak: nextStreak,
          longestStreak: Math.max(s.gamification.longestStreak, nextStreak),
          lastWakeDate: todayKey,
          totalMissionsCompleted: s.gamification.totalMissionsCompleted + Math.max(1, missionsCompleted.length),
          fastestDismissSec: Math.min(s.gamification.fastestDismissSec, durationSec),
          achievements: nextAchievements,
          leaderboard: nextLeaderboard,
          challenges: s.gamification.challenges.map((ch) => {
            if (ch.id === 'chg_1' && ch.joined && s.activeSnoozeCount === 0) {
              const p = Math.min(ch.target, ch.progress + 1);
              return { ...ch, progress: p, completed: p >= ch.target };
            }
            if (ch.id === 'chg_3' && ch.joined && missionsCompleted.length > 0) {
              const p = Math.min(ch.target, ch.progress + 1);
              return { ...ch, progress: p, completed: p >= ch.target };
            }
            return ch;
          }),
        },
      });
      persist(true);
      return { xpEarned, suspicious: suspiciousEval.suspicious };
    },

    addRegisteredAsset: (asset) => {
      const saved: RegisteredAsset = { ...asset, id: `reg_${Date.now()}`, createdAt: new Date().toISOString() };
      set((s) => ({ registeredAssets: [saved, ...s.registeredAssets] }));
      persist(true);
      get().pushToast(`Registered ${saved.label}`, 'success');
      return saved;
    },

    deleteRegisteredAsset: (id) => {
      set((s) => ({ registeredAssets: s.registeredAssets.filter((r) => r.id !== id) }));
      persist(true);
    },

    saveCustomMissionTemplate: (name, description, missions) => {
      const tpl: CustomMissionTemplate = {
        id: `tpl_${Date.now()}`,
        name,
        description,
        missions,
        createdAt: new Date().toISOString(),
      };
      set((s) => ({ customMissionTemplates: [tpl, ...s.customMissionTemplates] }));
      persist(true);
      get().pushToast(`Saved mission combo "${name}"`, 'success');
    },

    deleteCustomMissionTemplate: (id) => {
      set((s) => ({ customMissionTemplates: s.customMissionTemplates.filter((t) => t.id !== id) }));
      persist(true);
    },

    // Sleep & Health
    setSleepTarget: (minutes) => {
      set({ sleepTargetMinutes: Math.max(240, Math.min(720, minutes)) });
      persist(true);
    },

    startSleepSession: () => {
      set({ activeSleepSessionStart: new Date().toISOString() });
      persist(true);
      get().pushToast('Sleep session timer started — good night!', 'info');
    },

    endSleepSession: (quality, mood, notes, factors) => {
      const startIso = get().activeSleepSessionStart;
      if (!startIso) return null;
      const wake = new Date();
      const bed = new Date(startIso);
      const durationMinutes = Math.max(15, Math.round((wake.getTime() - bed.getTime()) / 60_000));
      const entry: SleepEntry = {
        id: `sleep_${Date.now()}`,
        date: format(wake, 'yyyy-MM-dd'),
        bedtimeIso: startIso,
        wakeIso: wake.toISOString(),
        durationMinutes,
        quality,
        mood,
        notes,
        factors,
        source: 'timer',
        estimatedWakeEfficiency: Math.min(97, Math.max(60, Math.round(68 + quality * 5))),
        isEstimated: true,
      };
      set((s) => ({
        activeSleepSessionStart: undefined,
        sleepEntries: [...s.sleepEntries, entry],
      }));
      persist(true);
      get().awardXp(30, 'Sleep session logged');
      return entry;
    },

    logSleepEntry: (entry) => {
      const saved: SleepEntry = { ...entry, id: `sleep_${Date.now()}` };
      set((s) => ({
        sleepEntries: [...s.sleepEntries.filter((e) => e.date !== saved.date), saved].sort((a, b) => a.date.localeCompare(b.date)),
      }));
      persist(true);
      get().pushToast('Sleep entry saved', 'success');
    },

    deleteSleepEntry: (id) => {
      set((s) => ({ sleepEntries: s.sleepEntries.filter((e) => e.id !== id) }));
      persist(true);
    },

    updateHealthIntegration: (patch) => {
      set((s) => ({ healthIntegration: { ...s.healthIntegration, ...patch } }));
      persist(true);
    },

    simulateHealthSync: (platform) => {
      const nowIso = new Date().toISOString();
      set((s) => ({
        healthIntegration: {
          ...s.healthIntegration,
          appleHealthConnected: platform === 'apple' ? true : s.healthIntegration.appleHealthConnected,
          healthConnectConnected: platform === 'android' ? true : s.healthIntegration.healthConnectConnected,
          lastSyncedAt: nowIso,
        },
      }));
      persist(true);
      get().pushToast(
        `${platform === 'apple' ? 'Apple HealthKit' : 'Health Connect'} local preview synced`,
        'success'
      );
    },

    // Sounds & Mixer
    toggleFavoriteSound: (id) => {
      set((s) => ({ sounds: s.sounds.map((sn) => (sn.id === id ? { ...sn, isFavorite: !sn.isFavorite } : sn)) }));
      persist();
    },

    toggleDownloadSound: (id) => {
      set((s) => ({ sounds: s.sounds.map((sn) => (sn.id === id ? { ...sn, isDownloaded: !sn.isDownloaded } : sn)) }));
      persist();
    },

    addCustomSound: (sound) => {
      const saved: SoundItem = { ...sound, id: `snd_custom_${Date.now()}` };
      set((s) => ({ sounds: [saved, ...s.sounds] }));
      persist(true);
      get().pushToast(`Added "${saved.title}" to library`, 'success');
    },

    deleteSound: (id) => {
      set((s) => ({ sounds: s.sounds.filter((sn) => sn.id !== id) }));
      persist(true);
    },

    createPlaylist: (name, description, soundIds) => {
      const pl: SoundPlaylist = { id: `pl_${Date.now()}`, name, description, soundIds, createdAt: new Date().toISOString() };
      set((s) => ({
        playlists: [pl, ...s.playlists],
        gamification: {
          ...s.gamification,
          achievements: s.gamification.achievements.map((a) =>
            a.id === 'ach_7' ? { ...a, progress: 1, unlocked: true, unlockedAt: new Date().toISOString() } : a
          ),
        },
      }));
      persist(true);
      get().pushToast(`Playlist "${name}" saved`, 'success');
    },

    setMixerLevel: (soundId, volume, active) => {
      const sound = get().sounds.find((sn) => sn.id === soundId);
      set((s) => ({ mixerLevels: { ...s.mixerLevels, [soundId]: { volume, active } } }));
      void audioEngine.setMixerTrack(soundId, active, volume, sound?.assetKey, sound?.customUri);
    },

    stopAllMixerTracks: () => {
      audioEngine.stopAllMixer();
      set({ mixerLevels: {}, mixerTimerEndAt: null });
    },

    setMixerSleepTimer: (minutes) => {
      if (!minutes) {
        set({ mixerTimerEndAt: null });
        return;
      }
      set({ mixerTimerEndAt: Date.now() + minutes * 60_000 });
      get().pushToast(`Sleep timer set for ${minutes} min`, 'info');
    },

    // Habits & Routines
    toggleHabitToday: (habitId) => {
      const todayKey = formatDateKey(new Date());
      let added = false;
      set((s) => ({
        habits: s.habits.map((h) => {
          if (h.id !== habitId) return h;
          const exists = h.completedDates.includes(todayKey);
          if (exists) {
            return { ...h, streak: Math.max(0, h.streak - 1), completedDates: h.completedDates.filter((d) => d !== todayKey) };
          }
          added = true;
          const nextStreak = h.streak + 1;
          return { ...h, streak: nextStreak, bestStreak: Math.max(h.bestStreak, nextStreak), completedDates: [...h.completedDates, todayKey] };
        }),
      }));
      persist(true);
      if (added) get().awardXp(20, 'Habit completed');
    },

    addHabit: (habit) => {
      set((s) => ({
        habits: [...s.habits, { ...habit, id: `hab_${Date.now()}`, streak: 0, bestStreak: 0, completedDates: [] }],
      }));
      persist(true);
      get().pushToast(`Habit "${habit.title}" added`, 'success');
    },

    deleteHabit: (id) => {
      set((s) => ({ habits: s.habits.filter((h) => h.id !== id) }));
      persist(true);
    },

    toggleRoutineStep: (routineId, stepId) => {
      set((s) => ({
        routines: s.routines.map((r) =>
          r.id === routineId
            ? { ...r, steps: r.steps.map((st) => (st.id === stepId ? { ...st, completedToday: !st.completedToday } : st)) }
            : r
        ),
      }));
      persist();
    },

    setActiveRoutine: (routineId) => {
      set((s) => ({ routines: s.routines.map((r) => ({ ...r, isActive: r.id === routineId })) }));
      persist(true);
    },

    addRoutine: (routine) => {
      set((s) => ({ routines: [...s.routines, { ...routine, id: `rtn_${Date.now()}` }] }));
      persist(true);
      get().pushToast(`Routine "${routine.name}" created`, 'success');
    },

    // Gamification & Social
    awardXp: (amount, reason) => {
      set((s) => {
        const nextXp = s.gamification.xp + amount;
        const nextLevel = computeLevel(nextXp);
        return {
          gamification: {
            ...s.gamification,
            xp: nextXp,
            level: nextLevel,
            leaderboard: s.gamification.leaderboard
              .map((r) => (r.isCurrentUser ? { ...r, xp: nextXp, level: nextLevel } : r))
              .sort((a, b) => b.xp - a.xp),
          },
        };
      });
      persist();
      if (reason) get().pushToast(`+${amount} XP · ${reason}`, 'success');
    },

    toggleJoinChallenge: (id) => {
      set((s) => ({
        gamification: {
          ...s.gamification,
          challenges: s.gamification.challenges.map((c) => (c.id === id ? { ...c, joined: !c.joined } : c)),
        },
      }));
      persist(true);
    },

    unlockTheme: (themeId) => {
      const s = get();
      if (s.settings.unlockedThemeIds.includes(themeId)) {
        get().updateSettings({ themePreference: themeId });
        return true;
      }
      set((st) => ({
        settings: {
          ...st.settings,
          unlockedThemeIds: [...st.settings.unlockedThemeIds, themeId],
          themePreference: themeId,
        },
      }));
      persist(true);
      get().pushToast(`Theme unlocked & applied!`, 'success');
      return true;
    },

    createSharedGroup: (name, kind, alarmTime) => {
      const code = `${kind.slice(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`;
      const grp: SharedGroup = {
        id: `grp_${Date.now()}`,
        name,
        kind,
        inviteCode: code,
        sharedAlarmTime: alarmTime,
        alarmEnabled: true,
        parentalControlsEnabled: kind === 'family',
        bedtimeLockTime: kind === 'family' ? '22:00' : undefined,
        maxSnoozeAllowed: kind === 'family' ? 1 : undefined,
        members: [
          {
            id: `mem_${Date.now()}`,
            name: get().user?.name?.split(' ')[0] || 'You',
            avatarEmoji: get().user?.avatarEmoji || '🌿',
            role: 'owner',
            awakeToday: true,
            lastWakeTime: format(new Date(), 'HH:mm'),
            streak: get().gamification.currentStreak,
          },
        ],
      };
      set((s) => ({ sharedGroups: [grp, ...s.sharedGroups] }));
      persist(true);
      get().pushToast(`Created "${name}" · Invite ${code}`, 'success');
    },

    toggleSharedGroupAlarm: (groupId) => {
      set((s) => ({
        sharedGroups: s.sharedGroups.map((g) => (g.id === groupId ? { ...g, alarmEnabled: !g.alarmEnabled } : g)),
      }));
      persist(true);
    },

    toggleParentalControls: (groupId, enabled, bedtimeLock, maxSnooze) => {
      set((s) => ({
        sharedGroups: s.sharedGroups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                parentalControlsEnabled: enabled,
                bedtimeLockTime: bedtimeLock ?? g.bedtimeLockTime,
                maxSnoozeAllowed: maxSnooze ?? g.maxSnoozeAllowed,
              }
            : g
        ),
      }));
      persist(true);
    },

    addGroupMember: (groupId, name, role, emoji) => {
      set((s) => ({
        sharedGroups: s.sharedGroups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                members: [...g.members, { id: `m_${Date.now()}`, name, avatarEmoji: emoji, role, awakeToday: false, streak: 0 }],
              }
            : g
        ),
      }));
      persist(true);
      get().pushToast(`Added ${name} to group`, 'success');
    },

    nudgeGroupMember: (groupId, memberId) => {
      const grp = get().sharedGroups.find((g) => g.id === groupId);
      const mem = grp?.members.find((m) => m.id === memberId);
      if (mem) {
        get().pushToast(`Sent friendly wake-up nudge to ${mem.name}!`, 'info');
      }
    },

    // Reminders & Countdowns
    addReminder: (rem) => {
      const saved: ReminderEvent = { ...rem, id: `rem_${Date.now()}`, completed: false };
      set((s) => ({ reminders: [saved, ...s.reminders] }));
      persist(true);
      get().pushToast(`Reminder "${saved.title}" saved`, 'success');
    },

    toggleReminderComplete: (id) => {
      set((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)) }));
      persist();
    },

    deleteReminder: (id) => {
      set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) }));
      persist(true);
    },

    addCountdown: (label, durationSec, color) => {
      const cnt: CountdownTimer = {
        id: `cnt_${Date.now()}`,
        label,
        durationSec,
        remainingSec: durationSec,
        running: false,
        presetColor: color,
      };
      set((s) => ({ countdowns: [cnt, ...s.countdowns] }));
      persist(true);
    },

    toggleCountdown: (id) => {
      set((s) => ({
        countdowns: s.countdowns.map((c) => {
          if (c.id !== id) return c;
          if (c.running) {
            return { ...c, running: false, endTimestamp: undefined };
          }
          const rem = c.remainingSec > 0 ? c.remainingSec : c.durationSec;
          return { ...c, running: true, remainingSec: rem, endTimestamp: Date.now() + rem * 1000 };
        }),
      }));
      persist();
    },

    resetCountdown: (id) => {
      set((s) => ({
        countdowns: s.countdowns.map((c) =>
          c.id === id ? { ...c, running: false, remainingSec: c.durationSec, endTimestamp: undefined } : c
        ),
      }));
      persist();
    },

    deleteCountdown: (id) => {
      set((s) => ({ countdowns: s.countdowns.filter((c) => c.id !== id) }));
      persist(true);
    },

    tickCountdowns: () => {
      const now = Date.now();
      const s = get();
      if (s.mixerTimerEndAt && now >= s.mixerTimerEndAt) {
        s.stopAllMixerTracks();
        s.pushToast('Sleep sound timer ended — sweet dreams!', 'info');
      }
      let finishedLabel: string | null = null;
      let changed = false;
      const next = s.countdowns.map((c) => {
        if (!c.running || !c.endTimestamp) return c;
        const rem = Math.max(0, Math.round((c.endTimestamp - now) / 1000));
        if (rem !== c.remainingSec) changed = true;
        if (rem === 0) {
          finishedLabel = c.label;
          return { ...c, running: false, remainingSec: 0, endTimestamp: undefined };
        }
        return { ...c, remainingSec: rem };
      });
      if (changed) set({ countdowns: next });
      if (finishedLabel) {
        void audioEngine.playPreview('motivational_chime', undefined, 0.7);
        s.pushToast(`Timer finished: ${finishedLabel}`, 'success');
      }
    },

    // AI Assistant
    sendAssistantMessage: (text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const userMsg = {
        id: `msg_u_${Date.now()}`,
        role: 'user' as const,
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      const reply = generateLocalAssistantReply(
        trimmed,
        get().sleepEntries,
        get().dismissLogs,
        get().sleepTargetMinutes
      );
      const botMsg = {
        id: `msg_a_${Date.now() + 1}`,
        role: 'assistant' as const,
        content: reply.content,
        timestamp: new Date().toISOString(),
        suggestedAlarm: reply.suggestedAlarm,
        reportData: reply.reportData,
      };
      set((s) => ({
        chatMessages: [...s.chatMessages, userMsg, botMsg],
        admin: { ...s.admin, aiQueriesCount: s.admin.aiQueriesCount + 1 },
      }));
      persist(true);
    },

    confirmAssistantAlarm: async (messageId) => {
      const msg = get().chatMessages.find((m) => m.id === messageId);
      const draft = msg?.suggestedAlarm;
      if (!draft || msg.confirmedAlarmId) return;
      const missionList: MissionConfig[] = draft.missionType
        ? [{ id: `ms_ai_${Date.now()}`, type: draft.missionType, difficulty: 'medium', questionCount: 3, targetCount: 15, timeLimitSec: 45 }]
        : [{ id: `ms_ai_${Date.now()}`, type: 'math', difficulty: 'easy', questionCount: 2, timeLimitSec: 60 }];

      const created = await get().addAlarm({
        label: draft.label,
        hour: draft.hour,
        minute: draft.minute,
        bedtimeHour: ((draft.hour - 8 + 24) % 24),
        bedtimeMinute: draft.minute,
        enabled: true,
        repeatType: draft.repeatType,
        daysOfWeek: draft.daysOfWeek,
        timezone: get().settings.timezone,
        skipHolidays: true,
        snooze: {
          enabled: true,
          maxAttempts: 2,
          durationMinutes: 5,
          requireMiniMission: false,
          escalateDifficulty: true,
          emergencyDismissEnabled: true,
          confirmDisableHard: false,
        },
        volume: get().settings.defaultVolume,
        gradualVolume: true,
        gradualVolumeSec: 25,
        soundEnabled: true,
        soundId: get().settings.defaultSoundId,
        vibration: true,
        flashlight: false,
        voiceAnnouncement: true,
        voiceText: `Good morning! ${draft.label}`,
        weatherMessageEnabled: true,
        sunriseTheme: 'mint',
        wakeWindowMinutes: draft.wakeWindowMinutes ?? 0,
        emergencyBackupEnabled: true,
        emergencyBackupOffsetMin: 10,
        missions: missionList,
      });

      set((s) => ({
        chatMessages: s.chatMessages.map((m) =>
          m.id === messageId ? { ...m, confirmedAlarmId: created.id } : m
        ),
      }));
      persist(true);
    },

    clearChatHistory: () => {
      set({
        chatMessages: [
          {
            id: `chat_fresh_${Date.now()}`,
            role: 'assistant',
            content: 'Chat cleared! Ready for your next alarm request or sleep question.',
            timestamp: new Date().toISOString(),
          },
        ],
      });
      persist(true);
    },

    // Subscription & Settings
    startTrial: (cycle) => {
      const trialEnd = new Date(Date.now() + get().admin.planPricing.trialDays * 86_400_000).toISOString();
      set((s) => ({
        subscription: {
          tier: 'premium',
          trialActive: true,
          trialEndsAt: trialEnd,
          billingCycle: cycle,
          renewsAt: trialEnd,
          autoRenew: true,
          purchaseHistory: [
            { id: `pur_${Date.now()}`, plan: `WakeUp Pro (${cycle} trial)`, amount: '$0.00', date: format(new Date(), 'yyyy-MM-dd'), status: 'trial' },
            ...s.subscription.purchaseHistory,
          ],
        },
      }));
      persist(true);
      get().pushToast(`${get().admin.planPricing.trialDays}-day local Pro trial activated!`, 'success');
    },

    subscribePlan: (tier, cycle) => {
      const pricing = get().admin.planPricing;
      const amt = tier === 'free' ? '$0.00' : cycle === 'yearly' ? `$${pricing.yearlyPrice}/yr` : `$${pricing.monthlyPrice}/mo`;
      const renew = new Date(Date.now() + (cycle === 'yearly' ? 365 : 30) * 86_400_000).toISOString();
      set((s) => ({
        subscription: {
          tier,
          trialActive: false,
          billingCycle: cycle,
          renewsAt: tier === 'premium' ? renew : undefined,
          autoRenew: tier === 'premium',
          purchaseHistory:
            tier === 'premium'
              ? [{ id: `pur_${Date.now()}`, plan: `WakeUp Pro (${cycle})`, amount: amt, date: format(new Date(), 'yyyy-MM-dd'), status: 'active' }, ...s.subscription.purchaseHistory]
              : s.subscription.purchaseHistory,
        },
      }));
      persist(true);
      get().pushToast(tier === 'premium' ? 'Upgraded to WakeUp Pro (local simulation)!' : 'Switched to Free plan', 'success');
    },

    cancelSubscription: () => {
      set((s) => ({
        subscription: {
          ...s.subscription,
          tier: 'free',
          trialActive: false,
          autoRenew: false,
          purchaseHistory: [
            { id: `pur_${Date.now()}`, plan: 'Subscription Cancelled', amount: '$0.00', date: format(new Date(), 'yyyy-MM-dd'), status: 'cancelled' },
            ...s.subscription.purchaseHistory,
          ],
        },
      }));
      persist(true);
      get().pushToast('Subscription cancelled locally', 'info');
    },

    restorePurchases: () => {
      const hadPaid = get().subscription.purchaseHistory.some((p) => p.status === 'active' || p.status === 'trial');
      set((s) => ({
        subscription: {
          ...s.subscription,
          tier: hadPaid ? 'premium' : s.subscription.tier,
          lastRestoredAt: new Date().toISOString(),
        },
      }));
      persist(true);
      get().pushToast(hadPaid ? 'Local Pro purchase restored!' : 'No previous local purchases found.', hadPaid ? 'success' : 'info');
    },

    updateSettings: (patch) => {
      set((s) => ({ settings: { ...s.settings, ...patch } }));
      persist(true);
    },

    toggleWidgetSelection: (widgetId) => {
      set((s) => ({
        selectedWidgetPack: s.selectedWidgetPack.includes(widgetId)
          ? s.selectedWidgetPack.filter((w) => w !== widgetId)
          : [...s.selectedWidgetPack, widgetId],
      }));
      persist();
    },

    // Admin Console
    setAdminRole: (role) => {
      set((s) => ({
        admin: {
          ...s.admin,
          activeRole: role,
          auditLogs: appendAudit(s, 'SWITCHED_ADMIN_ROLE', role, 'info'),
        },
      }));
      persist(true);
    },

    toggleAdminUserStatus: (userId) => {
      set((s) => {
        const target = s.admin.users.find((u) => u.id === userId);
        const nextStatus = target?.status === 'active' ? 'suspended' : 'active';
        return {
          admin: {
            ...s.admin,
            users: s.admin.users.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)),
            auditLogs: appendAudit(s, nextStatus === 'suspended' ? 'SUSPENDED_USER' : 'RESTORED_USER', target?.email || userId, nextStatus === 'suspended' ? 'warning' : 'info'),
          },
        };
      });
      persist(true);
    },

    setAdminUserPlan: (userId, plan) => {
      set((s) => {
        const target = s.admin.users.find((u) => u.id === userId);
        return {
          admin: {
            ...s.admin,
            users: s.admin.users.map((u) => (u.id === userId ? { ...u, plan, monthlySpend: plan === 'premium' ? s.admin.planPricing.monthlyPrice : 0 } : u)),
            auditLogs: appendAudit(s, 'CHANGED_USER_PLAN', `${target?.email || userId} → ${plan}`),
          },
        };
      });
      persist(true);
    },

    updateTicketStatus: (ticketId, status) => {
      set((s) => ({
        admin: {
          ...s.admin,
          tickets: s.admin.tickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
          auditLogs: appendAudit(s, 'UPDATED_TICKET', `${ticketId} → ${status}`),
        },
      }));
      persist(true);
    },

    submitSupportTicket: (ticket) => {
      const saved: SupportTicket = {
        ...ticket,
        id: `tkt_${Date.now()}`,
        status: 'open',
        createdAt: format(new Date(), 'yyyy-MM-dd'),
      };
      set((s) => ({
        admin: {
          ...s.admin,
          tickets: [saved, ...s.admin.tickets],
          auditLogs: appendAudit(s, 'SUBMITTED_TICKET', saved.subject),
        },
      }));
      persist(true);
      get().pushToast('Support ticket submitted locally', 'success');
    },

    addPromoBanner: (banner) => {
      set((s) => ({
        admin: {
          ...s.admin,
          banners: [{ ...banner, id: `bnr_${Date.now()}`, impressions: 0 }, ...s.admin.banners],
          auditLogs: appendAudit(s, 'CREATED_BANNER', banner.title),
        },
      }));
      persist(true);
    },

    togglePromoBanner: (id) => {
      set((s) => ({
        admin: {
          ...s.admin,
          banners: s.admin.banners.map((b) => (b.id === id ? { ...b, active: !b.active } : b)),
          auditLogs: appendAudit(s, 'TOGGLED_BANNER', id),
        },
      }));
      persist(true);
    },

    deletePromoBanner: (id) => {
      set((s) => ({
        admin: {
          ...s.admin,
          banners: s.admin.banners.filter((b) => b.id !== id),
          auditLogs: appendAudit(s, 'DELETED_BANNER', id, 'warning'),
        },
      }));
      persist(true);
    },

    toggleFeatureFlag: (key) => {
      set((s) => ({
        admin: {
          ...s.admin,
          featureFlags: s.admin.featureFlags.map((f) => (f.key === key ? { ...f, enabled: !f.enabled } : f)),
          auditLogs: appendAudit(s, 'TOGGLED_FEATURE_FLAG', key),
        },
      }));
      persist(true);
    },

    setFeatureFlagRollout: (key, pct) => {
      set((s) => ({
        admin: {
          ...s.admin,
          featureFlags: s.admin.featureFlags.map((f) => (f.key === key ? { ...f, rolloutPct: pct } : f)),
          auditLogs: appendAudit(s, 'SET_FLAG_ROLLOUT', `${key} → ${pct}%`),
        },
      }));
      persist(true);
    },

    toggleMissionEnabledAdmin: (type) => {
      set((s) => {
        const disabled = s.admin.disabledMissionTypes.includes(type);
        const next = disabled
          ? s.admin.disabledMissionTypes.filter((m) => m !== type)
          : [...s.admin.disabledMissionTypes, type];
        return {
          admin: {
            ...s.admin,
            disabledMissionTypes: next,
            auditLogs: appendAudit(s, disabled ? 'ENABLED_MISSION' : 'DISABLED_MISSION', type, disabled ? 'info' : 'warning'),
          },
        };
      });
      persist(true);
    },

    updatePricingAdmin: (monthlyPrice, yearlyPrice, trialDays) => {
      set((s) => ({
        admin: {
          ...s.admin,
          planPricing: { monthlyPrice, yearlyPrice, trialDays },
          auditLogs: appendAudit(s, 'UPDATED_PRICING', `$${monthlyPrice}/mo · $${yearlyPrice}/yr`),
        },
      }));
      persist(true);
    },

    sendBroadcastAdmin: (title, body, audience) => {
      set((s) => ({
        admin: {
          ...s.admin,
          broadcastHistory: [
            { id: `bc_${Date.now()}`, title, body, audience, sentAt: format(new Date(), 'yyyy-MM-dd HH:mm') },
            ...s.admin.broadcastHistory,
          ],
          auditLogs: appendAudit(s, 'SENT_BROADCAST', `${title} (${audience})`),
        },
      }));
      persist(true);
      get().pushToast(`Local broadcast queued: "${title}"`, 'success');
    },
  };
});
