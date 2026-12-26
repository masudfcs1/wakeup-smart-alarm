import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { createSeedDatabase } from '@/storage/seed';
import type { WakeUpDatabase } from '@/types/models';

const STORAGE_KEY = 'wakeup:db:v1';
const SQLITE_DB_NAME = 'wakeup_local.db';

let sqliteReady = false;
let sqliteDb: { execAsync: (q: string) => Promise<void>; runAsync: (q: string, p?: unknown[]) => Promise<unknown>; getFirstAsync: <T>(q: string, p?: unknown[]) => Promise<T | null> } | null = null;

async function ensureSqliteMirror() {
  if (Platform.OS === 'web' || sqliteReady) return;
  try {
    const SQLite = await import('expo-sqlite');
    const db = await SQLite.openDatabaseAsync(SQLITE_DB_NAME);
    await db.execAsync(
      'CREATE TABLE IF NOT EXISTS wakeup_kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at TEXT NOT NULL);'
    );
    sqliteDb = db;
    sqliteReady = true;
  } catch {
    // Gracefully stay on AsyncStorage if SQLite isn't available in current runtime
    sqliteDb = null;
    sqliteReady = true;
  }
}

async function writeMirror(json: string) {
  await AsyncStorage.setItem(STORAGE_KEY, json);
  if (Platform.OS !== 'web') {
    try {
      await ensureSqliteMirror();
      if (sqliteDb) {
        await sqliteDb.runAsync(
          'INSERT OR REPLACE INTO wakeup_kv (key, value, updated_at) VALUES (?, ?, ?);',
          [STORAGE_KEY, json, new Date().toISOString()]
        );
      }
    } catch {
      // AsyncStorage already succeeded
    }
  }
}

async function readMirror(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) return raw;
  } catch {
    // fallback to sqlite mirror
  }
  if (Platform.OS !== 'web') {
    try {
      await ensureSqliteMirror();
      if (sqliteDb) {
        const row = await sqliteDb.getFirstAsync<{ value: string }>(
          'SELECT value FROM wakeup_kv WHERE key = ?;',
          [STORAGE_KEY]
        );
        if (row?.value) return row.value;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function loadDatabase(): Promise<WakeUpDatabase> {
  const raw = await readMirror();
  if (!raw) {
    const seed = createSeedDatabase();
    await writeMirror(JSON.stringify(seed));
    return seed;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<WakeUpDatabase>;
    const seed = createSeedDatabase();
    // Safe shallow merge so schema updates never wipe user data or leave undefined slices
    return {
      ...seed,
      ...parsed,
      onboarding: { ...seed.onboarding, ...(parsed.onboarding ?? {}) },
      healthIntegration: { ...seed.healthIntegration, ...(parsed.healthIntegration ?? {}) },
      gamification: { ...seed.gamification, ...(parsed.gamification ?? {}) },
      subscription: { ...seed.subscription, ...(parsed.subscription ?? {}) },
      settings: {
        ...seed.settings,
        ...(parsed.settings ?? {}),
        travelMode: { ...seed.settings.travelMode, ...(parsed.settings?.travelMode ?? {}) },
        shiftWorkerMode: { ...seed.settings.shiftWorkerMode, ...(parsed.settings?.shiftWorkerMode ?? {}) },
        examPrepMode: { ...seed.settings.examPrepMode, ...(parsed.settings?.examPrepMode ?? {}) },
        deepWorkMode: { ...seed.settings.deepWorkMode, ...(parsed.settings?.deepWorkMode ?? {}) },
      },
      admin: { ...seed.admin, ...(parsed.admin ?? {}) },
    };
  } catch {
    const seed = createSeedDatabase();
    await writeMirror(JSON.stringify(seed));
    return seed;
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingPayload: string | null = null;

export function scheduleSaveDatabase(db: WakeUpDatabase, immediate = false): Promise<void> {
  pendingPayload = JSON.stringify(db);
  if (immediate) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    const payload = pendingPayload;
    pendingPayload = null;
    return writeMirror(payload);
  }
  return new Promise((resolve) => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      saveTimer = null;
      const payload = pendingPayload;
      pendingPayload = null;
      if (payload) {
        await writeMirror(payload);
      }
      resolve();
    }, 180);
  });
}

export async function resetDatabase(): Promise<WakeUpDatabase> {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  pendingPayload = null;
  const seed = createSeedDatabase();
  await writeMirror(JSON.stringify(seed));
  return seed;
}

export async function clearAllStorage(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
  if (Platform.OS !== 'web') {
    try {
      await ensureSqliteMirror();
      if (sqliteDb) {
        await sqliteDb.runAsync('DELETE FROM wakeup_kv WHERE key = ?;', [STORAGE_KEY]);
      }
    } catch {
      // ignore
    }
  }
}

export async function exportDatabaseJson(db: WakeUpDatabase): Promise<string> {
  return JSON.stringify(db, null, 2);
}

export function getStorageEngineLabel(): string {
  return Platform.OS === 'web'
    ? 'Local Storage (AsyncStorage / Web)'
    : 'Local Dual-Engine (AsyncStorage + SQLite mirror)';
}
