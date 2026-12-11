import Phaser from 'phaser';
import { ring, sparkBurst, travel, wait, type Sprite } from './core';

export async function emberEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const flames: Promise<void>[] = [];
  for (let i = 0; i < 6; i += 1) {
    const flame = scene.add.container(attacker.x + direction * 32, attacker.y - 34).setDepth(28);
    const outer = scene.add.circle(0, 0, 13 + (i % 2) * 3, 0xf0753e).setStrokeStyle(3, 0x171522);
    const inner = scene.add.circle(2, -2, 6, 0xffe16a, 0.95);
    const tail = scene.add.ellipse(-12, 4, 22, 9, 0xffb347, 0.8).setAngle(28);
    flame.add([tail, outer, inner]);
    flames.push(
      wait(scene, i * 55).then(async () => {
        await travel(
          scene,
          flame,
          {
            x: defender.x + (i - 2.5) * 22,
            y: defender.y - 44 + (i % 3) * 30
          },
          260 + (i % 3) * 55,
          55 + (i % 3) * 30,
          direction * 180
        );
        sparkBurst(scene, flame.x, flame.y, i % 2 === 0 ? 0xff8b3d : 0xffd05a, 9, 6);
        flame.destroy();
      })
    );
  }
  await Promise.all(flames);
  const blaze = scene.add.circle(defender.x, defender.y, 54, 0xff8c35, 0.32).setDepth(28);
  scene.tweens.add({ targets: blaze, scale: 1.7, alpha: 0, duration: 480, ease: 'Quad.out', onComplete: () => blaze.destroy() });
  for (let i = 0; i < 4; i += 1) {
    scene.time.delayedCall(i * 70, () => {
      sparkBurst(
        scene,
        defender.x + Phaser.Math.Between(-48, 48),
        defender.y + Phaser.Math.Between(-34, 30),
        0xffa13d,
        8,
        5
      );
    });
  }
  ring(scene, defender.x, defender.y, 0xf0753e, 24, 430, 3);
  await wait(scene, 380);
}
