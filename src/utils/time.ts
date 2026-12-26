import type { Alarm, HolidayException } from '@/types/models';

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_MIN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function formatClockParts(hour: number, minute: number, use24Hour = false): {
  time: string;
  period: string;
  hourStr: string;
  minStr: string;
} {
  const h = ((hour % 24) + 24) % 24;
  const m = ((minute % 60) + 60) % 60;
  if (use24Hour) {
    return { time: `${pad2(h)}:${pad2(m)}`, period: '', hourStr: pad2(h), minStr: pad2(m) };
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { time: `${pad2(h12)}:${pad2(m)}`, period, hourStr: pad2(h12), minStr: pad2(m) };
}

export function formatTimeLabel(hour: number, minute: number, use24Hour = false): string {
  const parts = formatClockParts(hour, minute, use24Hour);
  return parts.period ? `${parts.time} ${parts.period}` : parts.time;
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function computeSleepDurationMinutes(
  bedHour: number,
  bedMinute: number,
  wakeHour: number,
  wakeMinute: number
): number {
  const bedTotal = bedHour * 60 + bedMinute;
  const wakeTotal = wakeHour * 60 + wakeMinute;
  let diff = wakeTotal - bedTotal;
  if (diff <= 0) diff += 1440;
  return diff;
}

export function formatDurationShort(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

export function formatDurationHeroParts(totalMinutes: number): { hours: string; mins: string } {
  const mins = Math.max(0, Math.round(totalMinutes));
  return {
    hours: pad2(Math.floor(mins / 60)),
    mins: pad2(mins % 60),
  };
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return '0m';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${pad2(secs)}s`;
  return `${secs}s`;
}

export function formatSecondsTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${pad2(h)}:${pad2(m)}:${pad2(rem)}`;
  return `${pad2(m)}:${pad2(rem)}`;
}

export function describeRepeatRule(alarm: Pick<Alarm, 'repeatType' | 'daysOfWeek' | 'intervalDays' | 'oneTimeDate' | 'shiftPattern'>): string {
  switch (alarm.repeatType) {
    case 'once':
      return alarm.oneTimeDate ? `Once · ${alarm.oneTimeDate}` : 'One time';
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Mon-Fri';
    case 'workdays':
      return 'Every weekdays';
    case 'weekends':
      return 'Weekends';
    case 'interval':
      return `Every ${alarm.intervalDays ?? 2} days`;
    case 'shift':
      return `${alarm.shiftPattern?.onDays ?? 4} on / ${alarm.shiftPattern?.offDays ?? 4} off`;
    case 'custom': {
      const sorted = [...alarm.daysOfWeek].sort((a, b) => a - b);
      if (sorted.length === 7) return 'Every day';
      if (sorted.join(',') === '1,2,3,4,5') return 'Mon-Fri';
      if (sorted.join(',') === '0,6') return 'Weekends';
      if (sorted.length === 0) return 'One time';
      return sorted.map((d) => WEEKDAY_SHORT[d]).join(', ');
    }
    default:
      return 'Custom';
  }
}

export function isShiftOnDay(date: Date, startDate: string, onDays: number, offDays: number): boolean {
  const cycle = Math.max(1, onDays + offDays);
  const start = new Date(`${startDate}T00:00:00`);
  const diffDays = Math.floor((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - start.getTime()) / 86_400_000);
  const mod = ((diffDays % cycle) + cycle) % cycle;
  return mod < onDays;
}

export function isDateSkippedByHoliday(dateKey: string, exceptions: HolidayException[]): boolean {
  return exceptions.some((h) => h.skipAlarms && h.date === dateKey);
}

/** Compute the next Date when an enabled alarm will fire, respecting repeat rules and holiday exceptions. */
export function computeNextAlarmTrigger(
  alarm: Alarm,
  fromDate: Date = new Date(),
  holidayExceptions: HolidayException[] = [],
  timezoneOffsetHours = 0
): Date | null {
  if (!alarm.enabled) return null;

  const base = new Date(fromDate.getTime());
  const effectiveHour = (((alarm.hour + timezoneOffsetHours) % 24) + 24) % 24;

  if (alarm.repeatType === 'once') {
    const candidate = alarm.oneTimeDate
      ? new Date(`${alarm.oneTimeDate}T${pad2(effectiveHour)}:${pad2(alarm.minute)}:00`)
      : new Date(base.getFullYear(), base.getMonth(), base.getDate(), effectiveHour, alarm.minute, 0, 0);
    if (!alarm.oneTimeDate && candidate.getTime() <= base.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate.getTime() > base.getTime() ? candidate : null;
  }

  // Search up to 366 days ahead for the next valid firing day
  for (let offset = 0; offset < 366; offset++) {
    const candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, effectiveHour, alarm.minute, 0, 0);
    if (candidate.getTime() <= base.getTime()) continue;

    const dateKey = formatDateKey(candidate);
    if (alarm.skipHolidays && isDateSkippedByHoliday(dateKey, holidayExceptions)) {
      continue;
    }

    const dow = candidate.getDay();
    let matches = false;
    switch (alarm.repeatType) {
      case 'daily':
        matches = true;
        break;
      case 'weekdays':
      case 'workdays':
        matches = dow >= 1 && dow <= 5;
        break;
      case 'weekends':
        matches = dow === 0 || dow === 6;
        break;
      case 'custom':
        matches = alarm.daysOfWeek.length === 0 ? true : alarm.daysOfWeek.includes(dow);
        break;
      case 'interval': {
        const interval = Math.max(1, alarm.intervalDays ?? 2);
        matches = offset % interval === 0;
        break;
      }
      case 'shift': {
        const pattern = alarm.shiftPattern ?? { onDays: 4, offDays: 4, startDate: formatDateKey(base) };
        matches = isShiftOnDay(candidate, pattern.startDate, pattern.onDays, pattern.offDays);
        break;
      }
    }
    if (matches) return candidate;
  }
  return null;
}

export function getNextUpcomingAlarm(
  alarms: Alarm[],
  now: Date = new Date(),
  holidayExceptions: HolidayException[] = [],
  timezoneOffsetHours = 0
): { alarm: Alarm; triggerAt: Date; remainingMs: number } | null {
  let best: { alarm: Alarm; triggerAt: Date; remainingMs: number } | null = null;
  for (const alarm of alarms) {
    const triggerAt = computeNextAlarmTrigger(alarm, now, holidayExceptions, timezoneOffsetHours);
    if (!triggerAt) continue;
    const remainingMs = triggerAt.getTime() - now.getTime();
    if (!best || remainingMs < best.remainingMs) {
      best = { alarm, triggerAt, remainingMs };
    }
  }
  return best;
}

/** Circular 12-hour/24-hour clock dial helpers (24h full circle for intuitive bedtime->wake arc). */
export function minutesToAngleDeg(totalMinutes: number): number {
  const norm = ((totalMinutes % 1440) + 1440) % 1440;
  return (norm / 1440) * 360 - 90; // 00:00 at top (12 o'clock)
}

export function angleDegToMinutes(angleDeg: number, stepMinutes = 5): number {
  const norm = (((angleDeg + 90) % 360) + 360) % 360;
  const raw = (norm / 360) * 1440;
  return (Math.round(raw / stepMinutes) * stepMinutes) % 1440;
}

export function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

export function describeArcPath(cx: number, cy: number, radius: number, startAngleDeg: number, endAngleDeg: number): string {
  let sweep = endAngleDeg - startAngleDeg;
  if (sweep <= 0) sweep += 360;
  const clamped = Math.min(sweep, 359.5);
  const start = polarToCartesian(cx, cy, radius, startAngleDeg);
  const end = polarToCartesian(cx, cy, radius, startAngleDeg + clamped);
  const largeArcFlag = clamped > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}
