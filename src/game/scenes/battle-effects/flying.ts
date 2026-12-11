import Phaser from 'phaser';
import { animate, ring, sparkBurst, wait, type Sprite } from './core';

export async function gustEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const swirls: Promise<void>[] = [];
  for (let i = 0; i < 4; i += 1) {
    const swirl = scene.add.graphics().setPosition(attacker.x + direction * 20, attacker.y - 10 + (i - 1.5) * 18).setDepth(28);
    swirl.lineStyle(6, 0x171522, 0.5);
    swirl.beginPath();
    swirl.arc(0, 0, 30 + i * 8, -0.2, Math.PI * 1.3);
    swirl.strokePath();
    swirl.lineStyle(4, i % 2 === 0 ? 0xe8f7ff : 0xa7d5ee, 0.95);
    swirl.beginPath();
    swirl.arc(0, 0, 30 + i * 8, -0.2, Math.PI * 1.3);
    swirl.strokePath();
    swirls.push(
      animate(scene, 430 + i * 30, (t) => {
        swirl.x = attacker.x + direction * 20 + (defender.x - attacker.x - direction * 20) * t;
        swirl.y = attacker.y - 10 + (i - 1.5) * 18 + (defender.y - attacker.y) * t;
        swirl.angle += 9;
        swirl.alpha = 0.35 + Math.sin(t * Math.PI) * 0.6;
      }).then(() => swirl.destroy())
    );
  }
  for (let i = 0; i < 6; i += 1) {
    scene.time.delayedCall(i * 55, () => {
      const dust = scene.add.circle(
        defender.x + Phaser.Math.Between(-52, 52),
        defender.y + Phaser.Math.Between(-42, 38),
        4,
        0xe9f4e0,
        0.8
      ).setDepth(29);
      scene.tweens.add({ targets: dust, x: dust.x + Phaser.Math.Between(-30, 30), y: dust.y - 32, alpha: 0, duration: 340, onComplete: () => dust.destroy() });
    });
  }
  await Promise.all(swirls);
  ring(scene, defender.x, defender.y, 0xcfe4ff, 24, 420, 3);
  sparkBurst(scene, defender.x, defender.y, 0xf0fbff, 18, 8);
  await wait(scene, 220);
}
