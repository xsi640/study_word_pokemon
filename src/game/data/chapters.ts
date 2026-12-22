import type { CurriculumModule, CurriculumStage, Grade, MapId, ModuleNumber, Term, WorldDefinition } from '../types';
import { CURRICULUM_STAGES, idsForModules, modulesForBook } from './vocabulary';
import { CHAPTER_MAINLINES } from './chapter-mainline';
import { COMPILED_CHAPTERS } from './mainline/compiler';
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

const WORLD_ENTRY_MAP_MODULES: Record<string, Partial<Record<MapId, ModuleNumber[]>>> = Object.fromEntries(
  COMPILED_CHAPTERS.map((compiled) => [compiled.definition.chapterId, compiled.mapModules])
);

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

const WORLD_NAMES: Record<string, string> = {
  'chapter-2-cerulean': '华蓝世界',
  'chapter-3-vermilion': '枯叶世界',
  'chapter-4-celadon': '玉虹世界',
  'chapter-5-fuchsia': '浅红世界',
  'chapter-6-cinnabar': '红莲世界',
  'chapter-7-indigo': '石英世界',
  'chapter-8-champion': '冠军世界'
};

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
  ...CHAPTER_MAINLINES.map((mainline): WorldDefinition => {
    const stage = CURRICULUM_STAGES.find((entry) => entry.id === mainline.chapterId);
    return {
      id: mainline.worldId,
      chapterId: mainline.chapterId,
      name: WORLD_NAMES[mainline.chapterId] ?? mainline.cityName,
      subtitle: `当前可玩 · ${mainline.cityName}至${mainline.gymTitle}`,
      bookLabel: stage?.bookLabel ?? '',
      entryMap: mainline.cityMapId,
      entryX: 13,
      entryY: 12,
      mapIds: mainline.mapIds,
      status: 'playable'
    };
  })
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
