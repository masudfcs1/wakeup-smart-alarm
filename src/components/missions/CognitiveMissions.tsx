import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { EmeraldButton, GlowCard, PillBadge } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import {
  generateMathQuestion,
  generateSolvableSlidingBoard,
  isSlidingSolved,
  LOGIC_PUZZLES,
  shuffleWord,
  TYPING_SENTENCES,
  WORD_PUZZLES,
  type MathQuestion,
} from '@/services/missions';
import { RADII } from '@/theme/tokens';
import type { MemoryVariant, MissionConfig, PuzzleVariant } from '@/types/models';

export function MathMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const totalQ = config.questionCount ?? 3;
  const [index, setIndex] = useState(0);
  const [question, setQuestion] = useState<MathQuestion>(() =>
    generateMathQuestion(config.difficulty, config.operations ?? ['add', 'sub', 'mul'])
  );
  const [input, setInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(config.timeLimitSec ?? 45);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setErrorMsg('Time reset — new question!');
          setQuestion(generateMathQuestion(config.difficulty, config.operations ?? ['add', 'sub', 'mul']));
          setInput('');
          return config.timeLimitSec ?? 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [config.difficulty, config.operations, config.timeLimitSec]);

  const submit = () => {
    const val = parseInt(input.trim(), 10);
    if (val === question.answer) {
      setErrorMsg('');
      setInput('');
      if (index + 1 >= totalQ) {
        onComplete();
        return;
      }
      setIndex((i) => i + 1);
      setQuestion(generateMathQuestion(config.difficulty, config.operations ?? ['add', 'sub', 'mul']));
      setTimeLeft(config.timeLimitSec ?? 45);
    } else {
      const pen = config.penaltySec ?? 5;
      setTimeLeft((t) => Math.max(1, t - pen));
      setErrorMsg(`Wrong answer! −${pen}s penalty.`);
      setInput('');
    }
  };

  return (
    <GlowCard style={{ gap: 14 }}>
      <View style={styles.topRow}>
        <PillBadge label={`Question ${index + 1} / ${totalQ}`} icon="calculator" />
        <PillBadge label={`${timeLeft}s`} icon="timer-outline" bg={timeLeft < 10 ? theme.dangerSoft : theme.warningSoft} color={timeLeft < 10 ? theme.danger : theme.warning} />
      </View>
      <Text style={[styles.promptBig, { color: theme.text }]}>{question.prompt} = ?</Text>
      {!!errorMsg && <Text style={{ color: theme.danger, textAlign: 'center', fontWeight: '700' }}>{errorMsg}</Text>}
      <TextInput
        value={input}
        onChangeText={setInput}
        keyboardType="number-pad"
        placeholder="Type answer..."
        placeholderTextColor={theme.textMuted}
        onSubmitEditing={submit}
        style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
      />
      <EmeraldButton title="Submit Answer" onPress={submit} />
    </GlowCard>
  );
}

const MEM_COLORS = ['#24CF6C', '#41B8F5', '#F59E0B', '#EC4899'];
const CARD_EMOJIS = ['🌙', '☀️', '🔥', '💧'];

export function MemoryMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const [variant, setVariant] = useState<MemoryVariant>(config.memoryVariant ?? 'color');
  const seqLen = config.difficulty === 'easy' ? 3 : config.difficulty === 'medium' ? 4 : 5;

  const [colorSeq, setColorSeq] = useState<number[]>(() => Array.from({ length: seqLen }, () => Math.floor(Math.random() * 4)));
  const [userSeq, setUserSeq] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(true);
  const [numSeq] = useState(() => Array.from({ length: seqLen }, () => 1 + Math.floor(Math.random() * 9)).join(''));
  const [numInput, setNumInput] = useState('');
  const [status, setStatus] = useState('Memorize the pattern!');

  // Card matching state
  const [initialDeck] = useState(() => {
    const pairs = [...CARD_EMOJIS, ...CARD_EMOJIS];
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    return pairs;
  });
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);

  useEffect(() => {
    if (variant === 'cards') return;
    const id = setTimeout(() => {
      setRevealed(false);
      setStatus('Repeat the sequence now!');
    }, 2400);
    return () => clearTimeout(id);
  }, [variant, colorSeq]);

  const tapColor = (cIdx: number) => {
    if (revealed) return;
    const next = [...userSeq, cIdx];
    setUserSeq(next);
    const pos = next.length - 1;
    if (next[pos] !== colorSeq[pos]) {
      setStatus('Oops! Watch again and retry.');
      setUserSeq([]);
      setRevealed(true);
      setColorSeq(Array.from({ length: seqLen }, () => Math.floor(Math.random() * 4)));
      return;
    }
    if (next.length === colorSeq.length) {
      onComplete();
    }
  };

  const tapCard = (idx: number) => {
    if (matched.includes(idx) || flipped.includes(idx) || flipped.length >= 2) return;
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      const [a, b] = next;
      if (initialDeck[a] === initialDeck[b]) {
        const nextMatched = [...matched, a, b];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === initialDeck.length) onComplete();
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  return (
    <GlowCard style={{ gap: 14 }}>
      <View style={styles.chipRow}>
        {(['color', 'number', 'pattern', 'cards'] as MemoryVariant[]).map((v) => (
          <Pressable
            key={v}
            onPress={() => {
              setVariant(v);
              setUserSeq([]);
            }}
            style={[styles.miniChip, { backgroundColor: variant === v ? theme.primary : theme.surfaceSoft }]}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: variant === v ? '#FFFFFF' : theme.textSecondary, textTransform: 'capitalize' }}>
              {v}
            </Text>
          </Pressable>
        ))}
      </View>

      {(variant === 'color' || variant === 'pattern') && (
        <>
          <Text style={{ textAlign: 'center', fontWeight: '700', color: theme.textSecondary }}>{status}</Text>
          {revealed && (
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
              {colorSeq.map((c, i) => (
                <View key={i} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: MEM_COLORS[c], alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>{i + 1}</Text>
                </View>
              ))}
            </View>
          )}
          <View style={styles.grid2}>
            {MEM_COLORS.map((col, idx) => (
              <Pressable
                key={col}
                onPress={() => tapColor(idx)}
                style={[styles.colorPad, { backgroundColor: col, opacity: revealed ? 0.5 : 1 }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 18 }}>
                  {variant === 'pattern' ? ['▲', '●', '◆', '★'][idx] : idx + 1}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={{ textAlign: 'center', color: theme.textMuted, fontSize: 12 }}>
            Progress: {userSeq.length} / {colorSeq.length}
          </Text>
        </>
      )}

      {variant === 'number' && (
        <>
          <Text style={{ textAlign: 'center', fontWeight: '700', color: theme.textSecondary }}>
            {revealed ? 'Memorize this code!' : 'Enter the digits you saw'}
          </Text>
          <Text style={[styles.promptBig, { color: theme.primaryStrong, letterSpacing: 6 }]}>
            {revealed ? numSeq : '•'.repeat(numSeq.length)}
          </Text>
          <TextInput
            value={numInput}
            onChangeText={setNumInput}
            keyboardType="number-pad"
            placeholder="Type code..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
          />
          <EmeraldButton
            title="Verify Sequence"
            onPress={() => {
              if (numInput.trim() === numSeq) {
                onComplete();
              } else {
                setStatus('Mismatch — revealing again!');
                setRevealed(true);
                setNumInput('');
                setTimeout(() => setRevealed(false), 1800);
              }
            }}
          />
        </>
      )}

      {variant === 'cards' && (
        <View style={styles.cardGrid}>
          {initialDeck.map((emoji, idx) => {
            const show = flipped.includes(idx) || matched.includes(idx);
            return (
              <Pressable
                key={idx}
                onPress={() => tapCard(idx)}
                style={[styles.memCard, { backgroundColor: show ? theme.primarySoft : theme.primary }]}
              >
                <Text style={{ fontSize: 26 }}>{show ? emoji : '?'}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </GlowCard>
  );
}

export function TypingMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const [sentence] = useState(() => {
    if (config.phrase) return config.phrase;
    const pool = TYPING_SENTENCES[config.difficulty] ?? TYPING_SENTENCES.easy;
    return pool[Math.floor(Math.random() * pool.length)];
  });
  const [typed, setTyped] = useState('');

  const matchChars = sentence.split('').filter((ch, i) => typed[i] === ch).length;
  const accuracy = sentence.length ? Math.round((matchChars / sentence.length) * 100) : 0;

  return (
    <GlowCard style={{ gap: 14 }}>
      <View style={styles.topRow}>
        <PillBadge label={`Typing · ${config.difficulty}`} icon="text" />
        <PillBadge label={`${accuracy}% match`} bg={accuracy === 100 ? theme.successSoft : theme.infoSoft} color={accuracy === 100 ? theme.success : theme.info} />
      </View>
      <Text style={[styles.sentenceBox, { color: theme.text, backgroundColor: theme.surfaceSoft }]}>{sentence}</Text>
      <TextInput
        value={typed}
        onChangeText={setTyped}
        multiline
        placeholder="Type the sentence exactly as shown..."
        placeholderTextColor={theme.textMuted}
        style={[styles.input, { height: 92, textAlignVertical: 'top', paddingTop: 12, color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
      />
      <EmeraldButton
        title={typed.trim() === sentence.trim() ? 'Complete Typing Mission' : `Keep typing (${accuracy}%)`}
        disabled={typed.trim().toLowerCase() !== sentence.trim().toLowerCase()}
        onPress={onComplete}
      />
    </GlowCard>
  );
}

export function PuzzleMissionView({ config, onComplete }: { config: MissionConfig; onComplete: () => void }) {
  const theme = useAppTheme();
  const [variant, setVariant] = useState<PuzzleVariant>(config.puzzleVariant ?? 'sliding');

  // Sliding 3x3 board
  const [board, setBoard] = useState<number[]>(() => generateSolvableSlidingBoard(10));
  const moveTile = (idx: number) => {
    const empty = board.indexOf(0);
    const r1 = Math.floor(idx / 3), c1 = idx % 3;
    const r2 = Math.floor(empty / 3), c2 = empty % 3;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    const next = [...board];
    [next[idx], next[empty]] = [next[empty], next[idx]];
    setBoard(next);
    if (isSlidingSolved(next)) onComplete();
  };

  // Jigsaw 2x2 swap tiles
  const [jigsaw, setJigsaw] = useState<number[]>([2, 0, 3, 1]);
  const [selectedJig, setSelectedJig] = useState<number | null>(null);
  const tapJigsaw = (idx: number) => {
    if (selectedJig === null) {
      setSelectedJig(idx);
      return;
    }
    const next = [...jigsaw];
    [next[selectedJig], next[idx]] = [next[idx], next[selectedJig]];
    setJigsaw(next);
    setSelectedJig(null);
    if (next.every((v, i) => v === i)) onComplete();
  };

  // Word scramble
  const [wordPuzzle] = useState(() => WORD_PUZZLES[Math.floor(Math.random() * WORD_PUZZLES.length)]);
  const [scrambled] = useState(() => shuffleWord(wordPuzzle.answer));
  const [wordAns, setWordAns] = useState('');

  // Logic sequence
  const [logicPuzzle] = useState(() => LOGIC_PUZZLES[Math.floor(Math.random() * LOGIC_PUZZLES.length)]);
  const [logicAns, setLogicAns] = useState('');
  const [err, setErr] = useState('');

  const jigColors = ['#74EC9F', '#2AD870', '#41B8F5', '#16BE5D'];
  const jigLabels = ['↖ Sunrise', '↗ Dew', '↙ Dawn', '↘ Mint'];

  return (
    <GlowCard style={{ gap: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {(['sliding', 'jigsaw', 'word', 'logic'] as PuzzleVariant[]).map((v) => (
          <Pressable
            key={v}
            onPress={() => {
              setVariant(v);
              setErr('');
            }}
            style={[styles.miniChip, { backgroundColor: variant === v ? theme.primary : theme.surfaceSoft }]}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: variant === v ? '#FFFFFF' : theme.textSecondary, textTransform: 'capitalize' }}>
              {v}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {variant === 'sliding' && (
        <>
          <Text style={{ textAlign: 'center', fontSize: 13, color: theme.textSecondary }}>Arrange tiles 1–8 in order</Text>
          <View style={styles.slidingGrid}>
            {board.map((val, idx) => (
              <Pressable
                key={idx}
                onPress={() => moveTile(idx)}
                style={[styles.tile, { backgroundColor: val === 0 ? theme.surfaceSoft : theme.primary }]}
              >
                {val !== 0 && <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '800' }}>{val}</Text>}
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => setBoard(generateSolvableSlidingBoard(4))} style={{ alignSelf: 'center' }}>
            <Text style={{ fontSize: 12, color: theme.primaryStrong, fontWeight: '700' }}>Need an easier shuffle?</Text>
          </Pressable>
        </>
      )}

      {variant === 'jigsaw' && (
        <>
          <Text style={{ textAlign: 'center', fontSize: 13, color: theme.textSecondary }}>
            Tap two pieces to swap until ordered 1–4
          </Text>
          <View style={styles.grid2}>
            {jigsaw.map((piece, idx) => (
              <Pressable
                key={idx}
                onPress={() => tapJigsaw(idx)}
                style={[
                  styles.colorPad,
                  {
                    backgroundColor: jigColors[piece],
                    borderWidth: selectedJig === idx ? 4 : 0,
                    borderColor: '#FFFFFF',
                  },
                ]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 16 }}>
                  {piece + 1} · {jigLabels[piece]}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      {variant === 'word' && (
        <>
          <Text style={{ textAlign: 'center', color: theme.textMuted, fontSize: 12 }}>Hint: {wordPuzzle.hint}</Text>
          <Text style={[styles.promptBig, { color: theme.primaryStrong, letterSpacing: 5 }]}>{scrambled}</Text>
          <TextInput
            value={wordAns}
            onChangeText={setWordAns}
            autoCapitalize="characters"
            placeholder="Unscramble word..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
          />
          {!!err && <Text style={{ color: theme.danger, textAlign: 'center' }}>{err}</Text>}
          <EmeraldButton
            title="Check Word"
            onPress={() => {
              if (wordAns.trim().toUpperCase() === wordPuzzle.answer) onComplete();
              else setErr('Not quite — try rearranging the letters!');
            }}
          />
        </>
      )}

      {variant === 'logic' && (
        <>
          <Text style={{ textAlign: 'center', fontSize: 13, color: theme.textSecondary }}>What comes next in the sequence?</Text>
          <Text style={[styles.promptBig, { color: theme.text }]}>{logicPuzzle.sequence.join(', ')}, ?</Text>
          <TextInput
            value={logicAns}
            onChangeText={setLogicAns}
            keyboardType="number-pad"
            placeholder="Next number..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
          />
          {!!err && <Text style={{ color: theme.danger, textAlign: 'center' }}>{err}</Text>}
          <EmeraldButton
            title="Check Sequence"
            onPress={() => {
              if (parseInt(logicAns.trim(), 10) === logicPuzzle.answer) onComplete();
              else setErr(`Hint: ${logicPuzzle.explanation}`);
            }}
          />
        </>
      )}
    </GlowCard>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  promptBig: { fontSize: 34, fontWeight: '800', textAlign: 'center', paddingVertical: 10 },
  input: { height: 50, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
  chipRow: { flexDirection: 'row', gap: 8 },
  miniChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADII.pill },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  colorPad: { width: '47%', height: 84, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  memCard: { width: '22%', aspectRatio: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sentenceBox: { padding: 14, borderRadius: 16, fontSize: 15, fontWeight: '600', lineHeight: 22 },
  slidingGrid: { flexDirection: 'row', flexWrap: 'wrap', width: 252, alignSelf: 'center', gap: 6 },
  tile: { width: 80, height: 80, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
