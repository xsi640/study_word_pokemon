import Phaser from 'phaser';
import type { ElementType, MoveDefinition, MoveEffect } from '../../types';

export type TravelTarget = { x: number; y: number; angle: number };
export type Sprite = Phaser.GameObjects.Sprite;

export const TYPE_COLORS: Record<ElementType, number> = {
  normal: 0xf2e8c9,
  grass: 0x6fd36e,
  fire: 0xf0753e,
  water: 0x68b8ef,
  electric: 0xf7d84a,
  bug: 0x9ed34d,
  flying: 0xcfe4ff,
  poison: 0xb975d1,
  rock: 0xcbb17e,
  ground: 0xd7ae68
};

const FALLBACK_BY_ID: Record<string, MoveEffect> = {
  'vine-whip': 'vine',
  'seed-bomb': 'seed',
  'razor-leaf': 'leaf',
  ember: 'ember',
  'fire-fang': 'fire-fang',
  scratch: 'scratch',
  'water-gun': 'water-gun',
  bubble: 'bubble',
  'shell-shot': 'shell',
  'quick-attack': 'quick',
  'thunder-shock': 'thunder',
  'thunder-wave': 'thunder-wave',
  gust: 'gust',
  'wing-attack': 'wing',
  'bug-bite': 'bug-bite',
  'string-shot': 'string',
  'rock-throw': 'rock',
  'defense-curl': 'guard',
  'poison-sting': 'poison',
  acid: 'acid',
  smog: 'smog',
  bite: 'bite',
  'rock-tomb': 'rock-tomb',
  harden: 'harden',
  'mega-punch': 'punch',
  'petal-dance': 'petal-dance',
  'flame-wheel': 'flame-wheel',
  'aqua-jet': 'aqua-jet',
  thunderbolt: 'thunderbolt',
  'hyper-fang': 'hyper-fang'
};

const FALLBACK_BY_TYPE: Record<ElementType, MoveEffect> = {
  normal: 'tackle',
  grass: 'vine',
  fire: 'ember',
  water: 'water-gun',
  electric: 'thunder',
  bug: 'bug-bite',
  flying: 'gust',
  poison: 'poison',
  rock: 'rock',
  ground: 'rock'
};

export function resolveMoveEffect(move: MoveDefinition): MoveEffect {
  const savedEffect = (move as Partial<MoveDefinition>).effect;
  if (savedEffect) return savedEffect;
  if (move.id.startsWith('tackle-')) return 'tackle';
  return FALLBACK_BY_ID[move.id] ?? FALLBACK_BY_TYPE[move.type] ?? 'tackle';
}

export const wait = (scene: Phaser.Scene, ms: number): Promise<void> =>
  new Promise((resolve) => {
    scene.time.delayedCall(ms, () => resolve());
  });

export function animate(
  scene: Phaser.Scene,
  duration: number,
  update: (progress: number) => void,
  ease = 'Sine.inOut'
): Promise<void> {
  return new Promise((resolve) => {
    const progress = { t: 0 };
    scene.tweens.add({
      targets: progress,
      t: 1,
      duration,
      ease,
      onUpdate: () => update(progress.t),
      onComplete: () => resolve()
    });
  });
}

export function fadeAndDestroy(scene: Phaser.Scene, target: Phaser.GameObjects.GameObject, duration = 200): void {
  scene.tweens.add({
    targets: target,
    alpha: 0,
    duration,
    onComplete: () => target.destroy()
  });
}

export function addTrail(scene: Phaser.Scene, x: number, y: number, color: number, radius = 5): void {
  const dot = scene.add.circle(x, y, radius, color, 0.7).setDepth(28);
  scene.tweens.add({ targets: dot, alpha: 0, scale: 0.2, duration: 250, onComplete: () => dot.destroy() });
}

export function sparkBurst(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  size = 24,
  rays = 10,
  depth = 31
): void {
  const burst = scene.add.graphics().setPosition(x, y).setDepth(depth);
  burst.fillStyle(color, 0.9);
  burst.fillCircle(0, 0, size * 0.72);
  burst.lineStyle(4, color, 1);
  for (let i = 0; i < rays; i += 1) {
    const angle = (Math.PI * 2 * i) / rays;
    burst.lineBetween(
      Math.cos(angle) * size * 0.5,
      Math.sin(angle) * size * 0.5,
      Math.cos(angle) * size * 1.45,
      Math.sin(angle) * size * 1.45
    );
  }
  burst.lineStyle(3, 0x171522, 0.9);
  burst.strokeCircle(0, 0, size * 0.74);
  scene.tweens.add({
    targets: burst,
    alpha: 0,
    scaleX: 1.5,
    scaleY: 1.5,
    duration: 330,
    ease: 'Quad.out',
    onComplete: () => burst.destroy()
  });
}

export function ring(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  radius: number,
  duration = 420,
  scale = 2.6
): void {
  const pulse = scene.add.circle(x, y, radius, color, 0).setStrokeStyle(5, color, 0.95).setDepth(29);
  scene.tweens.add({ targets: pulse, scale, alpha: 0, duration, ease: 'Quad.out', onComplete: () => pulse.destroy() });
}

export function lunge(
  scene: Phaser.Scene,
  sprite: Sprite,
  targetX: number,
  targetY: number,
  distance: number,
  duration: number,
  arcHeight = 0
): void {
  const angle = Math.atan2(targetY - sprite.y, targetX - sprite.x);
  scene.tweens.add({
    targets: sprite,
    x: sprite.x + Math.cos(angle) * distance,
    y: sprite.y + Math.sin(angle) * distance - arcHeight,
    duration,
    yoyo: true,
    hold: 18,
    ease: 'Quad.out'
  });
}

export function travel(
  scene: Phaser.Scene,
  target: TravelTarget,
  to: { x: number; y: number },
  duration: number,
  arcHeight: number,
  spin = 0
): Promise<void> {
  const fromX = target.x;
  const fromY = target.y;
  return animate(scene, duration, (t) => {
    target.x = fromX + (to.x - fromX) * t;
    target.y = fromY + (to.y - fromY) * t - Math.sin(Math.PI * t) * arcHeight;
    if (spin !== 0) target.angle += spin;
  }, 'Quad.inOut');
}

export function moveLabel(scene: Phaser.Scene, attacker: Sprite, move: MoveDefinition, direction: number): void {
  const color = `#${TYPE_COLORS[move.type].toString(16).padStart(6, '0')}`;
  const label = scene.add.text(attacker.x + direction * 16, attacker.y - 128, move.name, {
    fontFamily: 'Arial Black, Impact, sans-serif',
    fontSize: '26px',
    color,
    stroke: '#171522',
    strokeThickness: 7
  }).setOrigin(0.5).setDepth(33);
  scene.tweens.add({
    targets: label,
    y: label.y - 34,
    alpha: 0,
    duration: 620,
    ease: 'Quad.out',
    onComplete: () => label.destroy()
  });
}

export function clawMarks(scene: Phaser.Scene, x: number, y: number, color = 0xffffff): void {
  const marks = scene.add.graphics().setPosition(x, y).setDepth(31).setAngle(-12);
  marks.lineStyle(8, 0x171522, 0.9);
  for (let i = 0; i < 3; i += 1) marks.lineBetween(-34 + i * 17, -38, 10 + i * 17, 34);
  marks.lineStyle(4, color, 1);
  for (let i = 0; i < 3; i += 1) marks.lineBetween(-34 + i * 17, -38, 10 + i * 17, 34);
  scene.tweens.add({
    targets: marks,
    alpha: 0,
    scaleX: 1.2,
    scaleY: 1.2,
    duration: 320,
    onComplete: () => marks.destroy()
  });
}

export function teethJaw(
  scene: Phaser.Scene,
  x: number,
  y: number,
  fill: number,
  accent: number,
  scale = 1
): void {
  const jaw = scene.add.graphics().setPosition(x, y).setDepth(31).setScale(0.18 * scale);
  jaw.lineStyle(5, 0x171522, 1);
  jaw.fillStyle(fill, 1);
  for (let i = 0; i < 4; i += 1) {
    jaw.beginPath();
    jaw.moveTo(-54 + i * 30, -34);
    jaw.lineTo(-38 + i * 30, 2);
    jaw.lineTo(-22 + i * 30, -34);
    jaw.closePath();
    jaw.fillPath();
    jaw.strokePath();
  }
  jaw.fillStyle(accent, 1);
  for (let i = 0; i < 4; i += 1) {
    jaw.beginPath();
    jaw.moveTo(-50 + i * 30, 34);
    jaw.lineTo(-30 + i * 30, 2);
    jaw.lineTo(-10 + i * 30, 34);
    jaw.closePath();
    jaw.fillPath();
    jaw.strokePath();
  }
  jaw.strokeCircle(0, 0, 58);
  scene.tweens.add({
    targets: jaw,
    scaleX: 1.05 * scale,
    scaleY: 0.86 * scale,
    duration: 110,
    yoyo: true,
    repeat: 1,
    onComplete: () => fadeAndDestroy(scene, jaw, 130)
  });
}

export function drawBolt(
  scene: Phaser.Scene,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  width: number,
  color: number
): Phaser.GameObjects.Graphics {
  const bolt = scene.add.graphics().setDepth(30);
  const steps = 7;
  const draw = (lineWidth: number, lineColor: number): void => {
    bolt.lineStyle(lineWidth, lineColor, 1);
    bolt.beginPath();
    bolt.moveTo(startX, startY);
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const jitter = i === steps ? 0 : Phaser.Math.Between(-30, 30);
      bolt.lineTo(startX + (endX - startX) * t + jitter, startY + (endY - startY) * t);
    }
    bolt.strokePath();
  };
  draw(width + 7, 0x171522);
  draw(width, color);
  draw(Math.max(2, width * 0.4), 0xffffff);
  return bolt;
}
