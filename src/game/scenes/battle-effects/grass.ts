import Phaser from 'phaser';
import { animate, debris, fadeAndDestroy, groundShockwave, impactBurst, ring, sparkBurst, speedLines, travel, wait, type Sprite } from './core';

function drawVinePath(
  g: Phaser.GameObjects.Graphics,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  progress: number,
  offset: number,
  wave: number
): void {
  const dx = tx - sx;
  const dy = ty - sy;
  const length = Math.max(1, Math.hypot(dx, dy));
  const px = -dy / length;
  const py = dx / length;
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= 12; i += 1) {
    const u = (i / 12) * progress;
    const bend = Math.sin(u * Math.PI) * wave;
    points.push({
      x: sx + dx * u + px * (bend + offset),
      y: sy + dy * u + py * (bend + offset)
    });
  }
  const stroke = (width: number, color: number): void => {
    g.lineStyle(width, color, 1);
    g.beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) g.lineTo(points[i].x, points[i].y);
    g.strokePath();
  };
  stroke(12, 0x3b342c);
  stroke(6, offset === 0 ? 0x9be36d : 0x56b94f);
}

export async function vineEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const g = scene.add.graphics().setDepth(28);
  const sx = attacker.x + direction * 38;
  const sy = attacker.y - 4;
  const tx = defender.x - direction * 10;
  const ty = defender.y - 2;
  await animate(scene, 270, (t) => {
    g.clear();
    drawVinePath(g, sx, sy, tx, ty, t, -17, 24);
    drawVinePath(g, sx, sy, tx, ty, t, 0, -30);
    drawVinePath(g, sx, sy, tx, ty, t, 17, 18);
    if (t > 0.72) {
      const u = Math.min(1, (t - 0.72) / 0.28);
      const ex = sx + (tx - sx) * u;
      const ey = sy + (ty - sy) * u;
      g.fillStyle(0x9be36d, 1);
      g.fillEllipse(ex, ey - 18, 24, 11);
      g.lineStyle(2, 0x3b342c, 1);
      g.strokeEllipse(ex, ey - 18, 24, 11);
    }
  }, 'Quad.out');
  ring(scene, defender.x, defender.y, 0x76d25f, 22, 380, 2.8);
  sparkBurst(scene, defender.x, defender.y, 0x9be36d, 18, 8);
  await wait(scene, 150);
  fadeAndDestroy(scene, g, 180);
  await wait(scene, 180);
}

export async function seedEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const launches: Promise<void>[] = [];
  for (let i = 0; i < 3; i += 1) {
    const seed = scene.add.container(attacker.x + direction * 34, attacker.y - 34).setDepth(28);
    const body = scene.add.circle(0, 0, 13, i === 1 ? 0x79b84d : 0x5d983b).setStrokeStyle(3, 0x3b342c);
    const shine = scene.add.circle(-4, -4, 3, 0xd9f5aa, 0.9);
    const leaf = scene.add.ellipse(10, -9, 12, 6, 0x9fe06f).setStrokeStyle(2, 0x3b342c).setAngle(-30);
    seed.add([body, shine, leaf]);
    launches.push(
      wait(scene, i * 75).then(async () => {
        await travel(
          scene,
          seed,
          { x: defender.x + (i - 1) * 28, y: defender.y - 6 + (i % 2) * 10 },
          250 + i * 25,
          80 + i * 22,
          260
        );
        sparkBurst(scene, seed.x, seed.y, 0x9fe06f, 10, 6);
        seed.destroy();
      })
    );
  }
  await Promise.all(launches);
  ring(scene, defender.x, defender.y, 0x6fd36e, 28, 440, 3.1);
  sparkBurst(scene, defender.x, defender.y, 0x8edb63, 23, 10);
  await wait(scene, 220);
}

function makeLeaf(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const leaf = scene.add.graphics().setPosition(x, y).setDepth(28);
  leaf.fillStyle(0x9be36d, 1);
  leaf.lineStyle(3, 0x3b342c, 1);
  leaf.beginPath();
  leaf.moveTo(-17, 0);
  leaf.lineTo(0, -8);
  leaf.lineTo(17, 0);
  leaf.lineTo(0, 8);
  leaf.closePath();
  leaf.fillPath();
  leaf.strokePath();
  leaf.lineStyle(2, 0x3f8d37, 1);
  leaf.lineBetween(-12, 0, 12, 0);
  return leaf;
}

export async function leafEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const throws: Promise<void>[] = [];
  for (let i = 0; i < 5; i += 1) {
    const leaf = makeLeaf(scene, attacker.x + direction * 28, attacker.y - 20 + i * 8);
    leaf.setAngle(direction * 35);
    throws.push(
      travel(
        scene,
        leaf,
        {
          x: defender.x + (i - 2) * 16,
          y: defender.y - 52 + (i % 2) * 52
        },
        220 + i * 22,
        32 + i * 8,
        direction * 240
      ).then(() => {
        sparkBurst(scene, leaf.x, leaf.y, 0xa9ee73, 8, 5);
        leaf.destroy();
      })
    );
  }
  await Promise.all(throws);
  const slash = scene.add.graphics().setPosition(defender.x, defender.y).setDepth(30).setAngle(-18);
  slash.lineStyle(9, 0x3b342c, 0.86);
  for (let i = 0; i < 3; i += 1) slash.lineBetween(-42 + i * 20, -34, 20 + i * 20, 34);
  slash.lineStyle(5, 0xb8f47e, 1);
  for (let i = 0; i < 3; i += 1) slash.lineBetween(-42 + i * 20, -34, 20 + i * 20, 34);
  scene.tweens.add({ targets: slash, alpha: 0, scaleX: 1.35, duration: 340, onComplete: () => slash.destroy() });
  ring(scene, defender.x, defender.y, 0x9be36d, 18, 360, 2.5);
  await wait(scene, 280);
}

export async function petalDanceEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const vortex = scene.add.graphics().setPosition(defender.x, defender.y - 8).setDepth(27).setAlpha(0.8);
  for (let i = 0; i < 4; i += 1) {
    vortex.lineStyle(8, 0x3b342c, 0.22);
    vortex.beginPath();
    vortex.arc(0, 0, 34 + i * 22, i * 1.1, i * 1.1 + 3.4);
    vortex.strokePath();
    vortex.lineStyle(4, i % 2 === 0 ? 0xff9ec9 : 0x9fe06f, 0.9);
    vortex.beginPath();
    vortex.arc(0, 0, 34 + i * 22, i * 1.1, i * 1.1 + 3.4);
    vortex.strokePath();
  }
  scene.tweens.add({ targets: vortex, angle: 420, scale: 1.34, alpha: 0, duration: 920, ease: 'Quad.out', onComplete: () => vortex.destroy() });
  speedLines(scene, attacker.x, attacker.y - 20, defender.x, defender.y, 0xff9ec9, 12, 128, 320);
  const petals: Phaser.GameObjects.Container[] = [];
  for (let i = 0; i < 12; i += 1) {
    const petal = scene.add.container(defender.x, defender.y).setDepth(29);
    const body = scene.add.ellipse(0, 0, 18, 9, i % 2 === 0 ? 0xff9ec9 : 0xb7f07a)
      .setStrokeStyle(2, 0x3b342c)
      .setAngle(i * 30);
    const shine = scene.add.circle(-3, -2, 2.4, 0xffffff, 0.9);
    petal.add([body, shine]);
    petals.push(petal);
  }
  await animate(scene, 540, (t) => {
    const radius = 24 + t * 78;
    const spin = t * Math.PI * 4.2;
    petals.forEach((petal, index) => {
      const angle = (Math.PI * 2 * index) / petals.length + spin;
      petal.setPosition(
        defender.x + Math.cos(angle) * radius,
        defender.y - 12 + Math.sin(angle) * radius * 0.6
      );
      petal.setAngle((angle * 180) / Math.PI + t * 260);
      petal.setAlpha(0.5 + t * 0.5);
    });
  }, 'Sine.out');
  for (let i = 0; i < 3; i += 1) {
    ring(scene, defender.x, defender.y, i % 2 === 0 ? 0xffa7cd : 0x9fe06f, 22 + i * 10, 430, 2.9);
    scene.time.delayedCall(i * 80, () => sparkBurst(scene, defender.x, defender.y, 0xffc2dd, 12, 7));
  }
  impactBurst(scene, defender.x, defender.y, 0xff9ec9, 82);
  groundShockwave(scene, defender.x, defender.y + 48, 0x9fe06f, 230, 520);
  debris(scene, defender.x, defender.y, 0xffa7cd, 16, 110);
  petals.forEach((petal) => fadeAndDestroy(scene, petal, 240));
  await wait(scene, 380);
}
