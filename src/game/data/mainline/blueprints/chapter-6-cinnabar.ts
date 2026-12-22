import { chapterMapIdsFor, type ChapterBlueprint, type ChapterMapSeed } from '../schema';
import { baseTown, building, caveBase, fillRect, indoorBase, npc, portal } from '../helpers';

const ids = chapterMapIdsFor('cinnabar', 'world-cinnabar');

const cityName = '红莲镇';
const gymTitle = '红莲道馆';
const dungeonName = '红莲熔岩古窟';
const signText = '红莲镇 · 熔岩温泉';
const bossFlag = 'cinnabarDungeonBossDefeated';
const altarFlag = 'cinnabarDungeonMoltresCaught';

const guideDialogue = [
  '星界向导：欢迎来到红莲镇，这里的火山温泉远近闻名。',
  '星界向导：红莲道馆的夏伯馆主是老练的火系训练家，答题时千万别被火焰吓乱节奏。',
  '星界向导：先解决镇上的火箭队，再沿西边熔岩小径向北平穿过温泉山谷，到古窟入口读懂石碑。'
];

const gymGuideDialogue = [
  '道馆助手：夏伯馆主的火焰热情又猛烈，先战胜三位训练家吧！',
  '道馆助手：馆主只接受集齐粉红徽章、并解开古窟石碑试炼的挑战者。'
];

// ── 红莲镇 ────────────────────────────────────────────────────────────────
const cityTerrain = baseTown();
fillRect(cityTerrain, 10, 2, 2, 3, 'G');
fillRect(cityTerrain, 2, 13, 7, 2, 'G');
fillRect(cityTerrain, 16, 13, 6, 2, 'G');
fillRect(cityTerrain, 12, 1, 2, 14, 'p');
fillRect(cityTerrain, 3, 11, 20, 2, 'p');
fillRect(cityTerrain, 3, 6, 10, 1, 'p');
fillRect(cityTerrain, 14, 6, 8, 1, 'p');
fillRect(cityTerrain, 0, 12, 3, 1, 'p');
fillRect(cityTerrain, 10, 7, 2, 2, 'W');
cityTerrain[7][9] = 'f';
cityTerrain[9][10] = 'f';
cityTerrain[9][11] = 'f';
cityTerrain[8][14] = 'f';
cityTerrain[9][14] = 'f';

const cityBuildings = [
  building(cityTerrain, 2, 2, 7, 4, '红莲道馆', 'gym', 5, 5),
  building(cityTerrain, 17, 2, 7, 4, '宝可梦中心', 'center', 20, 5),
  building(cityTerrain, 15, 7, 6, 4, '友好商店', 'mart', 18, 10),
  building(cityTerrain, 2, 7, 7, 4, '温泉旅馆', 'house', 5, 10)
];

const cityMap: ChapterMapSeed = {
  id: ids.cityMapId,
  name: cityName,
  subtitle: '五年级下册 · 火山与温泉环绕的海岛小镇',
  terrain: cityTerrain,
  buildings: cityBuildings,
  props: [
    { x: 10, y: 10, kind: 'sign', text: signText },
    { x: 14, y: 9, kind: 'flower' },
    { x: 9, y: 8, kind: 'rock' },
    { x: 11, y: 12, kind: 'lamp' }
  ],
  npcs: [
    npc(`${ids.cityMapId}-guide`, '星界向导', 'girl', 14, 13, guideDialogue, { action: 'hint' }),
    npc(
      `${ids.cityMapId}-resident`,
      '温泉旅馆老板娘',
      'mom',
      7,
      12,
      [
        '温泉旅馆老板娘：泡完火山温泉，答题也会更有精神哦。',
        '温泉旅馆老板娘：西边的熔岩小径通向火山温泉山谷，再往北就是红莲熔岩古窟。'
      ],
      { action: 'hint' }
    )
  ],
  portals: [portal(0, 12, ids.route1MapId, 12, 14)],
  encounters: [
    { speciesId: 'charmander', minLevel: 23, maxLevel: 25, weight: 25 },
    { speciesId: 'geodude', minLevel: 23, maxLevel: 25, weight: 25 },
    { speciesId: 'onix', minLevel: 23, maxLevel: 25, weight: 20 },
    { speciesId: 'zubat', minLevel: 23, maxLevel: 25, weight: 30 }
  ],
  encounterChance: 0.23
};

// ── 红莲道馆 ──────────────────────────────────────────────────────────────
const gymTerrain = indoorBase('i');
fillRect(gymTerrain, 11, 2, 4, 12, 'p');
fillRect(gymTerrain, 8, 8, 10, 2, 'p');
fillRect(gymTerrain, 4, 3, 4, 2, 'W');
fillRect(gymTerrain, 18, 3, 4, 2, 'W');
fillRect(gymTerrain, 4, 11, 4, 2, 'W');
fillRect(gymTerrain, 18, 11, 4, 2, 'W');
fillRect(gymTerrain, 2, 13, 2, 1, 'f');
fillRect(gymTerrain, 22, 13, 2, 1, 'f');
gymTerrain[15][13] = 'D';

const gymMap: ChapterMapSeed = {
  id: ids.gymMapId,
  name: gymTitle,
  subtitle: '火系道馆 · 熔岩舞台上的炽热考验',
  terrain: gymTerrain,
  props: [
    { x: 12, y: 2, kind: 'sign', text: `${gymTitle} · 夏伯馆主的熔岩舞台` },
    { x: 10, y: 12, kind: 'lamp' },
    { x: 16, y: 12, kind: 'lamp' },
    { x: 21, y: 6, kind: 'rock' }
  ],
  npcs: [
    npc(
      `${ids.gymMapId}-spectator`,
      '观战训练家',
      'girl',
      18,
      13,
      [
        '观战训练家：熔岩舞台四周的岩浆池可别乱踩。',
        '观战训练家：先赢下三位道馆训练家，夏伯馆主才会认真出手。'
      ],
      { action: 'hint' }
    )
  ],
  portals: [portal(13, 15, ids.cityMapId, 5, 6)],
  isIndoor: true
};

// ── 熔岩小径 ──────────────────────────────────────────────────────────────
const route1Terrain = baseTown();
fillRect(route1Terrain, 12, 0, 2, 16, 'p');
fillRect(route1Terrain, 3, 7, 10, 1, 'p');
fillRect(route1Terrain, 14, 3, 8, 1, 'p');
fillRect(route1Terrain, 15, 11, 7, 1, 'p');
fillRect(route1Terrain, 3, 4, 7, 2, 'G');
fillRect(route1Terrain, 4, 9, 7, 2, 'G');
fillRect(route1Terrain, 15, 4, 7, 2, 'G');
fillRect(route1Terrain, 15, 10, 7, 2, 'G');
fillRect(route1Terrain, 3, 1, 5, 2, 'T');
fillRect(route1Terrain, 16, 1, 5, 1, 'T');
fillRect(route1Terrain, 4, 12, 4, 2, 'T');
fillRect(route1Terrain, 16, 12, 5, 2, 'T');
fillRect(route1Terrain, 9, 12, 3, 2, 'W');
route1Terrain[11][8] = 'f';
route1Terrain[14][11] = 'f';

const route1Map: ChapterMapSeed = {
  id: ids.route1MapId,
  name: '熔岩小径',
  subtitle: '火山脚下的赤红步道 · 连接红莲镇与火山温泉山谷',
  terrain: route1Terrain,
  props: [
    {
      x: 10,
      y: 8,
      kind: 'sign',
      text: '熔岩小径 · 向西可回红莲镇，向北通往火山温泉山谷与熔岩古窟。'
    },
    { x: 9, y: 6, kind: 'flower' },
    { x: 16, y: 11, kind: 'rock' }
  ],
  npcs: [
    npc(
      `${ids.route1MapId}-hint`,
      '小径旅行者',
      'girl',
      15,
      7,
      [
        '小径旅行者：这条小径一路向北，就能到火山温泉山谷。',
        '小径旅行者：路上有火箭队的人出没，记得先做好准备再挑战他们。'
      ],
      { action: 'hint' }
    )
  ],
  portals: [
    portal(12, 15, ids.cityMapId, 2, 12),
    portal(13, 0, ids.route2MapId, 12, 14)
  ],
  encounters: [
    { speciesId: 'growlithe', minLevel: 22, maxLevel: 24, weight: 25 },
    { speciesId: 'ponyta', minLevel: 22, maxLevel: 24, weight: 20 },
    { speciesId: 'geodude', minLevel: 22, maxLevel: 24, weight: 20 },
    { speciesId: 'pidgey', minLevel: 21, maxLevel: 23, weight: 15 },
    { speciesId: 'rattata', minLevel: 21, maxLevel: 23, weight: 10 },
    { speciesId: 'vulpix', minLevel: 23, maxLevel: 25, weight: 10 }
  ],
  encounterChance: 0.22
};

// ── 火山温泉山谷 ──────────────────────────────────────────────────────────
const route2Terrain = baseTown();
fillRect(route2Terrain, 12, 0, 2, 16, 'p');
fillRect(route2Terrain, 4, 4, 9, 1, 'p');
fillRect(route2Terrain, 14, 3, 7, 1, 'p');
fillRect(route2Terrain, 13, 10, 8, 1, 'p');
fillRect(route2Terrain, 4, 5, 7, 2, 'G');
fillRect(route2Terrain, 15, 4, 6, 2, 'G');
fillRect(route2Terrain, 4, 11, 7, 2, 'G');
fillRect(route2Terrain, 15, 11, 7, 2, 'G');
fillRect(route2Terrain, 3, 2, 4, 2, 'T');
fillRect(route2Terrain, 19, 1, 4, 2, 'T');
fillRect(route2Terrain, 3, 13, 4, 2, 'T');
fillRect(route2Terrain, 19, 13, 4, 2, 'T');
fillRect(route2Terrain, 8, 7, 3, 2, 'W');
route2Terrain[7][7] = 'R';
route2Terrain[8][7] = 'R';
route2Terrain[7][11] = 'R';
route2Terrain[8][11] = 'R';
fillRect(route2Terrain, 16, 7, 2, 2, 'W');
route2Terrain[7][15] = 'R';
route2Terrain[8][15] = 'R';
route2Terrain[7][18] = 'R';
route2Terrain[8][18] = 'R';
route2Terrain[7][14] = 'f';
route2Terrain[8][19] = 'f';

const route2Map: ChapterMapSeed = {
  id: ids.route2MapId,
  name: '火山温泉山谷',
  subtitle: '蒸汽缭绕的温泉坡道 · 熔岩古窟入口就在北端',
  terrain: route2Terrain,
  props: [
    {
      x: 10,
      y: 12,
      kind: 'sign',
      text: '火山温泉山谷 · 北端是红莲熔岩古窟入口，请勿靠近滚烫的温泉。'
    },
    { x: 20, y: 9, kind: 'flower' },
    { x: 17, y: 6, kind: 'rock' }
  ],
  npcs: [
    npc(
      `${ids.route2MapId}-hint`,
      '山谷向导',
      'girl',
      14,
      9,
      [
        '山谷向导：这里的温泉是火山地热形成的，水温高得吓人。',
        '山谷向导：一路向北就能到熔岩古窟入口，石碑上藏着打开深层的线索。'
      ],
      { action: 'hint' }
    )
  ],
  portals: [
    portal(12, 15, ids.route1MapId, 13, 1),
    portal(13, 0, ids.dungeonEntryMapId, 12, 14)
  ],
  encounters: [
    { speciesId: 'growlithe', minLevel: 24, maxLevel: 26, weight: 20 },
    { speciesId: 'ponyta', minLevel: 24, maxLevel: 26, weight: 20 },
    { speciesId: 'geodude', minLevel: 24, maxLevel: 26, weight: 20 },
    { speciesId: 'zubat', minLevel: 24, maxLevel: 26, weight: 15 },
    { speciesId: 'psyduck', minLevel: 24, maxLevel: 26, weight: 10 },
    { speciesId: 'slowpoke', minLevel: 24, maxLevel: 26, weight: 10 },
    { speciesId: 'magmar', minLevel: 26, maxLevel: 28, weight: 5 }
  ],
  encounterChance: 0.26
};

// ── 熔岩古窟入口 ──────────────────────────────────────────────────────────
const entryTerrain = caveBase();
fillRect(entryTerrain, 3, 1, 20, 13, 'c');
fillRect(entryTerrain, 12, 13, 2, 3, 'c');
fillRect(entryTerrain, 12, 0, 2, 2, 'c');
fillRect(entryTerrain, 6, 4, 2, 4, 'R');
fillRect(entryTerrain, 18, 4, 2, 4, 'R');
fillRect(entryTerrain, 4, 12, 2, 1, 'R');
fillRect(entryTerrain, 20, 12, 2, 1, 'R');
fillRect(entryTerrain, 6, 10, 3, 2, 'W');
fillRect(entryTerrain, 17, 10, 3, 2, 'W');

const entryMap: ChapterMapSeed = {
  id: ids.dungeonEntryMapId,
  name: '熔岩古窟入口',
  subtitle: '灼热岩壁间的古碑与熔岩裂隙',
  terrain: entryTerrain,
  props: [
    {
      x: 13,
      y: 4,
      kind: 'rock',
      text: '古窟石碑：只有历经小径与山谷试炼的挑战者，才能唤醒通往深层的封印。',
      requireFlags: [
        'cinnabarRoute1HikerDefeated',
        'cinnabarRoute2RangerDefeated',
        'cinnabarEntryScoutDefeated'
      ],
      blockedMessage: '石碑上的文字尚未浮现。先通过小径与山谷的试炼，并击败古窟守卫。',
      setFlag: 'cinnabarEntryTabletRead'
    },
    { x: 5, y: 2, kind: 'lamp' },
    { x: 20, y: 2, kind: 'lamp' },
    { x: 10, y: 12, kind: 'sign', text: '红莲熔岩古窟 · 入口——前方岩浆活跃，请勿独行。' }
  ],
  npcs: [
    npc(
      `${ids.dungeonEntryMapId}-hint`,
      '古窟探险队员',
      'youngster',
      15,
      13,
      [
        '古窟探险队员：洞口深处的石碑记录着打开深层的方法。',
        '古窟探险队员：先解决盘踞在洞里的火箭队，再读石碑上的文字。'
      ],
      { action: 'hint' }
    )
  ],
  portals: [
    portal(12, 15, ids.route2MapId, 12, 1),
    portal(
      12,
      0,
      ids.dungeonDepthsMapId,
      12,
      14,
      'cinnabarEntryTabletRead',
      '石壁上的熔岩封印还未解除。先查看洞口的古碑，读懂上面的文字。'
    )
  ],
  encounters: [
    { speciesId: 'zubat', minLevel: 25, maxLevel: 27, weight: 25 },
    { speciesId: 'geodude', minLevel: 25, maxLevel: 27, weight: 25 },
    { speciesId: 'onix', minLevel: 26, maxLevel: 28, weight: 15 },
    { speciesId: 'growlithe', minLevel: 25, maxLevel: 27, weight: 15 },
    { speciesId: 'magmar', minLevel: 27, maxLevel: 29, weight: 10 },
    { speciesId: 'rhyhorn', minLevel: 26, maxLevel: 28, weight: 10 }
  ],
  encounterChance: 0.26
};

// ── 熔岩古窟深层 ──────────────────────────────────────────────────────────
const depthsTerrain = caveBase();
fillRect(depthsTerrain, 3, 1, 20, 13, 'c');
fillRect(depthsTerrain, 12, 13, 2, 3, 'c');
fillRect(depthsTerrain, 12, 0, 2, 2, 'c');
fillRect(depthsTerrain, 7, 3, 2, 5, 'R');
fillRect(depthsTerrain, 17, 3, 2, 5, 'R');
fillRect(depthsTerrain, 10, 8, 6, 2, 'R');
fillRect(depthsTerrain, 4, 10, 2, 3, 'W');
fillRect(depthsTerrain, 21, 10, 2, 3, 'W');

const depthsMap: ChapterMapSeed = {
  id: ids.dungeonDepthsMapId,
  name: '熔岩古窟深层',
  subtitle: '地火奔涌的熔岩回廊 · 守关者的气息就在前方',
  terrain: depthsTerrain,
  props: [
    {
      x: 13,
      y: 4,
      kind: 'sign',
      text: '深层石碑：火焰的试炼尚未结束，守关者就在更深处。',
      setFlag: 'cinnabarDepthsRead'
    },
    { x: 5, y: 2, kind: 'lamp' },
    { x: 20, y: 2, kind: 'lamp' },
    { x: 6, y: 12, kind: 'rock' }
  ],
  npcs: [
    npc(
      `${ids.dungeonDepthsMapId}-hint`,
      '深层探险队员',
      'man',
      15,
      13,
      [
        '深层探险队员：再往前走就是守关者的地盘，热浪会越来越强。',
        '深层探险队员：击败守关者·焰岳后，祭坛的封印才会解开。'
      ],
      { action: 'hint' }
    )
  ],
  portals: [
    portal(12, 15, ids.dungeonEntryMapId, 12, 14),
    portal(12, 0, ids.dungeonMapId, 13, 14)
  ],
  encounters: [
    { speciesId: 'zubat', minLevel: 27, maxLevel: 29, weight: 20 },
    { speciesId: 'geodude', minLevel: 27, maxLevel: 29, weight: 20 },
    { speciesId: 'onix', minLevel: 28, maxLevel: 30, weight: 15 },
    { speciesId: 'magmar', minLevel: 28, maxLevel: 30, weight: 15 },
    { speciesId: 'growlithe', minLevel: 27, maxLevel: 29, weight: 10 },
    { speciesId: 'graveler', minLevel: 28, maxLevel: 30, weight: 10 },
    { speciesId: 'charmander', minLevel: 27, maxLevel: 29, weight: 10 }
  ],
  encounterChance: 0.28
};

// ── 红莲熔岩古窟（守关 Boss 与祭坛） ────────────────────────────────────
const coreTerrain = caveBase();
fillRect(coreTerrain, 3, 1, 20, 13, 'c');
fillRect(coreTerrain, 12, 13, 2, 3, 'c');
fillRect(coreTerrain, 6, 3, 2, 4, 'R');
fillRect(coreTerrain, 18, 3, 2, 4, 'R');
fillRect(coreTerrain, 6, 9, 2, 4, 'R');
fillRect(coreTerrain, 18, 9, 2, 4, 'R');
fillRect(coreTerrain, 10, 8, 6, 2, 'R');

const coreBossDialogue = [
  '守关者·焰岳：熔岩古窟的温度，会烧掉所有犹豫。',
  '守关者·焰岳：用最快的判断穿过火墙吧！'
];
const coreBossPostDefeatDialogue = [
  '守关者·焰岳：火焰平息了。祭坛已解封，火焰鸟正在等待挑战者。'
];
const coreBossTeam = [
  { speciesId: 'charizard', level: 31 },
  { speciesId: 'magmar', level: 32 },
  { speciesId: 'arcanine', level: 33 }
];
const coreGuideDialogue = [
  '探险队员：红莲熔岩古窟里热浪滚滚，要小心脚下。',
  '探险队员：击败守关者后，传说中的火焰鸟会在祭坛现身。'
];

const coreMap: ChapterMapSeed = {
  id: ids.dungeonMapId,
  name: dungeonName,
  subtitle: '炽热熔流映照着古老祭坛',
  terrain: coreTerrain,
  props: [
    { x: 5, y: 2, kind: 'lamp' },
    { x: 20, y: 2, kind: 'lamp' },
    { x: 10, y: 11, kind: 'rock' },
    {
      x: 13,
      y: 3,
      kind: 'altar',
      text: `祭坛上火焰升腾，火焰鸟现身了！`,
      caughtText: '祭坛已经安静下来，火焰鸟的力量已经与你同在。',
      requireFlag: bossFlag,
      blockedMessage: '祭坛被强大的封印笼罩。先击败守关者·焰岳。',
      staticSpeciesId: 'moltres',
      staticLevel: 50,
      setFlag: altarFlag
    }
  ],
  npcs: [
    npc('cinnabar-dungeon-boss', '守关者·焰岳', 'rocket', 13, 6, coreBossDialogue, {
      action: 'boss',
      trainerTitle: '熔岩古窟 · 守关 Boss',
      enemyTeam: coreBossTeam,
      postDefeatDialogue: coreBossPostDefeatDialogue,
      setFlag: bossFlag
    }),
    npc(`${ids.dungeonMapId}-guide`, '探险队员', 'youngster', 15, 13, coreGuideDialogue, {
      action: 'hint'
    })
  ],
  portals: [portal(13, 15, ids.dungeonDepthsMapId, 13, 14)],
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
  encounterChance: 0.3
};

const mainline: ChapterBlueprint['mainline'] = {
  chapterId: 'chapter-6-cinnabar',
  worldId: 'world-cinnabar',
  slug: 'cinnabar',
  order: 6,
  cityMapId: ids.cityMapId,
  gymMapId: ids.gymMapId,
  dungeonMapId: ids.dungeonMapId,
  cityName,
  citySubtitle: '五年级下册 · 火山与温泉环绕的海岛小镇',
  gymTitle,
  gymSubtitle: '火系道馆 · 馆主夏伯',
  gymBadgeLabel: '赤红徽章',
  signText,
  guideDialogue,
  gymGuideDialogue,
  dungeonName,
  dungeonBossName: '守关者·焰岳',
  dungeonBossTitle: '熔岩古窟 · 守关 Boss',
  bossFlag,
  altarName: '火焰鸟',
  altarFlag,
  leaderFlag: 'cinnabarLeaderDefeated',
  requiredBadges: ['soul'],
  trainerFlags: [
    'cinnabarGymTrainer1Defeated',
    'cinnabarGymTrainer2Defeated',
    'cinnabarGymTrainer3Defeated'
  ],
  trainers: [
    {
      id: 'cinnabar-gym-trainer-1',
      name: '温泉少女小焰',
      sprite: 'girl',
      trainerTitle: '红莲道馆 · 温泉少女',
      x: 8,
      y: 10,
      dialogue: ['温泉少女小焰：火焰会照亮每一个勇敢的答案。', '温泉少女小焰：来比试一下吧！'],
      postDefeatDialogue: ['温泉少女小焰：你的答案又快又准！'],
      team: [{ speciesId: 'vulpix', level: 29 }],
      flag: 'cinnabarGymTrainer1Defeated'
    },
    {
      id: 'cinnabar-gym-trainer-2',
      name: '火山研究员阿炎',
      sprite: 'man',
      trainerTitle: '红莲道馆 · 研究员',
      x: 18,
      y: 10,
      dialogue: ['火山研究员阿炎：火系宝可梦的爆发力就像听音题。', '火山研究员阿炎：做好准备了吗？'],
      postDefeatDialogue: ['火山研究员阿炎：数据无误，你的实力很强。'],
      team: [
        { speciesId: 'growlithe', level: 30 },
        { speciesId: 'ponyta', level: 30 }
      ],
      flag: 'cinnabarGymTrainer2Defeated'
    },
    {
      id: 'cinnabar-gym-trainer-3',
      name: '火山口守卫阿燃',
      sprite: 'youngster',
      trainerTitle: '红莲道馆 · 守卫',
      x: 13,
      y: 12,
      dialogue: ['火山口守卫阿燃：夏伯馆主就在熔岩舞台中央。', '火山口守卫阿燃：先过我这一关！'],
      postDefeatDialogue: ['火山口守卫阿燃：好！去接受馆主的考验吧。'],
      team: [
        { speciesId: 'rapidash', level: 31 },
        { speciesId: 'magmar', level: 32 }
      ],
      flag: 'cinnabarGymTrainer3Defeated'
    }
  ],
  leader: {
    id: 'cinnabar-leader-blaine',
    name: '夏伯',
    sprite: 'man',
    trainerTitle: '红莲道馆馆主 · 夏伯',
    dialogue: ['夏伯：我是红莲道馆的馆主夏伯。', '夏伯：火焰般的斗志才是训练家的灵魂！'],
    postDefeatDialogue: [
      '夏伯：哈！你的斗志比岩浆还要炽热。',
      '夏伯：赤红徽章交给你，熔岩古窟里的火焰鸟在等着真正的勇者。'
    ],
    team: [
      { speciesId: 'growlithe', level: 32 },
      { speciesId: 'ponyta', level: 33 },
      { speciesId: 'arcanine', level: 36 }
    ],
    flag: 'cinnabarLeaderDefeated',
    badgeId: 'volcano',
    rewardCoins: 3000,
    blockedDialogue: [
      '夏伯：先拿到粉红徽章，战胜三位道馆训练家，并解开熔岩古窟入口的石碑试炼，再来挑战我吧！'
    ]
  },
  leaderRequireFlags: ['cinnabarEntryTabletRead', 'cinnabarEntryScoutDefeated'],
  storyNpc: {
    id: 'cinnabar-rocket',
    name: '火箭队熔岩队员',
    sprite: 'rocket',
    trainerTitle: '火箭队 · 熔岩队员',
    x: 18,
    y: 12,
    dialogue: [
      '火箭队熔岩队员：红莲古窟里的火焰能量属于火箭队！',
      '火箭队熔岩队员：识相的就别挡道，否则让你尝尝岩浆的滋味！'
    ],
    postDefeatDialogue: ['火箭队熔岩队员：烫手山芋……先撤！'],
    team: [
      { speciesId: 'weezing', level: 24 },
      { speciesId: 'magmar', level: 25 }
    ],
    flag: 'cinnabarRocketDefeated',
    action: 'rocket'
  },
  storyNpcs: [
    {
      id: 'cinnabar-route1-scout',
      name: '熔岩小径侦察员',
      sprite: 'youngster',
      trainerTitle: '熔岩小径 · 侦察员',
      mapId: ids.route1MapId,
      x: 8,
      y: 7,
      dialogue: [
        '熔岩小径侦察员：镇上那只火箭队已经撤到小径来了。',
        '熔岩小径侦察员：想过去，先让我看看你的单词反应！'
      ],
      postDefeatDialogue: ['熔岩小径侦察员：反应不错！山谷那边还有巡路人守着呢。'],
      team: [
        { speciesId: 'growlithe', level: 25 },
        { speciesId: 'geodude', level: 25 }
      ],
      flag: 'cinnabarRoute1ScoutDefeated',
      action: 'trainer',
      requireFlag: 'cinnabarRocketDefeated',
      blockedDialogue: ['熔岩小径侦察员：先回镇上赶走那个火箭队队员，我才放心让你过去。']
    },
    {
      id: 'cinnabar-route1-hiker',
      name: '温泉巡路人',
      sprite: 'man',
      trainerTitle: '熔岩小径 · 巡路人',
      mapId: ids.route1MapId,
      x: 14,
      y: 4,
      dialogue: [
        '温泉巡路人：火山温泉的水汽把这条路烘得暖洋洋的。',
        '温泉巡路人：让我考考你，热热身再继续赶路！'
      ],
      postDefeatDialogue: ['温泉巡路人：很好，前面就是火山温泉山谷了。'],
      team: [
        { speciesId: 'vulpix', level: 26 },
        { speciesId: 'poliwag', level: 26 }
      ],
      flag: 'cinnabarRoute1HikerDefeated',
      action: 'trainer',
      requireFlag: 'cinnabarRoute1ScoutDefeated',
      blockedDialogue: ['温泉巡路人：先把小径上的侦察员说服了，再来找我热身吧。']
    },
    {
      id: 'cinnabar-route2-rocket',
      name: '火箭队熔岩小队长',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 熔岩小队长',
      mapId: ids.route2MapId,
      x: 12,
      y: 7,
      dialogue: [
        '火箭队熔岩小队长：山谷里的地热能量正好用来强化宝可梦。',
        '火箭队熔岩小队长：把古窟石碑的秘密交出来，否则别想上山！'
      ],
      postDefeatDialogue: ['火箭队熔岩小队长：可恶……先撤到古窟里！'],
      team: [
        { speciesId: 'koffing', level: 26 },
        { speciesId: 'rhyhorn', level: 27 }
      ],
      flag: 'cinnabarRoute2RocketDefeated',
      action: 'rocket',
      requireFlag: 'cinnabarRoute1HikerDefeated',
      blockedDialogue: ['火箭队熔岩小队长：没点真本事就别来碍事，先去熔岩小径把热身做完吧！']
    },
    {
      id: 'cinnabar-route2-ranger',
      name: '火山口巡逻员',
      sprite: 'man',
      trainerTitle: '火山温泉山谷 · 巡逻员',
      mapId: ids.route2MapId,
      x: 18,
      y: 10,
      dialogue: [
        '火山口巡逻员：这里离古窟入口只剩最后一段坡道了。',
        '火山口巡逻员：上火山口之前，按规矩得通过我的检验！'
      ],
      postDefeatDialogue: ['火山口巡逻员：合格！古窟入口就在北边，路上小心。'],
      team: [
        { speciesId: 'graveler', level: 27 },
        { speciesId: 'growlithe', level: 28 }
      ],
      flag: 'cinnabarRoute2RangerDefeated',
      action: 'trainer',
      requireFlag: 'cinnabarRoute2RocketDefeated',
      blockedDialogue: ['火山口巡逻员：先把混进山谷的火箭队小队长赶走，我才能放行。']
    },
    {
      id: 'cinnabar-entry-rocket',
      name: '火箭队石碑守卫',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 石碑守卫',
      mapId: ids.dungeonEntryMapId,
      x: 10,
      y: 9,
      dialogue: [
        '火箭队石碑守卫：这块石碑是打开深层封印的钥匙，火箭队已经把它围起来了！',
        '火箭队石碑守卫：就凭你也想读上面的文字？先过我这关！'
      ],
      postDefeatDialogue: ['火箭队石碑守卫：石碑先借你，深层的人可没我这么好说话！'],
      team: [
        { speciesId: 'koffing', level: 28 },
        { speciesId: 'magmar', level: 29 }
      ],
      flag: 'cinnabarEntryRocketDefeated',
      action: 'rocket',
      requireFlag: 'cinnabarRoute2RangerDefeated',
      blockedDialogue: ['火箭队石碑守卫：巡逻员没来之前，我懒得理你，滚远点！']
    },
    {
      id: 'cinnabar-entry-scout',
      name: '古窟试炼者',
      sprite: 'man',
      trainerTitle: '熔岩古窟 · 试炼者',
      mapId: ids.dungeonEntryMapId,
      x: 16,
      y: 9,
      dialogue: [
        '古窟试炼者：想读懂古碑，先证明你有进入深层的资格。',
        '古窟试炼者：打败我，石碑才会回应你的力量！'
      ],
      postDefeatDialogue: ['古窟试炼者：很好，古碑会记住你的勇气。'],
      team: [
        { speciesId: 'graveler', level: 29 },
        { speciesId: 'rapidash', level: 30 }
      ],
      flag: 'cinnabarEntryScoutDefeated',
      action: 'trainer',
      requireFlags: ['cinnabarRoute2RangerDefeated', 'cinnabarEntryRocketDefeated'],
      blockedDialogue: ['古窟试炼者：先清掉守在石碑旁的火箭队，再回来接受试炼。']
    },
    {
      id: 'cinnabar-depths-rocket',
      name: '火箭队深层看守',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 深层看守',
      mapId: ids.dungeonDepthsMapId,
      x: 10,
      y: 7,
      dialogue: [
        '火箭队深层看守：深层的熔岩反应比入口强十倍。',
        '火箭队深层看守：火箭队要在这里收集地热结晶，谁也别想靠近祭坛！'
      ],
      postDefeatDialogue: ['火箭队深层看守：地热结晶不要了……我这就撤！'],
      team: [
        { speciesId: 'weezing', level: 30 },
        { speciesId: 'rhyhorn', level: 31 }
      ],
      flag: 'cinnabarDepthsRocketDefeated',
      action: 'rocket',
      requireFlag: 'cinnabarDepthsRead',
      blockedDialogue: ['火箭队深层看守：你连深层石碑都没读懂，还想闯守关者的地盘？']
    },
    {
      id: 'cinnabar-depths-ranger',
      name: '熔岩深处守卫',
      sprite: 'youngster',
      trainerTitle: '熔岩古窟深层 · 守卫',
      mapId: ids.dungeonDepthsMapId,
      x: 16,
      y: 10,
      dialogue: [
        '熔岩深处守卫：守关者·焰岳就在前方看守祭坛。',
        '熔岩深处守卫：能走到这里已经很了不起，再来接我一招吧！'
      ],
      postDefeatDialogue: ['熔岩深处守卫：好身手！守关者就在北边的古窟最深处。'],
      team: [
        { speciesId: 'magmar', level: 31 },
        { speciesId: 'rhydon', level: 32 }
      ],
      flag: 'cinnabarDepthsRangerDefeated',
      action: 'trainer',
      requireFlags: ['cinnabarEntryScoutDefeated', 'cinnabarDepthsRocketDefeated'],
      blockedDialogue: ['熔岩深处守卫：试炼者还没认可你，也没解决深层看守，我不能放行。']
    }
  ]
};

export const chapter6Blueprint: ChapterBlueprint = {
  mainline,
  maps: [cityMap, gymMap, route1Map, route2Map, entryMap, depthsMap, coreMap],
  mapModules: {
    [ids.cityMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [ids.centerMapId]: [9, 10],
    [ids.martMapId]: [9, 10],
    [ids.route1MapId]: [1, 2, 3],
    [ids.route2MapId]: [3, 4, 5],
    [ids.dungeonEntryMapId]: [5, 6, 7],
    [ids.dungeonDepthsMapId]: [7, 8, 9],
    [ids.gymMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [ids.dungeonMapId]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  },
  locations: [
    '红莲镇',
    '红莲镇宝可梦中心',
    '红莲镇友好商店',
    '红莲道馆',
    '熔岩小径',
    '火山温泉山谷',
    '熔岩古窟入口',
    '熔岩古窟深层',
    '红莲熔岩古窟'
  ],
  note: '第 6 章红莲篇以火山温泉与海岛小镇为舞台，路线为红莲镇 → 熔岩小径 → 火山温泉山谷 → 熔岩古窟入口 → 熔岩古窟深层 → 红莲熔岩古窟祭坛，另含红莲道馆与由编译器按城市建筑生成的宝可梦中心、友好商店。7 张手工地图均为 26×16，配有贴合火山/温泉/洞窟主题的地形、2~4 个道具或石碑以及 1~2 个提示 NPC；四条路线与洞窟各安排 2 名带前置 flag 与受阻对白的剧情训练家/火箭队。进度链：镇上火箭队 → 熔岩小径两名训练家 → 山谷火箭队与巡逻员 → 古窟入口火箭队与试炼者 → 入口古碑（requireFlags 后 setFlag cinnabarEntryTabletRead）→ 入口至深层传送门（requireFlag）→ 深层石碑（setFlag cinnabarDepthsRead）与看守 → 道馆馆主（三位道馆训练家 + 入口石碑与试炼者旗标 leaderRequireFlags）→ 守关者·焰岳 → 火焰鸟祭坛（requireFlag cinnabarDungeonBossDefeated）。遭遇表全部使用仓库现有物种，各表权重合计 100，等级随路线 21→32 递进；模块按城镇/道路/洞窟分段，道馆与核心使用 1~10 全模块。本章未新增本地音频、英文释义或例句，不伪造缺失内容。'
};

