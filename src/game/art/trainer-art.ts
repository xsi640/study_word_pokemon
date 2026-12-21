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
  'trainer_mom-johto',
  'trainer_clerk',
  'trainer_man'
] as const;

export type TrainerPortraitKey = (typeof TRAINER_PORTRAIT_KEYS)[number];

export const TRAINER_BACK_PORTRAIT_KEYS = [
  'trainer_red',
  'trainer_misty',
  'trainer_may',
  'trainer_brendan'
] as const;

export type TrainerBackPortraitKey = (typeof TRAINER_BACK_PORTRAIT_KEYS)[number];

const ART_WIDTH = 640;
const ART_HEIGHT = 800;

const normalizeKey = (sprite: string): TrainerPortraitKey => {
  const normalized = sprite.startsWith('trainer_') ? sprite : `trainer_${sprite}`;
  return (TRAINER_PORTRAIT_KEYS as readonly string[]).includes(normalized)
    ? (normalized as TrainerPortraitKey)
    : 'trainer_red';
};

const portraitUrl = (key: TrainerPortraitKey): string =>
  `${import.meta.env.BASE_URL}q-portraits/${key}.png`;

const backPortraitUrl = (key: TrainerBackPortraitKey): string =>
  `${import.meta.env.BASE_URL}q-portraits-back/${key}.png`;

export const trainerBackPortraitTextureKey = (key: TrainerBackPortraitKey): string => `${key}_back`;

// UI 头像 <img src> 使用。新 Q 版立绘为随包静态资源，浏览器按 URL 加载并缓存。
// 保留旧函数名以兼容调用点；返回 URL 而非 Data URI，功能等价。
export function trainerPortraitDataUri(sprite: string): string {
  return portraitUrl(normalizeKey(sprite));
}

// 在 PreloadScene.preload() 调用：把新 Q 版立绘按原有纹理 key 注册到 Phaser 加载队列。
// 纹理 key、尺寸（640x800）与战斗场景的 this.add.image(key) 调用方式保持不变。
export function ensureTrainerPortraits(scene: Phaser.Scene): void {
  for (const key of TRAINER_PORTRAIT_KEYS) {
    scene.load.image(key, portraitUrl(key));
  }
}

export function ensureTrainerBackPortraits(scene: Phaser.Scene): void {
  for (const key of TRAINER_BACK_PORTRAIT_KEYS) {
    scene.load.image(trainerBackPortraitTextureKey(key), backPortraitUrl(key));
  }
}

// 程序化绘制回退：仅在静态资源缺失、需要即时生成立绘时使用（与旧版行为一致）。
export function createFallbackPortraitCanvas(key: TrainerPortraitKey): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ART_WIDTH;
  canvas.height = ART_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, ART_WIDTH, ART_HEIGHT);
  drawChibiPortrait(ctx, resolveChibiLook(key));
  return canvas;
}

export function ensureTrainerPortraitFallbacks(scene: Phaser.Scene): void {
  for (const key of TRAINER_PORTRAIT_KEYS) {
    if (scene.textures.exists(key)) continue;
    scene.textures.addCanvas(key, createFallbackPortraitCanvas(key));
  }
}
