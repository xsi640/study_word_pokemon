import { MAPS, DUNGEON_MAP_IDS } from '../data/maps';
import { LEGACY_BADGE_ALIASES, badgeById, isGymMapId } from '../data/chapter-mainline';
import { ELEMENT_TYPES, MOVES, SPECIES } from '../data/species';
import {
  DEFAULT_TEXTBOOK_SELECTION,
  getSelectedWordIds,
  getWordById,
  normalizeTextbookSelection,
  validateTextbookSelection,
  type TextbookSelection
} from '../data/textbooks';
import type {
  BattleMode,
  BattleSnapshot,
  CatchProgress,
  ElementType,
  GameState,
  MapId,
  MoveDefinition,
  PlayerCharacter,
  PokemonInstance,
  QuizKind,
  WordProgress
} from '../types';
import {
  TRAINING_XP_PER_COIN,
  grantExperience,
  maxHpForLevel,
  trainingCostForPokemon,
  xpToNextLevel,
  type GrowthResult
} from './progression';
import {
  PLAYER_INDEX_VERSION,
  SAVE_KEY,
  SAVE_VERSION,
  findPlayerIdsInStorage,
  generatePlayerId,
  hasLegacySavedState,
  hasPlayerSavedState,
  hasSavedState,
  loadPlayerSave,
  loadSavedState,
  playerSaveKey,
  playerSummaryFromState,
  readPlayerIndex,
  savePlayerState,
  setActivePlayer,
  writePlayerIndex,
  writeSavedState,
  type LoadedSave,
  type PlayerProfileSummary,
  type SaveRecord
} from './save-system';

export type { PlayerProfileSummary } from './save-system';

const PLAYER_CHARACTERS: PlayerCharacter[] = ['red', 'misty', 'may', 'brendan'];
const BATTLE_MODES: BattleMode[] = ['wild', 'trainer', 'rocket', 'gym', 'boss'];
const QUIZ_KINDS: QuizKind[] = ['listen', 'meaning', 'spelling', 'context'];
const FACINGS: GameState['facing'][] = ['up', 'down', 'left', 'right'];
const KNOWN_MOVES = Object.values(MOVES);
const CENTER_TOWN_MAP: Partial<Record<MapId, MapId>> = {
  centerPallet: 'pallet',
  centerViridian: 'viridian',
  centerPewter: 'pewter'
};

export const WORLD_TELEPORT_FLAG = 'worldTeleportUnlocked';

export const DEFAULT_STATE: GameState = {
  version: SAVE_VERSION,
  started: false,
  playerName: '小训练家',
  playerCharacter: 'red',
  selectedTextbookIds: [...DEFAULT_TEXTBOOK_SELECTION.selectedTextbookIds],
  mainTextbookId: DEFAULT_TEXTBOOK_SELECTION.mainTextbookId,
  starterId: null,
  currentMap: 'pallet',
  visitedMaps: ['pallet'],
  playerX: 13,
  playerY: 12,
  facing: 'down',
  party: [],
  pc: [],
  inventory: { pokeballs: 8, potions: 3 },
  coins: 120,
  badges: [],
  seenSpecies: [],
  caughtSpecies: [],
  wordProgress: {},
  flags: {},
  totalSteps: 0,
  trailProgress: 0,
  lastCenter: { map: 'centerViridian', x: 13, y: 13 },
  activeBattle: null,
  pendingToast: null,
  settings: {
    reducedEffects: false,
    musicEnabled: true,
    musicVolume: 0.35,
    sfxEnabled: true,
    sfxVolume: 0.55
  },
  savedAt: 0
};

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const isRecord = (value: unknown): value is SaveRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const finiteNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const integerInRange = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;

const isMapId = (value: unknown): value is MapId => typeof value === 'string' && value in MAPS;

const townMapsFor = (mapId: MapId): MapId[] => {
  const town = CENTER_TOWN_MAP[mapId];
  return town ? [mapId, town] : [mapId];
};

function normalizeVisitedMaps(value: unknown, currentMap: MapId): MapId[] {
  const visited = new Set<MapId>();
  if (Array.isArray(value)) {
    value.forEach((mapId) => {
      if (isMapId(mapId)) visited.add(mapId);
    });
  }
  townMapsFor(currentMap).forEach((mapId) => visited.add(mapId));
  return [...visited];
}

function normalizeMove(value: unknown): MoveDefinition | null {
  if (!isRecord(value) || typeof value.id !== 'string') return null;
  const known = KNOWN_MOVES.find((move) => move.id === value.id);
  if (known) return { ...known };
  if (
    typeof value.name === 'string' &&
    ELEMENT_TYPES.includes(value.type as ElementType) &&
    QUIZ_KINDS.includes(value.quiz as QuizKind) &&
    typeof value.power === 'number' &&
    Number.isFinite(value.power) &&
    typeof value.description === 'string'
  ) {
    return {
      id: value.id,
      name: value.name,
      type: value.type as ElementType,
      quiz: value.quiz as QuizKind,
      power: Math.max(1, Math.round(value.power)),
      description: value.description
    };
  }
  return null;
}

function normalizePokemon(value: unknown): PokemonInstance | null {
  if (!isRecord(value) || typeof value.speciesId !== 'string') return null;
  const species = SPECIES[value.speciesId];
  if (!species) return null;
  const level = integerInRange(value.level, 1, 100, 5);
  const maxHp = integerInRange(value.maxHp, 1, 9999, maxHpForLevel(value.speciesId, level));
  const hp = integerInRange(value.hp, 0, maxHp, maxHp);
  const moves = Array.isArray(value.moves)
    ? value.moves.map(normalizeMove).filter((move): move is MoveDefinition => Boolean(move)).slice(0, 4)
    : [];
  return {
    uid: typeof value.uid === 'string' && value.uid ? value.uid : `${value.speciesId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    speciesId: value.speciesId,
    nickname: typeof value.nickname === 'string' ? value.nickname : undefined,
    level,
    xp: integerInRange(value.xp, 0, 1_000_000, 0),
    xpToNext: xpToNextLevel(level),
    hp,
    maxHp,
    moves: moves.length > 0 ? moves : species.moves.map((move) => ({ ...move }))
  };
}

function normalizeCatch(value: unknown): CatchProgress | undefined {
  if (!isRecord(value)) return undefined;
  const totalQuestions = integerInRange(value.totalQuestions, 1, 10, 6);
  const nextQuestionIndex = integerInRange(value.nextQuestionIndex, 0, totalQuestions, 0);
  const correctCount = integerInRange(value.correctCount, 0, nextQuestionIndex, 0);
  const chance = typeof value.chance === 'number' && Number.isFinite(value.chance)
    ? Math.min(1, Math.max(0, value.chance))
    : undefined;
  const outcome = value.outcome === 'caught' || value.outcome === 'escaped' ? value.outcome : undefined;
  return {
    active: value.active === true,
    totalQuestions,
    nextQuestionIndex,
    correctCount,
    chance,
    outcome
  };
}

function normalizeBattle(value: unknown): BattleSnapshot | null {
  if (!isRecord(value) || !BATTLE_MODES.includes(value.mode as BattleMode)) return null;
  const enemyTeam = Array.isArray(value.enemyTeam)
    ? value.enemyTeam.map(normalizePokemon).filter((pokemon): pokemon is PokemonInstance => Boolean(pokemon))
    : [];
  if (enemyTeam.length === 0) return null;
  const sourceMap = isMapId(value.sourceMap) ? value.sourceMap : 'pallet';
  const wordPool = Array.isArray(value.wordPool)
    ? [...new Set(value.wordPool.filter((id): id is string => typeof id === 'string' && Boolean(getWordById(id))))]
    : [];
  const rawBadge = typeof value.badge === 'string' ? value.badge : undefined;
  const badge = rawBadge ? (LEGACY_BADGE_ALIASES[rawBadge] ?? rawBadge) : undefined;
  const unitTitles = Array.isArray(value.unitTitles)
    ? value.unitTitles
        .filter((pair): pair is [string, string] =>
          Array.isArray(pair) && pair.length === 2 && pair.every((entry) => typeof entry === 'string'))
        .map((pair) => [pair[0], pair[1]] as [string, string])
    : [];
  return {
    id: typeof value.id === 'string' ? value.id : `battle-${Date.now()}`,
    mode: value.mode as BattleMode,
    title: typeof value.title === 'string' ? value.title : '宝可梦对战',
    trainerName: typeof value.trainerName === 'string' ? value.trainerName : undefined,
    trainerSprite: typeof value.trainerSprite === 'string' ? value.trainerSprite : undefined,
    enemyTeam,
    enemyIndex: integerInRange(value.enemyIndex, 0, enemyTeam.length - 1, 0),
    playerIndex: integerInRange(value.playerIndex, 0, 5, 0),
    turn: integerInRange(value.turn, 0, 100_000, 0),
    sourceMap,
    flagsOnWin: Array.isArray(value.flagsOnWin)
      ? value.flagsOnWin.filter((flag): flag is string => typeof flag === 'string')
      : [],
    catchOnlyFlags: Array.isArray(value.catchOnlyFlags)
      ? value.catchOnlyFlags.filter((flag): flag is string => typeof flag === 'string')
      : undefined,
    rewardCoins: integerInRange(value.rewardCoins, 0, 1_000_000, 0),
    badge,
    finalBattle: value.finalBattle === true ? true : undefined,
    catchableSpeciesId: typeof value.catchableSpeciesId === 'string' && SPECIES[value.catchableSpeciesId]
      ? value.catchableSpeciesId
      : undefined,
    catch: normalizeCatch(value.catch),
    wordPool: wordPool.length > 0 ? wordPool : undefined,
    bookLabel: typeof value.bookLabel === 'string' ? value.bookLabel : undefined,
    moduleLabel: typeof value.moduleLabel === 'string' ? value.moduleLabel : undefined,
    unitTitles: unitTitles.length > 0 ? unitTitles : undefined,
    enemyLastMoveId: typeof value.enemyLastMoveId === 'string' ? value.enemyLastMoveId : undefined,
    log: Array.isArray(value.log) ? value.log.filter((line): line is string => typeof line === 'string').slice(-80) : []
  };
}

function normalizeWordProgress(value: unknown): Record<string, WordProgress> {
  if (!isRecord(value)) return {};
  const result: Record<string, WordProgress> = {};
  for (const [wordId, progress] of Object.entries(value)) {
    if (!isRecord(progress)) continue;
    result[wordId] = {
      seen: integerInRange(progress.seen, 0, 1_000_000, 0),
      correct: integerInRange(progress.correct, 0, 1_000_000, 0),
      wrong: integerInRange(progress.wrong, 0, 1_000_000, 0),
      mastery: Math.min(5, Math.max(0, finiteNumber(progress.mastery, 0))),
      lastSeen: Math.max(0, finiteNumber(progress.lastSeen, 0))
    };
  }
  return result;
}

function normalizeState(record: SaveRecord): GameState | null {
  if (record.started !== true && record.started !== false && record.started !== undefined) return null;
  const party = Array.isArray(record.party)
    ? record.party.map(normalizePokemon).filter((pokemon): pokemon is PokemonInstance => Boolean(pokemon)).slice(0, 6)
    : [];
  const pc = Array.isArray(record.pc)
    ? record.pc.map(normalizePokemon).filter((pokemon): pokemon is PokemonInstance => Boolean(pokemon))
    : [];
  const inventory = isRecord(record.inventory) ? record.inventory : {};
  const lastCenter = isRecord(record.lastCenter) ? record.lastCenter : {};
  const currentMap = isMapId(record.currentMap) ? record.currentMap : DEFAULT_STATE.currentMap;
  const playerCharacter = PLAYER_CHARACTERS.includes(record.playerCharacter as PlayerCharacter)
    ? record.playerCharacter as PlayerCharacter
    : 'red';
  const textbookSelection = normalizeTextbookSelection({
    selectedTextbookIds: Array.isArray(record.selectedTextbookIds)
      ? record.selectedTextbookIds.filter((id): id is string => typeof id === 'string')
      : undefined,
    mainTextbookId: typeof record.mainTextbookId === 'string' ? record.mainTextbookId : undefined
  });
  const flags: Record<string, boolean> = {};
  if (isRecord(record.flags)) {
    for (const [flag, value] of Object.entries(record.flags)) {
      if (typeof value === 'boolean') flags[flag] = value;
    }
  }
  const visitedMaps = normalizeVisitedMaps(record.visitedMaps, currentMap);

  return {
    ...clone(DEFAULT_STATE),
    ...record,
    version: SAVE_VERSION,
    started: record.started === true,
    playerName: typeof record.playerName === 'string' && record.playerName ? record.playerName : DEFAULT_STATE.playerName,
    playerCharacter,
    selectedTextbookIds: textbookSelection.selectedTextbookIds,
    mainTextbookId: textbookSelection.mainTextbookId,
    starterId: typeof record.starterId === 'string' && SPECIES[record.starterId] ? record.starterId : null,
    currentMap,
    visitedMaps,
    playerX: integerInRange(record.playerX, 1, Math.max(1, MAPS[currentMap].width - 2), DEFAULT_STATE.playerX),
    playerY: integerInRange(record.playerY, 1, Math.max(1, MAPS[currentMap].height - 2), DEFAULT_STATE.playerY),
    facing: FACINGS.includes(record.facing as GameState['facing']) ? record.facing as GameState['facing'] : 'down',
    party,
    pc,
    inventory: {
      pokeballs: integerInRange(inventory.pokeballs, 0, 9999, DEFAULT_STATE.inventory.pokeballs),
      potions: integerInRange(inventory.potions, 0, 9999, DEFAULT_STATE.inventory.potions)
    },
    coins: integerInRange(record.coins, 0, 9_999_999, DEFAULT_STATE.coins),
    badges: Array.isArray(record.badges)
      ? [...new Set(record.badges
          .filter((badge): badge is string => typeof badge === 'string')
          .map((badge) => LEGACY_BADGE_ALIASES[badge] ?? badge)
          .filter((badge) => Boolean(badgeById(badge))))]
      : [],
    seenSpecies: Array.isArray(record.seenSpecies)
      ? record.seenSpecies.filter((id): id is string => typeof id === 'string' && Boolean(SPECIES[id]))
      : [],
    caughtSpecies: Array.isArray(record.caughtSpecies)
      ? record.caughtSpecies.filter((id): id is string => typeof id === 'string' && Boolean(SPECIES[id]))
      : [],
    wordProgress: normalizeWordProgress(record.wordProgress),
    flags,
    totalSteps: integerInRange(record.totalSteps, 0, 1_000_000_000, 0),
    trailProgress: integerInRange(record.trailProgress, 0, 11, 0),
    lastCenter: {
      map: isMapId(lastCenter.map) ? lastCenter.map : DEFAULT_STATE.lastCenter.map,
      x: integerInRange(lastCenter.x, 1, 40, DEFAULT_STATE.lastCenter.x),
      y: integerInRange(lastCenter.y, 1, 40, DEFAULT_STATE.lastCenter.y)
    },
    activeBattle: normalizeBattle(record.activeBattle),
    pendingToast: typeof record.pendingToast === 'string' ? record.pendingToast : null,
    settings: {
      reducedEffects: isRecord(record.settings) && record.settings.reducedEffects === true,
      musicEnabled: !isRecord(record.settings) || record.settings.musicEnabled !== false,
      musicVolume: isRecord(record.settings)
        ? Math.min(1, Math.max(0, finiteNumber(record.settings.musicVolume, DEFAULT_STATE.settings.musicVolume)))
        : DEFAULT_STATE.settings.musicVolume,
      sfxEnabled: !isRecord(record.settings) || record.settings.sfxEnabled !== false,
      sfxVolume: isRecord(record.settings)
        ? Math.min(1, Math.max(0, finiteNumber(record.settings.sfxVolume, DEFAULT_STATE.settings.sfxVolume)))
        : DEFAULT_STATE.settings.sfxVolume
    },
    savedAt: Math.max(0, finiteNumber(record.savedAt, 0))
  };
}

let activePlayerId: string | null = null;

function initializeGameState(): LoadedSave<GameState> {
  const loadedIndex = readPlayerIndex();
  const indexedIds = [
    loadedIndex.index.activeId,
    ...loadedIndex.index.players.map((player) => player.id)
  ].filter((id): id is string => Boolean(id));

  for (const id of indexedIds) {
    const loaded = loadPlayerSave(id, normalizeState);
    if (!loaded.state) continue;
    activePlayerId = id;
    if (loadedIndex.index.activeId !== id) setActivePlayer(id);
    return loaded;
  }

  const scannedIds = findPlayerIdsInStorage();
  if (scannedIds.length > 0) {
    const summaries: PlayerProfileSummary[] = [];
    let firstState: LoadedSave<GameState> | null = null;
    let firstId: string | null = null;
    for (const id of scannedIds) {
      const loaded = loadPlayerSave(id, normalizeState);
      if (!loaded.state) continue;
      summaries.push(playerSummaryFromState(id, loaded.state));
      if (!firstState) {
        firstState = loaded;
        firstId = id;
      }
    }
    if (firstState && firstId) {
      activePlayerId = firstId;
      writePlayerIndex({
        version: PLAYER_INDEX_VERSION,
        activeId: firstId,
        players: summaries
      });
      return firstState;
    }
  }

  const legacy = loadSavedState(normalizeState);
  if (legacy.state && legacy.state.started) {
    const id = generatePlayerId();
    const migratedState = normalizeState(clone(legacy.state) as unknown as SaveRecord) ?? legacy.state;
    activePlayerId = id;
    savePlayerState(id, migratedState, true);
    return { ...legacy, state: migratedState };
  }
  return legacy;
}

const initial = initializeGameState();
export const state: GameState = initial.state ?? normalizeState(clone(DEFAULT_STATE) as unknown as SaveRecord)!;
export const saveLoadInfo = { source: initial.source, recovered: initial.recovered, reason: initial.reason };

let pendingSaveTimer: ReturnType<typeof setTimeout> | null = null;

export const hasSave = (): boolean =>
  listPlayers().length > 0 ||
  findPlayerIdsInStorage().some((id) => hasPlayerSavedState(id)) ||
  hasLegacySavedState() ||
  hasSavedState();

export function saveNow(): void {
  if (pendingSaveTimer) {
    clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
  state.savedAt = Date.now();
  if (activePlayerId) {
    savePlayerState(activePlayerId, state, true);
  } else {
    writeSavedState(state);
  }
}

export function requestSave(delayMs = 900): void {
  if (pendingSaveTimer) clearTimeout(pendingSaveTimer);
  pendingSaveTimer = setTimeout(() => {
    pendingSaveTimer = null;
    saveNow();
  }, Math.max(0, delayMs));
}

export function resetGame(): void {
  if (pendingSaveTimer) {
    clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
  Object.assign(state, clone(DEFAULT_STATE));
  state.started = true;
  state.savedAt = Date.now();
  if (activePlayerId) savePlayerState(activePlayerId, state, true);
}

export function setPlayerCharacter(character: PlayerCharacter): void {
  state.playerCharacter = character;
  saveNow();
}

export const PLAYER_NAME_MAX_LENGTH = 12;

export function normalizePlayerName(name: string): string {
  return name.trim();
}

export function validatePlayerName(name: string): string | null {
  const normalized = normalizePlayerName(name);
  if (!normalized) return '请输入玩家名称。';
  if (Array.from(normalized).length > PLAYER_NAME_MAX_LENGTH) {
    return `玩家名称最多 ${PLAYER_NAME_MAX_LENGTH} 个字符。`;
  }
  const key = normalized.toLocaleLowerCase();
  const duplicate = readPlayerIndex().index.players.some(
    (player) => player.name.trim().toLocaleLowerCase() === key
  );
  if (duplicate) return '这个玩家名称已经被使用了，请换一个名字。';
  return null;
}

export function listPlayers(): PlayerProfileSummary[] {
  const { index } = readPlayerIndex();
  return index.players
    .filter((player) => hasPlayerSavedState(player.id))
    .slice()
    .sort((left, right) => right.savedAt - left.savedAt);
}

export function getActivePlayerId(): string | null {
  return activePlayerId;
}

export function getActivePlayerSaveKey(): string {
  return activePlayerId ? playerSaveKey(activePlayerId) : SAVE_KEY;
}

export type CreatePlayerResult = { ok: true; id: string } | { ok: false; error: string };

export function createPlayer(
  name: string,
  character: PlayerCharacter,
  selection: TextbookSelection = DEFAULT_TEXTBOOK_SELECTION
): CreatePlayerResult {
  const error = validatePlayerName(name);
  if (error) return { ok: false, error };
  if (!PLAYER_CHARACTERS.includes(character)) {
    return { ok: false, error: '请选择一名主人公。' };
  }
  const textbookError = validateTextbookSelection(selection);
  if (textbookError) return { ok: false, error: textbookError };
  if (pendingSaveTimer) {
    clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
  if (activePlayerId && state.started) saveNow();
  const existingIds = new Set(listPlayers().map((player) => player.id));
  let id = generatePlayerId();
  while (existingIds.has(id) || hasPlayerSavedState(id)) id = generatePlayerId();

  const fresh = normalizeState(clone(DEFAULT_STATE) as unknown as SaveRecord)!;
  fresh.started = true;
  fresh.playerName = normalizePlayerName(name);
  fresh.playerCharacter = character;
  fresh.selectedTextbookIds = [...selection.selectedTextbookIds];
  fresh.mainTextbookId = selection.mainTextbookId;
  fresh.savedAt = Date.now();
  Object.assign(state, fresh);
  activePlayerId = id;
  savePlayerState(id, state, true);
  Object.assign(saveLoadInfo, { source: 'primary', recovered: false, reason: undefined });
  return { ok: true, id };
}

export type LoadPlayerResult = { ok: true } | { ok: false; error: string };

export function loadPlayer(id: string): LoadPlayerResult {
  if (pendingSaveTimer) {
    clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
  if (activePlayerId === id && state.started) return { ok: true };
  const loaded = loadPlayerSave(id, normalizeState);
  if (!loaded.state) {
    return { ok: false, error: '无法读取该玩家的存档，请选择其他玩家。' };
  }
  if (activePlayerId && state.started && activePlayerId !== id) saveNow();
  Object.assign(state, loaded.state);
  activePlayerId = id;
  if (!setActivePlayer(id)) {
    const { index } = readPlayerIndex();
    writePlayerIndex({
      version: PLAYER_INDEX_VERSION,
      activeId: id,
      players: [...index.players.filter((player) => player.id !== id), playerSummaryFromState(id, state)]
    });
  }
  Object.assign(saveLoadInfo, { source: loaded.source, recovered: loaded.recovered, reason: loaded.reason });
  return { ok: true };
}

export function setFlag(flag: string, value = true): void {
  state.flags[flag] = value;
  saveNow();
}

export function hasFlag(flag: string): boolean {
  return Boolean(state.flags[flag]);
}

export function markMapVisited(mapId: MapId): void {
  if (!isMapId(mapId)) return;
  if (!Array.isArray(state.visitedMaps)) state.visitedMaps = [];
  townMapsFor(mapId).forEach((visitedMap) => {
    if (!state.visitedMaps.includes(visitedMap)) state.visitedMaps.push(visitedMap);
  });
}

export function makePokemon(speciesId: string, level: number): PokemonInstance {
  const species = SPECIES[speciesId];
  if (!species) throw new Error(`Unknown species: ${speciesId}`);
  const maxHp = maxHpForLevel(speciesId, level);
  return {
    uid: `${speciesId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    speciesId,
    level,
    xp: 0,
    xpToNext: xpToNextLevel(level),
    hp: maxHp,
    maxHp,
    moves: species.moves.map((move) => ({ ...move }))
  };
}

export function starterTrainer(speciesId: string): PokemonInstance {
  const starter = makePokemon(speciesId, 6);
  starter.hp = starter.maxHp;
  return starter;
}

export function healParty(): void {
  [...state.party, ...state.pc].forEach((pokemon) => {
    pokemon.hp = pokemon.maxHp;
  });
  saveNow();
}

export interface CenterTrainingSuccess {
  ok: true;
  pokemonIndex: number;
  cost: number;
  coinsBefore: number;
  coinsAfter: number;
  growth: GrowthResult;
  previousLevel: number;
  speciesBefore: string;
  speciesAfter: string;
}

export interface CenterTrainingFailure {
  ok: false;
  reason: 'invalid-member' | 'max-level' | 'insufficient-coins';
  pokemonIndex: number;
  cost: number;
  coins: number;
  coinsNeeded: number;
}

export type CenterTrainingResult = CenterTrainingSuccess | CenterTrainingFailure;

export function upgradePokemonAtCenter(index: number): CenterTrainingResult {
  const pokemon = state.party[index];
  if (!pokemon) {
    return { ok: false, reason: 'invalid-member', pokemonIndex: index, cost: 0, coins: state.coins, coinsNeeded: 0 };
  }
  if (pokemon.level >= 100) {
    return { ok: false, reason: 'max-level', pokemonIndex: index, cost: 0, coins: state.coins, coinsNeeded: 0 };
  }
  const cost = trainingCostForPokemon(pokemon);
  if (state.coins < cost) {
    return {
      ok: false,
      reason: 'insufficient-coins',
      pokemonIndex: index,
      cost,
      coins: state.coins,
      coinsNeeded: cost - state.coins
    };
  }
  const coinsBefore = state.coins;
  const previousLevel = pokemon.level;
  const speciesBefore = pokemon.speciesId;
  state.coins -= cost;
  const growth = grantExperience(pokemon, cost * TRAINING_XP_PER_COIN);
  saveNow();
  return {
    ok: true,
    pokemonIndex: index,
    cost,
    coinsBefore,
    coinsAfter: state.coins,
    growth,
    previousLevel,
    speciesBefore,
    speciesAfter: pokemon.speciesId
  };
}

export function addToParty(pokemon: PokemonInstance): 'party' | 'pc' {
  if (!state.seenSpecies.includes(pokemon.speciesId)) state.seenSpecies.push(pokemon.speciesId);
  if (!state.caughtSpecies.includes(pokemon.speciesId)) state.caughtSpecies.push(pokemon.speciesId);
  if (state.party.length < 6) {
    state.party.push(pokemon);
    saveNow();
    return 'party';
  }
  state.pc.push(pokemon);
  saveNow();
  return 'pc';
}

export function markSeen(speciesId: string): void {
  if (!state.seenSpecies.includes(speciesId)) {
    state.seenSpecies.push(speciesId);
    requestSave();
  }
}

export function recordAnswer(wordId: string, correct: boolean): WordProgress {
  const current = state.wordProgress[wordId] ?? {
    seen: 0,
    correct: 0,
    wrong: 0,
    mastery: 0,
    lastSeen: 0
  };
  current.seen += 1;
  current.lastSeen = Date.now();
  if (correct) {
    current.correct += 1;
    current.mastery = Math.min(5, current.mastery + 1);
  } else {
    current.wrong += 1;
    current.mastery = Math.max(0, current.mastery - 0.5);
  }
  state.wordProgress[wordId] = current;
  requestSave();
  return current;
}

export function getMastery(wordId: string): number {
  return state.wordProgress[wordId]?.mastery ?? 0;
}

export function getLearnedCount(): number {
  const selectedWordIds = new Set(getSelectedWordIds({
    selectedTextbookIds: state.selectedTextbookIds,
    mainTextbookId: state.mainTextbookId
  }));
  return Object.entries(state.wordProgress)
    .filter(([wordId, progress]) => selectedWordIds.has(wordId) && progress.mastery > 0)
    .length;
}

export function getFirstHealthyIndex(): number {
  const index = state.party.findIndex((pokemon) => pokemon.hp > 0);
  return index >= 0 ? index : 0;
}

export function allFainted(): boolean {
  return state.party.length > 0 && state.party.every((pokemon) => pokemon.hp <= 0);
}

export function goToCenter(): void {
  const center = state.lastCenter;
  state.currentMap = center.map;
  state.playerX = center.x;
  state.playerY = center.y;
  markMapVisited(center.map);
  healParty();
  saveNow();
}

export function mapModule(mapId: MapId): 1 | 2 | 'mixed' {
  if (['forest', 'forest-deep', 'forest-north', 'pewter', 'centerPewter', 'gym'].includes(mapId)) return 2;
  if (isGymMapId(mapId)) return 2;
  if (DUNGEON_MAP_IDS.includes(mapId)) return 'mixed';
  return 1;
}

export { SAVE_KEY, SAVE_VERSION };
