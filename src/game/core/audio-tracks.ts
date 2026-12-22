import type { BattleMode, MapId } from '../types';

export type MusicTrackId =
  | 'title'
  | 'town'
  | 'route'
  | 'forest'
  | 'cave'
  | 'indoor'
  | 'gym'
  | 'battle'
  | 'battle-trainer'
  | 'battle-rocket'
  | 'battle-gym'
  | 'battle-boss'
  | 'catch';

export const MUSIC_LICENSE = {
  artist: 'Kevin MacLeod',
  sourceLabel: 'incompetech.com',
  catalogUrl: 'https://incompetech.com/music/royalty-free/music.html',
  licenseName: 'Creative Commons Attribution 4.0 International',
  licenseShort: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'
} as const;

export interface MusicTrackDefinition {
  title: string;
  file: string;
  bpm: number;
  duration: string;
  mood: string;
  description: string;
  gain: number;
}

export const TRACKS: Record<MusicTrackId, MusicTrackDefinition> = {
  title: {
    title: 'Life of Riley',
    file: 'audio/music/life-of-riley.mp3',
    bpm: 102,
    duration: '03:55',
    mood: '明快迎宾',
    description: '原声拨弦与轻快打击乐，适合作为海岸冒险的开场主题。',
    gain: 0.88
  },
  town: {
    title: 'Happy Alley',
    file: 'audio/music/happy-alley.mp3',
    bpm: 112,
    duration: '01:20',
    mood: '活泼街巷',
    description: '木吉他驱动、跳脱轻快的城镇散步曲。',
    gain: 0.9
  },
  route: {
    title: 'Carefree',
    file: 'audio/music/carefree.mp3',
    bpm: 96,
    duration: '03:25',
    mood: '阳光旅途',
    description: '尤克里里、马林巴与钟琴组成松弛明亮的道路主题。',
    gain: 0.9
  },
  forest: {
    title: 'Enchanted Valley',
    file: 'audio/music/enchanted-valley.mp3',
    bpm: 117,
    duration: '03:10',
    mood: '奇幻林间',
    description: '钢片琴、长笛与拨弦交织出轻盈俏皮的森林漫步。',
    gain: 0.88
  },
  cave: {
    title: 'Dreamy Flashback',
    file: 'audio/music/dreamy-flashback.mp3',
    bpm: 110,
    duration: '02:07',
    mood: '梦幻洞窟',
    description: '竖琴、钟音与跳音弦乐带来童话式神秘感，避免压迫。',
    gain: 0.92
  },
  indoor: {
    title: 'Cheery Monday',
    file: 'audio/music/cheery-monday.mp3',
    bpm: 102,
    duration: '01:20',
    mood: '暖心室内',
    description: '拍手、贝斯与钟琴构成轻巧舒适的室内节奏。',
    gain: 0.9
  },
  gym: {
    title: 'Glitter Blast',
    file: 'audio/music/glitter-blast.mp3',
    bpm: 100,
    duration: '02:58',
    mood: '闪耀道馆',
    description: '尤克里里、长笛和钟琴配合俏皮打击乐，为道馆探索蓄力。',
    gain: 0.88
  },
  battle: {
    title: 'Voxel Revolution',
    file: 'audio/music/voxel-revolution.mp3',
    bpm: 122,
    duration: '02:10',
    mood: '元气野遇',
    description: '明亮合成器与活泼鼓点，让野生遭遇紧张但不沉重。',
    gain: 0.86
  },
  'battle-trainer': {
    title: 'Monkeys Spinning Monkeys',
    file: 'audio/music/monkeys-spinning-monkeys.mp3',
    bpm: 144,
    duration: '02:05',
    mood: '机灵对决',
    description: '长笛与拨弦弦乐的循环快板，节奏俏皮、推进感强。',
    gain: 0.84
  },
  'battle-rocket': {
    title: 'Quirky Dog',
    file: 'audio/music/quirky-dog.mp3',
    bpm: 155,
    duration: '02:29',
    mood: '捣蛋追逐',
    description: '带爵士摇摆感的轻快追逐曲，突出火箭队的滑稽与狡黠。',
    gain: 0.88
  },
  'battle-gym': {
    title: 'Fiddles McGinty',
    file: 'audio/music/fiddles-mcginty.mp3',
    bpm: 174,
    duration: '03:27',
    mood: '热烈道馆',
    description: '风笛、哨笛与舞曲节奏带来凯尔特式热烈道馆战。',
    gain: 0.82
  },
  'battle-boss': {
    title: 'Heroic Age',
    file: 'audio/music/heroic-age.mp3',
    bpm: 129,
    duration: '01:37',
    mood: '英雄首领',
    description: '木管、铜管与打击乐齐奏，明亮豪迈的副本 Boss 战主题。',
    gain: 0.84
  },
  catch: {
    title: 'Fluffing a Duck',
    file: 'audio/music/fluffing-a-duck.mp3',
    bpm: 122,
    duration: '01:07',
    mood: '俏皮收服',
    description: '长号与木管奏出诙谐主题，让收服检定轻松又期待。',
    gain: 0.9
  }
};

const MAP_MUSIC: Record<MapId, MusicTrackId> = {
  pallet: 'town',
  centerPallet: 'indoor',
  martPallet: 'indoor',
  lab: 'indoor',
  route1: 'route',
  'route1-meadow': 'route',
  'route1-grove': 'route',
  'route1-hill': 'route',
  'route1-north': 'route',
  viridian: 'town',
  centerViridian: 'indoor',
  martViridian: 'indoor',
  route2: 'route',
  'route2-grove': 'route',
  forest: 'forest',
  'forest-deep': 'forest',
  'forest-north': 'forest',
  cave: 'cave',
  'cave-depths-1': 'cave',
  'cave-depths-2': 'cave',
  'cave-core': 'cave',
  pewter: 'town',
  centerPewter: 'indoor',
  martPewter: 'indoor',
  gym: 'gym',
  'world-cerulean': 'route',
  'world-cerulean-gym': 'gym',
  'world-vermilion': 'route',
  'world-vermilion-gym': 'gym',
  'world-celadon': 'route',
  'world-celadon-gym': 'gym',
  'world-fuchsia': 'route',
  'world-fuchsia-gym': 'gym',
  'world-cinnabar': 'route',
  'world-cinnabar-gym': 'gym',
  'world-indigo': 'route',
  'world-indigo-gym': 'gym',
  'world-champion': 'route',
  'world-champion-gym': 'gym',
  'pallet-cavern': 'cave',
  'viridian-cavern': 'cave',
  'pewter-mine': 'cave',
  'world-cerulean-dungeon': 'cave',
  'world-vermilion-dungeon': 'cave',
  'world-celadon-dungeon': 'cave',
  'world-fuchsia-dungeon': 'cave',
  'world-cinnabar-dungeon': 'cave',
  'world-indigo-dungeon': 'cave',
  'world-champion-dungeon': 'cave',
  'world-cerulean-center': 'indoor',
  'world-cerulean-mart': 'indoor',
  'world-cerulean-route1': 'route',
  'world-cerulean-route2': 'route',
  'world-cerulean-dungeon-entry': 'cave',
  'world-cerulean-dungeon-depths': 'cave',
  'world-vermilion-center': 'indoor',
  'world-vermilion-mart': 'indoor',
  'world-vermilion-route1': 'route',
  'world-vermilion-route2': 'route',
  'world-vermilion-dungeon-entry': 'cave',
  'world-vermilion-dungeon-depths': 'cave',
  'world-celadon-center': 'indoor',
  'world-celadon-mart': 'indoor',
  'world-celadon-route1': 'route',
  'world-celadon-route2': 'route',
  'world-celadon-dungeon-entry': 'cave',
  'world-celadon-dungeon-depths': 'cave',
  'world-fuchsia-center': 'indoor',
  'world-fuchsia-mart': 'indoor',
  'world-fuchsia-route1': 'route',
  'world-fuchsia-route2': 'route',
  'world-fuchsia-dungeon-entry': 'cave',
  'world-fuchsia-dungeon-depths': 'cave',
  'world-cinnabar-center': 'indoor',
  'world-cinnabar-mart': 'indoor',
  'world-cinnabar-route1': 'route',
  'world-cinnabar-route2': 'route',
  'world-cinnabar-dungeon-entry': 'cave',
  'world-cinnabar-dungeon-depths': 'cave',
  'world-indigo-center': 'indoor',
  'world-indigo-mart': 'indoor',
  'world-indigo-route1': 'route',
  'world-indigo-route2': 'route',
  'world-indigo-dungeon-entry': 'cave',
  'world-indigo-dungeon-depths': 'cave',
  'world-champion-center': 'indoor',
  'world-champion-mart': 'indoor',
  'world-champion-route1': 'route',
  'world-champion-route2': 'route',
  'world-champion-dungeon-entry': 'cave',
  'world-champion-dungeon-depths': 'cave',
};

export function musicTrackForMap(mapId: MapId): MusicTrackId {
  return MAP_MUSIC[mapId] ?? 'town';
}

export function musicTrackForBattle(mode: BattleMode): MusicTrackId {
  switch (mode) {
    case 'wild':
      return 'battle';
    case 'trainer':
      return 'battle-trainer';
    case 'rocket':
      return 'battle-rocket';
    case 'gym':
      return 'battle-gym';
    case 'boss':
      return 'battle-boss';
  }
}
