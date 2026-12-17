import type { CurriculumStage, Grade, ModuleNumber, Term, WordEntry } from '../types';
import { PRONUNCIATION_FILES } from './pronunciations';
import { RAW_TEXTBOOK_BANKS } from './textbook-banks';
import {
  RAW_ENGLISH58_STATS,
  RAW_ENGLISH58_TEXTBOOKS,
  RAW_ENGLISH58_WORDS
} from './english58-textbooks';
import {
  CURRICULUM_MODULES,
  CURRICULUM_STAGES,
  WORD_MAP as LEGACY_WORD_MAP
} from './vocabulary';

export const LEGACY_TEXTBOOK_ID = 'legacy-waiyanshe';

export interface TextbookSelection {
  selectedTextbookIds: string[];
  mainTextbookId: string;
}

export interface TextbookGroupDefinition {
  id: string;
  label: string;
  unitTitles: [string, string];
  wordIds: string[];
  order: number;
}

export interface TextbookBookDefinition {
  grade: Grade;
  term: Term;
  bookLabel: string;
  chapterId: string;
  groups: TextbookGroupDefinition[];
  wordIds: string[];
}

export interface TextbookDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  stageLabel?: string;
  source?: 'legacy' | 'english58' | 'bank';
  publishedWordCount?: number;
  uniqueWordCount?: number;
  wordCount: number;
  books: TextbookBookDefinition[];
}

export interface TextbookCoverTheme {
  primary: string;
  secondary: string;
  accent: string;
  motif: 'sunrise' | 'wave' | 'rings' | 'peaks' | 'orbit' | 'grid' | 'spark' | 'blocks' | 'book';
}

export const DEFAULT_TEXTBOOK_SELECTION: TextbookSelection = {
  selectedTextbookIds: [LEGACY_TEXTBOOK_ID],
  mainTextbookId: LEGACY_TEXTBOOK_ID
};

export const DEFAULT_CHOOSER_SELECTION: TextbookSelection = {
  selectedTextbookIds: ['e58-rjxx2024'],
  mainTextbookId: 'e58-rjxx2024'
};

const BOOK_ORDER = [
  [3, '上'],
  [3, '下'],
  [4, '上'],
  [4, '下'],
  [5, '上'],
  [5, '下'],
  [6, '上'],
  [6, '下']
] as const;

const bookLabelFor = (grade: Grade, term: Term): string => `${grade}年级${term}册`;

const bookOrderIndex = (grade: Grade, term: Term): number =>
  BOOK_ORDER.findIndex(([entryGrade, entryTerm]) => entryGrade === grade && entryTerm === term);

const chapterIdFor = (grade: Grade, term: Term): string =>
  CURRICULUM_STAGES.find((stage) => stage.grade === grade && stage.term === term)?.id ?? '';

const moduleNumberFor = (index: number): ModuleNumber => Math.min(10, Math.max(1, index)) as ModuleNumber;

const legacyBook = (stage: CurriculumStage): TextbookBookDefinition => {
  const groups = CURRICULUM_MODULES
    .filter((module) => module.grade === stage.grade && module.term === stage.term)
    .sort((left, right) => left.order - right.order)
    .map((module) => ({
      id: module.id,
      label: `Module ${module.module}`,
      unitTitles: [module.unitTitles[0], module.unitTitles[1]] as [string, string],
      wordIds: [...module.wordIds],
      order: module.order
    }));
  return {
    grade: stage.grade,
    term: stage.term,
    bookLabel: stage.bookLabel,
    chapterId: stage.id,
    groups,
    wordIds: groups.flatMap((group) => group.wordIds)
  };
};

const LEGACY_BOOKS: TextbookBookDefinition[] = CURRICULUM_STAGES
  .slice()
  .sort((left, right) => left.order - right.order)
  .map(legacyBook);

const TEXTBOOK_METADATA: Record<string, { name: string; shortName: string; description: string }> = {
  [LEGACY_TEXTBOOK_ID]: {
    name: '外研社版（原版）',
    shortName: '外研社原版',
    description: '保留旧存档兼容的 3–6 年级课程，含完整英文释义、例句与本地发音。'
  },
  'pep-wuxin': {
    name: '人教版（吴欣主编）',
    shortName: '人教版',
    description: '人教版小学英语 3–6 年级词表，按真实 Unit 组织。'
  },
  yilin: {
    name: '译林版',
    shortName: '译林版',
    description: '译林版小学英语 3–6 年级词表，覆盖各册真实 Unit。'
  },
  huijiao: {
    name: '沪教版',
    shortName: '沪教版',
    description: '沪教版小学英语 3–6 年级词表，适合多教材组合复习。'
  },
  bsd: {
    name: '北师大版',
    shortName: '北师大版',
    description: '北师大版小学英语 3–6 年级词表，按教材 Unit 原样分组。'
  },
  'fltrp-liu': {
    name: '外研社版（刘兆义主编）',
    shortName: '外研社',
    description: '外研社刘兆义主编版 3–6 年级词表，可作为主教材或补充教材。'
  },
  jijiao: {
    name: '冀教版',
    shortName: '冀教版',
    description: '冀教版小学英语 3–6 年级词表，轻量覆盖常用词汇。'
  },
  minjiao: {
    name: '闽教版',
    shortName: '闽教版',
    description: '闽教版小学英语 3–6 年级词表，按真实 Unit 收录。'
  },
  beijing: {
    name: '北京版',
    shortName: '北京版',
    description: '北京版小学英语 3–6 年级词表，支持与其他教材并行学习。'
  }
};

const TEXTBOOK_COVER_THEMES: Record<string, TextbookCoverTheme> = {
  [LEGACY_TEXTBOOK_ID]: { primary: '#1f6fb8', secondary: '#79d4ff', accent: '#ffd35c', motif: 'book' },
  'pep-wuxin': { primary: '#c74343', secondary: '#ff9a78', accent: '#ffe08a', motif: 'sunrise' },
  yilin: { primary: '#176b87', secondary: '#65d2d1', accent: '#f6e38c', motif: 'wave' },
  huijiao: { primary: '#5c4b99', secondary: '#b591ef', accent: '#ffcf84', motif: 'rings' },
  bsd: { primary: '#237a57', secondary: '#76d39f', accent: '#f7d66f', motif: 'peaks' },
  'fltrp-liu': { primary: '#a3482c', secondary: '#f09162', accent: '#ffe0a3', motif: 'orbit' },
  jijiao: { primary: '#2f6b4f', secondary: '#8acb88', accent: '#f4c95d', motif: 'grid' },
  minjiao: { primary: '#a13c77', secondary: '#e68ab8', accent: '#ffd88e', motif: 'spark' },
  beijing: { primary: '#365e9d', secondary: '#93b9f2', accent: '#ffd26a', motif: 'blocks' },
  'e58-rjxx2024': { primary: '#b83b35', secondary: '#ff9470', accent: '#ffe08a', motif: 'sunrise' },
  'e58-wylzy2024': { primary: '#1d6a8c', secondary: '#6fd4dc', accent: '#ffdf8f', motif: 'wave' },
  'e58-wysyz2024': { primary: '#3f4f9e', secondary: '#91a7f2', accent: '#ffd36d', motif: 'orbit' },
  'e58-ylxx2024': { primary: '#237557', secondary: '#79d7a5', accent: '#f8dc77', motif: 'peaks' },
  'e58-rjcz2024': { primary: '#8d2f52', secondary: '#e684a9', accent: '#ffd886', motif: 'rings' },
  'e58-wycz2024': { primary: '#245273', secondary: '#6fb8d9', accent: '#ffe19a', motif: 'grid' },
  'e58-ylcz2024': { primary: '#206e6a', secondary: '#76d4bd', accent: '#ffd26a', motif: 'blocks' },
  'e58-rj2019': { primary: '#344a8d', secondary: '#8c9fe8', accent: '#ffcf75', motif: 'spark' },
  'e58-wy2019': { primary: '#8a3b2d', secondary: '#e88d6e', accent: '#ffe4a1', motif: 'book' },
  'e58-bs2019': { primary: '#3d6d3e', secondary: '#94ce7d', accent: '#f7d468', motif: 'peaks' },
  'e58-yl2019': { primary: '#5a478f', secondary: '#ad99e6', accent: '#ffd88e', motif: 'rings' }
};

const NEW_TEXTBOOK_ORDER = ['pep-wuxin', 'yilin', 'huijiao', 'bsd', 'fltrp-liu', 'jijiao', 'minjiao', 'beijing'];
const NEW_TEXTBOOK_ENTRIES: Record<string, WordEntry> = {};

const buildLegacyTextbook = (): TextbookDefinition => ({
  id: LEGACY_TEXTBOOK_ID,
  ...TEXTBOOK_METADATA[LEGACY_TEXTBOOK_ID],
  source: 'legacy',
  wordCount: LEGACY_BOOKS.reduce((sum, book) => sum + book.wordIds.length, 0),
  books: LEGACY_BOOKS
});

const buildNewTextbooks = (): TextbookDefinition[] => {
  const banks = NEW_TEXTBOOK_ORDER
    .map((id) => RAW_TEXTBOOK_BANKS.find((bank) => bank.id === id))
    .filter((bank): bank is NonNullable<typeof bank> => Boolean(bank));

  return banks.map((bank) => {
    let textbookOrder = 0;
    const books = bank.books
      .slice()
      .sort((left, right) => bookOrderIndex(left.grade, left.term) - bookOrderIndex(right.grade, right.term))
      .map((rawBook) => {
        const bookLabel = bookLabelFor(rawBook.grade, rawBook.term);
        const chapterId = chapterIdFor(rawBook.grade, rawBook.term);
        const units = rawBook.units.slice().sort((left, right) => left.unit - right.unit);
        const unitIndex = new Map(units.map((unit, index) => [unit.unit, index + 1]));
        const unitNames = new Map(units.map((unit) => [unit.unit, unit.name]));
        const entries = rawBook.words.map((tuple) => {
          const [id, word, meaning, phonetic, rawUnit] = tuple;
          const unitName = unitNames.get(rawUnit) ?? `Unit ${rawUnit}`;
          const entry: WordEntry = {
            id,
            word,
            meaning,
            phonetic,
            grade: rawBook.grade,
            term: rawBook.term,
            module: moduleNumberFor(unitIndex.get(rawUnit) ?? 1),
            unitTitles: [unitName, ''],
            order: ++textbookOrder,
            bookLabel,
            chapterId,
            kind: /\s/.test(word.trim()) ? 'phrase' : 'word',
            textbookId: bank.id,
            groupLabel: unitName
          };
          NEW_TEXTBOOK_ENTRIES[id] = entry;
          return { id, rawUnit };
        });

        const groups: TextbookGroupDefinition[] = units.map((unit, index) => ({
          id: `${bank.id}-${rawBook.grade}${rawBook.term}-u${unit.unit}`,
          label: unit.name,
          unitTitles: [unit.name, ''],
          wordIds: entries.filter((entry) => entry.rawUnit === unit.unit).map((entry) => entry.id),
          order: index + 1
        }));

        return {
          grade: rawBook.grade,
          term: rawBook.term,
          bookLabel,
          chapterId,
          groups,
          wordIds: entries.map((entry) => entry.id)
        };
      });

    const metadata = TEXTBOOK_METADATA[bank.id] ?? {
      name: bank.sourceVersion,
      shortName: bank.sourceVersion,
      description: `${bank.sourceVersion}小学英语 3–6 年级词表。`
    };

    return {
      id: bank.id,
      ...metadata,
      source: 'bank',
      wordCount: books.reduce((sum, book) => sum + book.wordIds.length, 0),
      books
    };
  });
};

const ENGLISH58_ENTRIES: Record<string, WordEntry> = {};
const ENGLISH58_WORD_MAP = new Map(
  RAW_ENGLISH58_WORDS.map((tuple) => [tuple[0], tuple])
);

const english58WordId = (key: string): string => `e58-${key.replace(':', '-')}`;

const numericSuffix = (value: string): number =>
  Number(/(\d+)$/.exec(value)?.[1] ?? 0);

const buildEnglish58Textbooks = (): TextbookDefinition[] =>
  RAW_ENGLISH58_TEXTBOOKS.map((rawTextbook) => {
    let textbookOrder = 0;
    const books = rawTextbook.books
      .slice()
      .sort((left, right) => left.bookOrder - right.bookOrder)
      .map((rawBook) => {
        const chapterId = rawBook.chapterId || chapterIdFor(rawBook.grade, rawBook.term);
        const bookWordIds: string[] = [];
        const seenBookWords = new Set<string>();
        const units = rawBook.units
          .slice()
          .sort((left, right) => numericSuffix(left.id) - numericSuffix(right.id));
        const groups: TextbookGroupDefinition[] = units.map((unit, unitIndex) => {
          const unitWordIds: string[] = [];
          const seenUnitWords = new Set<string>();
          for (const key of unit.wordKeys) {
            const wordId = english58WordId(key);
            const tuple = ENGLISH58_WORD_MAP.get(key);
            if (!tuple) continue;
            if (!ENGLISH58_ENTRIES[wordId]) {
              ENGLISH58_ENTRIES[wordId] = {
                id: wordId,
                word: tuple[1],
                meaning: tuple[2],
                phonetic: tuple[3],
                example: tuple[4] || undefined,
                exampleZh: tuple[5] || undefined,
                grade: rawBook.grade,
                term: rawBook.term,
                module: moduleNumberFor(unitIndex + 1),
                unitTitles: [unit.label, ''],
                order: ++textbookOrder,
                bookLabel: rawBook.label,
                chapterId,
                kind: /\s/.test(tuple[1].trim()) ? 'phrase' : 'word',
                textbookId: rawTextbook.id,
                groupLabel: unit.label
              };
            }
            if (!seenUnitWords.has(wordId)) {
              seenUnitWords.add(wordId);
              unitWordIds.push(wordId);
            }
            if (!seenBookWords.has(wordId)) {
              seenBookWords.add(wordId);
              bookWordIds.push(wordId);
            }
          }
          return {
            id: `${rawTextbook.id}-${unit.id}`,
            label: unit.label,
            unitTitles: [unit.label, ''],
            wordIds: unitWordIds,
            order: unitIndex + 1
          };
        });

        return {
          grade: rawBook.grade,
          term: rawBook.term,
          bookLabel: rawBook.label,
          chapterId,
          groups,
          wordIds: bookWordIds
        };
      });

    const uniqueWordIds = new Set(books.flatMap((book) => book.wordIds));
    return {
      id: rawTextbook.id,
      name: rawTextbook.name,
      shortName: rawTextbook.shortName,
      description: rawTextbook.lead,
      stageLabel: rawTextbook.stageLabel,
      source: 'english58' as const,
      publishedWordCount: rawTextbook.publishedWordCount,
      uniqueWordCount: uniqueWordIds.size,
      wordCount: books.reduce((sum, book) => sum + book.wordIds.length, 0),
      books
    };
  });

const legacyTextbook = buildLegacyTextbook();
const bankTextbooks = buildNewTextbooks();
const english58Textbooks = buildEnglish58Textbooks();

export const TEXTBOOKS: TextbookDefinition[] = [
  legacyTextbook,
  ...bankTextbooks,
  ...english58Textbooks
];

export const TEXTBOOK_CHOOSER_LIST: TextbookDefinition[] = [
  ...english58Textbooks,
  legacyTextbook
];

const TEXTBOOK_MAP: Record<string, TextbookDefinition> = Object.fromEntries(
  TEXTBOOKS.map((textbook) => [textbook.id, textbook])
);

export const ALL_TEXTBOOK_WORD_COUNT = TEXTBOOKS.reduce((sum, textbook) => sum + textbook.wordCount, 0);

export const ENGLISH58_TEXTBOOK_COUNT = english58Textbooks.length;
export const ENGLISH58_BOOK_COUNT = english58Textbooks.reduce(
  (sum, textbook) => sum + textbook.books.length,
  0
);
export const ENGLISH58_UNIT_COUNT = english58Textbooks.reduce(
  (sum, textbook) => sum + textbook.books.reduce((bookSum, book) => bookSum + book.groups.length, 0),
  0
);
export const ENGLISH58_UNIQUE_WORD_COUNT = Object.keys(ENGLISH58_ENTRIES).length;
export const ENGLISH58_MANIFEST_ROW_COUNT = RAW_ENGLISH58_STATS.manifestRowCount;

export const isTextbookId = (value: unknown): value is string =>
  typeof value === 'string' && value in TEXTBOOK_MAP;

export const getTextbookById = (id: string | undefined): TextbookDefinition | undefined =>
  id ? TEXTBOOK_MAP[id] : undefined;

export const getWordById = (id: string | undefined): WordEntry | undefined =>
  id ? LEGACY_WORD_MAP[id] ?? NEW_TEXTBOOK_ENTRIES[id] ?? ENGLISH58_ENTRIES[id] : undefined;

export const hasPronunciation = (wordId: string | undefined): boolean =>
  Boolean(wordId && PRONUNCIATION_FILES[wordId]);

export function normalizeTextbookSelection(
  value: Partial<TextbookSelection> | null | undefined
): TextbookSelection {
  const selected: string[] = [];
  const seen = new Set<string>();
  if (Array.isArray(value?.selectedTextbookIds)) {
    for (const id of value.selectedTextbookIds) {
      if (!isTextbookId(id) || seen.has(id)) continue;
      seen.add(id);
      selected.push(id);
    }
  }
  if (selected.length === 0) selected.push(LEGACY_TEXTBOOK_ID);
  const candidateMain = typeof value?.mainTextbookId === 'string' && selected.includes(value.mainTextbookId)
    ? value.mainTextbookId
    : selected[0];
  return {
    selectedTextbookIds: selected,
    mainTextbookId: candidateMain
  };
}

export function validateTextbookSelection(
  value: Partial<TextbookSelection> | null | undefined
): string | null {
  if (!value || !Array.isArray(value.selectedTextbookIds) || value.selectedTextbookIds.length === 0) {
    return '请至少选择一本教材。';
  }
  if (value.selectedTextbookIds.some((id) => !isTextbookId(id))) {
    return '包含无法识别的教材，请重新选择。';
  }
  if (!isTextbookId(value.mainTextbookId)) {
    return '请选择一本主教材。';
  }
  if (!value.selectedTextbookIds.includes(value.mainTextbookId)) {
    return '主教材必须在已选教材中。';
  }
  return null;
}

export function getSelectedTextbookIds(
  value?: Partial<TextbookSelection> | null
): string[] {
  const normalized = normalizeTextbookSelection(value);
  return [
    normalized.mainTextbookId,
    ...normalized.selectedTextbookIds.filter((id) => id !== normalized.mainTextbookId)
  ];
}

const selectedWordCache = new Map<string, string[]>();

export function getSelectedWordIds(value?: Partial<TextbookSelection> | null): string[] {
  const normalized = normalizeTextbookSelection(value);
  const orderedIds = getSelectedTextbookIds(normalized);
  const cacheKey = orderedIds.join('|');
  const cached = selectedWordCache.get(cacheKey);
  if (cached) return cached;

  const wordIds: string[] = [];
  const seen = new Set<string>();
  for (const textbookId of orderedIds) {
    const textbook = TEXTBOOK_MAP[textbookId];
    if (!textbook) continue;
    for (const book of textbook.books) {
      for (const wordId of book.wordIds) {
        if (seen.has(wordId)) continue;
        seen.add(wordId);
        wordIds.push(wordId);
      }
    }
  }
  selectedWordCache.set(cacheKey, wordIds);
  return wordIds;
}

export function getSelectedWordCount(value?: Partial<TextbookSelection> | null): number {
  return getSelectedWordIds(value).length;
}

export function coverTheme(textbookId: string): TextbookCoverTheme {
  return TEXTBOOK_COVER_THEMES[textbookId] ?? TEXTBOOK_COVER_THEMES[LEGACY_TEXTBOOK_ID];
}
