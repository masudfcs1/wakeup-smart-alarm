import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name (at least 2 characters)'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const alarmFormSchema = z.object({
  label: z.string().trim().min(1, 'Alarm label is required').max(48, 'Keep label under 48 characters'),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  bedtimeHour: z.number().int().min(0).max(23),
  bedtimeMinute: z.number().int().min(0).max(59),
  repeatType: z.enum(['once', 'daily', 'weekdays', 'weekends', 'workdays', 'custom', 'interval', 'shift']),
  daysOfWeek: z.array(z.number().int().min(0).max(6)),
  volume: z.number().min(0).max(1),
  gradualVolume: z.boolean(),
  soundEnabled: z.boolean(),
  vibration: z.boolean(),
  flashlight: z.boolean(),
  voiceAnnouncement: z.boolean(),
  weatherMessageEnabled: z.boolean(),
  wakeWindowMinutes: z.number().int().min(0).max(60),
});

export const reminderSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(60),
  description: z.string().max(180),
  category: z.enum(['event', 'exam', 'work', 'medication', 'meeting', 'birthday', 'task']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:mm format'),
  repeat: z.enum(['none', 'daily', 'weekly', 'monthly', 'yearly']),
  notifyBeforeMin: z.number().int().min(0).max(1440),
});

export const supportTicketSchema = z.object({
  userEmail: z.string().trim().email('Enter a valid email'),
  subject: z.string().trim().min(3, 'Subject is too short').max(80),
  message: z.string().trim().min(6, 'Please add a short description').max(500),
  category: z.enum(['alarm', 'mission', 'billing', 'sleep', 'feedback']),
  priority: z.enum(['low', 'medium', 'high']),
});

export const backupImportSchema = z.object({
  schemaVersion: z.number().int().positive(),
  alarms: z.array(z.any()),
  sleepEntries: z.array(z.any()),
  settings: z.record(z.string(), z.any()),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type AlarmFormInput = z.infer<typeof alarmFormSchema>;
export type ReminderInput = z.infer<typeof reminderSchema>;
export type SupportTicketInput = z.infer<typeof supportTicketSchema>;
