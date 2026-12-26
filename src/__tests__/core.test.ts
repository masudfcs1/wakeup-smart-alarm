import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  generateLocalAssistantReply,
  getDailyMotivationalMessage,
  parseNaturalLanguageAlarm,
} from '@/services/aiAssistant';
import { computeSleepAnalytics, getSmartCalendarSuggestion } from '@/services/analytics';
import {
  comparePhotoSignatures,
  computeMissionXp,
  escalateDifficulty,
  evaluateDismissSuspicion,
  generateMathQuestion,
  generateSolvableSlidingBoard,
  isSlidingSolved,
  speechSimilarity,
} from '@/services/missions';
import { hasAdminPermission } from '@/services/rbac';
import { createSeedDatabase, hashPasswordLocal } from '@/storage/seed';
import {
  angleDegToMinutes,
  computeNextAlarmTrigger,
  computeSleepDurationMinutes,
  describeRepeatRule,
  formatDurationHeroParts,
  formatTimeLabel,
  getNextUpcomingAlarm,
  isShiftOnDay,
  minutesToAngleDeg,
} from '@/utils/time';
import { alarmFormSchema, loginSchema, reminderSchema } from '@/utils/validation';

describe('Time & Alarm Scheduling Engine', () => {
  it('computes overnight sleep durations accurately', () => {
    assert.equal(computeSleepDurationMinutes(23, 0, 7, 0), 480);
    assert.equal(computeSleepDurationMinutes(23, 30, 7, 0), 450);
    assert.equal(computeSleepDurationMinutes(0, 30, 8, 0), 450);
    assert.deepEqual(formatDurationHeroParts(450), { hours: '07', mins: '30' });
  });

  it('maps circular sleep dial angles cleanly round-trip', () => {
    for (const mins of [0, 90, 360, 420, 720, 1080, 1380]) {
      const deg = minutesToAngleDeg(mins);
      assert.equal(angleDegToMinutes(deg, 5), mins);
    }
  });

  it('skips weekends for weekday alarms and respects holiday exceptions', () => {
    const db = createSeedDatabase();
    const alarm = {
      ...db.alarms[0],
      hour: 7,
      minute: 0,
      enabled: true,
      repeatType: 'weekdays' as const,
      daysOfWeek: [1, 2, 3, 4, 5],
      skipHolidays: true,
    };
    // Saturday 2026-12-26 10:00 → should skip Sat & Sun and hit Monday 2026-12-28
    const sat = new Date(2026, 11, 26, 10, 0, 0);
    const next = computeNextAlarmTrigger(alarm, sat, []);
    assert.ok(next !== null);
    assert.equal(next!.getDay(), 1);
    assert.equal(next!.getDate(), 28);

    // If Monday is a holiday exception, should skip to Tuesday 2026-12-29
    const nextSkip = computeNextAlarmTrigger(alarm, sat, [
      { id: 'h1', date: '2026-12-28', label: 'Holiday', skipAlarms: true },
    ]);
    assert.ok(nextSkip !== null);
    assert.equal(nextSkip!.getDate(), 29);
  });

  it('evaluates shift-worker on/off rotation deterministically', () => {
    assert.equal(isShiftOnDay(new Date('2026-12-01T12:00:00'), '2026-12-01', 4, 4), true);
    assert.equal(isShiftOnDay(new Date('2026-12-04T12:00:00'), '2026-12-01', 4, 4), true);
    assert.equal(isShiftOnDay(new Date('2026-12-05T12:00:00'), '2026-12-01', 4, 4), false);
    assert.equal(isShiftOnDay(new Date('2026-12-09T12:00:00'), '2026-12-01', 4, 4), true);
  });

  it('picks the earliest upcoming enabled alarm and formats repeat rules', () => {
    const db = createSeedDatabase();
    const soon = getNextUpcomingAlarm(db.alarms, new Date(2026, 11, 28, 6, 0, 0), []);
    assert.ok(soon !== null);
    assert.equal(soon!.alarm.id, 'alm_3'); // 06:30 Mon/Wed/Fri before 08:00
    assert.equal(describeRepeatRule(db.alarms[0]), 'Mon-Fri');
    assert.equal(formatTimeLabel(8, 0, false), '08:00 AM');
    assert.equal(formatTimeLabel(16, 0, true), '16:00');
  });
});

describe('Wake-Up Missions & Anti-Cheat Engine', () => {
  it('generates exact integer answers for all math operations and difficulties', () => {
    for (const diff of ['easy', 'medium', 'hard', 'expert'] as const) {
      for (const op of ['add', 'sub', 'mul', 'div'] as const) {
        const q = generateMathQuestion(diff, [op], () => 0.42);
        assert.ok(Number.isInteger(q.answer));
        assert.equal(q.op, op);
      }
    }
  });

  it('evaluates sliding puzzle solved state and creates shuffled boards', () => {
    assert.equal(isSlidingSolved([1, 2, 3, 4, 5, 6, 7, 8, 0]), true);
    assert.equal(isSlidingSolved([1, 2, 3, 4, 5, 6, 8, 7, 0]), false);
    const board = generateSolvableSlidingBoard(12);
    assert.equal(board.length, 9);
    assert.deepEqual([...board].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('scores voice similarity and photo signatures accurately', () => {
    assert.equal(speechSimilarity('I am awake focused and ready', 'I am awake focused and ready'), 1);
    assert.equal(speechSimilarity('I am awake', 'I am awake focused and ready'), 0.5);
    assert.ok(comparePhotoSignatures([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]) > 0.99);
    assert.ok(comparePhotoSignatures([1, 0, 0], [0, 0, 1]) < 0.1);
  });

  it('flags suspicious dismissals and escalates difficulty after snooze', () => {
    assert.equal(escalateDifficulty('easy'), 'medium');
    assert.equal(escalateDifficulty('medium'), 'hard');
    assert.equal(escalateDifficulty('hard'), 'expert');

    const fast = evaluateDismissSuspicion(2, [{ id: 'm', type: 'math', difficulty: 'easy' }], 'mission', 0);
    assert.equal(fast.suspicious, true);
    const emergency = evaluateDismissSuspicion(30, [], 'emergency', 0);
    assert.equal(emergency.suspicious, true);
    const clean = evaluateDismissSuspicion(25, [{ id: 'm', type: 'math', difficulty: 'medium' }], 'mission', 0);
    assert.equal(clean.suspicious, false);
    assert.ok(computeMissionXp([{ id: 'm', type: 'math', difficulty: 'medium' }], 0) >= 65);
  });
});

describe('Local AI Assistant & Sleep Analytics', () => {
  it('parses natural-language alarm requests accurately', () => {
    const d1 = parseNaturalLanguageAlarm('Wake me up every weekday at 6:30 AM with a math mission');
    assert.ok(d1 !== null);
    assert.equal(d1!.hour, 6);
    assert.equal(d1!.minute, 30);
    assert.equal(d1!.repeatType, 'weekdays');
    assert.equal(d1!.missionType, 'math');

    const d2 = parseNaturalLanguageAlarm('Set weekend alarm at 9:15 pm with shake');
    assert.ok(d2 !== null);
    assert.equal(d2!.hour, 21);
    assert.equal(d2!.minute, 15);
    assert.equal(d2!.repeatType, 'weekends');
    assert.equal(d2!.missionType, 'shake');

    const d3 = parseNaturalLanguageAlarm('Alarm Mon Wed Fri at 7am smart window 20 min');
    assert.ok(d3 !== null);
    assert.deepEqual(d3!.daysOfWeek, [1, 3, 5]);
    assert.equal(d3!.wakeWindowMinutes, 20);
  });

  it('generates weekly sleep report and smart calendar recommendation from seed DB', () => {
    const db = createSeedDatabase();
    const analytics = computeSleepAnalytics(db.sleepEntries, db.dismissLogs, db.sleepTargetMinutes);
    assert.equal(analytics.weeklySeries.length, 7);
    assert.ok(analytics.consistencyScore >= 40 && analytics.consistencyScore <= 100);

    const reply = generateLocalAssistantReply('Show my weekly sleep report', db.sleepEntries, db.dismissLogs, db.sleepTargetMinutes);
    assert.ok(reply.reportData);
    assert.ok(getDailyMotivationalMessage().length > 15);

    const cal = getSmartCalendarSuggestion(db.reminders, db.alarms, 25);
    assert.ok(cal.headline.length > 0);
  });
});

describe('Validation, RBAC & Seed Integrity', () => {
  it('validates login, alarm, and reminder schemas with Zod', () => {
    assert.equal(loginSchema.safeParse({ email: 'maya@wakeup.app', password: 'secret' }).success, true);
    assert.equal(loginSchema.safeParse({ email: 'bad', password: '123' }).success, false);
    assert.equal(
      alarmFormSchema.safeParse({
        label: 'Morning',
        hour: 7,
        minute: 30,
        bedtimeHour: 23,
        bedtimeMinute: 0,
        repeatType: 'weekdays',
        daysOfWeek: [1, 2, 3, 4, 5],
        volume: 0.8,
        gradualVolume: true,
        soundEnabled: true,
        vibration: true,
        flashlight: false,
        voiceAnnouncement: true,
        weatherMessageEnabled: true,
        wakeWindowMinutes: 15,
      }).success,
      true
    );
    assert.equal(
      reminderSchema.safeParse({
        title: 'Exam',
        description: 'Room 101',
        category: 'exam',
        date: '2026-12-30',
        time: '09:00',
        repeat: 'none',
        notifyBeforeMin: 30,
      }).success,
      true
    );
  });

  it('enforces RBAC permissions across all 5 admin roles', () => {
    assert.equal(hasAdminPermission('SUPER_ADMIN', 'manage_billing'), true);
    assert.equal(hasAdminPermission('ADMIN', 'manage_billing'), false);
    assert.equal(hasAdminPermission('ADMIN', 'manage_users'), true);
    assert.equal(hasAdminPermission('SUPPORT', 'manage_tickets'), true);
    assert.equal(hasAdminPermission('SUPPORT', 'manage_flags'), false);
    assert.equal(hasAdminPermission('CONTENT_MANAGER', 'manage_content'), true);
    assert.equal(hasAdminPermission('ANALYST', 'view_audit'), true);
    assert.equal(hasAdminPermission('ANALYST', 'manage_users'), false);
  });

  it('produces deterministic local password hashes and complete seed database', () => {
    assert.equal(hashPasswordLocal('wakeup123'), hashPasswordLocal('wakeup123'));
    assert.notEqual(hashPasswordLocal('wakeup123'), hashPasswordLocal('other'));
    const db = createSeedDatabase();
    assert.ok(db.alarms.length >= 4);
    assert.ok(db.sleepEntries.length >= 28);
    assert.ok(db.sounds.length >= 12);
    assert.ok(db.admin.users.length >= 6);
  });
});
