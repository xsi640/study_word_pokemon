import Phaser from 'phaser';
import { ambienceRegionForMap, type AmbienceRegion } from '../core/audio-manager';
import { reducedMotion } from '../core/effects';
import type { MapId } from '../types';

type ParticleKind = 'dot' | 'pollen' | 'firefly' | 'leaf' | 'streak' | 'spark';

interface AtmosphereParticle {
  kind: ParticleKind;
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
  length: number;
}

function makeRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function hashText(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const PARTICLE_COUNTS: Record<AmbienceRegion, number> = {
  town: 30,
  route: 26,
  forest: 28,
  cave: 20,
  indoor: 18,
  gym: 26
};

export class WorldAtmosphere {
  private back: Phaser.GameObjects.Graphics | null = null;
  private clouds: Phaser.GameObjects.Graphics | null = null;
  private particlesGraphics: Phaser.GameObjects.Graphics | null = null;
  private front: Phaser.GameObjects.Graphics | null = null;
  private particles: AtmosphereParticle[] = [];
  private region: AmbienceRegion = 'town';
  private width = 1280;
  private height = 720;
  private lastTime = 0;
  private elapsed = 0;
  private reduced = false;

  constructor(private readonly scene: Phaser.Scene) {}

  create(mapId: MapId): void {
    this.destroy();
    this.region = ambienceRegionForMap(mapId);
    this.width = this.scene.scale.width;
    this.height = this.scene.scale.height;
    this.elapsed = 0;
    this.lastTime = 0;
    this.reduced = reducedMotion();
    const random = makeRandom(hashText(mapId));

    this.back = this.scene.add.graphics().setScrollFactor(0).setDepth(1750);
    this.clouds = this.scene.add.graphics().setScrollFactor(0).setDepth(1753);
    this.particlesGraphics = this.scene.add.graphics().setScrollFactor(0).setDepth(1757);
    this.front = this.scene.add.graphics().setScrollFactor(0).setDepth(1762);

    this.drawAtmosphereBase();
    this.spawnParticles(random);
    this.drawParticles();
  }

  update(time: number): void {
    if (!this.particlesGraphics || !this.clouds) return;
    if (this.lastTime === 0) this.lastTime = time;
    const delta = Phaser.Math.Clamp((time - this.lastTime) / 1000, 0, 0.05);
    this.lastTime = time;
    this.elapsed += delta;
    const motionScale = this.reduced ? 0.25 : 1;

    for (const particle of this.particles) {
      particle.x += particle.speedX * delta * motionScale;
      particle.y += particle.speedY * delta * motionScale;
      if (!this.reduced) {
        particle.rotation += particle.spin * delta;
        if (particle.kind === 'firefly' || particle.kind === 'leaf') {
          particle.x += Math.sin(this.elapsed * 0.85 + particle.phase) * 7 * delta;
        }
      }
      const margin = 28;
      if (particle.x < -margin) particle.x = this.width + margin;
      if (particle.x > this.width + margin) particle.x = -margin;
      if (particle.y < -margin) particle.y = this.height + margin;
      if (particle.y > this.height + margin) particle.y = -margin;
    }

    this.drawClouds();
    this.drawParticles();
    if (!this.reduced && (this.region === 'indoor' || this.region === 'cave' || this.region === 'gym')) {
      this.drawLightPulse();
    }
  }

  destroy(): void {
    this.back?.destroy();
    this.clouds?.destroy();
    this.particlesGraphics?.destroy();
    this.front?.destroy();
    this.back = null;
    this.clouds = null;
    this.particlesGraphics = null;
    this.front = null;
    this.particles = [];
  }

  private drawAtmosphereBase(): void {
    const graphics = this.back;
    if (!graphics) return;
    const width = this.width;
    const height = this.height;
    graphics.clear();

    if (this.region === 'town') {
      graphics.fillStyle(0xffd77a, 0.06);
      graphics.fillRect(0, 0, width, height * 0.58);
      graphics.fillStyle(0xffefbd, 0.08);
      graphics.fillCircle(width * 0.84, height * 0.16, 170);
      graphics.fillStyle(0xffd77a, 0.035);
      graphics.fillCircle(width * 0.84, height * 0.16, 260);
      graphics.fillStyle(0x9b6b43, 0.055);
      graphics.fillRect(0, height * 0.86, width, height * 0.14);
    } else if (this.region === 'route') {
      graphics.fillStyle(0xfff1d2, 0.07);
      graphics.fillRect(0, 0, width, height * 0.46);
      graphics.fillStyle(0xf3dfa8, 0.06);
      graphics.fillRect(0, height * 0.72, width, height * 0.28);
      for (let index = 0; index < 5; index += 1) {
        graphics.fillStyle(0x6f7e55, 0.04);
        graphics.fillRect(0, height - 54 - index * 13, width, 13);
      }
    } else if (this.region === 'forest') {
      graphics.fillStyle(0x82aa70, 0.075);
      graphics.fillRect(0, 0, width, height * 0.5);
      graphics.fillStyle(0xf2e4a4, 0.065);
      graphics.fillCircle(width * 0.18, 0, 220);
      for (let index = 0; index < 7; index += 1) {
        graphics.fillStyle(0x385342, 0.045);
        graphics.fillRect(0, height - 26 - index * 17, width, 17);
      }
      graphics.fillStyle(0x455a49, 0.055);
      graphics.fillRect(0, 0, 48, height);
      graphics.fillRect(width - 48, 0, 48, height);
    } else if (this.region === 'cave') {
      graphics.fillStyle(0x654d3a, 0.12);
      graphics.fillRect(0, 0, width, height);
      graphics.fillStyle(0xf2d58c, 0.07);
      graphics.beginPath();
      graphics.moveTo(width * 0.08, 0);
      graphics.lineTo(width * 0.32, 0);
      graphics.lineTo(width * 0.52, height);
      graphics.lineTo(width * 0.22, height);
      graphics.closePath();
      graphics.fillPath();
      graphics.fillStyle(0x3d3028, 0.24);
      graphics.fillRect(0, 0, width, 42);
      graphics.fillRect(0, height - 64, width, 64);
      graphics.fillRect(0, 0, 40, height);
      graphics.fillRect(width - 40, 0, 40, height);
    } else if (this.region === 'indoor') {
      graphics.fillStyle(0xfff3d6, 0.065);
      graphics.fillRect(0, 0, width, height * 0.6);
      graphics.fillStyle(0x9fc7bd, 0.055);
      for (let index = 0; index < 4; index += 1) {
        const x = width * (0.12 + index * 0.24);
        graphics.beginPath();
        graphics.moveTo(x, 0);
        graphics.lineTo(x + 72, 0);
        graphics.lineTo(x + 178, height * 0.78);
        graphics.lineTo(x + 82, height * 0.78);
        graphics.closePath();
        graphics.fillPath();
      }
      graphics.fillStyle(0x8b7a64, 0.055);
      graphics.fillRect(0, height - 84, width, 84);
    } else {
      graphics.fillStyle(0xf3cb56, 0.065);
      graphics.fillCircle(width * 0.5, 0, 300);
      graphics.fillStyle(0x705844, 0.095);
      graphics.fillRect(0, 0, width, 52);
      graphics.fillStyle(0x5d4939, 0.085);
      graphics.fillRect(0, height - 76, width, 76);
      graphics.fillStyle(0xf2c84b, 0.055);
      graphics.fillRect(0, height - 88, width, 12);
    }
  }

  private spawnParticles(random: () => number): void {
    const fullCount = PARTICLE_COUNTS[this.region];
    const count = this.reduced ? Math.max(1, Math.round(fullCount * 0.45)) : fullCount;
    const particles: AtmosphereParticle[] = [];

    for (let index = 0; index < count; index += 1) {
      const x = random() * this.width;
      const y = random() * this.height;
      const seed = random();
      if (this.region === 'town') {
        particles.push(seed > 0.72
          ? { kind: 'leaf', x, y, size: 3 + random() * 2.4, speedX: 13 + random() * 16, speedY: 16 + random() * 15, phase: random() * 6.28, alpha: 0.34 + random() * 0.22, tint: 0xc78542, rotation: random() * 6.28, spin: -0.7 + random() * 1.4, length: 0 }
          : { kind: 'pollen', x, y, size: 1.2 + random() * 2.1, speedX: 8 + random() * 12, speedY: -5 - random() * 11, phase: random() * 6.28, alpha: 0.22 + random() * 0.34, tint: 0xffefb0, rotation: 0, spin: 0, length: 0 });
      } else if (this.region === 'route') {
        particles.push(seed > 0.78
          ? { kind: 'streak', x, y, size: 1, speedX: 70 + random() * 62, speedY: -10 - random() * 14, phase: random() * 6.28, alpha: 0.09 + random() * 0.1, tint: 0xf8f1d4, rotation: 0, spin: 0, length: 28 + random() * 58 }
          : { kind: 'dot', x, y, size: 1.1 + random() * 1.9, speedX: 14 + random() * 18, speedY: -2 - random() * 9, phase: random() * 6.28, alpha: 0.16 + random() * 0.25, tint: 0xf3e6bb, rotation: 0, spin: 0, length: 0 });
      } else if (this.region === 'forest') {
        if (seed > 0.66) {
          particles.push({ kind: 'leaf', x, y, size: 3 + random() * 2.2, speedX: -14 - random() * 13, speedY: 16 + random() * 18, phase: random() * 6.28, alpha: 0.36 + random() * 0.26, tint: random() > 0.5 ? 0xbfa153 : 0x77a84f, rotation: random() * 6.28, spin: -1.1 + random() * 2.2, length: 0 });
        } else if (seed > 0.28) {
          particles.push({ kind: 'firefly', x, y, size: 1.8 + random() * 1.5, speedX: -7 + random() * 14, speedY: -8 - random() * 9, phase: random() * 6.28, alpha: 0.45 + random() * 0.35, tint: 0xdfff8c, rotation: 0, spin: 0, length: 0 });
        } else {
          particles.push({ kind: 'dot', x, y, size: 1.2 + random() * 1.8, speedX: 6 + random() * 10, speedY: -5 - random() * 8, phase: random() * 6.28, alpha: 0.16 + random() * 0.2, tint: 0xc9efaa, rotation: 0, spin: 0, length: 0 });
        }
      } else if (this.region === 'cave') {
        particles.push({ kind: 'dot', x, y, size: 1 + random() * 1.9, speedX: -6 + random() * 13, speedY: -6 - random() * 7, phase: random() * 6.28, alpha: 0.15 + random() * 0.28, tint: 0xf3d995, rotation: 0, spin: 0, length: 0 });
      } else if (this.region === 'indoor') {
        particles.push({ kind: 'dot', x, y, size: 1 + random() * 1.5, speedX: 3 + random() * 7, speedY: -3 - random() * 5, phase: random() * 6.28, alpha: 0.13 + random() * 0.18, tint: 0xfff2cf, rotation: 0, spin: 0, length: 0 });
      } else {
        particles.push(seed > 0.47
          ? { kind: 'spark', x, y, size: 1.3 + random() * 1.8, speedX: -5 + random() * 10, speedY: -34 - random() * 42, phase: random() * 6.28, alpha: 0.28 + random() * 0.32, tint: 0xffdc67, rotation: 0, spin: 0, length: 8 + random() * 14 }
          : { kind: 'dot', x, y, size: 1.1 + random() * 1.6, speedX: -8 + random() * 16, speedY: -4 - random() * 9, phase: random() * 6.28, alpha: 0.15 + random() * 0.2, tint: 0xf6efcf, rotation: 0, spin: 0, length: 0 });
      }
    }
    this.particles = particles;
  }

  private drawClouds(): void {
    const graphics = this.clouds;
    if (!graphics) return;
    graphics.clear();
    if (this.region !== 'town' && this.region !== 'route') return;
    const count = this.reduced ? 1 : 3;
    const speed = this.reduced ? 1.4 : 5.2;
    const span = this.width + 480;
    for (let index = 0; index < count; index += 1) {
      const base = ((this.elapsed * speed + index * 430 + (this.region === 'route' ? 170 : 0)) % span) - 260;
      const y = 76 + index * 92;
      const width = 290 - index * 34;
      graphics.fillStyle(0x675746, this.region === 'town' ? 0.045 : 0.035);
      graphics.fillEllipse(base, y, width, 48 + index * 6);
      graphics.fillEllipse(base + 86, y + 12, width * 0.72, 34);
    }
  }

  private drawParticles(): void {
    const graphics = this.particlesGraphics;
    if (!graphics) return;
    graphics.clear();
    for (const particle of this.particles) {
      if (particle.kind === 'streak') {
        graphics.lineStyle(1.4, particle.tint, particle.alpha);
        graphics.lineBetween(particle.x, particle.y, particle.x - particle.length, particle.y + particle.length * 0.12);
      } else if (particle.kind === 'spark') {
        graphics.lineStyle(1.6, particle.tint, particle.alpha);
        graphics.lineBetween(particle.x, particle.y, particle.x, particle.y + particle.length);
        graphics.fillStyle(particle.tint, Math.min(0.85, particle.alpha * 1.25));
        graphics.fillCircle(particle.x, particle.y, particle.size);
      } else if (particle.kind === 'firefly') {
        const pulse = this.reduced ? 1 : 0.7 + Math.sin(this.elapsed * 1.6 + particle.phase) * 0.3;
        graphics.fillStyle(particle.tint, 0.1 * particle.alpha * pulse);
        graphics.fillCircle(particle.x, particle.y, particle.size * 4.2);
        graphics.fillStyle(particle.tint, particle.alpha * pulse);
        graphics.fillCircle(particle.x, particle.y, particle.size);
      } else if (particle.kind === 'leaf') {
        const cos = Math.cos(particle.rotation);
        const sin = Math.sin(particle.rotation);
        const halfW = particle.size;
        const halfH = particle.size * 0.48;
        graphics.fillStyle(particle.tint, particle.alpha);
        graphics.beginPath();
        graphics.moveTo(particle.x + cos * -halfW, particle.y + sin * -halfW);
        graphics.lineTo(particle.x + cos * -halfH - sin * halfH, particle.y + sin * -halfH + cos * halfH);
        graphics.lineTo(particle.x + cos * halfW, particle.y + sin * halfW);
        graphics.lineTo(particle.x + cos * halfH + sin * halfH, particle.y + sin * halfH - cos * halfH);
        graphics.closePath();
        graphics.fillPath();
      } else {
        const pulse = particle.kind === 'pollen' && !this.reduced ? 0.78 + Math.sin(this.elapsed * 1.1 + particle.phase) * 0.22 : 1;
        graphics.fillStyle(particle.tint, particle.alpha * pulse);
        graphics.fillCircle(particle.x, particle.y, particle.size);
      }
    }
  }

  private drawLightPulse(): void {
    const graphics = this.front;
    if (!graphics) return;
    graphics.clear();
    const pulse = 0.5 + Math.sin(this.elapsed * (this.region === 'gym' ? 2.1 : 0.7)) * 0.5;
    if (this.region === 'indoor') {
      for (let index = 0; index < 4; index += 1) {
        const x = this.width * (0.12 + index * 0.24);
        graphics.fillStyle(0xfff3d5, 0.014 * pulse);
        graphics.beginPath();
        graphics.moveTo(x, 0);
        graphics.lineTo(x + 72, 0);
        graphics.lineTo(x + 178, this.height * 0.78);
        graphics.lineTo(x + 82, this.height * 0.78);
        graphics.closePath();
        graphics.fillPath();
      }
    } else if (this.region === 'cave') {
      graphics.fillStyle(0xf1d58a, 0.022 * pulse);
      graphics.beginPath();
      graphics.moveTo(this.width * 0.08, 0);
      graphics.lineTo(this.width * 0.32, 0);
      graphics.lineTo(this.width * 0.52, this.height);
      graphics.lineTo(this.width * 0.22, this.height);
      graphics.closePath();
      graphics.fillPath();
    } else {
      graphics.lineStyle(2, 0xf2c84b, 0.065 * pulse);
      graphics.lineBetween(this.width * 0.08, this.height - 88, this.width * 0.92, this.height - 88);
    }
  }
}
