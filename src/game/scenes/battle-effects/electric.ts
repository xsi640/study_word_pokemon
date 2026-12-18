import Phaser from 'phaser';
import { flashCamera, shakeCamera } from '../../core/effects';
import { debris, drawBolt, groundShockwave, impactBurst, ring, sparkBurst, speedLines, wait, type Sprite } from './core';

export async function thunderEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  flashCamera(scene, 90, 255, 242, 150);
  speedLines(scene, attacker.x, attacker.y - 24, defender.x, defender.y, 0xf7d84a, 9, 126, 230);
  for (let i = 0; i < 4; i += 1) {
    scene.time.delayedCall(i * 85, () => {
      const bolt = drawBolt(
        scene,
        defender.x + Phaser.Math.Between(-34, 34),
        -10,
        defender.x + Phaser.Math.Between(-18, 18),
        defender.y + Phaser.Math.Between(-10, 10),
        12 - i * 2,
        0xf7d84a
      );
      sparkBurst(
        scene,
        defender.x + Phaser.Math.Between(-40, 40),
        defender.y + Phaser.Math.Between(-40, 34),
        0xffef8a,
        12,
        7
      );
      scene.tweens.add({ targets: bolt, alpha: 0, duration: 190, onComplete: () => bolt.destroy() });
      shakeCamera(scene, 70, 0.006);
    });
  }
  const link = drawBolt(
    scene,
    attacker.x + direction * 34,
    attacker.y - 22,
    defender.x,
    defender.y,
    8,
    0xfff1a0
  );
  scene.tweens.add({ targets: link, alpha: 0, duration: 260, onComplete: () => link.destroy() });
  ring(scene, defender.x, defender.y, 0xf7d84a, 24, 420, 3.1);
  ring(scene, defender.x, defender.y, 0xffffff, 12, 300, 2.2);
  impactBurst(scene, defender.x, defender.y - 4, 0xf7d84a, 58);
  groundShockwave(scene, defender.x, defender.y + 48, 0xf7d84a, 160, 430);
  await wait(scene, 500);
}

export async function thunderWaveEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  for (let i = 0; i < 3; i += 1) {
    scene.time.delayedCall(i * 70, () => {
      ring(scene, defender.x, defender.y, 0xf7d84a, 26 + i * 12, 560, 2.5);
    });
  }
  const wave = scene.add.graphics().setPosition(defender.x, defender.y).setDepth(28);
  wave.lineStyle(5, 0x3b342c, 0.86);
  wave.strokeCircle(0, 0, 58);
  wave.lineStyle(4, 0xf7d84a, 1);
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI * 2 * i) / 10;
    const jitter = i % 2 === 0 ? 12 : -8;
    wave.lineBetween(
      Math.cos(angle) * (46 + jitter),
      Math.sin(angle) * (46 + jitter),
      Math.cos(angle) * (72 + jitter),
      Math.sin(angle) * (72 + jitter)
    );
  }
  scene.tweens.add({ targets: wave, angle: 220, scale: 1.55, alpha: 0, duration: 520, ease: 'Quad.out', onComplete: () => wave.destroy() });
  const arc = drawBolt(
    scene,
    attacker.x + direction * 38,
    attacker.y - 24,
    defender.x,
    defender.y - 8,
    5,
    0xffefa3
  );
  scene.tweens.add({ targets: arc, alpha: 0, duration: 330, onComplete: () => arc.destroy() });
  await wait(scene, 560);
}

export async function thunderboltEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  flashCamera(scene, 160, 255, 255, 220);
  speedLines(scene, attacker.x, attacker.y - 22, defender.x, defender.y, 0xfff36a, 14, 170, 330);
  const storm = drawBolt(scene, defender.x + 18, -30, defender.x - 10, defender.y - 4, 22, 0xfff36a);
  scene.tweens.add({ targets: storm, alpha: 0, duration: 360, onComplete: () => storm.destroy() });
  for (let i = 0; i < 6; i += 1) {
    scene.time.delayedCall(i * 58, () => {
      const bolt = drawBolt(
        scene,
        defender.x + Phaser.Math.Between(-84, 84),
        -24,
        defender.x + Phaser.Math.Between(-26, 26),
        defender.y + Phaser.Math.Between(-18, 18),
        17 - i,
        i % 2 === 0 ? 0xfff36a : 0x7fe8ff
      );
      scene.tweens.add({ targets: bolt, alpha: 0, duration: 220, onComplete: () => bolt.destroy() });
      sparkBurst(
        scene,
        defender.x + Phaser.Math.Between(-46, 46),
        defender.y + Phaser.Math.Between(-42, 36),
        i % 2 === 0 ? 0xffef8a : 0xbdf6ff,
        13,
        8
      );
      shakeCamera(scene, 90, 0.01);
    });
  }
  const link = drawBolt(
    scene,
    attacker.x + direction * 34,
    attacker.y - 22,
    defender.x,
    defender.y,
    11,
    0xfff7b0
  );
  scene.tweens.add({ targets: link, alpha: 0, duration: 340, onComplete: () => link.destroy() });
  ring(scene, defender.x, defender.y, 0xf7d84a, 28, 480, 3.4);
  ring(scene, defender.x, defender.y, 0x9ff3ff, 14, 340, 2.5);
  sparkBurst(scene, defender.x, defender.y, 0xfffbd2, 30, 13);
  impactBurst(scene, defender.x, defender.y, 0xfff36a, 90);
  groundShockwave(scene, defender.x, defender.y + 50, 0xfff36a, 240, 520);
  debris(scene, defender.x, defender.y, 0xfff36a, 14, 104);
  await wait(scene, 620);
}
