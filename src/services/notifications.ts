import { Platform } from 'react-native';

import type { Alarm, HolidayException, ReminderEvent } from '@/types/models';
import { computeNextAlarmTrigger } from '@/utils/time';

const ALARM_CHANNEL_ID = 'wakeup-alarms';

let initialized = false;

async function getNotificationsModule() {
  if (Platform.OS === 'web') return null;
  try {
    return await import('expo-notifications');
  } catch {
    return null;
  }
}

export async function initializeNotifications(): Promise<void> {
  if (initialized || Platform.OS === 'web') return;
  const Notifications = await getNotificationsModule();
  if (!Notifications) return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
        name: 'WakeUp Alarms',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 400, 200, 400],
        lightColor: '#24CF6C',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        bypassDnd: true,
        sound: 'default',
      });
    }
    initialized = true;
  } catch {
    // Safe fallback inside Expo Go / restricted runtime
  }
}

export async function requestNotificationPermissions(): Promise<'granted' | 'denied'> {
  if (Platform.OS === 'web') {
    try {
      if (typeof Notification !== 'undefined' && Notification.requestPermission) {
        const res = await Notification.requestPermission();
        return res === 'granted' ? 'granted' : 'denied';
      }
    } catch {
      return 'granted';
    }
    return 'granted';
  }
  const Notifications = await getNotificationsModule();
  if (!Notifications) return 'denied';
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return 'granted';
    const req = await Notifications.requestPermissionsAsync();
    return req.status === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function cancelScheduledNotifications(ids: string[]): Promise<void> {
  if (!ids.length || Platform.OS === 'web') return;
  const Notifications = await getNotificationsModule();
  if (!Notifications) return;
  await Promise.all(
    ids.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => {
        // Ignore already expired/missing IDs
      })
    )
  );
}

/**
 * Schedules native OS notifications for the alarm (plus optional emergency backup)
 * and returns the scheduled notification IDs for clean cancellation/rescheduling.
 */
export async function scheduleAlarmNotifications(
  alarm: Alarm,
  holidays: HolidayException[] = [],
  timezoneOffsetHours = 0
): Promise<string[]> {
  if (alarm.notificationIds?.length) {
    await cancelScheduledNotifications(alarm.notificationIds);
  }
  if (!alarm.enabled || Platform.OS === 'web') return [];

  const Notifications = await getNotificationsModule();
  if (!Notifications) return [];
  await initializeNotifications();

  const nextTrigger = computeNextAlarmTrigger(alarm, new Date(), holidays, timezoneOffsetHours);
  if (!nextTrigger) return [];

  const scheduledIds: string[] = [];
  try {
    const mainId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `⏰ ${alarm.label}`,
        body:
          alarm.missions.length > 0
            ? `Complete ${alarm.missions.map((m) => m.type).join(' + ')} mission to dismiss.`
            : 'Time to wake up!',
        sound: alarm.soundEnabled ? 'default' : false,
        data: { alarmId: alarm.id, type: 'alarm' },
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: nextTrigger,
        channelId: Platform.OS === 'android' ? ALARM_CHANNEL_ID : undefined,
      },
    });
    scheduledIds.push(mainId);

    if (alarm.emergencyBackupEnabled) {
      const backupDate = new Date(nextTrigger.getTime() + (alarm.emergencyBackupOffsetMin || 5) * 60_000);
      const backupId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🚨 Backup Alarm · ${alarm.label}`,
          body: 'Emergency backup reminder — tap to open WakeUp.',
          sound: 'default',
          data: { alarmId: alarm.id, type: 'backup_alarm' },
          priority: Notifications.AndroidNotificationPriority.MAX,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: backupDate,
          channelId: Platform.OS === 'android' ? ALARM_CHANNEL_ID : undefined,
        },
      });
      scheduledIds.push(backupId);
    }
  } catch {
    // Graceful skip if notification permission not granted yet
  }
  return scheduledIds;
}

export async function scheduleReminderNotification(reminder: ReminderEvent): Promise<string | null> {
  if (Platform.OS === 'web' || reminder.completed) return null;
  const Notifications = await getNotificationsModule();
  if (!Notifications) return null;
  try {
    const triggerDate = new Date(`${reminder.date}T${reminder.time}:00`);
    const fireAt = new Date(triggerDate.getTime() - reminder.notifyBeforeMin * 60_000);
    if (fireAt.getTime() <= Date.now()) return null;
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `🔔 ${reminder.title}`,
        body: reminder.description || `${reminder.category} reminder`,
        data: { reminderId: reminder.id, type: 'reminder' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
      },
    });
  } catch {
    return null;
  }
}

export function triggerWebLocalAlert(title: string, body: string): void {
  if (Platform.OS !== 'web') return;
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  } catch {
    // Ignore restricted browser contexts
  }
}
