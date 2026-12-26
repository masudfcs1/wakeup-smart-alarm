import type {
  DismissLog,
  MissionType,
  NLAlarmDraft,
  RepeatType,
  SleepEntry,
} from '@/types/models';
import { computeSleepAnalytics } from '@/services/analytics';
import { formatDurationShort, formatTimeLabel } from '@/utils/time';

const MOTIVATIONAL_QUOTES = [
  'Win the first 10 minutes of the morning and the rest of the day follows your rhythm.',
  'Consistency beats perfection — a steady bedtime is your quiet superpower.',
  'Sunlight, water, and one clear goal. Everything else can wait.',
  'Every snooze you skip is a promise you keep to your future self.',
  'Rest deeply tonight so tomorrow feels effortless.',
  'Great mornings start the evening before with a calm wind-down.',
  'One small mission completed builds momentum that lasts all afternoon.',
];

export function getDailyMotivationalMessage(date = new Date()): string {
  const dayOfYear = Math.floor(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(date.getFullYear(), 0, 0)) /
      86_400_000
  );
  return MOTIVATIONAL_QUOTES[dayOfYear % MOTIVATIONAL_QUOTES.length];
}

const DAY_TOKENS: Record<string, number> = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

/**
 * Local deterministic Natural-Language Alarm Parser.
 * Example inputs:
 * - "Wake me up every weekday at 6:30 AM"
 * - "Alarm at 7:15 am tomorrow with math mission"
 * - "Set 9am weekend alarm with shake"
 * - "Wake me Mon Wed Fri at 6:00 AM"
 */
export function parseNaturalLanguageAlarm(input: string): NLAlarmDraft | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;

  const hasAlarmIntent = /\b(wake|alarm|remind me|get up|set)\b/.test(text) || /\b\d{1,2}(:\d{2})?\s*(am|pm)\b/.test(text);
  if (!hasAlarmIntent) return null;

  // Extract time
  const timeMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  if (!timeMatch) return null;

  let hour = parseInt(timeMatch[1], 10);
  const minute = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
  const meridiem = timeMatch[3];
  if (Number.isNaN(hour) || Number.isNaN(minute) || minute > 59 || hour > 23) return null;

  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;
  if (!meridiem && hour >= 1 && hour <= 11 && /\b(morning|dawn|early|am)\b/.test(text)) {
    // Keep AM
  } else if (!meridiem && /\b(evening|night|tonight|afternoon)\b/.test(text) && hour < 12) {
    hour += 12;
  }

  // Extract recurrence
  let repeatType: RepeatType = 'once';
  let daysOfWeek: number[] = [];

  if (/weekday|workday|mon-fri|mon to fri/.test(text)) {
    repeatType = 'weekdays';
    daysOfWeek = [1, 2, 3, 4, 5];
  } else if (/weekend/.test(text)) {
    repeatType = 'weekends';
    daysOfWeek = [0, 6];
  } else if (/every day|everyday|daily/.test(text)) {
    repeatType = 'daily';
    daysOfWeek = [0, 1, 2, 3, 4, 5, 6];
  } else {
    const matchedDays = new Set<number>();
    for (const [token, idx] of Object.entries(DAY_TOKENS)) {
      if (new RegExp(`\\b${token}\\b`).test(text)) {
        matchedDays.add(idx);
      }
    }
    if (matchedDays.size > 0) {
      repeatType = 'custom';
      daysOfWeek = [...matchedDays].sort((a, b) => a - b);
    }
  }

  // Extract optional mission type
  let missionType: MissionType | undefined;
  const missionKeywords: [RegExp, MissionType][] = [
    [/\bmath|equation|calculat/, 'math'],
    [/\bshake/, 'shake'],
    [/\bphoto|picture/, 'photo'],
    [/\bqr\b/, 'qr'],
    [/\bbarcode/, 'barcode'],
    [/\bmemory|pattern|card/, 'memory'],
    [/\btyp(e|ing)|sentence/, 'typing'],
    [/\bwalk|step/, 'walking'],
    [/\bsquat/, 'squat'],
    [/\bvoice|speak|say/, 'voice'],
    [/\bpuzzle|word|sliding/, 'puzzle'],
  ];
  for (const [rx, mt] of missionKeywords) {
    if (rx.test(text)) {
      missionType = mt;
      break;
    }
  }

  // Extract smart wake window if mentioned
  const windowMatch = text.match(/(\d{1,2})\s*(min|minute).*window|window.*?(\d{1,2})/);
  const wakeWindowMinutes = windowMatch ? Math.min(45, parseInt(windowMatch[1] || windowMatch[3], 10)) : 0;

  // Extract friendly label
  let label = 'Smart AI Alarm';
  const namedMatch = input.match(/(?:for|called|named|labeled)\s+([a-zA-Z0-9 '&-]{2,32})/i);
  if (namedMatch?.[1]) {
    label = namedMatch[1].trim().replace(/[.!?]+$/, '');
  } else if (repeatType === 'weekdays') {
    label = 'Weekday Wake-Up';
  } else if (repeatType === 'weekends') {
    label = 'Weekend Rest';
  } else if (missionType) {
    label = `${missionType.charAt(0).toUpperCase() + missionType.slice(1)} Alarm`;
  }

  const timeStr = formatTimeLabel(hour, minute, false);
  const repeatStr =
    repeatType === 'weekdays'
      ? 'Mon–Fri'
      : repeatType === 'weekends'
        ? 'Weekends'
        : repeatType === 'daily'
          ? 'every day'
          : repeatType === 'custom'
            ? `${daysOfWeek.length} selected days`
            : 'once';

  return {
    label,
    hour,
    minute,
    repeatType,
    daysOfWeek,
    missionType,
    wakeWindowMinutes,
    summary: `${label} at ${timeStr} (${repeatStr})${missionType ? ` · ${missionType} mission` : ''}${wakeWindowMinutes ? ` · ${wakeWindowMinutes}m smart window` : ''}`,
  };
}

export interface AssistantReply {
  content: string;
  suggestedAlarm?: NLAlarmDraft;
  reportData?: {
    avgHours: number;
    consistency: number;
    snoozeRate: number;
    topInsight: string;
  };
}

export function generateLocalAssistantReply(
  prompt: string,
  sleepEntries: SleepEntry[],
  dismissLogs: DismissLog[],
  sleepTargetMinutes: number
): AssistantReply {
  const lower = prompt.toLowerCase();
  const analytics = computeSleepAnalytics(sleepEntries, dismissLogs, sleepTargetMinutes);

  // 1. Check natural language alarm creation first
  const draft = parseNaturalLanguageAlarm(prompt);
  if (draft) {
    return {
      content: `Got it! I parsed your request into this local alarm draft. Confirm below to save & schedule it right away:`,
      suggestedAlarm: draft,
    };
  }

  // 2. Weekly sleep report request
  if (/report|summary|weekly|analytics|score|debt/.test(lower)) {
    const avgHrs = +(analytics.weeklyAvgMinutes / 60).toFixed(1);
    const topInsight =
      analytics.sleepDebtMinutes > 60
        ? `You carry ${formatDurationShort(analytics.sleepDebtMinutes)} of estimated sleep debt. Shift bedtime 25 min earlier tonight.`
        : analytics.consistencyScore >= 82
          ? `Strong rhythm! Your bedtime variance stays low — keep protecting your wind-down curfew.`
          : `Consistency is ${analytics.consistencyScore}/100. Anchoring your wake time within ±20 min boosts alertness.`;

    return {
      content: `Here is your live local Sleep Report based on your last ${Math.min(7, sleepEntries.length)} logged nights (note: sleep efficiency values are estimates from logged timing, not medical diagnostics):`,
      reportData: {
        avgHours: avgHrs,
        consistency: analytics.consistencyScore,
        snoozeRate: analytics.snoozeRatePct,
        topInsight,
      },
    };
  }

  // 3. Bedtime recommendation
  if (/bedtime|when should i sleep|sleep time|target/.test(lower)) {
    return {
      content: `For a ${formatDurationShort(sleepTargetMinutes)} goal and your typical morning routine, aim to be winding down by ${analytics.recommendedBedtime} (lights dimmed 30 min prior, brown/pink noise optional). Your recent average is ${formatDurationShort(analytics.weeklyAvgMinutes)}.`,
    };
  }

  // 4. Jet lag / travel mode
  if (/jet\s?lag|travel|flight|timezone/.test(lower)) {
    return {
      content: `To smooth a timezone shift: shift bedtime 45–60 min toward your destination each day starting 3 days prior, get bright outdoor light right after waking at destination morning, and toggle Travel Mode in Settings → Modes so your alarms auto-shift cleanly.`,
    };
  }

  // 5. Snooze / mission advice
  if (/snooze|oversleep|can't wake|cant wake|mission/.test(lower)) {
    return {
      content: `Your snooze rate is ${analytics.snoozeRatePct}%. To break the snooze loop: disable snooze or set max 1 attempt, require a Math mini-mission to snooze, and pair a Walking or QR Bathroom mission so you physically leave the bed.`,
    };
  }

  // 6. Routine / productivity advice
  if (/routine|morning|habit|focus|study|exam/.test(lower)) {
    return {
      content: `Try this 25-min Mint Morning sequence: (1) Open curtains immediately, (2) 500ml cool water, (3) 10 min light stretch, (4) 5 min box breathing, (5) Pick your top 3 priorities before social apps. You can activate it inside Habits & Routines!`,
    };
  }

  return {
    content: `I'm tracking ${sleepEntries.length} sleep logs (weekly avg ${formatDurationShort(analytics.weeklyAvgMinutes)}, consistency ${analytics.consistencyScore}%). Try asking:\n• "Wake me up every weekday at 6:30 AM with a math mission"\n• "Show my weekly sleep report"\n• "When should I go to bed tonight?"\n• "Help me beat jet lag"`,
  };
}
