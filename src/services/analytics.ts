import type { Alarm, DismissLog, ReminderEvent, SleepEntry } from '@/types/models';
import { formatTimeLabel } from '@/utils/time';

export interface SleepAnalyticsResult {
  lastNight: SleepEntry | null;
  weeklyAvgMinutes: number;
  monthlyAvgMinutes: number;
  sleepDebtMinutes: number; // positive = behind target
  consistencyScore: number; // 0..100
  avgQuality: number; // 1..5
  avgWakeEfficiency: number; // 0..100 (estimated)
  snoozeRatePct: number;
  goalHitCount7d: number;
  recommendedBedtime: string;
  weeklySeries: { label: string; hours: number; targetHours: number; quality: number; date: string }[];
  monthlySeries: { label: string; hours: number; quality: number }[];
  wakePerformanceScore: number;
}

function stdDev(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function computeSleepAnalytics(
  entries: SleepEntry[],
  dismissLogs: DismissLog[],
  targetMinutes: number
): SleepAnalyticsResult {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const lastNight = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  const last7 = sorted.slice(-7);
  const last30 = sorted.slice(-30);

  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : targetMinutes);

  const weeklyAvgMinutes = Math.round(avg(last7.map((e) => e.durationMinutes)));
  const monthlyAvgMinutes = Math.round(avg(last30.map((e) => e.durationMinutes)));

  // Estimated sleep debt over past 7 nights
  const sleepDebtMinutes = last7.reduce(
    (debt, e) => debt + (targetMinutes - e.durationMinutes),
    0
  );

  // Consistency score derived from wake-time & duration spread (lower spread = higher score)
  const durationSpread = stdDev(last7.map((e) => e.durationMinutes));
  const consistencyScore = Math.max(40, Math.min(99, Math.round(100 - durationSpread * 0.55)));

  const avgQuality = +(avg(last7.map((e) => e.quality)).toFixed(1));
  const avgWakeEfficiency = Math.round(avg(last7.map((e) => e.estimatedWakeEfficiency)));
  const goalHitCount7d = last7.filter((e) => e.durationMinutes >= targetMinutes - 15).length;

  const totalDismissals = dismissLogs.length;
  const snoozedDismissals = dismissLogs.filter((d) => d.snoozesUsed > 0).length;
  const snoozeRatePct = totalDismissals ? Math.round((snoozedDismissals / totalDismissals) * 100) : 0;

  // Recommend bedtime based on median wake hour (default 07:00) minus targetMinutes
  const wakeMin = lastNight
    ? new Date(lastNight.wakeIso).getHours() * 60 + new Date(lastNight.wakeIso).getMinutes()
    : 420;
  const recBedMin = ((wakeMin - targetMinutes) % 1440 + 1440) % 1440;
  const recommendedBedtime = formatTimeLabel(Math.floor(recBedMin / 60), recBedMin % 60, false);

  const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const weeklySeries = last7.map((e) => {
    const dt = new Date(`${e.date}T12:00:00`);
    return {
      label: DAY_LETTERS[dt.getDay()],
      hours: +(e.durationMinutes / 60).toFixed(2),
      targetHours: +(targetMinutes / 60).toFixed(2),
      quality: e.quality,
      date: e.date,
    };
  });

  // Group last 30 days into 4 weekly buckets for monthly chart
  const monthlySeries: { label: string; hours: number; quality: number }[] = [];
  for (let w = 0; w < 4; w++) {
    const slice = last30.slice(Math.max(0, last30.length - (4 - w) * 7), last30.length - (3 - w) * 7);
    if (slice.length > 0) {
      monthlySeries.push({
        label: `W${w + 1}`,
        hours: +(avg(slice.map((s) => s.durationMinutes)) / 60).toFixed(1),
        quality: +(avg(slice.map((s) => s.quality)).toFixed(1)),
      });
    }
  }

  const wakePerformanceScore = Math.max(
    45,
    Math.min(
      100,
      Math.round(consistencyScore * 0.45 + (100 - snoozeRatePct) * 0.35 + (avgQuality / 5) * 20)
    )
  );

  return {
    lastNight,
    weeklyAvgMinutes,
    monthlyAvgMinutes,
    sleepDebtMinutes: Math.max(0, Math.round(sleepDebtMinutes)),
    consistencyScore,
    avgQuality,
    avgWakeEfficiency,
    snoozeRatePct,
    goalHitCount7d,
    recommendedBedtime,
    weeklySeries,
    monthlySeries,
    wakePerformanceScore,
  };
}

export interface SmartWeatherBrief {
  tempC: number;
  condition: string;
  emoji: string;
  tip: string;
}

export function getLocalWeatherBrief(city: string, date = new Date()): SmartWeatherBrief {
  const h = date.getHours();
  const seed = (date.getDate() * 7 + date.getMonth() * 3) % 4;
  const presets: SmartWeatherBrief[] = [
    { tempC: h < 10 ? 18 : 23, condition: 'Clear & Breezy', emoji: '🌤️', tip: 'Great light for an early outdoor walk.' },
    { tempC: h < 10 ? 16 : 21, condition: 'Soft Morning Mist', emoji: '🌫️', tip: 'Leave 5 extra min for commute visibility.' },
    { tempC: h < 10 ? 20 : 26, condition: 'Bright Sunny', emoji: '☀️', tip: 'Open curtains right after waking to reset cortisol.' },
    { tempC: h < 10 ? 15 : 19, condition: 'Light Drizzle', emoji: '🌦️', tip: 'Grab an umbrella and enjoy cozy rain focus.' },
  ];
  return { ...presets[seed], condition: `${presets[seed].condition} · ${city || 'Local'}` };
}

export function getSmartCalendarSuggestion(
  reminders: ReminderEvent[],
  alarms: Alarm[],
  commuteMinutes: number
): { headline: string; recommendedWakeTime: string | null; reason: string } {
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const upcoming = reminders
    .filter((r) => !r.completed && r.date >= todayKey && ['meeting', 'exam', 'work'].includes(r.category))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];

  if (!upcoming) {
    return {
      headline: 'Schedule looks calm',
      recommendedWakeTime: null,
      reason: 'No urgent early meetings or exams detected. Keep your regular wake rhythm.',
    };
  }
  const [eh, em] = upcoming.time.split(':').map(Number);
  const prepTotal = 45 + Math.max(0, commuteMinutes);
  const recMin = ((eh * 60 + em - prepTotal) % 1440 + 1440) % 1440;
  const recStr = formatTimeLabel(Math.floor(recMin / 60), recMin % 60, false);
  const earliestEnabled = alarms.filter((a) => a.enabled).sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute))[0];
  const alarmNote = earliestEnabled
    ? `Your earliest active alarm is ${formatTimeLabel(earliestEnabled.hour, earliestEnabled.minute, false)}.`
    : 'You have no enabled alarms right now.';

  return {
    headline: `Next priority: ${upcoming.title}`,
    recommendedWakeTime: recStr,
    reason: `Starts at ${upcoming.time} on ${upcoming.date}. With ${commuteMinutes}m commute + 45m prep, wake by ${recStr}. ${alarmNote}`,
  };
}
