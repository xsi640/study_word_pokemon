import Phaser from 'phaser';
import type { ElementType, MoveDefinition, MoveEffect } from '../../types';

export type TravelTarget = { x: number; y: number; angle: number };
export type Sprite = Phaser.GameObjects.Sprite;

export const TYPE_COLORS: Record<ElementType, number> = {
  normal: 0xf2e8c9,
  fire: 0xd47452,
  water: 0x6fa3bf,
  electric: 0xe2bc5c,
  grass: 0x84a971,
  ice: 0x96c4c4,
  fighting: 0xc36e56,
  poison: 0xa77cab,
  ground: 0xc4a577,
  flying: 0xa8bccf,
  psychic: 0xd08a9d,
  bug: 0x9cae68,
  rock: 0xb39e7c,
  ghost: 0x9384ad,
  dragon: 0x8e7fb0,
  dark: 0x806f62,
  steel: 0xa5b3b8,
  fairy: 0xd79fbb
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
  fire: 'ember',
  water: 'water-gun',
  electric: 'thunder',
  grass: 'vine',
  ice: 'bubble',
  fighting: 'punch',
  poison: 'poison',
  ground: 'rock',
  flying: 'gust',
  psychic: 'thunder-wave',
  bug: 'bug-bite',
  rock: 'rock',
  ghost: 'smog',
  dragon: 'ember',
  dark: 'bite',
  steel: 'harden',
  fairy: 'petal-dance'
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
  burst.lineStyle(3, 0x3b342c, 0.86);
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
    fontFamily: '"STKaiti", "KaiTi", "Kaiti SC", Georgia, serif',
    fontSize: '26px',
    color,
    stroke: '#3b342c',
    strokeThickness: 5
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
  marks.lineStyle(8, 0x3b342c, 0.86);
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
  jaw.lineStyle(5, 0x3b342c, 1);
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
  draw(width + 7, 0x3b342c);
  draw(width, color);
  draw(Math.max(2, width * 0.4), 0xffffff);
  return bolt;
}

export function speedLines(
  scene: Phaser.Scene,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  color: number,
  count = 10,
  length = 110,
  duration = 260
): void {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / distance;
  const uy = dy / distance;
  const px = -uy;
  const py = ux;
  for (let i = 0; i < count; i += 1) {
    const spread = (i - (count - 1) / 2) * 22 + Phaser.Math.Between(-8, 8);
    const reach = length + Phaser.Math.Between(0, 70);
    const startX = toX - ux * reach + px * spread;
    const startY = toY - uy * reach + py * spread;
    const streak = scene.add.graphics().setDepth(26);
    streak.lineStyle(7, 0x3b342c, 0.28);
    streak.lineBetween(startX, startY, startX + ux * length, startY + uy * length);
    streak.lineStyle(3, color, 0.9);
    streak.lineBetween(startX, startY, startX + ux * length, startY + uy * length);
    scene.tweens.add({
      targets: streak,
      x: ux * 58,
      y: uy * 58,
      alpha: 0,
      duration: duration + Phaser.Math.Between(0, 90),
      ease: 'Quad.out',
      onComplete: () => streak.destroy()
    });
  }
}

export function dustPuff(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color = 0xe6d6b8,
  direction = 0,
  count = 6,
  depth = 29
): void {
  for (let i = 0; i < count; i += 1) {
    const radius = Phaser.Math.Between(8, 15);
    const puff = scene.add.circle(
      x + Phaser.Math.Between(-22, 22),
      y + Phaser.Math.Between(-10, 12),
      radius,
      color,
      0.48
    ).setDepth(depth).setScale(0.45);
    scene.tweens.add({
      targets: puff,
      x: puff.x - direction * Phaser.Math.Between(18, 48) + Phaser.Math.Between(-12, 12),
      y: puff.y - Phaser.Math.Between(18, 50),
      scale: Phaser.Math.FloatBetween(1.4, 2),
      alpha: 0,
      duration: 360 + Phaser.Math.Between(0, 130),
      delay: i * 22,
      ease: 'Quad.out',
      onComplete: () => puff.destroy()
    });
  }
}

export function debris(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  count = 10,
  distance = 88,
  depth = 32
): void {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.28, 0.28);
    const reach = distance * Phaser.Math.FloatBetween(0.48, 1);
    const shard = scene.add.rectangle(x, y, Phaser.Math.Between(6, 12), Phaser.Math.Between(4, 9), i % 3 === 0 ? 0xffffff : color)
      .setStrokeStyle(2, 0x3b342c, 0.7)
      .setDepth(depth)
      .setAngle(Phaser.Math.Between(0, 180));
    scene.tweens.add({
      targets: shard,
      x: x + Math.cos(angle) * reach,
      y: y + Math.sin(angle) * reach * 0.72 - Phaser.Math.Between(6, 30),
      angle: shard.angle + Phaser.Math.Between(120, 300),
      scale: 0.25,
      alpha: 0,
      duration: 360 + Phaser.Math.Between(0, 150),
      ease: 'Quad.out',
      onComplete: () => shard.destroy()
    });
  }
}

export function impactBurst(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  size = 68,
  depth = 32
): void {
  const burst = scene.add.graphics().setPosition(x, y).setDepth(depth).setScale(0.28).setAlpha(0.98);
  const points = 18;
  burst.fillStyle(color, 0.92);
  burst.beginPath();
  for (let i = 0; i < points; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / points;
    const radius = i % 2 === 0 ? size : size * 0.42;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) burst.moveTo(px, py);
    else burst.lineTo(px, py);
  }
  burst.closePath();
  burst.fillPath();
  burst.lineStyle(6, 0x3b342c, 0.86);
  burst.strokePath();
  burst.fillStyle(0xffffff, 0.94);
  burst.fillCircle(0, 0, size * 0.24);
  burst.lineStyle(3, 0xffffff, 0.9);
  burst.strokeCircle(0, 0, size * 0.36);
  scene.tweens.add({
    targets: burst,
    scale: 1.24,
    angle: 18,
    alpha: 0,
    duration: 340,
    ease: 'Quad.out',
    onComplete: () => burst.destroy()
  });
  ring(scene, x, y, color, size * 0.28, 390, 3);
  ring(scene, x, y, 0xffffff, size * 0.16, 280, 2.2);
}

export function slashArc(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  radius = 82,
  angle = -28,
  depth = 31
): void {
  const slash = scene.add.graphics().setPosition(x, y).setDepth(depth).setAngle(angle).setAlpha(0.98);
  slash.lineStyle(14, 0x3b342c, 0.76);
  slash.beginPath();
  slash.arc(0, 0, radius, -1.15, 1.05, false);
  slash.strokePath();
  slash.lineStyle(7, color, 1);
  slash.beginPath();
  slash.arc(0, 0, radius, -1.15, 1.05, false);
  slash.strokePath();
  slash.lineStyle(3, 0xffffff, 0.95);
  slash.beginPath();
  slash.arc(0, 0, radius - 5, -1.1, 0.9, false);
  slash.strokePath();
  scene.tweens.add({
    targets: slash,
    scale: 1.35,
    alpha: 0,
    duration: 300,
    ease: 'Quad.out',
    onComplete: () => slash.destroy()
  });
}

export function groundShockwave(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color: number,
  width = 180,
  duration = 430,
  depth = 28
): void {
  const wave = scene.add.ellipse(x, y, width * 0.35, width * 0.12, color, 0.15)
    .setStrokeStyle(7, color, 0.92)
    .setDepth(depth)
    .setAlpha(0.9);
  scene.tweens.add({
    targets: wave,
    scaleX: 1.75,
    scaleY: 1.75,
    alpha: 0,
    duration,
    ease: 'Quad.out',
    onComplete: () => wave.destroy()
  });
}
