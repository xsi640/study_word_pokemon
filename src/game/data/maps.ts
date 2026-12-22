import type {
  BuildingDefinition,
  EncounterTableEntry,
  MapId,
  NpcDefinition,
  PortalDefinition,
  WorldMapDefinition
} from '../types';
import { wordPoolForMap } from './chapters';
import { CHAPTER_MAINLINES, mainlineByMapId, type ChapterMainlineDefinition } from './chapter-mainline';
import { COMPILED_CHAPTER_MAPS } from './mainline/compiler';

const W = 26;
const H = 16;

type Grid = string[][];

const makeGrid = (fill: string): Grid =>
  Array.from({ length: H }, () => Array.from({ length: W }, () => fill));

const fillRect = (grid: Grid, x: number, y: number, w: number, h: number, tile: string) => {
  for (let yy = y; yy < y + h; yy += 1) {
    for (let xx = x; xx < x + w; xx += 1) {
      if (grid[yy] && grid[yy][xx] !== undefined) grid[yy][xx] = tile;
    }
  }
};

const treeBorder = (grid: Grid) => {
  fillRect(grid, 0, 0, W, 1, 'T');
  fillRect(grid, 0, H - 1, W, 1, 'T');
  fillRect(grid, 0, 0, 1, H, 'T');
  fillRect(grid, W - 1, 0, 1, H, 'T');
};

const building = (
  grid: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  style: BuildingDefinition['style'],
  doorX: number,
  doorY: number
): BuildingDefinition => {
  fillRect(grid, x, y, w, h, 'B');
  grid[doorY][doorX] = 'D';
  return { x, y, w, h, label, style, doorX, doorY };
};

const portal = (
  x: number,
  y: number,
  targetMap: MapId,
  targetX: number,
  targetY: number,
  requireFlag?: string,
  blockedMessage?: string,
  requireFlags?: string[]
): PortalDefinition => ({ x, y, targetMap, targetX, targetY, requireFlag, requireFlags, blockedMessage });

const npc = (
  id: string,
  name: string,
  sprite: string,
  x: number,
  y: number,
  dialogue: string[],
  extra: Partial<NpcDefinition> = {}
): NpcDefinition => ({ id, name, sprite, x, y, dialogue, ...extra });

const indoorBase = (floor = 'i'): Grid => {
  const grid = makeGrid(floor);
  treeBorder(grid);
  fillRect(grid, 0, 0, W, H, 'W');
  fillRect(grid, 1, 1, W - 2, H - 2, floor);
  return grid;
};

const caveBase = (): Grid => {
  const grid = makeGrid('R');
  treeBorder(grid);
  return grid;
};

const baseTown = (): Grid => {
  const grid = makeGrid('g');
  treeBorder(grid);
  return grid;
};

function palletTown(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 11, 0, 4, 16, 'p');
  fillRect(terrain, 4, 5, 8, 3, 'p');
  fillRect(terrain, 14, 5, 8, 3, 'p');
  fillRect(terrain, 7, 8, 12, 7, 'p');
  fillRect(terrain, 2, 9, 5, 3, 'f');
  fillRect(terrain, 19, 9, 5, 3, 'f');
  fillRect(terrain, 14, 2, 8, 2, 'g');

  const buildings = [
    building(terrain, 2, 2, 7, 4, '大木博士研究所', 'lab', 5, 5),
    building(terrain, 18, 2, 6, 4, '主角的家', 'house', 20, 5),
    building(terrain, 2, 8, 5, 4, '宝可梦中心', 'center', 4, 11),
    building(terrain, 19, 8, 5, 4, '友好商店', 'mart', 21, 11)
  ];

  return {
    id: 'pallet',
    name: '真新镇',
    subtitle: '一切开始的地方',
    width: W,
    height: H,
    terrain,
    buildings,
    props: [
      { x: 10, y: 12, kind: 'sign', text: '向北走，就是 1 号道路。' },
      { x: 3, y: 13, kind: 'flower' },
      { x: 22, y: 13, kind: 'flower' },
      { x: 16, y: 12, kind: 'waygate' }
    ],
    npcs: [
      npc('mom', '妈妈', 'mom', 20, 7, [
        '妈妈：大木博士正在研究所等你哦。',
        '妈妈：出门前记得先和博士打招呼。'
      ], { action: 'mom' }),
      npc('oak', '大木博士', 'oak', 7, 7, [
        '大木博士：欢迎来到单词世界！',
        '大木博士：先选一只宝可梦伙伴吧。'
      ], { action: 'oak' }),
      npc('pallet-sign', '路牌', 'sign', 10, 11, ['路牌：1 号道路 ↑'], { action: 'sign' })
    ],
    portals: [
      portal(12, 0, 'route1', 12, 14, 'hasStarter', '大木博士还在等你选伙伴呢。'),
      portal(13, 0, 'route1', 13, 14, 'hasStarter', '大木博士还在等你选伙伴呢。'),
      portal(5, 5, 'lab', 13, 14),
      portal(4, 11, 'centerPallet', 13, 14),
      portal(21, 11, 'martPallet', 13, 14)
    ],
    encounters: [],
    wordPool: [],
    encounterChance: 0
  };
}

function lab(): WorldMapDefinition {
  const terrain = indoorBase('i');
  fillRect(terrain, 2, 2, 4, 2, 'W');
  fillRect(terrain, 20, 2, 4, 2, 'W');
  fillRect(terrain, 2, 11, 4, 2, 'W');
  fillRect(terrain, 20, 11, 4, 2, 'W');
  fillRect(terrain, 11, 14, 4, 2, 'i');
  terrain[15][13] = 'D';

  return {
    id: 'lab',
    name: '大木博士研究所',
    subtitle: '选择你的第一个伙伴',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 11, y: 2, kind: 'sign', text: '单词宝可梦图鉴 · 001-151' }
    ],
    npcs: [
      npc('oak-lab', '大木博士', 'oak', 13, 4, [
        '大木博士：图鉴会自动记录你答对和答错的单词。',
        '大木博士：战斗中选招式，答对题目就能命中！'
      ], { action: 'oak' })
    ],
    portals: [portal(13, 15, 'pallet', 5, 6)],
    encounters: [],
    wordPool: [],
    encounterChance: 0,
    isIndoor: true
  };
}

function route1(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 11, 3, 5, 2, 'p');
  fillRect(terrain, 7, 7, 9, 2, 'p');
  fillRect(terrain, 13, 11, 9, 2, 'p');
  fillRect(terrain, 2, 3, 8, 5, 'G');
  fillRect(terrain, 16, 3, 8, 5, 'G');
  fillRect(terrain, 2, 10, 8, 4, 'G');
  fillRect(terrain, 18, 10, 6, 4, 'G');
  fillRect(terrain, 5, 2, 3, 2, 'f');
  fillRect(terrain, 20, 9, 2, 2, 'f');

  return {
    id: 'route1',
    name: '1 号道路',
    subtitle: '草丛里传来单词的回声',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 11, y: 13, kind: 'sign', text: '1 号道路 · 前方：常磐市' },
      { x: 18, y: 8, kind: 'rock' }
    ],
    npcs: [
      npc('rival', '小茂', 'blue', 14, 8, [
        '小茂：等一下！爷爷让我来看看你的单词实力。',
        '小茂：先答对我的暗号，再来一场宝可梦对战吧！'
      ], {
        action: 'trainer',
        trainerTitle: '劲敌',
        enemyTeam: [{ speciesId: 'pidgey', level: 5 }],
        setFlag: 'rivalDefeated'
      }),
      npc('route1-bug', '短裤小子', 'youngster', 8, 8, [
        '短裤小子：靠近草丛里显眼的野生宝可梦，按 E 或点击互动。',
        '短裤小子：想收服它们，需要先买精灵球，并在战斗中选择“球 收服”。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(12, 15, 'pallet', 12, 1),
      portal(13, 15, 'pallet', 13, 1),
      portal(12, 0, 'route1-meadow', 12, 14, 'rivalDefeated', '小茂还站在路中央，先和他完成单词对战！'),
      portal(13, 0, 'route1-meadow', 13, 14, 'rivalDefeated', '小茂还站在路中央，先和他完成单词对战！')
    ],
    encounters: [
      { speciesId: 'rattata', minLevel: 3, maxLevel: 5, weight: 40 },
      { speciesId: 'pidgey', minLevel: 3, maxLevel: 5, weight: 40 },
      { speciesId: 'oddish', minLevel: 3, maxLevel: 5, weight: 20 }
    ],
    wordPool: wordPoolForMap('route1'),
    encounterChance: 0.2
  };
}

function route1Meadow(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 7, 6, 9, 2, 'p');
  fillRect(terrain, 4, 11, 9, 2, 'p');
  fillRect(terrain, 2, 2, 8, 4, 'G');
  fillRect(terrain, 16, 2, 8, 6, 'G');
  fillRect(terrain, 2, 9, 8, 2, 'G');
  fillRect(terrain, 16, 10, 8, 5, 'G');
  fillRect(terrain, 3, 3, 3, 2, 'f');
  fillRect(terrain, 20, 3, 2, 3, 'f');
  fillRect(terrain, 3, 13, 3, 2, 'f');

  return {
    id: 'route1-meadow',
    name: '1 号道路 · 花草地',
    subtitle: '风吹过草丛，单词像花粉一样飘散',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 10, y: 13, kind: 'sign', text: '花草地 · 北边是高坡' },
      { x: 21, y: 8, kind: 'rock' },
      { x: 6, y: 4, kind: 'flower' }
    ],
    npcs: [
      npc('route1-meadow-hiker', '旅行者', 'youngster', 5, 8, [
        '旅行者：野生宝可梦不会和你对战，想带走它只能用精灵球收服。',
        '旅行者：投出一个精灵球，需要连续完成 6 道单词题。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(12, 15, 'route1', 12, 1),
      portal(13, 15, 'route1', 13, 1),
      portal(12, 0, 'route1-grove', 12, 14),
      portal(13, 0, 'route1-grove', 13, 14)
    ],
    encounters: [
      { speciesId: 'rattata', minLevel: 4, maxLevel: 6, weight: 35 },
      { speciesId: 'pidgey', minLevel: 4, maxLevel: 6, weight: 35 },
      { speciesId: 'oddish', minLevel: 4, maxLevel: 6, weight: 30 }
    ],
    wordPool: wordPoolForMap('route1-meadow'),
    encounterChance: 0.2
  };
}

function route1Grove(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 3, 5, 10, 2, 'p');
  fillRect(terrain, 14, 9, 9, 2, 'p');
  fillRect(terrain, 2, 2, 6, 3, 'T');
  fillRect(terrain, 18, 2, 6, 5, 'T');
  fillRect(terrain, 2, 8, 7, 6, 'G');
  fillRect(terrain, 17, 12, 7, 3, 'G');
  fillRect(terrain, 4, 6, 2, 2, 'f');
  fillRect(terrain, 21, 4, 2, 2, 'f');

  return {
    id: 'route1-grove',
    name: '1 号道路 · 小树林',
    subtitle: '树影之间藏着复习单词的宝可梦',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 10, y: 12, kind: 'sign', text: '小树林 · 紧贴道路前进' },
      { x: 5, y: 9, kind: 'rock' },
      { x: 20, y: 11, kind: 'rock' }
    ],
    npcs: [
      npc('route1-grove-girl', '采果少女', 'girl', 5, 12, [
        '采果少女：树果可以恢复体力，但伤药在战斗中也能帮你撑过一回合。',
        '采果少女：训练家对战要打倒对方整支队伍，野生宝可梦则只能收服。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(12, 15, 'route1-meadow', 12, 1),
      portal(13, 15, 'route1-meadow', 13, 1),
      portal(12, 0, 'route1-hill', 12, 14),
      portal(13, 0, 'route1-hill', 13, 14)
    ],
    encounters: [
      { speciesId: 'pidgey', minLevel: 4, maxLevel: 7, weight: 35 },
      { speciesId: 'rattata', minLevel: 4, maxLevel: 7, weight: 35 },
      { speciesId: 'oddish', minLevel: 4, maxLevel: 7, weight: 30 }
    ],
    wordPool: wordPoolForMap('route1-grove'),
    encounterChance: 0.2
  };
}

function route1Hill(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 6, 4, 9, 2, 'p');
  fillRect(terrain, 11, 9, 10, 2, 'p');
  fillRect(terrain, 2, 2, 9, 6, 'G');
  fillRect(terrain, 16, 2, 8, 3, 'G');
  fillRect(terrain, 2, 11, 7, 4, 'G');
  fillRect(terrain, 16, 11, 8, 4, 'G');
  fillRect(terrain, 5, 3, 2, 2, 'R');
  fillRect(terrain, 20, 10, 2, 2, 'R');
  fillRect(terrain, 3, 13, 3, 2, 'f');

  return {
    id: 'route1-hill',
    name: '1 号道路 · 岩石高坡',
    subtitle: '越往上走，遇到稀有伙伴的机会越大',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 10, y: 13, kind: 'sign', text: '岩石高坡 · 北边：常磐市方向' },
      { x: 8, y: 5, kind: 'rock' },
      { x: 19, y: 12, kind: 'rock' }
    ],
    npcs: [
      npc('route1-hill-camper', '露营少年', 'youngster', 17, 8, [
        '露营少年：同一招式的题目答对后，伤害才会生效。',
        '露营少年：每个伙伴的招式动画都不一样，注意看属性！'
      ], { action: 'hint' })
    ],
    portals: [
      portal(12, 15, 'route1-grove', 12, 1),
      portal(13, 15, 'route1-grove', 13, 1),
      portal(12, 0, 'route1-north', 12, 14),
      portal(13, 0, 'route1-north', 13, 14)
    ],
    encounters: [
      { speciesId: 'rattata', minLevel: 5, maxLevel: 8, weight: 35 },
      { speciesId: 'pidgey', minLevel: 5, maxLevel: 8, weight: 35 },
      { speciesId: 'oddish', minLevel: 5, maxLevel: 8, weight: 30 }
    ],
    wordPool: wordPoolForMap('route1-hill'),
    encounterChance: 0.2
  };
}

function route1North(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 2, 7, 10, 2, 'p');
  fillRect(terrain, 14, 2, 9, 2, 'p');
  fillRect(terrain, 14, 11, 9, 2, 'p');
  fillRect(terrain, 2, 2, 7, 4, 'T');
  fillRect(terrain, 18, 5, 6, 5, 'T');
  fillRect(terrain, 2, 10, 8, 4, 'G');
  fillRect(terrain, 16, 12, 8, 3, 'G');
  fillRect(terrain, 4, 6, 2, 2, 'f');
  fillRect(terrain, 20, 3, 2, 2, 'f');

  return {
    id: 'route1-north',
    name: '1 号道路 · 常磐北口',
    subtitle: '城市就在前方，草丛也不会轻易放你走',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 10, y: 13, kind: 'sign', text: '常磐北口 · 前方：常磐市' },
      { x: 6, y: 12, kind: 'rock' },
      { x: 21, y: 6, kind: 'rock' }
    ],
    npcs: [
      npc('route1-north-guide', '道路向导', 'girl', 16, 9, [
        '道路向导：常磐市就在北边。',
        '道路向导：进去之前，先把队伍里的伙伴治疗一下吧。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(12, 15, 'route1-hill', 12, 1),
      portal(13, 15, 'route1-hill', 13, 1),
      portal(12, 0, 'viridian', 12, 14, 'rivalDefeated', '小茂还站在路中央，先和他完成单词对战！'),
      portal(13, 0, 'viridian', 13, 14, 'rivalDefeated', '小茂还站在路中央，先和他完成单词对战！')
    ],
    encounters: [
      { speciesId: 'pidgey', minLevel: 5, maxLevel: 8, weight: 40 },
      { speciesId: 'rattata', minLevel: 5, maxLevel: 8, weight: 35 },
      { speciesId: 'oddish', minLevel: 5, maxLevel: 8, weight: 25 }
    ],
    wordPool: wordPoolForMap('route1-north'),
    encounterChance: 0.2
  };
}

function viridianCity(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 4, 6, 9, 2, 'p');
  fillRect(terrain, 14, 6, 9, 2, 'p');
  fillRect(terrain, 2, 10, 22, 2, 'p');
  fillRect(terrain, 4, 12, 5, 2, 'f');
  fillRect(terrain, 18, 12, 5, 2, 'f');
  fillRect(terrain, 2, 1, 5, 2, 'w');

  const buildings = [
    building(terrain, 2, 3, 5, 4, '宝可梦中心', 'center', 4, 6),
    building(terrain, 18, 3, 5, 4, '友好商店', 'mart', 20, 6),
    building(terrain, 8, 1, 4, 4, '常磐道馆', 'gym', 9, 4)
  ];
  terrain[5][9] = 'p';

  return {
    id: 'viridian',
    name: '常磐市',
    subtitle: '通往森林与道馆的城镇',
    width: W,
    height: H,
    terrain,
    buildings,
    props: [
      { x: 11, y: 11, kind: 'sign', text: '常磐市 · 西边是宝可梦中心' },
      { x: 15, y: 8, kind: 'lamp' },
      { x: 3, y: 8, kind: 'lamp' }
    ],
    npcs: [
      npc('viridian-heal', '护士乔伊', 'nurse', 5, 7, [
        '乔伊：欢迎来到宝可梦中心。',
        '乔伊：你的宝可梦看起来需要休息。'
      ], { action: 'nurse' }),
      npc('viridian-mart-guide', '商店向导', 'shopkeeper', 22, 7, [
        '商店向导：友好商店就在上面，推门进去就能购买精灵球和伤药。',
        '商店向导：精灵球 100 金币，伤药 40 金币。'
      ], { action: 'hint' }),
      npc('viridian-rocket', '火箭队小兵', 'rocket', 7, 10, [
        '火箭队小兵：嘿嘿，这张单词图鉴页归我们火箭队了！',
        '火箭队小兵：想拿回去？先赢过我的阿柏蛇！'
      ], {
        action: 'rocket',
        trainerTitle: '火箭队',
        enemyTeam: [{ speciesId: 'ekans', level: 6 }],
        wordModules: [1],
        setFlag: 'rocketViridianDefeated'
      }),
      npc('viridian-gym-guide', '道馆守卫', 'youngster', 11, 7, [
        '道馆守卫：常磐道馆的馆主出门修行了。',
        '道馆守卫：先去北边的尼比市挑战小刚吧。'
      ], { action: 'hint' }),
      npc('viridian-hint', '旅行者', 'girl', 16, 10, [
        '旅行者：听说火箭队在山洞里藏了单词石板。',
        '旅行者：从 2 号道路东边的洞口可以进去。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(12, 15, 'route1-north', 12, 1),
      portal(13, 15, 'route1-north', 13, 1),
      portal(12, 0, 'route2', 12, 14, 'rocketViridianDefeated', '火箭队小兵堵住了北边的路！'),
      portal(13, 0, 'route2', 13, 14, 'rocketViridianDefeated', '火箭队小兵堵住了北边的路！'),
      portal(4, 6, 'centerViridian', 13, 14),
      portal(20, 6, 'martViridian', 13, 14)
    ],
    encounters: [],
    wordPool: wordPoolForMap('viridian'),
    encounterChance: 0
  };
}

function route2(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 5, 5, 9, 2, 'p');
  fillRect(terrain, 13, 10, 9, 2, 'p');
  fillRect(terrain, 2, 2, 8, 5, 'G');
  fillRect(terrain, 16, 2, 8, 5, 'G');
  fillRect(terrain, 2, 10, 8, 4, 'G');
  fillRect(terrain, 17, 12, 7, 2, 'G');
  fillRect(terrain, 2, 8, 3, 2, 'f');
  fillRect(terrain, 15, 4, 8, 2, 'R');
  fillRect(terrain, 20, 6, 3, 2, 'p');

  return {
    id: 'route2',
    name: '2 号道路',
    subtitle: '山洞入口就在东侧',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 11, y: 13, kind: 'sign', text: '2 号道路 · 北边：常磐森林' },
      { x: 21, y: 6, kind: 'cave', text: '月见山洞窟' },
      { x: 19, y: 8, kind: 'rock' }
    ],
    npcs: [
      npc('route2-camper', '露营少年', 'youngster', 9, 10, [
        '露营少年：常磐森林里有个火箭队小兵，拦着出口不放行。',
        '露营少年：他好像特别怕拼写题。'
      ], { action: 'hint' }),
      npc('route2-guard', '捕虫少年阿武', 'bugcatcher', 12, 2, [
        '捕虫少年阿武：想进常磐森林？先证明你能听懂草丛里的单词！',
        '捕虫少年阿武：我的绿毛虫可不会手下留情。'
      ], {
        action: 'trainer',
        trainerTitle: '森林入口守卫',
        enemyTeam: [{ speciesId: 'caterpie', level: 6 }, { speciesId: 'caterpie', level: 7 }],
        setFlag: 'route2GuardDefeated'
      }),
      npc('route2-girl', '采花少女', 'girl', 4, 8, [
        '采花少女：山洞里有超音蝠，深处还藏着火箭队的单词石板。',
        '采花少女：听说小刚只接受读过月见山石板的训练家挑战。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(12, 15, 'viridian', 12, 1),
      portal(13, 15, 'viridian', 13, 1),
      portal(12, 0, 'route2-grove', 12, 14, 'route2GuardDefeated', '捕虫少年阿武守在森林入口，先和他对话并完成对战。'),
      portal(13, 0, 'route2-grove', 13, 14, 'route2GuardDefeated', '捕虫少年阿武守在森林入口，先和他对话并完成对战。'),
      portal(21, 7, 'cave', 13, 14)
    ],
    encounters: [
      { speciesId: 'caterpie', minLevel: 3, maxLevel: 8, weight: 20 },
      { speciesId: 'weedle', minLevel: 3, maxLevel: 8, weight: 20 },
      { speciesId: 'pidgey', minLevel: 3, maxLevel: 8, weight: 20 },
      { speciesId: 'rattata', minLevel: 3, maxLevel: 8, weight: 20 },
      { speciesId: 'oddish', minLevel: 3, maxLevel: 8, weight: 20 }
    ],
    wordPool: wordPoolForMap('route2'),
    encounterChance: 0.2
  };
}

function route2Grove(): WorldMapDefinition {
  const terrain = makeGrid('T');
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 4, 4, 9, 2, 'p');
  fillRect(terrain, 14, 10, 9, 2, 'p');
  fillRect(terrain, 2, 2, 8, 5, 'G');
  fillRect(terrain, 16, 2, 8, 5, 'G');
  fillRect(terrain, 2, 8, 7, 6, 'G');
  fillRect(terrain, 17, 12, 7, 3, 'G');
  fillRect(terrain, 3, 3, 2, 2, 'f');
  fillRect(terrain, 21, 5, 2, 2, 'f');

  return {
    id: 'route2-grove',
    name: '2 号道路 · 森林前庭',
    subtitle: '树冠越来越密，虫鸣也越来越近',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 10, y: 13, kind: 'sign', text: '森林前庭 · 北边：常磐森林' },
      { x: 5, y: 9, kind: 'rock' },
      { x: 20, y: 9, kind: 'rock' }
    ],
    npcs: [
      npc('route2-grove-hiker', '护林员', 'youngster', 5, 12, [
        '护林员：森林里只能收服野生宝可梦，不能让它们互相攻击。',
        '护林员：每次投球会考 6 道单词题，准备好了再进森林。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(12, 15, 'route2', 12, 1),
      portal(13, 15, 'route2', 13, 1),
      portal(13, 0, 'forest', 13, 14)
    ],
    encounters: [
      { speciesId: 'caterpie', minLevel: 4, maxLevel: 8, weight: 20 },
      { speciesId: 'weedle', minLevel: 4, maxLevel: 8, weight: 20 },
      { speciesId: 'pidgey', minLevel: 4, maxLevel: 8, weight: 20 },
      { speciesId: 'rattata', minLevel: 4, maxLevel: 8, weight: 20 },
      { speciesId: 'oddish', minLevel: 4, maxLevel: 8, weight: 20 }
    ],
    wordPool: wordPoolForMap('route2-grove'),
    encounterChance: 0.22
  };
}

function viridianForest(): WorldMapDefinition {
  const terrain = makeGrid('T');
  fillRect(terrain, 12, 0, 3, 16, 'p');
  fillRect(terrain, 3, 3, 12, 2, 'p');
  fillRect(terrain, 3, 3, 2, 10, 'p');
  fillRect(terrain, 3, 11, 12, 2, 'p');
  fillRect(terrain, 16, 5, 8, 2, 'p');
  fillRect(terrain, 22, 5, 2, 8, 'p');
  fillRect(terrain, 16, 11, 8, 2, 'p');
  fillRect(terrain, 2, 2, 9, 8, 'G');
  fillRect(terrain, 16, 2, 8, 3, 'G');
  fillRect(terrain, 16, 12, 8, 3, 'G');
  fillRect(terrain, 2, 12, 9, 3, 'G');
  fillRect(terrain, 4, 4, 2, 2, 'f');
  fillRect(terrain, 21, 12, 2, 2, 'f');

  return {
    id: 'forest',
    name: '常磐森林',
    subtitle: '虫鸣与单词交织的迷宫',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 12, y: 13, kind: 'sign', text: '常磐森林 · 小心迷路' },
      { x: 6, y: 8, kind: 'rock' },
      { x: 20, y: 13, kind: 'rock' }
    ],
    npcs: [
      npc('forest-bugcatcher', '捕虫少年', 'bugcatcher', 8, 4, [
        '捕虫少年：我的绿毛虫会用单词丝线缠住你！',
        '捕虫少年：来一场单词对战吧！'
      ], {
        action: 'trainer',
        trainerTitle: '捕虫少年',
        enemyTeam: [{ speciesId: 'caterpie', level: 7 }, { speciesId: 'caterpie', level: 7 }],
        setFlag: 'forestBugDefeated'
      }),
      npc('forest-scout', '捕虫少年小林', 'bugcatcher', 4, 7, [
        '捕虫少年小林：森林西边的单词回声最清楚。',
        '捕虫少年小林：你能在我的虫鸣里拼出答案吗？'
      ], {
        action: 'trainer',
        trainerTitle: '森林侦察员',
        enemyTeam: [{ speciesId: 'caterpie', level: 6 }, { speciesId: 'zubat', level: 7 }],
        setFlag: 'forestScoutDefeated'
      }),
      npc('forest-ranger', '短裤小子阿健', 'youngster', 20, 6, [
        '短裤小子阿健：从东边绕过来也算你有胆量。',
        '短裤小子阿健：接下我的快速单词挑战吧！'
      ], {
        action: 'trainer',
        trainerTitle: '森林巡逻员',
        enemyTeam: [{ speciesId: 'rattata', level: 7 }, { speciesId: 'pidgey', level: 8 }],
        setFlag: 'forestRangerDefeated'
      }),
      npc('forest-rocket', '火箭队小兵', 'rocket', 13, 3, [
        '火箭队小兵：站住！这片森林的稀有宝可梦归火箭队了。',
        '火箭队小兵：想过去？先答对我们的单词暗号！'
      ], {
        action: 'rocket',
        trainerTitle: '火箭队',
        enemyTeam: [{ speciesId: 'koffing', level: 9 }],
        setFlag: 'forestRocketDefeated'
      }),
      npc('forest-hint', '迷路的孩子', 'girl', 7, 11, [
        '迷路的孩子：森林里还有两位训练家在考验路过的孩子。',
        '迷路的孩子：全部通过后，再战胜火箭队，北边才会放行。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(13, 15, 'route2-grove', 13, 1),
      portal(13, 0, 'forest-deep', 13, 14, 'forestRocketDefeated', '火箭队小兵还守在森林深处，先完成对战。')
    ],
    encounters: [
      { speciesId: 'caterpie', minLevel: 3, maxLevel: 6, weight: 20 },
      { speciesId: 'metapod', minLevel: 4, maxLevel: 6, weight: 10 },
      { speciesId: 'butterfree', minLevel: 5, maxLevel: 6, weight: 5 },
      { speciesId: 'weedle', minLevel: 3, maxLevel: 6, weight: 20 },
      { speciesId: 'kakuna', minLevel: 4, maxLevel: 6, weight: 10 },
      { speciesId: 'pidgey', minLevel: 3, maxLevel: 6, weight: 15 },
      { speciesId: 'pikachu', minLevel: 3, maxLevel: 6, weight: 10, requireFlag: 'forestRocketDefeated' },
      { speciesId: 'oddish', minLevel: 3, maxLevel: 6, weight: 10 }
    ],
    wordPool: wordPoolForMap('forest'),
    encounterChance: 0.24
  };
}

function forestDeep(): WorldMapDefinition {
  const terrain = makeGrid('T');
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 4, 5, 9, 2, 'p');
  fillRect(terrain, 14, 10, 9, 2, 'p');
  fillRect(terrain, 2, 2, 8, 6, 'G');
  fillRect(terrain, 16, 2, 8, 6, 'G');
  fillRect(terrain, 2, 11, 8, 4, 'G');
  fillRect(terrain, 17, 12, 7, 3, 'G');
  fillRect(terrain, 4, 3, 2, 2, 'f');
  fillRect(terrain, 21, 12, 2, 2, 'f');

  return {
    id: 'forest-deep',
    name: '常磐森林 · 深处',
    subtitle: '阳光被树冠遮住，只有单词声回响',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 10, y: 13, kind: 'sign', text: '森林深处 · 北边：尼比市方向' },
      { x: 6, y: 7, kind: 'rock' },
      { x: 20, y: 8, kind: 'rock' }
    ],
    npcs: [
      npc('forest-deep-hint', '巡林员', 'bugcatcher', 17, 8, [
        '巡林员：再往北就是森林北口，出口会检查四枚训练家徽记。',
        '巡林员：森林里的训练家和火箭队都不能漏掉。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(13, 15, 'forest', 13, 1),
      portal(13, 0, 'forest-north', 13, 14)
    ],
    encounters: [
      { speciesId: 'caterpie', minLevel: 4, maxLevel: 7, weight: 18 },
      { speciesId: 'metapod', minLevel: 4, maxLevel: 7, weight: 12 },
      { speciesId: 'butterfree', minLevel: 5, maxLevel: 7, weight: 6 },
      { speciesId: 'weedle', minLevel: 4, maxLevel: 7, weight: 18 },
      { speciesId: 'kakuna', minLevel: 4, maxLevel: 7, weight: 12 },
      { speciesId: 'pidgey', minLevel: 4, maxLevel: 7, weight: 14 },
      { speciesId: 'pikachu', minLevel: 4, maxLevel: 7, weight: 10, requireFlag: 'forestRocketDefeated' },
      { speciesId: 'oddish', minLevel: 4, maxLevel: 7, weight: 10 }
    ],
    wordPool: wordPoolForMap('forest-deep'),
    encounterChance: 0.26
  };
}

function forestNorth(): WorldMapDefinition {
  const terrain = makeGrid('T');
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 2, 8, 10, 2, 'p');
  fillRect(terrain, 14, 3, 9, 2, 'p');
  fillRect(terrain, 2, 2, 8, 5, 'G');
  fillRect(terrain, 16, 6, 8, 5, 'G');
  fillRect(terrain, 2, 12, 8, 3, 'G');
  fillRect(terrain, 17, 11, 7, 4, 'G');
  fillRect(terrain, 4, 6, 2, 2, 'f');
  fillRect(terrain, 21, 9, 2, 2, 'f');

  return {
    id: 'forest-north',
    name: '常磐森林 · 北口',
    subtitle: '树林尽头亮起尼比市的灯光',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 10, y: 13, kind: 'sign', text: '森林北口 · 前方：尼比市' },
      { x: 5, y: 10, kind: 'rock' },
      { x: 20, y: 6, kind: 'rock' }
    ],
    npcs: [
      npc('forest-north-guide', '旅行者', 'girl', 16, 9, [
        '旅行者：北口守门人会确认四场森林对战都已完成。',
        '旅行者：穿过这里就是尼比市，先去宝可梦中心休息吧。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(13, 15, 'forest-deep', 13, 1),
      portal(
        13,
        0,
        'pewter',
        13,
        14,
        undefined,
        '森林里的训练家和火箭队还在考验你，先完成所有对战！',
        ['forestBugDefeated', 'forestScoutDefeated', 'forestRangerDefeated', 'forestRocketDefeated']
      )
    ],
    encounters: [
      { speciesId: 'caterpie', minLevel: 5, maxLevel: 8, weight: 18 },
      { speciesId: 'metapod', minLevel: 5, maxLevel: 8, weight: 12 },
      { speciesId: 'butterfree', minLevel: 6, maxLevel: 8, weight: 6 },
      { speciesId: 'weedle', minLevel: 5, maxLevel: 8, weight: 18 },
      { speciesId: 'kakuna', minLevel: 5, maxLevel: 8, weight: 12 },
      { speciesId: 'pidgey', minLevel: 5, maxLevel: 8, weight: 14 },
      { speciesId: 'pikachu', minLevel: 5, maxLevel: 8, weight: 10, requireFlag: 'forestRocketDefeated' },
      { speciesId: 'oddish', minLevel: 5, maxLevel: 8, weight: 10 }
    ],
    wordPool: wordPoolForMap('forest-north'),
    encounterChance: 0.24
  };
}

function cave(): WorldMapDefinition {
  const terrain = caveBase();
  fillRect(terrain, 11, 1, 4, 15, 'c');
  fillRect(terrain, 2, 5, 22, 3, 'c');
  fillRect(terrain, 2, 9, 6, 4, 'c');
  fillRect(terrain, 18, 9, 6, 4, 'c');
  fillRect(terrain, 8, 12, 4, 3, 'c');
  fillRect(terrain, 15, 12, 4, 3, 'c');
  fillRect(terrain, 8, 2, 3, 3, 'R');
  fillRect(terrain, 16, 2, 3, 3, 'R');
  fillRect(terrain, 9, 5, 2, 2, 'R');
  fillRect(terrain, 17, 5, 2, 2, 'R');
  fillRect(terrain, 11, 15, 4, 1, 'c');

  return {
    id: 'cave',
    name: '月见山洞窟',
    subtitle: '火把照亮单词石板',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      {
        x: 13,
        y: 1,
        kind: 'rock',
        text: '石板上刻着：chopsticks = 筷子。旁边的英文闪闪发亮。',
        requireFlags: ['caveScoutDefeated', 'rocketCaveDefeated'],
        blockedMessage: '石板被火箭队的力量封住了，先清掉洞窟里的火箭队。',
        setFlag: 'caveTabletRead'
      },
      { x: 6, y: 7, kind: 'rock' },
      { x: 20, y: 7, kind: 'rock' },
      { x: 13, y: 12, kind: 'lamp' },
      { x: 3, y: 9, kind: 'cave' }
    ],
    npcs: [
      npc('cave-scout', '火箭队侦察兵', 'rocket', 12, 13, [
        '火箭队侦察兵：洞口由我守着！',
        '火箭队侦察兵：没有拼写实力，别想靠近石板！'
      ], {
        action: 'rocket',
        trainerTitle: '火箭队侦察兵',
        enemyTeam: [{ speciesId: 'zubat', level: 7 }, { speciesId: 'rattata', level: 8 }],
        setFlag: 'caveScoutDefeated'
      }),
      npc('cave-rocket', '火箭队小兵', 'rocket', 13, 3, [
        '火箭队小兵：这块单词石板是我们火箭队的！',
        '火箭队小兵：没有单词实力，就别想拿走它！'
      ], {
        action: 'rocket',
        trainerTitle: '火箭队',
        enemyTeam: [{ speciesId: 'zubat', level: 8 }, { speciesId: 'koffing', level: 9 }],
        setFlag: 'rocketCaveDefeated'
      }),
      npc('cave-archaeologist', '考古学家', 'girl', 7, 11, [
        '考古学家：这块石板记录着古代人的单词。',
        '考古学家：清掉火箭队后调查石板，小刚才会接受你的挑战。',
        '考古学家：读懂石板后，西侧被封印的深层入口也会打开。'
      ], { action: 'hint' })
    ],
    portals: [
      portal(13, 15, 'route2', 21, 8),
      portal(
        3,
        10,
        'cave-depths-1',
        13,
        14,
        'caveTabletRead',
        '深层洞窟的入口被古老封印挡住，先去调查洞窟里的单词石板。'
      )
    ],
    encounters: [
      { speciesId: 'clefairy', minLevel: 5, maxLevel: 10, weight: 30 },
      { speciesId: 'clefable', minLevel: 5, maxLevel: 10, weight: 5 },
      { speciesId: 'zubat', minLevel: 5, maxLevel: 10, weight: 25 },
      { speciesId: 'paras', minLevel: 5, maxLevel: 10, weight: 15 },
      { speciesId: 'geodude', minLevel: 5, maxLevel: 10, weight: 15 },
      { speciesId: 'onix', minLevel: 5, maxLevel: 10, weight: 5 },
      { speciesId: 'chansey', minLevel: 5, maxLevel: 10, weight: 5 }
    ],
    wordPool: wordPoolForMap('cave'),
    encounterChance: 0.26
  };
}

function caveDepthsOne(): WorldMapDefinition {
  const terrain = caveBase();
  fillRect(terrain, 12, 0, 2, 6, 'c');
  fillRect(terrain, 4, 4, 18, 3, 'c');
  fillRect(terrain, 16, 6, 3, 7, 'c');
  fillRect(terrain, 4, 10, 18, 2, 'c');
  fillRect(terrain, 12, 10, 2, 6, 'c');
  fillRect(terrain, 2, 2, 4, 4, 'c');
  fillRect(terrain, 20, 2, 4, 4, 'c');
  fillRect(terrain, 2, 9, 4, 4, 'c');
  fillRect(terrain, 20, 9, 4, 4, 'c');
  fillRect(terrain, 7, 4, 2, 1, 'R');
  fillRect(terrain, 10, 11, 3, 1, 'R');
  fillRect(terrain, 3, 3, 1, 2, 'R');
  fillRect(terrain, 21, 11, 2, 1, 'R');

  return {
    id: 'cave-depths-1',
    name: '月见山深层 · 一层',
    subtitle: '荧光苔藓覆盖着古老岩壁',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 11, y: 5, kind: 'lamp' },
      { x: 19, y: 5, kind: 'lamp' },
      { x: 8, y: 11, kind: 'lamp' },
      { x: 17, y: 11, kind: 'rock' }
    ],
    npcs: [],
    portals: [
      portal(13, 15, 'cave', 4, 10),
      portal(13, 0, 'cave-depths-2', 13, 14)
    ],
    encounters: [
      { speciesId: 'dratini', minLevel: 10, maxLevel: 14, weight: 15 },
      { speciesId: 'lapras', minLevel: 10, maxLevel: 14, weight: 10 },
      { speciesId: 'snorlax', minLevel: 10, maxLevel: 14, weight: 8 },
      { speciesId: 'chansey', minLevel: 10, maxLevel: 14, weight: 12 },
      { speciesId: 'clefable', minLevel: 10, maxLevel: 14, weight: 15 },
      { speciesId: 'onix', minLevel: 10, maxLevel: 14, weight: 15 },
      { speciesId: 'zubat', minLevel: 10, maxLevel: 14, weight: 15 },
      { speciesId: 'golbat', minLevel: 10, maxLevel: 14, weight: 10 }
    ],
    wordPool: wordPoolForMap('cave-depths-1'),
    encounterChance: 0.28
  };
}

function caveDepthsTwo(): WorldMapDefinition {
  const terrain = caveBase();
  fillRect(terrain, 12, 0, 2, 5, 'c');
  fillRect(terrain, 3, 3, 20, 3, 'c');
  fillRect(terrain, 21, 5, 2, 6, 'c');
  fillRect(terrain, 3, 9, 20, 2, 'c');
  fillRect(terrain, 3, 9, 2, 5, 'c');
  fillRect(terrain, 4, 12, 9, 2, 'c');
  fillRect(terrain, 12, 10, 2, 6, 'c');
  fillRect(terrain, 2, 1, 5, 4, 'c');
  fillRect(terrain, 19, 11, 5, 4, 'c');
  fillRect(terrain, 10, 3, 2, 1, 'R');
  fillRect(terrain, 14, 9, 3, 1, 'R');
  fillRect(terrain, 20, 12, 1, 2, 'R');
  fillRect(terrain, 3, 1, 1, 2, 'R');

  return {
    id: 'cave-depths-2',
    name: '月见山深层 · 二层',
    subtitle: '稀有的宝可梦在暗处低语',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 8, y: 4, kind: 'lamp' },
      { x: 17, y: 4, kind: 'lamp' },
      { x: 8, y: 10, kind: 'lamp' },
      { x: 18, y: 10, kind: 'rock' },
      { x: 4, y: 13, kind: 'rock' }
    ],
    npcs: [],
    portals: [
      portal(13, 15, 'cave-depths-1', 13, 1),
      portal(13, 0, 'cave-core', 13, 14)
    ],
    encounters: [
      { speciesId: 'dragonair', minLevel: 13, maxLevel: 17, weight: 12 },
      { speciesId: 'lapras', minLevel: 13, maxLevel: 17, weight: 10 },
      { speciesId: 'snorlax', minLevel: 13, maxLevel: 17, weight: 10 },
      { speciesId: 'chansey', minLevel: 13, maxLevel: 17, weight: 12 },
      { speciesId: 'gengar', minLevel: 13, maxLevel: 17, weight: 8 },
      { speciesId: 'haunter', minLevel: 13, maxLevel: 17, weight: 14 },
      { speciesId: 'onix', minLevel: 13, maxLevel: 17, weight: 14 },
      { speciesId: 'golbat', minLevel: 13, maxLevel: 17, weight: 20 }
    ],
    wordPool: wordPoolForMap('cave-depths-2'),
    encounterChance: 0.28
  };
}

function caveCore(): WorldMapDefinition {
  const terrain = caveBase();
  fillRect(terrain, 3, 1, 20, 13, 'c');
  fillRect(terrain, 12, 13, 2, 3, 'c');
  fillRect(terrain, 7, 4, 2, 2, 'R');
  fillRect(terrain, 17, 4, 2, 2, 'R');
  fillRect(terrain, 7, 8, 2, 2, 'R');
  fillRect(terrain, 17, 8, 2, 2, 'R');

  return {
    id: 'cave-core',
    name: '月见山深层 · 核心',
    subtitle: '守关者守护着远古祭坛',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 5, y: 2, kind: 'lamp' },
      { x: 20, y: 2, kind: 'lamp' },
      { x: 5, y: 12, kind: 'lamp' },
      { x: 20, y: 12, kind: 'lamp' },
      { x: 10, y: 11, kind: 'rock' },
      { x: 15, y: 11, kind: 'rock' },
      {
        x: 13,
        y: 3,
        kind: 'altar',
        text: '远古祭坛上的超梦出现了！',
        caughtText: '祭坛已经安静下来，超梦的力量已经与你同在。',
        requireFlag: 'caveDungeonBossDefeated',
        blockedMessage: '祭坛被强大的封印笼罩。先击败洞穴深处的守关 Boss。',
        staticSpeciesId: 'mewtwo',
        staticLevel: 70,
        setFlag: 'mewtwoCaught'
      }
    ],
    npcs: [
      npc('cave-boss', '守关者·岩渊', 'rocket', 13, 6, [
        '守关者·岩渊：想触碰远古祭坛？先过我这关。',
        '守关者·岩渊：这里的每一道题，都刻着月见山的考验！',
        '守关者·岩渊：让我看看你的单词实力能否撼动岩石！'
      ], {
        action: 'boss',
        trainerTitle: '月见山洞窟 · 守关 Boss',
        enemyTeam: [
          { speciesId: 'graveler', level: 14 },
          { speciesId: 'golbat', level: 15 },
          { speciesId: 'rhydon', level: 16 }
        ],
        wordModules: [1, 2, 3, 4],
        setFlag: 'caveDungeonBossDefeated'
      }),
      npc('cave-depth-hint', '探险队员', 'youngster', 13, 13, [
        '探险队员：击败守关者后，祭坛的封印才会解除。',
        '探险队员：祭坛上封印着传说中的宝可梦，记得带够精灵球。'
      ], { action: 'hint' })
    ],
    portals: [portal(13, 15, 'cave-depths-2', 13, 1)],
    encounters: [
      { speciesId: 'dragonair', minLevel: 14, maxLevel: 18, weight: 14 },
      { speciesId: 'snorlax', minLevel: 14, maxLevel: 18, weight: 12 },
      { speciesId: 'lapras', minLevel: 14, maxLevel: 18, weight: 12 },
      { speciesId: 'chansey', minLevel: 14, maxLevel: 18, weight: 12 },
      { speciesId: 'gengar', minLevel: 14, maxLevel: 18, weight: 10 },
      { speciesId: 'haunter', minLevel: 14, maxLevel: 18, weight: 12 },
      { speciesId: 'onix', minLevel: 14, maxLevel: 18, weight: 12 },
      { speciesId: 'golbat', minLevel: 14, maxLevel: 18, weight: 16 }
    ],
    wordPool: wordPoolForMap('cave-core'),
    encounterChance: 0.28
  };
}

function pewterCity(): WorldMapDefinition {
  const terrain = baseTown();
  fillRect(terrain, 12, 0, 2, 16, 'p');
  fillRect(terrain, 6, 6, 15, 2, 'p');
  fillRect(terrain, 4, 10, 18, 2, 'p');
  fillRect(terrain, 2, 2, 5, 3, 'f');
  fillRect(terrain, 19, 11, 5, 3, 'f');

  const buildings = [
    building(terrain, 2, 2, 7, 4, '尼比道馆', 'gym', 5, 5),
    building(terrain, 17, 2, 7, 4, '宝可梦中心', 'center', 20, 5),
    building(terrain, 9, 10, 8, 4, '尼比博物馆', 'museum', 13, 13),
    building(terrain, 18, 7, 5, 4, '友好商店', 'mart', 20, 10)
  ];
  fillRect(terrain, 12, 14, 2, 2, 'p');

  return {
    id: 'pewter',
    name: '尼比市',
    subtitle: '岩石与单词的灰色城市',
    width: W,
    height: H,
    terrain,
    buildings,
    props: [
      { x: 8, y: 12, kind: 'sign', text: '尼比市 · 尼比道馆' },
      { x: 16, y: 7, kind: 'lamp' },
      { x: 8, y: 9, kind: 'lamp' }
    ],
    npcs: [
      npc('pewter-guide', '道馆向导', 'youngster', 6, 7, [
        '道馆向导：小刚使用岩石系宝可梦，草系和水系招式更有效！',
        '道馆向导：不过挑战前，你最好先去月见山调查那块单词石板。'
      ], { action: 'hint' }),
      npc('pewter-museum', '博物馆讲解员', 'girl', 14, 14, [
        '讲解员：博物馆里收藏着月见山的化石。',
        '讲解员：单词石板上的符号，和宝可梦图鉴很像。'
      ], { action: 'hint' }),
      npc('pewter-heal', '护士乔伊', 'nurse', 19, 6, [
        '乔伊：欢迎来到宝可梦中心。',
        '乔伊：挑战道馆前，先让伙伴们恢复精神吧。'
      ], { action: 'nurse' })
    ],
    portals: [
      portal(12, 15, 'forest-north', 12, 1),
      portal(13, 15, 'forest-north', 13, 1),
      portal(5, 5, 'gym', 13, 14, 'caveTabletRead', '道馆守卫：先去月见山洞窟调查单词石板，再来挑战小刚。'),
      portal(20, 5, 'centerPewter', 13, 14),
      portal(20, 10, 'martPewter', 13, 14)
    ],
    encounters: [],
    wordPool: wordPoolForMap('pewter'),
    encounterChance: 0
  };
}

function gym(): WorldMapDefinition {
  const terrain = indoorBase('i');
  fillRect(terrain, 3, 3, 3, 3, 'W');
  fillRect(terrain, 20, 3, 3, 3, 'W');
  fillRect(terrain, 3, 10, 3, 3, 'W');
  fillRect(terrain, 20, 10, 3, 3, 'W');
  fillRect(terrain, 6, 6, 14, 5, 'i');
  fillRect(terrain, 12, 14, 2, 2, 'i');
  terrain[15][13] = 'D';

  return {
    id: 'gym',
    name: '尼比道馆',
    subtitle: '馆主：小刚',
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 12, y: 2, kind: 'sign', text: '尼比道馆 · 岩石系' },
      { x: 7, y: 7, kind: 'rock' },
      { x: 18, y: 7, kind: 'rock' }
    ],
    npcs: [
      npc('gym-trainer-1', '道馆学徒', 'youngster', 8, 9, [
        '道馆学徒：想见小刚，先通过我的岩石考验！'
      ], {
        action: 'trainer',
        trainerTitle: '道馆学徒',
        enemyTeam: [{ speciesId: 'geodude', level: 8 }],
        setFlag: 'gymTrainer1Defeated'
      }),
      npc('gym-trainer-2', '道馆学徒', 'bugcatcher', 18, 9, [
        '道馆学徒：单词拼写不牢，可打不碎岩石！'
      ], {
        action: 'trainer',
        trainerTitle: '道馆学徒',
        enemyTeam: [{ speciesId: 'geodude', level: 9 }],
        setFlag: 'gymTrainer2Defeated'
      }),
      npc('gym-trainer-3', '道馆研究员', 'youngster', 13, 11, [
        '道馆研究员：小刚让我检查挑战者的单词耐力。',
        '道馆研究员：连续答对，才算真正准备好了！'
      ], {
        action: 'trainer',
        trainerTitle: '岩石研究员',
        enemyTeam: [{ speciesId: 'geodude', level: 9 }, { speciesId: 'onix', level: 10 }],
        setFlag: 'gymTrainer3Defeated'
      }),
      npc('brock', '小刚', 'brock', 13, 4, [
        '小刚：我是尼比道馆馆主小刚。',
        '小刚：我的岩石宝可梦坚如磐石。',
        '小刚：用单词的力量来证明自己吧！'
      ], {
        action: 'brock',
        trainerTitle: '尼比道馆馆主',
        enemyTeam: [{ speciesId: 'geodude', level: 10 }, { speciesId: 'onix', level: 12 }],
        setFlag: 'brockDefeated'
      })
    ],
    portals: [portal(13, 15, 'pewter', 5, 6)],
    encounters: [],
    wordPool: wordPoolForMap('gym'),
    encounterChance: 0,
    isIndoor: true
  };
}

function pokemonCenter(id: MapId, name: string, returnMap: MapId, returnX: number, returnY: number): WorldMapDefinition {
  const terrain = indoorBase('i');
  fillRect(terrain, 8, 2, 10, 3, 'i');
  fillRect(terrain, 11, 14, 4, 2, 'i');
  terrain[15][13] = 'D';

  return {
    id,
    name,
    subtitle: '让伙伴们休息一下吧',
    width: W,
    height: H,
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
    wordPool: wordPoolForMap(id),
    encounterChance: 0,
    isIndoor: true
  };
}

function mart(id: MapId, name: string, returnMap: MapId, returnX: number, returnY: number): WorldMapDefinition {
  const terrain = indoorBase('i');
  fillRect(terrain, 8, 2, 10, 3, 'i');
  fillRect(terrain, 11, 14, 4, 2, 'i');
  terrain[15][13] = 'D';

  return {
    id,
    name,
    subtitle: '精灵球与冒险补给',
    width: W,
    height: H,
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
    wordPool: wordPoolForMap(id),
    encounterChance: 0,
    isIndoor: true
  };
}

function labBase(): WorldMapDefinition {
  return lab();
}

type WorldEntryMapId =
  | 'world-cerulean'
  | 'world-vermilion'
  | 'world-celadon'
  | 'world-fuchsia'
  | 'world-cinnabar'
  | 'world-indigo'
  | 'world-champion';

type WorldGymMapId =
  | 'world-cerulean-gym'
  | 'world-vermilion-gym'
  | 'world-celadon-gym'
  | 'world-fuchsia-gym'
  | 'world-cinnabar-gym'
  | 'world-indigo-gym'
  | 'world-champion-gym';

interface WorldEntrySpec {
  name: string;
  subtitle: string;
  signText: string;
  guideLine: string;
  encounters: EncounterTableEntry[];
  encounterChance: number;
}

function worldEntryMap(id: WorldEntryMapId, spec: WorldEntrySpec): WorldMapDefinition {
  const mainline = mainlineByMapId(id);
  if (!mainline) throw new Error(`Missing mainline definition for ${id}`);
  const terrain = baseTown();
  fillRect(terrain, 12, 1, 2, 14, 'p');
  fillRect(terrain, 3, 11, 20, 2, 'p');
  fillRect(terrain, 3, 6, 10, 1, 'p');
  fillRect(terrain, 14, 6, 8, 1, 'p');
  fillRect(terrain, 2, 13, 8, 2, 'G');
  fillRect(terrain, 16, 13, 6, 2, 'G');
  fillRect(terrain, 14, 8, 2, 2, 'f');

  const buildings = [
    building(terrain, 2, 2, 7, 4, mainline.gymTitle, 'gym', 5, 5),
    building(terrain, 17, 2, 7, 4, '宝可梦中心', 'center', 20, 5),
    building(terrain, 15, 7, 6, 4, '友好商店', 'mart', 18, 10),
    building(terrain, 2, 7, 7, 4, '居民小屋', 'house', 5, 10)
  ];

  const npcs = [
    npc(`${id}-guide`, '星界向导', 'girl', 14, 13, [
      ...mainline.guideDialogue,
      '星界向导：按 M 打开地图，可以传送到其他已开放世界。'
    ], { action: 'hint' }),
    npc(`${id}-nurse`, '宝可梦中心的护士', 'nurse', 20, 5, [
      '护士：欢迎来到宝可梦中心。',
      '护士：让你的宝可梦恢复精神吧！'
    ], { action: 'nurse' }),
    npc(`${id}-clerk`, '友好商店店员', 'shopkeeper', 18, 10, [
      '店员：欢迎光临友好商店！',
      '店员：精灵球 100 金币，伤药 40 金币。'
    ], { action: 'shop' }),
    npc(`${id}-resident`, '居民', 'girl', 5, 11, [
      `居民：${mainline.cityName}的${mainline.gymTitle}就在西北边。`,
      '居民：挑战馆主前，记得先回复体力、准备好单词！'
    ], { action: 'hint' })
  ];

  if (mainline.storyNpc) {
    const story = mainline.storyNpc;
    npcs.push(npc(story.id, story.name, story.sprite, story.x, story.y, story.dialogue, {
      action: story.action,
      trainerTitle: story.trainerTitle,
      enemyTeam: story.team,
      postDefeatDialogue: story.postDefeatDialogue,
      setFlag: story.flag
    }));
  }

  return {
    id,
    name: mainline.cityName,
    subtitle: spec.subtitle,
    width: W,
    height: H,
    terrain,
    buildings,
    props: [
      { x: 10, y: 10, kind: 'sign', text: spec.signText },
      { x: 14, y: 9, kind: 'flower' },
      { x: 10, y: 8, kind: 'rock' }
    ],
    npcs,
    portals: [portal(5, 5, mainline.gymMapId, 13, 14)],
    encounters: spec.encounters,
    wordPool: wordPoolForMap(id),
    encounterChance: spec.encounterChance
  };
}

function gymForMainline(mainline: ChapterMainlineDefinition): WorldMapDefinition {
  const terrain = indoorBase('i');
  fillRect(terrain, 11, 2, 4, 11, 'p');
  fillRect(terrain, 8, 8, 10, 2, 'p');
  terrain[15][13] = 'D';

  const npcs = mainline.trainers.map((trainer) =>
    npc(trainer.id, trainer.name, trainer.sprite, trainer.x, trainer.y, trainer.dialogue, {
      action: 'trainer',
      trainerTitle: trainer.trainerTitle,
      enemyTeam: trainer.team,
      postDefeatDialogue: trainer.postDefeatDialogue,
      setFlag: trainer.flag
    })
  );
  const leader = mainline.leader;
  npcs.push(
    npc(leader.id, leader.name, leader.sprite, 13, 4, leader.dialogue, {
      action: 'leader',
      trainerTitle: leader.trainerTitle,
      enemyTeam: leader.team,
      postDefeatDialogue: leader.postDefeatDialogue,
      setFlag: leader.flag,
      badgeId: leader.badgeId,
      rewardCoins: leader.rewardCoins,
      requiredBadges: mainline.requiredBadges,
      requireFlags: mainline.trainerFlags,
      blockedDialogue: leader.blockedDialogue
    }),
    npc(`${mainline.gymMapId}-guide`, '道馆助手', 'girl', 15, 13, mainline.gymGuideDialogue, {
      action: 'hint'
    })
  );

  return {
    id: mainline.gymMapId,
    name: mainline.gymTitle,
    subtitle: mainline.gymSubtitle,
    width: W,
    height: H,
    terrain,
    buildings: [],
    props: [
      { x: 12, y: 2, kind: 'sign', text: `${mainline.gymTitle} · ${mainline.gymBadgeLabel}` },
      { x: 4, y: 6, kind: 'rock' },
      { x: 21, y: 6, kind: 'rock' },
      { x: 5, y: 12, kind: 'lamp' },
      { x: 20, y: 12, kind: 'lamp' }
    ],
    npcs,
    portals: [portal(13, 15, mainline.cityMapId, 5, 6)],
    encounters: [],
    wordPool: wordPoolForMap(mainline.gymMapId),
    encounterChance: 0,
    isIndoor: true
  };
}

const WORLD_ENTRY_SPECS: Record<WorldEntryMapId, WorldEntrySpec> = {
  'world-cerulean': {
    name: '华蓝市',
    subtitle: '三年级下册 · 水色与星辉交织的海滨城市',
    signText: '华蓝市 · 星之水滴',
    guideLine: '华蓝道馆馆主小霞擅长水系宝可梦，先去道馆挑战三位训练家吧。',
    encounters: [
      { speciesId: 'squirtle', minLevel: 10, maxLevel: 12, weight: 20 },
      { speciesId: 'pidgey', minLevel: 10, maxLevel: 12, weight: 25 },
      { speciesId: 'rattata', minLevel: 10, maxLevel: 12, weight: 25 },
      { speciesId: 'caterpie', minLevel: 10, maxLevel: 12, weight: 15 },
      { speciesId: 'pikachu', minLevel: 11, maxLevel: 13, weight: 15 }
    ],
    encounterChance: 0.2
  },
  'world-vermilion': {
    name: '枯叶市',
    subtitle: '四年级上册 · 港口与雷电交汇的城市',
    signText: '枯叶市 · 雷鸣码头',
    guideLine: '枯叶道馆的馆主马志士是雷电专家，快用电光火石般的单词速度挑战他。',
    encounters: [
      { speciesId: 'pikachu', minLevel: 13, maxLevel: 15, weight: 30 },
      { speciesId: 'ekans', minLevel: 13, maxLevel: 15, weight: 20 },
      { speciesId: 'rattata', minLevel: 13, maxLevel: 15, weight: 25 },
      { speciesId: 'pidgey', minLevel: 13, maxLevel: 15, weight: 25 }
    ],
    encounterChance: 0.21
  },
  'world-celadon': {
    name: '玉虹市',
    subtitle: '四年级下册 · 花香弥漫的商业都市',
    signText: '玉虹市 · 花语长廊',
    guideLine: '玉虹道馆的莉佳馆主擅长草系宝可梦，花语与词义都需要细心积累。',
    encounters: [
      { speciesId: 'bulbasaur', minLevel: 17, maxLevel: 19, weight: 20 },
      { speciesId: 'caterpie', minLevel: 17, maxLevel: 19, weight: 30 },
      { speciesId: 'pidgey', minLevel: 17, maxLevel: 19, weight: 30 },
      { speciesId: 'rattata', minLevel: 17, maxLevel: 19, weight: 20 }
    ],
    encounterChance: 0.22
  },
  'world-fuchsia': {
    name: '浅红市',
    subtitle: '五年级上册 · 忍者与兽群共存的边境之城',
    signText: '浅红市 · 忍者之路',
    guideLine: '浅红道馆的馆主阿桔是位忍者，擅长毒系宝可梦与变幻莫测的题目。',
    encounters: [
      { speciesId: 'ekans', minLevel: 20, maxLevel: 22, weight: 25 },
      { speciesId: 'zubat', minLevel: 20, maxLevel: 22, weight: 25 },
      { speciesId: 'koffing', minLevel: 20, maxLevel: 22, weight: 20 },
      { speciesId: 'geodude', minLevel: 20, maxLevel: 22, weight: 20 },
      { speciesId: 'onix', minLevel: 21, maxLevel: 23, weight: 10 }
    ],
    encounterChance: 0.22
  },
  'world-cinnabar': {
    name: '红莲镇',
    subtitle: '五年级下册 · 火山与温泉环绕的小镇',
    signText: '红莲镇 · 熔岩温泉',
    guideLine: '红莲道馆的夏伯馆主是老练的火系训练家，答题时千万别被火焰吓乱节奏。',
    encounters: [
      { speciesId: 'charmander', minLevel: 23, maxLevel: 25, weight: 25 },
      { speciesId: 'geodude', minLevel: 23, maxLevel: 25, weight: 25 },
      { speciesId: 'onix', minLevel: 23, maxLevel: 25, weight: 20 },
      { speciesId: 'zubat', minLevel: 23, maxLevel: 25, weight: 30 }
    ],
    encounterChance: 0.23
  },
  'world-indigo': {
    name: '石英高原',
    subtitle: '六年级上册 · 强风掠过的高原圣域',
    signText: '石英高原 · 冠军之路起点',
    guideLine: '石英道馆的馆主坂木是地面系大师，沉稳的如大地般的题目是他的拿手好戏。',
    encounters: [
      { speciesId: 'onix', minLevel: 27, maxLevel: 30, weight: 25 },
      { speciesId: 'geodude', minLevel: 27, maxLevel: 30, weight: 25 },
      { speciesId: 'zubat', minLevel: 27, maxLevel: 30, weight: 25 },
      { speciesId: 'pikachu', minLevel: 27, maxLevel: 30, weight: 25 }
    ],
    encounterChance: 0.23
  },
  'world-champion': {
    name: '冠军之路',
    subtitle: '六年级下册 · 通向冠军殿堂的最后试炼',
    signText: '冠军之路 · 最终试炼',
    guideLine: '冠军殿堂里有三位精英训练家，击败他们之后才能挑战冠军青绿。',
    encounters: [
      { speciesId: 'bulbasaur', minLevel: 32, maxLevel: 35, weight: 20 },
      { speciesId: 'charmander', minLevel: 32, maxLevel: 35, weight: 20 },
      { speciesId: 'squirtle', minLevel: 32, maxLevel: 35, weight: 20 },
      { speciesId: 'koffing', minLevel: 32, maxLevel: 35, weight: 20 },
      { speciesId: 'zubat', minLevel: 32, maxLevel: 35, weight: 20 }
    ],
    encounterChance: 0.24
  }
};

const WORLD_ENTRY_MAPS: Record<WorldEntryMapId, WorldMapDefinition> = {
  'world-cerulean': worldEntryMap('world-cerulean', WORLD_ENTRY_SPECS['world-cerulean']),
  'world-vermilion': worldEntryMap('world-vermilion', WORLD_ENTRY_SPECS['world-vermilion']),
  'world-celadon': worldEntryMap('world-celadon', WORLD_ENTRY_SPECS['world-celadon']),
  'world-fuchsia': worldEntryMap('world-fuchsia', WORLD_ENTRY_SPECS['world-fuchsia']),
  'world-cinnabar': worldEntryMap('world-cinnabar', WORLD_ENTRY_SPECS['world-cinnabar']),
  'world-indigo': worldEntryMap('world-indigo', WORLD_ENTRY_SPECS['world-indigo']),
  'world-champion': worldEntryMap('world-champion', WORLD_ENTRY_SPECS['world-champion'])
};

const WORLD_GYM_MAPS = Object.fromEntries(
  CHAPTER_MAINLINES.map((mainline) => [mainline.gymMapId, gymForMainline(mainline)])
) as Record<WorldGymMapId, WorldMapDefinition>;

type DungeonMapId =
  | 'pallet-cavern'
  | 'viridian-cavern'
  | 'pewter-mine'
  | 'world-cerulean-dungeon'
  | 'world-vermilion-dungeon'
  | 'world-celadon-dungeon'
  | 'world-fuchsia-dungeon'
  | 'world-cinnabar-dungeon'
  | 'world-indigo-dungeon'
  | 'world-champion-dungeon';

interface DungeonSpec {
  id: DungeonMapId;
  entryMap: MapId;
  entryCave: [number, number];
  entryPortal: [number, number];
  returnSpawn: [number, number];
  name: string;
  subtitle: string;
  bossId: string;
  bossName: string;
  bossTitle: string;
  bossDialogue: string[];
  bossPostDefeatDialogue: string[];
  bossTeam: { speciesId: string; level: number }[];
  bossFlag: string;
  altarSpeciesId: string;
  altarName: string;
  altarLevel: number;
  altarFlag: string;
  guideDialogue: string[];
  encounters: EncounterTableEntry[];
  encounterChance: number;
  layout: 0 | 1 | 2;
  finalBattle?: boolean;
}

const DUNGEON_SPECS: DungeonSpec[] = [
  {
    id: 'pallet-cavern',
    entryMap: 'pallet',
    entryCave: [20, 12],
    entryPortal: [20, 13],
    returnSpawn: [20, 14],
    name: '真新后山 · 翠影洞窟',
    subtitle: '镇外秘境，草香与微光交织',
    bossId: 'pallet-cavern-boss',
    bossName: '巡林者·青岚',
    bossTitle: '翠影洞窟 · 守关 Boss',
    bossDialogue: [
      '巡林者·青岚：翠影洞窟的入口不是谁都能闯。',
      '巡林者·青岚：先让我看看你的单词基础有多扎实！'
    ],
    bossPostDefeatDialogue: ['巡林者·青岚：合格了。祭坛的封印已经解除，去见识迷你龙吧。'],
    bossTeam: [
      { speciesId: 'oddish', level: 8 },
      { speciesId: 'butterfree', level: 9 },
      { speciesId: 'pikachu', level: 10 }
    ],
    bossFlag: 'palletCavernBossDefeated',
    altarSpeciesId: 'dratini',
    altarName: '迷你龙',
    altarLevel: 12,
    altarFlag: 'palletCavernDratiniCaught',
    guideDialogue: [
      '探险队员：这里是真新镇后山的翠影洞窟。',
      '探险队员：击败守关者后，最深处祭坛上的迷你龙才会现身，记得准备精灵球。'
    ],
    encounters: [
      { speciesId: 'pidgey', minLevel: 5, maxLevel: 7, weight: 24 },
      { speciesId: 'rattata', minLevel: 5, maxLevel: 7, weight: 24 },
      { speciesId: 'oddish', minLevel: 6, maxLevel: 8, weight: 20 },
      { speciesId: 'zubat', minLevel: 6, maxLevel: 8, weight: 14 },
      { speciesId: 'bellsprout', minLevel: 6, maxLevel: 9, weight: 9 },
      { speciesId: 'pikachu', minLevel: 7, maxLevel: 9, weight: 5 },
      { speciesId: 'clefairy', minLevel: 7, maxLevel: 9, weight: 3 },
      { speciesId: 'bulbasaur', minLevel: 8, maxLevel: 10, weight: 1 }
    ],
    encounterChance: 0.26,
    layout: 0
  },
  {
    id: 'viridian-cavern',
    entryMap: 'viridian',
    entryCave: [23, 7],
    entryPortal: [23, 8],
    returnSpawn: [23, 9],
    name: '常磐试炼洞窟',
    subtitle: '试炼者与稀有宝可梦的试炼场',
    bossId: 'viridian-cavern-boss',
    bossName: '试炼官·岚牙',
    bossTitle: '常磐试炼洞窟 · 守关 Boss',
    bossDialogue: [
      '试炼官·岚牙：常磐的试炼从来不会手下留情。',
      '试炼官·岚牙：用连续的正确答案证明你的资格吧！'
    ],
    bossPostDefeatDialogue: ['试炼官·岚牙：试炼通过。祭坛封印已解，飞天螳螂在等你。'],
    bossTeam: [
      { speciesId: 'ekans', level: 12 },
      { speciesId: 'zubat', level: 13 },
      { speciesId: 'nidorino', level: 14 }
    ],
    bossFlag: 'viridianCavernBossDefeated',
    altarSpeciesId: 'scyther',
    altarName: '飞天螳螂',
    altarLevel: 16,
    altarFlag: 'viridianCavernScytherCaught',
    guideDialogue: [
      '探险队员：常磐试炼洞窟里栖息着许多稀有宝可梦。',
      '探险队员：守关者的试炼通过后，祭坛会解封飞天螳螂。'
    ],
    encounters: [
      { speciesId: 'ekans', minLevel: 9, maxLevel: 11, weight: 20 },
      { speciesId: 'zubat', minLevel: 9, maxLevel: 11, weight: 20 },
      { speciesId: 'oddish', minLevel: 9, maxLevel: 11, weight: 16 },
      { speciesId: 'bellsprout', minLevel: 10, maxLevel: 12, weight: 15 },
      { speciesId: 'growlithe', minLevel: 10, maxLevel: 12, weight: 12 },
      { speciesId: 'pikachu', minLevel: 10, maxLevel: 12, weight: 8 },
      { speciesId: 'chansey', minLevel: 11, maxLevel: 13, weight: 5 },
      { speciesId: 'nidorino', minLevel: 11, maxLevel: 13, weight: 3 },
      { speciesId: 'bulbasaur', minLevel: 11, maxLevel: 13, weight: 1 }
    ],
    encounterChance: 0.27,
    layout: 1
  },
  {
    id: 'pewter-mine',
    entryMap: 'pewter',
    entryCave: [3, 8],
    entryPortal: [3, 9],
    returnSpawn: [3, 10],
    name: '尼比后山 · 古代矿坑',
    subtitle: '岩层中埋着化石与远古气息',
    bossId: 'pewter-mine-boss',
    bossName: '矿坑守卫·铁岩',
    bossTitle: '古代矿坑 · 守关 Boss',
    bossDialogue: [
      '矿坑守卫·铁岩：这座矿坑沉睡着古代的宝物。',
      '矿坑守卫·铁岩：想带走化石翼龙，先击碎我的岩石防线！'
    ],
    bossPostDefeatDialogue: ['矿坑守卫·铁岩：好力量。封印已破，古代祭坛归你挑战了。'],
    bossTeam: [
      { speciesId: 'geodude', level: 16 },
      { speciesId: 'onix', level: 17 },
      { speciesId: 'rhydon', level: 18 }
    ],
    bossFlag: 'pewterMineBossDefeated',
    altarSpeciesId: 'aerodactyl',
    altarName: '化石翼龙',
    altarLevel: 20,
    altarFlag: 'pewterMineAerodactylCaught',
    guideDialogue: [
      '探险队员：尼比后山的矿坑里埋藏着远古化石。',
      '探险队员：化石盔、菊石兽和迷你龙都可能在深层出现。'
    ],
    encounters: [
      { speciesId: 'geodude', minLevel: 13, maxLevel: 15, weight: 20 },
      { speciesId: 'onix', minLevel: 14, maxLevel: 16, weight: 18 },
      { speciesId: 'machop', minLevel: 14, maxLevel: 16, weight: 18 },
      { speciesId: 'sandshrew', minLevel: 14, maxLevel: 16, weight: 14 },
      { speciesId: 'diglett', minLevel: 13, maxLevel: 15, weight: 12 },
      { speciesId: 'rhyhorn', minLevel: 15, maxLevel: 17, weight: 9 },
      { speciesId: 'clefairy', minLevel: 16, maxLevel: 18, weight: 5 },
      { speciesId: 'kabuto', minLevel: 16, maxLevel: 19, weight: 2 },
      { speciesId: 'omanyte', minLevel: 16, maxLevel: 19, weight: 1 },
      { speciesId: 'dratini', minLevel: 17, maxLevel: 19, weight: 1 }
    ],
    encounterChance: 0.28,
    layout: 2
  },
  {
    id: 'world-cerulean-dungeon',
    entryMap: 'world-cerulean',
    entryCave: [22, 10],
    entryPortal: [22, 11],
    returnSpawn: [22, 12],
    name: '华蓝水镜洞窟',
    subtitle: '潮声在洞窟深处回荡',
    bossId: 'cerulean-dungeon-boss',
    bossName: '守关者·潮汐',
    bossTitle: '水镜洞窟 · 守关 Boss',
    bossDialogue: [
      '守关者·潮汐：水镜洞窟会把每个单词的倒影都照得清清楚楚。',
      '守关者·潮汐：来试试你的记忆能否经得起潮水冲刷！'
    ],
    bossPostDefeatDialogue: ['守关者·潮汐：潮水退去了。祭坛封印已解，去面对暴鲤龙吧。'],
    bossTeam: [
      { speciesId: 'poliwrath', level: 17 },
      { speciesId: 'seadra', level: 18 },
      { speciesId: 'blastoise', level: 19 }
    ],
    bossFlag: 'ceruleanDungeonBossDefeated',
    altarSpeciesId: 'gyarados',
    altarName: '暴鲤龙',
    altarLevel: 25,
    altarFlag: 'ceruleanDungeonGyaradosCaught',
    guideDialogue: [
      '探险队员：这里是华蓝世界的水镜洞窟，水汽很重。',
      '探险队员：拉普拉斯和哈克龙偶尔也会游进这片水域。'
    ],
    encounters: [
      { speciesId: 'squirtle', minLevel: 14, maxLevel: 16, weight: 14 },
      { speciesId: 'pidgey', minLevel: 14, maxLevel: 16, weight: 16 },
      { speciesId: 'rattata', minLevel: 14, maxLevel: 16, weight: 16 },
      { speciesId: 'seadra', minLevel: 15, maxLevel: 17, weight: 18 },
      { speciesId: 'slowbro', minLevel: 16, maxLevel: 18, weight: 14 },
      { speciesId: 'lapras', minLevel: 16, maxLevel: 19, weight: 8 },
      { speciesId: 'dratini', minLevel: 16, maxLevel: 19, weight: 6 },
      { speciesId: 'dewgong', minLevel: 17, maxLevel: 19, weight: 5 },
      { speciesId: 'dragonair', minLevel: 18, maxLevel: 20, weight: 3 }
    ],
    encounterChance: 0.28,
    layout: 1
  },
  {
    id: 'world-vermilion-dungeon',
    entryMap: 'world-vermilion',
    entryCave: [22, 10],
    entryPortal: [22, 11],
    returnSpawn: [22, 12],
    name: '枯叶雷鸣矿道',
    subtitle: '废弃矿道里闪烁着金色电光',
    bossId: 'vermilion-dungeon-boss',
    bossName: '守关者·雷砧',
    bossTitle: '雷鸣矿道 · 守关 Boss',
    bossDialogue: [
      '守关者·雷砧：雷鸣矿道只欢迎反应够快的训练家。',
      '守关者·雷砧：听清每一个单词，再接招吧！'
    ],
    bossPostDefeatDialogue: ['守关者·雷砧：火花熄灭了。祭坛已经解封，电击兽就在里面。'],
    bossTeam: [
      { speciesId: 'raichu', level: 20 },
      { speciesId: 'magneton', level: 21 },
      { speciesId: 'jolteon', level: 22 }
    ],
    bossFlag: 'vermilionDungeonBossDefeated',
    altarSpeciesId: 'electabuzz',
    altarName: '电击兽',
    altarLevel: 30,
    altarFlag: 'vermilionDungeonElectabuzzCaught',
    guideDialogue: [
      '探险队员：雷鸣矿道以前是枯叶世界的发电矿场。',
      '探险队员：雷丘、三合一磁怪和雷伊布会在这里出没。'
    ],
    encounters: [
      { speciesId: 'pikachu', minLevel: 16, maxLevel: 18, weight: 20 },
      { speciesId: 'geodude', minLevel: 16, maxLevel: 18, weight: 18 },
      { speciesId: 'ekans', minLevel: 16, maxLevel: 18, weight: 14 },
      { speciesId: 'koffing', minLevel: 17, maxLevel: 19, weight: 14 },
      { speciesId: 'growlithe', minLevel: 17, maxLevel: 19, weight: 10 },
      { speciesId: 'raichu', minLevel: 18, maxLevel: 20, weight: 8 },
      { speciesId: 'magneton', minLevel: 18, maxLevel: 20, weight: 6 },
      { speciesId: 'jolteon', minLevel: 19, maxLevel: 21, weight: 4 },
      { speciesId: 'chansey', minLevel: 19, maxLevel: 21, weight: 3 },
      { speciesId: 'dratini', minLevel: 19, maxLevel: 21, weight: 3 }
    ],
    encounterChance: 0.29,
    layout: 2
  },
  {
    id: 'world-celadon-dungeon',
    entryMap: 'world-celadon',
    entryCave: [22, 10],
    entryPortal: [22, 11],
    returnSpawn: [22, 12],
    name: '玉虹花影石窟',
    subtitle: '花香从石缝中缓缓渗出',
    bossId: 'celadon-dungeon-boss',
    bossName: '守关者·花岚',
    bossTitle: '花影石窟 · 守关 Boss',
    bossDialogue: [
      '守关者·花岚：石缝里的每一株花，都记得一个单词。',
      '守关者·花岚：看看你能不能从花影中找出正确答案！'
    ],
    bossPostDefeatDialogue: ['守关者·花岚：花瓣落下了。祭坛封印已解，去迎接椰蛋树吧。'],
    bossTeam: [
      { speciesId: 'vileplume', level: 23 },
      { speciesId: 'victreebel', level: 24 },
      { speciesId: 'venusaur', level: 25 }
    ],
    bossFlag: 'celadonDungeonBossDefeated',
    altarSpeciesId: 'exeggutor',
    altarName: '椰蛋树',
    altarLevel: 34,
    altarFlag: 'celadonDungeonExeggutorCaught',
    guideDialogue: [
      '探险队员：花影石窟的植物依靠洞顶微光生长。',
      '探险队员：霸王花、大食花和蔓藤怪常藏在花丛后面。'
    ],
    encounters: [
      { speciesId: 'bulbasaur', minLevel: 19, maxLevel: 21, weight: 14 },
      { speciesId: 'oddish', minLevel: 19, maxLevel: 21, weight: 16 },
      { speciesId: 'bellsprout', minLevel: 19, maxLevel: 21, weight: 16 },
      { speciesId: 'weepinbell', minLevel: 20, maxLevel: 22, weight: 16 },
      { speciesId: 'vileplume', minLevel: 21, maxLevel: 23, weight: 12 },
      { speciesId: 'victreebel', minLevel: 22, maxLevel: 24, weight: 10 },
      { speciesId: 'tangela', minLevel: 21, maxLevel: 24, weight: 6 },
      { speciesId: 'clefairy', minLevel: 22, maxLevel: 24, weight: 4 },
      { speciesId: 'chansey', minLevel: 22, maxLevel: 24, weight: 3 },
      { speciesId: 'dratini', minLevel: 22, maxLevel: 24, weight: 3 }
    ],
    encounterChance: 0.29,
    layout: 0
  },
  {
    id: 'world-fuchsia-dungeon',
    entryMap: 'world-fuchsia',
    entryCave: [22, 10],
    entryPortal: [22, 11],
    returnSpawn: [22, 12],
    name: '浅红蛮荒兽穴',
    subtitle: '野性气息在深邃兽穴中回荡',
    bossId: 'fuchsia-dungeon-boss',
    bossName: '守关者·赤鬃',
    bossTitle: '蛮荒兽穴 · 守关 Boss',
    bossDialogue: [
      '守关者·赤鬃：蛮荒兽穴的规则只有一条：强者通行。',
      '守关者·赤鬃：让我见识你的单词和胆量！'
    ],
    bossPostDefeatDialogue: ['守关者·赤鬃：痛快！祭坛的封印已经解除，袋兽等着你。'],
    bossTeam: [
      { speciesId: 'nidoking', level: 26 },
      { speciesId: 'tauros', level: 27 },
      { speciesId: 'pinsir', level: 28 }
    ],
    bossFlag: 'fuchsiaDungeonBossDefeated',
    altarSpeciesId: 'kangaskhan',
    altarName: '袋兽',
    altarLevel: 38,
    altarFlag: 'fuchsiaDungeonKangaskhanCaught',
    guideDialogue: [
      '探险队员：蛮荒兽穴里的宝可梦野性很强。',
      '探险队员：卡比兽和快龙系偶尔也会出现在洞窟最深处。'
    ],
    encounters: [
      { speciesId: 'tauros', minLevel: 22, maxLevel: 24, weight: 15 },
      { speciesId: 'pinsir', minLevel: 22, maxLevel: 24, weight: 15 },
      { speciesId: 'ekans', minLevel: 22, maxLevel: 24, weight: 14 },
      { speciesId: 'zubat', minLevel: 22, maxLevel: 24, weight: 12 },
      { speciesId: 'nidorino', minLevel: 23, maxLevel: 25, weight: 12 },
      { speciesId: 'nidoking', minLevel: 24, maxLevel: 26, weight: 10 },
      { speciesId: 'chansey', minLevel: 24, maxLevel: 27, weight: 8 },
      { speciesId: 'snorlax', minLevel: 25, maxLevel: 28, weight: 6 },
      { speciesId: 'dragonair', minLevel: 25, maxLevel: 28, weight: 4 },
      { speciesId: 'dragonite', minLevel: 27, maxLevel: 30, weight: 2 },
      { speciesId: 'dratini', minLevel: 25, maxLevel: 28, weight: 2 }
    ],
    encounterChance: 0.29,
    layout: 1
  },
  {
    id: 'world-cinnabar-dungeon',
    entryMap: 'world-cinnabar',
    entryCave: [22, 10],
    entryPortal: [22, 11],
    returnSpawn: [22, 12],
    name: '红莲熔岩古窟',
    subtitle: '炽热熔流映照着古老祭坛',
    bossId: 'cinnabar-dungeon-boss',
    bossName: '守关者·焰岳',
    bossTitle: '熔岩古窟 · 守关 Boss',
    bossDialogue: [
      '守关者·焰岳：熔岩古窟的温度，会烧掉所有犹豫。',
      '守关者·焰岳：用最快的判断穿过火墙吧！'
    ],
    bossPostDefeatDialogue: ['守关者·焰岳：火焰平息了。祭坛已解封，火焰鸟正在等待挑战者。'],
    bossTeam: [
      { speciesId: 'charizard', level: 31 },
      { speciesId: 'magmar', level: 32 },
      { speciesId: 'arcanine', level: 33 }
    ],
    bossFlag: 'cinnabarDungeonBossDefeated',
    altarSpeciesId: 'moltres',
    altarName: '火焰鸟',
    altarLevel: 50,
    altarFlag: 'cinnabarDungeonMoltresCaught',
    guideDialogue: [
      '探险队员：红莲熔岩古窟里热浪滚滚，要小心脚下。',
      '探险队员：击败守关者后，传说中的火焰鸟会在祭坛现身。'
    ],
    encounters: [
      { speciesId: 'charmander', minLevel: 25, maxLevel: 27, weight: 14 },
      { speciesId: 'growlithe', minLevel: 25, maxLevel: 27, weight: 14 },
      { speciesId: 'geodude', minLevel: 25, maxLevel: 27, weight: 14 },
      { speciesId: 'onix', minLevel: 26, maxLevel: 28, weight: 12 },
      { speciesId: 'magmar', minLevel: 27, maxLevel: 29, weight: 12 },
      { speciesId: 'arcanine', minLevel: 28, maxLevel: 30, weight: 10 },
      { speciesId: 'flareon', minLevel: 28, maxLevel: 30, weight: 8 },
      { speciesId: 'charizard', minLevel: 29, maxLevel: 31, weight: 6 },
      { speciesId: 'ninetales', minLevel: 29, maxLevel: 31, weight: 4 },
      { speciesId: 'dragonair', minLevel: 29, maxLevel: 31, weight: 2 },
      { speciesId: 'snorlax', minLevel: 30, maxLevel: 32, weight: 4 }
    ],
    encounterChance: 0.3,
    layout: 2
  },
  {
    id: 'world-indigo-dungeon',
    entryMap: 'world-indigo',
    entryCave: [22, 10],
    entryPortal: [22, 11],
    returnSpawn: [22, 12],
    name: '石英极寒冰窟',
    subtitle: '冰晶洞壁折射出幽蓝星光',
    bossId: 'indigo-dungeon-boss',
    bossName: '守关者·霜穹',
    bossTitle: '极寒冰窟 · 守关 Boss',
    bossDialogue: [
      '守关者·霜穹：这里的寒意会让杂念和错误答案一起冻结。',
      '守关者·霜穹：保持专注，才有资格见到急冻鸟。'
    ],
    bossPostDefeatDialogue: ['守关者·霜穹：冰封解除了。祭坛上的急冻鸟已经苏醒。'],
    bossTeam: [
      { speciesId: 'gyarados', level: 35 },
      { speciesId: 'cloyster', level: 36 },
      { speciesId: 'lapras', level: 37 }
    ],
    bossFlag: 'indigoDungeonBossDefeated',
    altarSpeciesId: 'articuno',
    altarName: '急冻鸟',
    altarLevel: 55,
    altarFlag: 'indigoDungeonArticunoCaught',
    guideDialogue: [
      '探险队员：石英极寒冰窟的冰层多年不化。',
      '探险队员：拉普拉斯、刺甲贝和迷唇姐在冰雪中格外活跃。'
    ],
    encounters: [
      { speciesId: 'squirtle', minLevel: 28, maxLevel: 30, weight: 12 },
      { speciesId: 'seadra', minLevel: 28, maxLevel: 30, weight: 16 },
      { speciesId: 'slowbro', minLevel: 29, maxLevel: 31, weight: 16 },
      { speciesId: 'dewgong', minLevel: 29, maxLevel: 31, weight: 14 },
      { speciesId: 'cloyster', minLevel: 30, maxLevel: 32, weight: 14 },
      { speciesId: 'lapras', minLevel: 30, maxLevel: 33, weight: 10 },
      { speciesId: 'gyarados', minLevel: 31, maxLevel: 33, weight: 8 },
      { speciesId: 'jynx', minLevel: 31, maxLevel: 34, weight: 5 },
      { speciesId: 'dragonair', minLevel: 32, maxLevel: 35, weight: 3 },
      { speciesId: 'dragonite', minLevel: 34, maxLevel: 36, weight: 1 },
      { speciesId: 'dratini', minLevel: 31, maxLevel: 34, weight: 1 }
    ],
    encounterChance: 0.3,
    layout: 0
  },
  {
    id: 'world-champion-dungeon',
    entryMap: 'world-champion',
    entryCave: [22, 10],
    entryPortal: [22, 11],
    returnSpawn: [22, 12],
    name: '冠军星辉秘境',
    subtitle: '传说中的宝可梦守护着最终试炼',
    bossId: 'champion-dungeon-boss',
    bossName: '守关者·星冕',
    bossTitle: '星辉秘境 · 最终守关 Boss',
    bossDialogue: [
      '守关者·星冕：走到这里，你已经跨越了无数个世界。',
      '守关者·星冕：最后一场试炼，用全部单词实力来证明自己！'
    ],
    bossPostDefeatDialogue: ['守关者·星冕：星辉为你闪耀。最终祭坛已经解除封印，去吧！'],
    bossTeam: [
      { speciesId: 'charizard', level: 38 },
      { speciesId: 'blastoise', level: 39 },
      { speciesId: 'venusaur', level: 40 },
      { speciesId: 'dragonite', level: 41 }
    ],
    bossFlag: 'championDungeonBossDefeated',
    altarSpeciesId: 'mew',
    altarName: '梦幻',
    altarLevel: 70,
    altarFlag: 'championDungeonMewCaught',
    guideDialogue: [
      '探险队员：星辉秘境是冠军世界最深处的试炼场。',
      '探险队员：击败最终守关者后，传说中的梦幻会在祭坛现身。'
    ],
    encounters: [
      { speciesId: 'bulbasaur', minLevel: 32, maxLevel: 34, weight: 10 },
      { speciesId: 'charmander', minLevel: 32, maxLevel: 34, weight: 10 },
      { speciesId: 'squirtle', minLevel: 32, maxLevel: 34, weight: 10 },
      { speciesId: 'snorlax', minLevel: 33, maxLevel: 36, weight: 12 },
      { speciesId: 'lapras', minLevel: 33, maxLevel: 36, weight: 10 },
      { speciesId: 'dragonite', minLevel: 35, maxLevel: 38, weight: 8 },
      { speciesId: 'dragonair', minLevel: 33, maxLevel: 36, weight: 12 },
      { speciesId: 'gengar', minLevel: 34, maxLevel: 37, weight: 8 },
      { speciesId: 'clefairy', minLevel: 34, maxLevel: 37, weight: 8 },
      { speciesId: 'chansey', minLevel: 35, maxLevel: 38, weight: 6 },
      { speciesId: 'dratini', minLevel: 33, maxLevel: 36, weight: 6 }
    ],
    encounterChance: 0.31,
    layout: 1,
    finalBattle: true
  }
];

export const DUNGEON_MAP_IDS: MapId[] = [
  'cave',
  'cave-depths-1',
  'cave-depths-2',
  'cave-core',
  ...DUNGEON_SPECS.filter((spec) => !spec.id.startsWith('world-')).map((spec) => spec.id),
  ...CHAPTER_MAINLINES.flatMap((mainline) => [
    mainline.dungeonEntryMapId,
    mainline.dungeonDepthsMapId,
    mainline.dungeonMapId
  ])
];

function dungeonTerrain(layout: DungeonSpec['layout']): Grid {
  const terrain = caveBase();
  fillRect(terrain, 3, 1, 20, 13, 'c');
  fillRect(terrain, 12, 13, 2, 3, 'c');
  if (layout === 1) {
    fillRect(terrain, 4, 4, 4, 2, 'R');
    fillRect(terrain, 18, 4, 4, 2, 'R');
    fillRect(terrain, 4, 9, 4, 2, 'R');
    fillRect(terrain, 18, 9, 4, 2, 'R');
    fillRect(terrain, 9, 5, 2, 3, 'R');
    fillRect(terrain, 15, 5, 2, 3, 'R');
  } else if (layout === 2) {
    fillRect(terrain, 6, 3, 2, 4, 'R');
    fillRect(terrain, 18, 3, 2, 4, 'R');
    fillRect(terrain, 6, 9, 2, 4, 'R');
    fillRect(terrain, 18, 9, 2, 4, 'R');
    fillRect(terrain, 10, 8, 6, 2, 'R');
  } else {
    fillRect(terrain, 7, 4, 2, 2, 'R');
    fillRect(terrain, 17, 4, 2, 2, 'R');
    fillRect(terrain, 7, 8, 2, 2, 'R');
    fillRect(terrain, 17, 8, 2, 2, 'R');
  }
  return terrain;
}

function dungeonCoreMap(spec: DungeonSpec): WorldMapDefinition {
  return {
    id: spec.id,
    name: spec.name,
    subtitle: spec.subtitle,
    width: W,
    height: H,
    terrain: dungeonTerrain(spec.layout),
    buildings: [],
    props: [
      { x: 5, y: 2, kind: 'lamp' },
      { x: 20, y: 2, kind: 'lamp' },
      { x: 5, y: 12, kind: 'lamp' },
      { x: 20, y: 12, kind: 'lamp' },
      { x: 10, y: 11, kind: 'rock' },
      { x: 15, y: 11, kind: 'rock' },
      {
        x: 13,
        y: 3,
        kind: 'altar',
        text: `${spec.name}的祭坛上，${spec.altarName}出现了！`,
        caughtText: `祭坛已经安静下来，${spec.altarName}的力量已经与你同在。`,
        requireFlag: spec.bossFlag,
        blockedMessage: `祭坛被强大的封印笼罩。先击败${spec.bossName}。`,
        staticSpeciesId: spec.altarSpeciesId,
        staticLevel: spec.altarLevel,
        setFlag: spec.altarFlag
      }
    ],
    npcs: [
      npc(spec.bossId, spec.bossName, 'rocket', 13, 6, spec.bossDialogue, {
        action: 'boss',
        trainerTitle: spec.bossTitle,
        enemyTeam: spec.bossTeam,
        postDefeatDialogue: spec.bossPostDefeatDialogue,
        setFlag: spec.bossFlag,
        finalBattle: spec.finalBattle
      }),
      npc(`${spec.id}-guide`, '探险队员', 'youngster', 15, 13, spec.guideDialogue, {
        action: 'hint'
      })
    ],
    portals: [portal(13, 15, spec.entryMap, spec.returnSpawn[0], spec.returnSpawn[1])],
    encounters: spec.encounters,
    wordPool: wordPoolForMap(spec.id),
    encounterChance: spec.encounterChance
  };
}

const BASE_MAPS = {
  pallet: palletTown(),
  centerPallet: pokemonCenter('centerPallet', '真新宝可梦中心', 'pallet', 4, 12),
  martPallet: mart('martPallet', '真新友好商店', 'pallet', 21, 12),
  lab: labBase(),
  route1: route1(),
  'route1-meadow': route1Meadow(),
  'route1-grove': route1Grove(),
  'route1-hill': route1Hill(),
  'route1-north': route1North(),
  viridian: viridianCity(),
  centerViridian: pokemonCenter('centerViridian', '常磐宝可梦中心', 'viridian', 4, 7),
  martViridian: mart('martViridian', '常磐友好商店', 'viridian', 20, 7),
  route2: route2(),
  'route2-grove': route2Grove(),
  forest: viridianForest(),
  'forest-deep': forestDeep(),
  'forest-north': forestNorth(),
  cave: cave(),
  'cave-depths-1': caveDepthsOne(),
  'cave-depths-2': caveDepthsTwo(),
  'cave-core': caveCore(),
  pewter: pewterCity(),
  centerPewter: pokemonCenter('centerPewter', '尼比宝可梦中心', 'pewter', 20, 6),
  martPewter: mart('martPewter', '尼比友好商店', 'pewter', 20, 11),
  gym: gym(),
  ...WORLD_ENTRY_MAPS,
  ...WORLD_GYM_MAPS
};

const DUNGEON_MAPS = Object.fromEntries(
  DUNGEON_SPECS
    .filter((spec) => !spec.id.startsWith('world-'))
    .map((spec) => [spec.id, dungeonCoreMap(spec)])
) as Record<DungeonMapId, WorldMapDefinition>;

const COMPILED_CHAPTER_MAPS_WITH_POOLS = Object.fromEntries(
  Object.entries(COMPILED_CHAPTER_MAPS).map(([id, map]) => [id, { ...map, wordPool: wordPoolForMap(id as MapId) }])
) as Partial<Record<MapId, WorldMapDefinition>>;

export const MAPS: Record<MapId, WorldMapDefinition> = {
  ...BASE_MAPS,
  ...COMPILED_CHAPTER_MAPS_WITH_POOLS,
  ...DUNGEON_MAPS
} as Record<MapId, WorldMapDefinition>;

for (const spec of DUNGEON_SPECS) {
  const entryMap = MAPS[spec.entryMap];
  if (!entryMap) continue;
  const mainline = CHAPTER_MAINLINES.find((entry) => entry.dungeonMapId === spec.id);
  const requireFlag = mainline?.leaderFlag;
  const blockedMessage = mainline
    ? `道馆馆主：先取得${mainline.gymBadgeLabel}，才能进入${mainline.dungeonName}。`
    : undefined;
  entryMap.props.push({
    x: spec.entryCave[0],
    y: spec.entryCave[1],
    kind: 'cave',
    text: `前往${spec.name}`,
    requireFlag,
    blockedMessage
  });
  entryMap.portals.push(
    portal(spec.entryPortal[0], spec.entryPortal[1], spec.id, 13, 14, requireFlag, blockedMessage)
  );
  const dungeonMap = MAPS[spec.id];
  if (dungeonMap && !dungeonMap.portals.some((entry) => entry.targetMap === spec.entryMap)) {
    const blockedTiles = new Set(['T', 'w', 'B', 'W', 'R', '#', 'S']);
    const occupied = new Set<string>();
    for (const entry of dungeonMap.npcs) occupied.add(`${entry.x},${entry.y}`);
    for (const entry of dungeonMap.props) occupied.add(`${entry.x},${entry.y}`);
    for (const entry of dungeonMap.portals) occupied.add(`${entry.x},${entry.y}`);
    const candidates: Array<[number, number]> = [];
    for (let y = 1; y < H - 1; y += 1) {
      for (let x = 1; x < W - 1; x += 1) {
        const tile = dungeonMap.terrain[y]?.[x];
        if (!tile || blockedTiles.has(tile) || occupied.has(`${x},${y}`)) continue;
        if (x === 13 && y === 14) continue;
        candidates.push([x, y]);
      }
    }
    candidates.sort((left, right) =>
      Math.abs(left[0] - 13) + Math.abs(left[1] - 14) - (Math.abs(right[0] - 13) + Math.abs(right[1] - 14))
    );
    const spot = candidates[0];
    if (spot) {
      dungeonMap.portals.push(
        portal(spot[0], spot[1], spec.entryMap, spec.returnSpawn[0], spec.returnSpawn[1])
      );
    }
  }
}

const CHAPTER_ONE_MAP_ORDER: MapId[] = [
  'pallet',
  'centerPallet',
  'martPallet',
  'lab',
  'route1',
  'route1-meadow',
  'route1-grove',
  'route1-hill',
  'route1-north',
  'viridian',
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
  'centerPewter',
  'martPewter',
  'gym'
];

export const MAP_ORDER: MapId[] = [
  ...CHAPTER_ONE_MAP_ORDER,
  ...CHAPTER_MAINLINES.flatMap((mainline) => mainline.mapIds),
  'pallet-cavern',
  'viridian-cavern',
  'pewter-mine'
];
