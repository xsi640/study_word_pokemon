import type { ElementType, MoveDefinition, MoveEffect, QuizKind, SpeciesDefinition } from '../types';
import { POKEMON_CATALOG } from './pokemon-catalog';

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
  petalDance: move('petal-dance', '花瓣舞', 'grass', 'context', 29, '读懂句子，让花瓣旋转飞舞。', 'petal-dance'),
  flameWheel: move('flame-wheel', '火焰轮', 'fire', 'context', 28, '读懂句子，滚出火焰车轮。', 'flame-wheel'),
  aquaJet: move('aqua-jet', '水流喷射', 'water', 'context', 27, '读懂句子，像喷泉一样冲出。', 'aqua-jet'),
  thunderbolt: move('thunderbolt', '十万伏特', 'electric', 'context', 30, '读懂句子，放出强力闪电。', 'thunderbolt'),
  hyperFang: move('hyper-fang', '必杀门牙', 'normal', 'context', 26, '读懂句子，亮出门牙猛咬。', 'hyper-fang')
} satisfies Record<string, MoveDefinition>;

const LEGACY_MOVES: Record<string, MoveDefinition[]> = {
  bulbasaur: [MOVES.vineWhip, MOVES.seedBomb, MOVES.petalDance, tackle('listen', 12)],
  charmander: [MOVES.scratch, MOVES.ember, MOVES.fireFang, MOVES.flameWheel],
  squirtle: [MOVES.bubble, MOVES.waterGun, MOVES.shellShot, MOVES.aquaJet],
  rattata: [MOVES.quickAttack, MOVES.bite, MOVES.hyperFang, tackle('spelling', 13)],
  pidgey: [MOVES.gust, MOVES.wingAttack, tackle('listen', 11), tackle('spelling', 13)],
  caterpie: [MOVES.stringShot, MOVES.bugBite, tackle('meaning', 11), tackle('spelling', 12)],
  pikachu: [MOVES.thunderShock, MOVES.thunderWave, MOVES.quickAttack, MOVES.thunderbolt],
  zubat: [MOVES.poisonSting, MOVES.bite, tackle('listen', 11), tackle('spelling', 13)],
  geodude: [MOVES.rockThrow, MOVES.defenseCurl, tackle('meaning', 12), tackle('spelling', 14)],
  ekans: [MOVES.poisonSting, MOVES.bite, tackle('meaning', 12), tackle('context', 13)],
  koffing: [MOVES.smog, MOVES.acid, tackle('listen', 11), tackle('meaning', 13)],
  onix: [MOVES.rockTomb, MOVES.rockThrow, MOVES.harden, MOVES.megaPunch]
};

const moveFromId = (moveId: string): MoveDefinition => {
  if (moveId.startsWith('tackle-')) {
    return tackle(moveId.slice('tackle-'.length) as QuizKind, 12);
  }
  const move = MOVES[moveId as keyof typeof MOVES];
  if (!move) throw new Error(`Unknown move: ${moveId}`);
  return move;
};

export const SPECIES: Record<string, SpeciesDefinition> = POKEMON_CATALOG.reduce<Record<string, SpeciesDefinition>>(
  (species, entry) => {
    species[entry.id] = {
      id: entry.id,
      name: entry.name,
      enName: entry.enName,
      nationalDex: entry.nationalDex,
      types: entry.types,
      baseHp: entry.baseHp,
      attack: entry.attack,
      description: entry.description,
      moves: LEGACY_MOVES[entry.id] ?? entry.moveIds.map(moveFromId),
      habitats: entry.habitats,
      habitatNote: entry.habitatNote,
      evolutionText: entry.evolutionText,
      rarity: entry.rarity
    };
    return species;
  },
  {}
);

export const STARTERS = ['pikachu', 'bulbasaur', 'charmander', 'squirtle'] as const;

export const ELEMENT_TYPES: ElementType[] = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy'
];

export const TYPE_LABELS: Record<ElementType, string> = {
  normal: '一般',
  fire: '火',
  water: '水',
  electric: '电',
  grass: '草',
  ice: '冰',
  fighting: '格斗',
  poison: '毒',
  ground: '地面',
  flying: '飞行',
  psychic: '超能力',
  bug: '虫',
  rock: '岩石',
  ghost: '幽灵',
  dragon: '龙',
  dark: '恶',
  steel: '钢',
  fairy: '妖精'
};

export const TYPE_COLORS: Record<ElementType, string> = {
  normal: '#9b9b86',
  fire: '#e85d3d',
  water: '#3f8fd4',
  electric: '#f0c419',
  grass: '#4fae63',
  ice: '#6dc6d8',
  fighting: '#c5573f',
  poison: '#a45cb6',
  ground: '#c49b5a',
  flying: '#87a6d8',
  psychic: '#e86691',
  bug: '#8bbf3f',
  rock: '#a58b64',
  ghost: '#7166b0',
  dragon: '#6657cf',
  dark: '#66564c',
  steel: '#8fa3b8',
  fairy: '#e58ac9'
};

type TypeChartEntry = {
  superEffective: ElementType[];
  notVeryEffective: ElementType[];
  noEffect: ElementType[];
};

export const TYPE_CHART: Record<ElementType, TypeChartEntry> = {
  normal: {
    superEffective: [],
    notVeryEffective: ['rock', 'steel'],
    noEffect: ['ghost']
  },
  fire: {
    superEffective: ['grass', 'ice', 'bug', 'steel'],
    notVeryEffective: ['fire', 'water', 'rock', 'dragon'],
    noEffect: []
  },
  water: {
    superEffective: ['fire', 'ground', 'rock'],
    notVeryEffective: ['water', 'grass', 'dragon'],
    noEffect: []
  },
  electric: {
    superEffective: ['water', 'flying'],
    notVeryEffective: ['electric', 'grass', 'dragon'],
    noEffect: ['ground']
  },
  grass: {
    superEffective: ['water', 'ground', 'rock'],
    notVeryEffective: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'],
    noEffect: []
  },
  ice: {
    superEffective: ['grass', 'ground', 'flying', 'dragon'],
    notVeryEffective: ['fire', 'water', 'ice', 'steel'],
    noEffect: []
  },
  fighting: {
    superEffective: ['normal', 'ice', 'rock', 'dark', 'steel'],
    notVeryEffective: ['poison', 'flying', 'psychic', 'bug', 'fairy'],
    noEffect: ['ghost']
  },
  poison: {
    superEffective: ['grass', 'fairy'],
    notVeryEffective: ['poison', 'ground', 'rock', 'ghost'],
    noEffect: ['steel']
  },
  ground: {
    superEffective: ['fire', 'electric', 'poison', 'rock', 'steel'],
    notVeryEffective: ['grass', 'bug'],
    noEffect: ['flying']
  },
  flying: {
    superEffective: ['grass', 'fighting', 'bug'],
    notVeryEffective: ['electric', 'rock', 'steel'],
    noEffect: []
  },
  psychic: {
    superEffective: ['fighting', 'poison'],
    notVeryEffective: ['psychic', 'steel'],
    noEffect: ['dark']
  },
  bug: {
    superEffective: ['grass', 'psychic', 'dark'],
    notVeryEffective: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'],
    noEffect: []
  },
  rock: {
    superEffective: ['fire', 'ice', 'flying', 'bug'],
    notVeryEffective: ['fighting', 'ground', 'steel'],
    noEffect: []
  },
  ghost: {
    superEffective: ['psychic', 'ghost'],
    notVeryEffective: ['dark'],
    noEffect: ['normal']
  },
  dragon: {
    superEffective: ['dragon'],
    notVeryEffective: ['steel'],
    noEffect: ['fairy']
  },
  dark: {
    superEffective: ['psychic', 'ghost'],
    notVeryEffective: ['fighting', 'dark', 'fairy'],
    noEffect: []
  },
  steel: {
    superEffective: ['ice', 'rock', 'fairy'],
    notVeryEffective: ['fire', 'water', 'electric', 'steel'],
    noEffect: []
  },
  fairy: {
    superEffective: ['fighting', 'dragon', 'dark'],
    notVeryEffective: ['fire', 'poison', 'steel'],
    noEffect: []
  }
};

export function typeMultiplier(attack: ElementType, defense: ElementType | ElementType[]): number {
  const defenders = Array.isArray(defense) ? defense : [defense];
  return defenders.reduce((multiplier, defender) => {
    const chart = TYPE_CHART[attack];
    if (chart.noEffect.includes(defender)) return multiplier * 0;
    if (chart.superEffective.includes(defender)) return multiplier * 2;
    if (chart.notVeryEffective.includes(defender)) return multiplier * 0.5;
    return multiplier;
  }, 1);
}
