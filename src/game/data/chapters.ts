import type { CurriculumModule, CurriculumStage, Grade, MapId, ModuleNumber, Term, WorldDefinition } from '../types';
import { CURRICULUM_STAGES, idsForModules, modulesForBook } from './vocabulary';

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

export const worldForMap = (mapId: MapId): WorldDefinition | undefined =>
  WORLDS.find((world) => world.mapIds.includes(mapId));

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
