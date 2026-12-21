import type Phaser from 'phaser';
import { drawChibiSprite, resolveChibiLook, type ChibiPose, type ChibiView } from './chibi-art';
import type { TrainerPortraitKey } from './trainer-art';

export const CHARACTER_TEXTURE_KEYS = [
  'hero_red', 'hero_may', 'hero_brendan', 'npc_misty', 'npc_brock', 'npc_mom', 'npc_oak',
  'npc_blue', 'npc_youngster', 'npc_bugcatcher', 'npc_rocket', 'npc_nurse', 'npc_clerk',
  'npc_girl', 'npc_man'
] as const;

export type CharacterTextureKey = (typeof CHARACTER_TEXTURE_KEYS)[number];

export const CHARACTER_FRAME_WIDTH = 128;
export const CHARACTER_FRAME_HEIGHT = 192;
export const CHARACTER_BASELINE_Y = 172;

export const CHARACTER_PORTRAIT_BY_KEY: Record<CharacterTextureKey, TrainerPortraitKey> = {
  hero_red: 'trainer_red',
  hero_may: 'trainer_may',
  hero_brendan: 'trainer_brendan',
  npc_misty: 'trainer_misty',
  npc_brock: 'trainer_brock',
  npc_mom: 'trainer_mom-johto',
  npc_oak: 'trainer_oak',
  npc_blue: 'trainer_blue',
  npc_youngster: 'trainer_youngster',
  npc_bugcatcher: 'trainer_bugcatcher',
  npc_rocket: 'trainer_rocketgrunt',
  npc_nurse: 'trainer_nurse',
  npc_clerk: 'trainer_clerk',
  npc_girl: 'trainer_misty',
  npc_man: 'trainer_man'
};

const FRAME_ORDER: ReadonlyArray<{ view: ChibiView; pose: ChibiPose }> = [
  { view: 'front', pose: 'idle' },
  { view: 'back', pose: 'idle' },
  { view: 'side', pose: 'idle' },
  { view: 'front', pose: 'stepA' },
  { view: 'front', pose: 'stepB' },
  { view: 'back', pose: 'stepA' },
  { view: 'back', pose: 'stepB' },
  { view: 'side', pose: 'stepA' },
  { view: 'side', pose: 'stepB' }
];

const PORTRAIT_ALPHA_THRESHOLD = 64;
const PORTRAIT_DRAW_HEIGHT = 162;
const PORTRAIT_DRAW_MAX_WIDTH = 116;
const PORTRAIT_DRAW_BOTTOM_Y = CHARACTER_BASELINE_Y + 3;

interface PortraitSource {
  image: HTMLImageElement;
  bounds: { x: number; y: number; width: number; height: number };
}

interface PortraitTransform {
  offsetX: number;
  bobY: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

const PORTRAIT_TRANSFORMS: readonly PortraitTransform[] = [
  { offsetX: 0, bobY: 0, rotation: 0, scaleX: 1, scaleY: 1 },
  { offsetX: 0, bobY: 0, rotation: 0, scaleX: 0.96, scaleY: 1 },
  { offsetX: 0, bobY: -0.5, rotation: 0, scaleX: 0.96, scaleY: 0.995 },
  { offsetX: -1.1, bobY: -3, rotation: -0.016, scaleX: 1.005, scaleY: 1.005 },
  { offsetX: 1.1, bobY: -1, rotation: 0.016, scaleX: 1, scaleY: 0.995 },
  { offsetX: 1.1, bobY: -3, rotation: 0.014, scaleX: 0.955, scaleY: 1.005 },
  { offsetX: -1.1, bobY: -1, rotation: -0.014, scaleX: 0.97, scaleY: 0.995 },
  { offsetX: -1.8, bobY: -3, rotation: -0.018, scaleX: 0.94, scaleY: 1.005 },
  { offsetX: 1.8, bobY: -1, rotation: 0.018, scaleX: 0.96, scaleY: 0.995 }
];

const getLoadedPortraitSource = (scene: Phaser.Scene, key: CharacterTextureKey): PortraitSource | null => {
  const portraitKey = CHARACTER_PORTRAIT_BY_KEY[key];
  if (!scene.textures.exists(portraitKey)) return null;
  const source = scene.textures.get(portraitKey).getSourceImage();
  if (!(source instanceof HTMLImageElement)) return null;
  const width = source.naturalWidth;
  const height = source.naturalHeight;
  if (!source.complete || width <= 0 || height <= 0) return null;

  const probe = document.createElement('canvas');
  probe.width = width;
  probe.height = height;
  const probeContext = probe.getContext('2d', { willReadFrequently: true });
  if (!probeContext) return null;

  try {
    probeContext.drawImage(source, 0, 0, width, height);
    const pixels = probeContext.getImageData(0, 0, width, height).data;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (pixels[(y * width + x) * 4 + 3] < PORTRAIT_ALPHA_THRESHOLD) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (maxX < minX || maxY < minY) return null;
    return {
      image: source,
      bounds: {
        x: minX,
        y: minY,
        width: maxX - minX + 1,
        height: maxY - minY + 1
      }
    };
  } catch {
    return null;
  }
};

const drawPortraitSprite = (
  ctx: CanvasRenderingContext2D,
  source: PortraitSource,
  transform: PortraitTransform,
  frameIndex: number
): void => {
  const { bounds } = source;
  const fit = Math.min(PORTRAIT_DRAW_HEIGHT / bounds.height, PORTRAIT_DRAW_MAX_WIDTH / bounds.width);
  const drawWidth = bounds.width * fit;
  const drawHeight = bounds.height * fit;
  ctx.save();
  ctx.translate(
    frameIndex * CHARACTER_FRAME_WIDTH + CHARACTER_FRAME_WIDTH / 2 + transform.offsetX,
    PORTRAIT_DRAW_BOTTOM_Y + transform.bobY
  );
  ctx.rotate(transform.rotation);
  ctx.scale(transform.scaleX, transform.scaleY);
  ctx.drawImage(
    source.image,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    -drawWidth / 2,
    -drawHeight,
    drawWidth,
    drawHeight
  );
  ctx.restore();
};

export function createCharacterTexture(scene: Phaser.Scene, key: CharacterTextureKey): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(
    key,
    CHARACTER_FRAME_WIDTH * FRAME_ORDER.length,
    CHARACTER_FRAME_HEIGHT
  );
  if (!texture) return;
  const ctx = texture.context;
  ctx.clearRect(0, 0, texture.width, texture.height);
  ctx.imageSmoothingEnabled = true;
  const portrait = getLoadedPortraitSource(scene, key);
  if (portrait) {
    FRAME_ORDER.forEach((_slot, index) => {
      drawPortraitSprite(ctx, portrait, PORTRAIT_TRANSFORMS[index], index);
    });
  } else {
    const look = resolveChibiLook(key);
    FRAME_ORDER.forEach((slot, index) => {
      ctx.save();
      ctx.translate(index * CHARACTER_FRAME_WIDTH + CHARACTER_FRAME_WIDTH / 2, CHARACTER_BASELINE_Y);
      drawChibiSprite(ctx, look, slot.view, slot.pose);
      ctx.restore();
    });
  }
  for (let index = 0; index < FRAME_ORDER.length; index += 1) {
    texture.add(index, 0, index * CHARACTER_FRAME_WIDTH, 0, CHARACTER_FRAME_WIDTH, CHARACTER_FRAME_HEIGHT);
  }
  texture.customData = {
    sourcePortrait: portrait ? CHARACTER_PORTRAIT_BY_KEY[key] : null,
    usesQPortrait: Boolean(portrait)
  };
  texture.refresh();
}
