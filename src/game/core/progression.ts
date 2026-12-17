import { MOVES, SPECIES } from '../data/species';
import type { BattleMode, MoveDefinition, PokemonInstance } from '../types';

export interface LearnsetEntry {
  level: number;
  moveId: keyof typeof MOVES;
}

export interface EvolutionEntry {
  level: number;
  speciesId: string;
}

export interface GrowthResult {
  pokemon: PokemonInstance;
  xpGained: number;
  levelsGained: number;
  learnedMoves: MoveDefinition[];
  evolution?: { from: string; to: string };
}

export const LEARNSETS: Partial<Record<string, LearnsetEntry[]>> = {
  bulbasaur: [{ level: 9, moveId: 'petalDance' }],
  charmander: [{ level: 9, moveId: 'flameWheel' }],
  squirtle: [{ level: 9, moveId: 'aquaJet' }],
  pikachu: [{ level: 10, moveId: 'thunderbolt' }],
  rattata: [{ level: 10, moveId: 'hyperFang' }]
};

// Evolution stays data-driven. The engine only applies it once the target species
// and its battle sprite exist, so a planned evolution can never break a save.
export const EVOLUTIONS: Partial<Record<string, EvolutionEntry>> = {
  bulbasaur: { level: 16, speciesId: 'ivysaur' },
  ivysaur: { level: 32, speciesId: 'venusaur' },
  charmander: { level: 16, speciesId: 'charmeleon' },
  charmeleon: { level: 36, speciesId: 'charizard' },
  squirtle: { level: 16, speciesId: 'wartortle' },
  wartortle: { level: 36, speciesId: 'blastoise' },
  caterpie: { level: 7, speciesId: 'metapod' },
  metapod: { level: 10, speciesId: 'butterfree' },
  weedle: { level: 7, speciesId: 'kakuna' },
  kakuna: { level: 10, speciesId: 'beedrill' },
  pidgey: { level: 18, speciesId: 'pidgeotto' },
  pidgeotto: { level: 36, speciesId: 'pidgeot' },
  rattata: { level: 20, speciesId: 'raticate' },
  spearow: { level: 20, speciesId: 'fearow' },
  ekans: { level: 22, speciesId: 'arbok' },
  sandshrew: { level: 22, speciesId: 'sandslash' },
  'nidoran-f': { level: 16, speciesId: 'nidorina' },
  'nidoran-m': { level: 16, speciesId: 'nidorino' },
  zubat: { level: 22, speciesId: 'golbat' },
  oddish: { level: 21, speciesId: 'gloom' },
  paras: { level: 24, speciesId: 'parasect' },
  venonat: { level: 31, speciesId: 'venomoth' },
  diglett: { level: 26, speciesId: 'dugtrio' },
  meowth: { level: 28, speciesId: 'persian' },
  psyduck: { level: 33, speciesId: 'golduck' },
  mankey: { level: 28, speciesId: 'primeape' },
  poliwag: { level: 25, speciesId: 'poliwhirl' },
  abra: { level: 16, speciesId: 'kadabra' },
  machop: { level: 28, speciesId: 'machoke' },
  bellsprout: { level: 21, speciesId: 'weepinbell' },
  tentacool: { level: 30, speciesId: 'tentacruel' },
  geodude: { level: 25, speciesId: 'graveler' },
  ponyta: { level: 40, speciesId: 'rapidash' },
  slowpoke: { level: 37, speciesId: 'slowbro' },
  magnemite: { level: 30, speciesId: 'magneton' },
  doduo: { level: 31, speciesId: 'dodrio' },
  seel: { level: 34, speciesId: 'dewgong' },
  grimer: { level: 38, speciesId: 'muk' },
  gastly: { level: 25, speciesId: 'haunter' },
  drowzee: { level: 26, speciesId: 'hypno' },
  krabby: { level: 28, speciesId: 'kingler' },
  voltorb: { level: 30, speciesId: 'electrode' },
  cubone: { level: 28, speciesId: 'marowak' },
  koffing: { level: 35, speciesId: 'weezing' },
  rhyhorn: { level: 42, speciesId: 'rhydon' },
  horsea: { level: 32, speciesId: 'seadra' },
  goldeen: { level: 33, speciesId: 'seaking' },
  magikarp: { level: 20, speciesId: 'gyarados' },
  omanyte: { level: 40, speciesId: 'omastar' },
  kabuto: { level: 40, speciesId: 'kabutops' },
  dratini: { level: 30, speciesId: 'dragonair' },
  dragonair: { level: 55, speciesId: 'dragonite' }
};

export const xpToNextLevel = (level: number): number => Math.max(40, Math.round(28 + level * 14));

export const TRAINING_XP_PER_COIN = 2;

export function xpNeededForNextLevel(pokemon: Pick<PokemonInstance, 'level' | 'xp'>): number {
  if (pokemon.level >= 100) return 0;
  return Math.max(0, xpToNextLevel(pokemon.level) - Math.max(0, pokemon.xp ?? 0));
}

export function trainingCostForPokemon(pokemon: Pick<PokemonInstance, 'level' | 'xp'>): number {
  if (pokemon.level >= 100) return 0;
  return Math.ceil(xpNeededForNextLevel(pokemon) / TRAINING_XP_PER_COIN);
}

export const maxHpForLevel = (speciesId: string, level: number): number => {
  const species = SPECIES[speciesId];
  return species ? species.baseHp + level * 3 : 20 + level * 3;
};

export function experienceForDefeat(level: number, mode: BattleMode): number {
  const base = 22 + level * 10;
  const multiplier = mode === 'boss' ? 4 : mode === 'gym' ? 1.8 : mode === 'rocket' ? 1.4 : mode === 'trainer' ? 1.25 : 1;
  return Math.round(base * multiplier);
}

export function experienceForCatch(level: number): number {
  return Math.round(16 + level * 8);
}

function learnMove(pokemon: PokemonInstance, moveId: keyof typeof MOVES): MoveDefinition | null {
  const move = MOVES[moveId];
  if (!move || pokemon.moves.some((known) => known.id === move.id)) return null;
  if (pokemon.moves.length < 4) {
    pokemon.moves.push({ ...move });
    return move;
  }

  const weakestIndex = pokemon.moves.reduce(
    (weakest, current, index, moves) => (current.power < moves[weakest].power ? index : weakest),
    0
  );
  if (pokemon.moves[weakestIndex].power >= move.power) return null;
  pokemon.moves[weakestIndex] = { ...move };
  return move;
}

export function grantExperience(pokemon: PokemonInstance, amount: number): GrowthResult {
  const xpGained = Math.max(0, Math.round(amount));
  const result: GrowthResult = { pokemon, xpGained, levelsGained: 0, learnedMoves: [] };
  if (xpGained === 0) return result;

  pokemon.xp = Math.max(0, pokemon.xp ?? 0) + xpGained;
  pokemon.xpToNext = xpToNextLevel(pokemon.level);

  while (pokemon.xp >= pokemon.xpToNext && pokemon.level < 100) {
    pokemon.xp -= pokemon.xpToNext;
    pokemon.level += 1;
    result.levelsGained += 1;
    const previousMaxHp = pokemon.maxHp;
    pokemon.maxHp = maxHpForLevel(pokemon.speciesId, pokemon.level);
    pokemon.hp = Math.min(pokemon.maxHp, pokemon.hp + (pokemon.maxHp - previousMaxHp));
    pokemon.xpToNext = xpToNextLevel(pokemon.level);

    for (const entry of LEARNSETS[pokemon.speciesId] ?? []) {
      if (entry.level !== pokemon.level) continue;
      const learned = learnMove(pokemon, entry.moveId);
      if (learned) result.learnedMoves.push(learned);
    }

    const evolution = EVOLUTIONS[pokemon.speciesId];
    if (evolution && pokemon.level >= evolution.level && SPECIES[evolution.speciesId]) {
      const from = pokemon.speciesId;
      pokemon.speciesId = evolution.speciesId;
      const oldMaxHp = pokemon.maxHp;
      pokemon.maxHp = maxHpForLevel(pokemon.speciesId, pokemon.level);
      pokemon.hp = Math.min(pokemon.maxHp, pokemon.hp + (pokemon.maxHp - oldMaxHp));
      result.evolution = { from, to: pokemon.speciesId };
    }
  }

  return result;
}

export function grantPartyExperience(
  party: PokemonInstance[],
  activeIndex: number,
  total: number
): GrowthResult[] {
  return party.map((pokemon, index) => {
    if (pokemon.hp <= 0) return grantExperience(pokemon, 0);
    return grantExperience(pokemon, index === activeIndex ? total : Math.round(total * 0.4));
  });
}
