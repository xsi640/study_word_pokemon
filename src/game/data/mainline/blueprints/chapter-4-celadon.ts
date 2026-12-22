import {
  chapterMapIdsFor,
  type ChapterBlueprint,
  type ChapterMapSeed,
  type MainlineStoryNpc
} from '../schema';
import {
  baseTown,
  building,
  caveBase,
  fillRect,
  indoorBase,
  npc,
  portal
} from '../helpers';

const ids = chapterMapIdsFor('celadon', 'world-celadon');

const FLAG = {
  cityRocket: 'celadonRocketDefeated',
  route1Trainer: 'celadonRoute1TrainerDefeated',
  route2Rocket: 'celadonRoute2RocketDefeated',
  entryRocketeer: 'celadonEntryRocketeerDefeated',
  entryTablet: 'celadonEntryTabletRead',
  depthsRocketeer: 'celadonDepthsRocketeerDefeated',
  leader: 'celadonLeaderDefeated',
  boss: 'celadonDungeonBossDefeated',
  altar: 'celadonDungeonExeggutorCaught'
} as const;

const guideDialogue = [
  '星界向导：欢迎来到玉虹市，这里是关都闻名的彩虹花城。',
  '星界向导：玉虹道馆的莉佳馆主擅长草系宝可梦，花语与词义都需要细心积累。',
  '星界向导：城西的花径通向花影秘洞。先通过路上的试炼、读懂洞口石碑并调查深层，再回来挑战道馆吧。'
];

const gymGuideDialogue = [
  '道馆助手：莉佳馆主喜欢优雅而准确的回答。',
  '道馆助手：请先通过三位训练家的考验，并带回花影秘洞石碑的认可，再去挑战馆主。'
];

const cityTerrain = baseTown();
fillRect(cityTerrain, 12, 1, 2, 14, 'p');
fillRect(cityTerrain, 1, 12, 24, 1, 'p');
fillRect(cityTerrain, 3, 11, 20, 1, 'p');
fillRect(cityTerrain, 3, 6, 10, 1, 'p');
fillRect(cityTerrain, 14, 6, 10, 1, 'p');
fillRect(cityTerrain, 2, 13, 8, 2, 'G');
fillRect(cityTerrain, 16, 13, 7, 2, 'G');
fillRect(cityTerrain, 9, 7, 3, 3, 'f');
fillRect(cityTerrain, 10, 3, 2, 2, 'f');
fillRect(cityTerrain, 14, 3, 2, 2, 'f');
fillRect(cityTerrain, 21, 7, 3, 2, 'f');
const cityBuildings = [
  building(cityTerrain, 2, 2, 7, 4, '玉虹道馆', 'gym', 5, 5),
  building(cityTerrain, 17, 2, 7, 4, '玉虹宝可梦中心', 'center', 20, 5),
  building(cityTerrain, 15, 7, 6, 4, '玉虹友好商店', 'mart', 18, 10),
  building(cityTerrain, 2, 7, 7, 4, '花店小屋', 'house', 5, 10)
];

const cityMap: ChapterMapSeed = {
  id: ids.cityMapId,
  name: '玉虹市',
  subtitle: '彩虹花城 · 花香弥漫的商业都市',
  terrain: cityTerrain,
  buildings: cityBuildings,
  props: [
    {
      x: 10,
      y: 10,
      kind: 'sign',
      text: '玉虹市 · 花语长廊：西北是玉虹道馆，东北是宝可梦中心，东南是友好商店。'
    },
    { x: 11, y: 10, kind: 'rock' },
    { x: 9, y: 8, kind: 'flower' },
    { x: 14, y: 4, kind: 'flower' }
  ],
  npcs: [
    npc(`${ids.cityMapId}-guide`, '星界向导', 'girl', 14, 12, guideDialogue, { action: 'hint' }),
    npc(`${ids.cityMapId}-resident`, '花店老板娘', 'girl', 8, 12, [
      '花店老板娘：玉虹市的花坛从早春开到深秋，每一朵都有自己的名字。',
      '花店老板娘：道馆馆主莉佳每天都会来买一束花，她说花语和词义一样需要细细体会。'
    ], { action: 'hint' }),
    npc(`${ids.cityMapId}-gardener`, '老园丁', 'man', 16, 11, [
      '老园丁：城西花径最近不太平，有火箭队在打稀有花蜜的主意。',
      '老园丁：先帮花店赶走密探，再沿着花径一路向北，就能找到花影秘洞。'
    ], { action: 'hint' })
  ],
  portals: [portal(1, 12, ids.route1MapId, 12, 14)],
  encounters: [
    { speciesId: 'bulbasaur', minLevel: 18, maxLevel: 20, weight: 20 },
    { speciesId: 'caterpie', minLevel: 18, maxLevel: 19, weight: 30 },
    { speciesId: 'pidgey', minLevel: 18, maxLevel: 20, weight: 30 },
    { speciesId: 'rattata', minLevel: 18, maxLevel: 19, weight: 20 }
  ],
  encounterChance: 0.22
};

const gymTerrain = indoorBase('i');
fillRect(gymTerrain, 11, 2, 4, 11, 'p');
fillRect(gymTerrain, 8, 8, 10, 2, 'p');
fillRect(gymTerrain, 3, 3, 5, 2, 'f');
fillRect(gymTerrain, 18, 3, 5, 2, 'f');
fillRect(gymTerrain, 3, 11, 5, 2, 'f');
fillRect(gymTerrain, 18, 11, 5, 2, 'f');
gymTerrain[15][13] = 'D';

const gymMap: ChapterMapSeed = {
  id: ids.gymMapId,
  name: '玉虹道馆',
  subtitle: '草系道馆 · 馆主莉佳的花园',
  terrain: gymTerrain,
  props: [
    {
      x: 12,
      y: 2,
      kind: 'sign',
      text: '玉虹道馆 · 草系：先通过三位训练家的考验，再挑战馆主莉佳。'
    },
    { x: 4, y: 6, kind: 'rock' },
    { x: 21, y: 6, kind: 'rock' },
    { x: 13, y: 13, kind: 'lamp' }
  ],
  portals: [portal(13, 15, ids.cityMapId, 5, 6)],
  isIndoor: true
};

const route1Terrain = baseTown();
fillRect(route1Terrain, 12, 0, 2, 16, 'p');
fillRect(route1Terrain, 3, 4, 10, 2, 'p');
fillRect(route1Terrain, 13, 9, 10, 2, 'p');
fillRect(route1Terrain, 4, 7, 8, 3, 'G');
fillRect(route1Terrain, 15, 2, 8, 4, 'G');
fillRect(route1Terrain, 2, 11, 7, 3, 'G');
fillRect(route1Terrain, 16, 11, 8, 3, 'G');
fillRect(route1Terrain, 2, 2, 3, 2, 'T');
fillRect(route1Terrain, 7, 3, 4, 1, 'T');
fillRect(route1Terrain, 17, 7, 4, 2, 'T');
fillRect(route1Terrain, 4, 14, 6, 1, 'T');
fillRect(route1Terrain, 16, 14, 6, 1, 'T');
fillRect(route1Terrain, 4, 6, 4, 1, 'f');
fillRect(route1Terrain, 17, 6, 4, 1, 'f');
fillRect(route1Terrain, 8, 10, 4, 1, 'f');

const route1Map: ChapterMapSeed = {
  id: ids.route1MapId,
  name: '玉虹花径 · 园林步道',
  subtitle: '花架与草坪交错的南段花径',
  terrain: route1Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '玉虹花径 · 园林步道：北行通往芳香溪谷与花影秘洞入口。'
    },
    { x: 5, y: 8, kind: 'flower' },
    { x: 19, y: 3, kind: 'flower' },
    { x: 20, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route1MapId}-hint`, '花农阿伯', 'man', 9, 4, [
      '花农阿伯：园林步道的花草每天都要听单词才肯开花。',
      '花农阿伯：园艺学徒小葵就在前面，她只和通过玉虹市试炼的人切磋。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.cityMapId, 2, 12),
    portal(13, 15, ids.cityMapId, 3, 12),
    portal(12, 0, ids.route2MapId, 12, 14),
    portal(13, 0, ids.route2MapId, 13, 14)
  ],
  encounters: [
    { speciesId: 'pidgey', minLevel: 18, maxLevel: 19, weight: 20 },
    { speciesId: 'rattata', minLevel: 18, maxLevel: 19, weight: 15 },
    { speciesId: 'oddish', minLevel: 18, maxLevel: 20, weight: 25 },
    { speciesId: 'bellsprout', minLevel: 19, maxLevel: 20, weight: 20 },
    { speciesId: 'caterpie', minLevel: 18, maxLevel: 19, weight: 10 },
    { speciesId: 'meowth', minLevel: 19, maxLevel: 20, weight: 10 }
  ],
  encounterChance: 0.22
};

const route2Terrain = baseTown();
fillRect(route2Terrain, 2, 2, 8, 3, 'G');
fillRect(route2Terrain, 15, 2, 8, 2, 'G');
fillRect(route2Terrain, 2, 6, 6, 3, 'T');
fillRect(route2Terrain, 15, 8, 7, 2, 'T');
fillRect(route2Terrain, 2, 12, 8, 2, 'G');
fillRect(route2Terrain, 15, 11, 8, 3, 'G');
fillRect(route2Terrain, 12, 0, 2, 16, 'p');
fillRect(route2Terrain, 13, 5, 9, 2, 'p');
fillRect(route2Terrain, 4, 10, 9, 2, 'p');
fillRect(route2Terrain, 4, 9, 4, 1, 'f');
fillRect(route2Terrain, 17, 7, 4, 1, 'f');
fillRect(route2Terrain, 4, 14, 5, 1, 'f');
fillRect(route2Terrain, 10, 3, 2, 2, 'f');

const route2Map: ChapterMapSeed = {
  id: ids.route2MapId,
  name: '玉虹花径 · 芳香溪谷',
  subtitle: '通往花影秘洞的北段花径',
  terrain: route2Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '玉虹花径 · 芳香溪谷：前方是花影秘洞入口，请做好准备。'
    },
    { x: 8, y: 3, kind: 'flower' },
    { x: 18, y: 7, kind: 'flower' },
    { x: 19, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route2MapId}-hint`, '采花少女', 'girl', 8, 10, [
      '采花少女：溪谷里的花开得比南边更旺，野生宝可梦也更强。',
      '采花少女：火箭队采花贼守在东北边的路上，花影秘洞就在他身后。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route1MapId, 12, 1),
    portal(13, 15, ids.route1MapId, 13, 1),
    portal(12, 0, ids.dungeonEntryMapId, 12, 14, FLAG.route2Rocket, '火箭队采花贼挡住了通往花影秘洞的路，先击败他！'),
    portal(13, 0, ids.dungeonEntryMapId, 13, 14, FLAG.route2Rocket, '火箭队采花贼挡住了通往花影秘洞的路，先击败他！')
  ],
  encounters: [
    { speciesId: 'pidgey', minLevel: 19, maxLevel: 20, weight: 15 },
    { speciesId: 'rattata', minLevel: 19, maxLevel: 20, weight: 10 },
    { speciesId: 'oddish', minLevel: 19, maxLevel: 21, weight: 20 },
    { speciesId: 'bellsprout', minLevel: 19, maxLevel: 21, weight: 20 },
    { speciesId: 'gloom', minLevel: 20, maxLevel: 22, weight: 10 },
    { speciesId: 'weepinbell', minLevel: 21, maxLevel: 22, weight: 5 },
    { speciesId: 'zubat', minLevel: 19, maxLevel: 21, weight: 10 },
    { speciesId: 'meowth', minLevel: 20, maxLevel: 21, weight: 10 }
  ],
  encounterChance: 0.24
};

const entryTerrain = caveBase();
fillRect(entryTerrain, 3, 2, 20, 12, 'c');
fillRect(entryTerrain, 11, 13, 4, 3, 'c');
fillRect(entryTerrain, 11, 0, 4, 2, 'c');
fillRect(entryTerrain, 5, 4, 2, 4, 'R');
fillRect(entryTerrain, 18, 3, 2, 4, 'R');
fillRect(entryTerrain, 7, 10, 3, 2, 'R');
fillRect(entryTerrain, 17, 10, 3, 2, 'R');
fillRect(entryTerrain, 9, 3, 2, 2, 'f');
fillRect(entryTerrain, 15, 6, 3, 2, 'f');
fillRect(entryTerrain, 4, 12, 4, 1, 'f');
fillRect(entryTerrain, 19, 12, 3, 1, 'f');

const entryMap: ChapterMapSeed = {
  id: ids.dungeonEntryMapId,
  name: '花影秘洞 · 洞口',
  subtitle: '花香从石缝中缓缓渗出的洞窟前厅',
  terrain: entryTerrain,
  props: [
    {
      x: 13,
      y: 3,
      kind: 'rock',
      text: '花影秘洞石碑：只有通过花径试炼的勇者，才能唤醒通往深层的路。',
      requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket, FLAG.entryRocketeer],
      blockedMessage: '石碑上的花纹暗淡无光：先通过花径上的训练家与火箭队试炼。',
      setFlag: FLAG.entryTablet
    },
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 15, y: 12, kind: 'flower' }
  ],
  npcs: [
    npc(`${ids.dungeonEntryMapId}-guide`, '探险队员', 'youngster', 14, 13, [
      '探险队员：洞口的石碑记着花影秘洞的古老暗号。',
      '探险队员：先击败守在洞里的火箭队，再解读石碑才能进入深层。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route2MapId, 12, 1),
    portal(13, 15, ids.route2MapId, 13, 1),
    portal(12, 0, ids.dungeonDepthsMapId, 12, 14, FLAG.entryTablet, '洞顶的藤蔓封住了去路，先解读洞口的石碑。'),
    portal(13, 0, ids.dungeonDepthsMapId, 13, 14, FLAG.entryTablet, '洞顶的藤蔓封住了去路，先解读洞口的石碑。')
  ],
  encounters: [
    { speciesId: 'zubat', minLevel: 21, maxLevel: 23, weight: 25 },
    { speciesId: 'geodude', minLevel: 21, maxLevel: 23, weight: 15 },
    { speciesId: 'oddish', minLevel: 21, maxLevel: 23, weight: 20 },
    { speciesId: 'bellsprout', minLevel: 21, maxLevel: 23, weight: 15 },
    { speciesId: 'onix', minLevel: 22, maxLevel: 24, weight: 10 },
    { speciesId: 'paras', minLevel: 21, maxLevel: 22, weight: 10 },
    { speciesId: 'clefairy', minLevel: 22, maxLevel: 24, weight: 5 }
  ],
  encounterChance: 0.26
};

const depthsTerrain = caveBase();
fillRect(depthsTerrain, 3, 2, 20, 12, 'c');
fillRect(depthsTerrain, 11, 13, 4, 3, 'c');
fillRect(depthsTerrain, 11, 0, 4, 2, 'c');
fillRect(depthsTerrain, 5, 4, 3, 2, 'R');
fillRect(depthsTerrain, 18, 4, 3, 2, 'R');
fillRect(depthsTerrain, 5, 10, 3, 2, 'R');
fillRect(depthsTerrain, 18, 10, 3, 2, 'R');
fillRect(depthsTerrain, 7, 7, 2, 3, 'R');
fillRect(depthsTerrain, 16, 7, 2, 3, 'R');
fillRect(depthsTerrain, 9, 3, 2, 2, 'f');
fillRect(depthsTerrain, 15, 3, 2, 2, 'f');
fillRect(depthsTerrain, 9, 11, 2, 2, 'f');
fillRect(depthsTerrain, 15, 11, 2, 2, 'f');

const depthsMap: ChapterMapSeed = {
  id: ids.dungeonDepthsMapId,
  name: '花影秘洞 · 花影深层',
  subtitle: '岩壁间开满微光花朵的深层洞窟',
  terrain: depthsTerrain,
  props: [
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 4, y: 12, kind: 'flower' },
    { x: 21, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.dungeonDepthsMapId}-guide`, '探险队员', 'man', 14, 13, [
      '探险队员：深层岩壁上的微光花只在安静的时候开放。',
      '探险队员：火箭队掘花队长正在深处挖掘花蜜，小心他的宝可梦。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonEntryMapId, 12, 1),
    portal(13, 15, ids.dungeonEntryMapId, 13, 1),
    portal(12, 0, ids.dungeonMapId, 12, 14, FLAG.leader, '花影祭坛的封印尚未解除：先取得彩虹徽章，才能进入花影秘洞核心。'),
    portal(13, 0, ids.dungeonMapId, 13, 14, FLAG.leader, '花影祭坛的封印尚未解除：先取得彩虹徽章，才能进入花影秘洞核心。')
  ],
  encounters: [
    { speciesId: 'zubat', minLevel: 22, maxLevel: 24, weight: 15 },
    { speciesId: 'golbat', minLevel: 23, maxLevel: 25, weight: 5 },
    { speciesId: 'geodude', minLevel: 22, maxLevel: 24, weight: 15 },
    { speciesId: 'oddish', minLevel: 22, maxLevel: 24, weight: 20 },
    { speciesId: 'gloom', minLevel: 23, maxLevel: 25, weight: 15 },
    { speciesId: 'bellsprout', minLevel: 22, maxLevel: 24, weight: 15 },
    { speciesId: 'weepinbell', minLevel: 23, maxLevel: 25, weight: 10 },
    { speciesId: 'tangela', minLevel: 24, maxLevel: 25, weight: 5 }
  ],
  encounterChance: 0.27
};

const coreTerrain = caveBase();
fillRect(coreTerrain, 3, 1, 20, 13, 'c');
fillRect(coreTerrain, 11, 13, 4, 3, 'c');
fillRect(coreTerrain, 7, 4, 2, 2, 'R');
fillRect(coreTerrain, 17, 4, 2, 2, 'R');
fillRect(coreTerrain, 7, 8, 2, 2, 'R');
fillRect(coreTerrain, 17, 8, 2, 2, 'R');
fillRect(coreTerrain, 10, 3, 2, 2, 'f');
fillRect(coreTerrain, 15, 3, 2, 2, 'f');
fillRect(coreTerrain, 10, 10, 2, 2, 'f');
fillRect(coreTerrain, 15, 10, 2, 2, 'f');

const coreMap: ChapterMapSeed = {
  id: ids.dungeonMapId,
  name: '花影秘洞 · 花影祭坛',
  subtitle: '守关者与椰蛋树沉睡的花影祭坛',
  terrain: coreTerrain,
  props: [
    { x: 5, y: 2, kind: 'lamp' },
    { x: 20, y: 2, kind: 'lamp' },
    { x: 5, y: 12, kind: 'rock' },
    { x: 20, y: 12, kind: 'rock' },
    {
      x: 13,
      y: 3,
      kind: 'altar',
      text: '花影祭坛上，椰蛋树缓缓现身！',
      caughtText: '祭坛已经安静下来，椰蛋树的力量已经与你同在。',
      requireFlag: FLAG.boss,
      blockedMessage: '祭坛被强大的花影封印笼罩。先击败守关者·花岚。',
      staticSpeciesId: 'exeggutor',
      staticLevel: 34,
      setFlag: FLAG.altar
    }
  ],
  npcs: [
    npc('celadon-dungeon-boss', '守关者·花岚', 'rocket', 13, 6, [
      '守关者·花岚：石缝里的每一株花，都记得一个单词。',
      '守关者·花岚：看看你能不能从花影中找出正确答案！'
    ], {
      action: 'boss',
      trainerTitle: '花影秘洞 · 守关 Boss',
      enemyTeam: [
        { speciesId: 'vileplume', level: 23 },
        { speciesId: 'victreebel', level: 24 },
        { speciesId: 'venusaur', level: 25 }
      ],
      postDefeatDialogue: [
        '守关者·花岚：花瓣落下了。祭坛封印已解，去迎接椰蛋树吧。'
      ],
      setFlag: FLAG.boss
    }),
    npc(`${ids.dungeonMapId}-guide`, '探险队员', 'youngster', 15, 13, [
      '探险队员：花影深处的植物依靠洞顶微光生长。',
      '探险队员：霸王花、大食花和蔓藤怪常藏在花影后面，小心答题。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonDepthsMapId, 12, 1),
    portal(13, 15, ids.dungeonDepthsMapId, 13, 1)
  ],
  encounters: [
    { speciesId: 'bulbasaur', minLevel: 23, maxLevel: 25, weight: 14 },
    { speciesId: 'oddish', minLevel: 23, maxLevel: 25, weight: 16 },
    { speciesId: 'bellsprout', minLevel: 23, maxLevel: 25, weight: 16 },
    { speciesId: 'weepinbell', minLevel: 24, maxLevel: 26, weight: 16 },
    { speciesId: 'vileplume', minLevel: 25, maxLevel: 27, weight: 12 },
    { speciesId: 'victreebel', minLevel: 25, maxLevel: 27, weight: 10 },
    { speciesId: 'tangela', minLevel: 24, maxLevel: 26, weight: 6 },
    { speciesId: 'clefairy', minLevel: 24, maxLevel: 26, weight: 4 },
    { speciesId: 'chansey', minLevel: 25, maxLevel: 27, weight: 3 },
    { speciesId: 'dratini', minLevel: 25, maxLevel: 27, weight: 3 }
  ],
  encounterChance: 0.29
};

const storyNpcs: MainlineStoryNpc[] = [
  {
    id: 'celadon-route1-trainer',
    name: '园艺学徒小葵',
    sprite: 'girl',
    trainerTitle: '玉虹花径 · 园艺学徒',
    mapId: ids.route1MapId,
    x: 6,
    y: 4,
    dialogue: [
      '园艺学徒小葵：这片园林步道是我和师父一起打理的花园。',
      '园艺学徒小葵：想继续北行，先来接我的花语单词挑战吧！'
    ],
    postDefeatDialogue: [
      '园艺学徒小葵：你的回答像刚浇过水的花一样精神！',
      '园艺学徒小葵：前面还有火箭队在打花田的主意，小心点。'
    ],
    team: [
      { speciesId: 'bellsprout', level: 20 },
      { speciesId: 'oddish', level: 21 }
    ],
    flag: FLAG.route1Trainer,
    action: 'trainer',
    requireFlag: FLAG.cityRocket,
    blockedDialogue: [
      '园艺学徒小葵：先帮我们赶走玉虹市花店里的火箭队密探，我才能安心和你切磋。'
    ]
  },
  {
    id: 'celadon-route2-rocket',
    name: '火箭队采花贼',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 采花贼',
    mapId: ids.route2MapId,
    x: 17,
    y: 5,
    dialogue: [
      '火箭队采花贼：这片溪谷的稀有花蜜归火箭队了！',
      '火箭队采花贼：哼，园艺学徒的推荐也没用，先打赢我再说！'
    ],
    postDefeatDialogue: [
      '火箭队采花贼：可恶，花蜜全洒了……',
      '火箭队采花贼：洞口还有我们的人守着，你别得意！'
    ],
    team: [
      { speciesId: 'ekans', level: 21 },
      { speciesId: 'koffing', level: 22 }
    ],
    flag: FLAG.route2Rocket,
    action: 'rocket',
    requireFlag: FLAG.route1Trainer,
    blockedDialogue: [
      '火箭队采花贼：园艺学徒还没认可你？那就别想从我这里过去！'
    ]
  },
  {
    id: 'celadon-entry-rocket',
    name: '火箭队守门人',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 洞口守门人',
    mapId: ids.dungeonEntryMapId,
    x: 12,
    y: 9,
    dialogue: [
      '火箭队守门人：石碑的秘密属于火箭队，闲人免进！',
      '火箭队守门人：想靠近石碑？先问过我的宝可梦！'
    ],
    postDefeatDialogue: [
      '火箭队守门人：怎么可能……石碑的暗号被你看穿了？',
      '火箭队守门人：深层还有人等着你呢！'
    ],
    team: [
      { speciesId: 'zubat', level: 22 },
      { speciesId: 'gloom', level: 23 }
    ],
    flag: FLAG.entryRocketeer,
    action: 'rocket',
    requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket],
    blockedDialogue: [
      '火箭队守门人：没有花径训练家和采花贼的“通关证明”，我可不会让你靠近石碑！'
    ]
  },
  {
    id: 'celadon-depths-rocket',
    name: '火箭队掘花队长',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 掘花队长',
    mapId: ids.dungeonDepthsMapId,
    x: 10,
    y: 6,
    dialogue: [
      '火箭队掘花队长：深层的花蜜能量浓得能卖大价钱！',
      '火箭队掘花队长：你居然能读懂洞口石碑？那就更不能放你过去了！'
    ],
    postDefeatDialogue: [
      '火箭队掘花队长：我的铲子都答断了……',
      '火箭队掘花队长：核心的花影封印会把你永远困在这里！'
    ],
    team: [
      { speciesId: 'weepinbell', level: 23 },
      { speciesId: 'arbok', level: 24 }
    ],
    flag: FLAG.depthsRocketeer,
    action: 'rocket',
    requireFlag: FLAG.entryTablet,
    blockedDialogue: [
      '火箭队掘花队长：石碑的暗号还没解开？先去读懂洞口石碑再来送死！'
    ]
  }
];

const trainerFlags = [
  'celadonGymTrainer1Defeated',
  'celadonGymTrainer2Defeated',
  'celadonGymTrainer3Defeated'
];

export const chapter4Blueprint: ChapterBlueprint = {
  mainline: {
    chapterId: 'chapter-4-celadon',
    worldId: 'world-celadon',
    slug: 'celadon',
    order: 4,
    cityMapId: ids.cityMapId,
    gymMapId: ids.gymMapId,
    dungeonMapId: ids.dungeonMapId,
    cityName: '玉虹市',
    citySubtitle: '四年级下册 · 彩虹花城与园林步道',
    gymTitle: '玉虹道馆',
    gymSubtitle: '草系道馆 · 馆主莉佳的花园',
    gymBadgeLabel: '彩虹徽章',
    signText: '玉虹市 · 花语长廊',
    guideDialogue,
    gymGuideDialogue,
    dungeonName: '玉虹花影秘洞',
    dungeonBossName: '守关者·花岚',
    dungeonBossTitle: '花影秘洞 · 守关 Boss',
    bossFlag: FLAG.boss,
    altarName: '椰蛋树',
    altarFlag: FLAG.altar,
    leaderFlag: FLAG.leader,
    requiredBadges: ['thunder'],
    trainerFlags,
    trainers: [
      {
        id: 'celadon-gym-trainer-1',
        name: '园艺少女小蕾',
        sprite: 'girl',
        trainerTitle: '玉虹道馆 · 园艺少女',
        x: 8,
        y: 10,
        dialogue: [
          '园艺少女小蕾：花朵会记住每一个说对的单词。',
          '园艺少女小蕾：来闻闻草系的挑战吧！'
        ],
        postDefeatDialogue: ['园艺少女小蕾：你的记忆像花蜜一样甜！'],
        team: [{ speciesId: 'bellsprout', level: 21 }],
        flag: trainerFlags[0]
      },
      {
        id: 'celadon-gym-trainer-2',
        name: '园丁阿叶',
        sprite: 'man',
        trainerTitle: '玉虹道馆 · 园丁',
        x: 18,
        y: 10,
        dialogue: [
          '园丁阿叶：修剪枝叶需要耐心，背单词也一样。',
          '园丁阿叶：来试试你的词义功底！'
        ],
        postDefeatDialogue: ['园丁阿叶：很好，你的基础很扎实。'],
        team: [
          { speciesId: 'oddish', level: 22 },
          { speciesId: 'weepinbell', level: 23 }
        ],
        flag: trainerFlags[1]
      },
      {
        id: 'celadon-gym-trainer-3',
        name: '花店学徒小香',
        sprite: 'youngster',
        trainerTitle: '玉虹道馆 · 花店学徒',
        x: 13,
        y: 12,
        dialogue: [
          '花店学徒小香：想见莉佳馆主？先过我这关！',
          '花店学徒小香：答不出来的话，花香会笑话你哦。'
        ],
        postDefeatDialogue: ['花店学徒小香：莉佳馆主就在正前方，去吧！'],
        team: [{ speciesId: 'tangela', level: 24 }],
        flag: trainerFlags[2]
      }
    ],
    leader: {
      id: 'celadon-leader-erika',
      name: '莉佳',
      sprite: 'girl',
      trainerTitle: '玉虹道馆馆主 · 莉佳',
      dialogue: [
        '莉佳：我是玉虹道馆的馆主莉佳。',
        '莉佳：草系宝可梦与词义一样，需要细心体会。'
      ],
      postDefeatDialogue: [
        '莉佳：你的回答如此优雅，这枚彩虹徽章属于你。',
        '莉佳：花影秘洞核心的封印已经认可你了，愿花香伴你前行。'
      ],
      team: [
        { speciesId: 'victreebel', level: 24 },
        { speciesId: 'tangela', level: 25 },
        { speciesId: 'vileplume', level: 27 }
      ],
      flag: FLAG.leader,
      badgeId: 'rainbow',
      rewardCoins: 2200,
      blockedDialogue: [
        '莉佳：请先取得橙色徽章，战胜道馆里的三位训练家，并带回花影秘洞的认可，再来与我一战。'
      ]
    },
    leaderRequireFlags: [FLAG.entryTablet, FLAG.depthsRocketeer],
    storyNpc: {
      id: 'celadon-rocket',
      name: '火箭队花店密探',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 花店密探',
      x: 18,
      y: 12,
      dialogue: [
        '火箭队花店密探：我们在花店里发现了稀有单词能量。',
        '火箭队花店密探：园艺学徒的推荐？哼，先过我这关！'
      ],
      postDefeatDialogue: [
        '火箭队花店密探：可恶，计划暴露了……',
        '火箭队花店密探：花径上的伙伴会替我拦住你的！'
      ],
      team: [
        { speciesId: 'arbok', level: 22 },
        { speciesId: 'weezing', level: 23 }
      ],
      flag: FLAG.cityRocket,
      action: 'rocket'
    },
    storyNpcs
  },
  maps: [
    cityMap,
    gymMap,
    route1Map,
    route2Map,
    entryMap,
    depthsMap,
    coreMap
  ],
  mapModules: {
    [ids.cityMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [ids.gymMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [ids.route1MapId]: [1, 2, 3],
    [ids.route2MapId]: [4, 5, 6],
    [ids.dungeonEntryMapId]: [6, 7, 8],
    [ids.dungeonDepthsMapId]: [8, 9, 10],
    [ids.dungeonMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  locations: [
    '玉虹市',
    '玉虹宝可梦中心',
    '玉虹友好商店',
    '玉虹花径 · 园林步道',
    '玉虹花径 · 芳香溪谷',
    '花影秘洞 · 洞口',
    '花影秘洞 · 花影深层',
    '花影秘洞 · 花影祭坛',
    '玉虹道馆'
  ],
  note: '第 4 章「玉虹篇」完整可玩蓝图：玉虹市（含宝可梦中心、友好商店、玉虹道馆）、玉虹花径两段步道与花影秘洞三层（洞口/深层/祭坛）。主线流程为城市火箭队密探 → 花径训练家与采花贼 → 洞口火箭队守门人与石碑 → 深层掘花队长 → 玉虹道馆三训练家与馆主莉佳 → 秘洞核心守关者·花岚 → 椰蛋树祭坛；遭遇、道具与提示 NPC 均按第一章标准配置，物种均取自现有图鉴，无新增词表或音频。'
};
