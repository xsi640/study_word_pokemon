import type { MapId } from '../types';
import { CHAPTER_MAINLINE_DEFINITIONS } from './mainline/compiler';
export type {
  MainlineTeamMember,
  MainlineBadge,
  MainlineTrainer,
  MainlineLeader,
  MainlineStoryNpc,
  ChapterMainlineDefinition
} from './mainline/schema';
import type { ChapterMainlineDefinition, MainlineBadge } from './mainline/schema';

export type ChapterMapId = MapId;

export const MAINLINE_BADGES: MainlineBadge[] = [
  {
    id: 'boulder',
    name: '灰色徽章',
    glyph: '岩',
    color: '#8d8d94',
    chapterId: 'chapter-1-pewter',
    description: '尼比道馆的证明，象征岩石般的沉稳。'
  },
  {
    id: 'cascade',
    name: '蓝色徽章',
    glyph: '滴',
    color: '#4aa3ff',
    chapterId: 'chapter-2-cerulean',
    description: '华蓝道馆的证明，像水珠一样映照单词的光芒。'
  },
  {
    id: 'thunder',
    name: '橙色徽章',
    glyph: '电',
    color: '#f5a623',
    chapterId: 'chapter-3-vermilion',
    description: '枯叶道馆的证明，拥有闪电般的答题速度。'
  },
  {
    id: 'rainbow',
    name: '彩虹徽章',
    glyph: '花',
    color: '#e85fb0',
    chapterId: 'chapter-4-celadon',
    description: '玉虹道馆的证明，如花朵般盛开的词义积累。'
  },
  {
    id: 'soul',
    name: '粉红徽章',
    glyph: '心',
    color: '#e94b8a',
    chapterId: 'chapter-5-fuchsia',
    description: '浅红道馆的证明，洞察词义与心境的力量。'
  },
  {
    id: 'volcano',
    name: '赤红徽章',
    glyph: '焰',
    color: '#ef5b3f',
    chapterId: 'chapter-6-cinnabar',
    description: '红莲道馆的证明，如熔岩般炽热的斗志。'
  },
  {
    id: 'marsh',
    name: '深红徽章',
    glyph: '地',
    color: '#8e5a3c',
    chapterId: 'chapter-7-indigo',
    description: '石英道馆的证明，大地般坚实的单词基础。'
  },
  {
    id: 'champion',
    name: '冠军徽章',
    glyph: '冠',
    color: '#d4af37',
    chapterId: 'chapter-8-champion',
    description: '击败冠军青绿的证明，关都冠军殿堂的最高荣誉。'
  }
];

export const badgeById = (id: string): MainlineBadge | undefined =>
  MAINLINE_BADGES.find((badge) => badge.id === id);

export const LEGACY_BADGE_ALIASES: Record<string, string> = {
  灰色徽章: 'boulder',
  蓝色徽章: 'cascade',
  橙色徽章: 'thunder',
  彩虹徽章: 'rainbow',
  粉红徽章: 'soul',
  赤红徽章: 'volcano',
  深红徽章: 'marsh',
  冠军徽章: 'champion'
};

export const CHAPTER_MAINLINES: ChapterMainlineDefinition[] = CHAPTER_MAINLINE_DEFINITIONS;

export const mainlineByChapterId = (chapterId: string): ChapterMainlineDefinition | undefined =>
  CHAPTER_MAINLINES.find((entry) => entry.chapterId === chapterId);

export const mainlineByMapId = (mapId: MapId): ChapterMainlineDefinition | undefined =>
  CHAPTER_MAINLINES.find((entry) => entry.mapIds.includes(mapId));

export const mainlineByOrder = (order: number): ChapterMainlineDefinition | undefined =>
  CHAPTER_MAINLINES.find((entry) => entry.order === order);

export const isGymMapId = (mapId: MapId): boolean =>
  CHAPTER_MAINLINES.some((entry) => entry.gymMapId === mapId);
