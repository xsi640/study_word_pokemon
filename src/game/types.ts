export type QuizKind = 'listen' | 'meaning' | 'spelling' | 'context';
export type Grade = 3 | 4 | 5 | 6;
export type Term = '上' | '下';
export type ModuleNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type ElementType =
  | 'normal'
  | 'fire'
  | 'water'
  | 'electric'
  | 'grass'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy';

export type MapId =
  | 'pallet'
  | 'centerPallet'
  | 'martPallet'
  | 'lab'
  | 'route1'
  | 'route1-meadow'
  | 'route1-grove'
  | 'route1-hill'
  | 'route1-north'
  | 'viridian'
  | 'centerViridian'
  | 'martViridian'
  | 'route2'
  | 'route2-grove'
  | 'forest'
  | 'forest-deep'
  | 'forest-north'
  | 'cave'
  | 'cave-depths-1'
  | 'cave-depths-2'
  | 'cave-core'
  | 'pallet-cavern'
  | 'viridian-cavern'
  | 'pewter-mine'
  | 'pewter'
  | 'centerPewter'
  | 'martPewter'
  | 'gym'
  | 'world-cerulean'
  | 'world-cerulean-center'
  | 'world-cerulean-mart'
  | 'world-cerulean-route1'
  | 'world-cerulean-route2'
  | 'world-cerulean-dungeon-entry'
  | 'world-cerulean-dungeon-depths'
  | 'world-vermilion'
  | 'world-vermilion-center'
  | 'world-vermilion-mart'
  | 'world-vermilion-route1'
  | 'world-vermilion-route2'
  | 'world-vermilion-dungeon-entry'
  | 'world-vermilion-dungeon-depths'
  | 'world-celadon'
  | 'world-celadon-center'
  | 'world-celadon-mart'
  | 'world-celadon-route1'
  | 'world-celadon-route2'
  | 'world-celadon-dungeon-entry'
  | 'world-celadon-dungeon-depths'
  | 'world-fuchsia'
  | 'world-fuchsia-center'
  | 'world-fuchsia-mart'
  | 'world-fuchsia-route1'
  | 'world-fuchsia-route2'
  | 'world-fuchsia-dungeon-entry'
  | 'world-fuchsia-dungeon-depths'
  | 'world-cinnabar'
  | 'world-cinnabar-center'
  | 'world-cinnabar-mart'
  | 'world-cinnabar-route1'
  | 'world-cinnabar-route2'
  | 'world-cinnabar-dungeon-entry'
  | 'world-cinnabar-dungeon-depths'
  | 'world-indigo'
  | 'world-indigo-center'
  | 'world-indigo-mart'
  | 'world-indigo-route1'
  | 'world-indigo-route2'
  | 'world-indigo-dungeon-entry'
  | 'world-indigo-dungeon-depths'
  | 'world-champion'
  | 'world-champion-center'
  | 'world-champion-mart'
  | 'world-champion-route1'
  | 'world-champion-route2'
  | 'world-champion-dungeon-entry'
  | 'world-champion-dungeon-depths'
  | 'world-cerulean-gym'
  | 'world-vermilion-gym'
  | 'world-celadon-gym'
  | 'world-fuchsia-gym'
  | 'world-cinnabar-gym'
  | 'world-indigo-gym'
  | 'world-champion-gym'
  | 'world-cerulean-dungeon'
  | 'world-vermilion-dungeon'
  | 'world-celadon-dungeon'
  | 'world-fuchsia-dungeon'
  | 'world-cinnabar-dungeon'
  | 'world-indigo-dungeon'
  | 'world-champion-dungeon';

export type BattleMode = 'wild' | 'trainer' | 'rocket' | 'gym' | 'boss';

export type MoveEffect =
  | 'tackle'
  | 'vine'
  | 'seed'
  | 'leaf'
  | 'scratch'
  | 'ember'
  | 'fire-fang'
  | 'water-gun'
  | 'bubble'
  | 'shell'
  | 'quick'
  | 'thunder'
  | 'thunder-wave'
  | 'gust'
  | 'wing'
  | 'string'
  | 'bug-bite'
  | 'rock'
  | 'rock-tomb'
  | 'guard'
  | 'harden'
  | 'poison'
  | 'acid'
  | 'smog'
  | 'bite'
  | 'punch'
  | 'petal-dance'
  | 'flame-wheel'
  | 'aqua-jet'
  | 'thunderbolt'
  | 'hyper-fang';

export type HabitatMethod =
  | 'overworld'
  | 'water'
  | 'special'
  | 'static'
  | 'gift'
  | 'pokeflute'
  | 'evolution'
  | 'special-obtain';

export type PlayerCharacter = 'red' | 'misty' | 'may' | 'brendan';

export interface WordEntry {
  id: string;
  word: string;
  meaning: string;
  definition?: string;
  phonetic: string;
  grade: Grade;
  term: Term;
  module: ModuleNumber;
  unitTitles: [string, string];
  order: number;
  bookLabel: string;
  chapterId: string;
  kind: 'word' | 'phrase';
  textbookId?: string;
  groupLabel?: string;
  example?: string;
  exampleZh?: string;
  marked?: 'outside_core';
}

export interface CurriculumModule {
  id: string;
  grade: Grade;
  term: Term;
  module: ModuleNumber;
  unitTitles: [string, string];
  wordIds: string[];
  order: number;
  bookLabel: string;
  chapterId: string;
  storyMap?: MapId;
}

export interface CurriculumStage {
  id: string;
  title: string;
  grade: Grade;
  term: Term;
  bookLabel: string;
  order: number;
  status: 'playable' | 'planned';
  locations: string[];
  note: string;
}

export interface MoveDefinition {
  id: string;
  name: string;
  type: ElementType;
  quiz: QuizKind;
  power: number;
  effect?: MoveEffect;
  description: string;
}

export interface HabitatEntry {
  location: string;
  area?: string;
  methods: HabitatMethod[];
  minLevel?: number;
  maxLevel?: number;
  note?: string;
}

export interface SpeciesDefinition {
  id: string;
  name: string;
  enName: string;
  nationalDex: number;
  types: ElementType[];
  baseHp: number;
  attack: number;
  description: string;
  moves: MoveDefinition[];
  habitats: HabitatEntry[];
  habitatNote?: string;
  evolutionText?: string;
  rarity?: 'common' | 'rare' | 'boss';
}

export interface PokemonInstance {
  uid: string;
  speciesId: string;
  nickname?: string;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  moves: MoveDefinition[];
}

export interface WordProgress {
  seen: number;
  correct: number;
  wrong: number;
  mastery: number;
  lastSeen: number;
}

export interface Inventory {
  pokeballs: number;
  potions: number;
}

export interface BattleSnapshot {
  id: string;
  mode: BattleMode;
  title: string;
  trainerName?: string;
  trainerSprite?: string;
  enemyTeam: PokemonInstance[];
  enemyIndex: number;
  playerIndex: number;
  turn: number;
  sourceMap: MapId;
  flagsOnWin: string[];
  catchOnlyFlags?: string[];
  rewardCoins: number;
  badge?: string;
  finalBattle?: boolean;
  catchableSpeciesId?: string;
  catch?: CatchProgress;
  enemyLastMoveId?: string;
  wordPool?: string[];
  bookLabel?: string;
  moduleLabel?: string;
  unitTitles?: [string, string][];
  log: string[];
}

export interface CatchProgress {
  active: boolean;
  totalQuestions: number;
  nextQuestionIndex: number;
  correctCount: number;
  chance?: number;
  outcome?: 'caught' | 'escaped';
}

export interface GameState {
  version: number;
  started: boolean;
  playerName: string;
  playerCharacter: PlayerCharacter;
  selectedTextbookIds: string[];
  mainTextbookId: string;
  starterId: string | null;
  currentMap: MapId;
  visitedMaps: MapId[];
  playerX: number;
  playerY: number;
  facing: 'up' | 'down' | 'left' | 'right';
  party: PokemonInstance[];
  pc: PokemonInstance[];
  inventory: Inventory;
  coins: number;
  badges: string[];
  seenSpecies: string[];
  caughtSpecies: string[];
  wordProgress: Record<string, WordProgress>;
  flags: Record<string, boolean>;
  totalSteps: number;
  trailProgress: number;
  lastCenter: { map: MapId; x: number; y: number };
  activeBattle: BattleSnapshot | null;
  pendingToast: string | null;
  settings: {
    reducedEffects: boolean;
    musicEnabled: boolean;
    musicVolume: number;
    sfxEnabled: boolean;
    sfxVolume: number;
  };
  savedAt: number;
}

export interface EncounterTableEntry {
  speciesId: string;
  minLevel: number;
  maxLevel: number;
  weight: number;
  requireFlag?: string;
}

export interface NpcDefinition {
  id: string;
  name: string;
  sprite: string;
  x: number;
  y: number;
  dialogue: string[];
  postDefeatDialogue?: string[];
  action?:
    | 'oak'
    | 'mom'
    | 'nurse'
    | 'shop'
    | 'trainer'
    | 'rocket'
    | 'brock'
    | 'leader'
    | 'boss'
    | 'sign'
    | 'gate'
    | 'hint';
  trainerTitle?: string;
  enemyTeam?: { speciesId: string; level: number }[];
  wordModules?: ModuleNumber[];
  requireFlag?: string;
  requireFlags?: string[];
  requiredBadges?: string[];
  setFlag?: string;
  badgeId?: string;
  rewardCoins?: number;
  finalBattle?: boolean;
  blockedDialogue?: string[];
  gateFlag?: string;
  gateMessage?: string;
  patrol?: boolean;
}

export interface PropDefinition {
  x: number;
  y: number;
  kind: 'sign' | 'flower' | 'rock' | 'lamp' | 'cave' | 'waygate' | 'altar';
  text?: string;
  caughtText?: string;
  requireFlag?: string;
  requireFlags?: string[];
  blockedMessage?: string;
  setFlag?: string;
  staticSpeciesId?: string;
  staticLevel?: number;
}

export interface BuildingDefinition {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  style: 'house' | 'lab' | 'center' | 'mart' | 'gym' | 'museum';
  doorX: number;
  doorY: number;
}

export interface PortalDefinition {
  x: number;
  y: number;
  targetMap: MapId;
  targetX: number;
  targetY: number;
  requireFlag?: string;
  requireFlags?: string[];
  blockedMessage?: string;
}

export interface WorldMapDefinition {
  id: MapId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  terrain: string[][];
  buildings: BuildingDefinition[];
  props: PropDefinition[];
  npcs: NpcDefinition[];
  portals: PortalDefinition[];
  encounters: EncounterTableEntry[];
  wordPool: string[];
  encounterChance: number;
  isIndoor?: boolean;
}

export interface WorldDefinition {
  id: string;
  chapterId: string;
  name: string;
  subtitle: string;
  bookLabel: string;
  entryMap: MapId;
  entryX: number;
  entryY: number;
  mapIds: MapId[];
  status: 'playable' | 'planned';
}

export interface QuizQuestion {
  kind: QuizKind;
  word: WordEntry;
  prompt: string;
  promptZh?: string;
  hint?: string;
  hintEn?: string;
  answer: string;
  speakText?: string;
}

export interface TrainerConfig {
  name: string;
  title: string;
  sprite: string;
  enemyTeam: { speciesId: string; level: number }[];
  rewardCoins: number;
  flagsOnWin: string[];
  badge?: string;
  isRocket?: boolean;
  isGym?: boolean;
  afterDialogue?: string[];
}

export interface MapEncounter {
  mode: BattleMode;
  title: string;
  trainer?: TrainerConfig;
  wildSpeciesId?: string;
  wildLevel?: number;
}
