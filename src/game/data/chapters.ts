import type { CurriculumModule, CurriculumStage, Grade, MapId, ModuleNumber, Term } from '../types';
import { CURRICULUM_STAGES, idsForModules, modulesForBook } from './vocabulary';

export const CHAPTER_ONE_ID = 'chapter-1-pewter';

// Story-map assignments are intentionally explicit. A chapter can only become
// playable once every location it references exists in MAPS.
export const CHAPTER_ONE_MAP_MODULES: Partial<Record<MapId, ModuleNumber[]>> = {
  route1: [1],
  'route1-meadow': [1],
  'route1-grove': [1],
  'route1-hill': [1],
  'route1-north': [1],
  viridian: [2],
  route2: [3],
  'route2-grove': [3],
  cave: [4],
  forest: [5],
  'forest-deep': [5],
  'forest-north': [5],
  pewter: [6, 7, 8],
  centerPewter: [9, 10],
  gym: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
};

export interface ChapterDefinition extends CurriculumStage {
  modules: CurriculumModule[];
  mapModules: Partial<Record<MapId, ModuleNumber[]>>;
}

export const CHAPTERS: ChapterDefinition[] = CURRICULUM_STAGES
  .map((stage) => ({
    ...stage,
    modules: modulesForBook(stage.grade, stage.term),
    mapModules: stage.id === CHAPTER_ONE_ID ? CHAPTER_ONE_MAP_MODULES : {}
  }))
  .sort((left, right) => left.order - right.order);

export const PLAYABLE_CHAPTERS = CHAPTERS.filter((chapter) => chapter.status === 'playable');

export const chapterById = (id: string): ChapterDefinition | undefined =>
  CHAPTERS.find((chapter) => chapter.id === id);

export const chapterForBook = (grade: number, term: string): ChapterDefinition | undefined =>
  CHAPTERS.find((chapter) => chapter.grade === grade && chapter.term === term);

export const chapterForModule = (module: CurriculumModule): ChapterDefinition | undefined =>
  chapterById(module.chapterId);

export const modulesForMap = (mapId: MapId): ModuleNumber[] => {
  const chapter = CHAPTERS.find((entry) => entry.mapModules[mapId]?.length);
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

export const wordSourceForModules = (
  modules: ModuleNumber[],
  grade: Grade = 3,
  term: Term = '上'
): WordSource => {
  const ordered = sortedModules(modules);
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
};

export const wordSourceForMap = (mapId: MapId): WordSource => {
  const chapter = CHAPTERS.find((entry) => entry.mapModules[mapId]?.length);
  if (!chapter) return { ...EMPTY_WORD_SOURCE };
  return wordSourceForModules(chapter.mapModules[mapId] ?? [], chapter.grade, chapter.term);
};

export const wordPoolForMap = (mapId: MapId): string[] => wordSourceForMap(mapId).wordIds;
