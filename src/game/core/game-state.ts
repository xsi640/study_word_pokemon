import { SPECIES } from '../data/species';
import type { GameState, MapId, PlayerCharacter, PokemonInstance, WordProgress } from '../types';

const SAVE_KEY = 'word-pokemon-save-v1';
const SAVE_VERSION = 2;

const PLAYER_CHARACTERS: PlayerCharacter[] = ['red', 'misty', 'may', 'brendan'];

export const DEFAULT_STATE: GameState = {
  version: SAVE_VERSION,
  started: false,
  playerName: '小训练家',
  playerCharacter: 'red',
  starterId: null,
  currentMap: 'pallet',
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
  savedAt: 0
};

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function loadState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return clone(DEFAULT_STATE);
    const saved = JSON.parse(raw) as Partial<GameState>;
    if (saved.version !== 1 && saved.version !== SAVE_VERSION) return clone(DEFAULT_STATE);
    const playerCharacter = PLAYER_CHARACTERS.includes(saved.playerCharacter as PlayerCharacter)
      ? saved.playerCharacter as PlayerCharacter
      : 'red';
    return {
      ...clone(DEFAULT_STATE),
      ...saved,
      version: SAVE_VERSION,
      playerCharacter,
      inventory: { ...DEFAULT_STATE.inventory, ...(saved.inventory ?? {}) },
      party: saved.party ?? [],
      pc: saved.pc ?? [],
      badges: saved.badges ?? [],
      seenSpecies: saved.seenSpecies ?? [],
      caughtSpecies: saved.caughtSpecies ?? [],
      wordProgress: saved.wordProgress ?? {},
      flags: saved.flags ?? {},
      lastCenter: saved.lastCenter ?? DEFAULT_STATE.lastCenter
    };
  } catch {
    return clone(DEFAULT_STATE);
  }
}

export const state: GameState = loadState();

export const hasSave = (): boolean => {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw) as Partial<GameState>;
    return Boolean(saved.started);
  } catch {
    return false;
  }
};

export function saveNow(): void {
  state.savedAt = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('存档失败', error);
  }
}

export function resetGame(): void {
  Object.assign(state, clone(DEFAULT_STATE));
  state.started = true;
  state.savedAt = Date.now();
  saveNow();
}

export function setPlayerCharacter(character: PlayerCharacter): void {
  state.playerCharacter = character;
  state.playerName = {
    red: '小智',
    misty: '小霞',
    may: '小遥',
    brendan: '小悠'
  }[character];
  saveNow();
}

export function setFlag(flag: string, value = true): void {
  state.flags[flag] = value;
  saveNow();
}

export function hasFlag(flag: string): boolean {
  return Boolean(state.flags[flag]);
}

export function makePokemon(speciesId: string, level: number): PokemonInstance {
  const species = SPECIES[speciesId];
  if (!species) throw new Error(`Unknown species: ${speciesId}`);
  const maxHp = species.baseHp + level * 3;
  return {
    uid: `${speciesId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    speciesId,
    level,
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
    saveNow();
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
  saveNow();
  return current;
}

export function getMastery(wordId: string): number {
  return state.wordProgress[wordId]?.mastery ?? 0;
}

export function getLearnedCount(): number {
  return Object.values(state.wordProgress).filter((progress) => progress.mastery > 0).length;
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
  healParty();
  saveNow();
}

export function mapModule(mapId: MapId): 1 | 2 | 'mixed' {
  if (['forest', 'pewter', 'centerPewter', 'gym'].includes(mapId)) return 2;
  if (mapId === 'cave') return 'mixed';
  return 1;
}

export { SAVE_KEY };
