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

const ids = chapterMapIdsFor('vermilion', 'world-vermilion');

const FLAG = {
  cityRocket: 'vermilionRocketDefeated',
  route1Trainer: 'vermilionRoute1TrainerDefeated',
  route2Rocket: 'vermilionRoute2RocketDefeated',
  entryRocketeer: 'vermilionEntryRocketeerDefeated',
  entryTablet: 'vermilionEntryTabletRead',
  depthsRocketeer: 'vermilionDepthsRocketeerDefeated',
  leader: 'vermilionLeaderDefeated',
  boss: 'vermilionDungeonBossDefeated',
  altar: 'vermilionDungeonElectabuzzCaught'
} as const;

const guideDialogue = [
  '星界向导：欢迎来到枯叶市，港口的汽笛和雷云总是一起响起。',
  '星界向导：枯叶道馆的馆主马志士是雷电专家，想挑战他得先拿到蓝色徽章并战胜馆内三位训练家。',
  '星界向导：城西的港口步道通往雷鸣矿道。先处理掉码头上的火箭队，再去矿道深处看看吧。'
];

const gymGuideDialogue = [
  '道馆助手：马志士馆主在雷电场地最深处等你。',
  '道馆助手：先战胜三位训练家，并带回雷鸣矿道深层的调查结果，再挑战馆主吧。'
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
  building(cityTerrain, 2, 2, 7, 4, '枯叶道馆', 'gym', 5, 5),
  building(cityTerrain, 17, 2, 7, 4, '枯叶宝可梦中心', 'center', 20, 5),
  building(cityTerrain, 15, 7, 6, 4, '枯叶友好商店', 'mart', 18, 10),
  building(cityTerrain, 2, 7, 7, 4, '码头小屋', 'house', 5, 10)
];

const cityMap: ChapterMapSeed = {
  id: ids.cityMapId,
  name: '枯叶市',
  subtitle: '四年级上册 · 港口与雷电交汇的城市',
  terrain: cityTerrain,
  buildings: cityBuildings,
  props: [
    {
      x: 10,
      y: 10,
      kind: 'sign',
      text: '枯叶市 · 雷鸣码头：西北是枯叶道馆，东北是宝可梦中心，东南是友好商店。'
    },
    { x: 11, y: 9, kind: 'flower' },
    { x: 15, y: 4, kind: 'flower' },
    { x: 22, y: 8, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.cityMapId}-guide`, '星界向导', 'girl', 14, 12, guideDialogue, { action: 'hint' }),
    npc(`${ids.cityMapId}-resident`, '港口水手', 'man', 8, 12, [
      '港口水手：枯叶港的汽笛声一响，全城的电流好像都在跟着节奏跳。',
      '港口水手：马志士馆主常说，答题要像闪电一样快、一样准。'
    ], { action: 'hint' }),
    npc(`${ids.cityMapId}-sailor`, '码头管理员', 'man', 16, 11, [
      '码头管理员：最近有火箭队在码头附近搬运可疑的箱子。',
      '码头管理员：他们身上带着电击的焦味，去城西的港口步道看看吧。'
    ], { action: 'hint' })
  ],
  portals: [portal(1, 12, ids.route1MapId, 12, 14)],
  encounters: [
    { speciesId: 'pikachu', minLevel: 18, maxLevel: 20, weight: 20 },
    { speciesId: 'voltorb', minLevel: 18, maxLevel: 20, weight: 20 },
    { speciesId: 'magnemite', minLevel: 18, maxLevel: 20, weight: 20 },
    { speciesId: 'rattata', minLevel: 18, maxLevel: 20, weight: 20 },
    { speciesId: 'pidgey', minLevel: 18, maxLevel: 20, weight: 20 }
  ],
  encounterChance: 0.21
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
  name: '枯叶道馆',
  subtitle: '电系道馆 · 馆主马志士的雷鸣场地',
  terrain: gymTerrain,
  props: [
    {
      x: 12,
      y: 2,
      kind: 'sign',
      text: '枯叶道馆 · 电系：先通过三位训练家的考验，再挑战馆主马志士。'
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
  name: '枯叶港口步道 · 南段',
  subtitle: '海港灯影与草地组成的南段步道',
  terrain: route1Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '枯叶港口步道：北行通往雷鸣矿道入口，留意电系宝可梦。'
    },
    { x: 5, y: 8, kind: 'flower' },
    { x: 19, y: 3, kind: 'flower' },
    { x: 20, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route1MapId}-hint`, '港口少年', 'youngster', 9, 4, [
      '港口少年：电系宝可梦在码头步道可不少见，答题时别被“磁力”吸走注意力。',
      '港口少年：前面的电工小岚只和赶走码头火箭队的人交手。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.cityMapId, 1, 12),
    portal(13, 15, ids.cityMapId, 1, 12),
    portal(12, 0, ids.route2MapId, 12, 14),
    portal(13, 0, ids.route2MapId, 13, 14)
  ],
  encounters: [
    { speciesId: 'pikachu', minLevel: 19, maxLevel: 21, weight: 15 },
    { speciesId: 'voltorb', minLevel: 19, maxLevel: 21, weight: 20 },
    { speciesId: 'magnemite', minLevel: 19, maxLevel: 21, weight: 20 },
    { speciesId: 'rattata', minLevel: 19, maxLevel: 20, weight: 15 },
    { speciesId: 'pidgey', minLevel: 19, maxLevel: 20, weight: 15 },
    { speciesId: 'grimer', minLevel: 20, maxLevel: 21, weight: 10 },
    { speciesId: 'sandshrew', minLevel: 20, maxLevel: 21, weight: 5 }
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
  name: '枯叶港口步道 · 雷鸣坡',
  subtitle: '雷云低垂的北段港口坡道',
  terrain: route2Terrain,
  props: [
    {
      x: 11,
      y: 13,
      kind: 'sign',
      text: '枯叶港口步道 · 雷鸣坡：前方是雷鸣矿道入口，请做好准备。'
    },
    { x: 8, y: 3, kind: 'flower' },
    { x: 18, y: 8, kind: 'flower' },
    { x: 19, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.route2MapId}-hint`, '避雷少女', 'girl', 8, 10, [
      '避雷少女：雷鸣坡的雷云很低，电系宝可梦会变得特别精神。',
      '避雷少女：火箭队巡逻兵守在东北边，矿道入口就在他身后。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route1MapId, 12, 1),
    portal(13, 15, ids.route1MapId, 13, 1),
    portal(12, 0, ids.dungeonEntryMapId, 12, 14, FLAG.route2Rocket, '火箭队巡逻兵挡住了通往雷鸣矿道的路，先击败他！'),
    portal(13, 0, ids.dungeonEntryMapId, 13, 14, FLAG.route2Rocket, '火箭队巡逻兵挡住了通往雷鸣矿道的路，先击败他！')
  ],
  encounters: [
    { speciesId: 'pikachu', minLevel: 20, maxLevel: 22, weight: 15 },
    { speciesId: 'voltorb', minLevel: 20, maxLevel: 22, weight: 20 },
    { speciesId: 'magnemite', minLevel: 20, maxLevel: 22, weight: 20 },
    { speciesId: 'rattata', minLevel: 20, maxLevel: 21, weight: 10 },
    { speciesId: 'pidgey', minLevel: 20, maxLevel: 21, weight: 10 },
    { speciesId: 'grimer', minLevel: 21, maxLevel: 22, weight: 10 },
    { speciesId: 'magneton', minLevel: 22, maxLevel: 24, weight: 10 },
    { speciesId: 'voltorb', minLevel: 21, maxLevel: 23, weight: 5 }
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
  name: '雷鸣矿道 · 入口',
  subtitle: '矿灯与电流火花闪烁的矿道入口',
  terrain: entryTerrain,
  props: [
    {
      x: 13,
      y: 3,
      kind: 'rock',
      text: '雷鸣矿道石碑：只有通过港口步道试炼的勇者，才能唤醒通往矿道深层的地脉。',
      requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket, FLAG.entryRocketeer],
      blockedMessage: '石碑上的雷纹黯淡无光：先通过港口步道的训练家与火箭队试炼。',
      setFlag: FLAG.entryTablet
    },
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 15, y: 12, kind: 'flower' }
  ],
  npcs: [
    npc(`${ids.dungeonEntryMapId}-guide`, '矿道向导', 'youngster', 14, 13, [
      '矿道向导：矿道入口的石碑记着雷鸣矿道的古老暗号。',
      '矿道向导：先击败守在矿道里的火箭队，再解读石碑才能进入深层。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.route2MapId, 12, 1),
    portal(13, 15, ids.route2MapId, 13, 1),
    portal(12, 0, ids.dungeonDepthsMapId, 12, 14, FLAG.entryTablet, '矿道的电闸封住了去路，先解读入口的石碑。'),
    portal(13, 0, ids.dungeonDepthsMapId, 13, 14, FLAG.entryTablet, '矿道的电闸封住了去路，先解读入口的石碑。')
  ],
  encounters: [
    { speciesId: 'zubat', minLevel: 20, maxLevel: 22, weight: 20 },
    { speciesId: 'geodude', minLevel: 20, maxLevel: 22, weight: 25 },
    { speciesId: 'voltorb', minLevel: 20, maxLevel: 22, weight: 20 },
    { speciesId: 'magnemite', minLevel: 20, maxLevel: 22, weight: 15 },
    { speciesId: 'onix', minLevel: 21, maxLevel: 23, weight: 10 },
    { speciesId: 'magneton', minLevel: 22, maxLevel: 24, weight: 5 },
    { speciesId: 'electabuzz', minLevel: 23, maxLevel: 25, weight: 5 }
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
  name: '雷鸣矿道 · 电流深层',
  subtitle: '电流在矿脉间穿梭的深层矿道',
  terrain: depthsTerrain,
  props: [
    { x: 5, y: 3, kind: 'lamp' },
    { x: 20, y: 3, kind: 'lamp' },
    { x: 4, y: 12, kind: 'flower' },
    { x: 21, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(`${ids.dungeonDepthsMapId}-guide`, '矿道工程师', 'man', 14, 13, [
      '矿道工程师：深层的电流能点亮整座矿道，也能照出每个单词的拼写。',
      '矿道工程师：火箭队雷弧队长正在深处收集电流，小心他的宝可梦。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonEntryMapId, 12, 1),
    portal(13, 15, ids.dungeonEntryMapId, 13, 1),
    portal(12, 0, ids.dungeonMapId, 12, 14, FLAG.leader, '雷鸣祭坛的封印尚未解除：先取得橙色徽章，才能进入雷鸣矿道核心。'),
    portal(13, 0, ids.dungeonMapId, 13, 14, FLAG.leader, '雷鸣祭坛的封印尚未解除：先取得橙色徽章，才能进入雷鸣矿道核心。')
  ],
  encounters: [
    { speciesId: 'zubat', minLevel: 21, maxLevel: 23, weight: 10 },
    { speciesId: 'golbat', minLevel: 22, maxLevel: 24, weight: 10 },
    { speciesId: 'geodude', minLevel: 21, maxLevel: 23, weight: 20 },
    { speciesId: 'voltorb', minLevel: 21, maxLevel: 23, weight: 20 },
    { speciesId: 'magnemite', minLevel: 21, maxLevel: 23, weight: 15 },
    { speciesId: 'magneton', minLevel: 23, maxLevel: 25, weight: 10 },
    { speciesId: 'electabuzz', minLevel: 24, maxLevel: 26, weight: 10 },
    { speciesId: 'onix', minLevel: 22, maxLevel: 24, weight: 5 }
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
  name: '雷鸣矿道 · 雷鸣祭坛',
  subtitle: '守关者与电击兽沉睡的雷鸣祭坛',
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
      text: '雷鸣祭坛上，电击兽卷起耀眼的电弧现身！',
      caughtText: '祭坛已经安静下来，电击兽的力量已经与你同在。',
      requireFlag: FLAG.boss,
      blockedMessage: '祭坛被强大的雷纹封印笼罩。先击败守关者·雷弧。',
      staticSpeciesId: 'electabuzz',
      staticLevel: 30,
      setFlag: FLAG.altar
    }
  ],
  npcs: [
    npc('vermilion-dungeon-boss', '守关者·雷弧', 'rocket', 13, 6, [
      '守关者·雷弧：雷鸣矿道的电流会记住每一个单词的节奏。',
      '守关者·雷弧：看看你的头脑能不能跑赢这道闪电！'
    ], {
      action: 'boss',
      trainerTitle: '雷鸣矿道 · 守关 Boss',
      enemyTeam: [
        { speciesId: 'electrode', level: 22 },
        { speciesId: 'magneton', level: 23 },
        { speciesId: 'raichu', level: 24 }
      ],
      postDefeatDialogue: [
        '守关者·雷弧：好快的反应……雷纹已经解除，去面对电击兽吧。'
      ],
      setFlag: FLAG.boss
    }),
    npc(`${ids.dungeonMapId}-guide`, '矿道工程师', 'youngster', 15, 13, [
      '矿道工程师：这里是雷鸣矿道最深处，电流余波很强。',
      '矿道工程师：电击兽只会在雷鸣最盛时出现。'
    ], { action: 'hint' })
  ],
  portals: [
    portal(12, 15, ids.dungeonDepthsMapId, 12, 1),
    portal(13, 15, ids.dungeonDepthsMapId, 13, 1)
  ],
  encounters: [
    { speciesId: 'pikachu', minLevel: 21, maxLevel: 23, weight: 12 },
    { speciesId: 'voltorb', minLevel: 21, maxLevel: 23, weight: 15 },
    { speciesId: 'magnemite', minLevel: 21, maxLevel: 23, weight: 15 },
    { speciesId: 'magneton', minLevel: 23, maxLevel: 25, weight: 12 },
    { speciesId: 'electabuzz', minLevel: 24, maxLevel: 26, weight: 12 },
    { speciesId: 'geodude', minLevel: 22, maxLevel: 24, weight: 10 },
    { speciesId: 'graveler', minLevel: 23, maxLevel: 25, weight: 8 },
    { speciesId: 'golbat', minLevel: 23, maxLevel: 25, weight: 8 },
    { speciesId: 'grimer', minLevel: 22, maxLevel: 24, weight: 5 },
    { speciesId: 'onix', minLevel: 24, maxLevel: 26, weight: 3 }
  ],
  encounterChance: 0.29
};

const storyNpcs: MainlineStoryNpc[] = [
  {
    id: 'vermilion-route1-trainer',
    name: '港口电工小岚',
    sprite: 'girl',
    trainerTitle: '枯叶港口步道 · 港口电工',
    mapId: ids.route1MapId,
    x: 6,
    y: 4,
    dialogue: [
      '港口电工小岚：这条港口步道的电路都是我检查的。',
      '港口电工小岚：想继续北行，先跟上电光的答题节奏！'
    ],
    postDefeatDialogue: [
      '港口电工小岚：你的反应比闪电还快！',
      '港口电工小岚：前面还有火箭队巡逻兵，别大意。'
    ],
    team: [
      { speciesId: 'voltorb', level: 19 },
      { speciesId: 'magnemite', level: 20 }
    ],
    flag: FLAG.route1Trainer,
    action: 'trainer',
    requireFlag: FLAG.cityRocket,
    blockedDialogue: [
      '港口电工小岚：先帮我们处理掉码头上的火箭队，我才能放心和你切磋。'
    ]
  },
  {
    id: 'vermilion-route2-rocket',
    name: '火箭队巡逻兵',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 港口巡逻兵',
    mapId: ids.route2MapId,
    x: 17,
    y: 5,
    dialogue: [
      '火箭队巡逻兵：雷鸣矿道的电流归火箭队了！',
      '火箭队巡逻兵：想过去？先答对暗号题，再打赢我！'
    ],
    postDefeatDialogue: [
      '火箭队巡逻兵：可恶，电得我头发都竖起来了……',
      '火箭队巡逻兵：矿道入口还有我们的人守着，你别得意！'
    ],
    team: [
      { speciesId: 'ekans', level: 20 },
      { speciesId: 'zubat', level: 21 }
    ],
    flag: FLAG.route2Rocket,
    action: 'rocket',
    requireFlag: FLAG.route1Trainer,
    blockedDialogue: [
      '火箭队巡逻兵：港口电工还没认可你？那就别想从我这里过去！'
    ]
  },
  {
    id: 'vermilion-entry-rocket',
    name: '火箭队矿道哨兵',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 矿道哨兵',
    mapId: ids.dungeonEntryMapId,
    x: 12,
    y: 9,
    dialogue: [
      '火箭队矿道哨兵：雷鸣矿道石碑的秘密属于火箭队，闲人免进！',
      '火箭队矿道哨兵：想靠近石碑？先问过我的宝可梦！'
    ],
    postDefeatDialogue: [
      '火箭队矿道哨兵：怎么可能……石碑的暗号被你看穿了？',
      '火箭队矿道哨兵：深层还有队长等着你呢！'
    ],
    team: [
      { speciesId: 'golbat', level: 21 },
      { speciesId: 'koffing', level: 22 }
    ],
    flag: FLAG.entryRocketeer,
    action: 'rocket',
    requireFlags: [FLAG.route1Trainer, FLAG.route2Rocket],
    blockedDialogue: [
      '火箭队矿道哨兵：没有港口步道训练家和巡逻兵的“通关证明”，我可不会让你靠近石碑！'
    ]
  },
  {
    id: 'vermilion-depths-rocket',
    name: '火箭队雷弧队长',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 雷弧队长',
    mapId: ids.dungeonDepthsMapId,
    x: 10,
    y: 6,
    dialogue: [
      '火箭队雷弧队长：深层的电流能拼出整本单词书！',
      '火箭队雷弧队长：你居然能读懂入口石碑？那就更不能放你过去了！'
    ],
    postDefeatDialogue: [
      '火箭队雷弧队长：我的电流回路都断了……',
      '火箭队雷弧队长：核心的雷纹封印会把你永远困在这里！'
    ],
    team: [
      { speciesId: 'arbok', level: 22 },
      { speciesId: 'weezing', level: 23 }
    ],
    flag: FLAG.depthsRocketeer,
    action: 'rocket',
    requireFlag: FLAG.entryTablet,
    blockedDialogue: [
      '火箭队雷弧队长：石碑的暗号还没解开？先去读懂入口石碑再来送死！'
    ]
  }
];

const trainerFlags = [
  'vermilionGymTrainer1Defeated',
  'vermilionGymTrainer2Defeated',
  'vermilionGymTrainer3Defeated'
];

export const chapter3Blueprint: ChapterBlueprint = {
  mainline: {
    chapterId: 'chapter-3-vermilion',
    worldId: 'world-vermilion',
    slug: 'vermilion',
    order: 3,
    cityMapId: ids.cityMapId,
    gymMapId: ids.gymMapId,
    dungeonMapId: ids.dungeonMapId,
    cityName: '枯叶市',
    citySubtitle: '四年级上册 · 港口与雷电交汇的城市',
    gymTitle: '枯叶道馆',
    gymSubtitle: '电系道馆 · 馆主马志士的雷鸣场地',
    gymBadgeLabel: '橙色徽章',
    signText: '枯叶市 · 雷鸣码头',
    guideDialogue,
    gymGuideDialogue,
    dungeonName: '枯叶雷鸣矿道',
    dungeonBossName: '守关者·雷弧',
    dungeonBossTitle: '雷鸣矿道 · 守关 Boss',
    bossFlag: FLAG.boss,
    altarName: '电击兽',
    altarFlag: FLAG.altar,
    leaderFlag: FLAG.leader,
    requiredBadges: ['cascade'],
    trainerFlags,
    trainers: [
      {
        id: 'vermilion-gym-trainer-1',
        name: '码头工人阿电',
        sprite: 'man',
        trainerTitle: '枯叶道馆 · 码头工人',
        x: 8,
        y: 10,
        dialogue: [
          '码头工人阿电：雷电来的速度，比你翻书还快！',
          '码头工人阿电：接招吧！'
        ],
        postDefeatDialogue: ['码头工人阿电：你的反应不赖嘛。'],
        team: [{ speciesId: 'voltorb', level: 20 }],
        flag: trainerFlags[0]
      },
      {
        id: 'vermilion-gym-trainer-2',
        name: '学徒小雷',
        sprite: 'youngster',
        trainerTitle: '枯叶道馆 · 学徒',
        x: 18,
        y: 10,
        dialogue: [
          '学徒小雷：马志士馆主可是很严格的。',
          '学徒小雷：先看看你能不能跟上电光节奏！'
        ],
        postDefeatDialogue: ['学徒小雷：好厉害，我再去多背几个单词。'],
        team: [{ speciesId: 'magnemite', level: 21 }],
        flag: trainerFlags[1]
      },
      {
        id: 'vermilion-gym-trainer-3',
        name: '水手阿雷',
        sprite: 'girl',
        trainerTitle: '枯叶道馆 · 水手',
        x: 13,
        y: 12,
        dialogue: [
          '水手阿雷：闪电可不会手下留情！',
          '水手阿雷：来吧，最后的道馆预备战！'
        ],
        postDefeatDialogue: ['水手阿雷：馆主就在前面，加油！'],
        team: [
          { speciesId: 'pikachu', level: 21 },
          { speciesId: 'magneton', level: 22 }
        ],
        flag: trainerFlags[2]
      }
    ],
    leader: {
      id: 'vermilion-leader-surge',
      name: '马志士',
      sprite: 'man',
      trainerTitle: '枯叶道馆馆主 · 马志士',
      dialogue: [
        '马志士：我是枯叶道馆的馆主马志士。',
        '马志士：在我的雷电面前，单词题也得加速运转！'
      ],
      postDefeatDialogue: [
        '马志士：哈哈，痛快！你的实力值得这枚橙色徽章。',
        '马志士：雷鸣矿道里还有更强的闪电在等你！'
      ],
      team: [
        { speciesId: 'voltorb', level: 21 },
        { speciesId: 'pikachu', level: 22 },
        { speciesId: 'raichu', level: 25 }
      ],
      flag: FLAG.leader,
      badgeId: 'thunder',
      rewardCoins: 1800,
      blockedDialogue: [
        '马志士：先去拿到蓝色徽章，战胜道馆里的三位训练家，并处理完雷鸣矿道深层的异动，才有资格挑战我！'
      ]
    },
    leaderRequireFlags: [FLAG.entryTablet, FLAG.depthsRocketeer],
    storyNpc: {
      id: 'vermilion-rocket',
      name: '火箭队码头队员',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 码头队员',
      x: 18,
      y: 12,
      dialogue: [
        '火箭队码头队员：码头上的货物被我们接管了！',
        '火箭队码头队员：识相的就别多管闲事！'
      ],
      postDefeatDialogue: [
        '火箭队码头队员：可恶，撤退！',
        '火箭队码头队员：港口步道上的伙伴会替我拦住你的！'
      ],
      team: [
        { speciesId: 'grimer', level: 19 },
        { speciesId: 'koffing', level: 20 }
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
    '枯叶市',
    '枯叶宝可梦中心',
    '枯叶友好商店',
    '枯叶道馆',
    '枯叶港口步道 · 南段',
    '枯叶港口步道 · 雷鸣坡',
    '雷鸣矿道 · 入口',
    '雷鸣矿道 · 电流深层',
    '雷鸣矿道 · 雷鸣祭坛'
  ],
  note: '第 3 章「枯叶篇」完整可玩蓝图：枯叶市（含宝可梦中心、友好商店、枯叶道馆）、港口步道两段与雷鸣矿道三层（入口/电流深层/雷鸣祭坛）。主线流程为城市码头火箭队 → 港口电工 → 巡逻兵 → 矿道哨兵与石碑 → 雷弧队长 → 枯叶道馆三位训练家与馆主马志士 → 守关者·雷弧 → 电击兽祭坛；物种均取自现有图鉴，无新增词表或音频。'
};
