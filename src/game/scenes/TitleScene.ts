import Phaser from 'phaser';
import { audio } from '../core/audio-manager';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create(): void {
    audio.syncFromSettings();
    audio.play('title');
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#171a2b');

    const bg = this.add.graphics();
    bg.fillStyle(0xf7e9c9, 1);
    bg.fillRect(0, 0, width, height);
    bg.fillStyle(0x171a2b, 1);
    bg.beginPath();
    bg.moveTo(0, 0);
    bg.lineTo(width * 0.38, 0);
    bg.lineTo(width * 0.18, height);
    bg.lineTo(0, height);
    bg.closePath();
    bg.fillPath();
    bg.beginPath();
    bg.moveTo(width * 0.76, height);
    bg.lineTo(width, height);
    bg.lineTo(width, height * 0.35);
    bg.closePath();
    bg.fillPath();

    const dots = this.add.graphics();
    dots.fillStyle(0x171a2b, 0.12);
    for (let y = 18; y < height; y += 26) {
      for (let x = 18; x < width; x += 26) {
        dots.fillCircle(x, y, 3);
      }
    }

    const sun = this.add.graphics();
    sun.fillStyle(0xf1c94d, 1);
    sun.fillCircle(width * 0.68, height * 0.33, 190);
    sun.lineStyle(10, 0x171a2b, 1);
    sun.strokeCircle(width * 0.68, height * 0.33, 190);
    for (let i = 0; i < 10; i += 1) {
      const angle = (Math.PI * 2 * i) / 10;
      sun.lineStyle(7, 0x171a2b, 0.6);
      sun.lineBetween(
        width * 0.68 + Math.cos(angle) * 215,
        height * 0.33 + Math.sin(angle) * 215,
        width * 0.68 + Math.cos(angle) * 265,
        height * 0.33 + Math.sin(angle) * 265
      );
    }

    const speed = this.add.graphics();
    speed.lineStyle(5, 0x171a2b, 0.3);
    for (let i = 0; i < 18; i += 1) {
      const y = 40 + i * 38;
      speed.lineBetween(0, y, 220 + Math.random() * 260, y - 70);
    }

    const panel = this.add.graphics();
    panel.fillStyle(0xffffff, 0.26);
    panel.fillRect(width * 0.55, height * 0.49, width * 0.38, height * 0.37);
    panel.lineStyle(6, 0x171a2b, 0.7);
    panel.strokeRect(width * 0.55, height * 0.49, width * 0.38, height * 0.37);

    const bulbasaur = this.add.image(width * 0.64, height * 0.72, 'bulbasaur').setScale(0.62).setAngle(-7);
    const charmander = this.add.image(width * 0.79, height * 0.66, 'charmander').setScale(0.58).setAngle(5);
    const squirtle = this.add.image(width * 0.91, height * 0.74, 'squirtle').setScale(0.56).setAngle(-3);
    const pikachu = this.add.image(width * 0.46, height * 0.82, 'pikachu').setScale(0.36).setAngle(8);

    [bulbasaur, charmander, squirtle, pikachu].forEach((sprite, index) => {
      this.tweens.add({
        targets: sprite,
        y: sprite.y - 10,
        angle: sprite.angle + (index % 2 === 0 ? 3 : -3),
        duration: 1700 + index * 170,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    });

    const hashtag = this.add.text(width * 0.03, height * 0.08, 'WORD\nBATTLE', {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '62px',
      color: '#f7e9c9',
      lineSpacing: 0,
      stroke: '#171a2b',
      strokeThickness: 5
    }).setAngle(-5);
    hashtag.setAlpha(0.9);
  }
}
