import type Phaser from 'phaser';
import { drawChibiSprite, resolveChibiLook, type ChibiPose, type ChibiView } from './chibi-art';

export const CHARACTER_TEXTURE_KEYS = [
  'hero_red', 'hero_may', 'hero_brendan', 'npc_misty', 'npc_brock', 'npc_mom', 'npc_oak',
  'npc_blue', 'npc_youngster', 'npc_bugcatcher', 'npc_rocket', 'npc_nurse', 'npc_clerk',
  'npc_girl', 'npc_man'
] as const;

export type CharacterTextureKey = (typeof CHARACTER_TEXTURE_KEYS)[number];

export const CHARACTER_FRAME_WIDTH = 128;
export const CHARACTER_FRAME_HEIGHT = 192;
export const CHARACTER_BASELINE_Y = 172;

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
  const look = resolveChibiLook(key);
  FRAME_ORDER.forEach((slot, index) => {
    ctx.save();
    ctx.translate(index * CHARACTER_FRAME_WIDTH + CHARACTER_FRAME_WIDTH / 2, CHARACTER_BASELINE_Y);
    drawChibiSprite(ctx, look, slot.view, slot.pose);
    ctx.restore();
  });
  for (let index = 0; index < FRAME_ORDER.length; index += 1) {
    texture.add(index, 0, index * CHARACTER_FRAME_WIDTH, 0, CHARACTER_FRAME_WIDTH, CHARACTER_FRAME_HEIGHT);
  }
  texture.refresh();
}
