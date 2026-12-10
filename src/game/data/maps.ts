import type {
  BuildingDefinition,
  MapId,
  NpcDefinition,
  PortalDefinition,
  WorldMapDefinition
} from '../types';
import { idsForModules } from './vocabulary';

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
    building(terrain, 18, 2, 6, 4, '主角的家', 'house', 20, 5)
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
      { x: 3, y: 10, kind: 'flower' },
      { x: 22, y: 10, kind: 'flower' }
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
      portal(5, 5, 'lab', 13, 14)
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
      portal(12, 0, 'viridian', 12, 14, 'rivalDefeated', '小茂还站在路中央，先和他完成单词对战！'),
      portal(13, 0, 'viridian', 13, 14, 'rivalDefeated', '小茂还站在路中央，先和他完成单词对战！')
    ],
    encounters: [
      { speciesId: 'rattata', minLevel: 3, maxLevel: 5, weight: 55 },
      { speciesId: 'pidgey', minLevel: 3, maxLevel: 5, weight: 45 }
    ],
    wordPool: idsForModules(3, '上', [1]),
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
      npc('viridian-shop', '店员', 'shopkeeper', 20, 7, [
        '店员：欢迎光临友好商店！',
        '店员：精灵球 100 金币，伤药 40 金币。'
      ], { action: 'shop' }),
      npc('viridian-rocket', '火箭队小兵', 'rocket', 7, 10, [
        '火箭队小兵：嘿嘿，这张单词图鉴页归我们火箭队了！',
        '火箭队小兵：想拿回去？先赢过我的阿柏蛇！'
      ], {
        action: 'rocket',
        trainerTitle: '火箭队',
        enemyTeam: [{ speciesId: 'ekans', level: 6 }],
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
      portal(12, 15, 'route1', 12, 1),
      portal(13, 15, 'route1', 13, 1),
      portal(12, 0, 'route2', 12, 14, 'rocketViridianDefeated', '火箭队小兵堵住了北边的路！'),
      portal(13, 0, 'route2', 13, 14, 'rocketViridianDefeated', '火箭队小兵堵住了北边的路！'),
      portal(4, 6, 'centerViridian', 13, 14)
    ],
    encounters: [],
    wordPool: idsForModules(3, '上', [2]),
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
      portal(12, 0, 'forest', 13, 14, 'route2GuardDefeated', '捕虫少年阿武守在森林入口，先和他对话并完成对战。'),
      portal(13, 0, 'forest', 13, 14, 'route2GuardDefeated', '捕虫少年阿武守在森林入口，先和他对话并完成对战。'),
      portal(21, 7, 'cave', 13, 14)
    ],
    encounters: [
      { speciesId: 'rattata', minLevel: 4, maxLevel: 7, weight: 35 },
      { speciesId: 'pidgey', minLevel: 4, maxLevel: 7, weight: 35 },
      { speciesId: 'caterpie', minLevel: 4, maxLevel: 6, weight: 30 }
    ],
    wordPool: idsForModules(3, '上', [3]),
    encounterChance: 0.2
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
      portal(13, 15, 'route2', 12, 1),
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
      { speciesId: 'caterpie', minLevel: 5, maxLevel: 8, weight: 40 },
      { speciesId: 'pidgey', minLevel: 5, maxLevel: 8, weight: 35 },
      { speciesId: 'pikachu', minLevel: 7, maxLevel: 9, weight: 25, requireFlag: 'forestRocketDefeated' }
    ],
    wordPool: idsForModules(3, '上', [5]),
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
      { x: 13, y: 12, kind: 'lamp' }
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
        '考古学家：清掉火箭队后调查石板，小刚才会接受你的挑战。'
      ], { action: 'hint' })
    ],
    portals: [portal(13, 15, 'route2', 21, 8)],
    encounters: [
      { speciesId: 'zubat', minLevel: 6, maxLevel: 9, weight: 60 },
      { speciesId: 'geodude', minLevel: 6, maxLevel: 9, weight: 40 }
    ],
    wordPool: idsForModules(3, '上', [4]),
    encounterChance: 0.26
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
    building(terrain, 9, 10, 8, 4, '尼比博物馆', 'museum', 13, 13)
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
      portal(12, 15, 'forest', 13, 1),
      portal(13, 15, 'forest', 13, 1),
      portal(5, 5, 'gym', 13, 14, 'caveTabletRead', '道馆守卫：先去月见山洞窟调查单词石板，再来挑战小刚。'),
      portal(20, 5, 'centerPewter', 13, 14)
    ],
    encounters: [],
    wordPool: idsForModules(3, '上', [6, 7, 8]),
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
    wordPool: idsForModules(3, '上', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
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
    wordPool: id === 'centerPewter' ? idsForModules(3, '上', [9, 10]) : [],
    encounterChance: 0,
    isIndoor: true
  };
}

function labBase(): WorldMapDefinition {
  return lab();
}

export const MAPS: Record<MapId, WorldMapDefinition> = {
  pallet: palletTown(),
  lab: labBase(),
  route1: route1(),
  viridian: viridianCity(),
  centerViridian: pokemonCenter('centerViridian', '常磐宝可梦中心', 'viridian', 4, 7),
  route2: route2(),
  forest: viridianForest(),
  cave: cave(),
  pewter: pewterCity(),
  centerPewter: pokemonCenter('centerPewter', '尼比宝可梦中心', 'pewter', 20, 6),
  gym: gym()
};

export const MAP_ORDER: MapId[] = [
  'pallet',
  'lab',
  'route1',
  'viridian',
  'centerViridian',
  'route2',
  'cave',
  'forest',
  'pewter',
  'centerPewter',
  'gym'
];
