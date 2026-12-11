import type Phaser from 'phaser';
import type { MoveDefinition, MoveEffect } from '../../types';
import { resolveMoveEffect, moveLabel, type Sprite } from './core';
import { tackleEffect, scratchEffect, quickEffect, shellEffect, fireFangEffect, wingEffect } from './melee';
import { bugBiteEffect, biteEffect, punchEffect, guardEffect, hardenEffect } from './bites';
import { vineEffect, seedEffect, leafEffect } from './grass';
import { emberEffect } from './fire';
import { waterGunEffect, bubbleEffect } from './water';
import { thunderEffect, thunderWaveEffect } from './electric';
import { gustEffect } from './flying';
import { stringEffect } from './bug';
import { rockEffect, rockTombEffect } from './rock';
import { poisonEffect, acidEffect, smogEffect } from './poison';

type EffectFn = (
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
) => Promise<void>;

const EFFECTS: Record<MoveEffect, EffectFn> = {
  tackle: tackleEffect,
  vine: vineEffect,
  seed: seedEffect,
  leaf: leafEffect,
  scratch: scratchEffect,
  ember: emberEffect,
  'fire-fang': fireFangEffect,
  'water-gun': waterGunEffect,
  bubble: bubbleEffect,
  shell: shellEffect,
  quick: quickEffect,
  thunder: thunderEffect,
  'thunder-wave': thunderWaveEffect,
  gust: gustEffect,
  wing: wingEffect,
  string: stringEffect,
  'bug-bite': bugBiteEffect,
  rock: rockEffect,
  'rock-tomb': rockTombEffect,
  guard: guardEffect,
  harden: hardenEffect,
  poison: poisonEffect,
  acid: acidEffect,
  smog: smogEffect,
  bite: biteEffect,
  punch: punchEffect
};

export async function playMoveEffect(
  scene: Phaser.Scene,
  move: MoveDefinition,
  attacker: Sprite,
  defender: Sprite,
  playerAttacking: boolean
): Promise<void> {
  const direction = playerAttacking ? 1 : -1;
  moveLabel(scene, attacker, move, direction);
  const effect = resolveMoveEffect(move);
  const run = EFFECTS[effect] ?? tackleEffect;
  await run(scene, attacker, defender, direction);
}
