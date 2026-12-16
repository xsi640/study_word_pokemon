import Phaser from 'phaser';
import { shakeCamera } from '../../core/effects';
import { animate, debris, groundShockwave, impactBurst, ring, sparkBurst, speedLines, travel, wait, type Sprite } from './core';

export async function waterGunEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const beam = scene.add.graphics().setDepth(28);
  const sx = attacker.x + direction * 38;
  const sy = attacker.y - 24;
  const tx = defender.x;
  const ty = defender.y - 8;
  const drawBeam = (progress: number): void => {
    beam.clear();
    const ex = sx + (tx - sx) * progress;
    const ey = sy + (ty - sy) * progress;
    const midX = (sx + ex) / 2;
    const midY = (sy + ey) / 2 - 10;
    beam.lineStyle(18, 0x171522, 0.8);
    beam.beginPath();
    beam.moveTo(sx, sy);
    beam.lineTo(midX, midY);
    beam.lineTo(ex, ey);
    beam.strokePath();
    beam.lineStyle(12, 0x47a8e8, 1);
    beam.beginPath();
    beam.moveTo(sx, sy);
    beam.lineTo(midX, midY - 2);
    beam.lineTo(ex, ey);
    beam.strokePath();
    beam.lineStyle(5, 0xd6f4ff, 0.95);
    beam.beginPath();
    beam.moveTo(sx, sy - 3);
    beam.lineTo(midX, midY - 5);
    beam.lineTo(ex, ey - 3);
    beam.strokePath();
  };
  for (let i = 0; i < 9; i += 1) {
    scene.time.delayedCall(i * 32, () => {
      const drop = scene.add.circle(sx + Phaser.Math.Between(-8, 8), sy + Phaser.Math.Between(-12, 12), Phaser.Math.Between(3, 6), 0x9fdcff, 0.9)
        .setStrokeStyle(2, 0x2e7fbe)
        .setDepth(29);
      scene.tweens.add({
        targets: drop,
        x: tx + Phaser.Math.Between(-38, 38),
        y: ty + Phaser.Math.Between(-32, 26),
        alpha: 0,
        duration: 230 + i * 14,
        ease: 'Quad.in',
        onComplete: () => drop.destroy()
      });
    });
  }
  await animate(scene, 300, drawBeam, 'Quad.out');
  ring(scene, defender.x, defender.y, 0x68b8ef, 22, 400, 2.9);
  sparkBurst(scene, defender.x, defender.y, 0xaee8ff, 20, 9);
  scene.tweens.add({ targets: beam, alpha: 0, duration: 180, onComplete: () => beam.destroy() });
  for (let i = 0; i < 5; i += 1) {
    const splash = scene.add.circle(defender.x + Phaser.Math.Between(-34, 34), defender.y + 34, 5, 0x9fdcff).setDepth(29);
    scene.tweens.add({
      targets: splash,
      y: splash.y - Phaser.Math.Between(30, 64),
      alpha: 0,
      duration: 330,
      ease: 'Quad.out',
      onComplete: () => splash.destroy()
    });
  }
  await wait(scene, 260);
}

export async function bubbleEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const bubbles: Promise<void>[] = [];
  for (let i = 0; i < 8; i += 1) {
    const radius = 7 + (i % 3) * 4;
    const bubble = scene.add.container(attacker.x + direction * 32, attacker.y - 30 + (i % 2) * 14).setDepth(28);
    const body = scene.add.circle(0, 0, radius, 0x8fd5ff, 0.38).setStrokeStyle(3, 0x3d8ec5);
    const shine = scene.add.circle(-radius * 0.32, -radius * 0.34, Math.max(1.5, radius * 0.18), 0xffffff, 0.92);
    bubble.add([body, shine]);
    bubbles.push(
      wait(scene, i * 48).then(async () => {
        await travel(
          scene,
          bubble,
          {
            x: defender.x + (i - 3.5) * 14,
            y: defender.y - 54 + (i % 4) * 28
          },
          300 + (i % 3) * 55,
          38 + i * 9,
          direction * 90
        );
        ring(scene, bubble.x, bubble.y, 0x8fd5ff, radius + 5, 240, 2.1);
        bubble.destroy();
      })
    );
  }
  await Promise.all(bubbles);
  ring(scene, defender.x, defender.y, 0x68b8ef, 24, 420, 2.9);
  sparkBurst(scene, defender.x, defender.y, 0xbdefff, 18, 8);
  await wait(scene, 240);
}

export async function aquaJetEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const jet = scene.add.graphics().setDepth(30);
  const sx = attacker.x + direction * 30;
  const sy = attacker.y - 14;
  const tx = defender.x - direction * 8;
  const ty = defender.y - 16;
  const dx = tx - sx;
  const dy = ty - sy;
  const length = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / length;
  const ny = dx / length;
  speedLines(scene, sx, sy, tx, ty, 0x9fdcff, 12, 150, 220);
  for (let i = 0; i < 6; i += 1) {
    scene.time.delayedCall(i * 26, () => {
      const streak = scene.add.graphics().setDepth(27);
      streak.lineStyle(4, 0x9fdcff, 0.75);
      const offset = (i - 2.5) * 14;
      streak.lineBetween(sx - direction * 46, sy + offset, sx - direction * 8, sy + offset * 0.6);
      scene.tweens.add({ targets: streak, alpha: 0, x: direction * 40, duration: 220, onComplete: () => streak.destroy() });
    });
  }
  await animate(scene, 190, (t) => {
    const reach = Math.min(1, t * 1.9);
    const ex = sx + dx * reach;
    const ey = sy + dy * reach;
    const head = 5 + t * 22;
    const tail = 2 + t * 5;
    jet.clear();
    jet.fillStyle(0x171522, 0.9);
    jet.beginPath();
    jet.moveTo(sx + nx * tail, sy + ny * tail);
    jet.lineTo(sx - nx * tail, sy - ny * tail);
    jet.lineTo(ex + nx * head, ey + ny * head);
    jet.lineTo(ex - nx * head, ey - ny * head);
    jet.closePath();
    jet.fillPath();
    jet.fillStyle(0x68b8ef, 1);
    jet.beginPath();
    jet.moveTo(sx + nx * Math.max(0, tail - 1), sy + ny * Math.max(0, tail - 1));
    jet.lineTo(sx - nx * Math.max(0, tail - 1), sy - ny * Math.max(0, tail - 1));
    jet.lineTo(ex + nx * Math.max(1, head - 5), ey + ny * Math.max(1, head - 5));
    jet.lineTo(ex - nx * Math.max(1, head - 5), ey - ny * Math.max(1, head - 5));
    jet.closePath();
    jet.fillPath();
    jet.lineStyle(5, 0xd6f4ff, 0.95);
    jet.lineBetween(sx, sy, ex, ey);
  }, 'Quad.in');
  scene.tweens.add({ targets: attacker, x: attacker.x + direction * 110, duration: 130, yoyo: true, hold: 30, ease: 'Quad.out' });
  ring(scene, defender.x, defender.y, 0x68b8ef, 24, 420, 3.1);
  ring(scene, defender.x, defender.y, 0xffffff, 10, 300, 2.2);
  sparkBurst(scene, defender.x, defender.y, 0xaee8ff, 24, 11);
  impactBurst(scene, defender.x, defender.y, 0x68b8ef, 76);
  groundShockwave(scene, defender.x, defender.y + 50, 0x68b8ef, 205, 470);
  debris(scene, defender.x, defender.y, 0xaee8ff, 11, 92);
  shakeCamera(scene, 110, 0.006);
  for (let i = 0; i < 7; i += 1) {
    const drop = scene.add.circle(defender.x + Phaser.Math.Between(-40, 40), defender.y + 20, 5, 0x9fdcff, 0.9).setDepth(29);
    scene.tweens.add({
      targets: drop,
      y: drop.y - Phaser.Math.Between(40, 90),
      x: drop.x + direction * Phaser.Math.Between(10, 46),
      alpha: 0,
      duration: 360,
      ease: 'Quad.out',
      onComplete: () => drop.destroy()
    });
  }
  scene.tweens.add({ targets: jet, alpha: 0, duration: 160, onComplete: () => jet.destroy() });
  await wait(scene, 300);
}
