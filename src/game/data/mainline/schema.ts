import type {
  BuildingDefinition,
  EncounterTableEntry,
  MapId,
  ModuleNumber,
  NpcDefinition,
  PortalDefinition,
  PropDefinition
} from '../../types';

export interface MainlineTeamMember {
  speciesId: string;
  level: number;
}

export interface MainlineBadge {
  id: string;
  name: string;
  glyph: string;
  color: string;
  chapterId: string;
  description: string;
}

export interface MainlineTrainer {
  id: string;
  name: string;
  sprite: string;
  trainerTitle: string;
  x: number;
  y: number;
  dialogue: string[];
  postDefeatDialogue: string[];
  team: MainlineTeamMember[];
  flag: string;
}

export interface MainlineLeader {
  id: string;
  name: string;
  sprite: string;
  trainerTitle: string;
  dialogue: string[];
  postDefeatDialogue: string[];
  team: MainlineTeamMember[];
  flag: string;
  badgeId: string;
  rewardCoins: number;
  blockedDialogue: string[];
}

export interface MainlineStoryNpc {
  id: string;
  name: string;
  sprite: string;
  trainerTitle: string;
  /** Defaults to the chapter city when omitted. */
  mapId?: MapId;
  x: number;
  y: number;
  dialogue: string[];
  postDefeatDialogue: string[];
  team: MainlineTeamMember[];
  flag: string;
  action: 'rocket' | 'trainer';
  requireFlag?: string;
  requireFlags?: string[];
  blockedDialogue?: string[];
  patrol?: boolean;
}

export interface ChapterMainlineShape {
  chapterId: string;
  worldId: string;
  slug: string;
  order: number;
  cityMapId: MapId;
  gymMapId: MapId;
  dungeonMapId: MapId;
  cityName: string;
  citySubtitle: string;
  gymTitle: string;
  gymSubtitle: string;
  gymBadgeLabel: string;
  signText: string;
  guideDialogue: string[];
  gymGuideDialogue: string[];
  dungeonName: string;
  dungeonBossName: string;
  dungeonBossTitle: string;
  bossFlag: string;
  altarName: string;
  altarFlag: string;
  leaderFlag: string;
  requiredBadges: string[];
  trainerFlags: string[];
  trainers: MainlineTrainer[];
  leader: MainlineLeader;
  storyNpc?: MainlineStoryNpc;
  /** Additional gated story trainers on routes/dungeon layers. */
  storyNpcs?: MainlineStoryNpc[];
  /** Extra flags required before the gym leader accepts a challenge. */
  leaderRequireFlags?: string[];
}

export interface ChapterMapIds {
  cityMapId: MapId;
  centerMapId: MapId;
  martMapId: MapId;
  gymMapId: MapId;
  route1MapId: MapId;
  route2MapId: MapId;
  dungeonEntryMapId: MapId;
  dungeonDepthsMapId: MapId;
  dungeonMapId: MapId;
}

export interface ChapterMainlineDefinition extends ChapterMainlineShape, ChapterMapIds {
  mapIds: MapId[];
}

export type ChapterMainlineInput = Omit<
  ChapterMainlineDefinition,
  Exclude<keyof ChapterMapIds, 'cityMapId' | 'gymMapId' | 'dungeonMapId'> | 'mapIds'
>;

export interface ChapterMapSeed {
  id: MapId;
  name: string;
  subtitle: string;
  terrain: string[][];
  buildings?: BuildingDefinition[];
  props?: PropDefinition[];
  npcs?: NpcDefinition[];
  portals?: PortalDefinition[];
  encounters?: EncounterTableEntry[];
  encounterChance?: number;
  isIndoor?: boolean;
}

export interface ChapterBlueprint {
  mainline: ChapterMainlineInput;
  /** Worker-authored maps. Center and Mart interiors are generated automatically. */
  maps: ChapterMapSeed[];
  mapModules: Partial<Record<MapId, ModuleNumber[]>>;
  locations: string[];
  note: string;
}

export const chapterMapIdsFor = (slug: string, cityMapId?: MapId): ChapterMapIds => ({
  cityMapId: cityMapId ?? (`world-${slug}` as MapId),
  centerMapId: `world-${slug}-center` as MapId,
  martMapId: `world-${slug}-mart` as MapId,
  gymMapId: `world-${slug}-gym` as MapId,
  route1MapId: `world-${slug}-route1` as MapId,
  route2MapId: `world-${slug}-route2` as MapId,
  dungeonEntryMapId: `world-${slug}-dungeon-entry` as MapId,
  dungeonDepthsMapId: `world-${slug}-dungeon-depths` as MapId,
  dungeonMapId: `world-${slug}-dungeon` as MapId
});

export const ORDERED_CHAPTER_MAP_KEYS: (keyof ChapterMapIds)[] = [
  'cityMapId',
  'centerMapId',
  'martMapId',
  'gymMapId',
  'route1MapId',
  'route2MapId',
  'dungeonEntryMapId',
  'dungeonDepthsMapId',
  'dungeonMapId'
];

export const chapterMapIdList = (ids: ChapterMapIds): MapId[] =>
  ORDERED_CHAPTER_MAP_KEYS.map((key) => ids[key]);
