import Phaser from 'phaser';
import { shakeCamera } from '../../core/effects';
import { debris, dustPuff, groundShockwave, impactBurst, ring, sparkBurst, wait, type Sprite } from './core';

function makeRock(scene: Phaser.Scene, x: number, y: number, scale = 1): Phaser.GameObjects.Container {
  const rock = scene.add.container(x, y).setDepth(29).setScale(scale);
  const body = scene.add.graphics();
  body.fillStyle(0xc7ad7e, 1);
  body.lineStyle(4, 0x3b342c, 1);
  body.beginPath();
  body.moveTo(-18, -12);
  body.lineTo(7, -19);
  body.lineTo(20, -4);
  body.lineTo(14, 14);
  body.lineTo(-9, 19);
  body.lineTo(-21, 5);
  body.closePath();
  body.fillPath();
  body.strokePath();
  body.lineStyle(3, 0x8c7554, 1);
  body.lineBetween(-11, -6, 7, -2);
  body.lineBetween(-4, 7, 10, 9);
  rock.add(body);
  return rock;
}

export async function rockEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  void attacker;
  void direction;
  const drops: Promise<void>[] = [];
  for (let i = 0; i < 4; i += 1) {
    const targetX = defender.x + (i - 1.5) * 33;
    const rock = makeRock(scene, targetX, defender.y - 280 - i * 24, 0.9 + (i % 2) * 0.3);
    rock.alpha = 0;
    drops.push(
      wait(scene, i * 90).then(
        () =>
          new Promise<void>((resolve) => {
            rock.alpha = 1;
            scene.tweens.add({
              targets: rock,
              y: defender.y - 8 + (i % 2) * 8,
              angle: i % 2 === 0 ? 38 : -30,
              duration: 280 + i * 16,
              ease: 'Quad.in',
              onComplete: () => {
                sparkBurst(scene, rock.x, rock.y + 10, 0xd7bc86, 10, 6);
                ring(scene, rock.x, rock.y + 18, 0xcbb17e, 12, 280, 2.2);
                rock.destroy();
                resolve();
              }
            });
          })
      )
    );
  }
  await Promise.all(drops);
  shakeCamera(scene, 120, 0.007);
  ring(scene, defender.x, defender.y, 0xcbb17e, 30, 460, 3.1);
  sparkBurst(scene, defender.x, defender.y, 0xe3cf9f, 23, 10);
  impactBurst(scene, defender.x, defender.y, 0xcbb17e, 68);
  groundShockwave(scene, defender.x, defender.y + 48, 0xcbb17e, 190, 450);
  dustPuff(scene, defender.x, defender.y + 38, 0xd7c5a3, 0, 7);
  await wait(scene, 280);
}

export async function rockTombEffect(
  scene: Phaser.Scene,
  attacker: Sprite,
  defender: Sprite,
  direction: number
): Promise<void> {
  void attacker;
  void direction;
  const ground = scene.add.graphics().setDepth(27);
  ground.lineStyle(5, 0x5b4c3b, 0.7);
  for (let i = 0; i < 5; i += 1) {
    const angle = (Math.PI * 2 * i) / 5 + 0.3;
    ground.lineBetween(
      defender.x + Math.cos(angle) * 28,
      defender.y + 46 + Math.sin(angle) * 10,
      defender.x + Math.cos(angle) * 82,
      defender.y + 46 + Math.sin(angle) * 26
    );
  }
  const pillars: Phaser.GameObjects.Container[] = [];
  for (let i = 0; i < 5; i += 1) {
    const angle = (Math.PI * 2 * i) / 5 + 0.3;
    const rock = makeRock(
      scene,
      defender.x + Math.cos(angle) * 92,
      defender.y + 46 + Math.sin(angle) * 28,
      0.75
    );
    rock.setScale(0.35, 0.1);
    rock.alpha = 0;
    pillars.push(rock);
    scene.tweens.add({
      targets: rock,
      y: defender.y + Math.sin(angle) * 12,
      x: defender.x + Math.cos(angle) * 68,
      scaleX: 1,
      scaleY: 1.15,
      alpha: 1,
      duration: 330,
      delay: i * 45,
      ease: 'Back.out'
    });
  }
  await wait(scene, 520);
  const cap = makeRock(scene, defender.x, defender.y - 180, 1.7);
  scene.tweens.add({
    targets: cap,
    y: defender.y - 20,
    angle: 22,
    duration: 220,
    ease: 'Quad.in',
    onComplete: () => {
      ring(scene, defender.x, defender.y, 0xcbb17e, 36, 500, 3.2);
      ring(scene, defender.x, defender.y, 0xe6d4aa, 20, 380, 2.4);
      sparkBurst(scene, defender.x, defender.y, 0xdfc795, 26, 11);
      impactBurst(scene, defender.x, defender.y, 0xcbb17e, 94);
      groundShockwave(scene, defender.x, defender.y + 48, 0xcbb17e, 280, 560);
      debris(scene, defender.x, defender.y, 0xd7bc86, 16, 118);
      dustPuff(scene, defender.x, defender.y + 46, 0xd7c5a3, 0, 9);
      shakeCamera(scene, 150, 0.009);
      for (let i = 0; i < 6; i += 1) {
        const dust = scene.add.circle(defender.x + Phaser.Math.Between(-70, 70), defender.y + 46, 8, 0xd7c5a3, 0.55).setDepth(30);
        scene.tweens.add({ targets: dust, y: dust.y - Phaser.Math.Between(18, 46), alpha: 0, scale: 1.9, duration: 450, onComplete: () => dust.destroy() });
      }
    }
  });
  await wait(scene, 520);
  scene.tweens.add({ targets: [...pillars, cap, ground], alpha: 0, duration: 240, onComplete: () => {
    pillars.forEach((pillar) => pillar.destroy());
    cap.destroy();
    ground.destroy();
  } });
  await wait(scene, 240);
}
