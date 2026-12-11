import Phaser from 'phaser';
import { animate, ring, sparkBurst, wait, type Sprite } from './core';

export async function stringEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const silk = scene.add.graphics().setDepth(28);
  const sx = attacker.x + direction * 36;
  const sy = attacker.y - 12;
  const tx = defender.x;
  const ty = defender.y - 6;
  await animate(scene, 300, (t) => {
    silk.clear();
    for (let i = 0; i < 6; i += 1) {
      const offset = (i - 2.5) * 9;
      const waviness = i % 2 === 0 ? 24 : -18;
      silk.lineStyle(7, 0x171522, 0.55);
      silk.beginPath();
      silk.moveTo(sx, sy + offset * 0.35);
      for (let j = 1; j <= 10; j += 1) {
        const u = (j / 10) * t;
        const wave = Math.sin(u * Math.PI * 2 + i) * waviness;
        silk.lineTo(sx + (tx - sx) * u, sy + (ty - sy) * u + offset + wave);
      }
      silk.strokePath();
      silk.lineStyle(3, i % 2 === 0 ? 0xf5f7ea : 0xd8e6c4, 1);
      silk.beginPath();
      silk.moveTo(sx, sy + offset * 0.35);
      for (let j = 1; j <= 10; j += 1) {
        const u = (j / 10) * t;
        const wave = Math.sin(u * Math.PI * 2 + i) * waviness;
        silk.lineTo(sx + (tx - sx) * u, sy + (ty - sy) * u + offset + wave);
      }
      silk.strokePath();
    }
  }, 'Quad.out');
  const cocoon = scene.add.ellipse(defender.x, defender.y, 120, 132, 0xf2f5e3, 0.1)
    .setStrokeStyle(8, 0xeef3df, 0.95)
    .setDepth(29)
    .setScale(0.2);
  scene.tweens.add({ targets: cocoon, scale: 1, angle: 30, duration: 300, ease: 'Back.out' });
  for (let i = 0; i < 5; i += 1) {
    scene.time.delayedCall(160 + i * 45, () => {
      const strand = scene.add.graphics().setPosition(defender.x, defender.y).setDepth(30);
      const y = Phaser.Math.Between(-42, 42);
      strand.lineStyle(5, 0x171522, 0.5);
      strand.lineBetween(-58, y, 58, y + Phaser.Math.Between(-12, 12));
      strand.lineStyle(2, 0xf8fbef, 1);
      strand.lineBetween(-58, y, 58, y + 4);
      scene.tweens.add({ targets: strand, alpha: 0, duration: 360, onComplete: () => strand.destroy() });
    });
  }
  await wait(scene, 230);
  ring(scene, defender.x, defender.y, 0xf5f7ea, 20, 380, 2.4);
  sparkBurst(scene, defender.x, defender.y, 0xe9f3cf, 16, 7);
  scene.tweens.add({ targets: cocoon, alpha: 0, duration: 220, onComplete: () => cocoon.destroy() });
  scene.tweens.add({ targets: silk, alpha: 0, duration: 220, onComplete: () => silk.destroy() });
  await wait(scene, 260);
}
