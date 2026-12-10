import Phaser from 'phaser';
import { state } from './game-state';

export const effectsReduced = (): boolean => state.settings.reducedEffects === true;

export function flashCamera(scene: Phaser.Scene, duration: number, red: number, green: number, blue: number): void {
  if (effectsReduced()) return;
  scene.cameras.main.flash(duration, red, green, blue);
}

export function shakeCamera(scene: Phaser.Scene, duration: number, intensity: number): void {
  if (effectsReduced()) return;
  scene.cameras.main.shake(duration, intensity);
}
