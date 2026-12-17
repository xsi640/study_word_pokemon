import type { CurriculumModule, CurriculumStage, Grade, MapId, ModuleNumber, Term, WorldDefinition } from '../types';
import { CURRICULUM_STAGES, idsForModules, modulesForBook } from './vocabulary';
import {
  DEFAULT_TEXTBOOK_SELECTION,
  LEGACY_TEXTBOOK_ID,
  getSelectedTextbookIds,
  getTextbookById,
  normalizeTextbookSelection,
  type TextbookBookDefinition,
  type TextbookDefinition,
  type TextbookGroupDefinition,
  type TextbookSelection
} from './textbooks';

export const CHAPTER_ONE_ID = 'chapter-1-pewter';

// Story-map assignments are intentionally explicit. A chapter can only become
// playable once every location it references exists in MAPS.
export const CHAPTER_ONE_MAP_MODULES: Partial<Record<MapId, ModuleNumber[]>> = {
  'pallet-cavern': [1],
  route1: [1],
  'route1-meadow': [1],
  'route1-grove': [1],
  'route1-hill': [1],
  'route1-north': [1],
  viridian: [2],
  'viridian-cavern': [2, 3],
  route2: [3],
  'route2-grove': [3],
  cave: [4],
  'cave-depths-1': [4],
  'cave-depths-2': [4],
  'cave-core': [1, 2, 3, 4],
  forest: [5],
  'forest-deep': [5],
  'forest-north': [5],
  pewter: [6, 7, 8],
  'pewter-mine': [6, 7, 8],
  centerPewter: [9, 10],
  gym: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
};

const WORLD_ENTRY_MAP_MODULES: Record<string, Partial<Record<MapId, ModuleNumber[]>>> = {
  'chapter-2-cerulean': {
    'world-cerulean': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    'world-cerulean-dungeon': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  'chapter-3-vermilion': {
    'world-vermilion': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    'world-vermilion-dungeon': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  'chapter-4-celadon': {
    'world-celadon': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    'world-celadon-dungeon': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  'chapter-5-fuchsia': {
    'world-fuchsia': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    'world-fuchsia-dungeon': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  'chapter-6-cinnabar': {
    'world-cinnabar': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    'world-cinnabar-dungeon': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  'chapter-7-indigo': {
    'world-indigo': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    'world-indigo-dungeon': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  'chapter-8-champion': {
    'world-champion': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    'world-champion-dungeon': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  }
};

export const CHAPTER_ONE_MAP_IDS: MapId[] = [
  'pallet',
  'pallet-cavern',
  'centerPallet',
  'martPallet',
  'lab',
  'route1',
  'route1-meadow',
  'route1-grove',
  'route1-hill',
  'route1-north',
  'viridian',
  'viridian-cavern',
  'centerViridian',
  'martViridian',
  'route2',
  'route2-grove',
  'forest',
  'forest-deep',
  'forest-north',
  'cave',
  'cave-depths-1',
  'cave-depths-2',
  'cave-core',
  'pewter',
  'pewter-mine',
  'centerPewter',
  'martPewter',
  'gym'
];

export const WORLDS: WorldDefinition[] = [
  {
    id: 'world-pewter',
    chapterId: 'chapter-1-pewter',
    name: '尼比世界',
    subtitle: '当前可玩 · 真新镇至尼比道馆',
    bookLabel: '三年级上册',
    entryMap: 'pallet',
    entryX: 13,
    entryY: 12,
    mapIds: CHAPTER_ONE_MAP_IDS,
    status: 'playable'
  },
  {
    id: 'world-cerulean',
    chapterId: 'chapter-2-cerulean',
    name: '华蓝世界',
    subtitle: '世界入口可探索，完整主线剧情待制作',
    bookLabel: '三年级下册',
    entryMap: 'world-cerulean',
    entryX: 13,
    entryY: 12,
    mapIds: ['world-cerulean', 'world-cerulean-dungeon'],
    status: 'planned'
  },
  {
    id: 'world-vermilion',
    chapterId: 'chapter-3-vermilion',
    name: '枯叶世界',
    subtitle: '世界入口可探索，完整主线剧情待制作',
    bookLabel: '四年级上册',
    entryMap: 'world-vermilion',
    entryX: 13,
    entryY: 12,
    mapIds: ['world-vermilion', 'world-vermilion-dungeon'],
    status: 'planned'
  },
  {
    id: 'world-celadon',
    chapterId: 'chapter-4-celadon',
    name: '玉虹世界',
    subtitle: '世界入口可探索，完整主线剧情待制作',
    bookLabel: '四年级下册',
    entryMap: 'world-celadon',
    entryX: 13,
    entryY: 12,
    mapIds: ['world-celadon', 'world-celadon-dungeon'],
    status: 'planned'
  },
  {
    id: 'world-fuchsia',
    chapterId: 'chapter-5-fuchsia',
    name: '浅红世界',
    subtitle: '世界入口可探索，完整主线剧情待制作',
    bookLabel: '五年级上册',
    entryMap: 'world-fuchsia',
    entryX: 13,
    entryY: 12,
    mapIds: ['world-fuchsia', 'world-fuchsia-dungeon'],
    status: 'planned'
  },
  {
    id: 'world-cinnabar',
    chapterId: 'chapter-6-cinnabar',
    name: '红莲世界',
    subtitle: '世界入口可探索，完整主线剧情待制作',
    bookLabel: '五年级下册',
    entryMap: 'world-cinnabar',
    entryX: 13,
    entryY: 12,
    mapIds: ['world-cinnabar', 'world-cinnabar-dungeon'],
    status: 'planned'
  },
  {
    id: 'world-indigo',
    chapterId: 'chapter-7-indigo',
    name: '石英世界',
    subtitle: '世界入口可探索，完整主线剧情待制作',
    bookLabel: '六年级上册',
    entryMap: 'world-indigo',
    entryX: 13,
    entryY: 12,
    mapIds: ['world-indigo', 'world-indigo-dungeon'],
    status: 'planned'
  },
  {
    id: 'world-champion',
    chapterId: 'chapter-8-champion',
    name: '冠军世界',
    subtitle: '世界入口可探索，完整主线剧情待制作',
    bookLabel: '六年级下册',
    entryMap: 'world-champion',
    entryX: 13,
    entryY: 12,
    mapIds: ['world-champion', 'world-champion-dungeon'],
    status: 'planned'
  }
];

export interface ChapterDefinition extends CurriculumStage {
  modules: CurriculumModule[];
  mapModules: Partial<Record<MapId, ModuleNumber[]>>;
}

export const CHAPTERS: ChapterDefinition[] = CURRICULUM_STAGES
  .map((stage) => ({
    ...stage,
    modules: modulesForBook(stage.grade, stage.term),
    mapModules: stage.id === CHAPTER_ONE_ID
      ? CHAPTER_ONE_MAP_MODULES
      : WORLD_ENTRY_MAP_MODULES[stage.id] ?? {}
  }))
  .sort((left, right) => left.order - right.order);

export const PLAYABLE_CHAPTERS = CHAPTERS.filter((chapter) => chapter.status === 'playable');

export const chapterById = (id: string): ChapterDefinition | undefined =>
  CHAPTERS.find((chapter) => chapter.id === id);

export const chapterForBook = (grade: number, term: string): ChapterDefinition | undefined =>
  CHAPTERS.find((chapter) => chapter.grade === grade && chapter.term === term);

export const chapterForModule = (module: CurriculumModule): ChapterDefinition | undefined =>
  chapterById(module.chapterId);

export const chapterForMap = (mapId: MapId): ChapterDefinition | undefined =>
  CHAPTERS.find((entry) => entry.mapModules[mapId]?.length);

export const worldForMap = (mapId: MapId): WorldDefinition | undefined =>
  WORLDS.find((world) => world.mapIds.includes(mapId));

export const modulesForMap = (mapId: MapId): ModuleNumber[] => {
  const chapter = chapterForMap(mapId);
  return chapter?.mapModules[mapId] ?? [];
};

export interface WordSource {
  wordIds: string[];
  bookLabel: string;
  moduleLabel: string;
  unitTitles: [string, string][];
}

const EMPTY_WORD_SOURCE: WordSource = {
  wordIds: [],
  bookLabel: '',
  moduleLabel: '',
  unitTitles: []
};

const sortedModules = (modules: ModuleNumber[]): ModuleNumber[] =>
  [...new Set(modules)].sort((left, right) => left - right);

const formatModuleNumbers = (modules: ModuleNumber[]): string => {
  if (modules.length === 0) return '';
  if (modules.length === 1) return `Module ${modules[0]}`;
  const contiguous = modules.every((module, index) => index === 0 || module === modules[index - 1] + 1);
  return contiguous ? `Module ${modules[0]}–${modules[modules.length - 1]}` : `Module ${modules.join('、')}`;
};

const formatUnitRanges = (modules: ModuleNumber[]): string => {
  if (modules.length === 0) return '';
  const ranges: string[] = [];
  let start = modules[0];
  let end = modules[0];
  const flush = (): void => {
    const firstUnit = start * 2 - 1;
    const lastUnit = end * 2;
    ranges.push(`Unit ${firstUnit}–${lastUnit}`);
  };
  for (const module of modules.slice(1)) {
    if (module === end + 1) {
      end = module;
    } else {
      flush();
      start = module;
      end = module;
    }
  }
  flush();
  return ranges.join('、');
};

const groupsForSlots = (
  book: TextbookBookDefinition,
  slots: ModuleNumber[]
): TextbookGroupDefinition[] => {
  const count = book.groups.length;
  if (count === 0) return [];
  const groups: TextbookGroupDefinition[] = [];
  const seen = new Set<string>();
  for (const slot of slots) {
    const matched = count > 10
      ? slot === 10
        ? book.groups.slice(9)
        : [book.groups[slot - 1]]
      : [book.groups[(slot - 1) % count]];
    for (const group of matched) {
      if (!group || seen.has(group.id)) continue;
      seen.add(group.id);
      groups.push(group);
    }
  }
  return groups;
};

const groupSpanLabel = (groups: TextbookGroupDefinition[]): string => {
  if (groups.length <= 1) return groups[0]?.label ?? '';
  const unitPattern = /^Unit\s+(\d+)/i;
  const firstUnit = unitPattern.exec(groups[0].label);
  const lastUnit = unitPattern.exec(groups[groups.length - 1].label);
  if (firstUnit && lastUnit) return `Unit ${firstUnit[1]}–${lastUnit[1]}`;
  return `${groups[0].label}–${groups[groups.length - 1].label}`;
};

const bookForChapterSlot = (
  textbook: TextbookDefinition,
  grade: Grade,
  term: Term
): TextbookBookDefinition | undefined => {
  const chapter = chapterForBook(grade, term);
  if (chapter) {
    const byChapterId = textbook.books.find((entry) => entry.chapterId === chapter.id);
    if (byChapterId) return byChapterId;
  }
  const exact = textbook.books.find((entry) => entry.grade === grade && entry.term === term);
  if (exact) return exact;
  if (!chapter || textbook.books.length === 0) return textbook.books[textbook.books.length - 1];
  const chapterIndex = CHAPTERS.findIndex((entry) => entry.id === chapter.id);
  if (chapterIndex < 0) return undefined;
  return textbook.books[Math.min(chapterIndex, textbook.books.length - 1)];
};

export const wordSourceForModules = (
  modules: ModuleNumber[],
  grade: Grade = 3,
  term: Term = '上',
  selection?: Partial<TextbookSelection> | null
): WordSource => {
  const ordered = sortedModules(modules);
  if (ordered.length === 0) return { ...EMPTY_WORD_SOURCE };

  const normalized = normalizeTextbookSelection(selection ?? DEFAULT_TEXTBOOK_SELECTION);
  const textbookIds = getSelectedTextbookIds(normalized);
  if (textbookIds.length === 1 && textbookIds[0] === LEGACY_TEXTBOOK_ID) {
    const selected = ordered
      .map((module) => modulesForBook(grade, term).find((entry) => entry.module === module))
      .filter((module): module is CurriculumModule => Boolean(module));
    if (selected.length === 0) return { ...EMPTY_WORD_SOURCE };
    return {
      wordIds: idsForModules(grade, term, ordered),
      bookLabel: selected[0].bookLabel,
      moduleLabel: `${formatModuleNumbers(ordered)} · ${formatUnitRanges(ordered)}`,
      unitTitles: selected.map((module) => [module.unitTitles[0], module.unitTitles[1]])
    };
  }

  const wordIds: string[] = [];
  const seenWords = new Set<string>();
  const unitTitles: [string, string][] = [];
  const seenUnits = new Set<string>();
  const bookLabels: string[] = [];
  const moduleLabels: string[] = [];
  const multipleTextbooks = textbookIds.length > 1;

  for (const textbookId of textbookIds) {
    const textbook = getTextbookById(textbookId);
    const book = textbook ? bookForChapterSlot(textbook, grade, term) : undefined;
    if (!textbook || !book) continue;
    const groups = groupsForSlots(book, ordered);
    if (groups.length === 0) continue;

    for (const group of groups) {
      for (const wordId of group.wordIds) {
        if (seenWords.has(wordId)) continue;
        seenWords.add(wordId);
        wordIds.push(wordId);
      }
      const unitKey = `${textbook.id}:${group.id}`;
      if (!seenUnits.has(unitKey)) {
        seenUnits.add(unitKey);
        unitTitles.push([group.unitTitles[0], group.unitTitles[1]]);
      }
    }

    const label = groupSpanLabel(groups);
    if (multipleTextbooks) {
      bookLabels.push(`${textbook.shortName} ${book.bookLabel}`);
      moduleLabels.push(`${textbook.shortName}: ${label}`);
    } else {
      const prefix = textbook.id === LEGACY_TEXTBOOK_ID ? '' : `${textbook.shortName} · `;
      bookLabels.push(`${prefix}${book.bookLabel}`);
      moduleLabels.push(`${prefix}${label}`);
    }
  }

  if (wordIds.length === 0) return { ...EMPTY_WORD_SOURCE };
  return {
    wordIds,
    bookLabel: bookLabels.join(' + '),
    moduleLabel: moduleLabels.join(' ｜ '),
    unitTitles
  };
};

export const wordSourceForMap = (
  mapId: MapId,
  selection?: Partial<TextbookSelection> | null
): WordSource => {
  const chapter = chapterForMap(mapId);
  if (!chapter) return { ...EMPTY_WORD_SOURCE };
  return wordSourceForModules(chapter.mapModules[mapId] ?? [], chapter.grade, chapter.term, selection);
};

export const wordPoolForMap = (
  mapId: MapId,
  selection?: Partial<TextbookSelection> | null
): string[] => wordSourceForMap(mapId, selection).wordIds;
