import Phaser from 'phaser';

export const CHARACTER_TEXTURE_KEYS = [
  'hero_red', 'hero_may', 'hero_brendan', 'npc_misty', 'npc_brock', 'npc_mom', 'npc_oak',
  'npc_blue', 'npc_youngster', 'npc_bugcatcher', 'npc_rocket', 'npc_nurse', 'npc_clerk',
  'npc_girl', 'npc_man'
] as const;

export type CharacterTextureKey = (typeof CHARACTER_TEXTURE_KEYS)[number];

type Direction = 'down' | 'up' | 'left';
type Pose = 'idle' | 'stepA' | 'stepB';
type HairStyle = 'short' | 'swept' | 'spiky' | 'bob' | 'ponytail' | 'bun';
type HatStyle = 'none' | 'cap' | 'bandana' | 'beanie' | 'straw' | 'nurseCap';
type OutfitStyle = 'jacket' | 'vest' | 'labcoat' | 'cardigan' | 'tee' | 'overalls' | 'uniform' | 'dress' | 'sweater';
type LowerStyle = 'pants' | 'shorts' | 'skirt' | 'dress';
type SleeveStyle = 'long' | 'short';
type Build = 'kid' | 'adult' | 'broad';
type Expression = 'smile' | 'grin' | 'calm' | 'stern' | 'narrow';
type BagStyle = 'none' | 'backpack' | 'satchel';
type CapEmblem = 'star' | 'leaf' | 'chevron';

interface Palette {
  hair: string;
  hairDark: string;
  hairLight: string;
  skin: string;
  skinShade: string;
  eye: string;
  top: string;
  topDark: string;
  topLight: string;
  shirt: string;
  shirtDark: string;
  bottom: string;
  bottomDark: string;
  shoes: string;
  shoesDark: string;
  accent: string;
  accentDark: string;
  accentLight: string;
  bag: string;
  bagDark: string;
  bagLight: string;
}

interface CharacterSpec {
  hairStyle: HairStyle;
  hatStyle: HatStyle;
  outfit: OutfitStyle;
  lower: LowerStyle;
  sleeve: SleeveStyle;
  build: Build;
  expression: Expression;
  bagStyle: BagStyle;
  palette: Palette;
  sleeveColor: string;
  hatColor?: string;
  hatBandColor?: string;
  capEmblem?: CapEmblem;
  glasses?: boolean;
  mustache?: boolean;
  pencil?: boolean;
  flower?: boolean;
  freckles?: boolean;
  net?: boolean;
  clipboard?: boolean;
  apron?: boolean;
  scarf?: boolean;
}

interface PaletteInput {
  hair: string;
  skin: string;
  eye: string;
  top: string;
  bottom: string;
  accent: string;
  shirt?: string;
  shoes?: string;
}

const FRAME_WIDTH = 64;
const FRAME_HEIGHT = 96;
const BASELINE_Y = 86;
const INK = '#3a292c';
const INK_SOFT = '#624540';
const CREAM = '#fff3dc';
const WHITE = '#fffaf0';

const FRAME_ORDER: Array<{ direction: Direction; pose: Pose }> = [
  { direction: 'down', pose: 'idle' },
  { direction: 'up', pose: 'idle' },
  { direction: 'left', pose: 'idle' },
  { direction: 'down', pose: 'stepA' },
  { direction: 'down', pose: 'stepB' },
  { direction: 'up', pose: 'stepA' },
  { direction: 'up', pose: 'stepB' },
  { direction: 'left', pose: 'stepA' },
  { direction: 'left', pose: 'stepB' }
];

function tint(hex: string, amount: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const mixed = channels.map((channel) => {
    const next = amount >= 0 ? channel + (255 - channel) * amount : channel * (1 + amount);
    return Math.max(0, Math.min(255, Math.round(next)));
  });
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function makePalette(input: PaletteInput): Palette {
  const shirt = input.shirt ?? '#fff0d8';
  const shoes = input.shoes ?? tint(input.bottom, -0.3);
  return {
    hair: input.hair,
    hairDark: tint(input.hair, -0.32),
    hairLight: tint(input.hair, 0.38),
    skin: input.skin,
    skinShade: tint(input.skin, -0.18),
    eye: input.eye,
    top: input.top,
    topDark: tint(input.top, -0.28),
    topLight: tint(input.top, 0.28),
    shirt,
    shirtDark: tint(shirt, -0.18),
    bottom: input.bottom,
    bottomDark: tint(input.bottom, -0.27),
    shoes,
    shoesDark: tint(shoes, -0.32),
    accent: input.accent,
    accentDark: tint(input.accent, -0.3),
    accentLight: tint(input.accent, 0.32),
    bag: tint(input.accent, -0.12),
    bagDark: tint(input.accent, -0.35),
    bagLight: tint(input.accent, 0.2)
  };
}

const CHARACTERS: Record<CharacterTextureKey, CharacterSpec> = {
  hero_red: {
    hairStyle: 'short', hatStyle: 'cap', outfit: 'jacket', lower: 'pants', sleeve: 'long', build: 'kid',
    expression: 'grin', bagStyle: 'backpack', capEmblem: 'star', freckles: true,
    palette: makePalette({ hair: '#3c2d2d', skin: '#ffd1a6', eye: '#76513d', top: '#2f6d9d', bottom: '#6c788b', accent: '#d94d3e', shirt: '#fff0d2', shoes: '#87583c' }),
    sleeveColor: '#2f6d9d'
  },
  hero_may: {
    hairStyle: 'short', hatStyle: 'bandana', outfit: 'vest', lower: 'shorts', sleeve: 'short', build: 'kid',
    expression: 'grin', bagStyle: 'satchel', freckles: true,
    palette: makePalette({ hair: '#70462f', skin: '#ffd3ad', eye: '#73513e', top: '#2f897c', bottom: '#c78a54', accent: '#df6740', shirt: '#fff0d8', shoes: '#7c4b37' }),
    sleeveColor: '#fff0d8'
  },
  hero_brendan: {
    hairStyle: 'short', hatStyle: 'beanie', outfit: 'jacket', lower: 'pants', sleeve: 'long', build: 'kid',
    expression: 'smile', bagStyle: 'backpack', hatColor: '#f5ead6', hatBandColor: '#cc4d3f',
    palette: makePalette({ hair: '#49362d', skin: '#ffd1a8', eye: '#6f523f', top: '#4e7658', bottom: '#5c626d', accent: '#cc4d3f', shirt: '#f4ead6', shoes: '#4b423c' }),
    sleeveColor: '#4e7658'
  },
  npc_misty: {
    hairStyle: 'ponytail', hatStyle: 'none', outfit: 'vest', lower: 'shorts', sleeve: 'short', build: 'kid',
    expression: 'grin', bagStyle: 'none',
    palette: makePalette({ hair: '#e35d36', skin: '#ffd4af', eye: '#487f87', top: '#f0b84b', bottom: '#41779e', accent: '#2f91a0', shirt: '#fff2da', shoes: '#c94b3c' }),
    sleeveColor: '#f0b84b'
  },
  npc_brock: {
    hairStyle: 'spiky', hatStyle: 'none', outfit: 'vest', lower: 'pants', sleeve: 'short', build: 'broad',
    expression: 'narrow', bagStyle: 'none',
    palette: makePalette({ hair: '#503628', skin: '#d99865', eye: '#4d3425', top: '#b86537', bottom: '#53616c', accent: '#8ca06c', shirt: '#718a5b', shoes: '#5a4033' }),
    sleeveColor: '#718a5b'
  },
  npc_mom: {
    hairStyle: 'bun', hatStyle: 'none', outfit: 'cardigan', lower: 'skirt', sleeve: 'long', build: 'adult',
    expression: 'smile', bagStyle: 'none', apron: true,
    palette: makePalette({ hair: '#7b513c', skin: '#ffd0a8', eye: '#6e4a37', top: '#c96b5d', bottom: '#728b5d', accent: '#f6e5c0', shirt: '#fff0d9', shoes: '#80523c' }),
    sleeveColor: '#c96b5d'
  },
  npc_oak: {
    hairStyle: 'swept', hatStyle: 'none', outfit: 'labcoat', lower: 'pants', sleeve: 'long', build: 'adult',
    expression: 'calm', bagStyle: 'none', glasses: true, clipboard: true,
    palette: makePalette({ hair: '#aaa49b', skin: '#f3c69d', eye: '#576358', top: '#f2ecdf', bottom: '#705b4d', accent: '#8e5341', shirt: '#727d50', shoes: '#523c31' }),
    sleeveColor: '#f2ecdf'
  },
  npc_blue: {
    hairStyle: 'spiky', hatStyle: 'none', outfit: 'jacket', lower: 'pants', sleeve: 'long', build: 'kid',
    expression: 'stern', bagStyle: 'none', scarf: true,
    palette: makePalette({ hair: '#684631', skin: '#ffd1a8', eye: '#5a4132', top: '#6b5791', bottom: '#404853', accent: '#d35740', shirt: '#2f2d39', shoes: '#b14b3d' }),
    sleeveColor: '#6b5791'
  },
  npc_youngster: {
    hairStyle: 'short', hatStyle: 'cap', outfit: 'tee', lower: 'shorts', sleeve: 'short', build: 'kid',
    expression: 'grin', bagStyle: 'none', capEmblem: 'leaf', freckles: true,
    palette: makePalette({ hair: '#8b5c34', skin: '#ffd3ac', eye: '#6a4a35', top: '#4b86a7', bottom: '#d0a363', accent: '#4f8855', shirt: '#f5e5b8', shoes: '#b94c40' }),
    sleeveColor: '#4b86a7'
  },
  npc_bugcatcher: {
    hairStyle: 'short', hatStyle: 'straw', outfit: 'overalls', lower: 'pants', sleeve: 'long', build: 'kid',
    expression: 'smile', bagStyle: 'none', net: true, freckles: true,
    palette: makePalette({ hair: '#42342a', skin: '#ffd0a6', eye: '#654632', top: '#f0de9a', bottom: '#7a5c3f', accent: '#c85a44', shirt: '#f0de9a', shoes: '#5a4034' }),
    sleeveColor: '#f0de9a'
  },
  npc_rocket: {
    hairStyle: 'short', hatStyle: 'cap', outfit: 'uniform', lower: 'pants', sleeve: 'long', build: 'adult',
    expression: 'stern', bagStyle: 'none', capEmblem: 'chevron', hatColor: '#2d2c37', hatBandColor: '#b54240',
    palette: makePalette({ hair: '#35323a', skin: '#ecc6a1', eye: '#584949', top: '#353441', bottom: '#454a57', accent: '#b54240', shirt: '#7d303c', shoes: '#27262c' }),
    sleeveColor: '#353441'
  },
  npc_nurse: {
    hairStyle: 'bob', hatStyle: 'nurseCap', outfit: 'dress', lower: 'dress', sleeve: 'short', build: 'adult',
    expression: 'smile', bagStyle: 'none',
    palette: makePalette({ hair: '#ef8d9b', skin: '#ffd5b3', eye: '#5f7e84', top: '#f6f1e5', bottom: '#f1eadc', accent: '#dd7885', shirt: '#fffaf0', shoes: '#d87b83' }),
    sleeveColor: '#f6f1e5'
  },
  npc_clerk: {
    hairStyle: 'short', hatStyle: 'none', outfit: 'cardigan', lower: 'pants', sleeve: 'long', build: 'adult',
    expression: 'smile', bagStyle: 'none', pencil: true, apron: true,
    palette: makePalette({ hair: '#4b3a34', skin: '#f6cda8', eye: '#63503e', top: '#efe1c2', bottom: '#6c5b49', accent: '#3e807c', shirt: '#fff2db', shoes: '#593f33' }),
    sleeveColor: '#efe1c2'
  },
  npc_girl: {
    hairStyle: 'bob', hatStyle: 'none', outfit: 'cardigan', lower: 'skirt', sleeve: 'long', build: 'kid',
    expression: 'smile', bagStyle: 'satchel', flower: true,
    palette: makePalette({ hair: '#a45436', skin: '#ffd4af', eye: '#6e4b37', top: '#ecba56', bottom: '#cd7b5e', accent: '#b85d48', shirt: '#fff1da', shoes: '#7a4a39' }),
    sleeveColor: '#ecba56'
  },
  npc_man: {
    hairStyle: 'short', hatStyle: 'none', outfit: 'sweater', lower: 'pants', sleeve: 'long', build: 'adult',
    expression: 'calm', bagStyle: 'satchel', mustache: true, scarf: true,
    palette: makePalette({ hair: '#6f5744', skin: '#f2c49c', eye: '#5e4838', top: '#6c9982', bottom: '#8b6a4d', accent: '#d2a45c', shirt: '#fff0d8', shoes: '#574033' }),
    sleeveColor: '#6c9982'
  }
};

export function createCharacterTexture(scene: Phaser.Scene, key: CharacterTextureKey): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, FRAME_WIDTH * FRAME_ORDER.length, FRAME_HEIGHT);
  if (!texture) return;
  const ctx = texture.context;
  ctx.clearRect(0, 0, texture.width, texture.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  FRAME_ORDER.forEach((slot, index) => {
    ctx.save();
    ctx.translate(index * FRAME_WIDTH + FRAME_WIDTH / 2, BASELINE_Y);
    drawCharacter(ctx, CHARACTERS[key], slot.direction, slot.pose);
    ctx.restore();
  });
  for (let index = 0; index < FRAME_ORDER.length; index += 1) {
    texture.add(index, 0, index * FRAME_WIDTH, 0, FRAME_WIDTH, FRAME_HEIGHT);
  }
  texture.refresh();
}

function roundedPath(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function ellipsePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, rotation = 0): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rotation, 0, Math.PI * 2);
  ctx.closePath();
}

function linear(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: Array<[number, string]>): CanvasGradient {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  return gradient;
}

function fillStroke(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, lineWidth = 2.1, stroke = INK): void {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function strokeLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, width: number): void {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function upperBody(ctx: CanvasRenderingContext2D, direction: Direction, stride: number, draw: () => void): void {
  const bob = stride === 0 ? 0 : -1.25;
  const tilt = direction === 'left' ? stride * 0.022 : stride * 0.013 * (direction === 'down' ? 1 : -1);
  ctx.save();
  ctx.translate(0, -25 + bob);
  ctx.rotate(tilt);
  ctx.translate(0, 25);
  draw();
  ctx.restore();
}

function torsoWidth(spec: CharacterSpec): number {
  if (spec.build === 'broad') return 30;
  if (spec.build === 'adult') return 26;
  return 24.5;
}

function torsoPath(ctx: CanvasRenderingContext2D, direction: Direction, width: number): void {
  if (direction === 'left') {
    const front = -width * 0.53;
    const back = width * 0.45;
    ctx.beginPath();
    ctx.moveTo(front * 0.42, -50);
    ctx.bezierCurveTo(front * 0.95, -49, front, -41, front * 0.96, -33);
    ctx.bezierCurveTo(front * 0.9, -26, front * 0.62, -21.5, front * 0.22, -21);
    ctx.bezierCurveTo(0, -20, back * 0.7, -21, back * 0.88, -26);
    ctx.bezierCurveTo(back * 1.08, -34, back, -43, back * 0.72, -48);
    ctx.bezierCurveTo(back * 0.38, -50, 0, -51, front * 0.42, -50);
    ctx.closePath();
    return;
  }
  const half = width / 2;
  ctx.beginPath();
  ctx.moveTo(-half + 3, -50);
  ctx.quadraticCurveTo(-half, -49, -half, -41);
  ctx.quadraticCurveTo(-half - 0.6, -31, -half + 2.2, -25.5);
  ctx.quadraticCurveTo(-half + 4, -22.2, -half + 7.2, -22);
  ctx.lineTo(half - 7.2, -22);
  ctx.quadraticCurveTo(half - 4, -22.2, half - 2.2, -25.5);
  ctx.quadraticCurveTo(half + 0.6, -31, half, -41);
  ctx.quadraticCurveTo(half, -49, half - 3, -50);
  ctx.quadraticCurveTo(0, -52, -half + 3, -50);
  ctx.closePath();
}

function drawCharacter(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction, pose: Pose): void {
  const stride = pose === 'stepA' ? 1 : pose === 'stepB' ? -1 : 0;
  drawLegs(ctx, spec, direction, stride);
  upperBody(ctx, direction, stride, () => {
    if (direction === 'left') drawArm(ctx, 4.4, -42.6, -stride * 0.56, spec, true);
    if (spec.net) drawBugNet(ctx, spec, direction);
    if (spec.bagStyle === 'backpack' && direction !== 'up') drawBackpackBehind(ctx, spec, direction);
    drawLowerGarment(ctx, spec, direction);
    drawTorso(ctx, spec, direction);
    if (spec.bagStyle === 'backpack' && direction === 'up') drawBackpackOnBack(ctx, spec);
    drawOutfitFront(ctx, spec, direction);
    drawBagFront(ctx, spec, direction);
    if (spec.clipboard && direction !== 'up') drawClipboard(ctx, spec, direction);
    if (direction === 'left') {
      drawArm(ctx, -3.4, -42.8, stride * 0.58, spec, false);
    } else {
      const leftLift = stride > 0 ? -1.1 : stride < 0 ? 0.6 : 0;
      const rightLift = stride < 0 ? -1.1 : stride > 0 ? 0.6 : 0;
      drawArm(ctx, -11.8, -43 + leftLift, 0.17 + stride * 0.035, spec, true);
      drawArm(ctx, 11.8, -43 + rightLift, -0.17 - stride * 0.035, spec, false);
    }
    drawHead(ctx, spec, direction);
  });
}

function drawLegs(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction, stride: number): void {
  const placements: Array<{ x: number; lift: number; far: boolean }> = [];
  if (direction === 'left') {
    if (stride === 0) {
      placements.push({ x: 2.6, lift: 0, far: true }, { x: -1.8, lift: 0, far: false });
    } else if (stride > 0) {
      placements.push({ x: 3.5, lift: 0, far: true }, { x: -4.5, lift: -2.1, far: false });
    } else {
      placements.push({ x: 2.8, lift: 0, far: true }, { x: -4.9, lift: -2.1, far: false });
    }
  } else if (stride === 0) {
    placements.push({ x: -6, lift: 0, far: false }, { x: 6, lift: 0, far: false });
  } else if (stride > 0) {
    placements.push({ x: 5.5, lift: 0, far: true }, { x: -6.5, lift: -2, far: false });
  } else {
    placements.push({ x: -5.5, lift: 0, far: true }, { x: 6.5, lift: -2, far: false });
  }
  placements.forEach((leg) => drawLeg(ctx, spec, direction, leg.x, leg.lift, leg.far));
}

function drawLeg(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction, x: number, lift: number, far: boolean): void {
  const palette = spec.palette;
  const footY = -4 + lift;
  const shoeDx = direction === 'left' ? -2.2 : 0;
  if (spec.lower === 'skirt' || spec.lower === 'dress') {
    const skin = far ? palette.skinShade : palette.skin;
    roundedPath(ctx, x - 3.7, -25, 7.4, footY + 23.5, 3.6);
    fillStroke(ctx, linear(ctx, x - 3.7, -22, x + 3.7, footY - 3, [[0, tint(skin, 0.12)], [1, tint(skin, -0.16)]]), 1.9);
    roundedPath(ctx, x - 4, footY - 8.5, 8, 7.2, 2.6);
    fillStroke(ctx, linear(ctx, x - 4, footY - 8, x + 4, footY - 2, [[0, WHITE], [1, tint(spec.sleeveColor, 0.45)]]), 1.7);
    strokeLine(ctx, x - 3.5, footY - 6.2, x + 3.5, footY - 6.2, palette.accent, 1.2);
  } else {
    const pants = far ? palette.bottomDark : palette.bottom;
    if (spec.lower === 'shorts') {
      roundedPath(ctx, x - 4.5, -26, 9, 10.5, 3.4);
      fillStroke(ctx, linear(ctx, x - 4.5, -25, x + 4.5, -15, [[0, tint(pants, 0.16)], [1, palette.bottomDark]]), 2);
      strokeLine(ctx, x - 3.8, -17.4, x + 3.8, -17.4, tint(pants, -0.15), 1);
      const skin = far ? palette.skinShade : palette.skin;
      roundedPath(ctx, x - 3.6, -17.5, 7.2, footY + 16, 3.4);
      fillStroke(ctx, linear(ctx, x - 3.6, -16, x + 3.6, footY - 2, [[0, tint(skin, 0.12)], [1, tint(skin, -0.16)]]), 1.9);
      roundedPath(ctx, x - 3.9, footY - 8, 7.8, 6.6, 2.3);
      fillStroke(ctx, linear(ctx, x - 3.9, footY - 8, x + 3.9, footY - 1.5, [[0, WHITE], [1, '#e8d9bd']]), 1.6);
      strokeLine(ctx, x - 3.4, footY - 6, x + 3.4, footY - 6, palette.accent, 1.2);
    } else {
      roundedPath(ctx, x - 4.4, -26, 8.8, footY + 25.2, 3.8);
      fillStroke(ctx, linear(ctx, x - 4.4, -25, x + 4.4, footY - 1, [[0, tint(pants, 0.16)], [1, tint(pants, -0.24)]]), 2);
      strokeLine(ctx, x - 3.1, -12.5, x + 2.7, -12.5, 'rgba(255,250,235,0.2)', 1.2);
      strokeLine(ctx, x - 4, footY - 3.2, x + 4, footY - 3.2, palette.bottomDark, 1.1);
    }
  }
  drawShoe(ctx, spec, direction, x + shoeDx, footY + 0.7, far);
}

function drawShoe(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction, cx: number, cy: number, far: boolean): void {
  const palette = spec.palette;
  const base = far ? palette.shoesDark : palette.shoes;
  if (direction === 'left') {
    ctx.beginPath();
    ctx.moveTo(cx - 5.8, cy + 0.2);
    ctx.quadraticCurveTo(cx - 6.7, cy - 2.6, cx - 3.6, cy - 3.6);
    ctx.quadraticCurveTo(cx - 0.6, cy - 4.5, cx + 2.2, cy - 3.1);
    ctx.quadraticCurveTo(cx + 4.8, cy - 2.2, cx + 4.6, cy + 1.3);
    ctx.quadraticCurveTo(cx + 3.8, cy + 3.6, cx + 0.4, cy + 3.6);
    ctx.lineTo(cx - 3.8, cy + 3.5);
    ctx.quadraticCurveTo(cx - 5.8, cy + 3, cx - 5.8, cy + 0.2);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, cx - 5, cy - 3, cx + 4, cy + 3, [[0, tint(base, 0.24)], [0.55, base], [1, palette.shoesDark]]), 2);
    ctx.beginPath();
    ctx.moveTo(cx - 5.1, cy + 1.9);
    ctx.quadraticCurveTo(cx - 0.5, cy + 3.4, cx + 4.3, cy + 1.8);
    ctx.strokeStyle = '#f3dfbd';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 4.6, cy - 1.8);
    ctx.quadraticCurveTo(cx - 3.2, cy - 3.1, cx - 1.6, cy - 2.7);
    ctx.strokeStyle = 'rgba(255,245,220,0.42)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    return;
  }
  roundedPath(ctx, cx - 5.2, cy - 3.2, 10.4, 6.8, 3.2);
  fillStroke(ctx, linear(ctx, cx - 5, cy - 3.2, cx + 5, cy + 3.4, [[0, tint(base, 0.22)], [0.55, base], [1, palette.shoesDark]]), 2);
  ctx.beginPath();
  ctx.moveTo(cx - 4.5, cy + 1.8);
  ctx.quadraticCurveTo(cx, cy + 3.2, cx + 4.5, cy + 1.8);
  ctx.strokeStyle = '#f3dfbd';
  ctx.lineWidth = 1.15;
  ctx.stroke();
  strokeLine(ctx, cx - 2.1, cy - 1.3, cx + 2.1, cy - 1.3, 'rgba(255,245,220,0.4)', 1);
}

function drawLowerGarment(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const palette = spec.palette;
  if (spec.lower === 'skirt' || spec.lower === 'dress') {
    if (direction === 'left') {
      ctx.beginPath();
      ctx.moveTo(-7.6, -29.5);
      ctx.lineTo(8.4, -29.5);
      ctx.quadraticCurveTo(11, -22, 12.2, -16.2);
      ctx.quadraticCurveTo(0, -13, -12.4, -16.2);
      ctx.quadraticCurveTo(-10.2, -23, -7.6, -29.5);
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.moveTo(-10, -29.5);
      ctx.lineTo(10, -29.5);
      ctx.quadraticCurveTo(13.2, -22, 15.2, -16.2);
      ctx.quadraticCurveTo(0, -13, -15.2, -16.2);
      ctx.quadraticCurveTo(-13.2, -22, -10, -29.5);
      ctx.closePath();
    }
    fillStroke(ctx, linear(ctx, 0, -29, 0, -14, [[0, tint(palette.bottom, 0.2)], [0.55, palette.bottom], [1, palette.bottomDark]]), 2.2);
    ctx.beginPath();
    ctx.moveTo(-7.5, -25.5);
    ctx.quadraticCurveTo(-9, -20.5, -9.5, -16.8);
    ctx.moveTo(6.5, -25.5);
    ctx.quadraticCurveTo(8.2, -20.5, 8.8, -16.8);
    ctx.strokeStyle = 'rgba(255,250,235,0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    if (direction === 'left') {
      ctx.moveTo(-11.2, -17.3);
      ctx.quadraticCurveTo(0, -14.5, 10.8, -17.3);
    } else {
      ctx.moveTo(-13.8, -17.3);
      ctx.quadraticCurveTo(0, -14.5, 13.8, -17.3);
    }
    ctx.strokeStyle = palette.accentLight;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  if (spec.apron) {
    const apronFill = spec.lower === 'pants'
      ? linear(ctx, 0, -29, 0, -16, [[0, tint(palette.accent, 0.18)], [1, palette.accentDark]])
      : linear(ctx, 0, -29, 0, -15, [[0, palette.accentLight], [1, palette.accent]]);
    if (direction === 'left') {
      ctx.beginPath();
      ctx.moveTo(-4.8, -29.5);
      ctx.lineTo(7.4, -29.5);
      ctx.quadraticCurveTo(8.8, -22, 9, -17.2);
      ctx.quadraticCurveTo(0, -14.2, -8.2, -17.2);
      ctx.quadraticCurveTo(-7, -23, -4.8, -29.5);
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.moveTo(-7.2, -29.5);
      ctx.lineTo(7.2, -29.5);
      ctx.quadraticCurveTo(8.6, -22, 9.6, -17.2);
      ctx.quadraticCurveTo(0, -14.2, -9.6, -17.2);
      ctx.quadraticCurveTo(-8.6, -22, -7.2, -29.5);
      ctx.closePath();
    }
    fillStroke(ctx, apronFill, 1.9);
    roundedPath(ctx, direction === 'left' ? -1.8 : -4.2, -24, 7.2, 5.4, 2);
    fillStroke(ctx, 'rgba(255,250,235,0.28)', 1.1);
  }
}

function drawTorso(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const width = torsoWidth(spec);
  const palette = spec.palette;
  torsoPath(ctx, direction, width);
  const fill = direction === 'left'
    ? linear(ctx, -width * 0.55, -48, width * 0.5, -22, [[0, palette.topLight], [0.48, palette.top], [1, palette.topDark]])
    : linear(ctx, -width / 2, -50, width / 2, -21, [[0, palette.topLight], [0.5, palette.top], [1, palette.topDark]]);
  fillStroke(ctx, fill, 2.3);
  ctx.save();
  torsoPath(ctx, direction, width);
  ctx.clip();
  drawOutfitInterior(ctx, spec, direction);
  ctx.restore();
  torsoPath(ctx, direction, width);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.05;
  ctx.stroke();
}

function drawOutfitInterior(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const center = direction === 'left' ? -2.2 : 0;
  const panelFill = linear(ctx, center - 5, -48, center + 5, -22, [[0, tint(p.shirt, 0.12)], [0.6, p.shirt], [1, p.shirtDark]]);
  if (spec.outfit === 'jacket') {
    roundedPath(ctx, center - 4.6, -52, 9.2, 31, 3);
    fillStroke(ctx, panelFill, 1.5);
    ctx.beginPath();
    ctx.moveTo(center - 4.6, -49);
    ctx.quadraticCurveTo(center - 3.4, -36, center - 3.8, -22);
    ctx.moveTo(center + 4.6, -49);
    ctx.quadraticCurveTo(center + 3.4, -36, center + 3.8, -22);
    ctx.strokeStyle = p.topLight;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    strokeLine(ctx, center, -45, center, -24, p.shirtDark, 1);
  } else if (spec.outfit === 'vest') {
    roundedPath(ctx, center - 5, -52, 10, 31, 3);
    fillStroke(ctx, panelFill, 1.5);
    ctx.beginPath();
    ctx.moveTo(center - 5, -49);
    ctx.lineTo(center, -40);
    ctx.lineTo(center + 5, -49);
    ctx.strokeStyle = p.topLight;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    [-34, -28].forEach((y) => {
      ellipsePath(ctx, center + 2.2, y, 1.25, 1.25);
      fillStroke(ctx, p.accentLight, 0.9);
    });
  } else if (spec.outfit === 'labcoat') {
    roundedPath(ctx, center - 4.4, -52, 8.8, 30, 2.5);
    fillStroke(ctx, panelFill, 1.5);
    ctx.beginPath();
    ctx.moveTo(center, -48);
    ctx.lineTo(center - 2.2, -44);
    ctx.lineTo(center, -40.5);
    ctx.lineTo(center + 2.2, -44);
    ctx.closePath();
    fillStroke(ctx, p.accent, 1.2);
    ctx.beginPath();
    ctx.moveTo(center, -40);
    ctx.lineTo(center, -24);
    ctx.strokeStyle = p.accentDark;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (spec.outfit === 'cardigan') {
    roundedPath(ctx, center - 5.2, -52, 10.4, 31, 3);
    fillStroke(ctx, panelFill, 1.45);
    ctx.beginPath();
    ctx.moveTo(center - 5.2, -47);
    ctx.quadraticCurveTo(center - 6.4, -34, center - 5.6, -23);
    ctx.moveTo(center + 5.2, -47);
    ctx.quadraticCurveTo(center + 6.4, -34, center + 5.6, -23);
    ctx.strokeStyle = p.topLight;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    [-38, -32, -26].forEach((y) => {
      ellipsePath(ctx, center + 4.4, y, 1.2, 1.2);
      fillStroke(ctx, p.accent, 0.8);
    });
  } else if (spec.outfit === 'tee') {
    [-39, -33].forEach((y) => {
      ctx.fillStyle = p.shirt;
      ctx.fillRect(-26, y, 52, 3.2);
      ctx.fillStyle = 'rgba(255,250,235,0.2)';
      ctx.fillRect(-26, y, 52, 1);
    });
    strokeLine(ctx, -18, -24, 18, -24, p.topDark, 1.2);
  } else if (spec.outfit === 'overalls') {
    const bibWidth = direction === 'left' ? 11.5 : 14.5;
    roundedPath(ctx, center - bibWidth / 2, -39.5, bibWidth, 20, 3);
    fillStroke(ctx, linear(ctx, center - 6, -39, center + 6, -21, [[0, tint(p.bottom, 0.18)], [1, p.bottomDark]]), 1.7);
    roundedPath(ctx, center - 3.1, -31.5, 6.2, 6.2, 2);
    fillStroke(ctx, 'rgba(255,244,220,0.14)', 1);
    ctx.beginPath();
    ctx.moveTo(center - 6.5, -37.5);
    ctx.lineTo(center + 6.5, -37.5);
    ctx.strokeStyle = 'rgba(255,238,196,0.55)';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([1.8, 1.6]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (spec.outfit === 'uniform') {
    ctx.fillStyle = p.topDark;
    ctx.fillRect(center - 12, -36, 4, 14);
    ctx.fillRect(center + 8, -36, 4, 14);
    strokeLine(ctx, center, -50, center, -22, p.topLight, 1.1);
    ctx.beginPath();
    ctx.moveTo(center + 3.8, -39);
    ctx.lineTo(center + 7.4, -36.4);
    ctx.lineTo(center + 3.8, -33.8);
    ctx.strokeStyle = p.accentLight;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(center + 6, -40);
    ctx.lineTo(center + 9.6, -37.4);
    ctx.lineTo(center + 6, -34.8);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.fillStyle = p.bottomDark;
    ctx.fillRect(-16, -27.2, 32, 3.2);
    roundedPath(ctx, center - 2.6, -28, 5.2, 4.6, 1.2);
    fillStroke(ctx, p.accentLight, 1);
  } else if (spec.outfit === 'dress') {
    ctx.beginPath();
    ctx.moveTo(center - 5.4, -49);
    ctx.quadraticCurveTo(center, -42, center + 5.4, -49);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    [-42, -36, -30].forEach((y) => {
      ellipsePath(ctx, center, y, 1.15, 1.15);
      fillStroke(ctx, p.accentLight, 0.8);
    });
  } else if (spec.outfit === 'sweater') {
    [-6, -2, 2, 6].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(center + x - 1.4, -44);
      ctx.quadraticCurveTo(center + x + 1.8, -35, center + x - 1, -24);
      ctx.strokeStyle = 'rgba(255,248,226,0.3)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    });
    ctx.fillStyle = 'rgba(40,28,30,0.18)';
    ctx.fillRect(-20, -25.2, 40, 3.5);
  }
  ctx.fillStyle = linear(ctx, -14, -50, 14, -22, [[0, 'rgba(255,255,255,0.08)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(48,28,30,0.14)']]);
  ctx.fillRect(-22, -54, 44, 36);
}
function drawArm(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  rotation: number,
  spec: CharacterSpec,
  far: boolean
): void {
  const p = spec.palette;
  const sleeve = spec.sleeveColor;
  const sleeveLight = far ? tint(sleeve, 0.06) : tint(sleeve, 0.26);
  const sleeveMid = far ? tint(sleeve, -0.1) : sleeve;
  const sleeveDark = far ? tint(sleeve, -0.34) : tint(sleeve, -0.26);
  const skinLight = far ? p.skinShade : tint(p.skin, 0.12);
  const skinDark = far ? tint(p.skinShade, -0.14) : p.skinShade;
  const longSleeve = spec.sleeve === 'long';
  const sleeveEnd = longSleeve ? 15.6 : 7.6;

  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(rotation);
  if (far) ctx.globalAlpha = 0.97;

  if (!longSleeve) {
    roundedPath(ctx, -3.35, 5.2, 6.7, 14.4, 3.3);
    fillStroke(ctx, linear(ctx, -3.3, 6, 3.3, 19.4, [[0, skinLight], [1, skinDark]]), 1.95);
    strokeLine(ctx, -1.7, 9.2, 1.4, 9.2, 'rgba(255,244,224,0.34)', 1);
  }

  roundedPath(ctx, -4.25, -2.8, 8.5, sleeveEnd + 4.6, 4.1);
  fillStroke(ctx, linear(ctx, -4.2, -2, 4.2, sleeveEnd + 2, [[0, sleeveLight], [0.55, sleeveMid], [1, sleeveDark]]), 2.05);
  ctx.beginPath();
  ctx.moveTo(-2.5, 0.1);
  ctx.quadraticCurveTo(-0.9, -1.8, 1.5, -1.3);
  ctx.strokeStyle = 'rgba(255,250,235,0.34)';
  ctx.lineWidth = 1.15;
  ctx.stroke();

  if (longSleeve) {
    const cuff = spec.outfit === 'labcoat' ? p.top : p.shirt;
    roundedPath(ctx, -4.15, sleeveEnd - 2.9, 8.3, 4.3, 2.15);
    fillStroke(ctx, linear(ctx, -4.1, sleeveEnd - 3, 4.1, sleeveEnd + 1.4, [[0, tint(cuff, 0.14)], [1, tint(cuff, -0.2)]]), 1.6);
    strokeLine(ctx, -3.1, sleeveEnd - 0.7, 3.1, sleeveEnd - 0.7, 'rgba(58,41,44,0.26)', 0.9);
  }

  const handY = longSleeve ? 21.1 : 19.5;
  ellipsePath(ctx, 0.1, handY, 3.95, 4.25);
  fillStroke(ctx, linear(ctx, -3.7, handY - 4, 3.7, handY + 4, [[0, skinLight], [1, skinDark]]), 2);
  ellipsePath(ctx, far ? 2.7 : -2.7, handY - 0.5, 1.65, 2.15, far ? -0.32 : 0.32);
  fillStroke(ctx, skinLight, 1.45);
  strokeLine(ctx, -1.4, handY - 1.2, 1.2, handY - 1.2, 'rgba(255,246,228,0.42)', 1.05);
  ctx.restore();
}

function drawBugNet(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const reach = direction === 'up' ? 1.5 : 0;
  ctx.save();
  ctx.translate(reach, 0);
  ctx.beginPath();
  ctx.moveTo(7.2, -42.2);
  ctx.lineTo(16.4, -75.6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.1;
  ctx.stroke();
  ctx.strokeStyle = '#b9854d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8.6, -44.4);
  ctx.lineTo(16.6, -73.8);
  ctx.strokeStyle = 'rgba(255,236,190,0.5)';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(7.4, -46.6);
  ctx.lineTo(9.4, -52.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.save();
  ctx.translate(17, -78.4);
  ctx.rotate(0.34);
  ellipsePath(ctx, 0, 0, 7.4, 8.2);
  ctx.fillStyle = 'rgba(255,251,235,0.2)';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,250,235,0.62)';
  ctx.lineWidth = 0.82;
  for (let i = -9; i <= 9; i += 3.2) {
    ctx.beginPath();
    ctx.moveTo(-8.2, i);
    ctx.lineTo(8.2, i + 4.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8.2, i + 4.4);
    ctx.lineTo(8.2, i);
    ctx.stroke();
  }
  ctx.restore();
  ellipsePath(ctx, 0, 0, 7.4, 8.2);
  fillStroke(ctx, 'rgba(255,251,235,0.04)', 2.1);
  ctx.beginPath();
  ctx.ellipse(0, 0, 7.4, 8.2, 0, Math.PI * 1.03, Math.PI * 1.52);
  ctx.strokeStyle = 'rgba(255,251,235,0.78)';
  ctx.lineWidth = 1.35;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawBackpackBehind(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  if (direction === 'left') {
    roundedPath(ctx, 3.2, -47.2, 14.4, 22.6, 5.2);
    fillStroke(ctx, linear(ctx, 3.2, -47, 17.6, -25, [[0, p.bagLight], [0.55, p.bag], [1, p.bagDark]]), 2.15);
    roundedPath(ctx, 11.2, -37.4, 7.4, 10.2, 3.1);
    fillStroke(ctx, linear(ctx, 11, -37, 18.6, -27, [[0, p.bag], [1, p.bagDark]]), 1.65);
    strokeLine(ctx, 12.4, -34.6, 17.2, -34.6, p.bagLight, 1.1);
    roundedPath(ctx, 1.6, -51, 12.8, 6.4, 3.2);
    fillStroke(ctx, linear(ctx, 1.6, -51, 14.4, -44.6, [[0, CREAM], [0.55, '#e7cf9f'], [1, '#b9935d']]), 1.85);
    strokeLine(ctx, 5.4, -50.8, 5.4, -45, p.accent, 1.55);
    strokeLine(ctx, 10.9, -50.8, 10.9, -45, p.accent, 1.55);
    return;
  }
  roundedPath(ctx, -15.4, -48.4, 30.8, 23.4, 6);
  fillStroke(ctx, linear(ctx, -15, -48, 15, -25, [[0, p.bagLight], [0.55, p.bag], [1, p.bagDark]]), 2.2);
  [-1, 1].forEach((side) => {
    roundedPath(ctx, side > 0 ? 11.4 : -18.6, -39.2, 7.2, 11, 3);
    fillStroke(ctx, linear(ctx, side * 12, -39, side * 18.2, -28, [[0, p.bag], [1, p.bagDark]]), 1.7);
  });
  roundedPath(ctx, -12.8, -53.8, 25.6, 7.4, 3.5);
  fillStroke(ctx, linear(ctx, -12.8, -53.2, 12.8, -46.2, [[0, CREAM], [0.52, '#ecd6a9'], [1, '#bb965f']]), 2);
  [-7.4, 7.4].forEach((x) => {
    strokeLine(ctx, x, -53.4, x, -46.8, p.accent, 1.85);
    strokeLine(ctx, x + 1.15, -53, x + 1.15, -47.2, p.accentLight, 0.82);
  });
  ctx.beginPath();
  ctx.arc(0, -53.4, 4.6, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 1.7;
  ctx.stroke();
}

function drawBackpackOnBack(ctx: CanvasRenderingContext2D, spec: CharacterSpec): void {
  const p = spec.palette;
  [-8.6, 8.6].forEach((x) => {
    roundedPath(ctx, x - 2.35, -51.2, 4.7, 8.2, 2.2);
    fillStroke(ctx, linear(ctx, x - 2, -51, x + 2, -43, [[0, p.bagLight], [1, p.bag]]), 1.4);
  });
  roundedPath(ctx, -12.8, -47.2, 25.6, 24, 6.2);
  fillStroke(ctx, linear(ctx, -12.8, -47, 12.8, -23, [[0, p.bagLight], [0.48, p.bag], [1, p.bagDark]]), 2.3);
  ctx.beginPath();
  ctx.moveTo(-11.2, -44.6);
  ctx.quadraticCurveTo(0, -38.2, 11.2, -44.6);
  ctx.lineTo(11.2, -47.2);
  ctx.quadraticCurveTo(0, -49.2, -11.2, -47.2);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, -11, -48, 11, -40, [[0, tint(p.bag, 0.26)], [1, p.bagDark]]), 1.8);
  roundedPath(ctx, -7.8, -35.4, 15.6, 9.4, 3.4);
  fillStroke(ctx, linear(ctx, -7.8, -35, 7.8, -26, [[0, p.bag], [1, p.bagDark]]), 1.8);
  strokeLine(ctx, -5.2, -34.2, 5.2, -34.2, 'rgba(255,244,214,0.55)', 1.05);
  roundedPath(ctx, -2.1, -43.5, 4.2, 4.8, 1.4);
  fillStroke(ctx, linear(ctx, -2, -43, 2, -39, [[0, '#ffe6a1'], [1, '#c89a48']]), 1.15, '#5d4634');
  roundedPath(ctx, -11.8, -53.3, 23.6, 7, 3.4);
  fillStroke(ctx, linear(ctx, -11.8, -53, 11.8, -45.4, [[0, CREAM], [0.55, '#e8d1a2'], [1, '#b7905c']]), 2.05);
  [-6.8, 6.8].forEach((x) => {
    strokeLine(ctx, x, -53, x, -46.4, p.accent, 1.85);
    strokeLine(ctx, x + 1.1, -52.6, x + 1.1, -46.8, p.accentLight, 0.82);
  });
  ctx.beginPath();
  ctx.arc(0, -53.2, 4.3, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9.8, -39.4);
  ctx.quadraticCurveTo(0, -34.2, 9.8, -39.4);
  ctx.strokeStyle = 'rgba(255,240,206,0.34)';
  ctx.lineWidth = 0.9;
  ctx.setLineDash([1.7, 1.7]);
  ctx.stroke();
  ctx.setLineDash([]);
  strokeLine(ctx, -10.2, -31.5, -10.2, -27, 'rgba(255,240,214,0.25)', 1.1);
  strokeLine(ctx, 10.2, -31.5, 10.2, -27, 'rgba(60,36,34,0.25)', 1.2);
}

function drawOutfitFront(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const back = direction === 'up';
  const center = direction === 'left' ? -2.2 : 0;
  const half = torsoWidth(spec) / 2;

  ctx.beginPath();
  ctx.moveTo(-half + 4.4, -22.5);
  ctx.quadraticCurveTo(0, -20.8, half - 4.4, -22.5);
  ctx.strokeStyle = 'rgba(51,31,34,0.25)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (back) {
    strokeLine(ctx, 0, -47.6, 0, -22.4, 'rgba(52,32,34,0.22)', 1.15);
    ctx.beginPath();
    ctx.moveTo(-half + 4.8, -46.2);
    ctx.quadraticCurveTo(-half + 6.4, -35, -half + 5.4, -25.6);
    ctx.moveTo(half - 4.8, -46.2);
    ctx.quadraticCurveTo(half - 6.4, -35, half - 5.4, -25.6);
    ctx.strokeStyle = 'rgba(255,250,235,0.14)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    if (spec.outfit === 'uniform') {
      ctx.fillStyle = p.bottomDark;
      ctx.fillRect(-half + 3.4, -28.4, half * 2 - 6.8, 3.4);
      roundedPath(ctx, -2.4, -28.9, 4.8, 4.4, 1.2);
      fillStroke(ctx, p.accentLight, 1);
    } else if (spec.outfit === 'jacket' || spec.outfit === 'labcoat') {
      ctx.beginPath();
      ctx.moveTo(-9, -50.2);
      ctx.quadraticCurveTo(0, -45.4, 9, -50.2);
      ctx.strokeStyle = p.topLight;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  if (spec.apron && !back) {
    const bibWidth = direction === 'left' ? 11.4 : 14.2;
    const bibFill = linear(ctx, center - 7, -45, center + 7, -28, [[0, tint(p.accent, 0.26)], [0.55, p.accent], [1, p.accentDark]]);
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(center + side * (bibWidth / 2 - 0.8), -42.4);
      ctx.quadraticCurveTo(center + side * (bibWidth / 2 + 1.4), -47.4, center + side * 8.4, -50.4);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.1;
      ctx.stroke();
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2.1;
      ctx.stroke();
    });
    roundedPath(ctx, center - bibWidth / 2, -44.2, bibWidth, 16.4, 3.1);
    fillStroke(ctx, bibFill, 1.85);
    ctx.beginPath();
    ctx.moveTo(center - bibWidth / 2 + 1.4, -42.2);
    ctx.quadraticCurveTo(center, -40.6, center + bibWidth / 2 - 1.4, -42.2);
    ctx.strokeStyle = 'rgba(255,250,236,0.5)';
    ctx.lineWidth = 1.05;
    ctx.stroke();
    roundedPath(ctx, center - 4, -38.2, 8, 6.2, 2);
    fillStroke(ctx, 'rgba(255,250,235,0.16)', 1.05, 'rgba(74,49,44,0.6)');
    if (spec.apron) {
      ctx.beginPath();
      ctx.moveTo(half - 3.2, -27.4);
      ctx.quadraticCurveTo(half + 2.8, -31.4, half + 4.4, -27.2);
      ctx.quadraticCurveTo(half + 2.6, -24.2, half - 3.2, -27.4);
      ctx.closePath();
      fillStroke(ctx, linear(ctx, half - 3, -30, half + 4, -25, [[0, tint(p.accent, 0.2)], [1, p.accentDark]]), 1.35);
      strokeLine(ctx, half - 1.6, -26.4, half + 2.4, -22.6, p.accent, 1.5);
      strokeLine(ctx, half + 0.8, -27, half + 4.6, -23.8, p.accent, 1.35);
    }
  }

  if (!back) {
    const collarOutfits: OutfitStyle[] = ['jacket', 'labcoat', 'cardigan', 'vest', 'sweater'];
    if (collarOutfits.includes(spec.outfit)) {
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(center + side * 5.2, -50.5);
        ctx.lineTo(center + side * 9.2, -47.8);
        ctx.lineTo(center + side * 5.1, -44.6);
        ctx.closePath();
        fillStroke(ctx, linear(ctx, center + side * 5, -50, center + side * 9, -45, [[0, tint(p.top, 0.28)], [1, p.topDark]]), 1.35);
      });
    }

    if (spec.outfit === 'jacket') {
      strokeLine(ctx, center, -43.6, center, -24.4, p.shirtDark, 1.1);
      ctx.fillStyle = '#e7d29a';
      for (let y = -41; y <= -26; y += 3.6) ctx.fillRect(center - 0.9, y, 1.8, 1.5);
      roundedPath(ctx, center - 1.35, -41.8, 2.7, 4.6, 1.2);
      fillStroke(ctx, linear(ctx, center - 1.3, -41.5, center + 1.3, -37.4, [[0, '#ffe8a8'], [1, '#c79a4c']]), 0.95, '#5a4436');
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(center + side * 6.8, -30.2);
        ctx.lineTo(center + side * 10.6, -28);
        ctx.strokeStyle = p.topLight;
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(center + side * 6.8, -28.1);
        ctx.lineTo(center + side * 10.6, -25.9);
        ctx.strokeStyle = 'rgba(48,28,32,0.26)';
        ctx.lineWidth = 1.05;
        ctx.stroke();
      });
      ctx.fillStyle = p.topDark;
      ctx.fillRect(-half + 3.4, -24.7, half * 2 - 6.8, 3.2);
      ctx.fillStyle = 'rgba(255,250,235,0.16)';
      ctx.fillRect(-half + 3.4, -24.7, half * 2 - 6.8, 1);
    } else if (spec.outfit === 'vest') {
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(center + side * 7.6, -49);
        ctx.quadraticCurveTo(center + side * 10.2, -39, center + side * (half - 3.2), -27.4);
        ctx.strokeStyle = p.topLight;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(center + side * 6.2, -49.6);
        ctx.quadraticCurveTo(center + side * 8.8, -39, center + side * (half - 4.7), -27.8);
        ctx.strokeStyle = 'rgba(48,28,32,0.26)';
        ctx.lineWidth = 1.05;
        ctx.stroke();
      });
      ctx.fillStyle = p.topDark;
      ctx.fillRect(-half + 3.6, -24.6, half * 2 - 7.2, 3.1);
      ctx.fillStyle = 'rgba(255,250,235,0.16)';
      ctx.fillRect(-half + 3.6, -24.6, half * 2 - 7.2, 0.95);
    } else if (spec.outfit === 'labcoat') {
      ctx.beginPath();
      ctx.moveTo(center - 4.2, -47.4);
      ctx.lineTo(center - 6.6, -43.8);
      ctx.lineTo(center - 4.2, -41);
      ctx.moveTo(center + 4.2, -47.4);
      ctx.lineTo(center + 6.6, -43.8);
      ctx.lineTo(center + 4.2, -41);
      ctx.strokeStyle = p.topDark;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      [-1, 1].forEach((side) => {
        roundedPath(ctx, center + side * 8.6 - 3.4, -31.2, 6.8, 6.8, 1.5);
        fillStroke(ctx, linear(ctx, center + side * 6, -31, center + side * 11, -25, [[0, tint(p.top, 0.2)], [1, p.shirtDark]]), 1.35);
        strokeLine(ctx, center + side * 8.6 - 2.5, -30.2, center + side * 8.6 + 2.5, -30.2, 'rgba(255,250,235,0.45)', 0.9);
      });
      ctx.fillStyle = p.accent;
      ctx.fillRect(center + 4.4, -42.2, 2.2, 7.4);
      ctx.fillStyle = p.accentLight;
      ctx.fillRect(center + 4.6, -42, 0.8, 6.8);
      ctx.fillStyle = '#e7d29a';
      ctx.fillRect(center + 4.2, -42.8, 2.6, 1.4);
    } else if (spec.outfit === 'cardigan') {
      [-1, 1].forEach((side) => {
        for (let y = -43; y <= -25; y += 1.75) {
          strokeLine(ctx, center + side * 5.6, y, center + side * 5.6, y + 0.85, p.accentLight, 0.95);
        }
      });
      ctx.fillStyle = p.topDark;
      ctx.fillRect(-half + 3.8, -24.5, half * 2 - 7.6, 3.1);
      ctx.fillStyle = 'rgba(255,250,235,0.16)';
      ctx.fillRect(-half + 3.8, -24.5, half * 2 - 7.6, 0.95);
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(center + side * 7.4, -29.2);
        ctx.quadraticCurveTo(center + side * 9.2, -27.4, center + side * 8.2, -25.6);
        ctx.strokeStyle = p.topLight;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      });
    } else if (spec.outfit === 'tee') {
      ctx.beginPath();
      ctx.moveTo(center - 4.8, -50.4);
      ctx.quadraticCurveTo(center, -45.8, center + 4.8, -50.4);
      ctx.strokeStyle = INK_SOFT;
      ctx.lineWidth = 1.45;
      ctx.stroke();
      ctx.fillStyle = p.topDark;
      ctx.fillRect(-half + 4.4, -24.4, half * 2 - 8.8, 2.8);
    } else if (spec.outfit === 'overalls') {
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(center + side * 6.2, -38.6);
        ctx.quadraticCurveTo(center + side * 7.4, -45, center + side * 8.6, -50.6);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.7;
        ctx.stroke();
        ctx.strokeStyle = p.bottom;
        ctx.lineWidth = 2.9;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,246,220,0.32)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ellipsePath(ctx, center + side * 6.2, -38.4, 1.75, 1.75);
        fillStroke(ctx, linear(ctx, center + side * 6.2 - 1.5, -40, center + side * 6.2 + 1.5, -36.8, [[0, '#ffe7a3'], [1, '#c29145']]), 1, '#5c4737');
      });
      ctx.beginPath();
      ctx.moveTo(center - 7.1, -30.4);
      ctx.lineTo(center + 7.1, -30.4);
      ctx.strokeStyle = 'rgba(255,243,211,0.42)';
      ctx.lineWidth = 1;
      ctx.setLineDash([1.8, 1.6]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (spec.outfit === 'uniform') {
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(center + side * 1.6, -51);
        ctx.lineTo(center + side * 10.6, -49.2);
        ctx.lineTo(center + side * 7.4, -43.4);
        ctx.lineTo(center + side * 1.8, -45.4);
        ctx.closePath();
        fillStroke(ctx, linear(ctx, center, -51, center + side * 10, -44, [[0, tint(p.top, 0.26)], [1, p.topDark]]), 1.5);
        ctx.beginPath();
        ctx.moveTo(center + side * 9.2, -48.2);
        ctx.lineTo(center + side * 6.8, -44.2);
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        roundedPath(ctx, side > 0 ? half - 7.4 : -half + 1.6, -50.2, 5.8, 2.9, 1.3);
        fillStroke(ctx, p.accent, 1.05);
      });
      ctx.fillStyle = p.bottomDark;
      ctx.fillRect(-half + 3.2, -29, half * 2 - 6.4, 4);
      ctx.fillStyle = 'rgba(255,250,235,0.18)';
      ctx.fillRect(-half + 3.2, -29, half * 2 - 6.4, 1.05);
      roundedPath(ctx, center - 3.1, -29.7, 6.2, 5.4, 1.5);
      fillStroke(ctx, linear(ctx, center - 3, -30, center + 3, -25, [[0, '#ffe9a7'], [0.55, '#d5ab5b'], [1, '#9f7937']]), 1.2, '#584435');
      ctx.beginPath();
      ctx.moveTo(center, -28.7);
      ctx.lineTo(center + 1.8, -27);
      ctx.lineTo(center, -25.3);
      ctx.lineTo(center - 1.8, -27);
      ctx.closePath();
      fillStroke(ctx, p.accent, 0.75, '#584435');
    } else if (spec.outfit === 'dress') {
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(center, -46.4);
        ctx.bezierCurveTo(center + side * 2.8, -50.4, center + side * 7.4, -49.8, center + side * 6.8, -46.2);
        ctx.bezierCurveTo(center + side * 6, -43.2, center + side * 2.4, -43.8, center, -46.4);
        ctx.closePath();
        fillStroke(ctx, linear(ctx, center, -50, center + side * 7, -43, [[0, p.accentLight], [1, p.accent]]), 1.45);
      });
      ellipsePath(ctx, center, -46.4, 1.7, 1.7);
      fillStroke(ctx, p.accentLight, 1.05);
      ctx.beginPath();
      ctx.moveTo(center - 0.8, -45.6);
      ctx.quadraticCurveTo(center - 2.8, -40.4, center - 4, -37.4);
      ctx.moveTo(center + 0.8, -45.6);
      ctx.quadraticCurveTo(center + 2.8, -40.4, center + 4, -37.4);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = p.accentDark;
      ctx.fillRect(-half + 4.6, -31, half * 2 - 9.2, 2.4);
      ctx.fillStyle = 'rgba(255,250,235,0.22)';
      ctx.fillRect(-half + 4.6, -31, half * 2 - 9.2, 0.8);
    } else if (spec.outfit === 'sweater') {
      roundedPath(ctx, center - 6.4, -53.6, 12.8, 6.6, 3.1);
      fillStroke(ctx, linear(ctx, center - 6, -53, center + 6, -47, [[0, p.topLight], [0.55, p.top], [1, p.topDark]]), 2);
      [-3.4, 0, 3.4].forEach((offset) => {
        strokeLine(ctx, center + offset, -52.8, center + offset, -48.2, 'rgba(58,36,38,0.24)', 0.95);
      });
      ctx.fillStyle = p.topDark;
      ctx.fillRect(-half + 3.8, -24.5, half * 2 - 7.6, 3.3);
      for (let x = -half + 5.2; x <= half - 5.2; x += 2.4) {
        strokeLine(ctx, x, -24.2, x, -21.7, 'rgba(255,250,235,0.18)', 0.85);
      }
    }
  }

  if (spec.scarf) {
    const wrapFill = linear(ctx, center - 10, -52, center + 10, -45, [[0, p.accentLight], [0.5, p.accent], [1, p.accentDark]]);
    if (!back) {
      const tailX = direction === 'left' ? center - 5.4 : center + 6.6;
      ctx.beginPath();
      ctx.moveTo(tailX - 2.5, -48);
      ctx.quadraticCurveTo(tailX - 0.8, -41, tailX - 2.2, -35.6);
      ctx.lineTo(tailX + 1.4, -35.4);
      ctx.quadraticCurveTo(tailX + 1.8, -41.2, tailX + 2.5, -48);
      ctx.closePath();
      fillStroke(ctx, linear(ctx, tailX - 2, -48, tailX + 2, -35, [[0, p.accent], [1, p.accentDark]]), 1.75);
      ctx.beginPath();
      ctx.moveTo(tailX - 2.4, -47.2);
      ctx.quadraticCurveTo(tailX, -45.4, tailX + 2.5, -47.2);
      ctx.strokeStyle = p.accentLight;
      ctx.lineWidth = 1.15;
      ctx.stroke();
      [-1.4, 0.1, 1.6].forEach((offset) => {
        strokeLine(ctx, tailX + offset - 0.4, -36.2, tailX + offset, -33.4, p.accentDark, 1.05);
      });
    } else {
      [-4.4, 3.8].forEach((x, index) => {
        roundedPath(ctx, x - 2.2, -49, 4.4, 11 + index * 1.4, 2);
        fillStroke(ctx, linear(ctx, x - 2, -49, x + 2, -37, [[0, p.accent], [1, p.accentDark]]), 1.55);
      });
    }
    roundedPath(ctx, center - 9.8, -53, 19.6, 6.6, 3.2);
    fillStroke(ctx, wrapFill, 2);
    ctx.beginPath();
    ctx.moveTo(center - 7.6, -51.2);
    ctx.quadraticCurveTo(center, -49, center + 7.6, -51.2);
    ctx.strokeStyle = 'rgba(255,248,224,0.42)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    [-4.4, 0, 4.4].forEach((offset) => {
      strokeLine(ctx, center + offset, -52.2, center + offset, -47, 'rgba(58,36,38,0.2)', 1);
    });
  }
}

function drawBagFront(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  if (spec.bagStyle !== 'satchel') return;
  const p = spec.palette;
  const leftView = direction === 'left';
  const back = direction === 'up';
  ctx.save();
  ctx.beginPath();
  if (leftView) {
    ctx.moveTo(-8.6, -49.2);
    ctx.quadraticCurveTo(-1.6, -39, 9.4, -30.8);
  } else if (back) {
    ctx.moveTo(-8.8, -49.4);
    ctx.quadraticCurveTo(-1, -39, 11.2, -31.6);
  } else {
    ctx.moveTo(-9.2, -49.4);
    ctx.quadraticCurveTo(0.4, -38.6, 11, -30.2);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 2.65;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,218,0.4)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  const bx = leftView ? 10.2 : 10.6;
  const by = leftView ? -33.8 : -35;
  const bw = leftView ? 9.8 : 10.8;
  const bh = leftView ? 12.4 : 12.8;
  roundedPath(ctx, bx, by, bw, bh, 3.5);
  fillStroke(ctx, linear(ctx, bx, by, bx + bw, by + bh, [[0, p.bagLight], [0.5, p.bag], [1, p.bagDark]]), 2.1);
  ctx.beginPath();
  ctx.moveTo(bx + 0.7, by + 1.2);
  ctx.lineTo(bx + bw - 0.7, by + 1.2);
  ctx.quadraticCurveTo(bx + bw - 1.5, by + 6.8, bx + bw / 2, by + 7);
  ctx.quadraticCurveTo(bx + 1.5, by + 6.8, bx + 0.7, by + 2.6);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, bx, by + 1, bx + bw, by + 7, [[0, tint(p.bag, 0.28)], [1, p.bag]]), 1.6);
  roundedPath(ctx, bx + bw / 2 - 1.7, by + 5.1, 3.4, 3.7, 1.1);
  fillStroke(ctx, linear(ctx, bx + bw / 2 - 1.7, by + 5, bx + bw / 2 + 1.7, by + 8.8, [[0, '#ffe9a6'], [1, '#c69a4a']]), 1, '#5e4838');
  strokeLine(ctx, bx + 1.8, by + 2.8, bx + 1.8, by + bh - 2.8, 'rgba(255,246,218,0.3)', 1.1);
  ctx.restore();
}

function drawClipboard(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const leftView = direction === 'left';
  const cx = leftView ? -10.4 : -9.4;
  const cy = leftView ? -32.6 : -32.8;
  const angle = leftView ? 0.11 : -0.06;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  roundedPath(ctx, -5.4, -7.4, 12.2, 16.6, 2.4);
  fillStroke(ctx, linear(ctx, -5, -7, 7, 9, [[0, '#c99a62'], [0.55, '#ad7a47'], [1, '#835a36']]), 2);
  roundedPath(ctx, -3.9, -5.2, 10.2, 12.8, 1.2);
  fillStroke(ctx, linear(ctx, -4, -5, 6, 8, [[0, '#fff9e8'], [1, '#ead9b7']]), 1.1, INK_SOFT);
  [-2, -0.2, 1.6, 3.4].forEach((y, index) => {
    strokeLine(ctx, -2.2, y, 4.6 - (index === 3 ? 2.2 : 0), y, index === 0 ? '#6d8da0' : 'rgba(94,75,66,0.55)', index === 0 ? 1.25 : 0.95);
  });
  roundedPath(ctx, -2.4, -9.4, 6.8, 4.4, 1.8);
  fillStroke(ctx, linear(ctx, -2.4, -9, 4.4, -5, [[0, '#f2dfae'], [0.55, '#c6a66e'], [1, '#8f7449']]), 1.5);
  ellipsePath(ctx, 1, -7.5, 1.3, 1.3);
  fillStroke(ctx, '#71624f', 0.9);
  ctx.beginPath();
  ctx.moveTo(7.4, -4.8);
  ctx.lineTo(8.6, 3.6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = '#e8b84e';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}
function headRadius(spec: CharacterSpec): number {
  if (spec.build === 'broad') return 13.4;
  if (spec.build === 'adult') return 12.6;
  return 13.2;
}

function drawFaceEye(ctx: CanvasRenderingContext2D, spec: CharacterSpec, x: number, y: number, profile: boolean): void {
  const p = spec.palette;
  const narrow = spec.expression === 'narrow';
  const height = narrow ? 2.55 : 3.4;
  const width = profile ? (narrow ? 2.35 : 2.7) : (narrow ? 2.65 : 2.95);
  ellipsePath(ctx, x, y, width, height);
  fillStroke(ctx, linear(ctx, x, y - height, x, y + height, [[0, '#fffdf4'], [1, '#e8dfce']]), 1.5, INK);
  ellipsePath(ctx, x - (profile ? 0.25 : 0.1), y + 0.15, profile ? 1.95 : 2.2, narrow ? 1.95 : 2.7);
  ctx.fillStyle = linear(ctx, x, y - 2.3, x, y + 2.8, [[0, tint(p.eye, 0.16)], [0.55, p.eye], [1, tint(p.eye, -0.4)]]);
  ctx.fill();
  ellipsePath(ctx, x - (profile ? 0.25 : 0.1), y + 0.1, narrow ? 1.05 : 1.15, narrow ? 1.15 : 1.6);
  ctx.fillStyle = '#2c2024';
  ctx.fill();
  ellipsePath(ctx, x - 0.75, y - 0.85, narrow ? 0.65 : 0.92, narrow ? 0.65 : 1.05);
  ctx.fillStyle = 'rgba(255,253,244,0.96)';
  ctx.fill();
  ellipsePath(ctx, x + 0.78, y + 1.15, 0.42, 0.48);
  ctx.fillStyle = 'rgba(255,253,244,0.7)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - width - 0.3, y - height + 0.35);
  ctx.quadraticCurveTo(x, y - height - (narrow ? 0.2 : 0.85), x + width + 0.3, y - height + 0.35);
  ctx.strokeStyle = INK;
  ctx.lineWidth = narrow ? 2.05 : 1.75;
  ctx.stroke();
  if (narrow) {
    strokeLine(ctx, x - width + 0.2, y - 0.3, x + width - 0.2, y - 0.3, 'rgba(58,41,44,0.42)', 1.05);
  }
  if (spec.expression === 'stern') {
    ctx.beginPath();
    ctx.moveTo(x - width * 0.7, y + height - 0.15);
    ctx.quadraticCurveTo(x, y + height + 0.45, x + width * 0.7, y + height - 0.15);
    ctx.strokeStyle = 'rgba(58,41,44,0.42)';
    ctx.lineWidth = 1.05;
    ctx.stroke();
  }
}

function drawBrows(ctx: CanvasRenderingContext2D, spec: CharacterSpec, profile: boolean): void {
  const p = spec.palette;
  const expression = spec.expression;
  const strong = expression === 'stern' || expression === 'narrow' || expression === 'grin';
  ctx.strokeStyle = p.hairDark;
  ctx.lineWidth = strong ? 2.05 : 1.7;
  ctx.lineCap = 'round';
  if (profile) {
    const arch = expression === 'stern' ? -67.4 : expression === 'narrow' ? -66.8 : -67.3;
    ctx.beginPath();
    ctx.moveTo(-3.6, -66.8);
    ctx.quadraticCurveTo(-6.4, arch, -9.4, -66.5);
    ctx.stroke();
    return;
  }
  const tilt = expression === 'stern' ? 1.05 : expression === 'narrow' ? 0.65 : 0;
  [-1, 1].forEach((side) => {
    const innerX = side * 3;
    const outerX = side * 8.1;
    const innerY = -65.9 + tilt;
    const outerY = -66.6 - tilt * 0.4;
    ctx.beginPath();
    ctx.moveTo(innerX, innerY);
    ctx.quadraticCurveTo(side * 5.5, -67.15 - tilt * 0.15, outerX, outerY);
    ctx.stroke();
  });
}

function drawMouth(ctx: CanvasRenderingContext2D, spec: CharacterSpec, profile: boolean): void {
  const expression = spec.expression;
  const center = profile ? -9.7 : 0;
  const y = -54.8;
  if (expression === 'grin') {
    ctx.beginPath();
    if (profile) {
      ctx.moveTo(-6.6, y - 1.4);
      ctx.quadraticCurveTo(-8.2, y + 2.6, -11.6, y + 1.4);
      ctx.quadraticCurveTo(-12.8, y - 0.6, -12, y - 1.8);
      ctx.quadraticCurveTo(-9.4, y - 2.3, -6.6, y - 1.4);
    } else {
      ctx.moveTo(-4.1, y - 1.5);
      ctx.quadraticCurveTo(0, y - 0.8, 4.1, y - 1.5);
      ctx.quadraticCurveTo(3.6, y + 3.2, 0, y + 3.2);
      ctx.quadraticCurveTo(-3.6, y + 3.2, -4.1, y - 1.5);
    }
    ctx.closePath();
    fillStroke(ctx, linear(ctx, 0, y - 1.6, 0, y + 3.2, [[0, '#8a4045'], [1, '#6c3038']]), 1.55);
    ctx.save();
    ctx.beginPath();
    if (profile) {
      ctx.moveTo(-6.6, y - 1.4);
      ctx.quadraticCurveTo(-8.2, y + 2.6, -11.6, y + 1.4);
      ctx.quadraticCurveTo(-12.8, y - 0.6, -12, y - 1.8);
      ctx.quadraticCurveTo(-9.4, y - 2.3, -6.6, y - 1.4);
    } else {
      ctx.moveTo(-4.1, y - 1.5);
      ctx.quadraticCurveTo(0, y - 0.8, 4.1, y - 1.5);
      ctx.quadraticCurveTo(3.6, y + 3.2, 0, y + 3.2);
      ctx.quadraticCurveTo(-3.6, y + 3.2, -4.1, y - 1.5);
    }
    ctx.closePath();
    ctx.clip();
    ellipsePath(ctx, center, y + 2.5, 2.5, 1.4);
    ctx.fillStyle = '#dc7b7d';
    ctx.fill();
    roundedPath(ctx, center - 3.4, y - 2, 6.8, 1.85, 0.8);
    ctx.fillStyle = '#fff7e6';
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.65;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (profile) {
    if (expression === 'smile') {
      ctx.moveTo(-7, y - 0.6);
      ctx.quadraticCurveTo(-9.2, y + 1.4, -11.8, y - 0.3);
    } else if (expression === 'calm') {
      ctx.moveTo(-8.2, y - 0.1);
      ctx.quadraticCurveTo(-9.8, y + 0.7, -11.4, y - 0.1);
    } else if (expression === 'stern') {
      ctx.moveTo(-8, y + 0.4);
      ctx.quadraticCurveTo(-9.8, y - 0.6, -11.4, y + 0.3);
    } else {
      ctx.moveTo(-7.4, y - 0.2);
      ctx.quadraticCurveTo(-9.6, y + 1.2, -12.2, y - 0.1);
    }
  } else if (expression === 'smile') {
    ctx.moveTo(-3.2, y - 0.6);
    ctx.quadraticCurveTo(0, y + 1.6, 3.2, y - 0.6);
  } else if (expression === 'calm') {
    ctx.moveTo(-2.4, y - 0.2);
    ctx.quadraticCurveTo(0, y + 0.6, 2.4, y - 0.2);
  } else if (expression === 'stern') {
    ctx.moveTo(-2.9, y + 0.4);
    ctx.quadraticCurveTo(0, y - 0.7, 2.9, y + 0.4);
  } else {
    ctx.moveTo(-2.6, y - 0.1);
    ctx.quadraticCurveTo(0.4, y + 1.4, 3.4, y - 0.2);
  }
  ctx.stroke();
  if (expression === 'smile' && !profile) {
    strokeLine(ctx, -3.8, y - 1.2, -3, y - 0.4, INK, 1.2);
    strokeLine(ctx, 3.8, y - 1.2, 3, y - 0.4, INK, 1.2);
  }
}

function drawCheekDetails(ctx: CanvasRenderingContext2D, spec: CharacterSpec, profile: boolean): void {
  const positions: Array<[number, number]> = profile ? [[-9.7, -56.8]] : [[-8.6, -56.9], [8.6, -56.9]];
  positions.forEach(([x, y]) => {
    ellipsePath(ctx, x, y, 2.7, 1.55);
    ctx.fillStyle = 'rgba(232,112,98,0.3)';
    ctx.fill();
    if (!profile) {
      ellipsePath(ctx, x - 0.6, y - 0.4, 1.5, 0.65);
      ctx.fillStyle = 'rgba(255,226,204,0.32)';
      ctx.fill();
    }
  });
  if (spec.freckles) {
    const freckles: Array<[number, number]> = profile
      ? [[-8.4, -57.9], [-9.6, -57.5], [-10.6, -57.9]]
      : [[-7.3, -57.9], [-8.6, -57.5], [-9.6, -58], [7.3, -57.9], [8.6, -57.5], [9.6, -58]];
    freckles.forEach(([x, y]) => {
      ellipsePath(ctx, x, y, 0.46, 0.42);
      ctx.fillStyle = 'rgba(128,76,52,0.6)';
      ctx.fill();
    });
  }
}

function drawMustache(ctx: CanvasRenderingContext2D, spec: CharacterSpec, profile: boolean): void {
  const p = spec.palette;
  if (profile) {
    ctx.beginPath();
    ctx.moveTo(-12.4, -57.7);
    ctx.bezierCurveTo(-11, -58.6, -9.2, -58.3, -8.8, -57.4);
    ctx.quadraticCurveTo(-9.4, -56.9, -10.1, -57.3);
    ctx.quadraticCurveTo(-11.2, -57.2, -12.4, -57.7);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -12.4, -58, -8.8, -57, [[0, p.hairLight], [0.5, p.hair], [1, p.hairDark]]), 1.2);
    return;
  }
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(side * 0.4, -58.2);
    ctx.bezierCurveTo(side * 2.2, -59.2, side * 5.2, -58.8, side * 5.9, -56.9);
    ctx.quadraticCurveTo(side * 5.2, -56.1, side * 4.4, -57.2);
    ctx.quadraticCurveTo(side * 2.2, -56.6, side * 0.4, -56.6);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -5, -59, 5, -56.5, [[0, p.hairLight], [0.45, p.hair], [1, p.hairDark]]), 1.25);
    ctx.beginPath();
    ctx.moveTo(side * 2.1, -58.3);
    ctx.quadraticCurveTo(side * 3.8, -58.4, side * 4.9, -57.5);
    ctx.strokeStyle = 'rgba(255,244,220,0.34)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
  });
}

function drawGlasses(ctx: CanvasRenderingContext2D, spec: CharacterSpec, profile: boolean): void {
  const frame = '#594737';
  ctx.save();
  if (profile) {
    ellipsePath(ctx, -6, -61.6, 4.3, 4.55);
    ctx.fillStyle = 'rgba(255,253,240,0.16)';
    ctx.fill();
    ctx.strokeStyle = frame;
    ctx.lineWidth = 1.65;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8.4, -59.8);
    ctx.lineTo(-6.2, -64);
    ctx.strokeStyle = 'rgba(255,255,248,0.68)';
    ctx.lineWidth = 0.88;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1.75, -61.8);
    ctx.lineTo(9.7, -61);
    ctx.strokeStyle = frame;
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.restore();
    return;
  }
  [-1, 1].forEach((side) => {
    const ex = side * 5.65;
    const ey = -61.6;
    ellipsePath(ctx, ex, ey, 4.35, 4.55);
    ctx.fillStyle = 'rgba(255,253,240,0.16)';
    ctx.fill();
    ctx.strokeStyle = frame;
    ctx.lineWidth = 1.65;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex - 2.8, ey + 1.8);
    ctx.lineTo(ex - 0.6, ey - 2.4);
    ctx.strokeStyle = 'rgba(255,255,248,0.68)';
    ctx.lineWidth = 0.88;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex + side * 4.25, ey - 0.4);
    ctx.lineTo(side * (headRadius(spec) + 0.2), ey + 0.9);
    ctx.strokeStyle = frame;
    ctx.lineWidth = 1.35;
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.moveTo(-1.4, -62);
  ctx.quadraticCurveTo(0, -62.9, 1.4, -62);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.2);
  for (let i = 0; i < 5; i += 1) {
    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
    ellipsePath(ctx, Math.cos(angle) * 2.6, Math.sin(angle) * 2.6, 2.2, 1.75, angle);
    fillStroke(ctx, linear(ctx, -2, -2, 2, 2, [[0, '#fff6e4'], [1, '#f3c3b2']]), 1.1, INK_SOFT);
  }
  ellipsePath(ctx, 0, 0, 1.85, 1.85);
  fillStroke(ctx, linear(ctx, -1, -1, 1, 1, [[0, '#ffe694'], [1, '#e6ae4e']]), 1.05, INK_SOFT);
  ctx.restore();
}

function drawPencil(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  if (!spec.pencil) return;
  const left = direction === 'left';
  ctx.save();
  ctx.translate(left ? 8.2 : 12, -70.6);
  ctx.rotate(left ? 0.16 : 0.22);
  roundedPath(ctx, -1.35, 0, 2.7, 12.4, 0.8);
  fillStroke(ctx, linear(ctx, -1.3, 0, 1.3, 12, [[0, '#ffd768'], [0.5, '#eab84a'], [1, '#c49133']]), 1.15);
  roundedPath(ctx, -1.35, -2.4, 2.7, 2.7, 0.8);
  fillStroke(ctx, '#e77982', 1.1);
  ctx.beginPath();
  ctx.moveTo(-1.2, 12.2);
  ctx.lineTo(0, 15.2);
  ctx.lineTo(1.2, 12.2);
  ctx.closePath();
  fillStroke(ctx, '#e7c79a', 1.05);
  ctx.beginPath();
  ctx.moveTo(-0.45, 14.2);
  ctx.lineTo(0, 15.4);
  ctx.lineTo(0.45, 14.2);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.restore();
}

function drawHairBack(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const rx = headRadius(spec);
  const fill = linear(ctx, -13, -82, 11, -48, [[0, p.hairLight], [0.34, p.hair], [0.78, p.hair], [1, p.hairDark]]);
  if (direction === 'up') {
    if (spec.hairStyle === 'bun') {
      ellipsePath(ctx, 0, -78.8, 6.3, 6);
      fillStroke(ctx, linear(ctx, -5, -83, 5, -73, [[0, p.hairLight], [0.45, p.hair], [1, p.hairDark]]), 2.1);
      ctx.beginPath();
      ctx.arc(0, -78.8, 3.5, Math.PI * 0.25, Math.PI * 1.45);
      ctx.strokeStyle = p.hairDark;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4.8, -77.2);
      ctx.quadraticCurveTo(0, -74.4, 4.8, -77.2);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
    if (spec.hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.moveTo(7.8, -69.6);
      ctx.bezierCurveTo(13.4, -73.8, 19.4, -71.6, 19.8, -65.2);
      ctx.bezierCurveTo(20, -59.2, 16.8, -53.4, 13.2, -49.8);
      ctx.bezierCurveTo(12.2, -54.2, 10.2, -58.4, 9.8, -64.2);
      ctx.closePath();
      fillStroke(ctx, fill, 2.1);
      strokeLine(ctx, 14.2, -68.6, 16.2, -62.8, 'rgba(255,244,220,0.4)', 1.3);
    }
    ctx.beginPath();
    if (spec.hairStyle === 'spiky') {
      ctx.moveTo(-13.2, -61.2);
      ctx.lineTo(-15.2, -67.2);
      ctx.lineTo(-11, -68.2);
      ctx.lineTo(-12.4, -76.8);
      ctx.lineTo(-5.6, -73.2);
      ctx.lineTo(-3.2, -81);
      ctx.lineTo(1.6, -75.2);
      ctx.lineTo(6.8, -81.2);
      ctx.lineTo(8.4, -73.4);
      ctx.lineTo(15.2, -76.6);
      ctx.lineTo(12.8, -67.4);
      ctx.lineTo(14.2, -61.4);
      ctx.quadraticCurveTo(12.6, -54.6, 7.4, -50.2);
      ctx.lineTo(5.4, -52.4);
      ctx.lineTo(3.2, -48.8);
      ctx.lineTo(0, -51.4);
      ctx.lineTo(-3.6, -48.8);
      ctx.lineTo(-5.8, -52.4);
      ctx.lineTo(-10.8, -50.2);
      ctx.quadraticCurveTo(-13.2, -54.6, -13.2, -61.2);
    } else if (spec.hairStyle === 'bob') {
      ctx.moveTo(-14.6, -60.2);
      ctx.bezierCurveTo(-15, -69.6, -9.8, -77.4, 0, -77.6);
      ctx.bezierCurveTo(9.8, -77.4, 15, -69.6, 14.6, -60.2);
      ctx.bezierCurveTo(14.4, -54.2, 12.2, -49.8, 9, -48.2);
      ctx.quadraticCurveTo(7.2, -50.6, 5.2, -48.4);
      ctx.quadraticCurveTo(2.8, -50.8, 0, -48.6);
      ctx.quadraticCurveTo(-2.8, -50.8, -5.2, -48.4);
      ctx.quadraticCurveTo(-7.2, -50.6, -9, -48.2);
      ctx.bezierCurveTo(-12.2, -49.8, -14.4, -54.2, -14.6, -60.2);
    } else if (spec.hairStyle === 'swept') {
      ctx.moveTo(-13, -60.6);
      ctx.bezierCurveTo(-13.8, -68.4, -10.4, -75.6, -4, -77.2);
      ctx.bezierCurveTo(0.8, -79.4, 8.6, -78.4, 11.4, -72.2);
      ctx.bezierCurveTo(13.8, -67, 13.2, -57.2, 9.4, -50.6);
      ctx.lineTo(6.4, -52.8);
      ctx.lineTo(3.8, -49.4);
      ctx.lineTo(0, -51.8);
      ctx.lineTo(-4, -49.2);
      ctx.lineTo(-6.6, -52.6);
      ctx.lineTo(-10.6, -50.4);
      ctx.quadraticCurveTo(-12.6, -54.4, -13, -60.6);
    } else {
      ctx.moveTo(-13.2, -60.6);
      ctx.bezierCurveTo(-13.8, -69, -9.4, -76.6, 0, -77);
      ctx.bezierCurveTo(9.4, -76.6, 13.8, -69, 13.2, -60.6);
      ctx.quadraticCurveTo(12.8, -55.2, 9.4, -50.6);
      ctx.lineTo(6.4, -53.2);
      ctx.lineTo(3.8, -49.6);
      ctx.lineTo(0.6, -52);
      ctx.lineTo(-3.6, -49.4);
      ctx.lineTo(-6.4, -53);
      ctx.lineTo(-9.8, -50.4);
      ctx.quadraticCurveTo(-12.9, -54.8, -13.2, -60.6);
    }
    ctx.closePath();
    fillStroke(ctx, fill, 2.25);
    if (spec.hairStyle === 'ponytail') {
      ellipsePath(ctx, 11.2, -68.8, 2.2, 3.4, 0.5);
      fillStroke(ctx, linear(ctx, 8.8, -72, 13.4, -66, [[0, p.accentLight], [1, p.accent]]), 1.6);
    }
    ctx.beginPath();
    ctx.moveTo(-8.8, -69.4);
    ctx.quadraticCurveTo(-6, -75.8, 1.4, -76.4);
    ctx.strokeStyle = 'rgba(255,244,220,0.46)';
    ctx.lineWidth = 1.55;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, -63.2);
    ctx.quadraticCurveTo(-8, -56.4, -4.8, -52.6);
    ctx.moveTo(8, -64.6);
    ctx.quadraticCurveTo(7.4, -57.4, 4.4, -51.8);
    ctx.moveTo(1.6, -72.6);
    ctx.quadraticCurveTo(2.6, -61.6, 0.8, -52.8);
    ctx.strokeStyle = p.hairDark;
    ctx.lineWidth = 1.05;
    ctx.stroke();
    if (spec.hairStyle !== 'bob') {
      [-1, 1].forEach((side) => {
        ellipsePath(ctx, side * (rx + 0.55), -59.2, 2.45, 3.15);
        fillStroke(ctx, linear(ctx, side * 10, -62, side * 16, -56, [[0, p.skin], [1, p.skinShade]]), 1.75);
      });
    }
    return;
  }

  const left = direction === 'left';
  if (spec.hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.moveTo(left ? 4.2 : 8.4, -69);
    ctx.bezierCurveTo(left ? 11 : 15, -73.4, left ? 17.4 : 20.6, -71.6, left ? 18.6 : 21.4, -65.6);
    ctx.bezierCurveTo(left ? 18.6 : 21.4, -59.6, left ? 15.6 : 18.4, -54.2, left ? 11.4 : 14.8, -50.6);
    ctx.bezierCurveTo(left ? 10.8 : 14, -55.4, left ? 9.4 : 12.6, -60, left ? 8.4 : 11.6, -65.2);
    ctx.closePath();
    fillStroke(ctx, fill, 2.1);
    strokeLine(ctx, left ? 12 : 16, -68, left ? 15.2 : 18.2, -62.6, 'rgba(255,244,220,0.4)', 1.3);
    ctx.beginPath();
    ctx.moveTo(left ? 10.6 : 14.2, -56.8);
    ctx.quadraticCurveTo(left ? 13.2 : 16.6, -60.8, left ? 12.2 : 16, -66.2);
    ctx.strokeStyle = p.hairDark;
    ctx.lineWidth = 1.05;
    ctx.stroke();
  }
  if (spec.hairStyle === 'bun') {
    const bx = left ? 0.4 : 0;
    ellipsePath(ctx, bx, -78.8, 6.3, 6);
    fillStroke(ctx, linear(ctx, bx - 5, -83, bx + 5, -73, [[0, p.hairLight], [0.45, p.hair], [1, p.hairDark]]), 2.1);
    ctx.beginPath();
    ctx.arc(bx, -78.8, 3.5, Math.PI * 0.25, Math.PI * 1.45);
    ctx.strokeStyle = p.hairDark;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 4.8, -77.2);
    ctx.quadraticCurveTo(bx, -74.4, bx + 4.8, -77.2);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }
  if (spec.hairStyle === 'bob') {
    ctx.beginPath();
    if (left) {
      ctx.moveTo(-3.4, -75.4);
      ctx.bezierCurveTo(4.6, -78.2, 14.2, -72.6, 14.8, -62.4);
      ctx.bezierCurveTo(15.2, -55.2, 12.6, -49.4, 7.8, -48);
      ctx.quadraticCurveTo(4.8, -50.4, 2, -48.6);
      ctx.quadraticCurveTo(0.4, -54, -1.6, -62);
      ctx.quadraticCurveTo(-2.8, -69, -3.4, -75.4);
    } else {
      ctx.moveTo(-14.6, -62);
      ctx.bezierCurveTo(-15.2, -71, -9.6, -77.6, 0, -77.8);
      ctx.bezierCurveTo(9.6, -77.6, 15.2, -71, 14.6, -62);
      ctx.bezierCurveTo(14.6, -54.8, 12.4, -49.4, 8.6, -47.8);
      ctx.quadraticCurveTo(6.4, -50.2, 3.8, -48);
      ctx.quadraticCurveTo(0.8, -50.6, -2.2, -48);
      ctx.quadraticCurveTo(-5.2, -50.2, -8.6, -47.8);
      ctx.bezierCurveTo(-12.4, -49.4, -14.6, -54.8, -14.6, -62);
    }
    ctx.closePath();
    fillStroke(ctx, fill, 2.2);
    ctx.beginPath();
    ctx.moveTo(left ? 4 : -10.8, -68);
    ctx.quadraticCurveTo(left ? 9.6 : -6, -75.6, left ? 9.4 : 1.2, -75.8);
    ctx.strokeStyle = 'rgba(255,244,220,0.42)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return;
  }
  if (spec.hairStyle === 'spiky') {
    ctx.beginPath();
    if (left) {
      ctx.moveTo(-10, -68.2);
      ctx.lineTo(-8.4, -78.6);
      ctx.lineTo(-3.2, -74.4);
      ctx.lineTo(0.6, -82.8);
      ctx.lineTo(4.2, -75);
      ctx.lineTo(10.4, -80.4);
      ctx.lineTo(10.8, -72.4);
      ctx.lineTo(17.2, -74.4);
      ctx.lineTo(14.2, -66.2);
      ctx.lineTo(16, -59.4);
      ctx.lineTo(11.6, -52.8);
      ctx.lineTo(8.4, -54.8);
      ctx.lineTo(5.4, -49);
      ctx.lineTo(2.2, -54.2);
      ctx.lineTo(-2.8, -51.4);
    } else {
      ctx.moveTo(-13.6, -62);
      ctx.lineTo(-16.6, -69.2);
      ctx.lineTo(-11.4, -70.4);
      ctx.lineTo(-11.8, -80.2);
      ctx.lineTo(-5.2, -75.4);
      ctx.lineTo(-2, -83.6);
      ctx.lineTo(2.4, -76);
      ctx.lineTo(8.4, -82);
      ctx.lineTo(8.8, -73.6);
      ctx.lineTo(15.8, -76.8);
      ctx.lineTo(13.2, -68.2);
      ctx.lineTo(16.2, -62.2);
      ctx.lineTo(12.8, -55.6);
      ctx.lineTo(9.2, -57.2);
      ctx.lineTo(6.4, -49.8);
      ctx.lineTo(2.4, -54.4);
      ctx.lineTo(-2.6, -50.4);
      ctx.lineTo(-5.8, -55.6);
      ctx.lineTo(-10.2, -51.4);
      ctx.lineTo(-12.4, -57.6);
    }
    ctx.closePath();
    fillStroke(ctx, fill, 2.15);
    ctx.beginPath();
    ctx.moveTo(left ? 0.4 : -7.4, -74.6);
    ctx.lineTo(left ? 2.4 : -1.4, -80.2);
    ctx.moveTo(left ? 6.4 : 4.6, -74.8);
    ctx.lineTo(left ? 9.2 : 8.2, -79.4);
    ctx.strokeStyle = 'rgba(255,244,220,0.38)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    return;
  }
  ctx.beginPath();
  ctx.ellipse(left ? 3 : 0, -65.2, left ? 11.6 : rx + 0.4, 12, 0, 0, Math.PI * 2);
  ctx.closePath();
  fillStroke(ctx, fill, 2.2);
  ctx.beginPath();
  ctx.moveTo(left ? -4 : -9.8, -69.2);
  ctx.quadraticCurveTo(left ? 0 : -6.4, -76.4, left ? 3.4 : 1.6, -76.6);
  ctx.strokeStyle = 'rgba(255,244,220,0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawHairFront(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const rx = headRadius(spec);
  const fill = linear(ctx, -12, -80, 10, -62, [[0, p.hairLight], [0.4, p.hair], [1, p.hairDark]]);
  const lock = (build: () => void, lineWidth = 1.7) => {
    ctx.beginPath();
    build();
    ctx.closePath();
    fillStroke(ctx, fill, lineWidth);
  };

  if (direction === 'left') {
    ctx.beginPath();
    ctx.moveTo(-10.4, -69.2);
    ctx.bezierCurveTo(-10, -75.4, -4.6, -79.6, 1.6, -78.2);
    ctx.bezierCurveTo(8.2, -76.8, 12.4, -71, 12.6, -63.4);
    ctx.bezierCurveTo(12.8, -58, 11.2, -53.4, 8.2, -51.2);
    ctx.quadraticCurveTo(5.6, -51.4, 4.2, -54.4);
    ctx.quadraticCurveTo(4.8, -60.4, 2.4, -66.4);
    ctx.quadraticCurveTo(0.8, -69.8, -3.2, -70.6);
    ctx.quadraticCurveTo(-7.4, -71.2, -10.4, -69.2);
    ctx.closePath();
    fillStroke(ctx, fill, 2.15);

    if (spec.hairStyle === 'short') {
      lock(() => { ctx.moveTo(-11.4, -68.8); ctx.quadraticCurveTo(-12, -66.2, -10.2, -65); ctx.quadraticCurveTo(-8.6, -66.4, -8, -69); });
      lock(() => { ctx.moveTo(-8.4, -69.6); ctx.quadraticCurveTo(-7.6, -66.4, -5.6, -65.2); ctx.quadraticCurveTo(-4.4, -67.2, -3.6, -70); });
      lock(() => { ctx.moveTo(-4, -70.4); ctx.quadraticCurveTo(-2.2, -67.4, -0.6, -65.8); ctx.quadraticCurveTo(0.6, -67.8, 0.8, -70.6); });
    } else if (spec.hairStyle === 'swept') {
      lock(() => {
        ctx.moveTo(-11.8, -68.8);
        ctx.quadraticCurveTo(-11.4, -74.4, -5.2, -77.4);
        ctx.quadraticCurveTo(2.4, -78.4, 8.2, -72.6);
        ctx.quadraticCurveTo(2.2, -72.4, -2.6, -69);
        ctx.quadraticCurveTo(-6.2, -66.2, -8.4, -65.2);
        ctx.quadraticCurveTo(-10.8, -65.8, -11.8, -68.8);
      }, 1.85);
      lock(() => { ctx.moveTo(-8.4, -68.4); ctx.quadraticCurveTo(-6.8, -66.4, -4.8, -65.2); ctx.quadraticCurveTo(-3.8, -67, -3.4, -69.2); });
    } else if (spec.hairStyle === 'spiky') {
      lock(() => {
        ctx.moveTo(-11.8, -68.6);
        ctx.lineTo(-10.6, -65.4);
        ctx.lineTo(-8.6, -67.8);
        ctx.lineTo(-6, -65.2);
        ctx.lineTo(-3.6, -67.6);
        ctx.lineTo(-1, -65.6);
        ctx.lineTo(1, -68.8);
        ctx.quadraticCurveTo(-5, -68.4, -11.8, -68.6);
      });
    } else if (spec.hairStyle === 'bob') {
      lock(() => {
        ctx.moveTo(-11.2, -68.8);
        ctx.quadraticCurveTo(-11.4, -66.2, -8.8, -65.4);
        ctx.quadraticCurveTo(-5.2, -66, -2.4, -67.6);
        ctx.quadraticCurveTo(-1.2, -69.2, -2.6, -70.4);
        ctx.quadraticCurveTo(-8, -72, -11.2, -68.8);
      });
      lock(() => {
        ctx.moveTo(-2.2, -69);
        ctx.quadraticCurveTo(-4.6, -62.4, -4.2, -54.2);
        ctx.quadraticCurveTo(-2.4, -52.8, -1.4, -55.6);
        ctx.quadraticCurveTo(-0.2, -62, 1.8, -66.8);
      });
    } else if (spec.hairStyle === 'ponytail') {
      lock(() => {
        ctx.moveTo(-11.4, -68.6);
        ctx.quadraticCurveTo(-10, -74.6, -3.6, -77.2);
        ctx.quadraticCurveTo(3.2, -77.8, 8.6, -72.4);
        ctx.quadraticCurveTo(6.4, -68.6, 4.4, -66.2);
        ctx.quadraticCurveTo(0.8, -68.4, -2.6, -69.6);
        ctx.quadraticCurveTo(-6.6, -67.8, -8.8, -65.6);
        ctx.quadraticCurveTo(-10.8, -66, -11.4, -68.6);
      }, 1.85);
    } else {
      lock(() => {
        ctx.moveTo(-11.2, -68.6);
        ctx.quadraticCurveTo(-10.2, -73.6, -4.2, -77);
        ctx.quadraticCurveTo(-0.6, -74.6, 0.2, -70.2);
        ctx.quadraticCurveTo(-4.6, -69.4, -7.4, -66.2);
        ctx.quadraticCurveTo(-9.8, -66.4, -11.2, -68.6);
      }, 1.85);
      lock(() => { ctx.moveTo(-11.8, -65.4); ctx.quadraticCurveTo(-10.4, -60.4, -10.8, -56.4); ctx.quadraticCurveTo(-8.6, -57.2, -8.4, -61.4); ctx.quadraticCurveTo(-9, -64, -10, -65.6); }, 1.45);
    }
    if (spec.hairStyle !== 'bob') {
      lock(() => {
        ctx.moveTo(2.4, -68.4);
        ctx.quadraticCurveTo(5.2, -65.4, 5.2, -60.8);
        ctx.quadraticCurveTo(5, -57.2, 3.6, -55.8);
        ctx.quadraticCurveTo(2.2, -60.2, 1.4, -64.6);
        ctx.quadraticCurveTo(1.2, -67, 2.4, -68.4);
      });
    }
    if (spec.hairStyle === 'ponytail') {
      ellipsePath(ctx, 8.4, -68.2, 2.2, 3.3, 0.46);
      fillStroke(ctx, linear(ctx, 6, -71.4, 10.6, -65.2, [[0, p.accentLight], [1, p.accent]]), 1.55);
    }
    ctx.beginPath();
    ctx.moveTo(-7.6, -73.4);
    ctx.quadraticCurveTo(-3.4, -78.2, 2.8, -77.4);
    ctx.strokeStyle = 'rgba(255,246,222,0.46)';
    ctx.lineWidth = 1.55;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.6, -75);
    ctx.quadraticCurveTo(2.4, -74.2, 4.2, -71.6);
    ctx.moveTo(6.8, -71.2);
    ctx.quadraticCurveTo(9, -68, 9.6, -63.2);
    ctx.strokeStyle = p.hairDark;
    ctx.lineWidth = 1.05;
    ctx.stroke();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(-rx + 0.2, -66.4);
  ctx.bezierCurveTo(-rx - 0.6, -72.4, -8.8, -78.4, 0, -78.6);
  ctx.bezierCurveTo(8.8, -78.4, rx + 0.6, -72.4, rx - 0.2, -66.4);
  ctx.quadraticCurveTo(11.6, -68.2, 10.4, -68.6);
  ctx.quadraticCurveTo(0, -67.2, -10.4, -68.6);
  ctx.quadraticCurveTo(-11.6, -68.2, -rx + 0.2, -66.4);
  ctx.closePath();
  fillStroke(ctx, fill, 2.15);

  [-1, 1].forEach((side) => {
    const x = side * (rx - 1.5);
    lock(() => {
      ctx.moveTo(x - side * 1.2, -68.2);
      ctx.quadraticCurveTo(x + side * 1.4, -64.6, x + side * 0.4, -57.6);
      ctx.quadraticCurveTo(x - side * 0.6, -60.4, x - side * 1.8, -65.2);
      ctx.quadraticCurveTo(x - side * 2, -67.2, x - side * 1.2, -68.2);
    });
  });

  if (spec.hairStyle === 'short') {
    lock(() => { ctx.moveTo(-11.4, -69.4); ctx.quadraticCurveTo(-10.8, -66.2, -7.4, -65.1); ctx.quadraticCurveTo(-8, -66.8, -7, -69.2); });
    lock(() => { ctx.moveTo(-7, -69.2); ctx.quadraticCurveTo(-4.8, -65.8, -1.2, -65); ctx.quadraticCurveTo(-2, -66.9, -0.8, -69.6); });
    lock(() => { ctx.moveTo(-1, -69.4); ctx.quadraticCurveTo(1.8, -65.4, 5.8, -65.1); ctx.quadraticCurveTo(4.4, -66.9, 5.2, -69.8); });
    lock(() => { ctx.moveTo(5.8, -69.4); ctx.quadraticCurveTo(8.6, -66.4, 11, -68.6); ctx.quadraticCurveTo(10.4, -67.4, 10.6, -69.8); });
  } else if (spec.hairStyle === 'swept') {
    lock(() => {
      ctx.moveTo(-11.8, -68.8);
      ctx.quadraticCurveTo(-9.4, -75.6, -2.6, -76.8);
      ctx.quadraticCurveTo(4.4, -77.6, 10.6, -70.2);
      ctx.quadraticCurveTo(5.4, -71.4, 0.8, -69.4);
      ctx.quadraticCurveTo(-4.4, -67.2, -7.6, -65.2);
      ctx.quadraticCurveTo(-10.2, -65.8, -11.8, -68.8);
    }, 1.85);
    lock(() => { ctx.moveTo(1, -68.8); ctx.quadraticCurveTo(6.2, -67.8, 10.8, -65.8); ctx.quadraticCurveTo(11.2, -67.2, 10.4, -68.8); });
    lock(() => { ctx.moveTo(-8, -68); ctx.quadraticCurveTo(-6.8, -65.8, -4, -65.2); ctx.quadraticCurveTo(-4.4, -66.8, -3.2, -68.4); });
  } else if (spec.hairStyle === 'spiky') {
    lock(() => {
      ctx.moveTo(-11.8, -68.8);
      ctx.lineTo(-10.2, -65.2);
      ctx.lineTo(-7.4, -67.8);
      ctx.lineTo(-4.8, -65);
      ctx.lineTo(-1.6, -67.4);
      ctx.lineTo(1.4, -65);
      ctx.lineTo(4.4, -67.4);
      ctx.lineTo(7.6, -65.2);
      ctx.lineTo(10.4, -67.8);
      ctx.lineTo(11.8, -69);
      ctx.quadraticCurveTo(0, -67.4, -11.8, -68.8);
    });
  } else if (spec.hairStyle === 'bob') {
    lock(() => {
      ctx.moveTo(-rx, -67.6);
      ctx.quadraticCurveTo(-10, -64.8, -6.2, -66.7);
      ctx.quadraticCurveTo(-3, -64.8, 0, -66.7);
      ctx.quadraticCurveTo(3, -64.8, 6.2, -66.7);
      ctx.quadraticCurveTo(10, -64.8, rx, -67.6);
      ctx.quadraticCurveTo(11, -70.2, 8.6, -70.6);
      ctx.quadraticCurveTo(0, -68.8, -8.6, -70.6);
      ctx.quadraticCurveTo(-11, -70.2, -rx, -67.6);
    }, 1.85);
    [-1, 1].forEach((side) => {
      const x = side * (rx - 0.6);
      lock(() => {
        ctx.moveTo(x - side * 2, -68.8);
        ctx.quadraticCurveTo(x + side * 2.4, -62, x + side * 0.8, -53.4);
        ctx.quadraticCurveTo(x - side * 1.8, -52.2, x - side * 1.2, -55.8);
        ctx.quadraticCurveTo(x - side * 0.8, -62, x - side * 2.4, -68.8);
      }, 1.8);
    });
  } else if (spec.hairStyle === 'ponytail') {
    lock(() => {
      ctx.moveTo(-11.6, -68.8);
      ctx.quadraticCurveTo(-8.8, -74.6, -2.2, -75.8);
      ctx.quadraticCurveTo(4.6, -76.4, 10.6, -70.6);
      ctx.quadraticCurveTo(8.8, -67.4, 7.6, -65.5);
      ctx.quadraticCurveTo(3.2, -67.4, 0.2, -69.2);
      ctx.quadraticCurveTo(-4.8, -67.4, -8.2, -65.2);
      ctx.quadraticCurveTo(-10.4, -65.8, -11.6, -68.8);
    }, 1.85);
    lock(() => { ctx.moveTo(-8, -68); ctx.quadraticCurveTo(-6.6, -66.2, -3.8, -65.4); ctx.quadraticCurveTo(-4.4, -67, -3.2, -68.6); });
  } else {
    lock(() => {
      ctx.moveTo(-11.4, -68.2);
      ctx.quadraticCurveTo(-9.6, -73.6, -2.8, -75.6);
      ctx.quadraticCurveTo(-0.4, -72.4, 1, -69.2);
      ctx.quadraticCurveTo(-4.6, -68.4, -7.6, -65.8);
      ctx.quadraticCurveTo(-10.2, -66.2, -11.4, -68.2);
    }, 1.85);
    lock(() => {
      ctx.moveTo(1.2, -69.2);
      ctx.quadraticCurveTo(5.6, -73.6, 9.8, -69.6);
      ctx.quadraticCurveTo(11.4, -67.8, 11.6, -65.6);
      ctx.quadraticCurveTo(7.8, -68.8, 2.2, -68.2);
    }, 1.8);
    [-1, 1].forEach((side) => {
      lock(() => {
        ctx.moveTo(side * 11.2, -63.6);
        ctx.quadraticCurveTo(side * 13.4, -60.6, side * 11.6, -57.2);
        ctx.quadraticCurveTo(side * 10.2, -58.4, side * 10.2, -61.8);
      }, 1.45);
    });
  }

  if (spec.hairStyle === 'ponytail') {
    const tieX = rx - 1.2;
    ellipsePath(ctx, tieX, -67.6, 2.15, 3.3, 0.46);
    fillStroke(ctx, linear(ctx, tieX - 2.4, -70.8, tieX + 2.4, -64.8, [[0, p.accentLight], [1, p.accent]]), 1.55);
  }

  ctx.beginPath();
  ctx.moveTo(-9.8, -72.6);
  ctx.quadraticCurveTo(-6.6, -77.4, 0.6, -78);
  ctx.strokeStyle = 'rgba(255,246,222,0.48)';
  ctx.lineWidth = 1.55;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1.8, -75.4);
  ctx.quadraticCurveTo(5.6, -74.4, 8.4, -70.8);
  ctx.moveTo(-2.2, -74.8);
  ctx.quadraticCurveTo(-6.4, -73.4, -9.2, -69.8);
  ctx.strokeStyle = p.hairDark;
  ctx.lineWidth = 1.05;
  ctx.stroke();
}

function traceFaceFront(ctx: CanvasRenderingContext2D, rx: number): void {
  const w = rx - 0.9;
  ctx.beginPath();
  ctx.moveTo(-w * 0.86, -72.2);
  ctx.bezierCurveTo(-w * 0.34, -75.5, w * 0.34, -75.5, w * 0.86, -72.2);
  ctx.bezierCurveTo(w * 1.02, -70.4, w * 1.03, -65.6, w * 0.94, -62.4);
  ctx.bezierCurveTo(w * 0.84, -56.4, w * 0.5, -50.6, 0, -50.1);
  ctx.bezierCurveTo(-w * 0.5, -50.6, -w * 0.84, -56.4, -w * 0.94, -62.4);
  ctx.bezierCurveTo(-w * 1.03, -65.6, -w * 1.02, -70.4, -w * 0.86, -72.2);
  ctx.closePath();
}

function traceFaceProfile(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(-6.4, -73.8);
  ctx.bezierCurveTo(-10.2, -72.9, -12.5, -69.4, -12.9, -65.4);
  ctx.quadraticCurveTo(-13.0, -63.3, -14.25, -62.1);
  ctx.quadraticCurveTo(-14.35, -60.8, -12.8, -60.4);
  ctx.quadraticCurveTo(-12.95, -58.6, -12.85, -56.8);
  ctx.bezierCurveTo(-12.85, -53.6, -11.3, -50.9, -8.0, -49.8);
  ctx.bezierCurveTo(-4.8, -48.8, -0.8, -49.3, 2.0, -50.9);
  ctx.bezierCurveTo(6.4, -53.3, 9.5, -58.0, 10.0, -63.2);
  ctx.bezierCurveTo(10.3, -68.8, 7.4, -73.2, 2.2, -74.4);
  ctx.quadraticCurveTo(-2.2, -75.2, -6.4, -73.8);
  ctx.closePath();
}

function drawHead(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const rx = headRadius(spec);
  if (direction === 'up') {
    drawHairBack(ctx, spec, direction);
    drawHat(ctx, spec, direction);
    return;
  }

  const skinFill = linear(ctx, -10, -75, 8, -49, [[0, tint(p.skin, 0.2)], [0.46, p.skin], [1, p.skinShade]]);
  if (direction === 'left') {
    drawHairBack(ctx, spec, direction);
    traceFaceProfile(ctx);
    fillStroke(ctx, skinFill, 2.2);
    ctx.save();
    traceFaceProfile(ctx);
    ctx.clip();
    ellipsePath(ctx, -7.6, -67.0, 4.6, 2.3, -0.28);
    ctx.fillStyle = 'rgba(255,250,235,0.34)';
    ctx.fill();
    ellipsePath(ctx, -5.4, -50.8, 7.2, 2.2, -0.12);
    ctx.fillStyle = 'rgba(140,82,60,0.14)';
    ctx.fill();
    ctx.restore();
    ellipsePath(ctx, 2.6, -60.4, 2.55, 3.45, 0.12);
    fillStroke(ctx, linear(ctx, 0.4, -64, 4.8, -57, [[0, p.skin], [1, p.skinShade]]), 1.85);
    ctx.beginPath();
    ctx.moveTo(3.3, -62.5);
    ctx.quadraticCurveTo(1.5, -61.3, 2.7, -59.1);
    ctx.strokeStyle = 'rgba(98,60,50,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCheekDetails(ctx, spec, true);
    drawBrows(ctx, spec, true);
    drawFaceEye(ctx, spec, -6, -61.6, true);
    drawMouth(ctx, spec, true);
    if (spec.mustache) drawMustache(ctx, spec, true);
    if (spec.glasses) drawGlasses(ctx, spec, true);
    drawHairFront(ctx, spec, direction);
    if (spec.flower) drawFlower(ctx, 8.4, -70.2);
    if (spec.pencil) drawPencil(ctx, spec, direction);
    drawHat(ctx, spec, direction);
    return;
  }

  drawHairBack(ctx, spec, direction);
  if (spec.hairStyle !== 'bob') {
    [-1, 1].forEach((side) => {
      ellipsePath(ctx, side * (rx + 0.6), -60.4, 2.45, 3.25);
      fillStroke(ctx, linear(ctx, side * (rx - 2), -63.4, side * (rx + 2), -57.2, [[0, p.skin], [1, p.skinShade]]), 1.8);
      ctx.beginPath();
      ctx.moveTo(side * (rx + 1.5), -62.2);
      ctx.quadraticCurveTo(side * (rx - 0.2), -61.0, side * (rx + 0.8), -59.0);
      ctx.strokeStyle = 'rgba(98,60,50,0.45)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    });
  }
  traceFaceFront(ctx, rx);
  fillStroke(ctx, skinFill, 2.2);
  ctx.save();
  traceFaceFront(ctx, rx);
  ctx.clip();
  ellipsePath(ctx, -6.4, -67.2, 5.2, 2.6, -0.26);
  ctx.fillStyle = 'rgba(255,250,235,0.34)';
  ctx.fill();
  ellipsePath(ctx, 0, -50.2, 8.2, 2.4);
  ctx.fillStyle = 'rgba(140,82,60,0.13)';
  ctx.fill();
  ctx.restore();
  drawCheekDetails(ctx, spec, false);
  drawBrows(ctx, spec, false);
  drawFaceEye(ctx, spec, -5.65, -61.6, false);
  drawFaceEye(ctx, spec, 5.65, -61.6, false);
  drawMouth(ctx, spec, false);
  if (spec.mustache) drawMustache(ctx, spec, false);
  if (spec.glasses) drawGlasses(ctx, spec, false);
  drawHairFront(ctx, spec, direction);
  if (spec.flower) drawFlower(ctx, 9.2, -69.6);
  if (spec.pencil) drawPencil(ctx, spec, direction);
  drawHat(ctx, spec, direction);
}

function drawHat(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  if (spec.hatStyle === 'none') return;
  if (spec.hatStyle === 'cap') {
    drawCap(ctx, spec, direction);
  } else if (spec.hatStyle === 'bandana') {
    drawBandana(ctx, spec, direction);
  } else if (spec.hatStyle === 'beanie') {
    drawBeanie(ctx, spec, direction);
  } else if (spec.hatStyle === 'straw') {
    drawStrawHat(ctx, spec, direction);
  } else {
    drawNurseCap(ctx, spec, direction);
  }
}

function drawCapEmblem(ctx: CanvasRenderingContext2D, emblem: CapEmblem | undefined, x: number, y: number, scale: number, color: string): void {
  if (!emblem) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  if (emblem === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const radius = i % 2 === 0 ? 1 : 0.44;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,41,44,0.5)';
    ctx.lineWidth = 0.75;
    ctx.stroke();
  } else if (emblem === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -1.06);
    ctx.bezierCurveTo(1.06, -0.5, 1.06, 0.48, 0, 1.06);
    ctx.bezierCurveTo(-1.06, 0.48, -1.06, -0.5, 0, -1.06);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,41,44,0.5)';
    ctx.lineWidth = 0.75;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -0.66);
    ctx.lineTo(0, 0.72);
    ctx.strokeStyle = 'rgba(58,41,44,0.4)';
    ctx.lineWidth = 0.55;
    ctx.stroke();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.78;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    [0.44, -0.38].forEach((offset) => {
      ctx.beginPath();
      ctx.moveTo(-0.9, offset + 0.42);
      ctx.lineTo(0, offset - 0.44);
      ctx.lineTo(0.9, offset + 0.42);
      ctx.stroke();
    });
  }
  ctx.restore();
}

function drawCap(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const base = spec.hatColor ?? p.accent;
  const dark = tint(base, -0.28);
  const light = tint(base, 0.28);
  const band = spec.hatBandColor ?? '#fff0d2';
  const bandDark = tint(band, -0.2);
  const emblemColor = spec.capEmblem === 'chevron' ? '#f6e2d0' : '#fff5de';
  const highlight = 'rgba(255,248,228,0.5)';

  if (direction === 'up') {
    ctx.beginPath();
    ctx.moveTo(-12.9, -68.8);
    ctx.bezierCurveTo(-13.4, -75.6, -10.2, -80.8, -3.6, -81);
    ctx.bezierCurveTo(3.4, -81.4, 10.6, -78.4, 12.8, -72.8);
    ctx.quadraticCurveTo(13.3, -70.6, 12.9, -68.8);
    ctx.quadraticCurveTo(0, -66.8, -12.9, -68.8);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -10, -81, 10, -67, [[0, light], [0.46, base], [1, dark]]), 2.25);
    ctx.beginPath();
    ctx.moveTo(-0.4, -80.8);
    ctx.quadraticCurveTo(-1.6, -76, -1.2, -71.4);
    ctx.moveTo(6.4, -79.2);
    ctx.quadraticCurveTo(5.2, -75.4, 5.4, -71.2);
    ctx.strokeStyle = 'rgba(58,41,44,0.22)';
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10.6, -75.6);
    ctx.quadraticCurveTo(-7.2, -79.6, -1.8, -80.2);
    ctx.strokeStyle = highlight;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12.8, -71.8);
    ctx.quadraticCurveTo(0, -69.8, 12.8, -71.8);
    ctx.lineTo(12.9, -69.2);
    ctx.quadraticCurveTo(0, -67.4, -12.8, -69.2);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, 0, -72, 0, -67, [[0, band], [1, bandDark]]), 1.55);
    ellipsePath(ctx, 0, -69.6, 4.3, 1.85);
    fillStroke(ctx, linear(ctx, 0, -71.4, 0, -68, [[0, p.hair], [1, p.hairDark]]), 1.4);
    roundedPath(ctx, -2.1, -72.2, 4.2, 1.75, 0.7);
    fillStroke(ctx, linear(ctx, 0, -72.2, 0, -70.4, [[0, light], [1, base]]), 1.1);
    ellipsePath(ctx, 0, -80.7, 1.85, 1.05);
    fillStroke(ctx, linear(ctx, -1.5, -81.4, 1.5, -80, [[0, light], [1, base]]), 1.3);
    return;
  }

  if (direction === 'left') {
    ctx.beginPath();
    ctx.moveTo(-11.8, -68.8);
    ctx.bezierCurveTo(-12.2, -76.0, -6.4, -81.2, 2.2, -80.8);
    ctx.bezierCurveTo(9.4, -80.4, 13.4, -75.0, 13.2, -69.2);
    ctx.quadraticCurveTo(1.0, -70.6, -11.8, -68.8);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -9, -81, 12, -68, [[0, light], [0.46, base], [1, dark]]), 2.25);
    ctx.beginPath();
    ctx.moveTo(3.4, -80.6);
    ctx.quadraticCurveTo(5.6, -75.8, 6.4, -70.4);
    ctx.strokeStyle = 'rgba(58,41,44,0.22)';
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8.8, -75.4);
    ctx.quadraticCurveTo(-6.6, -78.8, -2.6, -79.8);
    ctx.strokeStyle = highlight;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12.0, -72.4);
    ctx.quadraticCurveTo(0.8, -73.7, 13.1, -72.5);
    ctx.lineTo(13.1, -69.5);
    ctx.quadraticCurveTo(0.8, -70.8, -12.0, -69.4);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, 0, -73.5, 0, -69.2, [[0, band], [1, bandDark]]), 1.55);
    ctx.beginPath();
    ctx.moveTo(-10.6, -69.3);
    ctx.bezierCurveTo(-15.4, -69.2, -18.6, -68.1, -18.6, -66.6);
    ctx.bezierCurveTo(-18.6, -65.6, -16.8, -65.3, -15.0, -65.7);
    ctx.quadraticCurveTo(-12.0, -66.2, -8.8, -67.6);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -18, -68.4, -9, -66, [[0, dark], [0.62, base], [1, light]]), 2.05);
    ctx.beginPath();
    ctx.moveTo(-16.8, -67.4);
    ctx.quadraticCurveTo(-13.6, -67.6, -10.6, -68.2);
    ctx.strokeStyle = 'rgba(255,248,228,0.36)';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    drawCapEmblem(ctx, spec.capEmblem, 2.6, -76.1, 2.65, emblemColor);
    ellipsePath(ctx, 2.2, -80.7, 1.8, 1.05);
    fillStroke(ctx, linear(ctx, 0.4, -81.4, 4, -80, [[0, light], [1, base]]), 1.3);
    return;
  }

  ctx.beginPath();
  ctx.moveTo(-12.8, -68.4);
  ctx.bezierCurveTo(-13.2, -74.6, -10.4, -79.8, -4.4, -80.4);
  ctx.bezierCurveTo(2.4, -81, 9.8, -78.8, 12.4, -73.2);
  ctx.quadraticCurveTo(13.2, -71, 12.8, -68.4);
  ctx.quadraticCurveTo(0, -70.2, -12.8, -68.4);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, -10, -81, 11, -68, [[0, light], [0.44, base], [1, dark]]), 2.25);
  ctx.beginPath();
  ctx.moveTo(-4.2, -80.1);
  ctx.quadraticCurveTo(-3.0, -75.2, -2.8, -69.6);
  ctx.moveTo(4.6, -79.7);
  ctx.quadraticCurveTo(3.8, -75.2, 3.7, -69.8);
  ctx.strokeStyle = 'rgba(58,41,44,0.22)';
  ctx.lineWidth = 1.05;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10.8, -74.8);
  ctx.quadraticCurveTo(-8.8, -78.6, -4.8, -79.7);
  ctx.strokeStyle = highlight;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-12.7, -72.2);
  ctx.quadraticCurveTo(0, -74.2, 12.7, -72.2);
  ctx.lineTo(12.7, -69.2);
  ctx.quadraticCurveTo(0, -71.0, -12.7, -69.2);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, 0, -73.6, 0, -68.8, [[0, band], [1, bandDark]]), 1.55);
  ctx.beginPath();
  ctx.moveTo(-13.0, -68.8);
  ctx.bezierCurveTo(-13.7, -68.4, -13.2, -67.8, -10.4, -67.8);
  ctx.quadraticCurveTo(0, -66.7, 10.4, -67.8);
  ctx.bezierCurveTo(13.2, -67.8, 13.7, -68.4, 13.0, -68.8);
  ctx.quadraticCurveTo(0, -70.4, -13.0, -68.8);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, 0, -69.8, 0, -67, [[0, base], [1, dark]]), 2.05);
  ctx.beginPath();
  ctx.moveTo(-10.8, -68.6);
  ctx.quadraticCurveTo(0, -67.7, 10.8, -68.6);
  ctx.strokeStyle = 'rgba(255,248,228,0.36)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  drawCapEmblem(ctx, spec.capEmblem, 0, -76.5, 2.75, emblemColor);
  ellipsePath(ctx, 0, -80.7, 1.85, 1.05);
  fillStroke(ctx, linear(ctx, -1.5, -81.4, 1.5, -80, [[0, light], [1, base]]), 1.3);
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.7, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size * 0.7, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawBandanaTails(ctx: CanvasRenderingContext2D, x: number, y: number, base: string, dark: string, light: string, droop: number): void {
  ctx.beginPath();
  ctx.moveTo(x - 0.2, y - 0.6);
  ctx.quadraticCurveTo(x + 4.4, y - 2.8, x + 7.0, y - 0.8);
  ctx.quadraticCurveTo(x + 7.6, y + 1.1, x + 5.4, y + 1.0);
  ctx.quadraticCurveTo(x + 3.2, y - 0.1, x + 0.2, y + 1.0);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, x, y - 2, x + 7, y + 1, [[0, light], [0.5, base], [1, dark]]), 1.7);
  ctx.beginPath();
  ctx.moveTo(x + 0.4, y + 0.6);
  ctx.quadraticCurveTo(x + 4.0, y + 1.8, x + 5.0, y + droop);
  ctx.quadraticCurveTo(x + 3.6, y + droop + 1.2, x + 2.2, y + droop - 0.2);
  ctx.quadraticCurveTo(x + 1.8, y + 2.8, x - 0.8, y + 1.8);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, x, y, x + 5, y + droop, [[0, base], [1, dark]]), 1.7);
  ctx.beginPath();
  ctx.moveTo(x + 2.2, y + 1.8);
  ctx.quadraticCurveTo(x + 3.4, y + 2.8, x + 3.8, y + droop - 0.4);
  ctx.moveTo(x + 2.2, y - 0.9);
  ctx.quadraticCurveTo(x + 4.6, y - 1.2, x + 5.8, y - 0.2);
  ctx.strokeStyle = 'rgba(255,247,226,0.42)';
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

function drawBandana(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const base = spec.hatColor ?? p.accent;
  const dark = tint(base, -0.28);
  const light = tint(base, 0.28);
  const dot = 'rgba(255,247,226,0.76)';

  if (direction === 'up') {
    ctx.beginPath();
    ctx.moveTo(-13.1, -68.4);
    ctx.bezierCurveTo(-13.6, -75.4, -9.2, -80.6, 0, -80.4);
    ctx.bezierCurveTo(9.4, -80.4, 13.6, -75.4, 13.1, -68.4);
    ctx.quadraticCurveTo(7.8, -67.0, 3.4, -68.2);
    ctx.quadraticCurveTo(0, -67.2, -3.4, -68.4);
    ctx.quadraticCurveTo(-8, -67.4, -13.1, -68.4);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -10, -81, 10, -67, [[0, light], [0.46, base], [1, dark]]), 2.2);
    ctx.beginPath();
    ctx.moveTo(-9.6, -75.6);
    ctx.quadraticCurveTo(-4.6, -78.8, 1.4, -78.4);
    ctx.strokeStyle = 'rgba(255,247,226,0.38)';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8.4, -73.8);
    ctx.quadraticCurveTo(-2.2, -72.6, 4.2, -74.2);
    ctx.moveTo(-4.4, -78);
    ctx.quadraticCurveTo(-3.2, -74.8, -5.6, -69.4);
    ctx.strokeStyle = 'rgba(58,41,44,0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();
    [[-8.2, -73.2], [-3.6, -75.8], [1.4, -73.4], [6.0, -75.2]].forEach(([x, y]) => drawDiamond(ctx, x, y, 1.15, dot));
    drawBandanaTails(ctx, 10.4, -69.8, base, dark, light, 5.0);
    ellipsePath(ctx, 10.6, -69.8, 2.65, 2.95, 0.2);
    fillStroke(ctx, linear(ctx, 8.2, -72.6, 13, -67, [[0, light], [0.5, base], [1, dark]]), 1.8);
    ctx.beginPath();
    ctx.arc(10.6, -69.8, 1.35, 0.5, 2.2);
    ctx.strokeStyle = 'rgba(255,247,226,0.5)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    return;
  }

  if (direction === 'left') {
    ctx.beginPath();
    ctx.moveTo(-12.8, -68.0);
    ctx.bezierCurveTo(-12.8, -75.2, -7.8, -80.6, 0.4, -80.2);
    ctx.bezierCurveTo(7.2, -79.8, 12.4, -75.2, 12.6, -68.6);
    ctx.quadraticCurveTo(6.4, -67.0, 1.8, -68.2);
    ctx.quadraticCurveTo(-5.8, -67.0, -12.8, -68.0);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -9, -81, 11, -67, [[0, light], [0.45, base], [1, dark]]), 2.2);
    ctx.beginPath();
    ctx.moveTo(-8.8, -75.4);
    ctx.quadraticCurveTo(-4.2, -78.8, 2.2, -78.2);
    ctx.strokeStyle = 'rgba(255,247,226,0.38)';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7.6, -73.8);
    ctx.quadraticCurveTo(-1.2, -72.6, 5.2, -74.2);
    ctx.moveTo(-2.8, -78);
    ctx.quadraticCurveTo(-1.4, -74.2, -3.8, -69.0);
    ctx.strokeStyle = 'rgba(58,41,44,0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();
    [[-7.2, -73.0], [-1.8, -75.4], [3.8, -73.4]].forEach(([x, y]) => drawDiamond(ctx, x, y, 1.15, dot));
    drawBandanaTails(ctx, 10.8, -69.2, base, dark, light, 5.4);
    ellipsePath(ctx, 11.0, -69.2, 2.65, 2.95, 0.2);
    fillStroke(ctx, linear(ctx, 8.6, -72, 13.4, -66.4, [[0, light], [0.5, base], [1, dark]]), 1.8);
    ctx.beginPath();
    ctx.arc(11.0, -69.2, 1.35, 0.5, 2.2);
    ctx.strokeStyle = 'rgba(255,247,226,0.5)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(-13.2, -68.2);
  ctx.bezierCurveTo(-13.8, -75.2, -9.2, -80.4, 0, -80.2);
  ctx.bezierCurveTo(9.4, -80.2, 13.8, -75.2, 13.2, -68.2);
  ctx.quadraticCurveTo(8.0, -67.0, 3.6, -68.1);
  ctx.quadraticCurveTo(0, -67.2, -3.6, -68.3);
  ctx.quadraticCurveTo(-8.2, -67.4, -13.2, -68.2);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, -10, -81, 11, -67, [[0, light], [0.45, base], [1, dark]]), 2.2);
  ctx.beginPath();
  ctx.moveTo(-9.8, -75.4);
  ctx.quadraticCurveTo(-5.2, -79.0, 1.0, -78.6);
  ctx.strokeStyle = 'rgba(255,247,226,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9.4, -73.8);
  ctx.quadraticCurveTo(-2.8, -72.4, 4.2, -74.2);
  ctx.moveTo(-3.8, -79.8);
  ctx.quadraticCurveTo(-2.2, -75.4, -4.6, -68.6);
  ctx.moveTo(4.2, -79.4);
  ctx.quadraticCurveTo(5.0, -75.2, 3.8, -68.8);
  ctx.strokeStyle = 'rgba(58,41,44,0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();
  [[-9.2, -73.0], [-4.2, -75.8], [1.8, -73.6], [7.2, -75.4]].forEach(([x, y]) => drawDiamond(ctx, x, y, 1.15, dot));
  drawBandanaTails(ctx, 12.0, -69.2, base, dark, light, 4.8);
  ellipsePath(ctx, 12.2, -69.2, 2.7, 2.95, 0.2);
  fillStroke(ctx, linear(ctx, 9.6, -72, 14.8, -66.4, [[0, light], [0.5, base], [1, dark]]), 1.8);
  ctx.beginPath();
  ctx.arc(12.2, -69.2, 1.35, 0.5, 2.2);
  ctx.strokeStyle = 'rgba(255,247,226,0.5)';
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

function drawBeanie(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const base = spec.hatColor ?? p.accent;
  const dark = tint(base, -0.28);
  const light = tint(base, 0.3);
  const cuff = spec.hatBandColor ?? dark;
  const cuffDark = tint(cuff, -0.22);
  const cuffLight = tint(cuff, 0.22);
  const drawPom = (cx: number, cy: number): void => {
    ellipsePath(ctx, cx, cy, 2.55, 2.45);
    fillStroke(ctx, linear(ctx, cx - 2.4, cy - 2.4, cx + 2.4, cy + 2.4, [[0, tint(base, 0.55)], [0.6, base], [1, dark]]), 1.7);
    ctx.beginPath();
    ctx.arc(cx, cy, 1.55, 0.25, 2.35);
    ctx.strokeStyle = 'rgba(255,248,230,0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  };
  const drawRibs = (cx: number, top: number, bottom: number, spread: number): void => {
    for (let offset = -spread; offset <= spread; offset += 4.6) {
      ctx.beginPath();
      ctx.moveTo(cx + offset * 0.7, top);
      ctx.quadraticCurveTo(cx + offset, (top + bottom) / 2, cx + offset * 0.94, bottom);
      ctx.strokeStyle = 'rgba(58,41,44,0.18)';
      ctx.lineWidth = 1.05;
      ctx.stroke();
    }
  };
  const drawCuff = (x: number, y: number, width: number, height: number): void => {
    roundedPath(ctx, x, y, width, height, 1.9);
    fillStroke(ctx, linear(ctx, x, y, x + width, y + height, [[0, cuffLight], [0.48, cuff], [1, cuffDark]]), 2.1);
    ctx.save();
    roundedPath(ctx, x, y, width, height, 1.9);
    ctx.clip();
    for (let px = x + 2.4; px < x + width - 1; px += 3.4) {
      strokeLine(ctx, px, y + 0.4, px, y + height - 0.2, 'rgba(58,41,44,0.22)', 0.95);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 1.05);
    ctx.lineTo(x + width - 2, y + 1.05);
    ctx.strokeStyle = 'rgba(255,248,230,0.3)';
    ctx.lineWidth = 0.95;
    ctx.stroke();
  };

  if (direction === 'up') {
    drawPom(0, -82.9);
    ctx.beginPath();
    ctx.moveTo(-13.2, -67.6);
    ctx.bezierCurveTo(-13.8, -75.4, -9.6, -80.8, 0, -81);
    ctx.bezierCurveTo(9.6, -80.8, 13.8, -75.4, 13.2, -67.6);
    ctx.quadraticCurveTo(0, -66.2, -13.2, -67.6);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -10, -81, 10, -67, [[0, light], [0.46, base], [1, dark]]), 2.25);
    drawRibs(0, -79.6, -70.8, 9.2);
    ctx.beginPath();
    ctx.moveTo(-9.6, -76.2);
    ctx.quadraticCurveTo(-6.2, -79.8, -1.4, -80.2);
    ctx.strokeStyle = 'rgba(255,248,230,0.42)';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    drawCuff(-13.7, -71.4, 27.4, 4.3);
    return;
  }

  if (direction === 'left') {
    drawPom(1.2, -82.8);
    ctx.beginPath();
    ctx.moveTo(-12.0, -67.4);
    ctx.bezierCurveTo(-13.2, -76.0, -7.6, -81.6, 1.8, -81.2);
    ctx.bezierCurveTo(9.6, -80.8, 14.2, -75.2, 13.5, -67.8);
    ctx.quadraticCurveTo(0.8, -66.4, -12.0, -67.4);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -9, -81, 12, -67, [[0, light], [0.46, base], [1, dark]]), 2.25);
    drawRibs(0.6, -79.8, -70.8, 9.0);
    ctx.beginPath();
    ctx.moveTo(-8.6, -76.2);
    ctx.quadraticCurveTo(-5.0, -79.6, -0.2, -80.1);
    ctx.strokeStyle = 'rgba(255,248,230,0.42)';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    drawCuff(-12.7, -71.4, 26.4, 4.35);
    return;
  }

  drawPom(0, -82.9);
  ctx.beginPath();
  ctx.moveTo(-13.3, -67.2);
  ctx.bezierCurveTo(-14.2, -75.6, -10.2, -80.8, 0, -81);
  ctx.bezierCurveTo(10.2, -80.8, 14.2, -75.6, 13.3, -67.2);
  ctx.quadraticCurveTo(0, -66.0, -13.3, -67.2);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, -11, -81, 11, -67, [[0, light], [0.46, base], [1, dark]]), 2.25);
  drawRibs(0, -79.6, -70.8, 9.4);
  ctx.beginPath();
  ctx.moveTo(-10.4, -75.8);
  ctx.quadraticCurveTo(-8.2, -79.2, -4.2, -80.2);
  ctx.strokeStyle = 'rgba(255,248,230,0.44)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawCuff(-13.9, -71.4, 27.8, 4.3);
}

function drawStrawHat(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const p = spec.palette;
  const straw = '#e8c97a';
  const strawDark = '#b88b48';
  const strawLight = '#f9e9b4';
  const band = spec.hatBandColor ?? p.accent;
  const bandDark = tint(band, -0.28);
  const bandLight = tint(band, 0.25);
  const weave = 'rgba(120,82,38,0.38)';

  const brimHalf = (cx: number, cy: number, rx: number, ry: number, front: boolean): void => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.closePath();
    fillStroke(ctx, front
      ? linear(ctx, cx - rx, cy, cx + rx, cy + ry, [[0, strawLight], [0.5, straw], [1, strawDark]])
      : linear(ctx, cx - rx, cy - ry, cx + rx, cy, [[0, strawDark], [0.62, straw], [1, strawLight]]), 2.0);
  };
  const brimWeave = (cx: number, cy: number, rx: number, ry: number, front: boolean): void => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    [0.76, 0.52].forEach((scale) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * scale, ry * scale, 0, 0, Math.PI * 2);
      ctx.strokeStyle = weave;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    });
    for (let i = 1; i < 14; i += 1) {
      const angle = front ? (Math.PI * i) / 14 : Math.PI + (Math.PI * i) / 14;
      const x0 = cx + Math.cos(angle) * rx * 0.82;
      const y0 = cy + Math.sin(angle) * ry * 0.82;
      const x1 = cx + Math.cos(angle) * rx * 0.96;
      const y1 = cy + Math.sin(angle) * ry * 0.96;
      strokeLine(ctx, x0, y0, x1, y1, weave, 0.85);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(74,54,36,0.62)';
    ctx.lineWidth = 1.7;
    ctx.stroke();
  };
  const bandTail = (x: number, y: number): void => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3.4, y - 0.6, x + 4.0, y + 2.8);
    ctx.lineTo(x + 3.3, y + 6.0);
    ctx.lineTo(x + 1.4, y + 5.2);
    ctx.lineTo(x + 0.8, y + 2.2);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, x, y, x + 4, y + 6, [[0, bandLight], [0.5, band], [1, bandDark]]), 1.35);
  };

  if (direction === 'up') {
    ctx.beginPath();
    ctx.ellipse(0, -70.5, 18.6, 3.35, 0, 0, Math.PI * 2);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -15, -73.8, 15, -67.2, [[0, strawLight], [0.5, straw], [1, strawDark]]), 2.05);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -70.5, 18.6, 3.35, 0, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    [0.76, 0.52].forEach((scale) => {
      ctx.beginPath();
      ctx.ellipse(0, -70.5, 18.6 * scale, 3.35 * scale, 0, 0, Math.PI * 2);
      ctx.strokeStyle = weave;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    });
    for (let i = 0; i < 22; i += 1) {
      const angle = (Math.PI * 2 * i) / 22;
      const x0 = Math.cos(angle) * 18.6 * 0.82;
      const y0 = -70.5 + Math.sin(angle) * 3.35 * 0.82;
      const x1 = Math.cos(angle) * 18.6 * 0.96;
      const y1 = -70.5 + Math.sin(angle) * 3.35 * 0.96;
      strokeLine(ctx, x0, y0, x1, y1, weave, 0.82);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-10.8, -69.9);
    ctx.bezierCurveTo(-10.8, -77.4, -6.2, -81.6, 0.2, -81.6);
    ctx.bezierCurveTo(6.6, -81.6, 10.8, -77.2, 10.8, -69.9);
    ctx.quadraticCurveTo(0, -68.6, -10.8, -69.9);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -9, -81.4, 9, -68.4, [[0, strawLight], [0.46, straw], [1, strawDark]]), 2.2);
    ctx.beginPath();
    ctx.moveTo(-8.6, -76.4);
    ctx.quadraticCurveTo(0, -74.9, 8.6, -76.4);
    ctx.moveTo(-8.0, -73.9);
    ctx.quadraticCurveTo(0, -72.6, 8.0, -73.9);
    ctx.strokeStyle = weave;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10.8, -73.4);
    ctx.quadraticCurveTo(0, -72.4, 10.8, -73.4);
    ctx.lineTo(10.8, -70.7);
    ctx.quadraticCurveTo(0, -69.7, -10.8, -70.7);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, 0, -73.8, 0, -69.6, [[0, bandLight], [0.5, band], [1, bandDark]]), 1.7);
    ctx.beginPath();
    ctx.moveTo(-8.6, -77.8);
    ctx.quadraticCurveTo(-5.4, -80.4, -0.8, -80.8);
    ctx.strokeStyle = 'rgba(255,250,226,0.5)';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    return;
  }

  if (direction === 'left') {
    brimHalf(-1.4, -70.5, 18.4, 3.3, false);
    ctx.beginPath();
    ctx.moveTo(-11.8, -69.8);
    ctx.bezierCurveTo(-11.8, -77.6, -6.8, -82.0, 0, -81.8);
    ctx.bezierCurveTo(6.6, -81.6, 10.8, -76.8, 10.8, -69.8);
    ctx.quadraticCurveTo(-0.4, -68.4, -11.8, -69.8);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -10, -81.8, 9, -68.4, [[0, strawLight], [0.46, straw], [1, strawDark]]), 2.2);
    ctx.beginPath();
    ctx.moveTo(-8.6, -76.4);
    ctx.quadraticCurveTo(0, -74.8, 8.4, -76.4);
    ctx.moveTo(-7.8, -73.9);
    ctx.quadraticCurveTo(0, -72.6, 7.6, -73.9);
    ctx.strokeStyle = weave;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-11.4, -73.4);
    ctx.quadraticCurveTo(-0.6, -72.2, 10.8, -73.4);
    ctx.lineTo(10.8, -70.7);
    ctx.quadraticCurveTo(-0.6, -69.6, -11.4, -70.7);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, 0, -73.8, 0, -69.6, [[0, bandLight], [0.5, band], [1, bandDark]]), 1.7);
    bandTail(9.2, -72.2);
    ctx.beginPath();
    ctx.moveTo(-8.8, -77.8);
    ctx.quadraticCurveTo(-5.4, -80.6, -0.6, -80.9);
    ctx.strokeStyle = 'rgba(255,250,226,0.5)';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    brimHalf(-1.4, -70.5, 18.4, 3.3, true);
    brimWeave(-1.4, -70.5, 18.4, 3.3, true);
    return;
  }

  brimHalf(0, -70.6, 18.4, 3.3, false);
  ctx.beginPath();
  ctx.moveTo(-11.0, -69.8);
  ctx.bezierCurveTo(-11.2, -77.6, -6.6, -82.0, 0, -82.0);
  ctx.bezierCurveTo(6.6, -82.0, 11.2, -77.6, 11.0, -69.8);
  ctx.quadraticCurveTo(0, -68.6, -11.0, -69.8);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, -9, -82, 9, -68, [[0, strawLight], [0.45, straw], [1, strawDark]]), 2.2);
  ctx.beginPath();
  ctx.moveTo(-8.4, -76.6);
  ctx.quadraticCurveTo(0, -75.0, 8.4, -76.6);
  ctx.moveTo(-7.8, -74.0);
  ctx.quadraticCurveTo(0, -72.7, 7.8, -74.0);
  ctx.strokeStyle = weave;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10.9, -73.3);
  ctx.quadraticCurveTo(0, -72.3, 10.9, -73.3);
  ctx.lineTo(10.7, -70.6);
  ctx.quadraticCurveTo(0, -69.6, -10.7, -70.6);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, 0, -73.6, 0, -69.4, [[0, bandLight], [0.5, band], [1, bandDark]]), 1.7);
  bandTail(8.8, -72.2);
  ctx.beginPath();
  ctx.moveTo(-8.6, -78.0);
  ctx.quadraticCurveTo(-5.4, -80.6, -0.8, -81.0);
  ctx.strokeStyle = 'rgba(255,250,226,0.5)';
  ctx.lineWidth = 1.45;
  ctx.stroke();
  brimHalf(0, -70.6, 18.4, 3.3, true);
  brimWeave(0, -70.6, 18.4, 3.3, true);
}

function drawNurseCap(ctx: CanvasRenderingContext2D, spec: CharacterSpec, direction: Direction): void {
  const white = '#fffaf0';
  const light = '#ffffff';
  const shade = '#e2d6c3';
  const pink = spec.palette.accent;
  const pinkDark = tint(pink, -0.32);
  const cross = (cx: number, cy: number, size: number): void => {
    roundedPath(ctx, cx - size * 0.31, cy - size, size * 0.62, size * 2, size * 0.16);
    fillStroke(ctx, linear(ctx, cx - size, cy - size, cx + size, cy + size, [[0, tint(pink, 0.2)], [1, pink]]), 0.9, pinkDark);
    roundedPath(ctx, cx - size, cy - size * 0.31, size * 2, size * 0.62, size * 0.16);
    fillStroke(ctx, linear(ctx, cx - size, cy - size, cx + size, cy + size, [[0, tint(pink, 0.2)], [1, pink]]), 0.9, pinkDark);
  };
  const stitch = (x0: number, y0: number, x1: number, y1: number): void => {
    ctx.save();
    ctx.setLineDash([0.9, 1.1]);
    strokeLine(ctx, x0, y0, x1, y1, 'rgba(120,94,78,0.42)', 0.8);
    ctx.restore();
  };

  if (direction === 'up') {
    ctx.beginPath();
    ctx.moveTo(-9.8, -72.6);
    ctx.bezierCurveTo(-10.4, -78.2, -5.8, -81.4, 0, -81.2);
    ctx.bezierCurveTo(6.0, -81.2, 10.4, -78.0, 10.6, -72.6);
    ctx.quadraticCurveTo(0, -70.4, -9.8, -72.6);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -8, -81, 8, -70, [[0, light], [0.55, white], [1, shade]]), 2.1);
    ctx.beginPath();
    ctx.moveTo(0, -80.8);
    ctx.quadraticCurveTo(0.8, -76, 0.2, -71.2);
    ctx.moveTo(-6.8, -76.8);
    ctx.quadraticCurveTo(0, -75.4, 6.8, -76.8);
    ctx.strokeStyle = 'rgba(120,94,78,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    stitch(-7.4, -73.6, 7.4, -73.6);
    return;
  }

  if (direction === 'left') {
    ctx.beginPath();
    ctx.moveTo(-8.8, -72.8);
    ctx.bezierCurveTo(-9.8, -78.2, -5.0, -81.4, 1.0, -81.0);
    ctx.bezierCurveTo(6.4, -80.6, 9.8, -77.4, 9.4, -73.2);
    ctx.quadraticCurveTo(0.4, -70.8, -8.8, -72.8);
    ctx.closePath();
    fillStroke(ctx, linear(ctx, -7, -81, 8, -70.6, [[0, light], [0.55, white], [1, shade]]), 2.1);
    ctx.beginPath();
    ctx.moveTo(-6.6, -75.8);
    ctx.quadraticCurveTo(-0.4, -74.6, 7.0, -76.0);
    ctx.strokeStyle = 'rgba(120,94,78,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    stitch(-6.6, -73.2, 7.6, -73.6);
    cross(-1.2, -76.8, 1.9);
    return;
  }

  ctx.beginPath();
  ctx.moveTo(-9.4, -72.6);
  ctx.bezierCurveTo(-10.2, -77.8, -5.8, -81.0, 0.4, -80.9);
  ctx.bezierCurveTo(6.8, -80.8, 10.2, -77.6, 10.4, -72.8);
  ctx.quadraticCurveTo(5.8, -70.6, 0.4, -71.0);
  ctx.quadraticCurveTo(-4.6, -70.6, -9.4, -72.6);
  ctx.closePath();
  fillStroke(ctx, linear(ctx, -8, -81, 8, -70, [[0, light], [0.52, white], [1, shade]]), 2.1);
  ctx.beginPath();
  ctx.moveTo(-7.4, -75.6);
  ctx.quadraticCurveTo(0.2, -74.4, 7.6, -75.8);
  ctx.strokeStyle = 'rgba(120,94,78,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  stitch(-7.2, -73.0, 7.8, -73.4);
  cross(0.2, -76.9, 1.95);
}
