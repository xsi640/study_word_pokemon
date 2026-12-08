import { ALL_WORDS, WORD_MAP } from '../data/vocabulary';
import type { QuizKind, QuizQuestion, WordEntry } from '../types';
import { state } from './game-state';

const shuffle = <T>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const sample = <T>(items: T[], count: number, exclude?: (item: T) => boolean): T[] => {
  const filtered = exclude ? items.filter((item) => !exclude(item)) : items;
  return shuffle(filtered).slice(0, count);
};

const unique = (items: string[]): string[] => [...new Set(items)];

export function pickWord(poolIds: string[], kind: QuizKind): WordEntry {
  let candidates = poolIds.map((id) => WORD_MAP[id]).filter(Boolean);
  if (kind === 'spelling') {
    const spellable = candidates.filter((word) => word.kind === 'word' && word.word.length >= 3);
    if (spellable.length > 0) candidates = spellable;
  }
  if (candidates.length === 0) candidates = ALL_WORDS;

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

const pickDistractorWords = (word: WordEntry, poolIds: string[], count: number): WordEntry[] => {
  const pool = poolIds.map((id) => WORD_MAP[id]).filter(Boolean) as WordEntry[];
  const nearby = pool.filter(
    (candidate) =>
      candidate.id !== word.id &&
      Math.abs(candidate.word.length - word.word.length) <= 4
  );
  const first = sample(nearby, count, (candidate) => candidate.word === word.word);
  if (first.length >= count) return first;
  const extra = sample(
    ALL_WORDS,
    count - first.length,
    (candidate) => candidate.id === word.id || first.some((picked) => picked.id === candidate.id)
  );
  return [...first, ...extra];
};

const pickMeaningDistractors = (word: WordEntry, count: number): WordEntry[] => {
  const first = sample(
    ALL_WORDS,
    count,
    (candidate) => candidate.id === word.id || candidate.meaning === word.meaning
  );
  return first;
};

export function makeQuestion(poolIds: string[], kind: QuizKind): QuizQuestion {
  const word = pickWord(poolIds, kind);

  if (kind === 'listen') {
    const distractors = pickDistractorWords(word, poolIds, 3);
    const options = shuffle(unique([word.word, ...distractors.map((item) => item.word)]));
    return {
      kind,
      word,
      prompt: '听发音，选出正确的单词',
      promptZh: '点小喇叭可以再听一次',
      hint: '先听清楚开头和结尾的音。',
      options,
      answer: word.word,
      speakText: word.word
    };
  }

  if (kind === 'meaning') {
    const distractors = pickMeaningDistractors(word, 3);
    const options = shuffle(unique([word.meaning, ...distractors.map((item) => item.meaning)]));
    return {
      kind,
      word,
      prompt: word.word,
      promptZh: `${word.phonetic}  选择正确的中文意思`,
      hint: '想一想这个单词在课文里的样子。',
      options,
      answer: word.meaning,
      speakText: word.word
    };
  }

  if (kind === 'spelling') {
    const letters = [...word.word];
    const candidates = letters
      .map((letter, index) => ({ letter, index }))
      .filter((item) => /[a-z]/i.test(item.letter));
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    const masked = letters.map((letter, index) => (index === target.index ? '_' : letter)).join('');
    const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
    const distractors = sample(alphabet, 3, (letter) => letter === target.letter.toLowerCase());
    const options = shuffle(unique([target.letter, ...distractors]));
    return {
      kind,
      word,
      prompt: masked,
      promptZh: `${word.meaning} · 选出缺失的字母`,
      hint: `这个单词的发音是 ${word.phonetic}`,
      options,
      answer: target.letter,
      speakText: word.word
    };
  }

  const blanked = word.example.replace(new RegExp(word.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '_____');
  const distractors = pickDistractorWords(word, poolIds, 3);
  const options = shuffle(unique([word.word, ...distractors.map((item) => item.word)]));
  return {
    kind,
    word,
    prompt: blanked,
    promptZh: word.exampleZh,
    hint: '把句子读一遍，想想哪个单词最合适。',
    options,
    answer: word.word,
    speakText: word.word
  };
}

export const QUIZ_LABELS: Record<QuizKind, string> = {
  listen: '听音辨词',
  meaning: '词义判断',
  spelling: '拼写补全',
  context: '句中选词'
};

export const QUIZ_ICONS: Record<QuizKind, string> = {
  listen: '♪',
  meaning: '文',
  spelling: 'A',
  context: '句'
};

export { shuffle, sample };
