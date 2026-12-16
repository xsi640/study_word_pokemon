import Phaser from 'phaser';
import { animate, clawMarks, dustPuff, groundShockwave, impactBurst, lunge, ring, slashArc, sparkBurst, speedLines, teethJaw, wait, type Sprite } from './core';

export async function tackleEffect(scene: Phaser.Scene, attacker: Sprite, defender: Sprite): Promise<void> {
  lunge(scene, attacker, defender.x, defender.y, 118, 150);
  await wait(scene, 185);
  sparkBurst(scene, defender.x, defender.y - 6, 0xf2e8c9, 16, 7);
  impactBurst(scene, defender.x, defender.y - 6, 0xf2e8c9, 56);
  dustPuff(scene, defender.x, defender.y + 34, 0xe6d6b8, 0, 5);
  await wait(scene, 150);
}

export async function scratchEffect(scene: Phaser.Scene, attacker: Sprite, defender: Sprite): Promise<void> {
  lunge(scene, attacker, defender.x, defender.y, 132, 120);
  await wait(scene, 135);
  clawMarks(scene, defender.x, defender.y, 0xfff4d5);
  slashArc(scene, defender.x, defender.y, 0xfff4d5, 74, -26);
  await wait(scene, 270);
}

export async function quickEffect(scene: Phaser.Scene, attacker: Sprite, defender: Sprite, direction: number): Promise<void> {
  for (let i = 1; i <= 3; i += 1) {
    const ghost = scene.add.image(attacker.x - direction * i * 36, attacker.y + i * 3, attacker.texture.key)
      .setScale(attacker.scaleX, attacker.scaleY)
      .setFlipX(attacker.flipX)
      .setTint(0xd8ecff)
      .setAlpha(0.38 - i * 0.08)
      .setDepth(9);
    scene.tweens.add({
      targets: ghost,
      alpha: 0,
      x: ghost.x - direction * 28,
      duration: 250 + i * 55,
      onComplete: () => ghost.destroy()
    });
  }
  scene.tweens.add({
    targets: attacker,
    x: attacker.x + direction * 220,
    y: attacker.y - 12,
    duration: 105,
    yoyo: true,
    hold: 20,
    ease: 'Quad.out'
  });
  speedLines(scene, attacker.x, attacker.y - 10, defender.x, defender.y, 0xd8ecff, 11, 136, 240);
  await wait(scene, 135);
  sparkBurst(scene, defender.x, defender.y, 0xd8ecff, 18, 9);
  impactBurst(scene, defender.x, defender.y, 0xd8ecff, 64);
  await wait(scene, 220);
}

export async function shellEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const baseScale = attacker.scaleX;
  scene.tweens.add({
    targets: attacker,
    scaleX: 0.42,
    scaleY: 0.42,
    angle: direction * 360,
    duration: 260,
    ease: 'Quad.in'
  });
  await wait(scene, 250);
  scene.tweens.add({
    targets: attacker,
    x: attacker.x + direction * 190,
    y: attacker.y - 30,
    duration: 125,
    yoyo: true,
    hold: 18,
    ease: 'Quad.out'
  });
  await wait(scene, 135);
  ring(scene, defender.x, defender.y, 0x68b8ef, 25, 430, 3);
  ring(scene, defender.x, defender.y, 0xbfefff, 12, 340, 2.2);
  sparkBurst(scene, defender.x, defender.y, 0x8fdcff, 20, 9);
  await wait(scene, 180);
  scene.tweens.add({ targets: attacker, scaleX: baseScale, scaleY: baseScale, angle: 0, duration: 170 });
  await wait(scene, 120);
}

export async function fireFangEffect(scene: Phaser.Scene, attacker: Sprite, defender: Sprite): Promise<void> {
  lunge(scene, attacker, defender.x, defender.y, 150, 150);
  await wait(scene, 150);
  const flames = scene.add.circle(defender.x, defender.y, 62, 0xff7b35, 0.25).setDepth(29);
  scene.tweens.add({ targets: flames, scale: 1.55, alpha: 0, duration: 460, onComplete: () => flames.destroy() });
  teethJaw(scene, defender.x, defender.y, 0xffa53d, 0xff5a2e, 1.12);
  impactBurst(scene, defender.x, defender.y, 0xff7b35, 74);
  groundShockwave(scene, defender.x, defender.y + 48, 0xff7b35, 200, 460);
  for (let i = 0; i < 4; i += 1) {
    scene.time.delayedCall(i * 55, () => {
      sparkBurst(
        scene,
        defender.x + Phaser.Math.Between(-45, 45),
        defender.y + Phaser.Math.Between(-38, 38),
        0xff8b3d,
        9,
        6
      );
    });
  }
  await wait(scene, 390);
}

export async function wingEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const startX = attacker.x;
  const startY = attacker.y;
  const strikeX = defender.x - direction * 46;
  const strikeY = defender.y - 46;
  await animate(scene, 190, (t) => {
    attacker.x = startX + (strikeX - startX) * t;
    attacker.y = startY + (strikeY - startY) * t - Math.sin(Math.PI * t) * 120;
  }, 'Quad.out');
  clawMarks(scene, defender.x, defender.y, 0xf3f8ff);
  const slash = scene.add.graphics().setPosition(defender.x - 35, defender.y - 30).setDepth(30).setAngle(-35);
  slash.lineStyle(11, 0xffffff, 0.9);
  slash.lineBetween(-25, 0, 45, 0);
  slash.lineStyle(4, 0xa7cff4, 1);
  slash.lineBetween(-20, -8, 40, -8);
  scene.tweens.add({ targets: slash, alpha: 0, scaleX: 1.5, duration: 320, onComplete: () => slash.destroy() });
  ring(scene, defender.x, defender.y, 0xcfe4ff, 18, 360, 2.7);
  await wait(scene, 160);
  await animate(scene, 170, (t) => {
    attacker.x = strikeX + (startX - strikeX) * t;
    attacker.y = strikeY + (startY - strikeY) * t;
  }, 'Quad.in');
}
