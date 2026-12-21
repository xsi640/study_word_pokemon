import { PRONUNCIATION_FILES } from '../data/pronunciations';
import { WORDS } from '../data/vocabulary';
import type { WordEntry } from '../types';

export const speechTextFor = (value: string): string =>
  value.replace(/[_/]+/g, ' ').replace(/\s+/g, ' ').trim();

const speechKeyFor = (value: string): string => speechTextFor(value).toLowerCase();

const LEGACY_FILE_BY_WORD = new Map<string, string>();
for (const word of WORDS) {
  const file = PRONUNCIATION_FILES[word.id];
  const key = speechKeyFor(word.word);
  if (file && key && !LEGACY_FILE_BY_WORD.has(key)) LEGACY_FILE_BY_WORD.set(key, file);
}

export const pronunciationFileFor = (
  wordId: string | undefined,
  spokenText: string
): string | undefined => {
  if (wordId && PRONUNCIATION_FILES[wordId]) return PRONUNCIATION_FILES[wordId];
  const key = speechKeyFor(spokenText);
  return key ? LEGACY_FILE_BY_WORD.get(key) : undefined;
};

export const localPronunciationFileFor = (
  wordId: string | undefined,
  spokenText: string
): string | undefined => pronunciationFileFor(wordId, spokenText);

export const hasSystemSpeech = (): boolean => {
  if (typeof window === 'undefined') return false;
  const synth = window.speechSynthesis;
  return Boolean(
    synth &&
    typeof synth.speak === 'function' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
};

export const canSpeakWord = (
  word: Pick<WordEntry, 'id' | 'word'> | undefined,
  spokenText?: string
): boolean => {
  const text = speechTextFor(spokenText ?? word?.word ?? '');
  if (!text) return false;
  return Boolean(pronunciationFileFor(word?.id, text)) || hasSystemSpeech();
};
