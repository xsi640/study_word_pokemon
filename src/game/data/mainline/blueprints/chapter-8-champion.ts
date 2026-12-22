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

const ids = chapterMapIdsFor('champion', 'world-champion');

const FLAG = {
  cityRocket: 'championRocketDefeated',
  route1Trainer: 'championRoute1TrainerDefeated',
  route2Rocket: 'championRoute2RocketDefeated',
  entryRocketeer: 'championEntryRocketeerDefeated',
  entryTablet: 'championEntryTabletRead',
  depthsRocketeer: 'championDepthsRocketeerDefeated',
  leader: 'championDefeated',
  boss: 'championDungeonBossDefeated',
  altar: 'championDungeonMewCaught'
} as const;

const guideDialogue = [
  '星界向导：欢迎来到冠军之路，这里是所有训练家梦想交汇的地方。',
  '星界向导：冠军殿堂的守门人是精英四天王与冠军青绿，只有集齐前七枚徽章才能挑战他们。',
  '星界向导：先去冠军广场处理掉火箭队残党，再沿试炼山道前往星辉秘境入口吧。'
];

const gymGuideDialogue = [
  '冠军殿堂侍者：精英四天王与冠军青绿就在殿堂最深处等你。',
  '冠军殿堂侍者：先战胜殿堂前的三位精英训练家，并带回星辉秘境深层的调查结果，才能接受最终挑战。'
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
  building(cityTerrain, 2, 2, 7, 4, '冠军殿堂', 'gym', 5, 5),
  building(cityTerrain, 17, 2, 7, 4, '冠军宝可梦中心', 'center', 20, 5),
  building(cityTerrain, 15, 7, 6, 4, '冠军友好商店', 'mart', 18, 10),
  building(cityTerrain, 2, 7, 7, 4, '冠军驿站', 'house', 5, 10)
];

const cityMap: ChapterMapSeed = {
  id: ids.cityMapId,
  name: '冠军之路',
  subtitle: '六年级下册 · 通向冠军殿堂的最后试炼',
  terrain: cityTerrain,
  buildings: cityBuildings,
  props: [
    {
      x: 10,
      y: 10,
      kind: 'sign',
      text: '冠军之路 · 最终试炼：西北是冠军殿堂，东北是宝可梦中心，东南是友好商店。'
    },
    { x: 11, y: 9, kind: 'flower' },
    { x: 15, y: 4, kind: 'flower' },
    { x: 22, y: 8, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.cityMapId}-guide`, '星界向导', 'girl', 14, 12, guideDialogue, { action: 'hint' }),
    npc(`${ids.cityMapId}-resident`, '退役训练家', 'man', 8, 12, [
      '退役训练家：走到冠军之路的人，都有一段了不起的旅程。',
      '退役训练家：隔着冠军殿堂的大门，就能感觉到精英四天王与青绿那股压迫感。'
    ], { action: 'hint' }),
    npc(`${ids.cityMapId}-sailor`, '联盟调查员', 'man', 16, 11, [
      '联盟调查员：火箭队残党还在星辉秘境附近活动，不能让他们染指最终试炼。',
      '联盟调查员：去冠军之路西侧的试炼山道看看吧。'
    ], { action: 'hint' })
  ],
  portals: [portal(1, 12, ids.route1MapId, 12, 14)],
  encounters: [
    { speciesId: 'pidgeot', minLevel: 35, maxLevel: 37, weight: 15 },
    { speciesId: 'alakazam', minLevel: 35, maxLevel: 37, weight: 15 },
    { speciesId: 'snorlax', minLevel: 36, maxLevel: 38, weight: 15 },
    { speciesId: 'lapras', minLevel: 36, maxLevel: 38, weight: 15 },
    { speciesId: 'dragonair', minLevel: 36, maxLevel: 38, weight: 20 },
    { speciesId: 'dragonite', minLevel: 37, maxLevel: 39, weight: 10 },
    { speciesId: 'gyarados', minLevel: 36, maxLevel: 38, weight: 10 }
  ],
  encounterChance: 0.25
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
  name: '冠军殿堂',
  subtitle: '精英四天王与冠军青绿 · 最终试炼殿堂',
  terrain: gymTerrain,
  props: [
    {
      x: 12,
      y: 2,
      kind: 'sign',
      text: '冠军殿堂：先通过三位精英训练家的考核，再接受冠军青绿的最终挑战。'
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
  name: '冠军试炼山道 · 南段',
  subtitle: '通往最终试炼的南段圣山道路',
  terrain: route1Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '冠军试炼山道：北行通往星辉秘境入口，强大的宝可梦出没于此。'
    },
    { x: 5, y: 8, kind: 'flower' },
    { x: 19, y: 3, kind: 'flower' },
    { x: 20, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route1MapId}-hint`, '精英少年', 'youngster', 9, 4, [
      '精英少年：这里的宝可梦都经历过严格的训练，别用普通的节奏应付。',
      '精英少年：试炼守护者小曜只和解决广场骚乱的人切磋。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.cityMapId, 1, 12),
    portal(13, 15, ids.cityMapId, 1, 12),
    portal(12, 0, ids.route2MapId, 12, 14),
    portal(13, 0, ids.route2MapId, 13, 14)
  ],
  encounters: [
    { speciesId: 'pidgeot', minLevel: 36, maxLevel: 38, weight: 15 },
    { speciesId: 'alakazam', minLevel: 36, maxLevel: 38, weight: 10 },
    { speciesId: 'snorlax', minLevel: 37, maxLevel: 39, weight: 15 },
    { speciesId: 'lapras', minLevel: 37, maxLevel: 39, weight: 15 },
    { speciesId: 'dragonair', minLevel: 37, maxLevel: 39, weight: 20 },
    { speciesId: 'dragonite', minLevel: 38, maxLevel: 40, weight: 10 },
    { speciesId: 'gyarados', minLevel: 37, maxLevel: 39, weight: 10 },
    { speciesId: 'arcanine', minLevel: 38, maxLevel: 40, weight: 5 }
  ],
  encounterChance: 0.26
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
  name: '冠军试炼山道 · 星辉坡',
  subtitle: '星光洒落的北段最终坡道',
  terrain: route2Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '冠军试炼山道 · 星辉坡：前方是星辉秘境入口，请做好准备。'
    },
    { x: 8, y: 3, kind: 'flower' },
    { x: 18, y: 8, kind: 'flower' },
    { x: 19, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route2MapId}-hint`, '观星少女', 'girl', 8, 10, [
      '观星少女：星辉坡的夜空能看见传说中的宝可梦留下的光点。',
      '观星少女：火箭队巡逻兵守在东北边，星辉秘境入口就在他身后。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route1MapId, 12, 1),
    portal(13, 15, ids.route1MapId, 13, 1),
    portal(12, 0, ids.dungeonEntryMapId, 12, 14, FLAG.route2Rocket, '火箭队巡逻兵挡住了通往星辉秘境的路，先击败他！'),
    portal(13, 0, ids.dungeonEntryMapId, 13, 14, FLAG.route2Rocket, '火箭队巡逻兵挡住了通往星辉秘境的路，先击败他！')
  ],
  encounters: [
    { speciesId: 'pidgeot', minLevel: 37, maxLevel: 39, weight: 10 },
    { speciesId: 'alakazam', minLevel: 37, maxLevel: 39, weight: 10 },
    { speciesId: 'snorlax', minLevel: 38, maxLevel: 40, weight: 15 },
    { speciesId: 'lapras', minLevel: 38, maxLevel: 40, weight: 10 },
    { speciesId: 'dragonair', minLevel: 38, maxLevel: 40, weight: 15 },
    { speciesId: 'dragonite', minLevel: 39, maxLevel: 41, weight: 15 },
    { speciesId: 'gyarados', minLevel: 38, maxLevel: 40, weight: 10 },
    { speciesId: 'arcanine', minLevel: 38, maxLevel: 40, weight: 5 },
    { speciesId: 'venusaur', minLevel: 38, maxLevel: 40, weight: 5 },
    { speciesId: 'charizard', minLevel: 38, maxLevel: 40, weight: 5 }
  ],
  encounterChance: 0.27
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
  name: '星辉秘境 · 入口',
  subtitle: '星光与岩壁交相辉映的秘境前厅',
  terrain: entryTerrain,
  props: [
    {
      x: 13,
      y: 3,
      kind: 'rock',
      text: '星辉秘境石碑：只有通过试炼山道的勇者，才能唤醒通往秘境深层的道路。',
      requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket, FLAG.entryRocketeer],
      blockedMessage: '石碑上的星纹黯淡无光：先通过试炼山道的训练家与火箭队试炼。',
      setFlag: FLAG.entryTablet
    },
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 15, y: 12, kind: 'flower' }
  ],
  npcs: [
    npc(`${ids.dungeonEntryMapId}-guide`, '联盟向导', 'youngster', 14, 13, [
      '联盟向导：星辉秘境入口的石碑记着最终试炼的古老暗号。',
      '联盟向导：先击败守在秘境里的火箭队，再解读石碑才能进入深层。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route2MapId, 12, 1),
    portal(13, 15, ids.route2MapId, 13, 1),
    portal(12, 0, ids.dungeonDepthsMapId, 12, 14, FLAG.entryTablet, '星辉屏障封住了去路，先解读入口石碑。'),
    portal(13, 0, ids.dungeonDepthsMapId, 13, 14, FLAG.entryTablet, '星辉屏障封住了去路，先解读入口石碑。')
  ],
  encounters: [
    { speciesId: 'snorlax', minLevel: 38, maxLevel: 40, weight: 15 },
    { speciesId: 'lapras', minLevel: 38, maxLevel: 40, weight: 15 },
    { speciesId: 'dragonair', minLevel: 38, maxLevel: 40, weight: 15 },
    { speciesId: 'dragonite', minLevel: 39, maxLevel: 41, weight: 10 },
    { speciesId: 'gyarados', minLevel: 38, maxLevel: 40, weight: 10 },
    { speciesId: 'arcanine', minLevel: 38, maxLevel: 40, weight: 10 },
    { speciesId: 'venusaur', minLevel: 39, maxLevel: 41, weight: 10 },
    { speciesId: 'charizard', minLevel: 39, maxLevel: 41, weight: 10 },
    { speciesId: 'blastoise', minLevel: 39, maxLevel: 41, weight: 5 }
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
  name: '星辉秘境 · 星陨深层',
  subtitle: '星辉在岩壁上流动的秘境深层',
  terrain: depthsTerrain,
  props: [
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 4, y: 12, kind: 'flower' },
    { x: 21, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.dungeonDepthsMapId}-guide`, '联盟研究员', 'man', 14, 13, [
      '联盟研究员：深层的星辉能映出每个单词的本质。',
      '联盟研究员：火箭队星冕队长正在深处收集星辉能量，小心他的宝可梦。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonEntryMapId, 12, 1),
    portal(13, 15, ids.dungeonEntryMapId, 13, 1),
    portal(12, 0, ids.dungeonMapId, 12, 14, FLAG.leader, '星辉祭坛的封印尚未解除：先击败冠军青绿，才能进入星辉秘境核心。'),
    portal(13, 0, ids.dungeonMapId, 13, 14, FLAG.leader, '星辉祭坛的封印尚未解除：先击败冠军青绿，才能进入星辉秘境核心。')
  ],
  encounters: [
    { speciesId: 'snorlax', minLevel: 39, maxLevel: 41, weight: 15 },
    { speciesId: 'lapras', minLevel: 39, maxLevel: 41, weight: 15 },
    { speciesId: 'dragonair', minLevel: 39, maxLevel: 41, weight: 15 },
    { speciesId: 'dragonite', minLevel: 40, maxLevel: 42, weight: 15 },
    { speciesId: 'gyarados', minLevel: 39, maxLevel: 41, weight: 10 },
    { speciesId: 'arcanine', minLevel: 39, maxLevel: 41, weight: 10 },
    { speciesId: 'venusaur', minLevel: 40, maxLevel: 42, weight: 5 },
    { speciesId: 'charizard', minLevel: 40, maxLevel: 42, weight: 5 },
    { speciesId: 'blastoise', minLevel: 40, maxLevel: 42, weight: 5 },
    { speciesId: 'mewtwo', minLevel: 42, maxLevel: 44, weight: 5 }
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
  name: '星辉秘境 · 星辉祭坛',
  subtitle: '守关者与梦幻沉睡的最终祭坛',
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
      text: '星辉祭坛上，梦幻在星光中轻盈现身！',
      caughtText: '祭坛已经安静下来，梦幻的力量已经与你同在。',
      requireFlag: FLAG.boss,
      blockedMessage: '祭坛被强大的星纹封印笼罩。先击败守关者·星冕。',
      staticSpeciesId: 'mew',
      staticLevel: 70,
      setFlag: FLAG.altar
    }
  ],
  npcs: [
    npc('champion-dungeon-boss', '守关者·星冕', 'rocket', 13, 6, [
      '守关者·星冕：走到这里，你已经跨越了无数个世界。',
      '守关者·星冕：最后一场试炼，用全部单词实力来证明自己！'
    ], {
      action: 'boss',
      trainerTitle: '星辉秘境 · 最终守关 Boss',
      enemyTeam: [
        { speciesId: 'charizard', level: 38 },
        { speciesId: 'blastoise', level: 39 },
        { speciesId: 'venusaur', level: 40 },
        { speciesId: 'dragonite', level: 41 }
      ],
      postDefeatDialogue: [
        '守关者·星冕：星辉为你闪耀。最终祭坛已经解除封印，去吧！'
      ],
      setFlag: FLAG.boss,
      finalBattle: true
    }),
    npc(`${ids.dungeonMapId}-guide`, '联盟研究员', 'youngster', 15, 13, [
      '联盟研究员：这里是星辉秘境最深处，星辉在这里汇聚成河。',
      '联盟研究员：梦幻只会在星纹封印解除后现身。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonDepthsMapId, 12, 1),
    portal(13, 15, ids.dungeonDepthsMapId, 13, 1)
  ],
  encounters: [
    { speciesId: 'bulbasaur', minLevel: 36, maxLevel: 38, weight: 8 },
    { speciesId: 'charmander', minLevel: 36, maxLevel: 38, weight: 8 },
    { speciesId: 'squirtle', minLevel: 36, maxLevel: 38, weight: 8 },
    { speciesId: 'snorlax', minLevel: 40, maxLevel: 42, weight: 12 },
    { speciesId: 'lapras', minLevel: 40, maxLevel: 42, weight: 10 },
    { speciesId: 'dragonite', minLevel: 41, maxLevel: 43, weight: 10 },
    { speciesId: 'dragonair', minLevel: 40, maxLevel: 42, weight: 12 },
    { speciesId: 'gyarados', minLevel: 40, maxLevel: 42, weight: 8 },
    { speciesId: 'venusaur', minLevel: 41, maxLevel: 43, weight: 6 },
    { speciesId: 'charizard', minLevel: 41, maxLevel: 43, weight: 6 },
    { speciesId: 'blastoise', minLevel: 41, maxLevel: 43, weight: 6 },
    { speciesId: 'mewtwo', minLevel: 43, maxLevel: 45, weight: 6 }
  ],
  encounterChance: 0.3
};

const storyNpcs: MainlineStoryNpc[] = [
  {
    id: 'champion-route1-trainer',
    name: '试炼守护者小曜',
    sprite: 'youngster',
    trainerTitle: '冠军试炼山道 · 试炼守护者',
    mapId: ids.route1MapId,
    x: 6,
    y: 4,
    dialogue: [
      '试炼守护者小曜：这条试炼山道是冠军之路的第一道门槛。',
      '试炼守护者小曜：想继续北行，先接住我全力以赴的题目吧！'
    ],
    postDefeatDialogue: [
      '试炼守护者小曜：你的回答无懈可击！',
      '试炼守护者小曜：前面还有火箭队巡逻兵，别大意。'
    ],
    team: [
      { speciesId: 'alakazam', level: 37 },
      { speciesId: 'arcanine', level: 38 }
    ],
    flag: FLAG.route1Trainer,
    action: 'trainer',
    requireFlag: FLAG.cityRocket,
    blockedDialogue: [
      '试炼守护者小曜：先帮我们赶走冠军之路上的火箭队残党，我才能开始试炼。'
    ]
  },
  {
    id: 'champion-route2-rocket',
    name: '火箭队巡逻兵',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 星辉坡巡逻兵',
    mapId: ids.route2MapId,
    x: 17,
    y: 5,
    dialogue: [
      '火箭队巡逻兵：星辉秘境的星辉能量归火箭队了！',
      '火箭队巡逻兵：想过去？先答对暗号题，再打赢我！'
    ],
    postDefeatDialogue: [
      '火箭队巡逻兵：可恶，星光晃得我睁不开眼……',
      '火箭队巡逻兵：秘境入口还有我们的人守着，你别得意！'
    ],
    team: [
      { speciesId: 'golbat', level: 38 },
      { speciesId: 'weezing', level: 39 }
    ],
    flag: FLAG.route2Rocket,
    action: 'rocket',
    requireFlag: FLAG.route1Trainer,
    blockedDialogue: [
      '火箭队巡逻兵：试炼守护者还没认可你？那就别想从我这里过去！'
    ]
  },
  {
    id: 'champion-entry-rocket',
    name: '火箭队秘境哨兵',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 秘境哨兵',
    mapId: ids.dungeonEntryMapId,
    x: 12,
    y: 9,
    dialogue: [
      '火箭队秘境哨兵：星辉秘境石碑的秘密属于火箭队，闲人免进！',
      '火箭队秘境哨兵：想靠近石碑？先问过我的宝可梦！'
    ],
    postDefeatDialogue: [
      '火箭队秘境哨兵：怎么可能……石碑的暗号被你看穿了？',
      '火箭队秘境哨兵：深层还有队长等着你呢！'
    ],
    team: [
      { speciesId: 'golbat', level: 39 },
      { speciesId: 'koffing', level: 40 }
    ],
    flag: FLAG.entryRocketeer,
    action: 'rocket',
    requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket],
    blockedDialogue: [
      '火箭队秘境哨兵：没有试炼山道训练家和巡逻兵的“通关证明”，我可不会让你靠近石碑！'
    ]
  },
  {
    id: 'champion-depths-rocket',
    name: '火箭队星冕队长',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 星冕队长',
    mapId: ids.dungeonDepthsMapId,
    x: 10,
    y: 6,
    dialogue: [
      '火箭队星冕队长：深层的星辉能量能改写整本单词书！',
      '火箭队星冕队长：你居然能读懂入口石碑？那就更不能放你过去了！'
    ],
    postDefeatDialogue: [
      '火箭队星冕队长：我的星辉都被你打散了……',
      '火箭队星冕队长：核心的星纹封印会把你永远困在这里！'
    ],
    team: [
      { speciesId: 'nidoking', level: 40 },
      { speciesId: 'rhydon', level: 41 }
    ],
    flag: FLAG.depthsRocketeer,
    action: 'rocket',
    requireFlag: FLAG.entryTablet,
    blockedDialogue: [
      '火箭队星冕队长：石碑的暗号还没解开？先去读懂入口石碑再来送死！'
    ]
  }
];

const trainerFlags = [
  'championGymTrainer1Defeated',
  'championGymTrainer2Defeated',
  'championGymTrainer3Defeated'
];

export const chapter8Blueprint: ChapterBlueprint = {
  mainline: {
    chapterId: 'chapter-8-champion',
    worldId: 'world-champion',
    slug: 'champion',
    order: 8,
    cityMapId: ids.cityMapId,
    gymMapId: ids.gymMapId,
    dungeonMapId: ids.dungeonMapId,
    cityName: '冠军之路',
    citySubtitle: '六年级下册 · 通向冠军殿堂的最后试炼',
    gymTitle: '冠军殿堂',
    gymSubtitle: '精英四天王与冠军青绿 · 最终试炼殿堂',
    gymBadgeLabel: '冠军徽章',
    signText: '冠军之路 · 最终试炼',
    guideDialogue,
    gymGuideDialogue,
    dungeonName: '冠军星辉秘境',
    dungeonBossName: '守关者·星冕',
    dungeonBossTitle: '星辉秘境 · 最终守关 Boss',
    bossFlag: FLAG.boss,
    altarName: '梦幻',
    altarFlag: FLAG.altar,
    leaderFlag: FLAG.leader,
    requiredBadges: ['boulder', 'cascade', 'thunder', 'rainbow', 'soul', 'volcano', 'marsh'],
    trainerFlags,
    trainers: [
      {
        id: 'champion-gym-trainer-1',
        name: '殿堂精英小慧',
        sprite: 'girl',
        trainerTitle: '冠军殿堂 · 超能精英',
        x: 8,
        y: 10,
        dialogue: [
          '殿堂精英小慧：冠军殿堂不接受任何侥幸。',
          '殿堂精英小慧：让我看看你的专注力！'
        ],
        postDefeatDialogue: ['殿堂精英小慧：真是冷静而准确的判断。'],
        team: [{ speciesId: 'alakazam', level: 36 }],
        flag: trainerFlags[0]
      },
      {
        id: 'champion-gym-trainer-2',
        name: '殿堂精英小波',
        sprite: 'man',
        trainerTitle: '冠军殿堂 · 水系精英',
        x: 18,
        y: 10,
        dialogue: [
          '殿堂精英小波：水能载舟，也能淹没犹豫。',
          '殿堂精英小波：来吧，证明你的实力！'
        ],
        postDefeatDialogue: ['殿堂精英小波：漂亮，青绿冠军在等你。'],
        team: [
          { speciesId: 'gyarados', level: 37 },
          { speciesId: 'exeggutor', level: 37 }
        ],
        flag: trainerFlags[1]
      },
      {
        id: 'champion-gym-trainer-3',
        name: '殿堂精英小焰',
        sprite: 'youngster',
        trainerTitle: '冠军殿堂 · 火系精英',
        x: 13,
        y: 12,
        dialogue: [
          '殿堂精英小焰：最终冠军青绿就在殿堂深处。',
          '殿堂精英小焰：先通过我这一关！'
        ],
        postDefeatDialogue: ['殿堂精英小焰：好！去吧，冠军就在正前方。'],
        team: [
          { speciesId: 'charizard', level: 38 },
          { speciesId: 'rhydon', level: 38 }
        ],
        flag: trainerFlags[2]
      }
    ],
    leader: {
      id: 'champion-leader-blue',
      name: '青绿',
      sprite: 'man',
      trainerTitle: '宝可梦联盟冠军 · 青绿',
      dialogue: [
        '青绿：哼，你终于走到这里了。',
        '青绿：作为冠军，我会用最强的阵容来迎接你的最终挑战！'
      ],
      postDefeatDialogue: [
        '青绿：……竟然真的输给了你。',
        '青绿：这枚冠军徽章属于你。去吧，星辉秘境还有最后的试炼在等你。'
      ],
      team: [
        { speciesId: 'pidgeot', level: 38 },
        { speciesId: 'alakazam', level: 39 },
        { speciesId: 'rhydon', level: 40 },
        { speciesId: 'gyarados', level: 42 },
        { speciesId: 'arcanine', level: 44 }
      ],
      flag: FLAG.leader,
      badgeId: 'champion',
      rewardCoins: 5000,
      blockedDialogue: [
        '青绿：先集齐前七枚徽章，战胜殿堂里的三位精英训练家，并处理完星辉秘境深层的异动，再来挑战我。'
      ]
    },
    leaderRequireFlags: [FLAG.entryTablet, FLAG.depthsRocketeer],
    storyNpc: {
      id: 'champion-rocket',
      name: '火箭队残党头目',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 残党头目',
      x: 18,
      y: 12,
      dialogue: [
        '火箭队残党头目：冠军之路的星辉能量归火箭队了！',
        '火箭队残党头目：最后一步，绝不能让你破坏计划！'
      ],
      postDefeatDialogue: [
        '火箭队残党头目：可恶，连冠军之路都挡不住你……',
        '火箭队残党头目：试炼山道上的伙伴会替我拦住你的！'
      ],
      team: [
        { speciesId: 'weezing', level: 38 },
        { speciesId: 'nidoking', level: 39 }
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
    '冠军之路',
    '冠军宝可梦中心',
    '冠军友好商店',
    '冠军殿堂',
    '冠军试炼山道 · 南段',
    '冠军试炼山道 · 星辉坡',
    '星辉秘境 · 入口',
    '星辉秘境 · 星陨深层',
    '星辉秘境 · 星辉祭坛'
  ],
  note: '第 8 章「冠军篇」最终章节完整可玩蓝图：冠军之路（含宝可梦中心、友好商店、冠军殿堂）、试炼山道两段与星辉秘境三层（入口/星陨深层/星辉祭坛）。主线流程为冠军广场火箭队 → 试炼守护者 → 巡逻兵 → 秘境哨兵与石碑 → 星冕队长 → 殿堂三位精英训练家与冠军青绿 → 守关者·星冕 → 梦幻祭坛；需要前七枚徽章，物种均取自现有图鉴，无新增词表或音频。'
};
