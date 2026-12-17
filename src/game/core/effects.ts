import Phaser from 'phaser';
import { state } from './game-state';

export const effectsReduced = (): boolean => state.settings.reducedEffects === true;

export const reducedMotion = (): boolean =>
  effectsReduced() ||
  (typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);

const cameraZoomTweens = new WeakMap<Phaser.Scene, Phaser.Tweens.Tween>();

export function flashCamera(scene: Phaser.Scene, duration: number, red: number, green: number, blue: number): void {
  if (effectsReduced()) return;
  scene.cameras.main.flash(duration, red, green, blue);
}

export function shakeCamera(scene: Phaser.Scene, duration: number, intensity: number): void {
  if (effectsReduced()) return;
  scene.cameras.main.shake(duration, intensity);
}

export function punchCamera(scene: Phaser.Scene, amount = 0.035, duration = 220): void {
  const camera = scene.cameras.main;
  const active = cameraZoomTweens.get(scene);
  if (active) {
    active.stop();
    cameraZoomTweens.delete(scene);
  }
  if (effectsReduced()) {
    camera.setZoom(1);
    return;
  }
  const tween = scene.tweens.add({
    targets: camera,
    zoom: 1 + amount,
    duration: duration * 0.28,
    ease: 'Quad.out',
    yoyo: true,
    hold: 0,
    onComplete: () => {
      camera.setZoom(1);
      cameraZoomTweens.delete(scene);
    },
    onStop: () => {
      camera.setZoom(1);
      cameraZoomTweens.delete(scene);
    }
  });
  cameraZoomTweens.set(scene, tween);
}
