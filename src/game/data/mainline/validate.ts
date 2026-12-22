import { CHAPTER_BLUEPRINTS } from './blueprints';
import { compileChapterBlueprint, type CompiledChapter } from './compiler';
import { chapterMapIdsFor, type ChapterMapIds } from './schema';
import type { MapId } from '../../types';
import type { ChapterBlueprint } from './schema';

export interface ChapterValidationResult {
  chapterId: string;
  errors: string[];
  warnings: string[];
  mapIds: MapId[];
}

const TERRAIN_CHARS = new Set(['g', 'p', 'G', 'f', 'T', 'R', 'c', 'W', 'i', 'B', 'D']);

export const validateChapterBlueprint = (blueprint: ChapterBlueprint): ChapterValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const mainline = blueprint.mainline;
  const ids = chapterMapIdsFor(mainline.slug, mainline.cityMapId);
  const mapIds = Object.values(ids).map((id) => id as MapId);

  let compiled: CompiledChapter | undefined;
  try {
    compiled = compileChapterBlueprint(blueprint);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
    return { chapterId: mainline.chapterId, errors, warnings, mapIds };
  }

  const seedsById = new Map(blueprint.maps.map((seed) => [seed.id, seed] as const));
  const customIds: MapId[] = [
    ids.cityMapId,
    ids.gymMapId,
    ids.route1MapId,
    ids.route2MapId,
    ids.dungeonEntryMapId,
    ids.dungeonDepthsMapId,
    ids.dungeonMapId
  ];
  for (const required of customIds) {
    if (!seedsById.has(required)) errors.push(`缺少手工地图种子: ${required}`);
  }
  const citySeed = seedsById.get(ids.cityMapId);
  if (!citySeed?.buildings?.some((entry) => entry.style === 'center')) {
    errors.push('城市缺少 style=center 的建筑，无法生成宝可梦中心');
  }
  if (!citySeed?.buildings?.some((entry) => entry.style === 'mart')) {
    errors.push('城市缺少 style=mart 的建筑，无法生成友好商店');
  }
  if (!citySeed?.buildings?.some((entry) => entry.style === 'gym')) {
    errors.push('城市缺少 style=gym 的建筑');
  }

  const seenFlags = new Set<string>();
  const checkFlag = (flag: string, label: string): void => {
    if (!flag) errors.push(`${label} 缺少 flag`);
    else if (seenFlags.has(flag)) warnings.push(`重复 flag: ${flag} (${label})`);
    else seenFlags.add(flag);
  };
  checkFlag(mainline.bossFlag, 'bossFlag');
  checkFlag(mainline.altarFlag, 'altarFlag');
  checkFlag(mainline.leaderFlag, 'leaderFlag');
  for (const trainer of mainline.trainers) checkFlag(trainer.flag, `trainer ${trainer.id}`);
  const allStories = [mainline.storyNpc, ...(mainline.storyNpcs ?? [])].filter(
    (entry): entry is NonNullable<typeof entry> => Boolean(entry)
  );
  for (const story of allStories) checkFlag(story.flag, `story ${story.id}`);
  if (mainline.trainers.length < 3) errors.push('道馆训练家至少需要 3 位');

  for (const [mapId, map] of Object.entries(compiled.maps)) {
    if (!map) continue;
    if (map.terrain.length !== 16 || map.terrain.some((row) => row.length !== 26)) {
      errors.push(`${mapId} 地图尺寸必须为 26×16`);
    }
    for (const row of map.terrain) {
      for (const char of row) {
        if (!TERRAIN_CHARS.has(char)) errors.push(`${mapId} 含未知地形字符: ${char}`);
      }
    }
    const walkableCheck = (label: string, x: number, y: number): void => {
      const tile = map.terrain[y]?.[x];
      if (!tile || 'TBWR'.includes(tile)) {
        errors.push(`${mapId} 的${label} (${x},${y}) 不可通行/不存在: ${tile ?? 'undefined'}`);
      }
    };
    const npcIds = new Set<string>();
    for (const npc of map.npcs) {
      walkableCheck(`NPC ${npc.id}`, npc.x, npc.y);
      if (npcIds.has(npc.id)) errors.push(`${mapId} 重复 NPC id: ${npc.id}`);
      npcIds.add(npc.id);
    }
    for (const portal of map.portals) {
      walkableCheck(`传送点 -> ${portal.targetMap}`, portal.x, portal.y);
      if (!mapIds.includes(portal.targetMap)) {
        errors.push(`${mapId} 的传送点指向未知章节地图: ${portal.targetMap}`);
      }
    }
    for (const prop of map.props) walkableCheck(`道具 ${prop.kind}`, prop.x, prop.y);
    const encounters = map.encounters;
    if (encounters.length > 0) {
      const totalWeight = encounters.reduce((sum, entry) => sum + entry.weight, 0);
      if (totalWeight !== 100) {
        warnings.push(`${mapId} 遭遇权重合计为 ${totalWeight}（第一章习惯为 100）`);
      }
      if ((map.encounterChance ?? 0) <= 0) errors.push(`${mapId} 有遭遇但 encounterChance <= 0`);
    }
  }

  const city = compiled.maps[ids.cityMapId];
  if (city) {
    const routePortal = city.portals.some((entry) => entry.targetMap === ids.route1MapId);
    if (!routePortal) errors.push('城市缺少通往 route1 的传送点');
    const hasCavePortal = city.portals.some(
      (entry) =>
        entry.targetMap === ids.dungeonEntryMapId ||
        entry.targetMap === ids.dungeonDepthsMapId ||
        entry.targetMap === ids.dungeonMapId
    );
    if (hasCavePortal) warnings.push('城市直接连到了洞窟，建议把洞窟入口放在 route2 末端');
  }

  const gym = compiled.maps[ids.gymMapId];
  if (gym) {
    const leader = gym.npcs.find((entry) => entry.action === 'leader');
    if (!leader) errors.push('道馆缺少 leader NPC');
    if (leader && leader.badgeId !== mainline.leader.badgeId) {
      errors.push('道馆 leader 与 mainline.leader badgeId 不一致');
    }
  }

  const core = compiled.maps[ids.dungeonMapId];
  if (core) {
    const boss = core.npcs.find((entry) => entry.action === 'boss');
    if (!boss) errors.push('洞窟核心缺少 boss NPC');
    if (boss && boss.setFlag !== mainline.bossFlag) errors.push('boss.setFlag 与 mainline.bossFlag 不一致');
    const altar = core.props.find((entry) => entry.kind === 'altar');
    if (!altar) errors.push('洞窟核心缺少 altar');
    if (altar && altar.setFlag !== mainline.altarFlag) errors.push('altar.setFlag 与 mainline.altarFlag 不一致');
    if (altar && altar.requireFlag !== mainline.bossFlag) errors.push('altar.requireFlag 应等于 mainline.bossFlag');
    if (!core.portals.some((entry) => entry.targetMap === ids.dungeonDepthsMapId)) {
      errors.push('洞窟核心的出口应回到 dungeonDepths');
    }
  }

  const entry = compiled.maps[ids.dungeonEntryMapId];
  if (entry) {
    if (!entry.portals.some((portal) => portal.targetMap === ids.route2MapId)) {
      errors.push('dungeonEntry 缺少回到 route2 的传送点');
    }
    if (!entry.portals.some((portal) => portal.targetMap === ids.dungeonDepthsMapId)) {
      errors.push('dungeonEntry 缺少通往 dungeonDepths 的传送点');
    }
    if (!entry.props.some((prop) => prop.setFlag && prop.requireFlags && prop.requireFlags.length > 0)) {
      warnings.push('dungeonEntry 缺少带 requireFlags 调查目标/石板');
    }
  }

  return { chapterId: mainline.chapterId, errors, warnings, mapIds };
};

export const validateAllBlueprints = (filter?: string): ChapterValidationResult[] =>
  CHAPTER_BLUEPRINTS
    .filter(
      (blueprint) =>
        !filter ||
        blueprint.mainline.slug === filter ||
        blueprint.mainline.chapterId === filter
    )
    .map((blueprint) => validateChapterBlueprint(blueprint));
