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

const ids = chapterMapIdsFor('indigo', 'world-indigo');

const FLAG = {
  cityRocket: 'indigoRocketDefeated',
  route1Trainer: 'indigoRoute1TrainerDefeated',
  route2Rocket: 'indigoRoute2RocketDefeated',
  entryRocketeer: 'indigoEntryRocketeerDefeated',
  entryTablet: 'indigoEntryTabletRead',
  depthsRocketeer: 'indigoDepthsRocketeerDefeated',
  leader: 'indigoLeaderDefeated',
  boss: 'indigoDungeonBossDefeated',
  altar: 'indigoDungeonArticunoCaught'
} as const;

const guideDialogue = [
  '星界向导：欢迎来到石英高原，强风从雪山吹过冠军之路的起点。',
  '星界向导：石英道馆的馆主坂木擅长地面系宝可梦，想挑战他得先拿到赤红徽章并战胜馆内三位训练家。',
  '星界向导：高原西侧的山道通向极寒冰窟。先处理掉高原上的火箭队，再去冰窟深处看看吧。'
];

const gymGuideDialogue = [
  '道馆助手：坂木馆主在石英道馆最深处等你。',
  '道馆助手：先战胜三位训练家，并带回极寒冰窟深层的调查结果，再挑战馆主吧。'
];

const cityTerrain = baseTown();
fillRect(cityTerrain, 9, 7, 3, 3, 'f');
fillRect(cityTerrain, 14, 3, 2, 2, 'f');
fillRect(cityTerrain, 21, 7, 3, 2, 'f');
fillRect(cityTerrain, 2, 13, 8, 2, 'G');
fillRect(cityTerrain, 16, 13, 7, 2, 'G');
fillRect(cityTerrain, 12, 1, 2, 14, 'p');
fillRect(cityTerrain, 1, 12, 24, 1, 'p');
fillRect(cityTerrain, 3, 11, 20, 1, 'p');
fillRect(cityTerrain, 3, 6, 10, 1, 'p');
fillRect(cityTerrain, 14, 6, 10, 1, 'p');
const cityBuildings = [
  building(cityTerrain, 2, 2, 7, 4, '石英道馆', 'gym', 5, 5),
  building(cityTerrain, 17, 2, 7, 4, '石英宝可梦中心', 'center', 20, 5),
  building(cityTerrain, 15, 7, 6, 4, '石英友好商店', 'mart', 18, 10),
  building(cityTerrain, 2, 7, 7, 4, '高原驿站', 'house', 5, 10)
];

const cityMap: ChapterMapSeed = {
  id: ids.cityMapId,
  name: '石英高原',
  subtitle: '六年级上册 · 强风掠过的高原圣域',
  terrain: cityTerrain,
  buildings: cityBuildings,
  props: [
    {
      x: 10,
      y: 10,
      kind: 'sign',
      text: '石英高原 · 冠军之路起点：西北是石英道馆，东北是宝可梦中心，东南是友好商店。'
    },
    { x: 11, y: 9, kind: 'flower' },
    { x: 15, y: 4, kind: 'flower' },
    { x: 22, y: 8, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.cityMapId}-guide`, '星界向导', 'girl', 14, 12, guideDialogue, { action: 'hint' }),
    npc(`${ids.cityMapId}-resident`, '高原旅人', 'man', 8, 12, [
      '高原旅人：石英高原的风很大，但站在这里能看到冠军之路的尽头。',
      '高原旅人：坂木馆主的地面系宝可梦又稳又沉，答题时可别慌了阵脚。'
    ], { action: 'hint' }),
    npc(`${ids.cityMapId}-sailor`, '气象观测员', 'man', 16, 11, [
      '气象观测员：极寒冰窟附近的气温突然降得厉害，恐怕又是火箭队在捣乱。',
      '气象观测员：去高原西侧的山道看看吧。'
    ], { action: 'hint' })
  ],
  portals: [portal(1, 12, ids.route1MapId, 12, 14)],
  encounters: [
    { speciesId: 'sandshrew', minLevel: 30, maxLevel: 32, weight: 20 },
    { speciesId: 'geodude', minLevel: 30, maxLevel: 32, weight: 20 },
    { speciesId: 'diglett', minLevel: 30, maxLevel: 32, weight: 20 },
    { speciesId: 'pidgey', minLevel: 30, maxLevel: 32, weight: 15 },
    { speciesId: 'spearow', minLevel: 30, maxLevel: 32, weight: 15 },
    { speciesId: 'onix', minLevel: 31, maxLevel: 33, weight: 10 }
  ],
  encounterChance: 0.24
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
  name: '石英道馆',
  subtitle: '地面系道馆 · 馆主坂木的高原擂台',
  terrain: gymTerrain,
  props: [
    {
      x: 12,
      y: 2,
      kind: 'sign',
      text: '石英道馆 · 地面系：先通过三位训练家的考验，再挑战馆主坂木。'
    },
    { x: 4, y: 6, kind: 'lamp' },
    { x: 21, y: 6, kind: 'lamp' },
    { x: 13, y: 13, kind: 'lamp' }
  ],
  portals: [portal(13, 15, ids.cityMapId, 5, 6)],
  isIndoor: true
};

const route1Terrain = baseTown();
fillRect(route1Terrain, 2, 2, 8, 3, 'G');
fillRect(route1Terrain, 15, 2, 8, 3, 'G');
fillRect(route1Terrain, 2, 7, 8, 3, 'G');
fillRect(route1Terrain, 15, 7, 8, 3, 'G');
fillRect(route1Terrain, 4, 11, 6, 2, 'f');
fillRect(route1Terrain, 16, 11, 6, 2, 'f');
fillRect(route1Terrain, 2, 1, 4, 1, 'T');
fillRect(route1Terrain, 18, 5, 5, 1, 'T');
fillRect(route1Terrain, 4, 14, 6, 1, 'T');
fillRect(route1Terrain, 12, 0, 2, 16, 'p');
fillRect(route1Terrain, 3, 4, 10, 2, 'p');
fillRect(route1Terrain, 13, 9, 10, 2, 'p');

const route1Map: ChapterMapSeed = {
  id: ids.route1MapId,
  name: '石英高原山道 · 南段',
  subtitle: '强劲高原风吹拂的南段山路',
  terrain: route1Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '石英高原山道：北行通往极寒冰窟入口，地面系宝可梦出没频繁。'
    },
    { x: 5, y: 8, kind: 'flower' },
    { x: 19, y: 3, kind: 'flower' },
    { x: 20, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route1MapId}-hint`, '高原少年', 'youngster', 9, 4, [
      '高原少年：山道上的砾石很滑，地面系宝可梦就爱藏在里面。',
      '高原少年：山道守护者小岩只和赶走高原火箭队的人切磋。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.cityMapId, 1, 12),
    portal(13, 15, ids.cityMapId, 1, 12),
    portal(12, 0, ids.route2MapId, 12, 14),
    portal(13, 0, ids.route2MapId, 13, 14)
  ],
  encounters: [
    { speciesId: 'sandshrew', minLevel: 31, maxLevel: 33, weight: 20 },
    { speciesId: 'diglett', minLevel: 31, maxLevel: 33, weight: 20 },
    { speciesId: 'geodude', minLevel: 31, maxLevel: 33, weight: 20 },
    { speciesId: 'mankey', minLevel: 31, maxLevel: 33, weight: 10 },
    { speciesId: 'spearow', minLevel: 31, maxLevel: 33, weight: 10 },
    { speciesId: 'growlithe', minLevel: 32, maxLevel: 34, weight: 10 },
    { speciesId: 'rhyhorn', minLevel: 32, maxLevel: 34, weight: 10 }
  ],
  encounterChance: 0.25
};

const route2Terrain = baseTown();
fillRect(route2Terrain, 2, 2, 8, 3, 'G');
fillRect(route2Terrain, 15, 2, 8, 3, 'G');
fillRect(route2Terrain, 2, 7, 7, 3, 'G');
fillRect(route2Terrain, 16, 7, 7, 3, 'G');
fillRect(route2Terrain, 4, 11, 7, 2, 'f');
fillRect(route2Terrain, 15, 11, 7, 2, 'f');
fillRect(route2Terrain, 2, 5, 4, 1, 'T');
fillRect(route2Terrain, 18, 5, 5, 1, 'T');
fillRect(route2Terrain, 4, 14, 5, 1, 'T');
fillRect(route2Terrain, 17, 14, 5, 1, 'T');
fillRect(route2Terrain, 12, 0, 2, 16, 'p');
fillRect(route2Terrain, 3, 4, 10, 2, 'p');
fillRect(route2Terrain, 13, 9, 10, 2, 'p');

const route2Map: ChapterMapSeed = {
  id: ids.route2MapId,
  name: '石英高原山道 · 风蚀坡',
  subtitle: '寒风与碎石交错的北段高原坡道',
  terrain: route2Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '石英高原山道 · 风蚀坡：前方是极寒冰窟入口，请做好准备。'
    },
    { x: 8, y: 3, kind: 'flower' },
    { x: 18, y: 8, kind: 'flower' },
    { x: 19, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route2MapId}-hint`, '登山少女', 'girl', 8, 10, [
      '登山少女：风蚀坡上风大得能把题纸吹走，地面和岩石宝可梦也变得更硬朗。',
      '登山少女：火箭队巡逻兵守在东北边，冰窟入口就在他身后。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route1MapId, 12, 1),
    portal(13, 15, ids.route1MapId, 13, 1),
    portal(12, 0, ids.dungeonEntryMapId, 12, 14, FLAG.route2Rocket, '火箭队巡逻兵挡住了通往极寒冰窟的路，先击败他！'),
    portal(13, 0, ids.dungeonEntryMapId, 13, 14, FLAG.route2Rocket, '火箭队巡逻兵挡住了通往极寒冰窟的路，先击败他！')
  ],
  encounters: [
    { speciesId: 'sandshrew', minLevel: 32, maxLevel: 34, weight: 15 },
    { speciesId: 'diglett', minLevel: 32, maxLevel: 34, weight: 15 },
    { speciesId: 'dugtrio', minLevel: 33, maxLevel: 35, weight: 15 },
    { speciesId: 'geodude', minLevel: 32, maxLevel: 34, weight: 15 },
    { speciesId: 'graveler', minLevel: 33, maxLevel: 35, weight: 15 },
    { speciesId: 'onix', minLevel: 33, maxLevel: 35, weight: 10 },
    { speciesId: 'rhyhorn', minLevel: 34, maxLevel: 36, weight: 10 },
    { speciesId: 'growlithe', minLevel: 33, maxLevel: 35, weight: 5 }
  ],
  encounterChance: 0.26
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
  name: '极寒冰窟 · 入口',
  subtitle: '冰凌与风雪呼啸的冰窟前厅',
  terrain: entryTerrain,
  props: [
    {
      x: 13,
      y: 3,
      kind: 'rock',
      text: '极寒冰窟石碑：只有通过高原山道试炼的勇者，才能唤醒通往冰窟深层的道路。',
      requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket, FLAG.entryRocketeer],
      blockedMessage: '石碑上的冰纹黯淡无光：先通过高原山道的训练家与火箭队试炼。',
      setFlag: FLAG.entryTablet
    },
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 15, y: 12, kind: 'flower' }
  ],
  npcs: [
    npc(`${ids.dungeonEntryMapId}-guide`, '登山向导', 'youngster', 14, 13, [
      '登山向导：冰窟入口的石碑记着极寒冰窟的古老暗号。',
      '登山向导：先击败守在冰窟里的火箭队，再解读石碑才能进入深层。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route2MapId, 12, 1),
    portal(13, 15, ids.route2MapId, 13, 1),
    portal(12, 0, ids.dungeonDepthsMapId, 12, 14, FLAG.entryTablet, '冰壁封住了去路，先解读入口石碑。'),
    portal(13, 0, ids.dungeonDepthsMapId, 13, 14, FLAG.entryTablet, '冰壁封住了去路，先解读入口石碑。')
  ],
  encounters: [
    { speciesId: 'geodude', minLevel: 32, maxLevel: 34, weight: 15 },
    { speciesId: 'onix', minLevel: 33, maxLevel: 35, weight: 15 },
    { speciesId: 'sandshrew', minLevel: 32, maxLevel: 34, weight: 15 },
    { speciesId: 'seel', minLevel: 33, maxLevel: 35, weight: 15 },
    { speciesId: 'dewgong', minLevel: 34, maxLevel: 36, weight: 15 },
    { speciesId: 'cloyster', minLevel: 34, maxLevel: 36, weight: 10 },
    { speciesId: 'lapras', minLevel: 35, maxLevel: 37, weight: 10 },
    { speciesId: 'jynx', minLevel: 35, maxLevel: 37, weight: 5 }
  ],
  encounterChance: 0.28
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
  name: '极寒冰窟 · 霜晶深层',
  subtitle: '冰晶折射出幽蓝星光的深层冰窟',
  terrain: depthsTerrain,
  props: [
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 4, y: 12, kind: 'flower' },
    { x: 21, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.dungeonDepthsMapId}-guide`, '冰窟研究员', 'man', 14, 13, [
      '冰窟研究员：深层的冰晶能映出每个单词的拼写。',
      '冰窟研究员：火箭队霜穹队长正在深处收集寒冰能量，小心他的宝可梦。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonEntryMapId, 12, 1),
    portal(13, 15, ids.dungeonEntryMapId, 13, 1),
    portal(12, 0, ids.dungeonMapId, 12, 14, FLAG.leader, '冰封祭坛的封印尚未解除：先取得深红徽章，才能进入极寒冰窟核心。'),
    portal(13, 0, ids.dungeonMapId, 13, 14, FLAG.leader, '冰封祭坛的封印尚未解除：先取得深红徽章，才能进入极寒冰窟核心。')
  ],
  encounters: [
    { speciesId: 'seel', minLevel: 33, maxLevel: 35, weight: 15 },
    { speciesId: 'dewgong', minLevel: 34, maxLevel: 36, weight: 15 },
    { speciesId: 'slowbro', minLevel: 34, maxLevel: 36, weight: 10 },
    { speciesId: 'cloyster', minLevel: 35, maxLevel: 37, weight: 15 },
    { speciesId: 'lapras', minLevel: 35, maxLevel: 37, weight: 10 },
    { speciesId: 'gyarados', minLevel: 35, maxLevel: 37, weight: 10 },
    { speciesId: 'jynx', minLevel: 35, maxLevel: 37, weight: 10 },
    { speciesId: 'squirtle', minLevel: 33, maxLevel: 35, weight: 5 },
    { speciesId: 'dragonair', minLevel: 36, maxLevel: 38, weight: 5 },
    { speciesId: 'seadra', minLevel: 35, maxLevel: 37, weight: 5 }
  ],
  encounterChance: 0.29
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
  name: '极寒冰窟 · 冰封祭坛',
  subtitle: '守关者与急冻鸟沉睡的冰封祭坛',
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
      text: '冰封祭坛上，急冻鸟展开冰晶般的双翼现身！',
      caughtText: '祭坛已经安静下来，急冻鸟的力量已经与你同在。',
      requireFlag: FLAG.boss,
      blockedMessage: '祭坛被强大的冰纹封印笼罩。先击败守关者·霜穹。',
      staticSpeciesId: 'articuno',
      staticLevel: 55,
      setFlag: FLAG.altar
    }
  ],
  npcs: [
    npc('indigo-dungeon-boss', '守关者·霜穹', 'rocket', 13, 6, [
      '守关者·霜穹：这里的寒意会让杂念和错误答案一起冻结。',
      '守关者·霜穹：保持专注，才有资格见到急冻鸟。'
    ], {
      action: 'boss',
      trainerTitle: '极寒冰窟 · 守关 Boss',
      enemyTeam: [
        { speciesId: 'gyarados', level: 35 },
        { speciesId: 'cloyster', level: 36 },
        { speciesId: 'lapras', level: 37 }
      ],
      postDefeatDialogue: [
        '守关者·霜穹：冰封解除了。祭坛上的急冻鸟已经苏醒。'
      ],
      setFlag: FLAG.boss
    }),
    npc(`${ids.dungeonMapId}-guide`, '冰窟研究员', 'youngster', 15, 13, [
      '冰窟研究员：这里是极寒冰窟最深处，冰层多年不化。',
      '冰窟研究员：急冻鸟只会在冰封解封后现身。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonDepthsMapId, 12, 1),
    portal(13, 15, ids.dungeonDepthsMapId, 13, 1)
  ],
  encounters: [
    { speciesId: 'squirtle', minLevel: 34, maxLevel: 36, weight: 10 },
    { speciesId: 'seadra', minLevel: 35, maxLevel: 37, weight: 12 },
    { speciesId: 'slowbro', minLevel: 35, maxLevel: 37, weight: 12 },
    { speciesId: 'dewgong', minLevel: 35, maxLevel: 37, weight: 12 },
    { speciesId: 'cloyster', minLevel: 36, maxLevel: 38, weight: 12 },
    { speciesId: 'lapras', minLevel: 36, maxLevel: 38, weight: 10 },
    { speciesId: 'gyarados', minLevel: 36, maxLevel: 38, weight: 10 },
    { speciesId: 'jynx', minLevel: 36, maxLevel: 38, weight: 10 },
    { speciesId: 'dragonair', minLevel: 37, maxLevel: 39, weight: 8 },
    { speciesId: 'dragonite', minLevel: 38, maxLevel: 40, weight: 4 }
  ],
  encounterChance: 0.3
};

const storyNpcs: MainlineStoryNpc[] = [
  {
    id: 'indigo-route1-trainer',
    name: '山道守护者小岩',
    sprite: 'youngster',
    trainerTitle: '石英高原山道 · 山道守护者',
    mapId: ids.route1MapId,
    x: 6,
    y: 4,
    dialogue: [
      '山道守护者小岩：这条高原山道由我负责巡逻。',
      '山道守护者小岩：想继续北行，先接住我坚如岩石的题目吧！'
    ],
    postDefeatDialogue: [
      '山道守护者小岩：你的回答比岩石还稳固！',
      '山道守护者小岩：前面还有火箭队巡逻兵，别大意。'
    ],
    team: [
      { speciesId: 'sandshrew', level: 32 },
      { speciesId: 'rhyhorn', level: 33 }
    ],
    flag: FLAG.route1Trainer,
    action: 'trainer',
    requireFlag: FLAG.cityRocket,
    blockedDialogue: [
      '山道守护者小岩：先帮我们赶走高原上的火箭队，我才能和你认真切磋。'
    ]
  },
  {
    id: 'indigo-route2-rocket',
    name: '火箭队巡逻兵',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 高原巡逻兵',
    mapId: ids.route2MapId,
    x: 17,
    y: 5,
    dialogue: [
      '火箭队巡逻兵：极寒冰窟的寒冰能量归火箭队了！',
      '火箭队巡逻兵：想过去？先答对暗号题，再打赢我！'
    ],
    postDefeatDialogue: [
      '火箭队巡逻兵：可恶，冻得我直打颤……',
      '火箭队巡逻兵：冰窟入口还有我们的人守着，你别得意！'
    ],
    team: [
      { speciesId: 'golbat', level: 34 },
      { speciesId: 'zubat', level: 33 }
    ],
    flag: FLAG.route2Rocket,
    action: 'rocket',
    requireFlag: FLAG.route1Trainer,
    blockedDialogue: [
      '火箭队巡逻兵：山道守护者还没认可你？那就别想从我这里过去！'
    ]
  },
  {
    id: 'indigo-entry-rocket',
    name: '火箭队冰窟哨兵',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 冰窟哨兵',
    mapId: ids.dungeonEntryMapId,
    x: 12,
    y: 9,
    dialogue: [
      '火箭队冰窟哨兵：极寒冰窟石碑的秘密属于火箭队，闲人免进！',
      '火箭队冰窟哨兵：想靠近石碑？先问过我的宝可梦！'
    ],
    postDefeatDialogue: [
      '火箭队冰窟哨兵：怎么可能……石碑的暗号被你看穿了？',
      '火箭队冰窟哨兵：深层还有队长等着你呢！'
    ],
    team: [
      { speciesId: 'golbat', level: 35 },
      { speciesId: 'koffing', level: 36 }
    ],
    flag: FLAG.entryRocketeer,
    action: 'rocket',
    requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket],
    blockedDialogue: [
      '火箭队冰窟哨兵：没有高原山道训练家和巡逻兵的“通关证明”，我可不会让你靠近石碑！'
    ]
  },
  {
    id: 'indigo-depths-rocket',
    name: '火箭队霜穹队长',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 霜穹队长',
    mapId: ids.dungeonDepthsMapId,
    x: 10,
    y: 6,
    dialogue: [
      '火箭队霜穹队长：深层的寒冰能量能封住整本单词书！',
      '火箭队霜穹队长：你居然能读懂入口石碑？那就更不能放你过去了！'
    ],
    postDefeatDialogue: [
      '火箭队霜穹队长：我的冰晶都碎了……',
      '火箭队霜穹队长：核心的冰纹封印会把你永远困在这里！'
    ],
    team: [
      { speciesId: 'nidoking', level: 36 },
      { speciesId: 'rhydon', level: 37 }
    ],
    flag: FLAG.depthsRocketeer,
    action: 'rocket',
    requireFlag: FLAG.entryTablet,
    blockedDialogue: [
      '火箭队霜穹队长：石碑的暗号还没解开？先去读懂入口石碑再来送死！'
    ]
  }
];

const trainerFlags = [
  'indigoGymTrainer1Defeated',
  'indigoGymTrainer2Defeated',
  'indigoGymTrainer3Defeated'
];

export const chapter7Blueprint: ChapterBlueprint = {
  mainline: {
    chapterId: 'chapter-7-indigo',
    worldId: 'world-indigo',
    slug: 'indigo',
    order: 7,
    cityMapId: ids.cityMapId,
    gymMapId: ids.gymMapId,
    dungeonMapId: ids.dungeonMapId,
    cityName: '石英高原',
    citySubtitle: '六年级上册 · 强风掠过的高原圣域',
    gymTitle: '石英道馆',
    gymSubtitle: '地面系道馆 · 馆主坂木的高原擂台',
    gymBadgeLabel: '深红徽章',
    signText: '石英高原 · 冠军之路起点',
    guideDialogue,
    gymGuideDialogue,
    dungeonName: '石英极寒冰窟',
    dungeonBossName: '守关者·霜穹',
    dungeonBossTitle: '极寒冰窟 · 守关 Boss',
    bossFlag: FLAG.boss,
    altarName: '急冻鸟',
    altarFlag: FLAG.altar,
    leaderFlag: FLAG.leader,
    requiredBadges: ['volcano'],
    trainerFlags,
    trainers: [
      {
        id: 'indigo-gym-trainer-1',
        name: '高原学徒小砂',
        sprite: 'youngster',
        trainerTitle: '石英道馆 · 高原学徒',
        x: 8,
        y: 10,
        dialogue: [
          '高原学徒小砂：地面系宝可梦最擅长稳扎稳打。',
          '高原学徒小砂：先接我一招吧！'
        ],
        postDefeatDialogue: ['高原学徒小砂：好稳的答题节奏！'],
        team: [{ speciesId: 'sandshrew', level: 33 }],
        flag: trainerFlags[0]
      },
      {
        id: 'indigo-gym-trainer-2',
        name: '洞窟探险者小掘',
        sprite: 'man',
        trainerTitle: '石英道馆 · 洞窟探险者',
        x: 18,
        y: 10,
        dialogue: [
          '洞窟探险者小掘：地下传来的震动，你感受到了吗？',
          '洞窟探险者小掘：来吧，看看你的判断力稳不稳！'
        ],
        postDefeatDialogue: ['洞窟探险者小掘：不错，坂木馆主会认真对待你。'],
        team: [
          { speciesId: 'diglett', level: 34 },
          { speciesId: 'dugtrio', level: 35 }
        ],
        flag: trainerFlags[1]
      },
      {
        id: 'indigo-gym-trainer-3',
        name: '岩场守卫阿岩',
        sprite: 'man',
        trainerTitle: '石英道馆 · 岩场守卫',
        x: 13,
        y: 12,
        dialogue: [
          '岩场守卫阿岩：坂木馆主就在前方等着你。',
          '岩场守卫阿岩：先过我这一关！'
        ],
        postDefeatDialogue: ['岩场守卫阿岩：好！去吧，馆主就在正前方。'],
        team: [
          { speciesId: 'nidoking', level: 36 },
          { speciesId: 'onix', level: 36 }
        ],
        flag: trainerFlags[2]
      }
    ],
    leader: {
      id: 'indigo-leader-giovanni',
      name: '坂木',
      sprite: 'man',
      trainerTitle: '石英道馆馆主 · 坂木',
      dialogue: [
        '坂木：我是石英道馆的馆主坂木。',
        '坂木：真正强大的训练家，要像大地一样沉稳。让我看看你的实力。'
      ],
      postDefeatDialogue: [
        '坂木：……我承认，你的实力在我之上。',
        '坂木：这枚深红徽章归你了。冠军之路的下一段，在极寒冰窟等着你。'
      ],
      team: [
        { speciesId: 'rhyhorn', level: 37 },
        { speciesId: 'nidoking', level: 39 },
        { speciesId: 'rhydon', level: 42 }
      ],
      flag: FLAG.leader,
      badgeId: 'marsh',
      rewardCoins: 3500,
      blockedDialogue: [
        '坂木：先去取得赤红徽章，战胜道馆里的三位训练家，并处理完极寒冰窟深层的异动，再来挑战我。'
      ]
    },
    leaderRequireFlags: [FLAG.entryTablet, FLAG.depthsRocketeer],
    storyNpc: {
      id: 'indigo-rocket',
      name: '火箭队高原队员',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 高原队员',
      x: 18,
      y: 12,
      dialogue: [
        '火箭队高原队员：石英高原的寒冰能量归火箭队了！',
        '火箭队高原队员：识相的就别多管闲事！'
      ],
      postDefeatDialogue: [
        '火箭队高原队员：可恶，计划又被打乱了……',
        '火箭队高原队员：山道上的伙伴会替我拦住你的！'
      ],
      team: [
        { speciesId: 'weezing', level: 35 },
        { speciesId: 'nidoking', level: 36 }
      ],
      flag: FLAG.cityRocket,
      action: 'rocket'
    },
    storyNpcs
  },
  maps: [cityMap, gymMap, route1Map, route2Map, entryMap, depthsMap, coreMap],
  mapModules: {
    [ids.centerMapId]: [9, 10],
    [ids.martMapId]: [9, 10],
    [ids.cityMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [ids.gymMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [ids.route1MapId]: [2, 3, 4],
    [ids.route2MapId]: [5, 6, 7],
    [ids.dungeonEntryMapId]: [6, 7, 8],
    [ids.dungeonDepthsMapId]: [7, 8, 9],
    [ids.dungeonMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  locations: [
    '石英高原',
    '石英宝可梦中心',
    '石英友好商店',
    '石英道馆',
    '石英高原山道 · 南段',
    '石英高原山道 · 风蚀坡',
    '极寒冰窟 · 入口',
    '极寒冰窟 · 霜晶深层',
    '极寒冰窟 · 冰封祭坛'
  ],
  note: '第 7 章「石英高原篇」完整可玩蓝图：石英高原（含宝可梦中心、友好商店、石英道馆）、高原山道两段与极寒冰窟三层（入口/霜晶深层/冰封祭坛）。主线流程为高原火箭队 → 山道守护者 → 巡逻兵 → 冰窟哨兵与石碑 → 霜穹队长 → 石英道馆三位训练家与馆主坂木 → 守关者·霜穹 → 急冻鸟祭坛；物种均取自现有图鉴，无新增词表或音频。'
};
