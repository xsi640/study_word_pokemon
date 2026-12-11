import Phaser from 'phaser';
import { ring, sparkBurst, travel, wait, type Sprite } from './core';

export async function poisonEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const darts: Promise<void>[] = [];
  for (let i = 0; i < 4; i += 1) {
    const dart = scene.add.graphics().setPosition(attacker.x + direction * 32, attacker.y - 34 + i * 12).setDepth(28);
    dart.fillStyle(0xb975d1, 1);
    dart.lineStyle(3, 0x171522, 1);
    dart.beginPath();
    dart.moveTo(direction * 16, 0);
    dart.lineTo(-direction * 14, -7);
    dart.lineTo(-direction * 9, 0);
    dart.lineTo(-direction * 14, 7);
    dart.closePath();
    dart.fillPath();
    dart.strokePath();
    darts.push(
      travel(scene, dart, { x: defender.x + (i - 1.5) * 18, y: defender.y - 48 + (i % 2) * 46 }, 240 + i * 18, 16, 0).then(() => {
        sparkBurst(scene, dart.x, dart.y, 0xd697e4, 9, 6);
        dart.destroy();
      })
    );
  }
  await Promise.all(darts);
  for (let i = 0; i < 5; i += 1) {
    scene.time.delayedCall(i * 65, () => {
      const bubble = scene.add.circle(
        defender.x + Phaser.Math.Between(-42, 42),
        defender.y + Phaser.Math.Between(10, 42),
        Phaser.Math.Between(4, 9),
        0xb975d1,
        0.7
      ).setStrokeStyle(2, 0x6e3a82).setDepth(29);
      scene.tweens.add({ targets: bubble, y: bubble.y - Phaser.Math.Between(28, 58), alpha: 0, scale: 1.6, duration: 420, onComplete: () => bubble.destroy() });
    });
  }
  ring(scene, defender.x, defender.y, 0xb975d1, 22, 420, 2.9);
  sparkBurst(scene, defender.x, defender.y, 0xd697e4, 18, 8);
  await wait(scene, 400);
}

export async function acidEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const globs: Promise<void>[] = [];
  for (let i = 0; i < 4; i += 1) {
    const glob = scene.add.circle(attacker.x + direction * 30, attacker.y - 30, 13 + (i % 2) * 4, 0xa95bc4, 0.94)
      .setStrokeStyle(3, 0x171522)
      .setDepth(28);
    globs.push(
      wait(scene, i * 70).then(async () => {
        await travel(scene, glob, { x: defender.x + (i - 1.5) * 28, y: defender.y - 8 + (i % 2) * 16 }, 260, 95 + i * 18, 120);
        for (let j = 0; j < 4; j += 1) {
          const splat = scene.add.circle(glob.x + Phaser.Math.Between(-18, 18), glob.y + Phaser.Math.Between(-14, 14), Phaser.Math.Between(3, 7), 0xb975d1, 0.8).setDepth(29);
          scene.tweens.add({ targets: splat, y: splat.y + Phaser.Math.Between(8, 24), alpha: 0, duration: 300, onComplete: () => splat.destroy() });
        }
        ring(scene, glob.x, glob.y, 0xc77ce0, 12, 280, 2.2);
        glob.destroy();
      })
    );
  }
  await Promise.all(globs);
  const pool = scene.add.ellipse(defender.x, defender.y + 38, 100, 30, 0x9b4ab5, 0.35).setDepth(27).setScale(0.3);
  scene.tweens.add({ targets: pool, scaleX: 1.1, scaleY: 0.9, alpha: 0, duration: 520, ease: 'Quad.out', onComplete: () => pool.destroy() });
  ring(scene, defender.x, defender.y, 0xb975d1, 26, 450, 3);
  sparkBurst(scene, defender.x, defender.y, 0xd697e4, 22, 9);
  await wait(scene, 340);
}

export async function smogEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const clouds: Promise<void>[] = [];
  for (let i = 0; i < 5; i += 1) {
    const cloud = scene.add.container(attacker.x + direction * 26, attacker.y - 24).setDepth(28).setAlpha(0);
    for (let j = 0; j < 4; j += 1) {
      const puff = scene.add.circle((j - 1.5) * 13, (j % 2) * 7 - 4, 15 + j * 2, j % 2 === 0 ? 0x7c5a86 : 0x9b709d, 0.55)
        .setStrokeStyle(2, 0x4f3857, 0.6);
      cloud.add(puff);
    }
    clouds.push(
      wait(scene, i * 60).then(async () => {
        cloud.alpha = 0.9;
        await travel(scene, cloud, { x: defender.x + (i - 2) * 24, y: defender.y - 34 + (i % 3) * 22 }, 360 + i * 25, 30 + i * 12, 15);
        ring(scene, cloud.x, cloud.y, 0x9b709d, 24, 360, 2.5);
        cloud.destroy();
      })
    );
  }
  await Promise.all(clouds);
  const haze = scene.add.circle(defender.x, defender.y, 52, 0x6d4a76, 0.32).setDepth(27).setScale(0.4);
  scene.tweens.add({ targets: haze, scale: 1.7, alpha: 0, duration: 620, ease: 'Quad.out', onComplete: () => haze.destroy() });
  for (let i = 0; i < 4; i += 1) {
    const cough = scene.add.circle(defender.x + Phaser.Math.Between(-30, 30), defender.y - 20, 7, 0xd8c2de, 0.65).setDepth(30);
    scene.tweens.add({ targets: cough, y: cough.y - Phaser.Math.Between(24, 50), alpha: 0, scale: 1.8, duration: 460, delay: i * 70, onComplete: () => cough.destroy() });
  }
  await wait(scene, 420);
}
