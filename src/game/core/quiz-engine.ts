import { WORD_MAP } from '../data/vocabulary';
import { englishDefinitionFor } from '../data/definitions';
import type { QuizKind, QuizQuestion, WordEntry } from '../types';
import { state } from './game-state';

export const normalizeAnswer = (value: string): string =>
  value.trim().toLowerCase().replace(/[-–—]/g, ' ').replace(/\s+/g, ' ');

export const answersMatch = (input: string, expected: string): boolean =>
  normalizeAnswer(input) === normalizeAnswer(expected);

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function maskSpelling(word: string): string {
  const letters = [...word];
  const candidates = letters
    .map((letter, index) => ({ letter, index }))
    .filter((item) => /[a-z]/i.test(item.letter));
  if (candidates.length === 0) return word;

  const hideCount = Math.max(
    1,
    Math.min(candidates.length - 1, Math.ceil(candidates.length * 0.5))
  );
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  const hidden = new Set(shuffled.slice(0, hideCount).map((item) => item.index));
  return letters.map((letter, index) => (hidden.has(index) ? '_' : letter)).join('');
}

export function pickWord(poolIds: string[], kind: QuizKind): WordEntry {
  let candidates = poolIds.map((id) => WORD_MAP[id]).filter(Boolean);
  if (kind === 'spelling') {
    const spellable = candidates.filter((word) => word.kind === 'word' && word.word.length >= 3);
    if (spellable.length > 0) candidates = spellable;
  }
  if (candidates.length === 0) {
    throw new Error('No vocabulary available for this stage');
  }

  const weighted = candidates.map((word) => {
    const progress = state.wordProgress[word.id];
    const wrong = progress?.wrong ?? 0;
    const mastery = progress?.mastery ?? 0;
    const seen = progress?.seen ?? 0;
    let weight = 4 + wrong * 3 - mastery * 0.35;
    if (seen === 0) weight += 2;
    return { word, weight: Math.max(1, weight) };
  });

  const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * total;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return entry.word;
  }
  return weighted[weighted.length - 1].word;
}

export function makeQuestion(poolIds: string[], kind: QuizKind): QuizQuestion {
  const word = pickWord(poolIds, kind);
  const definition = englishDefinitionFor(word.id);

  if (kind === 'listen') {
    return {
      kind,
      word,
      prompt: '听发音，写出英文单词/短语',
      promptZh: '点小喇叭可以再听一次',
      hint: '先听清楚开头和结尾的音。',
      hintEn: definition,
      answer: word.word,
      speakText: word.word
    };
  }

  if (kind === 'meaning') {
    return {
      kind,
      word,
      prompt: word.meaning,
      promptZh: '看中文，写出英文单词/短语',
      hint: '想一想这个单词在课文里的拼写。',
      hintEn: definition,
      answer: word.word,
      speakText: word.word
    };
  }

  if (kind === 'spelling') {
    const masked = maskSpelling(word.word);
    return {
      kind,
      word,
      prompt: masked,
      promptZh: `${word.meaning} · 输入完整英文单词/短语`,
      hint: word.phonetic
        ? `这个单词的发音是 ${word.phonetic}`
        : '先读一读中文释义，再按字母顺序回忆拼写。',
      hintEn: definition,
      answer: word.word,
      speakText: word.word
    };
  }

  const blanked = word.example?.replace(new RegExp(escapeRegExp(word.word), 'i'), '_____') ?? '';
  if (!word.example || blanked === word.example) {
    return {
      kind,
      word,
      prompt: word.meaning,
      promptZh: '根据释义写出英文单词/短语',
      hint: '先想一想课文里对应的英文表达。',
      hintEn: definition,
      answer: word.word,
      speakText: word.word
    };
  }

  return {
    kind,
    word,
    prompt: blanked,
    promptZh: word.exampleZh,
    hint: '把句子读一遍，想想哪个单词最合适。',
    hintEn: definition,
    answer: word.word,
    speakText: word.word
  };
}

export const QUIZ_LABELS: Record<QuizKind, string> = {
  listen: '听音填空',
  meaning: '看中文填空',
  spelling: '拼写填空',
  context: '句子填空'
};

export const QUIZ_ICONS: Record<QuizKind, string> = {
  listen: '♪',
  meaning: '文',
  spelling: 'A',
  context: '句'
};
