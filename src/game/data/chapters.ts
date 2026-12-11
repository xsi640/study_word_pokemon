import type { CurriculumModule, CurriculumStage, MapId, ModuleNumber } from '../types';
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

export const wordPoolForMap = (mapId: MapId): string[] => {
  const chapter = CHAPTERS.find((entry) => entry.mapModules[mapId]?.length);
  if (!chapter) return [];
  return idsForModules(chapter.grade, chapter.term, chapter.mapModules[mapId] ?? []);
};
