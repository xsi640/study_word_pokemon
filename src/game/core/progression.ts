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
  charmander: { level: 16, speciesId: 'charmeleon' },
  squirtle: { level: 16, speciesId: 'wartortle' },
  caterpie: { level: 10, speciesId: 'metapod' },
  pidgey: { level: 18, speciesId: 'pidgeotto' },
  rattata: { level: 20, speciesId: 'raticate' }
};

export const xpToNextLevel = (level: number): number => Math.max(40, Math.round(28 + level * 14));

export const maxHpForLevel = (speciesId: string, level: number): number => {
  const species = SPECIES[speciesId];
  return species ? species.baseHp + level * 3 : 20 + level * 3;
};

export function experienceForDefeat(level: number, mode: BattleMode): number {
  const base = 22 + level * 10;
  const multiplier = mode === 'gym' ? 1.8 : mode === 'rocket' ? 1.4 : mode === 'trainer' ? 1.25 : 1;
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
