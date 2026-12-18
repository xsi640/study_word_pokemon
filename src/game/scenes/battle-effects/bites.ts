import Phaser from 'phaser';
import { shakeCamera } from '../../core/effects';
import { debris, fadeAndDestroy, groundShockwave, impactBurst, lunge, ring, slashArc, sparkBurst, speedLines, teethJaw, wait, type Sprite } from './core';

export async function bugBiteEffect(scene: Phaser.Scene, attacker: Sprite, defender: Sprite): Promise<void> {
  lunge(scene, attacker, defender.x, defender.y, 145, 135);
  await wait(scene, 135);
  teethJaw(scene, defender.x, defender.y, 0x9ed34d, 0x5f8f2f, 1.02);
  sparkBurst(scene, defender.x, defender.y, 0x9ed34d, 16, 8);
  await wait(scene, 340);
}

export async function biteEffect(scene: Phaser.Scene, attacker: Sprite, defender: Sprite): Promise<void> {
  lunge(scene, attacker, defender.x, defender.y, 150, 130);
  await wait(scene, 135);
  teethJaw(scene, defender.x, defender.y, 0xfff4de, 0xe4c99d, 1.08);
  await wait(scene, 340);
}

export async function punchEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  scene.tweens.add({ targets: attacker, x: attacker.x - direction * 38, duration: 120, yoyo: true, ease: 'Quad.out' });
  await wait(scene, 150);
  scene.tweens.add({
    targets: attacker,
    x: attacker.x + direction * 205,
    y: attacker.y - 22,
    duration: 105,
    yoyo: true,
    hold: 30,
    ease: 'Quad.out'
  });
  await wait(scene, 120);
  const star = scene.add.graphics().setPosition(defender.x, defender.y).setDepth(31);
  star.fillStyle(0xffe7a0, 0.95);
  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12;
    const outer = i % 2 === 0 ? 78 : 44;
    const next = angle + Math.PI / 12;
    star.beginPath();
    star.moveTo(0, 0);
    star.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    star.lineTo(Math.cos(next) * 30, Math.sin(next) * 30);
    star.closePath();
    star.fillPath();
  }
  star.lineStyle(6, 0x3b342c, 0.86);
  star.strokeCircle(0, 0, 38);
  scene.tweens.add({ targets: star, scale: 1.6, alpha: 0, duration: 360, onComplete: () => star.destroy() });
  ring(scene, defender.x, defender.y, 0xffd76a, 24, 420, 3.2);
  ring(scene, defender.x, defender.y, 0xfff4d6, 12, 330, 2.4);
  await wait(scene, 280);
}

export async function guardEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  const shield = scene.add.circle(attacker.x + direction * 42, attacker.y - 8, 48, 0x9fd3ff, 0.18)
    .setStrokeStyle(6, 0x4c9bd6)
    .setDepth(29)
    .setScale(0.25);
  scene.tweens.add({ targets: shield, scale: 1.05, angle: 180, duration: 250, ease: 'Back.out' });
  await wait(scene, 250);
  lunge(scene, attacker, defender.x, defender.y, 158, 135);
  scene.tweens.add({
    targets: shield,
    x: defender.x - direction * 44,
    y: defender.y,
    scale: 1.45,
    alpha: 0,
    duration: 240,
    ease: 'Quad.out',
    onComplete: () => shield.destroy()
  });
  await wait(scene, 155);
  ring(scene, defender.x, defender.y, 0x8ecbff, 22, 380, 2.8);
  sparkBurst(scene, defender.x, defender.y, 0xbfe5ff, 20, 9);
  await wait(scene, 220);
}

export async function hardenEffect(scene: Phaser.Scene, attacker: Sprite, defender: Sprite): Promise<void> {
  attacker.setTint(0xcfefff);
  for (let i = 0; i < 3; i += 1) {
    scene.time.delayedCall(i * 70, () => {
      const glint = scene.add.circle(attacker.x, attacker.y, 54 + i * 9, 0x000000, 0)
        .setStrokeStyle(4, 0xcfefff, 0.9)
        .setDepth(29);
      scene.tweens.add({ targets: glint, scale: 1.4, alpha: 0, duration: 380, onComplete: () => glint.destroy() });
    });
  }
  scene.tweens.add({ targets: attacker, scaleX: 0.73, scaleY: 0.73, duration: 160, yoyo: true, ease: 'Quad.out' });
  await wait(scene, 300);
  lunge(scene, attacker, defender.x, defender.y, 128, 125);
  await wait(scene, 135);
  sparkBurst(scene, defender.x, defender.y, 0xbfefff, 18, 8);
  ring(scene, defender.x, defender.y, 0xbfefff, 14, 320, 2.3);
  scene.time.delayedCall(260, () => {
    if (attacker.active) attacker.clearTint();
  });
  await wait(scene, 230);
}

export async function hyperFangEffect(scene: Phaser.Scene, attacker: Sprite, defender: Sprite): Promise<void> {
  lunge(scene, attacker, defender.x, defender.y, 176, 170);
  speedLines(scene, attacker.x, attacker.y, defender.x, defender.y, 0xfff2c4, 13, 154, 290);
  await wait(scene, 130);
  teethJaw(scene, defender.x, defender.y, 0xfff4de, 0xe4c99d, 1.45);
  scene.time.delayedCall(105, () => teethJaw(scene, defender.x, defender.y, 0xffe4b8, 0xdba66d, 1.72));
  slashArc(scene, defender.x, defender.y, 0xfff2c4, 88, -22);
  slashArc(scene, defender.x, defender.y, 0xffd76a, 68, 158);
  const fangs = scene.add.graphics().setPosition(defender.x, defender.y).setDepth(33).setScale(0.4);
  fangs.fillStyle(0xffffff, 1);
  fangs.lineStyle(5, 0x3b342c, 1);
  for (const side of [-1, 1]) {
    fangs.beginPath();
    fangs.moveTo(side * 18, -76);
    fangs.lineTo(side * 44, 6);
    fangs.lineTo(side * 72, -76);
    fangs.closePath();
    fangs.fillPath();
    fangs.strokePath();
  }
  scene.tweens.add({
    targets: fangs,
    scale: 1.18,
    duration: 130,
    yoyo: true,
    repeat: 1,
    onComplete: () => fadeAndDestroy(scene, fangs, 170)
  });
  sparkBurst(scene, defender.x, defender.y, 0xfff2c4, 28, 12);
  ring(scene, defender.x, defender.y, 0xffd76a, 30, 470, 3.4);
  impactBurst(scene, defender.x, defender.y, 0xffd76a, 94);
  groundShockwave(scene, defender.x, defender.y + 50, 0xffd76a, 250, 520);
  debris(scene, defender.x, defender.y, 0xfff2c4, 15, 112);
  shakeCamera(scene, 140, 0.009);
  await wait(scene, 440);
}
