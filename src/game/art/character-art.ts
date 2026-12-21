import type Phaser from 'phaser';
import { drawChibiSprite, resolveChibiLook, type ChibiPose, type ChibiView } from './chibi-art';
import {
  TRAINER_BACK_PORTRAIT_KEYS,
  trainerBackPortraitTextureKey,
  type TrainerBackPortraitKey,
  type TrainerPortraitKey
} from './trainer-art';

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

type WalkDirection = 'down' | 'up' | 'left';

interface FrameDefinition {
  view: ChibiView;
  pose: ChibiPose;
  direction: WalkDirection;
  phase: -1 | 0 | 1;
}

const FRAME_ORDER: readonly FrameDefinition[] = [
  { view: 'front', pose: 'idle', direction: 'down', phase: 0 },
  { view: 'back', pose: 'idle', direction: 'up', phase: 0 },
  { view: 'side', pose: 'idle', direction: 'left', phase: 0 },
  { view: 'front', pose: 'stepA', direction: 'down', phase: 1 },
  { view: 'front', pose: 'stepB', direction: 'down', phase: -1 },
  { view: 'back', pose: 'stepA', direction: 'up', phase: 1 },
  { view: 'back', pose: 'stepB', direction: 'up', phase: -1 },
  { view: 'side', pose: 'stepA', direction: 'left', phase: 1 },
  { view: 'side', pose: 'stepB', direction: 'left', phase: -1 }
];

const PORTRAIT_ALPHA_THRESHOLD = 64;
const PORTRAIT_DRAW_HEIGHT = 160;
const PORTRAIT_DRAW_MAX_WIDTH = 100;
const PORTRAIT_DRAW_BOTTOM_Y = CHARACTER_BASELINE_Y + 2;
const RENDER_SUPERSAMPLE = 2;
const MESH_COLUMNS = 5;
const MESH_ROWS = 8;

interface GaitTuning {
  bob: number;
  sway: number;
  headCounter: number;
  headRoll: number;
  headForward: number;
  lean: number;
  shoulderRoll: number;
  legLift: number;
  legStride: number;
  footSpread: number;
  armLift: number;
  armOut: number;
  armIn: number;
}

const GAIT_BY_DIRECTION: Record<WalkDirection, GaitTuning> = {
  down: {
    bob: 4.8,
    sway: 2.1,
    headCounter: 1.4,
    headRoll: 5.2,
    headForward: 0,
    lean: 0,
    shoulderRoll: 1.3,
    legLift: 11,
    legStride: 2.2,
    footSpread: 2.4,
    armLift: 8.2,
    armOut: 4.4,
    armIn: 1.4
  },
  up: {
    bob: 5.4,
    sway: 1.2,
    headCounter: 0.8,
    headRoll: 3.2,
    headForward: 0,
    lean: 0,
    shoulderRoll: 1.8,
    legLift: 9.5,
    legStride: 1.8,
    footSpread: 1.8,
    armLift: 5.4,
    armOut: 2.8,
    armIn: 1
  },
  left: {
    bob: 4.4,
    sway: 1.2,
    headCounter: 0.7,
    headRoll: 3.4,
    headForward: -1.4,
    lean: -3.4,
    shoulderRoll: 1,
    legLift: 9.6,
    legStride: 9.6,
    footSpread: 1.4,
    armLift: 8.8,
    armOut: 3.4,
    armIn: 1.1
  }
};

interface PortraitSource {
  image: HTMLImageElement;
  bounds: { x: number; y: number; width: number; height: number };
  layer: HTMLCanvasElement;
  drawWidth: number;
  drawHeight: number;
}

interface MeshVertex {
  targetX: number;
  targetY: number;
  sourceX: number;
  sourceY: number;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const resolveBackPortraitKey = (key: CharacterTextureKey): TrainerBackPortraitKey | null => {
  const portraitKey = CHARACTER_PORTRAIT_BY_KEY[key];
  return (TRAINER_BACK_PORTRAIT_KEYS as readonly string[]).includes(portraitKey)
    ? (portraitKey as TrainerBackPortraitKey)
    : null;
};

const getLoadedPortraitSource = (scene: Phaser.Scene, portraitKey: string): PortraitSource | null => {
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
    const bounds = {
      x: minX,
      y: minY,
      width: maxX - minX + 1,
      height: maxY - minY + 1
    };
    const fit = Math.min(PORTRAIT_DRAW_HEIGHT / bounds.height, PORTRAIT_DRAW_MAX_WIDTH / bounds.width);
    const drawWidth = bounds.width * fit;
    const drawHeight = bounds.height * fit;
    const layer = document.createElement('canvas');
    layer.width = Math.ceil(drawWidth * RENDER_SUPERSAMPLE);
    layer.height = Math.ceil(drawHeight * RENDER_SUPERSAMPLE);
    const layerContext = layer.getContext('2d');
    if (!layerContext) return null;
    layerContext.imageSmoothingEnabled = true;
    layerContext.imageSmoothingQuality = 'high';
    layerContext.drawImage(
      source,
      bounds.x,
      bounds.y,
      bounds.width,
      bounds.height,
      0,
      0,
      layer.width,
      layer.height
    );
    return {
      image: source,
      bounds,
      layer,
      drawWidth,
      drawHeight
    };
  } catch {
    return null;
  }
};

const drawIdlePortrait = (
  ctx: CanvasRenderingContext2D,
  source: PortraitSource,
  frameIndex: number,
  direction: WalkDirection
): void => {
  const { bounds } = source;
  const { drawWidth, drawHeight } = source;
  const scaleX = direction === 'down' ? 1 : 0.965;
  const scaleY = direction === 'up' ? 0.998 : 1;
  const bobY = direction === 'down' ? 0 : -0.5;
  ctx.save();
  ctx.translate(frameIndex * CHARACTER_FRAME_WIDTH + CHARACTER_FRAME_WIDTH / 2, PORTRAIT_DRAW_BOTTOM_Y + bobY);
  ctx.scale(scaleX, scaleY);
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

const drawBackChibi = (
  ctx: CanvasRenderingContext2D,
  key: CharacterTextureKey,
  frameIndex: number,
  pose: ChibiPose
): void => {
  ctx.save();
  ctx.translate(frameIndex * CHARACTER_FRAME_WIDTH + CHARACTER_FRAME_WIDTH / 2, CHARACTER_BASELINE_Y);
  drawChibiSprite(ctx, resolveChibiLook(key), 'back', pose);
  ctx.restore();
};

const getMeshVertex = (
  u: number,
  v: number,
  source: PortraitSource,
  direction: WalkDirection,
  phase: -1 | 1
): MeshVertex => {
  const tuning = GAIT_BY_DIRECTION[direction];
  const { drawWidth, drawHeight, layer } = source;
  const centerX = CHARACTER_FRAME_WIDTH / 2;
  const restX = centerX + (u - 0.5) * drawWidth;
  const restY = PORTRAIT_DRAW_BOTTOM_Y - (1 - v) * drawHeight;

  const side = Math.max(-1, Math.min(1, (u - 0.5) / 0.24));
  const legWeight = smoothstep(0.58, 0.76, v);
  const groundWeight = 1 - smoothstep(0.74, 0.99, v);
  const headWeight = 1 - smoothstep(0.24, 0.46, v);
  const torsoWeight = smoothstep(0.3, 0.42, v) * (1 - smoothstep(0.62, 0.78, v));
  const upperWeight = 1 - smoothstep(0.62, 0.94, v);
  const shoulderWeight = smoothstep(0.3, 0.4, v) * (1 - smoothstep(0.63, 0.75, v));
  const sideArmWeight = (1 - smoothstep(0.15, 0.34, u)) + smoothstep(0.66, 0.85, u);
  const armWeight = sideArmWeight * shoulderWeight;

  let offsetX = tuning.lean * upperWeight;
  let offsetY = -tuning.bob * groundWeight;

  offsetX += phase * tuning.sway * torsoWeight;
  offsetX -= phase * tuning.headCounter * headWeight;
  offsetX += -(v - 0.36) * phase * tuning.headRoll * headWeight;
  offsetX += tuning.headForward * headWeight;
  offsetY -= side * phase * tuning.shoulderRoll * torsoWeight;
  offsetY += side * phase * tuning.shoulderRoll * 0.35 * headWeight;

  const armSwing = side * phase;
  const armUp = Math.max(armSwing, 0);
  const armDown = Math.max(-armSwing, 0);
  offsetY -= armUp * tuning.armLift * armWeight;
  offsetY += armDown * tuning.armLift * 0.25 * armWeight;
  offsetX += side * (armUp * tuning.armOut - armDown * tuning.armIn) * armWeight;

  const liftedLeg = Math.max(0, -side * phase);
  offsetX += (side * phase * tuning.legStride + side * liftedLeg * tuning.footSpread) * legWeight;
  offsetY -= liftedLeg * tuning.legLift * legWeight;

  return {
    targetX: Math.max(1, Math.min(CHARACTER_FRAME_WIDTH - 1, restX + offsetX)),
    targetY: Math.max(1, Math.min(CHARACTER_FRAME_HEIGHT - 1, restY + offsetY)),
    sourceX: u * layer.width,
    sourceY: v * layer.height
  };
};

const drawTexturedTriangle = (
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  first: MeshVertex,
  second: MeshVertex,
  third: MeshVertex
): void => {
  const centroidX = (first.targetX + second.targetX + third.targetX) / 3;
  const centroidY = (first.targetY + second.targetY + third.targetY) / 3;
  const expand = 0.9;
  const expandVertex = (vertex: MeshVertex): { x: number; y: number } => {
    const deltaX = vertex.targetX - centroidX;
    const deltaY = vertex.targetY - centroidY;
    const length = Math.hypot(deltaX, deltaY) || 1;
    return {
      x: vertex.targetX + (deltaX / length) * expand,
      y: vertex.targetY + (deltaY / length) * expand
    };
  };
  const p0 = expandVertex(first);
  const p1 = expandVertex(second);
  const p2 = expandVertex(third);

  const sourceX1 = second.sourceX - first.sourceX;
  const sourceY1 = second.sourceY - first.sourceY;
  const sourceX2 = third.sourceX - first.sourceX;
  const sourceY2 = third.sourceY - first.sourceY;
  const targetX1 = second.targetX - first.targetX;
  const targetY1 = second.targetY - first.targetY;
  const targetX2 = third.targetX - first.targetX;
  const targetY2 = third.targetY - first.targetY;
  const determinant = sourceX1 * sourceY2 - sourceX2 * sourceY1;
  if (Math.abs(determinant) < 0.0001) return;

  const a = (targetX1 * sourceY2 - targetX2 * sourceY1) / determinant;
  const c = (targetX2 * sourceX1 - targetX1 * sourceX2) / determinant;
  const b = (targetY1 * sourceY2 - targetY2 * sourceY1) / determinant;
  const d = (targetY2 * sourceX1 - targetY1 * sourceX2) / determinant;
  const e = first.targetX - a * first.sourceX - c * first.sourceY;
  const f = first.targetY - b * first.sourceX - d * first.sourceY;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(image, 0, 0);
  ctx.restore();
};

const drawGaitPortrait = (
  ctx: CanvasRenderingContext2D,
  source: PortraitSource,
  frameCanvas: HTMLCanvasElement,
  frameIndex: number,
  direction: WalkDirection,
  phase: -1 | 1
): void => {
  const frameContext = frameCanvas.getContext('2d');
  if (!frameContext) return;
  frameContext.setTransform(1, 0, 0, 1, 0, 0);
  frameContext.clearRect(0, 0, frameCanvas.width, frameCanvas.height);
  frameContext.imageSmoothingEnabled = true;
  frameContext.imageSmoothingQuality = 'high';

  const vertices: MeshVertex[][] = [];
  for (let column = 0; column < MESH_COLUMNS; column += 1) {
    const u = column / (MESH_COLUMNS - 1);
    const columnVertices: MeshVertex[] = [];
    for (let row = 0; row < MESH_ROWS; row += 1) {
      const v = row / (MESH_ROWS - 1);
      const vertex = getMeshVertex(u, v, source, direction, phase);
      columnVertices.push({
        ...vertex,
        targetX: vertex.targetX * RENDER_SUPERSAMPLE,
        targetY: vertex.targetY * RENDER_SUPERSAMPLE
      });
    }
    vertices.push(columnVertices);
  }

  for (let column = 0; column < MESH_COLUMNS - 1; column += 1) {
    for (let row = 0; row < MESH_ROWS - 1; row += 1) {
      const topLeft = vertices[column][row];
      const topRight = vertices[column + 1][row];
      const bottomLeft = vertices[column][row + 1];
      const bottomRight = vertices[column + 1][row + 1];
      drawTexturedTriangle(frameContext, source.layer, topLeft, topRight, bottomLeft);
      drawTexturedTriangle(frameContext, source.layer, topRight, bottomRight, bottomLeft);
    }
  }

  ctx.drawImage(
    frameCanvas,
    0,
    0,
    frameCanvas.width,
    frameCanvas.height,
    frameIndex * CHARACTER_FRAME_WIDTH,
    0,
    CHARACTER_FRAME_WIDTH,
    CHARACTER_FRAME_HEIGHT
  );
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
  ctx.imageSmoothingQuality = 'high';
  const portraitKey = CHARACTER_PORTRAIT_BY_KEY[key];
  const portrait = getLoadedPortraitSource(scene, portraitKey);
  const backPortraitKey = resolveBackPortraitKey(key);
  const backTextureKey = backPortraitKey ? trainerBackPortraitTextureKey(backPortraitKey) : null;
  const backPortrait = portrait && backTextureKey
    ? getLoadedPortraitSource(scene, backTextureKey)
    : null;
  if (portrait) {
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = CHARACTER_FRAME_WIDTH * RENDER_SUPERSAMPLE;
    frameCanvas.height = CHARACTER_FRAME_HEIGHT * RENDER_SUPERSAMPLE;
    FRAME_ORDER.forEach((slot, index) => {
      if (slot.view === 'back') {
        if (backPortrait) {
          if (slot.phase === 0) drawIdlePortrait(ctx, backPortrait, index, slot.direction);
          else drawGaitPortrait(ctx, backPortrait, frameCanvas, index, slot.direction, slot.phase);
        } else {
          drawBackChibi(ctx, key, index, slot.pose);
        }
      } else if (slot.phase === 0) {
        drawIdlePortrait(ctx, portrait, index, slot.direction);
      } else {
        drawGaitPortrait(ctx, portrait, frameCanvas, index, slot.direction, slot.phase);
      }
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
    sourcePortrait: portrait ? portraitKey : null,
    usesQPortrait: Boolean(portrait),
    backSourcePortrait: portrait && backPortrait ? backTextureKey : null,
    usesQBackPortrait: Boolean(portrait && backPortrait)
  };
  texture.refresh();
}
