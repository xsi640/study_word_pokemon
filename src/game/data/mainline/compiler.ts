import type {
  MapId,
  ModuleNumber,
  NpcDefinition,
  WorldMapDefinition
} from '../../types';
import {
  chapterMapIdList,
  chapterMapIdsFor,
  type ChapterBlueprint,
  type ChapterMainlineDefinition,
  type ChapterMainlineInput,
  type ChapterMapIds,
  type ChapterMapSeed,
  type MainlineLeader,
  type MainlineStoryNpc,
  type MainlineTrainer
} from './schema';
import { CHAPTER_BLUEPRINTS } from './blueprints';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  fillRect,
  indoorBase,
  npc,
  portal
} from './helpers';

export interface CompiledChapter {
  definition: ChapterMainlineDefinition;
  maps: Partial<Record<MapId, WorldMapDefinition>>;
  mapModules: Partial<Record<MapId, ModuleNumber[]>>;
  locations: string[];
  note: string;
}

const asWorldMap = (seed: ChapterMapSeed): WorldMapDefinition => ({
  id: seed.id,
  name: seed.name,
  subtitle: seed.subtitle,
  width: MAP_WIDTH,
  height: MAP_HEIGHT,
  terrain: seed.terrain,
  buildings: seed.buildings ?? [],
  props: seed.props ?? [],
  npcs: seed.npcs ?? [],
  portals: seed.portals ?? [],
  encounters: seed.encounters ?? [],
  wordPool: [],
  encounterChance: seed.encounterChance ?? 0,
  ...(seed.isIndoor ? { isIndoor: true } : {})
});

const trainingNpc = (trainer: MainlineTrainer): NpcDefinition =>
  npc(trainer.id, trainer.name, trainer.sprite, trainer.x, trainer.y, trainer.dialogue, {
    action: 'trainer',
    trainerTitle: trainer.trainerTitle,
    enemyTeam: trainer.team,
    postDefeatDialogue: trainer.postDefeatDialogue,
    setFlag: trainer.flag
  });

const leaderNpc = (
  leader: MainlineLeader,
  mainline: ChapterMainlineInput
): NpcDefinition =>
  npc(leader.id, leader.name, leader.sprite, 13, 4, leader.dialogue, {
    action: 'leader',
    trainerTitle: leader.trainerTitle,
    enemyTeam: leader.team,
    postDefeatDialogue: leader.postDefeatDialogue,
    setFlag: leader.flag,
    badgeId: leader.badgeId,
    rewardCoins: leader.rewardCoins,
    requiredBadges: mainline.requiredBadges,
    requireFlags: [...new Set([...mainline.trainerFlags, ...(mainline.leaderRequireFlags ?? [])])],
    blockedDialogue: leader.blockedDialogue
  });

const storyNpcDefinition = (story: MainlineStoryNpc): NpcDefinition =>
  npc(story.id, story.name, story.sprite, story.x, story.y, story.dialogue, {
    action: story.action,
    trainerTitle: story.trainerTitle,
    enemyTeam: story.team,
    postDefeatDialogue: story.postDefeatDialogue,
    setFlag: story.flag,
    requireFlag: story.requireFlag,
    requireFlags: story.requireFlags,
    blockedDialogue: story.blockedDialogue,
    patrol: story.patrol
  });

const centerInterior = (
  id: MapId,
  name: string,
  returnMap: MapId,
  returnX: number,
  returnY: number
): WorldMapDefinition => {
  const terrain = indoorBase('i');
  fillRect(terrain, 8, 2, 10, 3, 'i');
  fillRect(terrain, 11, 14, 4, 2, 'i');
  terrain[15][13] = 'D';
  return {
    id,
    name,
    subtitle: '让伙伴们休息一下吧',
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    terrain,
    buildings: [],
    props: [
      { x: 12, y: 2, kind: 'sign', text: '宝可梦中心 · 免费治疗' },
      { x: 6, y: 8, kind: 'flower' },
      { x: 19, y: 8, kind: 'flower' }
    ],
    npcs: [
      npc(`${id}-nurse`, '护士乔伊', 'nurse', 13, 4, [
        '乔伊：欢迎来到宝可梦中心。',
        '乔伊：让我来帮你的宝可梦恢复体力吧。'
      ], { action: 'nurse' })
    ],
    portals: [portal(13, 15, returnMap, returnX, returnY)],
    encounters: [],
    wordPool: [],
    encounterChance: 0,
    isIndoor: true
  };
};

const martInterior = (
  id: MapId,
  name: string,
  returnMap: MapId,
  returnX: number,
  returnY: number
): WorldMapDefinition => {
  const terrain = indoorBase('i');
  fillRect(terrain, 8, 2, 10, 3, 'i');
  fillRect(terrain, 11, 14, 4, 2, 'i');
  terrain[15][13] = 'D';
  return {
    id,
    name,
    subtitle: '精灵球与冒险补给',
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    terrain,
    buildings: [],
    props: [
      { x: 12, y: 2, kind: 'sign', text: '友好商店 · 精灵球 100 · 伤药 40' },
      { x: 6, y: 8, kind: 'flower' },
      { x: 19, y: 8, kind: 'flower' }
    ],
    npcs: [
      npc(`${id}-clerk`, '店员', 'shopkeeper', 13, 4, [
        '店员：欢迎光临友好商店！',
        '店员：精灵球 100 金币，伤药 40 金币。'
      ], { action: 'shop' })
    ],
    portals: [portal(13, 15, returnMap, returnX, returnY)],
    encounters: [],
    wordPool: [],
    encounterChance: 0,
    isIndoor: true
  };
};

const ensureCityFacilities = (
  city: WorldMapDefinition,
  ids: ChapterMapIds
): void => {
  if (!city.npcs.some((entry) => entry.action === 'nurse')) {
    const center = city.buildings.find((entry) => entry.style === 'center');
    if (center) {
      city.npcs.push(npc(`${ids.cityMapId}-nurse`, '宝可梦中心的护士', 'nurse', center.doorX - 1, center.doorY + 1, [
        '护士：欢迎来到宝可梦中心。',
        '护士：让你的宝可梦恢复精神吧！'
      ], { action: 'nurse' }));
    }
  }
  if (!city.npcs.some((entry) => entry.action === 'shop')) {
    const mart = city.buildings.find((entry) => entry.style === 'mart');
    if (mart) {
      city.npcs.push(npc(`${ids.cityMapId}-clerk`, '友好商店店员', 'shopkeeper', mart.doorX - 1, mart.doorY + 1, [
        '店员：欢迎光临友好商店！',
        '店员：精灵球 100 金币，伤药 40 金币。'
      ], { action: 'shop' }));
    }
  }
};

const ensureFacilityPortals = (
  city: WorldMapDefinition,
  ids: ChapterMapIds,
  mainline: ChapterMainlineInput
): void => {
  const add = (style: 'center' | 'mart' | 'gym', targetMap: MapId): void => {
    const found = city.buildings.find((entry) => entry.style === style);
    if (!found) return;
    const exists = city.portals.some(
      (entry) => entry.x === found.doorX && entry.y === found.doorY
    );
    if (exists) return;
    const outsideY = Math.min(MAP_HEIGHT - 2, found.doorY + 1);
    const blocked =
      style === 'gym'
        ? `道馆馆主：先取得${mainline.requiredBadges.length > 0 ? '上一枚徽章' : '资格'}，才能挑战${mainline.gymTitle}。`
        : undefined;
    city.portals.push(portal(found.doorX, found.doorY, targetMap, 13, 14, undefined, blocked));
  };
  add('center', ids.centerMapId);
  add('mart', ids.martMapId);
  add('gym', ids.gymMapId);
};

const ensureFacilityReturnPortals = (
  gym: WorldMapDefinition | undefined,
  city: WorldMapDefinition,
  ids: ChapterMapIds
): void => {
  if (!gym) return;
  const gymBuilding = city.buildings.find((entry) => entry.style === 'gym');
  if (!gymBuilding) return;
  const exists = gym.portals.some((entry) => entry.x === 13 && entry.y === 15);
  if (exists) return;
  gym.portals.push(
    portal(13, 15, ids.cityMapId, gymBuilding.doorX, Math.min(MAP_HEIGHT - 2, gymBuilding.doorY + 1))
  );
};

const ensureGymNpcs = (
  gym: WorldMapDefinition | undefined,
  mainline: ChapterMainlineInput
): void => {
  if (!gym) return;
  const existing = new Set(gym.npcs.map((entry) => entry.id));
  for (const trainer of mainline.trainers) {
    if (!existing.has(trainer.id)) {
      gym.npcs.push(trainingNpc(trainer));
      existing.add(trainer.id);
    }
  }
  if (!existing.has(mainline.leader.id)) {
    gym.npcs.push(leaderNpc(mainline.leader, mainline));
    existing.add(mainline.leader.id);
  }
  const guideId = `${mainline.gymMapId}-guide`;
  if (!existing.has(guideId)) {
    gym.npcs.push(
      npc(guideId, '道馆助手', 'girl', 15, 13, mainline.gymGuideDialogue, { action: 'hint' })
    );
  }
};

const ensureStoryNpc = (
  maps: Partial<Record<MapId, WorldMapDefinition>>,
  story: MainlineStoryNpc,
  defaultMapId: MapId
): void => {
  const targetMapId = story.mapId ?? defaultMapId;
  const map = maps[targetMapId];
  if (!map) return;
  if (map.npcs.some((entry) => entry.id === story.id)) return;
  map.npcs.push(storyNpcDefinition(story));
};

const validateBlueprint = (blueprint: ChapterBlueprint, ids: ChapterMapIds): void => {
  const expected = new Set<MapId>(chapterMapIdList(ids));
  const seen = new Set<MapId>();
  for (const map of blueprint.maps) {
    if (!expected.has(map.id)) {
      throw new Error(`[${blueprint.mainline.chapterId}] unexpected map id: ${map.id}`);
    }
    if (seen.has(map.id)) {
      throw new Error(`[${blueprint.mainline.chapterId}] duplicate map id: ${map.id}`);
    }
    seen.add(map.id);
    if (map.terrain.length !== MAP_HEIGHT || map.terrain.some((row) => row.length !== MAP_WIDTH)) {
      throw new Error(`[${blueprint.mainline.chapterId}] ${map.id} terrain must be ${MAP_WIDTH}x${MAP_HEIGHT}`);
    }
  }
  for (const required of [ids.cityMapId, ids.gymMapId, ids.dungeonMapId] as MapId[]) {
    if (!seen.has(required)) {
      throw new Error(`[${blueprint.mainline.chapterId}] missing required map: ${required}`);
    }
  }
  if (blueprint.mainline.cityMapId !== ids.cityMapId) {
    throw new Error(`[${blueprint.mainline.chapterId}] cityMapId must be ${ids.cityMapId}`);
  }
  if (blueprint.mainline.gymMapId !== ids.gymMapId) {
    throw new Error(`[${blueprint.mainline.chapterId}] gymMapId must be ${ids.gymMapId}`);
  }
  if (blueprint.mainline.dungeonMapId !== ids.dungeonMapId) {
    throw new Error(`[${blueprint.mainline.chapterId}] dungeonMapId must be ${ids.dungeonMapId}`);
  }
};

export const compileChapterBlueprint = (blueprint: ChapterBlueprint): CompiledChapter => {
  const mainline = blueprint.mainline;
  const ids = chapterMapIdsFor(mainline.slug, mainline.cityMapId);
  validateBlueprint(blueprint, ids);

  const compiledMaps: Partial<Record<MapId, WorldMapDefinition>> = {};
  for (const seed of blueprint.maps) {
    compiledMaps[seed.id] = asWorldMap(seed);
  }

  const city = compiledMaps[ids.cityMapId];
  if (!city) throw new Error(`[${mainline.chapterId}] missing city map`);

  ensureFacilityPortals(city, ids, mainline);
  ensureCityFacilities(city, ids);

  const centerBuilding = city.buildings.find((entry) => entry.style === 'center');
  const martBuilding = city.buildings.find((entry) => entry.style === 'mart');
  if (centerBuilding) {
    const outsideX = centerBuilding.doorX;
    const outsideY = Math.min(MAP_HEIGHT - 2, centerBuilding.doorY + 1);
    compiledMaps[ids.centerMapId] = centerInterior(
      ids.centerMapId,
      `${mainline.cityName}宝可梦中心`,
      ids.cityMapId,
      outsideX,
      outsideY
    );
  }
  if (martBuilding) {
    const outsideX = martBuilding.doorX;
    const outsideY = Math.min(MAP_HEIGHT - 2, martBuilding.doorY + 1);
    compiledMaps[ids.martMapId] = martInterior(
      ids.martMapId,
      `${mainline.cityName}友好商店`,
      ids.cityMapId,
      outsideX,
      outsideY
    );
  }

  ensureFacilityReturnPortals(compiledMaps[ids.gymMapId], city, ids);
  ensureGymNpcs(compiledMaps[ids.gymMapId], mainline);

  if (mainline.storyNpc) {
    ensureStoryNpc(compiledMaps, mainline.storyNpc, ids.cityMapId);
  }
  for (const story of mainline.storyNpcs ?? []) {
    ensureStoryNpc(compiledMaps, story, ids.cityMapId);
  }

  const leaderRequirements = [...new Set([
    ...mainline.trainerFlags,
    ...(mainline.leaderRequireFlags ?? [])
  ])];
  const definition: ChapterMainlineDefinition = {
    ...mainline,
    trainerFlags: leaderRequirements,
    ...ids,
    mapIds: chapterMapIdList(ids)
  };

  const mapModules: Partial<Record<MapId, ModuleNumber[]>> = {
    ...blueprint.mapModules
  };
  for (const facilityMapId of [ids.centerMapId, ids.martMapId] as MapId[]) {
    if (!mapModules[facilityMapId]?.length) mapModules[facilityMapId] = [9, 10];
  }

  return {
    definition,
    maps: compiledMaps,
    mapModules,
    locations: blueprint.locations,
    note: blueprint.note
  };
};

export const COMPILED_CHAPTERS: CompiledChapter[] = CHAPTER_BLUEPRINTS
  .map((blueprint) => compileChapterBlueprint(blueprint))
  .sort((left, right) => left.definition.order - right.definition.order);

export const CHAPTER_MAINLINE_DEFINITIONS: ChapterMainlineDefinition[] =
  COMPILED_CHAPTERS.map((entry) => entry.definition);

export const COMPILED_CHAPTER_MAPS: Partial<Record<MapId, WorldMapDefinition>> =
  Object.assign({}, ...COMPILED_CHAPTERS.map((entry) => entry.maps));

export const COMPILED_CHAPTER_MAP_MODULES: Partial<Record<MapId, ModuleNumber[]>> =
  Object.assign({}, ...COMPILED_CHAPTERS.map((entry) => entry.mapModules));

export const COMPILED_CHAPTER_LOCATIONS: Record<string, string[]> =
  Object.fromEntries(
    COMPILED_CHAPTERS.map((entry) => [entry.definition.chapterId, entry.locations])
  );

export const COMPILED_CHAPTER_NOTES: Record<string, string> =
  Object.fromEntries(
    COMPILED_CHAPTERS.map((entry) => [entry.definition.chapterId, entry.note])
  );

