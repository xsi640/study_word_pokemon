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

const ids = chapterMapIdsFor('cerulean', 'world-cerulean');

const FLAG = {
  cityRocket: 'ceruleanRocketDefeated',
  route1Trainer: 'ceruleanRoute1TrainerDefeated',
  route2Rocket: 'ceruleanRoute2RocketDefeated',
  entryRocketeer: 'ceruleanEntryRocketeerDefeated',
  entryTablet: 'ceruleanEntryTabletRead',
  depthsRocketeer: 'ceruleanDepthsRocketeerDefeated',
  leader: 'ceruleanLeaderDefeated',
  boss: 'ceruleanDungeonBossDefeated',
  altar: 'ceruleanDungeonGyaradosCaught'
} as const;

const guideDialogue = [
  '星界向导：欢迎来到华蓝市，海风里带着水色与星辉。',
  '星界向导：华蓝道馆的馆主小霞擅长水系宝可梦，先去道馆挑战三位训练家吧。',
  '星界向导：城西的海滨步道通向水镜洞窟。先击败火箭队、读懂洞口石碑并调查深层，再回来挑战道馆。'
];

const gymGuideDialogue = [
  '道馆助手：小霞馆主能看穿每一次犹豫，答题要像水流一样果断。',
  '道馆助手：请先战胜三位训练家，并带回水镜洞窟石碑的认可，再去挑战馆主。'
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
  building(cityTerrain, 2, 2, 7, 4, '华蓝道馆', 'gym', 5, 5),
  building(cityTerrain, 17, 2, 7, 4, '华蓝宝可梦中心', 'center', 20, 5),
  building(cityTerrain, 15, 7, 6, 4, '华蓝友好商店', 'mart', 18, 10),
  building(cityTerrain, 2, 7, 7, 4, '海风小屋', 'house', 5, 10)
];

const cityMap: ChapterMapSeed = {
  id: ids.cityMapId,
  name: '华蓝市',
  subtitle: '三年级下册 · 水色与星辉交织的海滨城市',
  terrain: cityTerrain,
  buildings: cityBuildings,
  props: [
    {
      x: 10,
      y: 10,
      kind: 'sign',
      text: '华蓝市 · 星之水滴：西北是华蓝道馆，东北是宝可梦中心，东南是友好商店。'
    },
    { x: 11, y: 9, kind: 'flower' },
    { x: 15, y: 4, kind: 'flower' },
    { x: 22, y: 8, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.cityMapId}-guide`, '星界向导', 'girl', 14, 12, guideDialogue, { action: 'hint' }),
    npc(`${ids.cityMapId}-resident`, '海边居民', 'man', 8, 12, [
      '海边居民：华蓝市的海风每天都会带来新的单词回声。',
      '海边居民：道馆馆主小霞每天都去水边练习，她说水系招式要像流水一样连贯。'
    ], { action: 'hint' }),
    npc(`${ids.cityMapId}-sailor`, '老水手', 'man', 16, 11, [
      '老水手：城西的海滨步道最近有火箭队的影子。',
      '老水手：先帮大家赶走市里的巡逻兵，再沿着步道去水镜洞窟吧。'
    ], { action: 'hint' })
  ],
  portals: [portal(1, 12, ids.route1MapId, 12, 14)],
  encounters: [
    { speciesId: 'squirtle', minLevel: 10, maxLevel: 12, weight: 20 },
    { speciesId: 'pidgey', minLevel: 10, maxLevel: 12, weight: 25 },
    { speciesId: 'rattata', minLevel: 10, maxLevel: 12, weight: 25 },
    { speciesId: 'caterpie', minLevel: 10, maxLevel: 12, weight: 15 },
    { speciesId: 'pikachu', minLevel: 11, maxLevel: 13, weight: 15 }
  ],
  encounterChance: 0.2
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
  name: '华蓝道馆',
  subtitle: '水系道馆 · 馆主小霞的水镜舞台',
  terrain: gymTerrain,
  props: [
    {
      x: 12,
      y: 2,
      kind: 'sign',
      text: '华蓝道馆 · 水系：先通过三位训练家的考验，再挑战馆主小霞。'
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
  name: '华蓝海滨步道 · 南段',
  subtitle: '海风与草坪交错的蓝色步道',
  terrain: route1Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '华蓝海滨步道：北行通往海潮溪谷与水镜洞窟入口。'
    },
    { x: 5, y: 8, kind: 'flower' },
    { x: 19, y: 3, kind: 'flower' },
    { x: 20, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route1MapId}-hint`, '海边少年', 'youngster', 9, 4, [
      '海边少年：潮水退下去的时候，能听见单词在礁石上回响。',
      '海边少年：水系学徒小汐就在前面，她只和通过华蓝市试炼的人切磋。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.cityMapId, 1, 12),
    portal(13, 15, ids.cityMapId, 1, 12),
    portal(12, 0, ids.route2MapId, 12, 14),
    portal(13, 0, ids.route2MapId, 13, 14)
  ],
  encounters: [
    { speciesId: 'pidgey', minLevel: 12, maxLevel: 13, weight: 20 },
    { speciesId: 'rattata', minLevel: 12, maxLevel: 13, weight: 15 },
    { speciesId: 'oddish', minLevel: 12, maxLevel: 14, weight: 20 },
    { speciesId: 'poliwag', minLevel: 13, maxLevel: 14, weight: 20 },
    { speciesId: 'psyduck', minLevel: 13, maxLevel: 14, weight: 15 },
    { speciesId: 'meowth', minLevel: 13, maxLevel: 14, weight: 10 }
  ],
  encounterChance: 0.22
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
  name: '华蓝海滨步道 · 海潮溪谷',
  subtitle: '通往水镜洞窟的北段海岸步道',
  terrain: route2Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '华蓝海滨步道 · 海潮溪谷：前方是水镜洞窟入口，请做好准备。'
    },
    { x: 8, y: 3, kind: 'flower' },
    { x: 18, y: 8, kind: 'flower' },
    { x: 19, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route2MapId}-hint`, '垂钓少女', 'girl', 8, 10, [
      '垂钓少女：溪谷里的水系宝可梦比南边更活跃。',
      '垂钓少女：火箭队巡逻兵守在东北边，水镜洞窟就在他身后。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route1MapId, 12, 1),
    portal(13, 15, ids.route1MapId, 13, 1),
    portal(12, 0, ids.dungeonEntryMapId, 12, 14, FLAG.route2Rocket, '火箭队巡逻兵挡住了通往水镜洞窟的路，先击败他！'),
    portal(13, 0, ids.dungeonEntryMapId, 13, 14, FLAG.route2Rocket, '火箭队巡逻兵挡住了通往水镜洞窟的路，先击败他！')
  ],
  encounters: [
    { speciesId: 'pidgey', minLevel: 13, maxLevel: 14, weight: 15 },
    { speciesId: 'rattata', minLevel: 13, maxLevel: 14, weight: 10 },
    { speciesId: 'oddish', minLevel: 13, maxLevel: 15, weight: 15 },
    { speciesId: 'poliwag', minLevel: 14, maxLevel: 15, weight: 20 },
    { speciesId: 'psyduck', minLevel: 14, maxLevel: 15, weight: 15 },
    { speciesId: 'zubat', minLevel: 13, maxLevel: 15, weight: 10 },
    { speciesId: 'horsea', minLevel: 14, maxLevel: 16, weight: 10 },
    { speciesId: 'squirtle', minLevel: 14, maxLevel: 16, weight: 5 }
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
  name: '水镜洞窟 · 洞口',
  subtitle: '潮气与微光交织的洞窟前厅',
  terrain: entryTerrain,
  props: [
    {
      x: 13,
      y: 3,
      kind: 'rock',
      text: '水镜洞窟石碑：只有通过海滨步道试炼的勇者，才能唤醒通往深层的路。',
      requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket, FLAG.entryRocketeer],
      blockedMessage: '石碑上的水纹暗淡无光：先通过海滨步道的训练家与火箭队试炼。',
      setFlag: FLAG.entryTablet
    },
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 15, y: 12, kind: 'flower' }
  ],
  npcs: [
    npc(`${ids.dungeonEntryMapId}-guide`, '探险队员', 'youngster', 14, 13, [
      '探险队员：洞口的石碑记着水镜洞窟的古老暗号。',
      '探险队员：先击败守在洞里的火箭队，再解读石碑才能进入深层。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route2MapId, 12, 1),
    portal(13, 15, ids.route2MapId, 13, 1),
    portal(12, 0, ids.dungeonDepthsMapId, 12, 14, FLAG.entryTablet, '洞顶的水幕封住了去路，先解读洞口的石碑。'),
    portal(13, 0, ids.dungeonDepthsMapId, 13, 14, FLAG.entryTablet, '洞顶的水幕封住了去路，先解读洞口的石碑。')
  ],
  encounters: [
    { speciesId: 'zubat', minLevel: 15, maxLevel: 17, weight: 25 },
    { speciesId: 'geodude', minLevel: 15, maxLevel: 17, weight: 10 },
    { speciesId: 'poliwag', minLevel: 15, maxLevel: 17, weight: 20 },
    { speciesId: 'psyduck', minLevel: 15, maxLevel: 17, weight: 15 },
    { speciesId: 'slowpoke', minLevel: 16, maxLevel: 18, weight: 10 },
    { speciesId: 'onix', minLevel: 16, maxLevel: 18, weight: 10 },
    { speciesId: 'squirtle', minLevel: 16, maxLevel: 18, weight: 5 },
    { speciesId: 'horsea', minLevel: 16, maxLevel: 18, weight: 5 }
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
  name: '水镜洞窟 · 潮汐深层',
  subtitle: '水声在岩壁间回响的深层洞窟',
  terrain: depthsTerrain,
  props: [
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 4, y: 12, kind: 'flower' },
    { x: 21, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.dungeonDepthsMapId}-guide`, '探险队员', 'man', 14, 13, [
      '探险队员：深层的水镜能照出每个单词的倒影。',
      '探险队员：火箭队潮汐队长正在深处收集水镜能量，小心他的宝可梦。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonEntryMapId, 12, 1),
    portal(13, 15, ids.dungeonEntryMapId, 13, 1),
    portal(12, 0, ids.dungeonMapId, 12, 14, FLAG.leader, '水镜祭坛的封印尚未解除：先取得蓝色徽章，才能进入水镜洞窟核心。'),
    portal(13, 0, ids.dungeonMapId, 13, 14, FLAG.leader, '水镜祭坛的封印尚未解除：先取得蓝色徽章，才能进入水镜洞窟核心。')
  ],
  encounters: [
    { speciesId: 'zubat', minLevel: 16, maxLevel: 18, weight: 15 },
    { speciesId: 'golbat', minLevel: 17, maxLevel: 19, weight: 5 },
    { speciesId: 'poliwag', minLevel: 16, maxLevel: 18, weight: 20 },
    { speciesId: 'psyduck', minLevel: 16, maxLevel: 18, weight: 15 },
    { speciesId: 'slowpoke', minLevel: 17, maxLevel: 19, weight: 15 },
    { speciesId: 'horsea', minLevel: 17, maxLevel: 19, weight: 15 },
    { speciesId: 'seadra', minLevel: 18, maxLevel: 20, weight: 10 },
    { speciesId: 'squirtle', minLevel: 18, maxLevel: 20, weight: 5 }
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
  name: '水镜洞窟 · 水镜祭坛',
  subtitle: '守关者与暴鲤龙沉睡的水镜祭坛',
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
      text: '水镜祭坛上，暴鲤龙激起巨大的水花现身！',
      caughtText: '祭坛已经安静下来，暴鲤龙的力量已经与你同在。',
      requireFlag: FLAG.boss,
      blockedMessage: '祭坛被强大的水镜封印笼罩。先击败守关者·潮汐。',
      staticSpeciesId: 'gyarados',
      staticLevel: 25,
      setFlag: FLAG.altar
    }
  ],
  npcs: [
    npc('cerulean-dungeon-boss', '守关者·潮汐', 'rocket', 13, 6, [
      '守关者·潮汐：水镜洞窟会把每个单词的倒影都照得清清楚楚。',
      '守关者·潮汐：来试试你的记忆能否经得起潮水冲刷！'
    ], {
      action: 'boss',
      trainerTitle: '水镜洞窟 · 守关 Boss',
      enemyTeam: [
        { speciesId: 'poliwrath', level: 17 },
        { speciesId: 'seadra', level: 18 },
        { speciesId: 'blastoise', level: 19 }
      ],
      postDefeatDialogue: [
        '守关者·潮汐：潮水退去了。祭坛封印已解，去面对暴鲤龙吧。'
      ],
      setFlag: FLAG.boss
    }),
    npc(`${ids.dungeonMapId}-guide`, '探险队员', 'youngster', 15, 13, [
      '探险队员：这里是水镜洞窟最深处，水汽很重。',
      '探险队员：拉普拉斯和哈克龙偶尔也会游进这片水域。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonDepthsMapId, 12, 1),
    portal(13, 15, ids.dungeonDepthsMapId, 13, 1)
  ],
  encounters: [
    { speciesId: 'squirtle', minLevel: 17, maxLevel: 19, weight: 14 },
    { speciesId: 'pidgey', minLevel: 16, maxLevel: 18, weight: 10 },
    { speciesId: 'rattata', minLevel: 16, maxLevel: 18, weight: 10 },
    { speciesId: 'poliwag', minLevel: 17, maxLevel: 19, weight: 14 },
    { speciesId: 'slowpoke', minLevel: 17, maxLevel: 19, weight: 12 },
    { speciesId: 'seadra', minLevel: 18, maxLevel: 20, weight: 12 },
    { speciesId: 'lapras', minLevel: 18, maxLevel: 20, weight: 8 },
    { speciesId: 'dratini', minLevel: 18, maxLevel: 20, weight: 6 },
    { speciesId: 'dewgong', minLevel: 19, maxLevel: 21, weight: 5 },
    { speciesId: 'dragonair', minLevel: 19, maxLevel: 21, weight: 4 },
    { speciesId: 'magikarp', minLevel: 15, maxLevel: 18, weight: 5 }
  ],
  encounterChance: 0.29
};

const storyNpcs: MainlineStoryNpc[] = [
  {
    id: 'cerulean-route1-trainer',
    name: '水系学徒小汐',
    sprite: 'girl',
    trainerTitle: '华蓝海滨步道 · 水系学徒',
    mapId: ids.route1MapId,
    x: 6,
    y: 4,
    dialogue: [
      '水系学徒小汐：这条海滨步道是我每天练习水枪的地方。',
      '水系学徒小汐：想继续北行，先接住我的单词水花吧！'
    ],
    postDefeatDialogue: [
      '水系学徒小汐：你的回答像水流一样顺畅！',
      '水系学徒小汐：前面还有火箭队巡逻兵，小心点。'
    ],
    team: [
      { speciesId: 'psyduck', level: 14 },
      { speciesId: 'poliwag', level: 15 }
    ],
    flag: FLAG.route1Trainer,
    action: 'trainer',
    requireFlag: FLAG.cityRocket,
    blockedDialogue: [
      '水系学徒小汐：先帮我们赶走华蓝市里的火箭队巡逻兵，我才能安心和你切磋。'
    ]
  },
  {
    id: 'cerulean-route2-rocket',
    name: '火箭队巡逻兵',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 海滨巡逻兵',
    mapId: ids.route2MapId,
    x: 17,
    y: 5,
    dialogue: [
      '火箭队巡逻兵：水镜洞窟的能量归火箭队了！',
      '火箭队巡逻兵：想过去？先答对暗号题，再打赢我！'
    ],
    postDefeatDialogue: [
      '火箭队巡逻兵：可恶，水花都溅到脸上了……',
      '火箭队巡逻兵：洞口还有我们的人守着，你别得意！'
    ],
    team: [
      { speciesId: 'ekans', level: 15 },
      { speciesId: 'zubat', level: 16 }
    ],
    flag: FLAG.route2Rocket,
    action: 'rocket',
    requireFlag: FLAG.route1Trainer,
    blockedDialogue: [
      '火箭队巡逻兵：水系学徒还没认可你？那就别想从我这里过去！'
    ]
  },
  {
    id: 'cerulean-entry-rocket',
    name: '火箭队洞口哨兵',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 洞口哨兵',
    mapId: ids.dungeonEntryMapId,
    x: 12,
    y: 9,
    dialogue: [
      '火箭队洞口哨兵：水镜石碑的秘密属于火箭队，闲人免进！',
      '火箭队洞口哨兵：想靠近石碑？先问过我的宝可梦！'
    ],
    postDefeatDialogue: [
      '火箭队洞口哨兵：怎么可能……石碑的暗号被你看穿了？',
      '火箭队洞口哨兵：深层还有队长等着你呢！'
    ],
    team: [
      { speciesId: 'golbat', level: 16 },
      { speciesId: 'koffing', level: 17 }
    ],
    flag: FLAG.entryRocketeer,
    action: 'rocket',
    requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket],
    blockedDialogue: [
      '火箭队洞口哨兵：没有海滨步道训练家和巡逻兵的“通关证明”，我可不会让你靠近石碑！'
    ]
  },
  {
    id: 'cerulean-depths-rocket',
    name: '火箭队潮汐队长',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 潮汐队长',
    mapId: ids.dungeonDepthsMapId,
    x: 10,
    y: 6,
    dialogue: [
      '火箭队潮汐队长：深层的水镜能量能映出整本单词书！',
      '火箭队潮汐队长：你居然能读懂洞口石碑？那就更不能放你过去了！'
    ],
    postDefeatDialogue: [
      '火箭队潮汐队长：我的水镜都碎了……',
      '火箭队潮汐队长：核心的潮汐封印会把你永远困在这里！'
    ],
    team: [
      { speciesId: 'arbok', level: 17 },
      { speciesId: 'weezing', level: 18 }
    ],
    flag: FLAG.depthsRocketeer,
    action: 'rocket',
    requireFlag: FLAG.entryTablet,
    blockedDialogue: [
      '火箭队潮汐队长：石碑的暗号还没解开？先去读懂洞口石碑再来送死！'
    ]
  }
];

const trainerFlags = [
  'ceruleanGymTrainer1Defeated',
  'ceruleanGymTrainer2Defeated',
  'ceruleanGymTrainer3Defeated'
];

export const chapter2Blueprint: ChapterBlueprint = {
  mainline: {
    chapterId: 'chapter-2-cerulean',
    worldId: 'world-cerulean',
    slug: 'cerulean',
    order: 2,
    cityMapId: ids.cityMapId,
    gymMapId: ids.gymMapId,
    dungeonMapId: ids.dungeonMapId,
    cityName: '华蓝市',
    citySubtitle: '三年级下册 · 水色与星辉交织的海滨城市',
    gymTitle: '华蓝道馆',
    gymSubtitle: '水系道馆 · 馆主小霞的水镜舞台',
    gymBadgeLabel: '蓝色徽章',
    signText: '华蓝市 · 星之水滴',
    guideDialogue,
    gymGuideDialogue,
    dungeonName: '华蓝水镜洞窟',
    dungeonBossName: '守关者·潮汐',
    dungeonBossTitle: '水镜洞窟 · 守关 Boss',
    bossFlag: FLAG.boss,
    altarName: '暴鲤龙',
    altarFlag: FLAG.altar,
    leaderFlag: FLAG.leader,
    requiredBadges: ['boulder'],
    trainerFlags,
    trainers: [
      {
        id: 'cerulean-gym-trainer-1',
        name: '游泳少年阿浪',
        sprite: 'youngster',
        trainerTitle: '华蓝道馆 · 游泳少年',
        x: 8,
        y: 10,
        dialogue: [
          '游泳少年阿浪：水花里的单词，你听清了吗？',
          '游泳少年阿浪：来一场水系热身赛吧！'
        ],
        postDefeatDialogue: ['游泳少年阿浪：好厉害！你的单词记忆像水一样流畅。'],
        team: [{ speciesId: 'squirtle', level: 14 }],
        flag: trainerFlags[0]
      },
      {
        id: 'cerulean-gym-trainer-2',
        name: '泳装少女小汐',
        sprite: 'girl',
        trainerTitle: '华蓝道馆 · 泳装少女',
        x: 18,
        y: 10,
        dialogue: [
          '泳装少女小汐：可别小看水系宝可梦的韧性。',
          '泳装少女小汐：答对我的词义题再说吧！'
        ],
        postDefeatDialogue: ['泳装少女小汐：真不错，小霞馆主会更认真地考验你。'],
        team: [{ speciesId: 'psyduck', level: 15 }],
        flag: trainerFlags[1]
      },
      {
        id: 'cerulean-gym-trainer-3',
        name: '水手阿蓝',
        sprite: 'man',
        trainerTitle: '华蓝道馆 · 水手',
        x: 13,
        y: 12,
        dialogue: [
          '水手阿蓝：想见馆主，得先通过我这关。',
          '水手阿蓝：潮水可不会等你慢慢想！'
        ],
        postDefeatDialogue: ['水手阿蓝：好！去吧，馆主就在正前方。'],
        team: [
          { speciesId: 'poliwag', level: 15 },
          { speciesId: 'staryu', level: 16 }
        ],
        flag: trainerFlags[2]
      }
    ],
    leader: {
      id: 'cerulean-leader-misty',
      name: '小霞',
      sprite: 'misty',
      trainerTitle: '华蓝道馆馆主 · 小霞',
      dialogue: [
        '小霞：我是华蓝道馆的馆主小霞。',
        '小霞：水系宝可梦的招式就像流水的单词，你准备好了吗？'
      ],
      postDefeatDialogue: [
        '小霞：你的实力比潮水更清澈。',
        '小霞：这枚蓝色徽章归你了，去水镜洞窟迎接新的试炼吧！'
      ],
      team: [
        { speciesId: 'staryu', level: 18 },
        { speciesId: 'starmie', level: 21 }
      ],
      flag: FLAG.leader,
      badgeId: 'cascade',
      rewardCoins: 1500,
      blockedDialogue: [
        '小霞：想挑战我，需要先拿到灰色徽章，战胜道馆里的三位训练家，并带回水镜洞窟的认可。'
      ]
    },
    leaderRequireFlags: [FLAG.entryTablet, FLAG.depthsRocketeer],
    storyNpc: {
      id: 'cerulean-rocket',
      name: '火箭队巡逻兵',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 华蓝巡逻兵',
      x: 18,
      y: 12,
      dialogue: [
        '火箭队巡逻兵：华蓝市的单词能量归我们火箭队了！',
        '火箭队巡逻兵：想阻止我？先答对暗号题！'
      ],
      postDefeatDialogue: [
        '火箭队巡逻兵：可恶，这里的计划又失败了……',
        '火箭队巡逻兵：海滨步道上的伙伴会替我拦住你的！'
      ],
      team: [
        { speciesId: 'ekans', level: 14 },
        { speciesId: 'koffing', level: 15 }
      ],
      flag: FLAG.cityRocket,
      action: 'rocket'
    },
    storyNpcs
  },
  maps: [cityMap, gymMap, route1Map, route2Map, entryMap, depthsMap, coreMap],
  mapModules: {
    [ids.cityMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [ids.gymMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [ids.route1MapId]: [1, 2, 3, 4],
    [ids.route2MapId]: [5, 6, 7],
    [ids.dungeonEntryMapId]: [6, 7, 8],
    [ids.dungeonDepthsMapId]: [8, 9, 10],
    [ids.dungeonMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  locations: [
    '华蓝市',
    '华蓝宝可梦中心',
    '华蓝友好商店',
    '华蓝海滨步道 · 南段',
    '华蓝海滨步道 · 海潮溪谷',
    '水镜洞窟 · 洞口',
    '水镜洞窟 · 潮汐深层',
    '水镜洞窟 · 水镜祭坛',
    '华蓝道馆'
  ],
  note: '第 2 章「华蓝篇」完整可玩蓝图：华蓝市（含宝可梦中心、友好商店、华蓝道馆）、华蓝海滨步道两段与华蓝水镜洞窟三层（洞口/深层/祭坛）。主线流程为城市火箭队巡逻兵 → 海滨步道训练家与巡逻兵 → 洞口哨兵与石碑 → 深层潮汐队长 → 华蓝道馆三位训练家与馆主小霞 → 水镜洞窟守关者·潮汐 → 暴鲤龙祭坛；遭遇、道具与提示 NPC 均按第一章标准配置，物种均取自现有图鉴，无新增词表或音频。'
};
