import type { Difficulty, MissionConfig, MissionType } from '@/types/models';

export interface MissionMeta {
  type: MissionType;
  label: string;
  shortLabel: string;
  description: string;
  emoji: string;
  isPremium: boolean;
  requiresCamera?: boolean;
  requiresSensor?: boolean;
  requiresMic?: boolean;
  accentColor: string;
  baseXp: number;
}

export const MISSION_CATALOG: MissionMeta[] = [
  { type: 'math', label: 'Mathematics', shortLabel: 'Math', description: 'Solve randomized arithmetic under time pressure', emoji: '🧮', isPremium: false, accentColor: '#24CF6C', baseXp: 50 },
  { type: 'shake', label: 'Shake Phone', shortLabel: 'Shake', description: 'Shake your device vigorously to wake your body', emoji: '📳', isPremium: false, requiresSensor: true, accentColor: '#41B8F5', baseXp: 40 },
  { type: 'typing', label: 'Typing Phrase', shortLabel: 'Type', description: 'Type a mindful morning sentence accurately', emoji: '⌨️', isPremium: false, accentColor: '#8B5CF6', baseXp: 45 },
  { type: 'memory', label: 'Memory Match', shortLabel: 'Memory', description: 'Repeat color/number patterns or match cards', emoji: '🧠', isPremium: false, accentColor: '#EC4899', baseXp: 55 },
  { type: 'puzzle', label: 'Brain Puzzle', shortLabel: 'Puzzle', description: 'Sliding tiles, jigsaw swap, word scramble or logic', emoji: '🧩', isPremium: false, accentColor: '#F59E0B', baseXp: 65 },
  { type: 'qr', label: 'QR Code Scan', shortLabel: 'QR', description: 'Walk to bathroom/kitchen and scan your saved QR', emoji: '📱', isPremium: false, requiresCamera: true, accentColor: '#10B981', baseXp: 70 },
  { type: 'barcode', label: 'Barcode Scan', shortLabel: 'Barcode', description: 'Scan a registered product barcode to prove you are up', emoji: '🏷️', isPremium: true, requiresCamera: true, accentColor: '#06B6D4', baseXp: 70 },
  { type: 'photo', label: 'Photo Match', shortLabel: 'Photo', description: 'Take a live photo matching a registered spot', emoji: '📸', isPremium: true, requiresCamera: true, accentColor: '#F97316', baseXp: 75 },
  { type: 'walking', label: 'Walk Steps', shortLabel: 'Walk', description: 'Get moving with pedometer step verification', emoji: '👟', isPremium: true, requiresSensor: true, accentColor: '#22C55E', baseXp: 65 },
  { type: 'squat', label: 'Squat Reps', shortLabel: 'Squat', description: 'Perform squats with motion/camera-guided tracking', emoji: '🏋️', isPremium: true, requiresSensor: true, accentColor: '#EF4444', baseXp: 85 },
  { type: 'voice', label: 'Voice Affirmation', shortLabel: 'Voice', description: 'Speak the wake-up phrase clearly aloud', emoji: '🎙️', isPremium: true, requiresMic: true, accentColor: '#6366F1', baseXp: 55 },
];

export const MISSION_META_MAP: Record<MissionType, MissionMeta> = Object.fromEntries(
  MISSION_CATALOG.map((m) => [m.type, m])
) as Record<MissionType, MissionMeta>;

export function escalateDifficulty(d: Difficulty): Difficulty {
  if (d === 'easy') return 'medium';
  if (d === 'medium') return 'hard';
  return 'expert';
}

export function createDefaultMission(type: MissionType, difficulty: Difficulty = 'medium'): MissionConfig {
  const id = `ms_${type}_${Date.now()}_${Math.floor(Math.random() * 999)}`;
  switch (type) {
    case 'math':
      return {
        id,
        type,
        difficulty,
        questionCount: difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : difficulty === 'hard' ? 4 : 5,
        timeLimitSec: difficulty === 'easy' ? 60 : difficulty === 'medium' ? 45 : 35,
        penaltySec: difficulty === 'easy' ? 3 : 5,
        operations: difficulty === 'easy' ? ['add', 'sub'] : ['add', 'sub', 'mul', 'div'],
      };
    case 'shake':
      return { id, type, difficulty, targetCount: difficulty === 'easy' ? 12 : difficulty === 'medium' ? 20 : difficulty === 'hard' ? 35 : 50 };
    case 'walking':
      return { id, type, difficulty, targetCount: difficulty === 'easy' ? 10 : difficulty === 'medium' ? 20 : difficulty === 'hard' ? 35 : 50 };
    case 'squat':
      return { id, type, difficulty, targetCount: difficulty === 'easy' ? 5 : difficulty === 'medium' ? 10 : difficulty === 'hard' ? 15 : 20 };
    case 'memory':
      return { id, type, difficulty, memoryVariant: 'color', rounds: difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3 };
    case 'typing':
      return { id, type, difficulty, rounds: difficulty === 'easy' ? 1 : difficulty === 'expert' ? 3 : 2 };
    case 'puzzle':
      return { id, type, difficulty, puzzleVariant: 'sliding', rounds: 1 };
    case 'voice':
      return { id, type, difficulty, phrase: 'I am awake focused and ready for a great day' };
    case 'qr':
      return { id, type, difficulty, registeredRefId: 'reg_qr_bath', registeredLabel: 'Bathroom Mirror QR' };
    case 'barcode':
      return { id, type, difficulty, registeredRefId: 'reg_bar_tooth', registeredLabel: 'Mint Toothpaste Tube' };
    case 'photo':
      return { id, type, difficulty, registeredRefId: 'reg_photo_desk', registeredLabel: 'Morning Study Desk', preventGallery: true };
  }
}

export interface MathQuestion {
  prompt: string;
  answer: number;
  op: 'add' | 'sub' | 'mul' | 'div';
}

export function generateMathQuestion(
  difficulty: Difficulty,
  allowedOps: ('add' | 'sub' | 'mul' | 'div')[] = ['add', 'sub', 'mul'],
  seedFn: () => number = Math.random
): MathQuestion {
  const ops = allowedOps.length > 0 ? allowedOps : (['add', 'sub'] as const);
  const op = ops[Math.floor(seedFn() * ops.length)];
  const randInt = (min: number, max: number) => min + Math.floor(seedFn() * (max - min + 1));

  const maxMap: Record<Difficulty, number> = { easy: 15, medium: 45, hard: 99, expert: 220 };
  const mulMap: Record<Difficulty, number> = { easy: 9, medium: 12, hard: 18, expert: 25 };
  const top = maxMap[difficulty];

  if (op === 'add') {
    const a = randInt(Math.max(2, Math.floor(top / 6)), top);
    const b = randInt(Math.max(2, Math.floor(top / 6)), top);
    return { prompt: `${a} + ${b}`, answer: a + b, op };
  }
  if (op === 'sub') {
    const a = randInt(Math.max(10, Math.floor(top / 3)), top);
    const b = randInt(2, a - 1);
    return { prompt: `${a} − ${b}`, answer: a - b, op };
  }
  if (op === 'mul') {
    const a = randInt(3, mulMap[difficulty]);
    const b = randInt(3, difficulty === 'expert' ? 19 : Math.min(12, mulMap[difficulty]));
    return { prompt: `${a} × ${b}`, answer: a * b, op };
  }
  // Exact integer division
  const divisor = randInt(2, Math.min(12, mulMap[difficulty]));
  const quotient = randInt(3, difficulty === 'easy' ? 9 : difficulty === 'medium' ? 15 : 24);
  return { prompt: `${divisor * quotient} ÷ ${divisor}`, answer: quotient, op };
}

export const TYPING_SENTENCES: Record<Difficulty, string[]> = {
  easy: [
    'Today is a fresh start and I choose to rise with energy.',
    'Good morning sunlight fills my mind with calm focus.',
    'I drink water stretch deeply and begin my day smiling.',
  ],
  medium: [
    'Small disciplined mornings compound into remarkable weeks and fearless habits.',
    'Waking up on time is my first daily victory before checking any screen.',
    'Steady sleep builds sharp memory balanced energy and peaceful confidence.',
  ],
  hard: [
    'Consistency outperforms intensity: keep the promise you made to yourself last night.',
    'Clear breathing, bright daylight, and focused intention unlock deep creative momentum.',
  ],
  expert: [
    'Between the ringing alarm and my first decision lies the quiet space where character is forged every single morning at dawn.',
    'Disciplined circadian rhythms align focus, resilience, and recovery — no snooze button can trade away a well-rested morning.',
  ],
};

export const VOICE_PHRASES: string[] = [
  'I am awake focused and ready for a great day',
  'Good morning I choose energy over the snooze button',
  'Today I will move forward with calm confidence',
];

export const WORD_PUZZLES: { answer: string; hint: string }[] = [
  { answer: 'SUNRISE', hint: 'Morning glow on the horizon' },
  { answer: 'MORNING', hint: 'Early part of the day' },
  { answer: 'REFRESH', hint: 'What deep sleep makes you feel' },
  { answer: 'BALANCE', hint: 'Steady rest and focus' },
  { answer: 'ENERGY', hint: 'Fuel for your day' },
  { answer: 'CLARITY', hint: 'A sharp waking mind' },
];

export const LOGIC_PUZZLES: { sequence: number[]; answer: number; explanation: string }[] = [
  { sequence: [2, 4, 8, 16], answer: 32, explanation: 'Multiply by 2 each step' },
  { sequence: [5, 10, 15, 20], answer: 25, explanation: 'Add 5 each step' },
  { sequence: [1, 1, 2, 3, 5], answer: 8, explanation: 'Fibonacci: sum of previous two' },
  { sequence: [3, 6, 12, 24], answer: 48, explanation: 'Double the previous number' },
  { sequence: [10, 13, 17, 22], answer: 28, explanation: 'Add +3, +4, +5, +6' },
  { sequence: [81, 27, 9, 3], answer: 1, explanation: 'Divide by 3 each step' },
];

export function shuffleWord(word: string): string {
  const arr = word.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.join('') === word ? arr.reverse().join('') : arr.join('');
}

/** Generate a guaranteed-solvable 3×3 sliding puzzle (0 = empty slot). */
export function generateSolvableSlidingBoard(moves = 18): number[] {
  const board = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  let empty = 8;
  let lastMove = -1;
  for (let i = 0; i < moves; i++) {
    const row = Math.floor(empty / 3);
    const col = empty % 3;
    const neighbors: number[] = [];
    if (row > 0) neighbors.push(empty - 3);
    if (row < 2) neighbors.push(empty + 3);
    if (col > 0) neighbors.push(empty - 1);
    if (col < 2) neighbors.push(empty + 1);
    const filtered = neighbors.filter((n) => n !== lastMove);
    const pick = filtered[Math.floor(Math.random() * filtered.length)] ?? neighbors[0];
    [board[empty], board[pick]] = [board[pick], board[empty]];
    lastMove = empty;
    empty = pick;
  }
  return board;
}

export function isSlidingSolved(board: number[]): boolean {
  return board.every((v, i) => (i === 8 ? v === 0 : v === i + 1));
}

export function speechSimilarity(spoken: string, expected: string): number {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
  const a = norm(spoken);
  const b = norm(expected);
  if (!b.length) return 1;
  if (!a.length) return 0;
  let matches = 0;
  const setA = new Set(a);
  for (const w of b) {
    if (setA.has(w)) matches += 1;
  }
  return matches / b.length;
}

/** Cosine similarity (0..1) between coarse 9-bin color/luminance photo signatures. */
export function comparePhotoSignatures(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0.72;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(magA) * Math.sqrt(magB))));
}

/** Anti-cheat detector flagging unusually instant dismissals or emergency bypass spam. */
export function evaluateDismissSuspicion(
  durationSec: number,
  missions: MissionConfig[],
  method: 'mission' | 'emergency' | 'snooze_limit' | 'quick',
  snoozesUsed: number
): { suspicious: boolean; reason?: string } {
  if (method === 'emergency') {
    return { suspicious: true, reason: 'Emergency bypass used instead of completing mission.' };
  }
  if (missions.length > 0 && durationSec < 4) {
    return { suspicious: true, reason: 'Dismissed abnormally fast (< 4s) for active mission.' };
  }
  if (snoozesUsed >= 3) {
    return { suspicious: true, reason: 'High snooze count (3+) detected before dismissal.' };
  }
  return { suspicious: false };
}

export function computeMissionXp(missions: MissionConfig[], snoozesUsed: number): number {
  const raw = missions.reduce((sum, m) => {
    const meta = MISSION_META_MAP[m.type];
    const diffMult = m.difficulty === 'easy' ? 1 : m.difficulty === 'medium' ? 1.3 : m.difficulty === 'hard' ? 1.6 : 2;
    return sum + Math.round((meta?.baseXp ?? 40) * diffMult);
  }, 20);
  const penalty = Math.min(raw - 15, snoozesUsed * 10);
  return Math.max(15, raw - penalty);
}
