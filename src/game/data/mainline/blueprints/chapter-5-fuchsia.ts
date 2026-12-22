import { chapterMapIdsFor, type ChapterBlueprint } from '../schema';
import {
  baseTown,
  building,
  caveBase,
  fillRect,
  indoorBase,
  npc,
  portal
} from '../helpers';

const ids = chapterMapIdsFor('fuchsia', 'world-fuchsia');

/* ------------------------------- 浅红市 ------------------------------- */

const cityTerrain = baseTown();
fillRect(cityTerrain, 12, 1, 2, 14, 'p');
fillRect(cityTerrain, 1, 11, 22, 2, 'p');
fillRect(cityTerrain, 3, 6, 19, 1, 'p');
fillRect(cityTerrain, 2, 13, 8, 2, 'G');
fillRect(cityTerrain, 16, 13, 6, 2, 'G');
fillRect(cityTerrain, 10, 2, 2, 3, 'G');
fillRect(cityTerrain, 14, 2, 2, 3, 'G');
fillRect(cityTerrain, 10, 8, 2, 2, 'f');
fillRect(cityTerrain, 14, 8, 1, 2, 'f');
fillRect(cityTerrain, 1, 7, 1, 3, 'T');
fillRect(cityTerrain, 23, 7, 1, 3, 'T');
cityTerrain[12][0] = 'p';

const cityBuildings = [
  building(cityTerrain, 2, 2, 7, 4, '浅红道馆', 'gym', 5, 5),
  building(cityTerrain, 17, 2, 7, 4, '宝可梦中心', 'center', 20, 5),
  building(cityTerrain, 15, 7, 6, 4, '友好商店', 'mart', 18, 10),
  building(cityTerrain, 2, 7, 7, 4, '居民小屋', 'house', 5, 10)
];

/* ------------------------------- 浅红道馆 ------------------------------- */

const gymTerrain = indoorBase('i');
fillRect(gymTerrain, 11, 2, 4, 13, 'p');
fillRect(gymTerrain, 6, 8, 14, 2, 'p');
fillRect(gymTerrain, 3, 2, 2, 3, 'W');
fillRect(gymTerrain, 21, 2, 2, 3, 'W');
fillRect(gymTerrain, 3, 11, 2, 3, 'W');
fillRect(gymTerrain, 21, 11, 2, 3, 'W');
fillRect(gymTerrain, 6, 4, 3, 2, 'W');
fillRect(gymTerrain, 17, 4, 3, 2, 'W');
fillRect(gymTerrain, 6, 11, 3, 2, 'W');
fillRect(gymTerrain, 17, 11, 3, 2, 'W');
gymTerrain[15][13] = 'D';

/* ---------------------------- 浅红 1 号道路 ---------------------------- */

const route1Terrain = baseTown();
fillRect(route1Terrain, 12, 0, 2, 16, 'p');
fillRect(route1Terrain, 4, 4, 9, 2, 'p');
fillRect(route1Terrain, 13, 9, 9, 2, 'p');
fillRect(route1Terrain, 5, 12, 7, 2, 'p');
fillRect(route1Terrain, 2, 1, 9, 3, 'G');
fillRect(route1Terrain, 16, 1, 8, 3, 'G');
fillRect(route1Terrain, 2, 6, 9, 3, 'G');
fillRect(route1Terrain, 16, 6, 8, 3, 'G');
fillRect(route1Terrain, 16, 11, 7, 3, 'G');
fillRect(route1Terrain, 3, 10, 6, 2, 'G');
fillRect(route1Terrain, 6, 6, 3, 1, 'T');
fillRect(route1Terrain, 17, 7, 3, 1, 'T');
fillRect(route1Terrain, 2, 14, 7, 1, 'f');
fillRect(route1Terrain, 17, 14, 5, 1, 'f');

/* ---------------------------- 浅红 2 号道路 ---------------------------- */

const route2Terrain = baseTown();
fillRect(route2Terrain, 12, 0, 2, 16, 'p');
fillRect(route2Terrain, 3, 6, 10, 2, 'p');
fillRect(route2Terrain, 13, 6, 10, 2, 'p');
fillRect(route2Terrain, 4, 11, 8, 2, 'p');
fillRect(route2Terrain, 14, 11, 8, 2, 'p');
fillRect(route2Terrain, 2, 1, 9, 3, 'G');
fillRect(route2Terrain, 15, 1, 9, 3, 'G');
fillRect(route2Terrain, 2, 8, 9, 2, 'G');
fillRect(route2Terrain, 15, 8, 9, 2, 'G');
fillRect(route2Terrain, 2, 13, 9, 2, 'G');
fillRect(route2Terrain, 15, 13, 8, 2, 'G');
fillRect(route2Terrain, 5, 4, 3, 1, 'T');
fillRect(route2Terrain, 18, 4, 3, 1, 'T');
fillRect(route2Terrain, 4, 10, 2, 1, 'f');
fillRect(route2Terrain, 16, 10, 2, 1, 'f');

/* -------------------------- 毒雾洞窟：入口 -------------------------- */

const entryTerrain = caveBase();
fillRect(entryTerrain, 3, 2, 20, 12, 'c');
fillRect(entryTerrain, 11, 13, 4, 2, 'c');
fillRect(entryTerrain, 12, 0, 2, 2, 'c');
entryTerrain[15][12] = 'c';
fillRect(entryTerrain, 6, 4, 2, 4, 'R');
fillRect(entryTerrain, 18, 4, 2, 4, 'R');
fillRect(entryTerrain, 3, 9, 4, 1, 'R');
fillRect(entryTerrain, 16, 9, 4, 1, 'R');
fillRect(entryTerrain, 11, 7, 4, 2, 'R');

/* -------------------------- 毒雾洞窟：深层 -------------------------- */

const depthsTerrain = caveBase();
fillRect(depthsTerrain, 2, 1, 22, 14, 'c');
fillRect(depthsTerrain, 12, 0, 2, 2, 'c');
depthsTerrain[15][12] = 'c';
fillRect(depthsTerrain, 5, 3, 2, 5, 'R');
fillRect(depthsTerrain, 19, 3, 2, 5, 'R');
fillRect(depthsTerrain, 10, 6, 6, 2, 'R');
fillRect(depthsTerrain, 4, 11, 4, 2, 'R');
fillRect(depthsTerrain, 15, 11, 4, 2, 'R');

/* -------------------------- 毒雾洞窟：核心 -------------------------- */

const coreTerrain = caveBase();
fillRect(coreTerrain, 2, 1, 22, 14, 'c');
coreTerrain[15][13] = 'c';
fillRect(coreTerrain, 4, 4, 4, 2, 'R');
fillRect(coreTerrain, 18, 4, 4, 2, 'R');
fillRect(coreTerrain, 4, 9, 4, 2, 'R');
fillRect(coreTerrain, 18, 9, 4, 2, 'R');
fillRect(coreTerrain, 9, 5, 2, 3, 'R');
fillRect(coreTerrain, 15, 5, 2, 3, 'R');

/* ------------------------------- 蓝图 ------------------------------- */

export const chapter5Blueprint: ChapterBlueprint = {
  mainline: {
    chapterId: 'chapter-5-fuchsia',
    worldId: 'world-fuchsia',
    slug: 'fuchsia',
    order: 5,
    cityMapId: ids.cityMapId,
    gymMapId: ids.gymMapId,
    dungeonMapId: ids.dungeonMapId,
    cityName: '浅红市',
    citySubtitle: '五年级上册 · 自然原野与毒沼共存的边境之城',
    gymTitle: '浅红道馆',
    gymSubtitle: '毒系道馆 · 馆主阿桔',
    gymBadgeLabel: '粉红徽章',
    signText: '浅红市 · 忍者之路',
    guideDialogue: [
      '浅红向导：欢迎来到浅红市。这里靠近自然原野，空气里总飘着淡淡的花香和毒沼气息。',
      '浅红向导：浅红道馆的馆主阿桔擅长毒系宝可梦与变幻莫测的题目，馆内的三位训练家会先考验你。',
      '浅红向导：去城北的林间道路看看吧，听说火箭队正在毒雾洞窟附近采集奇怪的毒雾。'
    ],
    gymGuideDialogue: [
      '道馆助手：阿桔馆主来去如风，但挑战流程一步也不能少。',
      '道馆助手：先战胜三位道馆训练家，并完成毒雾洞窟的林间调查，馆主才会接受挑战。'
    ],
    dungeonName: '浅红毒雾洞窟',
    dungeonBossName: '守关者·赤鬃',
    dungeonBossTitle: '毒雾洞窟 · 守关 Boss',
    bossFlag: 'fuchsiaDungeonBossDefeated',
    altarName: '袋兽',
    altarFlag: 'fuchsiaDungeonKangaskhanCaught',
    leaderFlag: 'fuchsiaLeaderDefeated',
    requiredBadges: ['rainbow'],
    trainerFlags: [
      'fuchsiaGymTrainer1Defeated',
      'fuchsiaGymTrainer2Defeated',
      'fuchsiaGymTrainer3Defeated'
    ],
    trainers: [
      {
        id: 'fuchsia-gym-trainer-1',
        name: '忍者学徒小忍',
        sprite: 'youngster',
        trainerTitle: '浅红道馆 · 忍者学徒',
        x: 8,
        y: 10,
        dialogue: ['忍者学徒小忍：忍者的第一步，是看穿题目的陷阱。', '忍者学徒小忍：来吧！'],
        postDefeatDialogue: ['忍者学徒小忍：好快的反应，我甘拜下风。'],
        team: [{ speciesId: 'zubat', level: 25 }],
        flag: 'fuchsiaGymTrainer1Defeated'
      },
      {
        id: 'fuchsia-gym-trainer-2',
        name: '捕虫少女小毒',
        sprite: 'girl',
        trainerTitle: '浅红道馆 · 毒系训练家',
        x: 18,
        y: 10,
        dialogue: ['捕虫少女小毒：毒系宝可梦最擅长消耗战。', '捕虫少女小毒：看你能不能坚持到最后！'],
        postDefeatDialogue: ['捕虫少女小毒：你的单词基础真扎实。'],
        team: [{ speciesId: 'koffing', level: 26 }, { speciesId: 'grimer', level: 26 }],
        flag: 'fuchsiaGymTrainer2Defeated'
      },
      {
        id: 'fuchsia-gym-trainer-3',
        name: '巡逻忍者阿影',
        sprite: 'man',
        trainerTitle: '浅红道馆 · 巡逻忍者',
        x: 13,
        y: 12,
        dialogue: ['巡逻忍者阿影：阿桔馆主就在前方。', '巡逻忍者阿影：但先让我试试你的实力！'],
        postDefeatDialogue: ['巡逻忍者阿影：去吧，馆主认可强者。'],
        team: [{ speciesId: 'golbat', level: 27 }, { speciesId: 'venomoth', level: 27 }],
        flag: 'fuchsiaGymTrainer3Defeated'
      }
    ],
    leader: {
      id: 'fuchsia-leader-koga',
      name: '阿桔',
      sprite: 'man',
      trainerTitle: '浅红道馆馆主 · 阿桔',
      dialogue: [
        '阿桔：我是浅红道馆的馆主阿桔。',
        '阿桔：忍者的心与毒系宝可梦一样，需要耐心与精准。让我看看你的单词修行。'
      ],
      postDefeatDialogue: [
        '阿桔：你的实力令人敬佩，这枚粉红徽章归你。',
        '阿桔：毒雾洞窟深处的封印已经认可你，去吧，守关者·赤鬃在核心等着你。'
      ],
      team: [
        { speciesId: 'koffing', level: 28 },
        { speciesId: 'muk', level: 30 },
        { speciesId: 'weezing', level: 32 }
      ],
      flag: 'fuchsiaLeaderDefeated',
      badgeId: 'soul',
      rewardCoins: 2600,
      blockedDialogue: [
        '阿桔：先取得彩虹徽章并战胜道馆的三位训练家；林间道路、洞口石碑与洞窟深层的异动，也都要处理妥当再来找我。'
      ]
    },
    leaderRequireFlags: [
      'fuchsiaRoute1RangerDefeated',
      'fuchsiaRoute2RocketDefeated',
      'fuchsiaEntryTabletRead',
      'fuchsiaDepthsRocketDefeated'
    ],
    storyNpc: {
      id: 'fuchsia-rocket',
      name: '火箭队猎手',
      sprite: 'rocket',
      trainerTitle: '火箭队 · 宝可梦猎手',
      x: 18,
      y: 12,
      dialogue: [
        '火箭队猎手：浅红市的稀有宝可梦和毒沼的雾气，都是火箭队的猎物！',
        '火箭队猎手：别挡我的路！'
      ],
      postDefeatDialogue: ['火箭队猎手：可恶，这次算你走运！'],
      team: [{ speciesId: 'golbat', level: 23 }, { speciesId: 'koffing', level: 23 }],
      flag: 'fuchsiaRocketDefeated',
      action: 'rocket'
    },
    storyNpcs: [
      {
        id: 'fuchsia-route1-ranger',
        name: '巡林训练家小蕨',
        sprite: 'bugcatcher',
        trainerTitle: '林间巡护员',
        mapId: ids.route1MapId,
        x: 6,
        y: 5,
        dialogue: [
          '巡林训练家小蕨：毒沼的雾气最近越来越浓，连林间宝可梦都变得焦躁。',
          '巡林训练家小蕨：让我先确认你有没有保护这条路线的实力！'
        ],
        postDefeatDialogue: ['巡林训练家小蕨：好身手！前面 2 号道路有火箭队在采毒，拜托你了。'],
        team: [{ speciesId: 'oddish', level: 23 }, { speciesId: 'bellsprout', level: 24 }],
        flag: 'fuchsiaRoute1RangerDefeated',
        action: 'trainer',
        requireFlag: 'fuchsiaRocketDefeated',
        blockedDialogue: [
          '巡林训练家小蕨：先处理掉浅红市里的火箭队猎手，我才能放心把这条路交给你。'
        ]
      },
      {
        id: 'fuchsia-route2-rocket',
        name: '火箭队采毒手',
        sprite: 'rocket',
        trainerTitle: '火箭队 · 采毒手',
        mapId: ids.route2MapId,
        x: 5,
        y: 6,
        dialogue: [
          '火箭队采毒手：把毒沼的雾气装进罐子里，就能卖个好价钱！',
          '火箭队采毒手：想过去？先问过我的宝可梦！'
        ],
        postDefeatDialogue: ['火箭队采毒手：切，罐子都被打翻了……'],
        team: [{ speciesId: 'arbok', level: 24 }, { speciesId: 'koffing', level: 25 }],
        flag: 'fuchsiaRoute2RocketDefeated',
        action: 'rocket',
        requireFlag: 'fuchsiaRoute1RangerDefeated',
        blockedDialogue: [
          '火箭队采毒手：巡林训练家还没收拾你？我可没空跟路人动手。'
        ]
      },
      {
        id: 'fuchsia-entry-scout',
        name: '毒雾侦察员小岚',
        sprite: 'girl',
        trainerTitle: '毒雾洞窟侦察员',
        mapId: ids.dungeonEntryMapId,
        x: 8,
        y: 5,
        dialogue: [
          '毒雾侦察员小岚：洞口的石碑亮了！看来深层的大门已经回应了你。',
          '毒雾侦察员小岚：不过在深入之前，先让我检验一下你的状态。'
        ],
        postDefeatDialogue: ['毒雾侦察员小岚：好！洞窟深层有火箭队在挖掘，小心他们的掘洞者。'],
        team: [{ speciesId: 'golbat', level: 26 }, { speciesId: 'venomoth', level: 26 }],
        flag: 'fuchsiaEntryScoutDefeated',
        action: 'trainer',
        requireFlag: 'fuchsiaEntryTabletRead',
        blockedDialogue: [
          '毒雾侦察员小岚：先解读洞口的古老石碑，确认深层封印松动后，我再陪你练手。'
        ]
      },
      {
        id: 'fuchsia-depths-rocket',
        name: '火箭队掘洞者',
        sprite: 'rocket',
        trainerTitle: '火箭队 · 掘洞者',
        mapId: ids.dungeonDepthsMapId,
        x: 4,
        y: 13,
        dialogue: [
          '火箭队掘洞者：毒雾洞窟的深处藏着好东西，谁也别想抢走！',
          '火箭队掘洞者：用你的单词来试试能不能过我这关！'
        ],
        postDefeatDialogue: ['火箭队掘洞者：可恨！等我们队长来了，你们就完了！'],
        team: [{ speciesId: 'muk', level: 27 }, { speciesId: 'weezing', level: 28 }],
        flag: 'fuchsiaDepthsRocketDefeated',
        action: 'rocket',
        requireFlag: 'fuchsiaEntryScoutDefeated',
        blockedDialogue: [
          '火箭队掘洞者：洞口那个小丫头还没把你放进来？回去找她吧。'
        ]
      }
    ]
  },
  maps: [
    {
      id: ids.cityMapId,
      name: '浅红市',
      subtitle: '五年级上册 · 自然原野与毒沼共存的边境之城',
      terrain: cityTerrain,
      buildings: cityBuildings,
      props: [
        {
          x: 10,
          y: 10,
          kind: 'sign',
          text: '浅红市 · 忍者之路：东边原野通向毒雾洞窟，道馆在西北方。'
        },
        { x: 14, y: 8, kind: 'flower' },
        { x: 10, y: 4, kind: 'rock' },
        { x: 11, y: 13, kind: 'lamp' }
      ],
      npcs: [
        npc(
          `${ids.cityMapId}-guide`,
          '浅红向导',
          'girl',
          14,
          12,
          [
            '浅红向导：欢迎来到浅红市。这里靠近自然原野，空气里总飘着淡淡的花香和毒沼气息。',
            '浅红向导：浅红道馆的馆主阿桔擅长毒系宝可梦与变幻莫测的题目，馆内的三位训练家会先考验你。',
            '浅红向导：去城北的林间道路看看吧，听说火箭队正在毒雾洞窟附近采集奇怪的毒雾。'
          ],
          { action: 'hint' }
        ),
        npc(
          `${ids.cityMapId}-resident`,
          '浅红居民',
          'man',
          6,
          11,
          [
            '浅红居民：城外的草丛里常有草系和毒系宝可梦出没。',
            '浅红居民：听说火箭队正在毒雾洞窟附近采集奇怪的毒雾。'
          ],
          { action: 'hint' }
        )
      ],
      portals: [portal(0, 12, ids.route1MapId, 12, 14)],
      encounters: [
        { speciesId: 'oddish', minLevel: 22, maxLevel: 24, weight: 25 },
        { speciesId: 'bellsprout', minLevel: 22, maxLevel: 24, weight: 20 },
        { speciesId: 'ekans', minLevel: 22, maxLevel: 24, weight: 20 },
        { speciesId: 'zubat', minLevel: 22, maxLevel: 24, weight: 15 },
        { speciesId: 'koffing', minLevel: 23, maxLevel: 25, weight: 10 },
        { speciesId: 'geodude', minLevel: 22, maxLevel: 24, weight: 10 }
      ],
      encounterChance: 0.18
    },
    {
      id: ids.gymMapId,
      name: '浅红道馆',
      subtitle: '毒系道馆 · 忍者试炼的深处',
      terrain: gymTerrain,
      props: [
        {
          x: 12,
          y: 2,
          kind: 'sign',
          text: '浅红道馆 · 忍者试炼：先战胜三位道馆训练家，再挑战阿桔馆主。'
        },
        { x: 8, y: 6, kind: 'rock' },
        { x: 18, y: 6, kind: 'rock' },
        { x: 6, y: 7, kind: 'lamp' }
      ],
      npcs: [
        npc(
          `${ids.gymMapId}-helper`,
          '道馆助手',
          'girl',
          4,
          8,
          [
            '道馆助手：阿桔馆主擅长毒系宝可梦，三位训练家会先检验你的单词实力。',
            '道馆助手：通过道馆试炼并查明毒雾洞窟的异动后，馆主才会接受挑战。'
          ],
          { action: 'hint' }
        )
      ],
      portals: [portal(13, 15, ids.cityMapId, 5, 6)],
      isIndoor: true
    },
    {
      id: ids.route1MapId,
      name: '浅红 1 号道路',
      subtitle: '林间道路 · 草木与毒沼气息',
      terrain: route1Terrain,
      props: [
        {
          x: 11,
          y: 3,
          kind: 'sign',
          text: '浅红 1 号道路：林间小径，请小心草丛中的野生宝可梦。'
        },
        { x: 20, y: 4, kind: 'rock' },
        { x: 4, y: 14, kind: 'flower' },
        { x: 14, y: 8, kind: 'lamp' }
      ],
      npcs: [
        npc(
          `${ids.route1MapId}-hint`,
          '护林员',
          'man',
          10,
          12,
          [
            '护林员：这条林间道路通往浅红市北边的原野。',
            '护林员：最近有火箭队在更深处活动，遇到他们可别大意。'
          ],
          { action: 'hint' }
        )
      ],
      portals: [
        portal(12, 15, ids.cityMapId, 2, 12),
        portal(13, 0, ids.route2MapId, 12, 14)
      ],
      encounters: [
        { speciesId: 'oddish', minLevel: 22, maxLevel: 24, weight: 30 },
        { speciesId: 'bellsprout', minLevel: 22, maxLevel: 24, weight: 25 },
        { speciesId: 'paras', minLevel: 22, maxLevel: 24, weight: 20 },
        { speciesId: 'venonat', minLevel: 23, maxLevel: 25, weight: 15 },
        { speciesId: 'caterpie', minLevel: 22, maxLevel: 23, weight: 10 }
      ],
      encounterChance: 0.25
    },
    {
      id: ids.route2MapId,
      name: '浅红 2 号道路',
      subtitle: '毒雾渐浓的林间岔路',
      terrain: route2Terrain,
      props: [
        {
          x: 11,
          y: 5,
          kind: 'sign',
          text: '浅红 2 号道路：前方毒雾渐浓，洞窟入口就在北面。'
        },
        { x: 20, y: 5, kind: 'rock' },
        { x: 11, y: 10, kind: 'lamp' },
        { x: 4, y: 10, kind: 'flower' }
      ],
      npcs: [
        npc(
          `${ids.route2MapId}-hint`,
          '采毒学徒',
          'bugcatcher',
          20,
          11,
          [
            '采毒学徒：洞窟入口的石碑被毒雾封住了，得先解决盘踞在路边的火箭队采毒手。',
            '采毒学徒：石碑解读后，洞窟深层的大门才会打开。'
          ],
          { action: 'hint' }
        )
      ],
      portals: [
        portal(12, 15, ids.route1MapId, 13, 1),
        portal(13, 0, ids.dungeonEntryMapId, 12, 14)
      ],
      encounters: [
        { speciesId: 'bellsprout', minLevel: 23, maxLevel: 25, weight: 25 },
        { speciesId: 'oddish', minLevel: 23, maxLevel: 25, weight: 25 },
        { speciesId: 'ekans', minLevel: 23, maxLevel: 25, weight: 20 },
        { speciesId: 'zubat', minLevel: 23, maxLevel: 25, weight: 15 },
        { speciesId: 'venonat', minLevel: 24, maxLevel: 26, weight: 10 },
        { speciesId: 'gloom', minLevel: 24, maxLevel: 26, weight: 5 }
      ],
      encounterChance: 0.27
    },
    {
      id: ids.dungeonEntryMapId,
      name: '浅红毒雾洞窟入口',
      subtitle: '古老石碑守望着毒雾弥漫的洞口',
      terrain: entryTerrain,
      props: [
        { x: 5, y: 2, kind: 'lamp' },
        { x: 20, y: 2, kind: 'lamp' },
        { x: 8, y: 11, kind: 'rock' },
        {
          x: 13,
          y: 4,
          kind: 'sign',
          text: '洞口的古老石碑刻着：毒雾之源，需以林间与洞口的试炼为钥。',
          requireFlags: ['fuchsiaRoute1RangerDefeated', 'fuchsiaRoute2RocketDefeated'],
          setFlag: 'fuchsiaEntryTabletRead',
          blockedMessage:
            '石碑被毒雾笼罩。先击败林间的巡林训练家与 2 号道路的火箭队采毒手。'
        }
      ],
      npcs: [
        npc(
          `${ids.dungeonEntryMapId}-hint`,
          '探险队员',
          'youngster',
          15,
          13,
          [
            '探险队员：毒雾洞窟入口的石碑记录着进入深层的方法。',
            '探险队员：洞窟深处有火箭队在挖掘什么东西，务必做好准备。'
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
          'fuchsiaEntryTabletRead',
          '石碑上的封印尚未解读，通往深层的大门紧闭着。'
        )
      ],
      encounters: [
        { speciesId: 'zubat', minLevel: 24, maxLevel: 26, weight: 30 },
        { speciesId: 'ekans', minLevel: 24, maxLevel: 26, weight: 25 },
        { speciesId: 'koffing', minLevel: 24, maxLevel: 26, weight: 20 },
        { speciesId: 'grimer', minLevel: 25, maxLevel: 27, weight: 15 },
        { speciesId: 'golbat', minLevel: 25, maxLevel: 27, weight: 10 }
      ],
      encounterChance: 0.28
    },
    {
      id: ids.dungeonDepthsMapId,
      name: '浅红毒雾洞窟深层',
      subtitle: '毒雾在岩缝间翻涌，深处传来挖掘声',
      terrain: depthsTerrain,
      props: [
        { x: 4, y: 2, kind: 'lamp' },
        { x: 21, y: 2, kind: 'lamp' },
        { x: 9, y: 12, kind: 'rock' },
        {
          x: 13,
          y: 3,
          kind: 'sign',
          text: '毒雾洞窟深层：越往北，毒雾越浓，守关者的气息就在前方。'
        }
      ],
      npcs: [
        npc(
          `${ids.dungeonDepthsMapId}-hint`,
          '探险队员',
          'man',
          17,
          13,
          [
            '探险队员：击败浅红道馆的馆主阿桔后，通往洞窟核心的封印才会松动。',
            '探险队员：核心深处守着毒雾之源，也藏着稀有的宝可梦。'
          ],
          { action: 'hint' }
        )
      ],
      portals: [
        portal(12, 15, ids.dungeonEntryMapId, 12, 1),
        portal(
          13,
          0,
          ids.dungeonMapId,
          13,
          14,
          'fuchsiaLeaderDefeated',
          '洞窟核心被道馆封印锁住。先击败浅红道馆馆主阿桔。'
        )
      ],
      encounters: [
        { speciesId: 'zubat', minLevel: 25, maxLevel: 27, weight: 25 },
        { speciesId: 'koffing', minLevel: 25, maxLevel: 27, weight: 20 },
        { speciesId: 'golbat', minLevel: 25, maxLevel: 27, weight: 15 },
        { speciesId: 'grimer', minLevel: 25, maxLevel: 27, weight: 15 },
        { speciesId: 'muk', minLevel: 26, maxLevel: 28, weight: 10 },
        { speciesId: 'arbok', minLevel: 26, maxLevel: 28, weight: 10 },
        { speciesId: 'gloom', minLevel: 25, maxLevel: 27, weight: 5 }
      ],
      encounterChance: 0.29
    },
    {
      id: ids.dungeonMapId,
      name: '浅红毒雾洞窟核心',
      subtitle: '毒雾之源与守关者盘踞的洞窟最深处',
      terrain: coreTerrain,
      props: [
        { x: 5, y: 2, kind: 'lamp' },
        { x: 20, y: 2, kind: 'lamp' },
        { x: 10, y: 11, kind: 'rock' },
        {
          x: 13,
          y: 3,
          kind: 'altar',
          text: '祭坛上浮现出袋兽的身影！',
          caughtText: '祭坛的封印已经平息，袋兽的力量与你同在。',
          requireFlag: 'fuchsiaDungeonBossDefeated',
          blockedMessage: '祭坛被守关者的力量封印着。先击败守关者·赤鬃。',
          staticSpeciesId: 'kangaskhan',
          staticLevel: 38,
          setFlag: 'fuchsiaDungeonKangaskhanCaught'
        }
      ],
      npcs: [
        npc(
          'fuchsia-dungeon-boss',
          '守关者·赤鬃',
          'rocket',
          13,
          6,
          [
            '守关者·赤鬃：毒雾洞窟的规则只有一条：强者通行。',
            '守关者·赤鬃：让我见识你的单词和胆量！'
          ],
          {
            action: 'boss',
            trainerTitle: '毒雾洞窟 · 守关 Boss',
            enemyTeam: [
              { speciesId: 'nidoking', level: 30 },
              { speciesId: 'tauros', level: 31 },
              { speciesId: 'pinsir', level: 32 }
            ],
            postDefeatDialogue: [
              '守关者·赤鬃：痛快！祭坛的封印已经解除，袋兽等着你。'
            ],
            setFlag: 'fuchsiaDungeonBossDefeated'
          }
        ),
        npc(
          `${ids.dungeonMapId}-guide`,
          '探险队员',
          'youngster',
          15,
          13,
          [
            '探险队员：毒雾洞窟核心就在前面，守关者守着通往祭坛的路。',
            '探险队员：击败守关者后，祭坛上的袋兽才会现身，记得准备足够的精灵球。'
          ],
          { action: 'hint' }
        )
      ],
      portals: [portal(13, 15, ids.dungeonDepthsMapId, 13, 14)],
      encounters: [
        { speciesId: 'tauros', minLevel: 27, maxLevel: 29, weight: 15 },
        { speciesId: 'pinsir', minLevel: 27, maxLevel: 29, weight: 15 },
        { speciesId: 'ekans', minLevel: 26, maxLevel: 28, weight: 14 },
        { speciesId: 'zubat', minLevel: 26, maxLevel: 28, weight: 12 },
        { speciesId: 'nidorino', minLevel: 27, maxLevel: 29, weight: 12 },
        { speciesId: 'nidoking', minLevel: 28, maxLevel: 30, weight: 10 },
        { speciesId: 'chansey', minLevel: 27, maxLevel: 29, weight: 8 },
        { speciesId: 'snorlax', minLevel: 27, maxLevel: 30, weight: 6 },
        { speciesId: 'dragonair', minLevel: 28, maxLevel: 30, weight: 4 },
        { speciesId: 'dragonite', minLevel: 29, maxLevel: 31, weight: 2 },
        { speciesId: 'dratini', minLevel: 28, maxLevel: 30, weight: 2 }
      ],
      encounterChance: 0.3
    }
  ],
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
    '浅红市',
    '浅红市宝可梦中心',
    '浅红市友好商店',
    '浅红道馆',
    '浅红 1 号道路',
    '浅红 2 号道路',
    '浅红毒雾洞窟入口',
    '浅红毒雾洞窟深层',
    '浅红毒雾洞窟核心'
  ],
  note: '浅红篇：以浅红市、1/2 号林间道路和毒雾洞窟串联完整主线；包含火箭队猎手、巡林训练家、采毒手、洞窟侦察员、掘洞者五场野外剧情战，洞口石碑、深层封印、三训练家与馆主阿桔的双重试炼、核心守关者·赤鬃与袋兽祭坛；7 张手工地图与编译器生成的宝可梦中心/友好商店，遭遇池按草/毒/洞窟主题分层，词库模块按地点分段。'
};
