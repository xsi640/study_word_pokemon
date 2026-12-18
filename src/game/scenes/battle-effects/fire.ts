import Phaser from 'phaser';
import { shakeCamera } from '../../core/effects';
import { addTrail, animate, debris, fadeAndDestroy, groundShockwave, impactBurst, ring, sparkBurst, speedLines, travel, wait, type Sprite } from './core';

export async function emberEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const flames: Promise<void>[] = [];
  for (let i = 0; i < 6; i += 1) {
    const flame = scene.add.container(attacker.x + direction * 32, attacker.y - 34).setDepth(28);
    const outer = scene.add.circle(0, 0, 13 + (i % 2) * 3, 0xf0753e).setStrokeStyle(3, 0x3b342c);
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
  impactBurst(scene, defender.x, defender.y, 0xf0753e, 58);
  await wait(scene, 380);
}

export async function flameWheelEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const wheel = scene.add.container(attacker.x + direction * 28, attacker.y - 4).setDepth(30);
  const glow = scene.add.circle(0, 0, 66, 0xff7b36, 0.2);
  const outer = scene.add.circle(0, 0, 44, 0xf0753e, 0.9).setStrokeStyle(5, 0x3b342c);
  const inner = scene.add.circle(0, 0, 26, 0xffd05a, 0.95);
  const core = scene.add.circle(0, 0, 13, 0xffffff, 0.85);
  wheel.add([glow, outer, inner, core]);
  for (let i = 0; i < 8; i += 1) {
    const spoke = scene.add.rectangle(0, 0, 7, 84, 0xff7b36, 0.8).setAngle((360 / 8) * i);
    wheel.addAt(spoke, 0);
  }
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI * 2 * i) / 10;
    const flame = scene.add.ellipse(Math.cos(angle) * 50, Math.sin(angle) * 50, 17, 28, i % 2 === 0 ? 0xff9b3d : 0xffd05a, 0.92)
      .setStrokeStyle(3, 0x3b342c, 0.82)
      .setAngle((angle * 180) / Math.PI + 90);
    wheel.addAt(flame, 0);
  }
  const spinTween = scene.tweens.add({ targets: wheel, angle: direction * 760, duration: 640, ease: 'Linear' });
  scene.tweens.add({ targets: attacker, x: attacker.x + direction * 120, duration: 240, yoyo: true, hold: 40, ease: 'Quad.out' });
  speedLines(scene, attacker.x, attacker.y - 8, defender.x, defender.y, 0xff9b3d, 12, 145, 280);
  let trailTick = -1;
  await animate(scene, 300, (t) => {
    wheel.x = attacker.x + direction * (40 + t * 150);
    wheel.y = attacker.y - 8 - Math.sin(t * Math.PI) * 36;
    wheel.setScale(0.55 + t * 0.6);
    const nextTick = Math.floor(t * 18);
    if (nextTick !== trailTick) {
      trailTick = nextTick;
      addTrail(scene, wheel.x - direction * 32, wheel.y + Phaser.Math.Between(-22, 22), nextTick % 2 === 0 ? 0xff9b3d : 0xffd05a, 8);
    }
  }, 'Quad.out');
  wheel.setPosition(defender.x, defender.y - 6);
  sparkBurst(scene, defender.x, defender.y, 0xff9b3d, 26, 11);
  impactBurst(scene, defender.x, defender.y, 0xff7b36, 86);
  ring(scene, defender.x, defender.y, 0xf0753e, 26, 460, 3.2);
  groundShockwave(scene, defender.x, defender.y + 52, 0xf0753e, 235, 500);
  debris(scene, defender.x, defender.y, 0xffb347, 14, 108);
  shakeCamera(scene, 130, 0.007);
  spinTween.stop();
  await wait(scene, 260);
  fadeAndDestroy(scene, wheel, 220);
  await wait(scene, 200);
}
