import { SPECIES, typeMultiplier } from '../data/species';
import type { BattleMode, MoveDefinition, PokemonInstance } from '../types';

export interface DamageOutcome {
  damage: number;
  multiplier: number;
  crit: boolean;
}

export interface CatchOutcome {
  chance: number;
  caught: boolean;
}

export type RandomSource = () => number;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export function resolvePlayerDamage(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  random: RandomSource = Math.random,
  damageScale = 1
): DamageOutcome {
  const attackerSpecies = SPECIES[attacker.speciesId];
  const defenderSpecies = SPECIES[defender.speciesId];
  const multiplier = typeMultiplier(move.type, defenderSpecies.types);
  if (multiplier === 0) return { damage: 0, multiplier, crit: false };
  const crit = random() < 0.16;
  const variance = 0.9 + random() * 0.2;
  const damage = Math.max(
    5,
    Math.round(
      (move.power + attacker.level * 1.4 + attackerSpecies.attack * 0.4) *
        multiplier *
        (crit ? 1.5 : 1) *
        variance *
        0.5 *
        Math.max(0, damageScale)
    )
  );
  return { damage, multiplier, crit };
}

export function resolveEnemyDamage(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  random: RandomSource = Math.random,
  damageScale = 1
): DamageOutcome {
  const defenderSpecies = SPECIES[defender.speciesId];
  const multiplier = typeMultiplier(move.type, defenderSpecies.types);
  if (multiplier === 0) return { damage: 0, multiplier, crit: false };
  const variance = 0.9 + random() * 0.2;
  const damage = Math.max(
    4,
    Math.round(
      (move.power * 0.45 + attacker.level * 0.7) * multiplier * variance * 0.5 * Math.max(0, damageScale)
    )
  );
  return { damage, multiplier, crit: false };
}

function pickRandom<T>(items: T[], random: RandomSource): T {
  return items[Math.min(items.length - 1, Math.floor(clamp01(random()) * items.length))];
}

function scoreMove(
  move: MoveDefinition,
  player: PokemonInstance,
  lastMoveId: string | undefined,
  random: RandomSource
): number {
  const playerTypes = SPECIES[player.speciesId].types;
  const effectiveness = typeMultiplier(move.type, playerTypes);
  return move.power * 0.8 + effectiveness * 16 + random() * 5 - (move.id === lastMoveId ? 12 : 0);
}

export function chooseEnemyMove(
  enemy: PokemonInstance,
  player: PokemonInstance,
  mode: BattleMode,
  lastMoveId?: string,
  random: RandomSource = Math.random
): MoveDefinition {
  const moves = enemy.moves.length > 0 ? enemy.moves : SPECIES[enemy.speciesId].moves;
  if (moves.length === 1 || mode === 'wild') return pickRandom(moves, random);

  const playerTypes = SPECIES[player.speciesId].types;
  const superEffective = moves.filter((move) => typeMultiplier(move.type, playerTypes) > 1);

  if (mode === 'trainer') {
    if (superEffective.length > 0 && random() < 0.72) return pickRandom(superEffective, random);
    return pickRandom(moves, random);
  }

  if (mode === 'rocket') {
    const strongest = [...moves].sort((left, right) => right.power - left.power);
    return random() < 0.78 ? strongest[0] : pickRandom(strongest.slice(0, Math.min(3, strongest.length)), random);
  }

  // Gym leaders grade both raw power and type pressure, while avoiding a loop of
  // the exact same move every turn.
  const scored = moves
    .map((move) => ({ move, score: scoreMove(move, player, lastMoveId, random) }))
    .sort((left, right) => right.score - left.score);
  return scored[0].move;
}

export function calculateCatchChance(
  correctCount: number,
  totalQuestions: number,
  enemyHpRatio: number
): number {
  const correct = Math.min(totalQuestions, Math.max(0, Math.round(correctCount)));
  if (correct >= totalQuestions) return 1;
  const ratio = totalQuestions > 0 ? correct / totalQuestions : 0;
  const baseChance = ratio >= 5 / 6
    ? 0.8
    : ratio >= 4 / 6
      ? 0.6
      : ratio >= 3 / 6
        ? 0.4
        : ratio >= 2 / 6
          ? 0.24
          : ratio >= 1 / 6
            ? 0.1
            : 0.03;
  const hpBonus = 1 - clamp01(enemyHpRatio) * 0.22;
  return Math.min(1, baseChance * hpBonus);
}

export function resolveCatchOutcome(
  correctCount: number,
  totalQuestions: number,
  enemyHpRatio: number,
  random: RandomSource = Math.random
): CatchOutcome {
  const chance = calculateCatchChance(correctCount, totalQuestions, enemyHpRatio);
  return { chance, caught: random() < chance };
}

export function experienceForEnemyTeam(
  enemies: PokemonInstance[],
  defeatedCount: number,
  mode: BattleMode
): number {
  return enemies.slice(0, Math.max(0, defeatedCount)).reduce((total, enemy) => {
    const base = 22 + enemy.level * 10;
    const multiplier = mode === 'boss' ? 4 : mode === 'gym' ? 1.8 : mode === 'rocket' ? 1.4 : mode === 'trainer' ? 1.25 : 1;
    return total + Math.round(base * multiplier);
  }, 0);
}
