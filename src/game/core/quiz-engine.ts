import { englishDefinitionFor } from '../data/definitions';
import { getWordById } from '../data/textbooks';
import type { QuizKind, QuizQuestion, WordEntry } from '../types';
import { state } from './game-state';
import { canSpeakWord, localPronunciationFileFor } from './pronunciation';

export const normalizeAnswer = (value: string): string =>
  value
    .normalize('NFKC')
    .replace(/[‘’‚‛`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[-‐‑‒–—―−]/g, ' ')
    .replace(/^\s*\*+\s*/, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[.!?,;:]+/, '')
    .replace(/[.!?,;:]+$/, '')
    .trim();

const expandContractions = (value: string): string => value
  .replace(/\bcan't\b/g, 'cannot')
  .replace(/\bwon't\b/g, 'will not')
  .replace(/\b(do|does|did|is|are|was|were|has|have|had|could|should|would|must|need)n't\b/g, '$1 not')
  .replace(/\bi'm\b/g, 'i am')
  .replace(/\blet's\b/g, 'let us')
  .replace(/\b(it|that|what|who|there|he|she)'s\b/g, '$1 is')
  .replace(/\b(i|you|we|they)'re\b/g, '$1 are')
  .replace(/\b(i|you|we|they|he|she|it)'ll\b/g, '$1 will')
  .replace(/\b(i|you|we|they)'ve\b/g, '$1 have')
  .replace(/\b(i|you|we|they|he|she|it)'d\b/g, '$1 would');

const contractCommonForms = (value: string): string => value
  .replace(/\bcannot\b/g, "can't")
  .replace(/\bwill not\b/g, "won't")
  .replace(/\b(do|does|did|is|are|was|were|has|have|had|could|should|would|must|need) not\b/g, "$1n't")
  .replace(/\bi am\b/g, "i'm")
  .replace(/\blet us\b/g, "let's")
  .replace(/\b(it|that|what|who|there|he|she) is\b/g, "$1's")
  .replace(/\b(i|you|we|they) are\b/g, "$1're")
  .replace(/\b(i|you|we|they|he|she|it) will\b/g, "$1'll")
  .replace(/\b(i|you|we|they) have\b/g, "$1've")
  .replace(/\b(i|you|we|they|he|she|it) would\b/g, "$1'd");

const answerVariants = (value: string): Set<string> => {
  const variants = new Set<string>();
  const add = (candidate: string): void => {
    const normalized = normalizeAnswer(candidate);
    if (normalized) variants.add(normalized);
  };
  const seed = normalizeAnswer(value);
  if (!seed) return variants;
  add(seed);

  const queue = [seed];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const before = variants.size;
    add(expandContractions(current));
    add(contractCommonForms(current));
    add(current.replace(/(?:\.{3}|…)/g, ' '));
    for (const part of current.split('=')) add(part);
    for (const part of current.split('/')) add(part);
    add(current.replace(/\s*\([^)]*\)/g, ''));
    for (const match of current.matchAll(/\(([^)]*)\)/g)) {
      const index = match.index ?? 0;
      const prefix = current.slice(0, index);
      const suffix = current.slice(index + match[0].length);
      const cleaned = match[1]
        .replace(/\b(?:amE|BrE|pl\.?|plural)\b\.?/gi, ' ')
        .replace(/=/g, ' ')
        .replace(/[.,]/g, ' ');
      for (const rawItem of cleaned.split(/\s*(?:,|\/|;)\s*/)) {
        const item = rawItem.trim();
        if (!item) continue;
        add(item);
        add(`${prefix}${item}${suffix}`);
      }
    }
    if (variants.size > before) {
      for (const variant of [...variants]) {
        if (variant !== current) queue.push(variant);
      }
    }
  }
  return variants;
};

export const answersMatch = (input: string, expected: string): boolean => {
  const inputVariants = answerVariants(input);
  if (inputVariants.size === 0) return false;
  const expectedVariants = answerVariants(expected);
  for (const variant of inputVariants) {
    if (expectedVariants.has(variant)) return true;
  }
  return false;
};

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
  let candidates = poolIds
    .map((id) => getWordById(id))
    .filter((word): word is WordEntry => Boolean(word));
  if (kind === 'spelling') {
    const spellable = candidates.filter((word) => word.kind === 'word' && word.word.length >= 3);
    if (spellable.length > 0) candidates = spellable;
  }
  if (kind === 'listen') {
    const withLocalAudio = candidates.filter((word) =>
      Boolean(localPronunciationFileFor(word.id, word.word))
    );
    if (withLocalAudio.length > 0) candidates = withLocalAudio;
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
  let effectiveKind = kind;
  if (kind === 'listen') {
    const canListen = poolIds.some((id) => canSpeakWord(getWordById(id)));
    if (!canListen) effectiveKind = 'meaning';
  }
  const word = pickWord(poolIds, effectiveKind);
  const definition = englishDefinitionFor(word.id) || undefined;

  if (effectiveKind === 'listen') {
    return {
      kind: effectiveKind,
      word,
      prompt: '听发音，写出英文单词/短语',
      promptZh: '点小喇叭可以再听一次',
      hint: '先听清楚开头和结尾的音。',
      hintEn: definition,
      answer: word.word,
      speakText: word.word
    };
  }

  if (effectiveKind === 'meaning') {
    return {
      kind: effectiveKind,
      word,
      prompt: word.meaning,
      promptZh: '看中文，写出英文单词/短语',
      hint: '想一想这个单词在课文里的拼写。',
      hintEn: definition,
      answer: word.word,
      speakText: word.word
    };
  }

  if (effectiveKind === 'spelling') {
    const masked = maskSpelling(word.word);
    return {
      kind: effectiveKind,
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
      kind: 'meaning',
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
