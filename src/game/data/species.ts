import type { ElementType, MoveDefinition, MoveEffect, QuizKind, SpeciesDefinition } from '../types';

const move = (
  id: string,
  name: string,
  type: ElementType,
  quiz: QuizKind,
  power: number,
  description: string,
  effect: MoveEffect
): MoveDefinition => ({ id, name, type, quiz, power, description, effect });

const tackle = (quiz: QuizKind = 'listen', power = 12) =>
  move(`tackle-${quiz}`, '撞击', 'normal', quiz, power, '复习一个简单单词，稳定出招。', 'tackle');

export const MOVES = {
  vineWhip: move('vine-whip', '藤鞭', 'grass', 'meaning', 18, '看中文选英文，挥出藤鞭。', 'vine'),
  seedBomb: move('seed-bomb', '种子炸弹', 'grass', 'spelling', 26, '补全缺失字母，扔出种子炸弹。', 'seed'),
  razorLeaf: move('razor-leaf', '飞叶快刀', 'grass', 'context', 20, '读懂句子，飞出锋利叶片。', 'leaf'),
  ember: move('ember', '火花', 'fire', 'meaning', 18, '看中文选英文，喷出火花。', 'ember'),
  fireFang: move('fire-fang', '火焰牙', 'fire', 'spelling', 26, '补全单词，咬出火焰。', 'fire-fang'),
  scratch: move('scratch', '抓', 'normal', 'listen', 13, '听发音选单词，快速抓击。', 'scratch'),
  waterGun: move('water-gun', '水枪', 'water', 'meaning', 18, '看中文选英文，射出水流。', 'water-gun'),
  bubble: move('bubble', '泡沫', 'water', 'listen', 14, '听发音选单词，吐出泡沫。', 'bubble'),
  shellShot: move('shell-shot', '缩壳冲击', 'water', 'spelling', 25, '补全单词，借壳猛冲。', 'shell'),
  quickAttack: move('quick-attack', '电光一闪', 'normal', 'listen', 14, '听发音选单词，抢先攻击。', 'quick'),
  thunderShock: move('thunder-shock', '电击', 'electric', 'spelling', 24, '补全单词，放出电击。', 'thunder'),
  thunderWave: move('thunder-wave', '电磁波', 'electric', 'meaning', 17, '看中文选英文，麻痹对手。', 'thunder-wave'),
  gust: move('gust', '起风', 'flying', 'listen', 14, '听发音选单词，扇起强风。', 'gust'),
  wingAttack: move('wing-attack', '翅膀攻击', 'flying', 'meaning', 18, '看中文选英文，俯冲攻击。', 'wing'),
  bugBite: move('bug-bite', '虫咬', 'bug', 'meaning', 16, '看中文选英文，咬住对手。', 'bug-bite'),
  stringShot: move('string-shot', '吐丝', 'bug', 'listen', 12, '听发音选单词，缠住对手。', 'string'),
  rockThrow: move('rock-throw', '落石', 'rock', 'spelling', 24, '补全单词，砸下落石。', 'rock'),
  defenseCurl: move('defense-curl', '变圆', 'normal', 'listen', 11, '听发音选单词，稳住阵脚。', 'guard'),
  poisonSting: move('poison-sting', '毒针', 'poison', 'meaning', 17, '看中文选英文，射出毒针。', 'poison'),
  acid: move('acid', '溶解液', 'poison', 'spelling', 23, '补全单词，喷出酸液。', 'acid'),
  smog: move('smog', '浊雾', 'poison', 'context', 20, '读懂句子，喷出浓雾。', 'smog'),
  bite: move('bite', '咬住', 'normal', 'meaning', 16, '看中文选英文，狠狠咬住。', 'bite'),
  rockTomb: move('rock-tomb', '岩石封锁', 'rock', 'context', 25, '读懂句子，用岩石封锁退路。', 'rock-tomb'),
  harden: move('harden', '变硬', 'normal', 'listen', 10, '听发音选单词，强化防御。', 'harden'),
  megaPunch: move('mega-punch', '百万吨拳击', 'normal', 'spelling', 27, '补全单词，挥出重拳。', 'punch'),
  petalDance: move('petal-dance', '花瓣舞', 'grass', 'context', 29, '读懂句子，让花瓣旋转飞舞。', 'leaf'),
  flameWheel: move('flame-wheel', '火焰轮', 'fire', 'meaning', 28, '看中文选英文，滚出火焰车轮。', 'ember'),
  aquaJet: move('aqua-jet', '水流喷射', 'water', 'listen', 27, '听发音选单词，像喷泉一样冲出。', 'water-gun'),
  thunderbolt: move('thunderbolt', '十万伏特', 'electric', 'spelling', 30, '补全单词，放出强力闪电。', 'thunder'),
  hyperFang: move('hyper-fang', '必杀门牙', 'normal', 'meaning', 26, '看中文选英文，亮出门牙猛咬。', 'bite')
} satisfies Record<string, MoveDefinition>;

export const SPECIES: Record<string, SpeciesDefinition> = {
  bulbasaur: {
    id: 'bulbasaur',
    name: '妙蛙种子',
    enName: 'Bulbasaur',
    type: 'grass',
    baseHp: 62,
    attack: 12,
    description: '背上的种子会吸收阳光，是擅长词义题的草系伙伴。',
    moves: [MOVES.vineWhip, MOVES.seedBomb, MOVES.razorLeaf, tackle('listen', 12)],
    rarity: 'common'
  },
  charmander: {
    id: 'charmander',
    name: '小火龙',
    enName: 'Charmander',
    type: 'fire',
    baseHp: 58,
    attack: 13,
    description: '尾巴上的火焰很有精神，擅长听音题的火系伙伴。',
    moves: [MOVES.scratch, MOVES.ember, MOVES.fireFang, tackle('context', 11)],
    rarity: 'common'
  },
  squirtle: {
    id: 'squirtle',
    name: '杰尼龟',
    enName: 'Squirtle',
    type: 'water',
    baseHp: 66,
    attack: 11,
    description: '遇到难题会缩进龟壳思考，擅长拼写题的水系伙伴。',
    moves: [MOVES.bubble, MOVES.waterGun, MOVES.shellShot, tackle('meaning', 12)],
    rarity: 'common'
  },
  rattata: {
    id: 'rattata',
    name: '小拉达',
    enName: 'Rattata',
    type: 'normal',
    baseHp: 38,
    attack: 9,
    description: '动作很快，常在草丛里追着单词卡片跑。',
    moves: [MOVES.quickAttack, MOVES.bite, tackle('meaning', 11), tackle('spelling', 13)],
    rarity: 'common'
  },
  pidgey: {
    id: 'pidgey',
    name: '波波',
    enName: 'Pidgey',
    type: 'flying',
    baseHp: 40,
    attack: 9,
    description: '会把听到的英文单词唱成鸟鸣。',
    moves: [MOVES.gust, MOVES.wingAttack, tackle('listen', 11), tackle('spelling', 13)],
    rarity: 'common'
  },
  caterpie: {
    id: 'caterpie',
    name: '绿毛虫',
    enName: 'Caterpie',
    type: 'bug',
    baseHp: 42,
    attack: 8,
    description: '喜欢在树叶上慢慢拼写单词。',
    moves: [MOVES.stringShot, MOVES.bugBite, tackle('meaning', 11), tackle('spelling', 12)],
    rarity: 'common'
  },
  pikachu: {
    id: 'pikachu',
    name: '皮卡丘',
    enName: 'Pikachu',
    type: 'electric',
    baseHp: 48,
    attack: 12,
    description: '森林里的稀有伙伴，会把单词变成闪电。',
    moves: [MOVES.thunderShock, MOVES.thunderWave, MOVES.quickAttack, tackle('context', 12)],
    rarity: 'rare'
  },
  zubat: {
    id: 'zubat',
    name: '超音蝠',
    enName: 'Zubat',
    type: 'poison',
    baseHp: 40,
    attack: 9,
    description: '靠回声辨认单词，在山洞里飞来飞去。',
    moves: [MOVES.poisonSting, MOVES.bite, tackle('listen', 11), tackle('spelling', 13)],
    rarity: 'common'
  },
  geodude: {
    id: 'geodude',
    name: '小拳石',
    enName: 'Geodude',
    type: 'rock',
    baseHp: 52,
    attack: 11,
    description: '硬邦邦的岩石伙伴，喜欢把单词刻在石头上。',
    moves: [MOVES.rockThrow, MOVES.defenseCurl, tackle('meaning', 12), tackle('spelling', 14)],
    rarity: 'common'
  },
  ekans: {
    id: 'ekans',
    name: '阿柏蛇',
    enName: 'Ekans',
    type: 'poison',
    baseHp: 44,
    attack: 10,
    description: '火箭队常用的蛇形宝可梦，会偷走单词卡片。',
    moves: [MOVES.poisonSting, MOVES.bite, tackle('meaning', 12), tackle('context', 13)],
    rarity: 'common'
  },
  koffing: {
    id: 'koffing',
    name: '瓦斯弹',
    enName: 'Koffing',
    type: 'poison',
    baseHp: 46,
    attack: 10,
    description: '会喷出让人咳嗽的浓雾，火箭队小兵的伙伴。',
    moves: [MOVES.smog, MOVES.acid, tackle('listen', 11), tackle('meaning', 13)],
    rarity: 'common'
  },
  onix: {
    id: 'onix',
    name: '大岩蛇',
    enName: 'Onix',
    type: 'rock',
    baseHp: 72,
    attack: 13,
    description: '尼比道馆的岩石巨蛇，身体像一条长长的单词隧道。',
    moves: [MOVES.rockTomb, MOVES.rockThrow, MOVES.harden, MOVES.megaPunch],
    rarity: 'boss'
  }
};

export const STARTERS = ['bulbasaur', 'charmander', 'squirtle'] as const;

export const TYPE_LABELS: Record<ElementType, string> = {
  normal: '一般',
  grass: '草',
  fire: '火',
  water: '水',
  electric: '电',
  bug: '虫',
  flying: '飞行',
  poison: '毒',
  rock: '岩石',
  ground: '地面'
};

export const TYPE_COLORS: Record<ElementType, string> = {
  normal: '#9b9b86',
  grass: '#4fae63',
  fire: '#e85d3d',
  water: '#3f8fd4',
  electric: '#f0c419',
  bug: '#8bbf3f',
  flying: '#87a6d8',
  poison: '#a45cb6',
  rock: '#a58b64',
  ground: '#c49b5a'
};

const TYPE_ADVANTAGE: Partial<Record<ElementType, ElementType[]>> = {
  fire: ['grass', 'bug'],
  water: ['fire', 'rock', 'ground'],
  grass: ['water', 'rock', 'ground'],
  electric: ['water', 'flying'],
  rock: ['fire', 'flying', 'bug'],
  ground: ['electric', 'fire', 'poison', 'rock'],
  bug: ['grass'],
  flying: ['grass', 'bug'],
  poison: ['grass']
};

export function typeMultiplier(attack: ElementType, defense: ElementType): number {
  if (TYPE_ADVANTAGE[attack]?.includes(defense)) return 1.6;
  if (TYPE_ADVANTAGE[defense]?.includes(attack)) return 0.7;
  return 1;
}
