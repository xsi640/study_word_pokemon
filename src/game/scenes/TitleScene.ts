import Phaser from 'phaser';
import { audio } from '../core/audio-manager';
import { reducedMotion } from '../core/effects';

type TitleParticleKind = 'leaf' | 'mote';

interface TitleParticle {
  kind: TitleParticleKind;
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  phase: number;
  alpha: number;
  tint: number;
  rotation: number;
  spin: number;
}

interface TitleCloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
}

interface TitleBird {
  x: number;
  y: number;
  speed: number;
  phase: number;
  scale: number;
}

function makeRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const SUN_X = 0.67;
const SUN_Y = 0.34;

export class TitleScene extends Phaser.Scene {
  private width = 1280;
  private height = 720;
  private reduced = false;
  private elapsed = 0;
  private lastTime = 0;
  private backdrop: Phaser.GameObjects.Graphics | null = null;
  private clouds: Phaser.GameObjects.Graphics | null = null;
  private skyMotion: Phaser.GameObjects.Graphics | null = null;
  private particlesGraphics: Phaser.GameObjects.Graphics | null = null;
  private particles: TitleParticle[] = [];
  private cloudSeeds: TitleCloud[] = [];
  private birds: TitleBird[] = [];

  constructor() {
    super('TitleScene');
  }

  create(): void {
    audio.syncFromSettings();
    audio.setAmbience(null);
    audio.play('title');
    const { width, height } = this.scale;
    this.width = width;
    this.height = height;
    this.reduced = reducedMotion();
    this.elapsed = 0;
    this.lastTime = 0;
    this.cameras.main.setBackgroundColor('#f8ebca');

    this.drawBackdrop();
    this.clouds = this.add.graphics();
    this.skyMotion = this.add.graphics();
    this.particlesGraphics = this.add.graphics();
    this.seedAtmosphere();
    this.drawAtmosphere();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    if (!this.reduced) this.cameras.main.fadeIn(360, 248, 235, 202);
  }

  update(time: number): void {
    if (this.lastTime === 0) this.lastTime = time;
    const delta = Phaser.Math.Clamp((time - this.lastTime) / 1000, 0, 0.05);
    this.lastTime = time;
    this.elapsed += delta;
    this.stepParticles(delta);
    this.drawAtmosphere();
  }

  private handleShutdown(): void {
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.backdrop?.destroy();
    this.clouds?.destroy();
    this.skyMotion?.destroy();
    this.particlesGraphics?.destroy();
    this.backdrop = null;
    this.clouds = null;
    this.skyMotion = null;
    this.particlesGraphics = null;
    this.particles = [];
    this.cloudSeeds = [];
    this.birds = [];
  }

  private drawBackdrop(): void {
    const g = this.add.graphics();
    this.backdrop = g;
    const { width, height } = this;
    const sunX = width * SUN_X;
    const sunY = height * SUN_Y;
    const sunRadius = Math.min(width * 0.15, height * 0.25);

    g.fillStyle(0xf8ebca, 1);
    g.fillRect(0, 0, width, height);
    g.fillStyle(0xfff5df, 0.5);
    g.fillRect(0, 0, width, height * 0.52);
    g.fillStyle(0xf1d9a9, 0.28);
    g.fillRect(0, height * 0.52, width, height * 0.48);

    g.fillStyle(0xe8d09f, 0.22);
    g.fillEllipse(width * 0.15, height * 0.92, width * 0.62, height * 0.42);
    g.fillStyle(0xd5c08f, 0.2);
    g.fillEllipse(width * 0.88, height * 0.94, width * 0.56, height * 0.34);

    g.fillStyle(0xffe083, 0.12);
    g.fillCircle(sunX, sunY, sunRadius * 2.08);
    g.fillStyle(0xffd86b, 0.16);
    g.fillCircle(sunX, sunY, sunRadius * 1.52);
    g.fillStyle(0xf1ca55, 1);
    g.fillCircle(sunX, sunY, sunRadius);
    g.fillStyle(0xf8de7c, 0.92);
    g.fillCircle(sunX - sunRadius * 0.16, sunY - sunRadius * 0.18, sunRadius * 0.72);
    g.fillStyle(0xffffff, 0.24);
    g.fillCircle(sunX - sunRadius * 0.34, sunY - sunRadius * 0.38, sunRadius * 0.22);
    g.lineStyle(6, 0xc18d3d, 0.68);
    g.strokeCircle(sunX, sunY, sunRadius);
    g.lineStyle(3, 0xc18d3d, 0.18);
    g.strokeCircle(sunX, sunY, sunRadius * 0.76);

    g.fillStyle(0x8eb1a4, 0.42);
    g.beginPath();
    g.moveTo(width * 0.46, height);
    g.lineTo(width * 0.56, height * 0.68);
    g.lineTo(width * 0.63, height * 0.75);
    g.lineTo(width * 0.71, height * 0.59);
    g.lineTo(width * 0.79, height * 0.74);
    g.lineTo(width * 0.87, height * 0.64);
    g.lineTo(width, height * 0.78);
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x6d9a86, 0.52);
    g.beginPath();
    g.moveTo(width * 0.52, height);
    g.lineTo(width * 0.62, height * 0.79);
    g.lineTo(width * 0.69, height * 0.84);
    g.lineTo(width * 0.77, height * 0.72);
    g.lineTo(width * 0.85, height * 0.82);
    g.lineTo(width * 0.93, height * 0.76);
    g.lineTo(width, height * 0.84);
    g.lineTo(width, height);
    g.closePath();
    g.fillPath();

    g.fillStyle(0xfff8e8, 0.34);
    for (let index = 0; index < 5; index += 1) {
      const bandY = height * (0.74 + index * 0.045);
      g.fillEllipse(width * (0.69 + index * 0.055), bandY, width * (0.34 - index * 0.035), height * 0.045);
    }

    g.fillStyle(0x789c5d, 0.46);
    g.fillEllipse(width * 0.66, height * 0.98, width * 0.28, height * 0.16);
    g.fillStyle(0x9eb871, 0.36);
    g.fillEllipse(width * 0.77, height * 0.98, width * 0.22, height * 0.12);

    g.fillStyle(0xcbb894, 0.62);
    g.fillEllipse(width * 0.735, height * 0.91, width * 0.09, height * 0.035);
    g.fillStyle(0xe7d7b4, 0.54);
    g.fillEllipse(width * 0.72, height * 0.9, width * 0.06, height * 0.018);

    const random = makeRandom(0x51a7c0de);
    for (let index = 0; index < 16; index += 1) {
      const x = width * (0.43 + random() * 0.54);
      const y = height * (0.05 + random() * 0.54);
      const radius = 1.5 + random() * 2.4;
      g.fillStyle(index % 3 === 0 ? 0xc85f4a : 0xd5a649, 0.08 + random() * 0.07);
      g.fillCircle(x, y, radius);
    }

    this.add.text(width * 0.735, height * 0.074, 'PALLET TOWN  /  KANTO 01', {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: `${Math.max(13, Math.round(height * 0.023))}px`,
      color: '#4b4339',
      backgroundColor: '#fff8e8',
      padding: { x: 13, y: 7 }
    }).setOrigin(0.5).setAngle(-2).setAlpha(0.94).setShadow(0, 2, '#b99d70', 0, false, true);
  }

  private seedAtmosphere(): void {
    const random = makeRandom(0x9a71cafe);
    const motionScale = this.reduced ? 0.45 : 1;
    const cloudCount = Math.max(1, Math.round(4 * motionScale));
    this.cloudSeeds = Array.from({ length: cloudCount }, () => ({
      x: -260 + random() * (this.width + 520),
      y: this.height * (0.11 + random() * 0.34),
      scale: 0.58 + random() * 0.5,
      speed: 4 + random() * 5
    }));

    const birdCount = Math.max(1, Math.round(4 * motionScale));
    this.birds = Array.from({ length: birdCount }, () => ({
      x: random() * this.width,
      y: this.height * (0.15 + random() * 0.22),
      speed: 16 + random() * 19,
      phase: random() * Math.PI * 2,
      scale: 0.72 + random() * 0.48
    }));

    const particleCount = Math.max(8, Math.round(24 * (this.reduced ? 0.45 : 1)));
    const leafPalette = [0xc85f4a, 0xd5a649, 0x749c57, 0xd18a55];
    this.particles = Array.from({ length: particleCount }, () => {
      const isLeaf = random() < 0.4;
      return {
        kind: isLeaf ? 'leaf' : 'mote',
        x: random() * this.width,
        y: random() * this.height,
        size: isLeaf ? 4.5 + random() * 5 : 1.5 + random() * 2.2,
        speedX: isLeaf ? -18 - random() * 26 : -6 + random() * 12,
        speedY: isLeaf ? 15 + random() * 21 : -10 - random() * 12,
        phase: random() * Math.PI * 2,
        alpha: isLeaf ? 0.46 + random() * 0.28 : 0.24 + random() * 0.34,
        tint: isLeaf ? leafPalette[Math.floor(random() * leafPalette.length)] : 0xfff7dc,
        rotation: random() * Math.PI * 2,
        spin: -1.5 + random() * 3
      };
    });
  }

  private stepParticles(delta: number): void {
    const motionScale = this.reduced ? 0.28 : 1;
    for (const particle of this.particles) {
      particle.x += particle.speedX * delta * motionScale;
      particle.y += particle.speedY * delta * motionScale;
      if (particle.kind === 'leaf') {
        particle.x += Math.sin(this.elapsed * 0.85 + particle.phase) * 8 * delta * motionScale;
        if (!this.reduced) particle.rotation += particle.spin * delta;
      }
      const margin = 26;
      if (particle.x < -margin) particle.x = this.width + margin;
      if (particle.x > this.width + margin) particle.x = -margin;
      if (particle.y < -margin) particle.y = this.height + margin;
      if (particle.y > this.height + margin) particle.y = -margin;
    }
  }

  private drawAtmosphere(): void {
    this.drawClouds();
    this.drawBirds();
    this.drawParticles();
  }

  private drawClouds(): void {
    const g = this.clouds;
    if (!g) return;
    g.clear();
    const speedScale = this.reduced ? 0.24 : 1;
    const span = this.width + 520;
    this.cloudSeeds.forEach((cloud, index) => {
      const x = (((cloud.x + this.elapsed * cloud.speed * speedScale) % span) + span) % span - 260;
      const y = cloud.y + (this.reduced ? 0 : Math.sin(this.elapsed * 0.13 + index * 1.7) * 4);
      const s = cloud.scale;
      g.fillStyle(0xbfa982, 0.16);
      g.fillEllipse(x + 7 * s, y + 10 * s, 176 * s, 36 * s);
      g.fillStyle(0xfffbf0, 0.88);
      g.fillEllipse(x, y, 170 * s, 36 * s);
      g.fillCircle(x - 48 * s, y - 10 * s, 30 * s);
      g.fillCircle(x + 2 * s, y - 25 * s, 42 * s);
      g.fillCircle(x + 50 * s, y - 7 * s, 27 * s);
      g.fillStyle(0xffffff, 0.3);
      g.fillEllipse(x - 20 * s, y - 12 * s, 76 * s, 15 * s);
    });
  }

  private drawBirds(): void {
    const g = this.skyMotion;
    if (!g) return;
    g.clear();
    const speedScale = this.reduced ? 0.28 : 1;
    const span = this.width + 180;
    g.lineStyle(2.6, 0x5f6257, 0.42);
    for (const bird of this.birds) {
      const x = (((bird.x + this.elapsed * bird.speed * speedScale) % span) + span) % span - 90;
      const y = bird.y + Math.sin(this.elapsed * 0.7 + bird.phase) * 5;
      const flap = this.reduced ? 0 : Math.sin(this.elapsed * 6.2 + bird.phase) * 4.5;
      const wing = 11 * bird.scale;
      g.lineBetween(x - wing, y - flap, x, y + 1);
      g.lineBetween(x, y + 1, x + wing, y - flap);
    }
  }

  private drawParticles(): void {
    const g = this.particlesGraphics;
    if (!g) return;
    g.clear();
    for (const particle of this.particles) {
      if (particle.kind === 'leaf') {
        const cos = Math.cos(particle.rotation);
        const sin = Math.sin(particle.rotation);
        const halfW = particle.size;
        const halfH = particle.size * 0.54;
        g.fillStyle(particle.tint, particle.alpha);
        g.beginPath();
        g.moveTo(particle.x + cos * halfW, particle.y + sin * halfW);
        g.lineTo(particle.x + cos * 0.08 * halfW - sin * halfH, particle.y + sin * 0.08 * halfW + cos * halfH);
        g.lineTo(particle.x - cos * halfW, particle.y - sin * halfW);
        g.lineTo(particle.x + cos * 0.08 * halfW + sin * halfH, particle.y + sin * 0.08 * halfW - cos * halfH);
        g.closePath();
        g.fillPath();
      } else {
        const pulse = this.reduced ? 1 : 0.74 + Math.sin(this.elapsed * 1.35 + particle.phase) * 0.26;
        g.fillStyle(particle.tint, particle.alpha * pulse);
        g.fillCircle(particle.x, particle.y, particle.size);
        g.fillStyle(0xffffff, particle.alpha * pulse * 0.55);
        g.fillCircle(particle.x, particle.y, particle.size * 0.48);
      }
    }
  }
}
