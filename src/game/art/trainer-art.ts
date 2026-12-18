import type Phaser from 'phaser';
import { drawChibiPortrait, resolveChibiLook } from './chibi-art';

export const TRAINER_PORTRAIT_KEYS = [
  'trainer_red',
  'trainer_misty',
  'trainer_may',
  'trainer_brendan',
  'trainer_brock',
  'trainer_blue',
  'trainer_oak',
  'trainer_rocketgrunt',
  'trainer_youngster',
  'trainer_bugcatcher',
  'trainer_nurse',
  'trainer_mom-johto'
] as const;

export type TrainerPortraitKey = (typeof TRAINER_PORTRAIT_KEYS)[number];

const ART_WIDTH = 640;
const ART_HEIGHT = 800;

const createPortraitCanvas = (key: TrainerPortraitKey): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = ART_WIDTH;
  canvas.height = ART_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, ART_WIDTH, ART_HEIGHT);
  drawChibiPortrait(ctx, resolveChibiLook(key));
  return canvas;
};

const portraitDataUriCache = new Map<TrainerPortraitKey, string>();

export function trainerPortraitDataUri(sprite: string): string {
  const normalized = sprite.startsWith('trainer_') ? sprite : `trainer_${sprite}`;
  const key: TrainerPortraitKey = (TRAINER_PORTRAIT_KEYS as readonly string[]).includes(normalized)
    ? (normalized as TrainerPortraitKey)
    : 'trainer_red';
  const cached = portraitDataUriCache.get(key);
  if (cached) return cached;
  const uri = createPortraitCanvas(key).toDataURL('image/png');
  portraitDataUriCache.set(key, uri);
  return uri;
}

export function ensureTrainerPortraits(scene: Phaser.Scene): void {
  for (const key of TRAINER_PORTRAIT_KEYS) {
    if (scene.textures.exists(key)) {
      const source = scene.textures.get(key).getSourceImage() as { width?: number; height?: number } | null;
      if (source && source.width === ART_WIDTH && source.height === ART_HEIGHT) continue;
      scene.textures.remove(key);
    }
    scene.textures.addCanvas(key, createPortraitCanvas(key));
  }
}
