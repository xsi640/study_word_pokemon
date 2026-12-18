import Phaser from 'phaser';

type Ctx = CanvasRenderingContext2D;
type TextureDrawer = (ctx: Ctx, width: number, height: number) => void;
type Stop = readonly [number, string];
type Point = readonly [number, number];

const TAU = Math.PI * 2;
const TILE_ART_SIZE = 192;

const C = {
  cream: '#fff8e6',
  ivory: '#fffdf4',
  parchment: '#f5e8c9',
  linen: '#ead9bf',
  sage: '#78b993',
  sageLight: '#b6dda6',
  sagePale: '#d9ebc3',
  mint: '#9ad8b5',
  leaf: '#5f9f75',
  leafDeep: '#2f6b61',
  leafCool: '#427b7c',
  sky: '#79c4cf',
  skyLight: '#b9e8e6',
  skyDeep: '#3a8fa4',
  ocean: '#2f7f99',
  sand: '#e8c38c',
  sandLight: '#f6e2bd',
  apricot: '#efc795',
  terracotta: '#c98e5e',
  coral: '#e07b63',
  coralLight: '#f2a58d',
  coralDeep: '#b9554f',
  rose: '#e9a38f',
  blush: '#f4c7bb',
  gold: '#f3c96b',
  goldLight: '#ffe9ac',
  goldDeep: '#c69746',
  amber: '#e8a95c',
  blue: '#5e78b8',
  blueLight: '#a8b9e5',
  blueDeep: '#3d4b6e',
  violet: '#8a82b4',
  lilac: '#c8bede',
  shadow: '#31545e',
  purpleShadow: '#3d4b6e',
  wood: '#a8714e',
  woodLight: '#d8aa79',
  woodPale: '#eed2aa',
  woodDeep: '#704b3a',
  stone: '#b7c3c2',
  stoneLight: '#e4e4d9',
  stoneMid: '#93a3a7',
  stoneDark: '#607681',
  slate: '#4d606e',
  moss: '#6ea07c'
} as const;

export const WORLD_ART = {
  grass: ['art_grass_0', 'art_grass_1', 'art_grass_2', 'art_grass_3'],
  tallGrass: ['art_tallgrass_0', 'art_tallgrass_1', 'art_tallgrass_2', 'art_tallgrass_3'],
  meadow: ['art_meadow_0', 'art_meadow_1'],
  water: ['art_water_0', 'art_water_1', 'art_water_2', 'art_water_3'],
  path: ['art_path_0', 'art_path_1', 'art_path_2'],
  stone: ['art_stone_0', 'art_stone_1'],
  plaza: ['art_plaza_0', 'art_plaza_1'],
  caveFloor: ['art_cave_floor_0', 'art_cave_floor_1', 'art_cave_floor_2'],
  caveWall: ['art_cave_wall_0', 'art_cave_wall_1', 'art_cave_wall_2'],
  trees: ['art_tree_0', 'art_tree_1', 'art_tree_2', 'art_tree_3'],
  flowers: ['art_flower_0', 'art_flower_1', 'art_flower_2'],
  rocks: ['art_rock_0', 'art_rock_1', 'art_rock_2'],
  indoor: {
    floors: ['art_indoor_floor_0', 'art_indoor_floor_1'],
    wall: 'art_indoor_wall',
    door: 'art_indoor_door'
  },
  buildings: {
    house: 'art_building_house',
    lab: 'art_building_lab',
    center: 'art_building_center',
    mart: 'art_building_mart',
    gym: 'art_building_gym',
    museum: 'art_building_museum'
  },
  props: {
    sign: 'art_prop_sign',
    lamp: 'art_prop_lamp',
    cave: 'art_prop_cave',
    altar: {
      locked: 'art_altar_locked',
      unlocked: 'art_altar_unlocked',
      claimed: 'art_altar_claimed'
    },
    waygate: {
      locked: 'art_waygate_locked',
      unlocked: 'art_waygate_unlocked'
    }
  },
  wildHint: 'art_wild_hint'
};

function rgba(hex: string, alpha: number): string {
  const value = parseInt(hex.slice(1), 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function mixHex(first: string, second: string, amount: number): string {
  const a = parseInt(first.slice(1), 16);
  const b = parseInt(second.slice(1), 16);
  const t = Math.max(0, Math.min(1, amount));
  const channel = (shift: number): number => {
    const av = (a >> shift) & 255;
    const bv = (b >> shift) & 255;
    return Math.round(av + (bv - av) * t);
  };
  const red = channel(16);
  const green = channel(8);
  const blue = channel(0);
  return `#${((1 << 24) | (red << 16) | (green << 8) | blue).toString(16).slice(1)}`;
}

function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function linear(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: readonly Stop[]): CanvasGradient {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  return gradient;
}

function radial(
  ctx: Ctx,
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  stops: readonly Stop[]
): CanvasGradient {
  const gradient = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  return gradient;
}

function softStroke(ctx: Ctx, color: string, alpha = 0.42, width = 1.5): void {
  ctx.strokeStyle = rgba(color, Math.min(0.62, alpha));
  ctx.lineWidth = Math.min(2.2, width);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function roundRectPath(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.max(0, Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fillRound(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string | CanvasGradient,
  stroke = '',
  strokeWidth = 0,
  strokeAlpha = 0.42
): void {
  roundRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && strokeWidth > 0) {
    ctx.save();
    softStroke(ctx, stroke, strokeAlpha, strokeWidth);
    ctx.stroke();
    ctx.restore();
  }
}

function oval(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
  stroke = '',
  strokeWidth = 0,
  rotation = 0,
  strokeAlpha = 0.4
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rotation, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && strokeWidth > 0) {
    ctx.save();
    softStroke(ctx, stroke, strokeAlpha, strokeWidth);
    ctx.stroke();
    ctx.restore();
  }
}

function polygonPath(ctx: Ctx, points: readonly Point[]): void {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function fillPoly(ctx: Ctx, points: readonly Point[], fill: string | CanvasGradient, stroke = '', strokeWidth = 0, strokeAlpha = 0.42): void {
  polygonPath(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && strokeWidth > 0) {
    ctx.save();
    softStroke(ctx, stroke, strokeAlpha, strokeWidth);
    ctx.stroke();
    ctx.restore();
  }
}

function smoothThrough(ctx: Ctx, points: readonly Point[], closed = false): void {
  if (points.length === 0) return;
  ctx.beginPath();
  if (points.length === 1) {
    ctx.moveTo(points[0][0], points[0][1]);
    return;
  }
  if (closed) {
    const last = points[points.length - 1];
    const first = points[0];
    ctx.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2);
    for (let index = 0; index < points.length; index += 1) {
      const current = points[index];
      const next = points[(index + 1) % points.length];
      ctx.quadraticCurveTo(current[0], current[1], (current[0] + next[0]) / 2, (current[1] + next[1]) / 2);
    }
    ctx.closePath();
    return;
  }
  ctx.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    ctx.quadraticCurveTo(current[0], current[1], (current[0] + next[0]) / 2, (current[1] + next[1]) / 2);
  }
  const tail = points[points.length - 1];
  ctx.lineTo(tail[0], tail[1]);
}

function strokeCurve(ctx: Ctx, points: readonly Point[], color: string, alpha = 0.42, width = 1.4, closed = false): void {
  ctx.save();
  smoothThrough(ctx, points, closed);
  softStroke(ctx, color, alpha, width);
  ctx.stroke();
  ctx.restore();
}

function blobPath(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, seed: number, lobes = 9, wobble = 0.1): void {
  const random = mulberry32(seed);
  const points: Point[] = [];
  for (let index = 0; index < lobes; index += 1) {
    const angle = (index / lobes) * TAU + (random() - 0.5) * 0.22;
    const variance = 1 + (random() - 0.5) * wobble * 2;
    points.push([cx + Math.cos(angle) * rx * variance, cy + Math.sin(angle) * ry * variance]);
  }
  smoothThrough(ctx, points, true);
}

function fillBlob(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  fill: string | CanvasGradient,
  lobes = 9,
  wobble = 0.1,
  stroke = '',
  strokeWidth = 0,
  strokeAlpha = 0.36
): void {
  blobPath(ctx, cx, cy, rx, ry, seed, lobes, wobble);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && strokeWidth > 0) {
    ctx.save();
    softStroke(ctx, stroke, strokeAlpha, strokeWidth);
    ctx.stroke();
    ctx.restore();
  }
}

function softGlow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, alpha: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(0.1, rx));
  ctx.fillStyle = radial(ctx, 0, 0, 0, rx, [
    [0, rgba(color, alpha)],
    [0.42, rgba(color, alpha * 0.48)],
    [1, rgba(color, 0)]
  ]);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function groundShadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, alpha = 0.24): void {
  softGlow(ctx, cx + rx * 0.08, cy + 1, rx * 1.18, ry * 1.75, C.shadow, alpha);
  softGlow(ctx, cx - rx * 0.08, cy + 1, rx * 0.92, ry * 1.35, C.purpleShadow, alpha * 0.62);
  softGlow(ctx, cx + rx * 0.07, cy + 2, rx * 0.62, ry * 0.9, '#203f4a', alpha * 0.55);
}

function drawLeaf(
  ctx: Ctx,
  x: number,
  y: number,
  length: number,
  width: number,
  angle: number,
  light: string,
  mid: string,
  deep: string,
  vein = true
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.26, -width * 0.78, length * 0.7, -width * 0.62, length, 0);
  ctx.bezierCurveTo(length * 0.68, width * 0.54, length * 0.24, width * 0.72, 0, 0);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, -width * 0.7, length * 0.72, width * 0.6, [
    [0, light],
    [0.46, mid],
    [1, deep]
  ]);
  ctx.fill();
  ctx.save();
  softStroke(ctx, deep, 0.28, 0.9);
  ctx.stroke();
  ctx.restore();
  if (vein && length >= 9) {
    ctx.save();
    softStroke(ctx, C.cream, 0.44, 0.9);
    ctx.beginPath();
    ctx.moveTo(length * 0.08, 0);
    ctx.quadraticCurveTo(length * 0.46, -width * 0.08, length * 0.88, 0);
    ctx.stroke();
    ctx.strokeStyle = rgba(C.cream, 0.22);
    ctx.lineWidth = 0.8;
    for (let index = 0; index < 2; index += 1) {
      const base = length * (0.3 + index * 0.24);
      ctx.beginPath();
      ctx.moveTo(base, 0);
      ctx.quadraticCurveTo(base + length * 0.1, -width * 0.22, base + length * 0.2, -width * 0.34);
      ctx.moveTo(base, 0);
      ctx.quadraticCurveTo(base + length * 0.1, width * 0.19, base + length * 0.19, width * 0.28);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawSparkle(ctx: Ctx, cx: number, cy: number, radius: number, color: string, alpha = 0.86, rotation = 0): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(radius * 0.15, -radius * 0.15, radius, 0);
  ctx.quadraticCurveTo(radius * 0.15, radius * 0.15, 0, radius);
  ctx.quadraticCurveTo(-radius * 0.15, radius * 0.15, -radius, 0);
  ctx.quadraticCurveTo(-radius * 0.15, -radius * 0.15, 0, -radius);
  ctx.fillStyle = rgba(color, alpha);
  ctx.fill();
  ctx.restore();
}

function wrapPoint(x: number, y: number, margin: number, width: number, height: number, draw: (nx: number, ny: number) => void): void {
  for (let oy = -height; oy <= height; oy += height) {
    for (let ox = -width; ox <= width; ox += width) {
      const nx = x + ox;
      const ny = y + oy;
      if (nx + margin < 0 || nx - margin > width || ny + margin < 0 || ny - margin > height) continue;
      draw(nx, ny);
    }
  }
}

function drawBlossom(
  ctx: Ctx,
  cx: number,
  cy: number,
  radius: number,
  petalLight: string,
  petalMid: string,
  eye: string,
  seed: number,
  petals = 5
): void {
  const random = mulberry32(seed);
  ctx.save();
  for (let index = 0; index < petals; index += 1) {
    const angle = (index / petals) * TAU + (random() - 0.5) * 0.15;
    const px = cx + Math.cos(angle) * radius * 0.52;
    const py = cy + Math.sin(angle) * radius * 0.52;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(radius * 0.3, -radius * 0.56, radius * 0.86, -radius * 0.48, radius * 0.92, 0);
    ctx.bezierCurveTo(radius * 0.82, radius * 0.46, radius * 0.3, radius * 0.5, 0, 0);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, -radius * 0.5, radius, radius * 0.45, [
      [0, petalLight],
      [0.6, petalMid],
      [1, mixHex(petalMid, C.purpleShadow, 0.24)]
    ]);
    ctx.fill();
    ctx.restore();
  }
  oval(ctx, cx, cy, radius * 0.26, radius * 0.26, radial(ctx, cx - radius * 0.08, cy - radius * 0.1, 0, radius * 0.3, [
    [0, C.goldLight],
    [0.55, eye],
    [1, mixHex(eye, C.coralDeep, 0.35)]
  ]));
  oval(ctx, cx - radius * 0.07, cy - radius * 0.08, radius * 0.07, radius * 0.07, rgba(C.cream, 0.78));
  ctx.restore();
}

function drawStipple(ctx: Ctx, x: number, y: number, width: number, height: number, seed: number, count: number, light: string, dark: string, alpha = 0.16, wrap = false): void {
  const random = mulberry32(seed);
  for (let index = 0; index < count; index += 1) {
    const px = x + random() * width;
    const py = y + random() * height;
    const size = 0.7 + random() * 1.5;
    const color = index % 2 === 0 ? light : dark;
    const a = alpha * (0.45 + random() * 0.7);
    if (wrap) {
      wrapPoint(px, py, 3, width, height, (nx, ny) => oval(ctx, nx, ny, size * 1.4, size, rgba(color, a)));
    } else {
      oval(ctx, px, py, size * 1.4, size, rgba(color, a));
    }
  }
}

function fillTileBase(ctx: Ctx, width: number, height: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
}

function wrapWashes(
  ctx: Ctx,
  width: number,
  height: number,
  seed: number,
  colors: readonly string[],
  count: number,
  minRadius: number,
  maxRadius: number,
  alpha: number
): void {
  const random = mulberry32(seed);
  for (let index = 0; index < count; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = minRadius + random() * (maxRadius - minRadius);
    const ry = rx * (0.62 + random() * 0.52);
    const color = colors[index % colors.length];
    const strength = alpha * (0.6 + random() * 0.65);
    wrapPoint(x, y, rx * 1.25, width, height, (nx, ny) => {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = radial(ctx, 0, 0, 0, rx, [
        [0, rgba(color, strength)],
        [0.55, rgba(color, strength * 0.52)],
        [1, rgba(color, 0)]
      ]);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
  }
}

function drawGrassBlade(
  ctx: Ctx,
  x: number,
  y: number,
  length: number,
  lean: number,
  width: number,
  base: string,
  tip: string,
  alpha: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - width / 2, y);
  ctx.quadraticCurveTo(x + lean * 0.28 - width * 0.32, y - length * 0.52, x + lean, y - length);
  ctx.quadraticCurveTo(x + lean * 0.62 + width * 0.38, y - length * 0.42, x + width / 2, y);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x, y, x + lean, y - length, [
    [0, rgba(base, alpha)],
    [0.58, rgba(mixHex(base, tip, 0.46), alpha * 0.9)],
    [1, rgba(tip, alpha)]
  ]);
  ctx.fill();
  ctx.restore();
}

function drawSineRibbon(
  ctx: Ctx,
  width: number,
  baseY: number,
  amplitude: number,
  cycles: number,
  phase: number,
  color: string,
  alpha: number,
  lineWidth: number
): void {
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x <= width; x += 4) {
    const y = baseY + Math.sin((x / width) * TAU * cycles + phase) * amplitude;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = Math.min(2.2, lineWidth);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawGrassTile(ctx: Ctx, width: number, height: number, variant: number): void {
  fillTileBase(ctx, width, height, '#9bc8a3');
  wrapWashes(ctx, width, height, 0x3100 + variant * 71, ['#d7e8b7', '#f1e8b7', '#73ab96', '#a4cfb1', '#88bca8'], 9, 38, 92, 0.3);

  const random = mulberry32(0x4200 + variant * 113);
  const blades: Array<[string, string]> = [
    ['#5f947c', '#9dcca0'],
    ['#6ba082', '#c1dda9'],
    ['#73ab92', '#d9e8b5'],
    ['#508d7d', '#8cc3a3']
  ];
  for (let cluster = 0; cluster < 18; cluster += 1) {
    const cx = random() * width;
    const cy = random() * height;
    const count = 3 + Math.floor(random() * 3);
    for (let blade = 0; blade < count; blade += 1) {
      const bx = cx + (random() - 0.5) * 16;
      const by = cy + (random() - 0.5) * 10;
      const length = 9 + random() * 13;
      const lean = (random() - 0.5) * 11;
      const bladeWidth = 2.2 + random() * 1.9;
      const bladeAlpha = 0.42 + random() * 0.2;
      const [base, tip] = blades[(cluster + blade) % blades.length];
      wrapPoint(bx, by, 20, width, height, (nx, ny) => drawGrassBlade(ctx, nx, ny, length, lean, bladeWidth, base, tip, bladeAlpha));
    }
  }

  for (let index = 0; index < 13; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const gold = index % 3 === 0;
    const leafLength = 8 + random() * 4;
    const leafWidth = 3.5 + random() * 1.2;
    const leafAngle = -0.7 + random() * 1.4;
    wrapPoint(x, y, 9, width, height, (nx, ny) => {
      drawLeaf(ctx, nx - 3, ny + 2, leafLength, leafWidth, leafAngle, gold ? '#d8e7b0' : '#c5dfb6', gold ? '#c7d896' : '#96c7a7', '#6a9d89', false);
    });
  }

  for (let index = 0; index < 18; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const color = index % 4 === 0 ? C.cream : index % 4 === 1 ? C.goldLight : index % 4 === 2 ? C.coralLight : C.skyLight;
    const dotX = 2.4 + random() * 1.5;
    const dotY = 1.8 + random() * 1.1;
    wrapPoint(x, y, 6, width, height, (nx, ny) => {
      oval(ctx, nx, ny, dotX, dotY, rgba(color, 0.52));
      oval(ctx, nx - 2.2, ny + 1.4, 2.1, 1.4, rgba('#7cb397', 0.32));
    });
  }
  drawStipple(ctx, 0, 0, width, height, 0x4300 + variant * 29, 45, C.goldLight, C.leafDeep, 0.14, true);
}

function drawTallGrassTile(ctx: Ctx, width: number, height: number, variant: number): void {
  fillTileBase(ctx, width, height, '#75ab8c');
  wrapWashes(ctx, width, height, 0x5200 + variant * 83, ['#a7d3a5', '#4f8e7b', '#c6dcab', '#8fc6ad', '#e9e3b4'], 10, 34, 86, 0.34);

  const random = mulberry32(0x6100 + variant * 127);
  const tones: Array<[string, string]> = [
    ['#3f786f', '#7fb49a'],
    ['#4f8978', '#a7d0a4'],
    ['#5d9982', '#c6dfa9'],
    ['#3d716e', '#8abca5']
  ];
  for (let cluster = 0; cluster < 17; cluster += 1) {
    const cx = random() * width;
    const cy = 18 + random() * (height - 20);
    const count = 4 + Math.floor(random() * 3);
    for (let blade = 0; blade < count; blade += 1) {
      const offset = blade - count / 2;
      const bx = cx + offset * 5.4 + (random() - 0.5) * 5;
      const length = 20 + random() * 22;
      const lean = offset * 3.8 + (random() - 0.5) * 9;
      const bladeWidth = 3.4 + random() * 2.2;
      const bladeAlpha = 0.68 + random() * 0.17;
      const [base, tip] = tones[(cluster + blade) % tones.length];
      wrapPoint(bx, cy, 35, width, height, (nx, ny) => {
        drawGrassBlade(ctx, nx, ny, length, lean, bladeWidth, base, tip, bladeAlpha);
      });
    }
  }

  for (let index = 0; index < 22; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const warm = index % 3 === 0;
    const length = 11 + random() * 8;
    const lean = (random() - 0.5) * 8;
    wrapPoint(x, y, 18, width, height, (nx, ny) => {
      drawGrassBlade(ctx, nx, ny, length, lean, 2.4, warm ? '#9fc89c' : '#6ca48b', warm ? '#f1e5ac' : '#d2e8b6', 0.55);
    });
  }
  for (let index = 0; index < 9; index += 1) {
    const x = random() * width;
    const y = random() * height;
    wrapPoint(x, y, 7, width, height, (nx, ny) => {
      oval(ctx, nx, ny, 2.6, 2.2, rgba(index % 2 === 0 ? C.goldLight : C.cream, 0.64));
      oval(ctx, nx - 0.6, ny - 0.7, 1.2, 1.0, rgba(C.gold, 0.7));
    });
  }
  drawStipple(ctx, 0, 0, width, height, 0x6200 + variant * 31, 34, C.sagePale, C.leafDeep, 0.13, true);
}

function drawMeadowTile(ctx: Ctx, width: number, height: number, variant: number): void {
  fillTileBase(ctx, width, height, '#a5cfa5');
  wrapWashes(ctx, width, height, 0x7200 + variant * 97, ['#e4e8b8', '#c4dfb2', '#79b097', '#f0d9b4', '#99cba9'], 10, 36, 90, 0.3);

  const random = mulberry32(0x8300 + variant * 109);
  for (let index = 0; index < 38; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const light = index % 2 === 0;
    const length = 9 + random() * 10;
    const lean = (random() - 0.5) * 9;
    wrapPoint(x, y, 17, width, height, (nx, ny) => {
      drawGrassBlade(ctx, nx, ny, length, lean, 2.1, light ? '#72ab93' : '#5e9a83', light ? '#c9e2ae' : '#b7d9ad', 0.46);
    });
  }

  const palettes: Array<[string, string, string]> = [
    [C.coralLight, C.coral, C.gold],
    [C.cream, C.blush, C.goldDeep],
    [C.goldLight, C.gold, C.coralDeep],
    [C.lilac, C.violet, C.gold],
    [C.ivory, C.skyLight, C.skyDeep]
  ];
  for (let index = 0; index < 12; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = 4.4 + random() * 3.1;
    const palette = palettes[(index + variant) % palettes.length];
    const leftAngle = -0.9 + random() * 0.8;
    const rightAngle = 0.35 + random() * 0.7;
    wrapPoint(x, y, 14, width, height, (nx, ny) => {
      drawLeaf(ctx, nx - 5, ny + 5, 9, 3.7, leftAngle, '#c7e1b5', '#83b79d', '#5b9483', false);
      drawLeaf(ctx, nx + 2, ny + 6, 8, 3.2, rightAngle, '#cbe3b7', '#84b89d', '#5b9483', false);
      drawBlossom(ctx, nx, ny, radius, palette[0], palette[1], palette[2], 0x8400 + index * 17 + variant * 7, 5);
    });
  }
  for (let index = 0; index < 16; index += 1) {
    const x = random() * width;
    const y = random() * height;
    wrapPoint(x, y, 6, width, height, (nx, ny) => {
      const color = index % 3 === 0 ? C.cream : index % 3 === 1 ? C.goldLight : C.blush;
      oval(ctx, nx, ny, 2.2, 1.9, rgba(color, 0.66));
      oval(ctx, nx - 0.5, ny - 0.5, 0.9, 0.8, rgba(C.gold, 0.58));
    });
  }
  drawStipple(ctx, 0, 0, width, height, 0x8500 + variant * 37, 26, C.cream, C.leafDeep, 0.12, true);
}

function drawWaterTile(ctx: Ctx, width: number, height: number, frame: number): void {
  fillTileBase(ctx, width, height, '#56b4c2');
  wrapWashes(ctx, width, height, 0x9300, ['#b4e8e2', '#2e819d', '#4fc0c8', '#3d9bae', '#75d2d0'], 9, 42, 102, 0.38);
  const phase = (frame / 4) * TAU + 0.35;

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  for (let row = 0; row < 4; row += 1) {
    const baseY = 22 + row * 48;
    drawSineRibbon(ctx, width, baseY, 6.5, 2, phase + row * 0.85, C.ocean, 0.23, 2.2);
    drawSineRibbon(ctx, width, baseY + 4, 5.2, 2, phase + row * 0.85 + 0.32, C.skyLight, 0.42, 1.9);
    drawSineRibbon(ctx, width, baseY + 7, 3.4, 2, phase + row * 0.85 + 0.55, C.cream, 0.44, 1.3);
  }
  ctx.restore();

  const random = mulberry32(0x9400 + frame * 41);
  for (let index = 0; index < 16; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 7 + random() * 14;
    const ry = 2.2 + random() * 3.2;
    const light = index % 3 !== 0;
    wrapPoint(x, y, rx + 4, width, height, (nx, ny) => {
      ctx.save();
      ctx.strokeStyle = rgba(light ? C.cream : C.ocean, light ? 0.38 : 0.2);
      ctx.lineWidth = light ? 1.3 : 1.8;
      ctx.beginPath();
      ctx.ellipse(nx, ny, rx, ry, -0.06, 0.12, Math.PI - 0.1);
      ctx.stroke();
      ctx.restore();
    });
  }

  for (let index = 0; index < 14; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const size = 1.6 + random() * 2;
    const sparkleAngle = random() * 0.5;
    const sparkleAlpha = 0.68 + random() * 0.22;
    wrapPoint(x, y, size + 2, width, height, (nx, ny) => {
      softGlow(ctx, nx, ny, size * 5, size * 3.4, C.cream, 0.15);
      drawSparkle(ctx, nx, ny, size * 1.8, C.ivory, sparkleAlpha, sparkleAngle);
    });
  }

  for (let index = 0; index < 14; index += 1) {
    const x = random() * width;
    const y = random() * height;
    wrapPoint(x, y, 12, width, height, (nx, ny) => {
      oval(ctx, nx, ny, 5 + random() * 6, 1.2 + random() * 1.5, rgba(index % 2 === 0 ? C.skyLight : C.ocean, 0.22));
    });
  }
}

function drawPathTile(ctx: Ctx, width: number, height: number, variant: number): void {
  fillTileBase(ctx, width, height, '#e6cc9f');
  wrapWashes(ctx, width, height, 0xa200 + variant * 73, ['#fff0cd', '#d1b48b', '#f2d6a5', '#c6d0c1', '#f7e3bb'], 10, 36, 88, 0.31);

  for (let row = 0; row < 2; row += 1) {
    drawSineRibbon(ctx, width, 46 + row * 88, 5.5, 1, 0.7 + row * 1.8 + variant * 0.6, C.terracotta, 0.14, 2.1);
    drawSineRibbon(ctx, width, 50 + row * 88, 3.2, 1, 0.95 + row * 1.8 + variant * 0.6, C.sandLight, 0.31, 1.8);
  }

  const random = mulberry32(0xa300 + variant * 131);
  for (let index = 0; index < 32; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 2.2 + random() * 5.1;
    const ry = rx * (0.5 + random() * 0.35);
    const rotation = random() * Math.PI;
    const warm = index % 3 === 0;
    const seed = 0xa310 + index * 19;
    wrapPoint(x, y, rx + 4, width, height, (nx, ny) => {
      softGlow(ctx, nx + 1.5, ny + 2, rx * 1.5, ry * 1.4, C.purpleShadow, 0.13);
      fillBlob(ctx, nx, ny, rx, ry, seed, linear(ctx, nx - rx, ny - ry, nx + rx, ny + ry, [
        [0, warm ? '#f8e4bc' : '#e8ddca'],
        [0.55, warm ? '#d5b48a' : '#bfc8c3'],
        [1, warm ? '#b19473' : '#98a8ad']
      ]), 7, 0.12, C.stoneDark, 0.8, 0.22);
      oval(ctx, nx - rx * 0.25, ny - ry * 0.3, rx * 0.38, ry * 0.22, rgba(C.cream, 0.48), '', 0, rotation);
    });
  }

  for (let index = 0; index < 16; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const color = index % 3 === 0 ? C.cream : index % 3 === 1 ? C.apricot : C.sandLight;
    const rx = 1.2 + random() * 1.8;
    wrapPoint(x, y, 5, width, height, (nx, ny) => oval(ctx, nx, ny, rx * 1.6, rx, rgba(color, 0.6)));
  }

  for (let index = 0; index < 5; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const lean = (random() - 0.5) * 7;
    wrapPoint(x, y, 16, width, height, (nx, ny) => {
      drawGrassBlade(ctx, nx, ny, 8, lean - 4, 2, '#77a888', '#c2dbaa', 0.48);
      drawGrassBlade(ctx, nx + 2, ny + 1, 7, lean + 4, 1.9, '#699a83', '#b6d5a6', 0.42);
    });
  }
  drawStipple(ctx, 0, 0, width, height, 0xa400 + variant * 37, 52, C.cream, C.terracotta, 0.15, true);
}

function drawStoneTile(ctx: Ctx, width: number, height: number, variant: number): void {
  fillTileBase(ctx, width, height, '#b9c6c2');
  wrapWashes(ctx, width, height, 0xb200 + variant * 79, ['#e9e7d9', '#889d9f', '#d6cbb4', '#72929a', '#f1e7c8'], 10, 40, 98, 0.29);

  const random = mulberry32(0xb300 + variant * 139);
  for (let index = 0; index < 7; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 28 + random() * 28;
    const ry = rx * (0.48 + random() * 0.28);
    const seed = 0xb320 + index * 23 + variant * 7;
    const cool = index % 3 === 0;
    wrapPoint(x, y, rx + 8, width, height, (nx, ny) => {
      softGlow(ctx, nx + 3, ny + 4, rx * 1.12, ry * 1.2, C.purpleShadow, 0.11);
      fillBlob(ctx, nx, ny, rx, ry, seed, linear(ctx, nx - rx, ny - ry, nx + rx, ny + ry, [
        [0, cool ? '#dce7e1' : '#e9e1cf'],
        [0.55, cool ? '#b2c6c3' : '#c9c6b7'],
        [1, cool ? '#839da2' : '#a5a79d']
      ]), 8, 0.08, cool ? '#6d8d95' : '#968e80', 1.0, 0.3);
      strokeCurve(ctx, [[nx - rx * 0.54, ny - ry * 0.2], [nx - rx * 0.18, ny - ry * 0.45], [nx + rx * 0.24, ny - ry * 0.42]], C.cream, 0.34, 1.2);
      strokeCurve(ctx, [[nx - rx * 0.2, ny + ry * 0.08], [nx + rx * 0.1, ny - ry * 0.05], [nx + rx * 0.38, ny + ry * 0.18]], '#6d858a', 0.24, 1.0);
    });
  }

  for (let index = 0; index < 11; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 3 + random() * 6;
    const seed = 0xb360 + index * 11 + variant * 5;
    wrapPoint(x, y, rx + 6, width, height, (nx, ny) => {
      softGlow(ctx, nx + 1.2, ny + 1.8, rx * 1.3, rx, C.purpleShadow, 0.13);
      fillBlob(ctx, nx, ny, rx, rx * 0.62, seed, linear(ctx, nx - rx, ny - rx, nx + rx, ny + rx, [
        [0, '#f0e8d4'],
        [0.5, '#bdc7bd'],
        [1, '#7f9a9d']
      ]), 7, 0.14, C.stoneDark, 0.8, 0.25);
      oval(ctx, nx - rx * 0.28, ny - rx * 0.25, rx * 0.35, rx * 0.18, rgba(C.cream, 0.44), '', 0, -0.3);
    });
  }

  for (let index = 0; index < 5; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const seed = 0xb390 + index * 13;
    wrapPoint(x, y, 24, width, height, (nx, ny) => {
      const rx = 12 + random() * 8;
      const ry = rx * 0.48;
      fillBlob(ctx, nx, ny, rx, ry, seed, radial(ctx, nx - rx * 0.3, ny - ry * 0.4, 1, rx, [
        [0, rgba(C.sageLight, 0.66)],
        [0.58, rgba(C.moss, 0.46)],
        [1, rgba(C.leafDeep, 0.12)]
      ]), 8, 0.16);
      drawLeaf(ctx, nx - 4, ny + 1, 9, 3.8, -1.1, '#c8e0af', '#81b295', '#4f8a80', false);
      drawLeaf(ctx, nx + 1, ny + 2, 8, 3.3, -0.1, '#d2e6b8', '#8bbb9b', '#4f8a80', false);
    });
  }
  drawStipple(ctx, 0, 0, width, height, 0xb400 + variant * 41, 62, C.cream, C.slate, 0.17, true);
}

function drawPlazaTile(ctx: Ctx, width: number, height: number, variant: number): void {
  fillTileBase(ctx, width, height, '#e7deca');
  wrapWashes(ctx, width, height, 0xc200 + variant * 101, ['#fff4d8', '#d4c7ae', '#d7e2d8', '#f0d5b1', '#bfd3d2'], 10, 36, 92, 0.28);

  for (let row = 0; row < 2; row += 1) {
    const offset = row * 8;
    for (let column = 0; column < 3; column += 1) {
      const cx = column * 64 + 32 + offset;
      const cy = 48 + row * 96;
      wrapPoint(cx, cy, 51, width, height, (nx, ny) => {
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(Math.PI / 4);
        fillRound(ctx, -28, -28, 56, 56, 11, linear(ctx, -28, -28, 28, 28, [
          [0, 'rgba(255, 249, 231, 0.48)'],
          [0.52, 'rgba(214, 223, 209, 0.26)'],
          [1, 'rgba(140, 169, 170, 0.17)']
        ]), C.terracotta, 1.1, 0.24);
        fillRound(ctx, -19, -19, 38, 38, 8, '', rgba(C.skyDeep, 0.38), 1.0, 0.38);
        oval(ctx, 0, 0, 6, 6, radial(ctx, -2, -2, 0, 7, [[0, rgba(C.goldLight, 0.8)], [1, rgba(C.terracotta, 0.38)]]));
        oval(ctx, 0, 0, 2.2, 2.2, rgba(C.ivory, 0.78));
        ctx.restore();
      });
    }
  }

  for (let index = 0; index < 24; index += 1) {
    const x = randomSeed(0xc300, variant, index, width);
    const y = randomSeed(0xc400, variant, index, height);
    const color = index % 4 === 0 ? C.coral : index % 4 === 1 ? C.skyDeep : index % 4 === 2 ? C.gold : C.sage;
    wrapPoint(x, y, 4, width, height, (nx, ny) => {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate((index * 0.77 + variant) % TAU);
      fillPoly(ctx, [[-2.6, -1.2], [1.6, -2.3], [2.8, 0.8], [-1.6, 2.2]], rgba(color, 0.3));
      ctx.restore();
    });
  }
  drawStipple(ctx, 0, 0, width, height, 0xc500 + variant * 43, 58, C.ivory, C.terracotta, 0.14, true);
}

function randomSeed(seed: number, variant: number, index: number, max: number): number {
  const random = mulberry32(seed + variant * 97 + index * 53);
  return random() * max;
}

function drawCaveFloorTile(ctx: Ctx, width: number, height: number, variant: number): void {
  fillTileBase(ctx, width, height, '#536b79');
  wrapWashes(ctx, width, height, 0xd200 + variant * 89, ['#8ca4aa', '#344e62', '#6b8594', '#6d8e96', '#b6ae91'], 11, 38, 96, 0.35);

  const random = mulberry32(0xd300 + variant * 137);
  for (let index = 0; index < 6; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 25 + random() * 27;
    const ry = rx * (0.42 + random() * 0.25);
    const seed = 0xd320 + index * 17 + variant * 11;
    wrapPoint(x, y, rx + 8, width, height, (nx, ny) => {
      fillBlob(ctx, nx, ny, rx, ry, seed, linear(ctx, nx - rx, ny - ry, nx + rx, ny + ry, [
        [0, 'rgba(150, 174, 180, 0.36)'],
        [0.55, 'rgba(86, 112, 128, 0.22)'],
        [1, 'rgba(45, 67, 88, 0.3)']
      ]), 7, 0.13, C.slate, 1.0, 0.32);
      strokeCurve(ctx, [[nx - rx * 0.55, ny - ry * 0.08], [nx - rx * 0.12, ny - ry * 0.35], [nx + rx * 0.34, ny - ry * 0.18]], C.skyLight, 0.27, 1.1);
      strokeCurve(ctx, [[nx - rx * 0.2, ny + ry * 0.25], [nx + rx * 0.12, ny + ry * 0.12], [nx + rx * 0.46, ny + ry * 0.24]], '#273e53', 0.31, 1.2);
    });
  }

  for (let index = 0; index < 13; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 2.2 + random() * 5;
    const seed = 0xd360 + index * 19;
    wrapPoint(x, y, rx + 5, width, height, (nx, ny) => {
      softGlow(ctx, nx + 1.2, ny + 1.6, rx * 1.5, rx, '#243d50', 0.2);
      fillBlob(ctx, nx, ny, rx, rx * 0.64, seed, linear(ctx, nx - rx, ny - rx, nx + rx, ny + rx, [
        [0, '#b6c4c5'],
        [0.48, '#7c919c'],
        [1, '#4b6575']
      ]), 6, 0.15, '#344f62', 0.8, 0.3);
      oval(ctx, nx - rx * 0.26, ny - rx * 0.23, rx * 0.34, rx * 0.17, rgba(C.cream, 0.36), '', 0, -0.35);
    });
  }

  for (let index = 0; index < 8; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const color = index % 3 === 0 ? C.goldLight : index % 3 === 1 ? C.skyLight : C.lilac;
    const r = 2 + random() * 2.5;
    wrapPoint(x, y, r * 5, width, height, (nx, ny) => {
      softGlow(ctx, nx, ny, r * 5.5, r * 4.2, color, 0.17);
      drawSparkle(ctx, nx, ny, r * 1.35, color, 0.64, index * 0.4);
    });
  }
  drawStipple(ctx, 0, 0, width, height, 0xd400 + variant * 47, 58, C.cream, '#223b4f', 0.16, true);
}

function drawCaveWallTile(ctx: Ctx, width: number, height: number, variant: number): void {
  fillTileBase(ctx, width, height, '#40586b');
  wrapWashes(ctx, width, height, 0xe200 + variant * 103, ['#718b9d', '#253f56', '#5c7488', '#8d99a1', '#ae9f86'], 11, 32, 84, 0.36);

  const random = mulberry32(0xe300 + variant * 149);
  for (let index = 0; index < 7; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 25 + random() * 26;
    const ry = rx * (0.62 + random() * 0.34);
    const seed = 0xe320 + index * 29 + variant * 13;
    wrapPoint(x, y, rx + 10, width, height, (nx, ny) => {
      softGlow(ctx, nx + 4, ny + 5, rx * 1.14, ry * 1.12, '#21384f', 0.26);
      fillBlob(ctx, nx, ny, rx, ry, seed, linear(ctx, nx - rx, ny - ry, nx + rx, ny + ry, [
        [0, '#9aafb7'],
        [0.34, '#6e8799'],
        [0.72, '#4c667d'],
        [1, '#344e68']
      ]), 8, 0.16, '#263f56', 1.4, 0.46);
      fillBlob(ctx, nx - rx * 0.14, ny - ry * 0.2, rx * 0.78, ry * 0.68, seed + 17, linear(ctx, nx - rx, ny - ry, nx + rx * 0.4, ny + ry * 0.6, [
        [0, 'rgba(246, 235, 204, 0.3)'],
        [0.5, 'rgba(158, 185, 190, 0.1)'],
        [1, 'rgba(48, 75, 95, 0)']
      ]), 8, 0.12);
      strokeCurve(ctx, [[nx - rx * 0.62, ny - ry * 0.34], [nx - rx * 0.12, ny - ry * 0.58], [nx + rx * 0.42, ny - ry * 0.38]], C.goldLight, 0.27, 1.5);
      strokeCurve(ctx, [[nx - rx * 0.22, ny - ry * 0.08], [nx + rx * 0.08, ny + ry * 0.18], [nx + rx * 0.44, ny + ry * 0.28]], '#213b52', 0.4, 1.6);
      strokeCurve(ctx, [[nx - rx * 0.05, ny - ry * 0.28], [nx + rx * 0.06, ny - ry * 0.05], [nx - rx * 0.02, ny + ry * 0.2]], '#213b52', 0.3, 1.2);
    });
  }

  for (let index = 0; index < 6; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const seed = 0xe370 + index * 23;
    const stoneWidth = 16 + random() * 15;
    wrapPoint(x, y, 28, width, height, (nx, ny) => {
      fillPoly(ctx, [
        [nx - stoneWidth * 0.85, ny + stoneWidth * 0.3],
        [nx - stoneWidth * 0.32, ny - stoneWidth * 0.6],
        [nx + stoneWidth * 0.5, ny - stoneWidth * 0.35],
        [nx + stoneWidth * 0.88, ny + stoneWidth * 0.42],
        [nx - stoneWidth * 0.08, ny + stoneWidth * 0.7]
      ], linear(ctx, nx - stoneWidth, ny - stoneWidth * 0.7, nx + stoneWidth, ny + stoneWidth * 0.7, [
        [0, '#89a6ae'],
        [0.5, '#58768a'],
        [1, '#3a566e']
      ]), '#263f56', 1.2, 0.4);
      strokeCurve(ctx, [[nx - stoneWidth * 0.5, ny - stoneWidth * 0.27], [nx - stoneWidth * 0.14, ny - stoneWidth * 0.5], [nx + stoneWidth * 0.3, ny - stoneWidth * 0.32]], C.goldLight, 0.4, 1.4);
      const crystal = index % 3 === 0;
      if (crystal) {
        softGlow(ctx, nx, ny, 17, 15, C.skyLight, 0.18);
        fillPoly(ctx, [[nx - 4, ny + 4], [nx - 1, ny - 10], [nx + 4, ny - 3], [nx + 7, ny + 6]], linear(ctx, nx, ny - 10, nx + 5, ny + 6, [[0, '#d8f5ef'], [0.5, '#80cbd0'], [1, '#467e9b']]));
        fillPoly(ctx, [[nx - 3, ny + 3], [nx - 1, ny - 8], [nx + 1, ny + 4]], rgba(C.ivory, 0.48));
      }
    });
  }

  for (let index = 0; index < 4; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const seed = 0xe390 + index * 31 + variant * 5;
    wrapPoint(x, y, 26, width, height, (nx, ny) => {
      fillBlob(ctx, nx, ny, 18, 8, seed, radial(ctx, nx - 5, ny - 4, 1, 24, [
        [0, rgba('#92bd9e', 0.58)],
        [0.58, rgba('#588a82', 0.46)],
        [1, rgba('#345e68', 0.08)]
      ]), 8, 0.18);
      drawLeaf(ctx, nx - 5, ny + 1, 10, 4.2, -1.0, '#b5d6af', '#6f9e89', '#3d6e71', false);
      drawLeaf(ctx, nx + 3, ny + 2, 9, 3.7, 0.1, '#c0dcb5', '#77a68f', '#3d6e71', false);
    });
  }
  drawStipple(ctx, 0, 0, width, height, 0xe400 + variant * 53, 46, C.goldLight, '#1d344b', 0.16, true);
}

function drawIndoorFloorTile(ctx: Ctx, width: number, height: number, variant: number): void {
  const tones = variant === 0
    ? ['#edd1a8', '#e3c195', '#d8b285', '#cfa67a']
    : ['#f0d7b2', '#e7cba1', '#ddbd91', '#d4b187'];
  fillTileBase(ctx, width, height, tones[1]);
  for (let row = 0; row < 4; row += 1) {
    const y = row * 48;
    ctx.fillStyle = linear(ctx, 0, y, 0, y + 48, [
      [0, tones[0]],
      [0.16, tones[1]],
      [0.7, tones[row % tones.length]],
      [1, tones[3]]
    ]);
    ctx.fillRect(0, y, width, 48);
    ctx.fillStyle = rgba(C.woodPale, 0.32);
    ctx.fillRect(0, y + 2, width, 2);
    ctx.fillStyle = rgba(C.woodDeep, 0.27);
    ctx.fillRect(0, y, width, 1.5);
    const joint = (row * 57 + 36 + (variant === 0 ? 0 : 29)) % width;
    [joint, (joint + 96) % width].forEach((jx) => {
      ctx.fillStyle = rgba(C.woodDeep, 0.24);
      ctx.fillRect(jx, y + 1, 1.4, 46);
      ctx.fillStyle = rgba(C.cream, 0.3);
      ctx.fillRect(jx + 1.6, y + 3, 1.1, 42);
    });
    const random = mulberry32(0xf110 + row * 37 + variant * 19);
    for (let grain = 0; grain < 6; grain += 1) {
      const gy = y + 9 + grain * 6.2 + random() * 2;
      const start = random() * width;
      const length = 26 + random() * 62;
      wrapPoint(start, gy, length + 4, width, height, (nx, ny) => {
        strokeCurve(ctx, [
          [nx, ny],
          [nx + length * 0.34, ny - 2.2 + random() * 1.4],
          [nx + length * 0.68, ny + 1.8 - random() * 1.4],
          [nx + length, ny + 0.4]
        ], grain % 2 === 0 ? C.woodDeep : C.woodPale, grain % 2 === 0 ? 0.15 : 0.24, 1.2);
      });
    }
  }
  softGlow(ctx, width * 0.2, height * 0.18, width * 0.78, height * 0.64, C.goldLight, 0.13);
  softGlow(ctx, width * 0.9, height * 0.9, width * 0.72, height * 0.68, C.purpleShadow, 0.08);
  drawStipple(ctx, 0, 0, width, height, 0xf130 + variant * 29, 34, C.ivory, C.woodDeep, 0.1, true);
}

function drawIndoorWallTile(ctx: Ctx, _width: number, height: number): void {
  const width = TILE_ART_SIZE;
  ctx.fillStyle = linear(ctx, 0, 0, 0, height, [
    [0, '#f4e8d0'],
    [0.5, '#efe0c4'],
    [1, '#e7d1b1']
  ]);
  ctx.fillRect(0, 0, width, height);

  softGlow(ctx, 40, 34, 84, 72, C.goldLight, 0.16);
  softGlow(ctx, 162, 128, 68, 56, C.purpleShadow, 0.1);
  for (let x = 0; x < width; x += 16) {
    ctx.fillStyle = rgba(C.wood, x % 32 === 0 ? 0.09 : 0.055);
    ctx.fillRect(x, 0, 1.4, 112);
    ctx.fillStyle = rgba(C.cream, 0.15);
    ctx.fillRect(x + 2, 0, 1.1, 112);
  }
  for (let index = 0; index < 12; index += 1) {
    const x = 12 + index * 15.4;
    const y = index % 2 === 0 ? 27 : 74;
    drawLeaf(ctx, x, y + 5, 9, 3.5, -0.8, '#b6caa8', '#84a68d', '#5c8279', false);
    drawLeaf(ctx, x + 1, y + 6, 8, 3.1, -0.1, '#c3d3ad', '#8eac93', '#5c8279', false);
    oval(ctx, x + 4, y - 2, 2.1, 2.1, rgba(C.gold, 0.44));
  }

  fillRound(ctx, 0, 107, width + 1, 15, 3, linear(ctx, 0, 107, 0, 122, [
    [0, '#d9b184'],
    [0.28, '#b9855d'],
    [0.7, '#996946'],
    [1, '#79513d']
  ]));
  fillRound(ctx, 0, 122, width + 1, 51, 0, linear(ctx, 0, 122, 0, 173, [
    [0, '#a8c9b4'],
    [0.42, '#8cb8a2'],
    [1, '#6d9d8d']
  ]));
  for (let panel = 0; panel < 3; panel += 1) {
    const x = 8 + panel * 61.4;
    fillRound(ctx, x, 130, 53, 35, 7, linear(ctx, x, 130, x + 48, 165, [
      [0, '#c1ddc5'],
      [0.46, '#9bc3ae'],
      [1, '#7baa98']
    ]), C.leafDeep, 1.1, 0.36);
    fillRound(ctx, x + 4, 134, 45, 27, 5, rgba(C.cream, 0.23));
    fillRound(ctx, x + 9, 138, 35, 19, 4, linear(ctx, x + 9, 138, x + 44, 157, [
      [0, '#b8d8c1'],
      [1, '#86b39f']
    ]));
    oval(ctx, x + 26.5, 147.5, 2, 2, radial(ctx, x + 25.8, 146.8, 0, 2.4, [[0, C.goldLight], [1, C.goldDeep]]));
  }
  ctx.fillStyle = rgba(C.goldLight, 0.46);
  ctx.fillRect(0, 109, width, 1.5);
  ctx.fillStyle = rgba(C.woodDeep, 0.45);
  ctx.fillRect(0, 120, width, 2);
  fillRound(ctx, 0, 174, width + 1, 18, 0, linear(ctx, 0, 174, 0, 192, [
    [0, '#cba57e'],
    [0.26, '#ad7e58'],
    [0.72, '#8f664c'],
    [1, '#755341']
  ]));
  ctx.fillStyle = rgba(C.goldLight, 0.42);
  ctx.fillRect(0, 176, width, 1.6);
  drawStipple(ctx, 0, 0, width, 106, 0x10210, 32, C.ivory, C.terracotta, 0.1, false);
  for (let line = 0; line < 3; line += 1) {
    strokeCurve(ctx, [[8, 180 + line * 3.6], [64, 179 + line * 3.7], [124, 181 + line * 3.6], [184, 180 + line * 3.7]], line === 0 ? C.goldLight : C.woodPale, line === 0 ? 0.28 : 0.16, 1.0);
  }
}

function drawIndoorDoorTile(ctx: Ctx, width: number, height: number): void {
  drawIndoorWallTile(ctx, width, height);
  softGlow(ctx, 96, 108, 92, 106, C.purpleShadow, 0.14);
  fillRound(ctx, 42, 37, 108, 148, 38, linear(ctx, 42, 37, 150, 185, [
    [0, '#fff5df'],
    [0.35, '#f0dcb9'],
    [0.7, '#d9bea0'],
    [1, '#bd9e88']
  ]), C.woodDeep, 1.6, 0.34);
  fillRound(ctx, 50, 45, 92, 140, 32, linear(ctx, 50, 45, 142, 185, [
    [0, '#f9ecd6'],
    [0.46, '#e4cba8'],
    [1, '#c4a386']
  ]), C.goldDeep, 1.2, 0.42);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(57, 183);
  ctx.lineTo(57, 96);
  ctx.bezierCurveTo(57, 64, 75, 52, 96, 52);
  ctx.bezierCurveTo(117, 52, 135, 64, 135, 96);
  ctx.lineTo(135, 183);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 57, 52, 135, 183, [
    [0, '#d4a371'],
    [0.24, '#b78056'],
    [0.65, '#9d6d4c'],
    [1, '#815741']
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let plank = 0; plank < 5; plank += 1) {
    const px = 62 + plank * 16;
    strokeCurve(ctx, [[px, 57], [px - 1.2, 108], [px + 0.8, 151], [px, 184]], plank % 2 === 0 ? C.woodPale : C.woodDeep, plank % 2 === 0 ? 0.23 : 0.24, 1.3);
    strokeCurve(ctx, [[px + 5, 66], [px + 4.2, 114], [px + 5.7, 165]], C.cream, 0.1, 1.0);
  }

  ctx.beginPath();
  ctx.moveTo(70, 113);
  ctx.lineTo(70, 91);
  ctx.bezierCurveTo(70, 74, 82, 67, 96, 67);
  ctx.bezierCurveTo(110, 67, 122, 74, 122, 91);
  ctx.lineTo(122, 113);
  ctx.closePath();
  ctx.fillStyle = radial(ctx, 88, 85, 2, 42, [
    [0, '#fff7ce'],
    [0.42, '#f3d489'],
    [0.78, '#cfa66d'],
    [1, '#7aa5a4']
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  fillPoly(ctx, [[77, 113], [103, 67], [116, 67], [88, 113]], rgba(C.ivory, 0.32));
  fillPoly(ctx, [[99, 113], [120, 80], [124, 88], [109, 113]], rgba(C.skyLight, 0.36));
  ctx.restore();
  ctx.fillStyle = linear(ctx, 0, 67, 0, 113, [[0, '#b9875f'], [1, '#8e6448']]);
  ctx.fillRect(94, 67, 4, 46);
  ctx.fillStyle = rgba(C.woodPale, 0.46);
  ctx.fillRect(95.2, 68, 1.2, 43);
  ctx.fillStyle = linear(ctx, 70, 87, 122, 91, [[0, '#c99a6e'], [1, '#946b4f']]);
  ctx.fillRect(70, 87, 52, 4);

  fillRound(ctx, 68, 123, 56, 46, 8, linear(ctx, 68, 123, 124, 169, [
    [0, 'rgba(244, 216, 175, 0.38)'],
    [0.5, 'rgba(177, 123, 82, 0.18)'],
    [1, 'rgba(102, 71, 57, 0.28)']
  ]), C.woodDeep, 1.2, 0.36);
  fillRound(ctx, 73, 148, 46, 17, 5, rgba(C.woodDeep, 0.18), C.woodPale, 0.9, 0.34);
  ctx.restore();
  ctx.save();
  softStroke(ctx, C.woodDeep, 0.42, 1.7);
  ctx.beginPath();
  ctx.moveTo(57, 183);
  ctx.lineTo(57, 96);
  ctx.bezierCurveTo(57, 64, 75, 52, 96, 52);
  ctx.bezierCurveTo(117, 52, 135, 64, 135, 96);
  ctx.lineTo(135, 183);
  ctx.stroke();
  ctx.restore();
  oval(ctx, 126, 137, 4.4, 4.4, linear(ctx, 123, 134, 130, 141, [[0, C.goldLight], [0.5, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0, 0.5);
  oval(ctx, 124.7, 135.6, 1.2, 1.2, rgba(C.ivory, 0.78));
  fillRound(ctx, 51, 183, 90, 7, 3.5, linear(ctx, 0, 183, 0, 190, [[0, C.goldLight], [0.5, C.goldDeep], [1, C.woodDeep]]), C.woodDeep, 0.9, 0.35);
  fillRound(ctx, 42, 187, 108, 5, 2.5, rgba(C.woodDeep, 0.42));
  oval(ctx, 42, 157, 3.3, 6, linear(ctx, 39, 153, 46, 162, [[0, C.goldLight], [1, C.goldDeep]]));
  oval(ctx, 150, 157, 3.3, 6, linear(ctx, 146, 153, 153, 162, [[0, C.gold], [1, C.goldDeep]]));
}

interface LeafPalette {
  sun: string;
  light: string;
  mid: string;
  deep: string;
  cool: string;
  leafLight: string;
  leafMid: string;
  leafDeep: string;
}

function drawBranch(
  ctx: Ctx,
  start: Point,
  control: Point,
  end: Point,
  startWidth: number,
  endWidth: number,
  light: string,
  mid: string,
  deep: string
): void {
  const [x0, y0] = start;
  const [cx, cy] = control;
  const [x1, y1] = end;
  const midX = (x0 + 2 * cx + x1) / 4;
  const midY = (y0 + 2 * cy + y1) / 4;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / length;
  const ny = dx / length;
  const wm = (startWidth + endWidth) * 0.35;
  ctx.beginPath();
  ctx.moveTo(x0 + nx * startWidth, y0 + ny * startWidth);
  ctx.quadraticCurveTo(cx + nx * wm, cy + ny * wm, x1 + nx * endWidth, y1 + ny * endWidth);
  ctx.lineTo(x1 - nx * endWidth, y1 - ny * endWidth);
  ctx.quadraticCurveTo(cx - nx * wm, cy - ny * wm, x0 - nx * startWidth, y0 - ny * startWidth);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x0 - startWidth, y0, x0 + startWidth, y1, [
    [0, light],
    [0.42, mid],
    [1, deep]
  ]);
  ctx.fill();
  strokeCurve(ctx, [[x0 + nx * startWidth * 0.4, y0 + ny * startWidth * 0.4], [cx + nx * wm * 0.5, cy + ny * wm * 0.5], [x1 + nx * endWidth * 0.4, y1 + ny * endWidth * 0.4]], light, 0.38, 1.2);
  strokeCurve(ctx, [[x0 - nx * startWidth * 0.7, y0 - ny * startWidth * 0.7], [cx - nx * wm * 0.7, cy - ny * wm * 0.7], [x1 - nx * endWidth * 0.6, y1 - ny * endWidth * 0.6]], deep, 0.42, 1.4);
  oval(ctx, midX, midY, startWidth * 0.22, startWidth * 0.15, rgba(deep, 0.2), '', 0, 0.3);
}

function drawTrunk(
  ctx: Ctx,
  cx: number,
  topY: number,
  baseY: number,
  topHalf: number,
  baseHalf: number,
  lean: number,
  seed: number,
  variant: number
): void {
  const span = baseY - topY;
  const bark = variant === 2
    ? ['#ecd0a3', '#c39b7b', '#8e7276', '#57526d']
    : variant === 3
      ? ['#e2b787', '#ad7656', '#805852', '#50465e']
      : ['#d9ad7e', '#a06d4e', '#774e46', '#4d445c'];
  const path = (): void => {
    ctx.beginPath();
    ctx.moveTo(cx + lean - topHalf, topY);
    ctx.bezierCurveTo(cx - topHalf * 1.1 + lean * 0.3, topY + span * 0.32, cx - baseHalf * 0.74, topY + span * 0.68, cx - baseHalf * 0.7, baseY - 10);
    ctx.quadraticCurveTo(cx - baseHalf * 1.08, baseY - 3, cx - baseHalf * 1.34, baseY + 2);
    ctx.quadraticCurveTo(cx - baseHalf * 0.84, baseY + 11, cx - baseHalf * 0.36, baseY + 7);
    ctx.quadraticCurveTo(cx, baseY + 14, cx + baseHalf * 0.4, baseY + 7);
    ctx.quadraticCurveTo(cx + baseHalf * 0.9, baseY + 12, cx + baseHalf * 1.3, baseY + 2);
    ctx.quadraticCurveTo(cx + baseHalf * 1.04, baseY - 3, cx + baseHalf * 0.7, baseY - 10);
    ctx.bezierCurveTo(cx + baseHalf * 0.78, topY + span * 0.66, cx + topHalf * 1.12 + lean * 0.34, topY + span * 0.31, cx + lean + topHalf, topY);
    ctx.closePath();
  };
  ctx.save();
  path();
  ctx.fillStyle = linear(ctx, cx - baseHalf, topY, cx + baseHalf, baseY, [
    [0, bark[0]],
    [0.26, bark[1]],
    [0.64, bark[2]],
    [1, bark[3]]
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  softGlow(ctx, cx - baseHalf * 0.42, topY + span * 0.34, baseHalf * 0.9, span * 0.6, C.goldLight, 0.3);
  softGlow(ctx, cx + baseHalf * 0.55, topY + span * 0.8, baseHalf * 0.9, span * 0.52, C.purpleShadow, 0.35);
  const random = mulberry32(seed);
  for (let index = 0; index < 19; index += 1) {
    const gx = cx - baseHalf + random() * baseHalf * 2;
    const gy = topY + 12 + random() * (span - 16);
    const grainLength = 16 + random() * 36;
    const bend = (random() - 0.5) * 13;
    const light = index % 3 === 0;
    strokeCurve(ctx, [
      [gx, gy],
      [gx + bend * 0.45, gy + grainLength * 0.34],
      [gx + bend, gy + grainLength * 0.68],
      [gx + bend * 1.15, gy + grainLength]
    ], light ? bark[0] : bark[3], light ? 0.35 : 0.38, light ? 1.4 : 1.6);
  }
  for (let knot = 0; knot < 3; knot += 1) {
    const kx = cx + (random() - 0.5) * baseHalf * 1.1;
    const ky = topY + span * (0.34 + knot * 0.2);
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(-0.28 + random() * 0.56);
    oval(ctx, 0, 0, 5.2, 8.2, rgba(bark[3], 0.32), bark[3], 1.0, 0, 0.45);
    oval(ctx, -0.8, -1.4, 2.4, 4.0, rgba(bark[0], 0.36));
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  softStroke(ctx, bark[3], 0.48, 1.6);
  ctx.stroke();
  ctx.restore();
  if (ctx.globalAlpha >= 0) {
    strokeCurve(ctx, [
      [cx - topHalf * 0.66 + lean, topY + 4],
      [cx - baseHalf * 0.55, topY + span * 0.42],
      [cx - baseHalf * 0.55, baseY - 12]
    ], C.goldLight, 0.48, 1.8);
    strokeCurve(ctx, [
      [cx + topHalf * 0.75 + lean, topY + 8],
      [cx + baseHalf * 0.5, topY + span * 0.52],
      [cx + baseHalf * 0.54, baseY - 11]
    ], C.purpleShadow, 0.46, 1.8);
  }

  const mossSeed = seed + 91;
  fillBlob(ctx, cx - baseHalf * 0.72, baseY - 4, 15, 10, mossSeed, radial(ctx, cx - baseHalf * 0.86, baseY - 9, 1, 22, [
    [0, '#d9e6ae'],
    [0.42, '#80b495'],
    [0.82, '#4a857d'],
    [1, 'rgba(54, 100, 101, 0)']
  ]), 8, 0.16);
  fillBlob(ctx, cx + baseHalf * 0.52, baseY - 1, 12, 8, mossSeed + 13, radial(ctx, cx + baseHalf * 0.4, baseY - 6, 1, 18, [
    [0, 'rgba(189, 222, 168, 0.9)'],
    [0.55, 'rgba(102, 161, 132, 0.7)'],
    [1, 'rgba(52, 103, 103, 0)']
  ]), 7, 0.17);
  for (let index = 0; index < 4; index += 1) {
    const mx = cx - baseHalf * 0.7 + index * baseHalf * 0.42;
    oval(ctx, mx, baseY + 3, 6.5, 3.2, rgba('#d6e3ad', 0.4), '', 0, -0.1);
  }
}

function drawCanopyCluster(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  palette: LeafPalette,
  options: { leaves?: number; blossoms?: number; berries?: number; goldLeaves?: boolean; back?: boolean } = {}
): void {
  const leaves = options.leaves ?? 18;
  const blossoms = options.blossoms ?? 0;
  const berries = options.berries ?? 0;
  const random = mulberry32(seed * 31 + 7);

  softGlow(ctx, cx + rx * 0.16, cy + ry * 0.22, Math.max(rx, ry) * 1.08, Math.min(rx, ry) * 1.08, options.back ? C.slate : C.shadow, 0.24);
  fillBlob(ctx, cx + rx * 0.08, cy + ry * 0.14, rx * 0.98, ry * 0.96, seed + 4, radial(ctx, cx - rx * 0.34, cy - ry * 0.42, 0, Math.max(rx, ry) * 1.45, [
    [0, rgba(palette.light, 0.88)],
    [0.32, rgba(palette.mid, 0.96)],
    [0.72, palette.deep],
    [1, palette.cool]
  ]), 11, 0.11, palette.cool, 1.5, 0.44);

  ctx.save();
  blobPath(ctx, cx, cy, rx * 0.95, ry * 0.95, seed + 4, 11, 0.11);
  ctx.clip();
  softGlow(ctx, cx - rx * 0.32, cy - ry * 0.36, rx * 0.9, ry * 0.76, palette.sun, 0.38);
  softGlow(ctx, cx + rx * 0.4, cy + ry * 0.38, rx * 0.82, ry * 0.74, palette.cool, 0.5);
  fillBlob(ctx, cx + rx * 0.34, cy + ry * 0.36, rx * 0.54, ry * 0.45, seed + 23, rgba(palette.cool, 0.46), 8, 0.16);
  fillBlob(ctx, cx - rx * 0.3, cy - ry * 0.38, rx * 0.48, ry * 0.34, seed + 37, linear(ctx, cx - rx, cy - ry, cx, cy, [
    [0, rgba(palette.sun, 0.7)],
    [0.55, rgba(palette.light, 0.42)],
    [1, rgba(palette.light, 0)]
  ]), 9, 0.15);
  ctx.restore();

  const perimeterCount = options.back ? Math.round(leaves * 0.72) : leaves;
  for (let index = 0; index < perimeterCount; index += 1) {
    const angle = (index / perimeterCount) * TAU + (random() - 0.5) * 0.35;
    const distance = 0.79 + random() * 0.2;
    const x = cx + Math.cos(angle) * rx * distance;
    const y = cy + Math.sin(angle) * ry * distance;
    const sunlit = Math.cos(angle) < -0.12 || Math.sin(angle) < -0.35;
    const leafLength = Math.max(11, Math.min(23, rx * (0.26 + random() * 0.16)));
    const leafWidth = leafLength * (0.36 + random() * 0.12);
    const leafAngle = angle + (random() - 0.5) * 0.75;
    const gold = options.goldLeaves && index % 4 === 0;
    const leafFill = gold
      ? [palette.sun, mixHex(palette.sun, C.amber, 0.4), mixHex(palette.mid, C.terracotta, 0.25)]
      : sunlit
        ? [palette.leafLight, palette.leafMid, palette.leafDeep]
        : [mixHex(palette.leafLight, palette.leafMid, 0.5), mixHex(palette.leafMid, palette.leafDeep, 0.45), palette.leafDeep];
    drawLeaf(ctx, x, y, leafLength, leafWidth, leafAngle, leafFill[0], leafFill[1], leafFill[2], true);
  }

  const innerLeafCount = options.back ? Math.round(leaves * 0.55) : Math.round(leaves * 1.05);
  for (let index = 0; index < innerLeafCount; index += 1) {
    const angle = random() * TAU;
    const distance = Math.sqrt(random()) * 0.76;
    const x = cx + Math.cos(angle) * rx * distance;
    const y = cy + Math.sin(angle) * ry * distance;
    const sunlit = x < cx - rx * 0.05 && y < cy + ry * 0.25;
    const gold = options.goldLeaves && index % 5 === 0;
    const length = Math.max(9, Math.min(18, rx * (0.2 + random() * 0.14)));
    const width = length * (0.35 + random() * 0.14);
    const orientation = -Math.PI * 0.84 + (random() - 0.5) * 1.7;
    const alpha = options.back ? 0.5 : 0.78;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (gold) {
      drawLeaf(ctx, x, y, length, width, orientation, palette.sun, mixHex(palette.sun, C.gold, 0.42), mixHex(palette.mid, C.terracotta, 0.22), index % 2 === 0);
    } else if (sunlit) {
      drawLeaf(ctx, x, y, length, width, orientation, palette.leafLight, palette.leafMid, palette.leafDeep, index % 2 === 0);
    } else {
      drawLeaf(ctx, x, y, length, width, orientation, mixHex(palette.leafLight, palette.leafMid, 0.48), palette.leafMid, palette.leafDeep, index % 2 === 0);
    }
    ctx.restore();
  }

  for (let index = 0; index < 7; index += 1) {
    const x = cx - rx * 0.5 + random() * rx * 0.82;
    const y = cy - ry * 0.55 + random() * ry * 0.62;
    const length = 10 + random() * 15;
    strokeCurve(ctx, [
      [x, y],
      [x + length * 0.35, y - length * 0.38],
      [x + length * 0.8, y - length * 0.44]
    ], index % 2 === 0 ? palette.sun : palette.light, options.back ? 0.18 : 0.33, 1.2);
  }

  for (let index = 0; index < blossoms; index += 1) {
    const angle = random() * TAU;
    const distance = Math.sqrt(random()) * 0.74;
    const bx = cx + Math.cos(angle) * rx * distance;
    const by = cy + Math.sin(angle) * ry * distance;
    const radius = 4.4 + random() * 3.2;
    const warm = index % 3 === 0;
    drawBlossom(ctx, bx, by, radius, C.ivory, warm ? C.blush : '#f8e4c7', C.gold, seed + index * 13, 5);
    oval(ctx, bx - radius * 0.12, by - radius * 0.15, radius * 0.16, radius * 0.16, rgba(C.cream, 0.78));
  }
  for (let index = 0; index < berries; index += 1) {
    const angle = random() * TAU;
    const distance = Math.sqrt(random()) * 0.72;
    const bx = cx + Math.cos(angle) * rx * distance;
    const by = cy + Math.sin(angle) * ry * distance;
    const radius = 3.2 + random() * 1.8;
    const coral = index % 3 === 0;
    softGlow(ctx, bx, by, radius * 2.6, radius * 2.4, coral ? C.coral : C.gold, 0.18);
    oval(ctx, bx, by, radius, radius, radial(ctx, bx - radius * 0.32, by - radius * 0.36, 0.2, radius * 1.25, [
      [0, C.ivory],
      [0.34, coral ? C.coralLight : C.goldLight],
      [0.78, coral ? C.coral : C.goldDeep],
      [1, coral ? C.coralDeep : C.terracotta]
    ]));
    oval(ctx, bx - radius * 0.32, by - radius * 0.36, radius * 0.18, radius * 0.18, rgba(C.cream, 0.82));
  }
}

function drawTreeBase(
  ctx: Ctx,
  variant: number,
  cx: number,
  topY: number,
  baseY: number,
  topHalf: number,
  baseHalf: number,
  lean: number,
  seed: number
): void {
  groundShadow(ctx, cx + 2, baseY - 9, 75, 15, variant === 2 ? 0.2 : 0.25);
  const branches: Array<[Point, Point, Point, number, number]> = [
    [[cx + lean, topY + 22], [cx - 26, topY - 10], [cx - 53, topY - 26 + variant * 3], 9, 4.5],
    [[cx + lean * 0.6, topY + 16], [cx + 20, topY - 28], [cx + 48, topY - 42 + variant * 2], 10, 4.8],
    [[cx - 2, topY + 8], [cx - 8, topY - 34], [cx - 8, topY - 58], 8.5, 4]
  ];
  branches.forEach(([start, control, end, sw, ew], index) => {
    drawBranch(ctx, start, control, end, sw, ew, index === 0 ? '#d8ad80' : '#c6956d', '#97674e', '#5b4b5c');
  });
  drawTrunk(ctx, cx, topY, baseY, topHalf, baseHalf, lean, seed, variant);
}

function drawBroadOak(ctx: Ctx, width: number, height: number): void {
  const palette: LeafPalette = {
    sun: '#edf0ad',
    light: '#b9dd97',
    mid: '#70b185',
    deep: '#427f7b',
    cool: '#3f6b7c',
    leafLight: '#d8e99d',
    leafMid: '#7fbd8b',
    leafDeep: '#397678'
  };
  const backPalette: LeafPalette = {
    ...palette,
    sun: '#c8dca0',
    light: '#8fbe94',
    mid: '#5a9884',
    deep: '#3a6c76',
    cool: '#375b75'
  };
  drawTreeBase(ctx, 0, 132, 164, 278, 17, 24, -3, 0x1510);
  drawCanopyCluster(ctx, 73, 113, 48, 41, 0x1520, backPalette, { leaves: 13, back: true });
  drawCanopyCluster(ctx, 186, 111, 49, 40, 0x1530, backPalette, { leaves: 13, back: true });
  drawCanopyCluster(ctx, 130, 67, 53, 39, 0x1540, backPalette, { leaves: 13, back: true });
  drawCanopyCluster(ctx, 61, 161, 45, 37, 0x1550, backPalette, { leaves: 11, back: true });
  drawCanopyCluster(ctx, 192, 164, 48, 39, 0x1560, backPalette, { leaves: 12, back: true });
  drawCanopyCluster(ctx, 128, 133, 63, 50, 0x1570, palette, { leaves: 22, berries: 7 });
  drawCanopyCluster(ctx, 79, 191, 43, 35, 0x1580, palette, { leaves: 15, goldLeaves: true });
  drawCanopyCluster(ctx, 177, 190, 43, 35, 0x1590, palette, { leaves: 15, berries: 3 });
  drawCanopyCluster(ctx, 127, 197, 59, 39, 0x15a0, palette, { leaves: 20, berries: 4 });
  drawCanopyCluster(ctx, 224, 201, 27, 24, 0x15b0, palette, { leaves: 10, goldLeaves: true });
  drawCanopyCluster(ctx, 36, 204, 24, 22, 0x15c0, palette, { leaves: 9 });
  for (let index = 0; index < 4; index += 1) {
    const x = 80 + index * 33;
    drawLeaf(ctx, x, 272 + (index % 2) * 4, 15, 6.3, -1 + index * 0.65, '#dceab0', '#80b894', '#3f7c79', true);
  }
  softGlow(ctx, width * 0.33, height * 0.21, 74, 54, C.goldLight, 0.12);
}

function drawFloweringTree(ctx: Ctx, width: number, height: number): void {
  const palette: LeafPalette = {
    sun: '#f3efbb',
    light: '#bde0a4',
    mid: '#67ad8d',
    deep: '#3e7c7d',
    cool: '#426583',
    leafLight: '#e2edb5',
    leafMid: '#83bf99',
    leafDeep: '#3b7881'
  };
  const backPalette: LeafPalette = {
    ...palette,
    sun: '#cbdcae',
    light: '#91bf9b',
    mid: '#5b9789',
    deep: '#3e6d7d',
    cool: '#3a5d7b'
  };
  drawTreeBase(ctx, 1, 132, 172, 278, 16, 22, 5, 0x2510);
  drawCanopyCluster(ctx, 76, 107, 49, 41, 0x2520, backPalette, { leaves: 13, blossoms: 2, back: true });
  drawCanopyCluster(ctx, 184, 108, 50, 41, 0x2530, backPalette, { leaves: 13, blossoms: 2, back: true });
  drawCanopyCluster(ctx, 130, 64, 51, 38, 0x2540, backPalette, { leaves: 13, back: true });
  drawCanopyCluster(ctx, 51, 152, 35, 32, 0x2550, backPalette, { leaves: 10, back: true });
  drawCanopyCluster(ctx, 209, 151, 35, 32, 0x2560, backPalette, { leaves: 10, back: true });
  drawCanopyCluster(ctx, 104, 135, 55, 46, 0x2570, palette, { leaves: 21, blossoms: 7, berries: 3 });
  drawCanopyCluster(ctx, 159, 136, 55, 47, 0x2580, palette, { leaves: 21, blossoms: 8, berries: 3 });
  drawCanopyCluster(ctx, 130, 180, 62, 42, 0x2590, palette, { leaves: 23, blossoms: 9 });
  drawCanopyCluster(ctx, 73, 180, 40, 34, 0x25a0, palette, { leaves: 14, blossoms: 5 });
  drawCanopyCluster(ctx, 188, 180, 40, 34, 0x25b0, palette, { leaves: 14, blossoms: 5 });
  for (let index = 0; index < 9; index += 1) {
    const angle = (index / 9) * TAU + 0.4;
    const x = 130 + Math.cos(angle) * (56 + (index % 3) * 7);
    const y = 124 + Math.sin(angle) * (49 + (index % 2) * 6);
    const size = 4.5 + (index % 3) * 1.2;
    drawBlossom(ctx, x, y, size, C.ivory, index % 2 === 0 ? C.blush : '#f7e8c8', C.gold, 0x25c0 + index * 11, 5);
  }
  for (let index = 0; index < 13; index += 1) {
    const x = 35 + ((index * 47 + 19) % 190);
    const y = 46 + ((index * 31 + 7) % 157);
    drawBlossom(ctx, x, y, 3.8 + (index % 3), C.ivory, index % 2 === 0 ? C.blush : C.cream, C.goldLight, 0x25e0 + index * 7, 5);
  }
  for (let index = 0; index < 5; index += 1) {
    const x = 74 + index * 27;
    drawLeaf(ctx, x, 270 + (index % 2) * 4, 14, 6, -0.9 + index * 0.45, '#e0ecb5', '#85bb9c', '#407d7e', true);
  }
  softGlow(ctx, width * 0.33, height * 0.22, 76, 56, C.cream, 0.14);
}

function drawSlenderTree(ctx: Ctx, width: number, height: number): void {
  const palette: LeafPalette = {
    sun: '#eff1bb',
    light: '#c2e0ac',
    mid: '#72b298',
    deep: '#417f83',
    cool: '#456482',
    leafLight: '#deedb9',
    leafMid: '#83bda4',
    leafDeep: '#3b7883'
  };
  const backPalette: LeafPalette = {
    ...palette,
    sun: '#c8dcae',
    light: '#91bea1',
    mid: '#5b968d',
    deep: '#3c6b7e',
    cool: '#385a7a'
  };
  drawTreeBase(ctx, 2, 130, 94, 278, 12, 18, 4, 0x3510);
  drawCanopyCluster(ctx, 130, 67, 30, 37, 0x3520, backPalette, { leaves: 10, back: true });
  drawCanopyCluster(ctx, 130, 110, 39, 40, 0x3530, backPalette, { leaves: 12, back: true });
  drawCanopyCluster(ctx, 128, 153, 42, 39, 0x3540, backPalette, { leaves: 12, back: true });
  drawCanopyCluster(ctx, 130, 195, 39, 33, 0x3550, backPalette, { leaves: 11, back: true });
  drawCanopyCluster(ctx, 92, 132, 25, 31, 0x3560, backPalette, { leaves: 8, back: true });
  drawCanopyCluster(ctx, 169, 153, 26, 32, 0x3570, backPalette, { leaves: 8, back: true });
  drawCanopyCluster(ctx, 90, 187, 27, 27, 0x3580, backPalette, { leaves: 8, back: true });
  drawCanopyCluster(ctx, 173, 201, 28, 27, 0x3590, backPalette, { leaves: 8, back: true });

  drawCanopyCluster(ctx, 130, 84, 25, 32, 0x35a0, palette, { leaves: 13, berries: 2 });
  drawCanopyCluster(ctx, 132, 126, 32, 36, 0x35b0, palette, { leaves: 16, berries: 3 });
  drawCanopyCluster(ctx, 126, 167, 36, 36, 0x35c0, palette, { leaves: 17, berries: 4 });
  drawCanopyCluster(ctx, 130, 205, 43, 31, 0x35d0, palette, { leaves: 18, berries: 3 });
  drawCanopyCluster(ctx, 101, 195, 23, 25, 0x35e0, palette, { leaves: 10, goldLeaves: true });
  drawCanopyCluster(ctx, 160, 187, 24, 26, 0x35f0, palette, { leaves: 10, berries: 2 });
  drawCanopyCluster(ctx, 157, 224, 27, 22, 0x3600, palette, { leaves: 10, goldLeaves: true });
  drawCanopyCluster(ctx, 101, 227, 25, 20, 0x3610, palette, { leaves: 9 });

  for (let index = 0; index < 7; index += 1) {
    const x = 88 + index * 12 + (index % 3) * 2;
    const y = 44 + ((index * 37) % 138);
    const size = 3.4 + (index % 3) * 0.9;
    softGlow(ctx, x, y, size * 3.2, size * 3, C.goldLight, 0.16);
    oval(ctx, x, y, size, size * 1.08, radial(ctx, x - size * 0.35, y - size * 0.38, 0.2, size * 1.2, [
      [0, C.ivory],
      [0.42, C.goldLight],
      [0.86, C.gold],
      [1, C.amber]
    ]));
  }
  softGlow(ctx, 174, 201, 54, 66, C.violet, 0.14);
  softGlow(ctx, width * 0.32, height * 0.22, 60, 76, C.cream, 0.13);
  for (let index = 0; index < 4; index += 1) {
    const x = 104 + index * 15;
    drawLeaf(ctx, x, 273 + (index % 2) * 3, 11, 4.6, -0.8 + index * 0.42, '#e4edb9', '#87ba9e', '#427c80', true);
  }
}

function drawGoldenTree(ctx: Ctx, width: number, height: number): void {
  const palette: LeafPalette = {
    sun: '#fff0b5',
    light: '#f6d993',
    mid: '#c6cf88',
    deep: '#5d977d',
    cool: '#467382',
    leafLight: '#ffe6a4',
    leafMid: '#d4c47c',
    leafDeep: '#4e8476'
  };
  const backPalette: LeafPalette = {
    ...palette,
    sun: '#e7d59b',
    light: '#ceb982',
    mid: '#9fb383',
    deep: '#557f78',
    cool: '#41687a'
  };
  drawTreeBase(ctx, 3, 126, 152, 278, 17, 24, -4, 0x4510);
  drawCanopyCluster(ctx, 72, 121, 44, 39, 0x4520, backPalette, { leaves: 13, goldLeaves: true, back: true });
  drawCanopyCluster(ctx, 174, 105, 47, 39, 0x4530, backPalette, { leaves: 13, goldLeaves: true, back: true });
  drawCanopyCluster(ctx, 121, 68, 48, 36, 0x4540, backPalette, { leaves: 13, goldLeaves: true, back: true });
  drawCanopyCluster(ctx, 57, 165, 39, 32, 0x4550, backPalette, { leaves: 10, goldLeaves: true, back: true });
  drawCanopyCluster(ctx, 198, 163, 39, 34, 0x4560, backPalette, { leaves: 11, goldLeaves: true, back: true });

  drawCanopyCluster(ctx, 91, 128, 44, 42, 0x4570, palette, { leaves: 18, goldLeaves: true, berries: 5 });
  drawCanopyCluster(ctx, 158, 108, 45, 42, 0x4580, palette, { leaves: 18, goldLeaves: true, berries: 4 });
  drawCanopyCluster(ctx, 198, 147, 34, 35, 0x4590, palette, { leaves: 13, goldLeaves: true, berries: 3 });
  drawCanopyCluster(ctx, 128, 158, 54, 45, 0x45a0, palette, { leaves: 21, goldLeaves: true, berries: 6 });
  drawCanopyCluster(ctx, 75, 190, 39, 32, 0x45b0, palette, { leaves: 14, goldLeaves: true, berries: 3 });
  drawCanopyCluster(ctx, 122, 205, 50, 35, 0x45c0, palette, { leaves: 19, goldLeaves: true, berries: 4 });
  drawCanopyCluster(ctx, 184, 198, 34, 29, 0x45d0, palette, { leaves: 12, goldLeaves: true, berries: 3 });

  for (let index = 0; index < 15; index += 1) {
    const x = 36 + ((index * 53 + 17) % 188);
    const y = 164 + ((index * 29 + 11) % 103);
    if (Math.abs(x - 128) < 20 && y > 212) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.8 + (index % 5) * 0.4);
    drawLeaf(ctx, 0, 0, 9 + (index % 3) * 2.5, 4 + (index % 2), 0, C.goldLight, C.gold, C.coral, index % 2 === 0);
    ctx.restore();
  }
  for (let index = 0; index < 5; index += 1) {
    const x = 82 + index * 24;
    drawLeaf(ctx, x, 272 + (index % 2) * 4, 13, 5.4, -0.9 + index * 0.5, '#fce7aa', '#d0bf7e', '#5c8978', true);
  }
  softGlow(ctx, width * 0.34, height * 0.2, 76, 54, C.goldLight, 0.14);
}

function drawTree(ctx: Ctx, width: number, height: number, variant: number): void {
  if (variant === 1) drawFloweringTree(ctx, width, height);
  else if (variant === 2) drawSlenderTree(ctx, width, height);
  else if (variant === 3) drawGoldenTree(ctx, width, height);
  else drawBroadOak(ctx, width, height);
}

function drawPotBlossoms(ctx: Ctx, cx: number, baseY: number, spread: number, topY: number, seed: number, petals: readonly string[]): void {
  const random = mulberry32(seed);
  for (let index = 0; index < 8; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const reach = spread * (0.28 + (index / 8) * 0.72) * side;
    const tx = cx + reach + (random() - 0.5) * 9;
    const ty = topY + random() * (baseY - topY) * 0.48;
    const start: Point = [cx + side * (5 + random() * 8), baseY - 2];
    const control: Point = [cx + reach * 0.36 + side * 10, (baseY + ty) * 0.52];
    drawBranch(ctx, start, control, [tx, ty], 2.2, 0.7, '#b7d6a0', '#72ac8a', '#477e79');
    const leafAngle = Math.atan2(ty - baseY, tx - cx) + (index % 2 === 0 ? -0.8 : 0.8);
    drawLeaf(ctx, (start[0] + tx) * 0.52, (start[1] + ty) * 0.52, 15 + random() * 6, 6 + random() * 2, leafAngle, '#d7e8ae', '#86bb8d', '#4a8278', true);
    const radius = 8.4 + random() * 5.2;
    const light = petals[index % petals.length];
    const mid = mixHex(light, index % 3 === 0 ? C.coral : C.lilac, 0.36);
    drawBlossom(ctx, tx, ty, radius, C.ivory, mixHex(light, C.cream, 0.34), C.gold, seed + index * 13, index % 3 === 0 ? 6 : 5);
    softGlow(ctx, tx, ty, radius * 2.2, radius * 2, mid, 0.12);
  }
}

function drawFlowerProp(ctx: Ctx, width: number, height: number, variant: number): void {
  const cx = width / 2;
  const baseY = height - 15;
  if (variant === 0) {
    groundShadow(ctx, cx, baseY - 2, 41, 9, 0.24);
    ctx.beginPath();
    ctx.moveTo(49, 101);
    ctx.bezierCurveTo(50, 121, 57, 132, 65, 137);
    ctx.quadraticCurveTo(80, 142, 95, 137);
    ctx.bezierCurveTo(103, 132, 110, 121, 111, 101);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 49, 100, 111, 139, [
      [0, '#f2b18d'],
      [0.3, '#e18669'],
      [0.68, '#c66858'],
      [1, '#8f535f']
    ]);
    ctx.fill();
    ctx.save();
    ctx.clip();
    softGlow(ctx, 62, 110, 34, 36, C.goldLight, 0.28);
    softGlow(ctx, 101, 132, 26, 29, C.purpleShadow, 0.34);
    for (let groove = 0; groove < 4; groove += 1) {
      const gx = 62 + groove * 13;
      strokeCurve(ctx, [[gx, 103], [gx + 1.4, 120], [gx + 3.4, 137]], groove % 2 === 0 ? C.cream : C.coralDeep, groove % 2 === 0 ? 0.26 : 0.23, 1.1);
    }
    ctx.fillStyle = linear(ctx, 0, 111, 0, 121, [[0, 'rgba(255, 248, 230, 0.58)'], [0.55, 'rgba(243, 201, 107, 0.42)'], [1, 'rgba(185, 85, 79, 0.28)']]);
    ctx.fillRect(49, 112, 64, 8);
    for (let band = 0; band < 9; band += 1) {
      oval(ctx, 55 + band * 7, 116, 2.2, 2.2, radial(ctx, 54.2, 115.2, 0, 2.5, [[0, C.ivory], [0.55, C.gold], [1, C.terracotta]]));
    }
    ctx.restore();
    softStroke(ctx, '#9b5c56', 0.5, 1.5);
    ctx.stroke();
    fillRound(ctx, 43, 89, 74, 15, 7, linear(ctx, 43, 89, 117, 104, [
      [0, '#ffd2a4'],
      [0.34, '#ef9d7e'],
      [0.72, '#d47561'],
      [1, '#a6595c']
    ]), '#9e5c55', 1.4, 0.5);
    fillRound(ctx, 45, 89, 68, 4, 2, linear(ctx, 45, 89, 113, 93, [[0, rgba(C.cream, 0.72)], [1, rgba(C.cream, 0)]]));
    oval(ctx, 80, 91, 28, 5.2, radial(ctx, 74, 89, 1, 29, [[0, '#7e675b'], [0.55, '#66544f'], [1, '#4f4857']]));
    drawPotBlossoms(ctx, 80, 88, 48, 29, 0x5100, [C.coralLight, C.gold, C.blush, C.cream]);
    for (let index = 0; index < 5; index += 1) {
      const tx = index % 2 === 0 ? 47 : 113;
      const ty = 96 + (index % 3) * 11;
      strokeCurve(ctx, [[tx, 92], [tx + (index % 2 === 0 ? -12 : 12), ty + 4], [tx + (index % 2 === 0 ? -17 : 17), ty + 16]], '#82af92', 0.44, 1.3);
      drawLeaf(ctx, tx + (index % 2 === 0 ? -11 : 11), ty + 8, 13, 5, index % 2 === 0 ? 2.2 : 0.9, '#d5e6b1', '#84b78e', '#4b807a', true);
    }
    fillBlob(ctx, 45, 135, 12, 4, 0x5110, linear(ctx, 34, 131, 57, 138, [[0, '#b2d4a3'], [0.6, '#74a88b'], [1, '#52817a']]), 7, 0.15);
    fillBlob(ctx, 116, 133, 10, 4, 0x5120, linear(ctx, 105, 130, 126, 137, [[0, '#b6d6a6'], [1, '#5f9184']]), 7, 0.15);
    drawSparkle(ctx, 113, 37, 4.6, C.goldLight, 0.7);
  } else if (variant === 1) {
    groundShadow(ctx, cx, baseY + 2, 53, 10, 0.22);
    softGlow(ctx, 80, 99, 56, 45, C.sage, 0.2);
    const random = mulberry32(0x5220);
    for (let index = 0; index < 14; index += 1) {
      const angle = -2.98 + (index / 13) * 2.3;
      const x = 80 + Math.cos(angle) * (29 + random() * 24);
      const y = 126 + Math.sin(angle) * (21 + random() * 18);
      const length = 24 + random() * 18;
      drawLeaf(ctx, x, y, length, length * 0.37, angle - 0.25, '#dcecb5', '#7eb68d', '#477f7a', true);
    }
    drawBranch(ctx, [80, 134], [65, 104], [48, 73], 3.2, 1.0, '#c4ddab', '#79ae8d', '#4e827c');
    drawBranch(ctx, [82, 134], [87, 94], [78, 54], 3.4, 1.0, '#c8e0b0', '#80b391', '#4e827c');
    drawBranch(ctx, [84, 133], [104, 107], [119, 83], 3.0, 0.9, '#c1dba7', '#75ac8a', '#4e827c');
    drawBranch(ctx, [85, 134], [107, 119], [132, 110], 2.6, 0.8, '#bfd9a5', '#73aa89', '#4e827c');
    const blooms: Array<[number, number, number, string, string]> = [
      [46, 68, 17, C.coralLight, C.coral],
      [78, 48, 19, C.ivory, C.goldLight],
      [112, 73, 16, C.blush, C.coralLight],
      [128, 104, 12, C.goldLight, C.gold],
      [62, 91, 12, C.cream, C.blush],
      [95, 91, 13, C.lilac, C.rose]
    ];
    blooms.forEach(([bx, by, br, light, mid], index) => {
      softGlow(ctx, bx, by, br * 1.9, br * 1.8, mid, 0.18);
      drawBlossom(ctx, bx, by, br, light, mid, C.gold, 0x5230 + index * 17, index % 2 === 0 ? 6 : 5);
      for (let vein = 0; vein < 3; vein += 1) {
        const angle = (vein / 3) * Math.PI + index * 0.4;
        strokeCurve(ctx, [[bx, by], [bx + Math.cos(angle) * br * 0.34, by + Math.sin(angle) * br * 0.34], [bx + Math.cos(angle) * br * 0.68, by + Math.sin(angle) * br * 0.68]], C.terracotta, 0.24, 0.9);
      }
    });
    for (let index = 0; index < 3; index += 1) {
      const bx = 36 + index * 48;
      drawBranch(ctx, [bx, 134], [bx - 3, 122], [bx + 4, 113], 2.0, 0.7, '#d2e3ae', '#82b391', '#4d8079');
      drawBlossom(ctx, bx + 4, 113, 8 + index * 1.1, C.ivory, C.goldLight, C.goldDeep, 0x5280 + index * 11, 5);
    }
    ctx.save();
    ctx.translate(132, 44);
    ctx.rotate(-0.32);
    oval(ctx, -5, 0, 8, 11, linear(ctx, -13, -7, 3, 9, [[0, rgba(C.goldLight, 0.92)], [0.55, rgba(C.gold, 0.88)], [1, rgba(C.terracotta, 0.58)]]), '', 0, -0.45);
    oval(ctx, 5, 1, 9, 12, linear(ctx, -4, -8, 14, 10, [[0, rgba(C.ivory, 0.94)], [0.5, rgba(C.coralLight, 0.9)], [1, rgba(C.coral, 0.64)]]), '', 0, 0.48);
    strokeCurve(ctx, [[0, -3], [0, 3], [1, 8]], C.woodDeep, 0.44, 1.1);
    ctx.restore();
    drawSparkle(ctx, 25, 44, 4.2, C.ivory, 0.64);
    drawSparkle(ctx, 140, 61, 3.4, C.goldLight, 0.64);
  } else {
    groundShadow(ctx, cx, baseY + 1, 49, 9, 0.22);
    softGlow(ctx, 77, 86, 55, 50, C.sky, 0.15);
    for (let index = 0; index < 15; index += 1) {
      const x = 31 + index * 7.1;
      const h = 28 + ((index * 17) % 27);
      strokeCurve(ctx, [[x, 133], [x + (index % 3 - 1) * 6, 133 - h * 0.55], [x + (index % 3 - 1) * 11, 133 - h]], index % 2 === 0 ? '#d2e4ad' : '#6ba588', index % 2 === 0 ? 0.56 : 0.42, 1.5);
      if (index % 2 === 0) {
        drawLeaf(ctx, x + (index % 3 - 1) * 5, 124 - h * 0.42, 15, 5.2, -1.7 + index * 0.43, '#d6e8b2', '#7eb38e', '#4c807a', true);
      }
    }
    drawBranch(ctx, [78, 133], [58, 89], [47, 42], 3.2, 0.9, '#c7dfae', '#78ad8e', '#4e817d');
    drawBranch(ctx, [82, 133], [87, 80], [82, 28], 3.4, 0.9, '#cce2b3', '#7db190', '#4e817d');
    drawBranch(ctx, [85, 133], [110, 88], [120, 52], 3.0, 0.8, '#c3dba9', '#74a98a', '#4e817d');
    const blueBells: Array<[number, number, number, string, string]> = [
      [46, 38, 13, '#e6f3f0', '#82c9d2'],
      [61, 57, 11, '#edf6f2', '#79c4cf'],
      [74, 34, 13, '#e2f0f2', '#6bb6ca'],
      [88, 55, 11, '#f0f5e9', '#8bd2c8'],
      [103, 45, 12, '#e6eff8', '#8ca5d0'],
      [116, 64, 11, '#f5eedb', '#a8b9e5'],
      [91, 82, 10, '#edf3e7', '#78b993']
    ];
    blueBells.forEach(([bx, by, br, light, mid], index) => {
      softGlow(ctx, bx, by, br * 1.9, br * 1.7, mid, 0.16);
      ctx.save();
      ctx.translate(bx, by);
      ctx.beginPath();
      ctx.moveTo(-br * 0.58, -br * 0.4);
      ctx.bezierCurveTo(-br * 0.2, -br * 0.86, br * 0.38, -br * 0.76, br * 0.66, -br * 0.24);
      ctx.bezierCurveTo(br * 0.94, br * 0.26, br * 0.54, br * 0.88, br * 0.1, br * 0.66);
      ctx.bezierCurveTo(-br * 0.34, br * 0.92, -br * 0.92, br * 0.28, -br * 0.58, -br * 0.4);
      ctx.closePath();
      ctx.fillStyle = linear(ctx, -br, -br, br, br, [[0, light], [0.55, mid], [1, mixHex(mid, C.blueDeep, 0.35)]]);
      ctx.fill();
      oval(ctx, -br * 0.22, -br * 0.32, br * 0.3, br * 0.19, rgba(C.cream, 0.52), '', 0, -0.45);
      softStroke(ctx, mixHex(mid, C.blueDeep, 0.4), 0.38, 1.1);
      ctx.stroke();
      ctx.restore();
      oval(ctx, bx, by + br * 0.76, br * 0.18, br * 0.13, C.goldLight);
      if (index % 2 === 0) drawLeaf(ctx, bx - 1, by + 6, 11, 3.8, -0.5 + index * 0.3, '#d9e9b6', '#84b695', '#4d807b', true);
    });
    drawBlossom(ctx, 31, 99, 10.5, C.ivory, C.goldLight, C.goldDeep, 0x5330, 6);
    drawBranch(ctx, [31, 132], [29, 117], [31, 108], 2.2, 0.7, '#cbe0af', '#7bae8c', '#4d807b');
    fillRound(ctx, 121, 118, 7, 15, 3.5, linear(ctx, 121, 118, 128, 133, [[0, C.ivory], [0.55, C.parchment], [1, C.terracotta]]));
    oval(ctx, 124.5, 115, 13, 6.8, linear(ctx, 111, 109, 138, 121, [[0, '#f6b59e'], [0.5, C.coral], [1, C.coralDeep]]), C.coralDeep, 1.0, 0, 0.42);
    oval(ctx, 121.5, 113.5, 4.8, 2.2, rgba(C.cream, 0.54), '', 0, -0.18);
    fillRound(ctx, 132, 124, 5, 10, 2.5, linear(ctx, 132, 124, 137, 134, [[0, C.cream], [1, C.terracotta]]));
    oval(ctx, 134.5, 122, 9, 4.8, linear(ctx, 125, 117, 144, 127, [[0, '#ffe0a0'], [0.55, C.gold], [1, C.amber]]));
    fillBlob(ctx, 33, 133, 17, 6, 0x5340, linear(ctx, 16, 127, 51, 139, [[0, '#bcd9a5'], [0.56, '#76aa8c'], [1, '#4e7f78']]), 8, 0.14);
    fillBlob(ctx, 136, 135, 15, 5, 0x5350, linear(ctx, 121, 129, 152, 140, [[0, '#b8d7a2'], [1, '#55877c']]), 8, 0.14);
    drawSparkle(ctx, 137, 32, 4.2, C.goldLight, 0.72);
    drawSparkle(ctx, 24, 67, 3.4, C.cream, 0.62);
  }
}

interface RockPalette {
  light: string;
  mid: string;
  deep: string;
  cool: string;
  rim: string;
}

function drawFacetedRock(
  ctx: Ctx,
  cx: number,
  baseY: number,
  rx: number,
  rockHeight: number,
  seed: number,
  palette: RockPalette,
  lean = 0
): void {
  const random = mulberry32(seed);
  const skew = lean * rx;
  const points: Point[] = [
    [cx - rx * 0.98, baseY - rockHeight * 0.06],
    [cx - rx * (0.92 + random() * 0.06), baseY - rockHeight * 0.38],
    [cx - rx * 0.64 + skew, baseY - rockHeight * 0.8],
    [cx - rx * 0.18 + skew, baseY - rockHeight * 0.99],
    [cx + rx * 0.29 + skew, baseY - rockHeight * 0.9],
    [cx + rx * 0.75, baseY - rockHeight * 0.61],
    [cx + rx * 0.98, baseY - rockHeight * 0.22],
    [cx + rx * 0.88, baseY + 1],
    [cx + rx * 0.18, baseY + 4],
    [cx - rx * 0.52, baseY + 3]
  ];
  softGlow(ctx, cx + rx * 0.18, baseY + 2, rx * 1.18, Math.max(7, rx * 0.24), C.shadow, 0.26);
  fillPoly(ctx, points, linear(ctx, cx - rx, baseY - rockHeight, cx + rx, baseY + 3, [
    [0, palette.light],
    [0.28, palette.mid],
    [0.68, mixHex(palette.mid, palette.deep, 0.62)],
    [1, palette.cool]
  ]), palette.cool, 1.7, 0.5);

  ctx.save();
  polygonPath(ctx, points);
  ctx.clip();
  softGlow(ctx, cx - rx * 0.34, baseY - rockHeight * 0.66, rx * 0.84, rockHeight * 0.64, palette.rim, 0.4);
  softGlow(ctx, cx + rx * 0.46, baseY - rockHeight * 0.12, rx * 0.78, rockHeight * 0.6, C.purpleShadow, 0.34);
  fillPoly(ctx, [
    [cx - rx * 0.9, baseY - rockHeight * 0.34],
    [cx - rx * 0.58 + skew, baseY - rockHeight * 0.81],
    [cx - rx * 0.15 + skew, baseY - rockHeight * 0.98],
    [cx - rx * 0.2, baseY - rockHeight * 0.52],
    [cx - rx * 0.56, baseY - rockHeight * 0.2]
  ], linear(ctx, cx - rx, baseY - rockHeight, cx, baseY, [
    [0, rgba(C.cream, 0.42)],
    [0.5, rgba(palette.light, 0.34)],
    [1, rgba(palette.mid, 0)]
  ]));
  fillPoly(ctx, [
    [cx + rx * 0.28 + skew, baseY - rockHeight * 0.9],
    [cx + rx * 0.74, baseY - rockHeight * 0.6],
    [cx + rx * 0.97, baseY - rockHeight * 0.2],
    [cx + rx * 0.55, baseY + 2],
    [cx + rx * 0.08, baseY - rockHeight * 0.34]
  ], linear(ctx, cx, baseY - rockHeight, cx + rx, baseY, [
    [0, rgba(palette.deep, 0.16)],
    [0.5, rgba(palette.deep, 0.46)],
    [1, rgba(palette.cool, 0.68)]
  ]));
  fillPoly(ctx, [
    [cx - rx * 0.8, baseY - rockHeight * 0.3],
    [cx - rx * 0.2, baseY - rockHeight * 0.52],
    [cx + rx * 0.08, baseY - rockHeight * 0.34],
    [cx - rx * 0.38, baseY - rockHeight * 0.08]
  ], linear(ctx, cx - rx * 0.8, baseY - rockHeight * 0.52, cx + rx * 0.1, baseY, [
    [0, rgba(palette.light, 0.46)],
    [1, rgba(palette.deep, 0.26)]
  ]));
  strokeCurve(ctx, [
    [cx - rx * 0.68 + skew, baseY - rockHeight * 0.78],
    [cx - rx * 0.48, baseY - rockHeight * 0.57],
    [cx - rx * 0.54, baseY - rockHeight * 0.31]
  ], palette.rim, 0.46, 1.5);
  strokeCurve(ctx, [
    [cx - rx * 0.2 + skew, baseY - rockHeight * 0.96],
    [cx + rx * 0.02, baseY - rockHeight * 0.66],
    [cx - rx * 0.08, baseY - rockHeight * 0.37],
    [cx + rx * 0.16, baseY - rockHeight * 0.12]
  ], palette.deep, 0.38, 1.3);
  strokeCurve(ctx, [
    [cx + rx * 0.34 + skew, baseY - rockHeight * 0.86],
    [cx + rx * 0.42, baseY - rockHeight * 0.54],
    [cx + rx * 0.67, baseY - rockHeight * 0.29]
  ], palette.cool, 0.46, 1.4);
  strokeCurve(ctx, [
    [cx - rx * 0.76, baseY - rockHeight * 0.19],
    [cx - rx * 0.25, baseY - rockHeight * 0.13],
    [cx + rx * 0.2, baseY - rockHeight * 0.17]
  ], C.cream, 0.28, 1.2);
  for (let index = 0; index < 9; index += 1) {
    const px = cx - rx * 0.72 + random() * rx * 1.35;
    const py = baseY - rockHeight * (0.1 + random() * 0.78);
    const size = 1 + random() * 2.2;
    oval(ctx, px, py, size * 1.7, size, rgba(index % 3 === 0 ? palette.rim : palette.deep, 0.24), '', 0, random() * 2);
  }
  ctx.restore();
  strokeCurve(ctx, [
    [points[2][0] + 1, points[2][1] + 3],
    [points[3][0] + 1, points[3][1] + 2],
    [points[4][0] - 2, points[4][1] + 4]
  ], C.cream, 0.44, 1.7);
}

function drawRockProp(ctx: Ctx, _width: number, height: number, variant: number): void {
  const palettes: readonly RockPalette[] = [
    { light: '#d3ddd2', mid: '#91aaa8', deep: '#5e7b85', cool: '#3f5c72', rim: '#fff1c9' },
    { light: '#ddd2bd', mid: '#a69d95', deep: '#6e7381', cool: '#465b72', rim: '#ffe6b5' },
    { light: '#d0d8cc', mid: '#8da5a1', deep: '#5b757d', cool: '#3c5671', rim: '#ffedc2' }
  ];
  const baseY = height - 12;
  groundShadow(ctx, 96, baseY, 66, 10, 0.24);
  if (variant === 0) {
    drawFacetedRock(ctx, 42, baseY + 1, 31, 51, 0x6100, palettes[1], -0.05);
    drawFacetedRock(ctx, 146, baseY + 2, 37, 64, 0x6110, palettes[0], 0.08);
    drawFacetedRock(ctx, 95, baseY + 4, 61, 103, 0x6120, { ...palettes[0], light: '#dde5d7', mid: '#91aaa4' }, -0.04);
    fillBlob(ctx, 74, baseY - 86, 22, 8, 0x6130, linear(ctx, 52, baseY - 94, 96, baseY - 78, [[0, '#d7e8b3'], [0.52, '#8dbf92'], [1, '#54877b']]), 8, 0.16);
    fillBlob(ctx, 120, baseY - 68, 13, 6, 0x6140, linear(ctx, 107, baseY - 74, 133, baseY - 62, [[0, '#d2e4ad'], [1, '#639588']]), 7, 0.15);
    for (let index = 0; index < 4; index += 1) {
      drawLeaf(ctx, 60 + index * 4, baseY - 84 + (index % 2) * 3, 12, 4.4, -1.2 + index * 0.48, '#dcebb7', '#83b791', '#4a807a', true);
    }
    drawLeaf(ctx, 139, baseY - 52, 13, 4.7, -0.35, '#d5e7b0', '#7fb38e', '#4a807a', true);
    drawLeaf(ctx, 145, baseY - 48, 11, 4.2, 0.5, '#cde2ac', '#78ad8d', '#4a807a', true);
    drawBlossom(ctx, 153, baseY - 64, 6.2, C.cream, C.blush, C.gold, 0x6150, 5);
  } else if (variant === 1) {
    drawFacetedRock(ctx, 138, baseY + 1, 28, 68, 0x6210, palettes[1], 0.12);
    drawFacetedRock(ctx, 84, baseY + 4, 68, 62, 0x6220, palettes[0], -0.1);
    drawFacetedRock(ctx, 47, baseY + 2, 27, 38, 0x6230, palettes[2], -0.08);
    drawFacetedRock(ctx, 157, baseY + 3, 19, 29, 0x6240, palettes[0], 0.1);
    fillBlob(ctx, 70, baseY - 52, 34, 7, 0x6250, linear(ctx, 36, baseY - 61, 104, baseY - 44, [[0, '#d9e8b4'], [0.52, '#8ebc91'], [1, '#51837a']]), 9, 0.13);
    fillBlob(ctx, 128, baseY - 59, 15, 5, 0x6260, linear(ctx, 113, baseY - 64, 143, baseY - 54, [[0, '#d3e3ae'], [1, '#639386']]), 7, 0.15);
    strokeCurve(ctx, [[37, baseY - 24], [75, baseY - 29], [116, baseY - 23], [153, baseY - 27]], C.cream, 0.38, 1.3);
    strokeCurve(ctx, [[45, baseY - 12], [83, baseY - 17], [121, baseY - 11]], palettes[0].cool, 0.36, 1.2);
    for (let index = 0; index < 5; index += 1) {
      const x = 32 + index * 15;
      drawLeaf(ctx, x, baseY - 6, 14, 5, -1.25 + index * 0.34, '#dceab5', '#80b28f', '#4b7e79', true);
    }
    drawBlossom(ctx, 32, baseY - 17, 7, C.ivory, C.blush, C.gold, 0x6270, 5);
    drawBlossom(ctx, 47, baseY - 22, 5.4, C.cream, C.coralLight, C.gold, 0x6280, 5);
    oval(ctx, 119, baseY - 4, 8, 3.2, linear(ctx, 111, baseY - 7, 127, baseY - 1, [[0, '#c8d8c6'], [1, '#637b83']]));
  } else {
    drawFacetedRock(ctx, 53, baseY + 1, 35, 67, 0x6310, palettes[2], -0.14);
    drawFacetedRock(ctx, 139, baseY + 2, 33, 76, 0x6320, palettes[1], 0.16);
    drawFacetedRock(ctx, 94, baseY + 5, 45, 111, 0x6330, { ...palettes[2], light: '#dbe1d5', rim: '#ffeeb5' }, 0.03);
    fillBlob(ctx, 91, baseY - 95, 18, 6, 0x6340, linear(ctx, 72, baseY - 101, 111, baseY - 89, [[0, '#d5e5af'], [0.55, '#88b98e'], [1, '#4e8279']]), 8, 0.15);
    fillBlob(ctx, 136, baseY - 64, 12, 5, 0x6350, linear(ctx, 123, baseY - 69, 149, baseY - 59, [[0, '#d1e2ac'], [1, '#5e8f83']]), 7, 0.16);
    for (let index = 0; index < 5; index += 1) {
      const x = 31 + index * 8.2;
      const h = 15 + (index % 3) * 6;
      strokeCurve(ctx, [[x, baseY + 1], [x - 3, baseY - h * 0.56], [x - 6 + index * 2.2, baseY - h]], index % 2 === 0 ? '#d4e5af' : '#6c9f83', 0.54, 1.4);
    }
    drawLeaf(ctx, 45, baseY - 61, 14, 5, -0.65, '#d8e7b0', '#80b38e', '#4a7d78', true);
    drawLeaf(ctx, 134, baseY - 68, 13, 4.8, -2.3, '#d3e3ae', '#79ad8b', '#4a7d78', true);
    drawBlossom(ctx, 148, baseY - 73, 6.2, C.ivory, C.goldLight, C.goldDeep, 0x6360, 5);
    oval(ctx, 115, baseY - 5, 7.5, 3.2, linear(ctx, 107, baseY - 8, 123, baseY - 1, [[0, '#c5d5c4'], [1, '#5d7781']]));
  }
  softGlow(ctx, 47, 48, 74, 43, C.goldLight, 0.07);
}

function drawSignProp(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = height - 9;
  groundShadow(ctx, cx + 3, baseY - 1, 58, 9, 0.24);
  softGlow(ctx, 38, 36, 92, 86, C.goldLight, 0.09);

  const post = (): void => {
    ctx.beginPath();
    ctx.moveTo(80, 37);
    ctx.quadraticCurveTo(86, 31, 94, 38);
    ctx.lineTo(97, 143);
    ctx.quadraticCurveTo(104, 174, 101, 189);
    ctx.lineTo(76, 189);
    ctx.quadraticCurveTo(74, 171, 82, 144);
    ctx.closePath();
  };
  ctx.save();
  post();
  ctx.fillStyle = linear(ctx, 78, 38, 103, 187, [
    [0, '#efd2a2'],
    [0.28, '#c99567'],
    [0.66, '#956247'],
    [1, '#5c4a54']
  ]);
  ctx.fill();
  ctx.clip();
  for (let index = 0; index < 7; index += 1) {
    const gx = 80 + index * 3.2;
    strokeCurve(ctx, [[gx, 55], [gx - 2, 106], [gx + 1, 150], [gx - 1, 182]], index % 3 === 0 ? C.cream : C.woodDeep, index % 3 === 0 ? 0.3 : 0.34, 1.1);
  }
  softGlow(ctx, 101, 161, 18, 45, C.purpleShadow, 0.4);
  softGlow(ctx, 78, 58, 12, 27, C.goldLight, 0.28);
  ctx.restore();

  const board = (): void => {
    ctx.beginPath();
    ctx.moveTo(27, 57);
    ctx.quadraticCurveTo(44, 43, 91, 42);
    ctx.quadraticCurveTo(136, 43, 154, 57);
    ctx.quadraticCurveTo(161, 93, 152, 132);
    ctx.quadraticCurveTo(136, 147, 112, 136);
    ctx.quadraticCurveTo(90, 148, 68, 136);
    ctx.quadraticCurveTo(45, 147, 29, 131);
    ctx.quadraticCurveTo(20, 94, 27, 57);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(3, 6);
  board();
  ctx.fillStyle = rgba(C.purpleShadow, 0.24);
  ctx.fill();
  ctx.restore();

  ctx.save();
  board();
  ctx.fillStyle = linear(ctx, 31, 40, 151, 145, [
    [0, '#f6e0b4'],
    [0.22, '#e5bb84'],
    [0.52, '#c88f5e'],
    [0.78, '#9c6b4e'],
    [1, '#73505a']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 50, 55, 66, 45, C.goldLight, 0.36);
  softGlow(ctx, 147, 131, 66, 61, C.purpleShadow, 0.38);
  const random = mulberry32(0x7a10);
  for (let index = 0; index < 12; index += 1) {
    const gy = 51 + index * 7.6 + random() * 3;
    const bend = (random() - 0.5) * 8;
    strokeCurve(ctx, [
      [25 + random() * 20, gy],
      [65, gy + bend * 0.4],
      [112, gy - bend * 0.35],
      [157 - random() * 16, gy + bend * 0.2]
    ], index % 3 === 0 ? C.ivory : C.woodDeep, index % 3 === 0 ? 0.25 : 0.26, index % 4 === 0 ? 1.5 : 1);
  }
  for (let knot = 0; knot < 2; knot += 1) {
    const kx = 48 + knot * 85;
    const ky = 82 + (knot % 2) * 23;
    oval(ctx, kx, ky, 11, 5.2, rgba(C.woodDeep, 0.26), C.woodDeep, 1.1, -0.1 + knot * 0.2, 0.35);
    oval(ctx, kx - 1, ky - 0.6, 6.5, 2.8, rgba(C.cream, 0.16), '', 0, -0.1 + knot * 0.2);
    oval(ctx, kx + 0.4, ky + 0.4, 2.8, 1.4, rgba(C.woodDeep, 0.24));
  }
  ctx.save();
  ctx.translate(cx, 91);
  ctx.scale(0.91, 0.86);
  ctx.translate(-cx, -91);
  board();
  softStroke(ctx, C.woodDeep, 0.44, 1.5);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[38, 62], [58, 52], [92, 50], [125, 52]], C.cream, 0.5, 1.6);
  ctx.restore();

  const corners: readonly Point[][] = [
    [[24, 57], [59, 48], [53, 61], [40, 69], [29, 69]],
    [[156, 57], [122, 48], [128, 61], [141, 69], [151, 69]],
    [[27, 127], [41, 136], [46, 147], [35, 142], [27, 135]],
    [[153, 127], [139, 136], [134, 147], [145, 142], [153, 135]]
  ];
  corners.forEach((points, index) => {
    fillPoly(ctx, points, linear(ctx, points[0][0], 49, points[1][0], 146, [
      [0, C.goldLight],
      [0.38, C.gold],
      [0.78, C.goldDeep],
      [1, '#8b6a52']
    ]), C.woodDeep, 1, 0.4);
  });
  [[39, 57], [141, 57], [35, 134], [145, 134]].forEach(([rx, ry], index) => {
    oval(ctx, rx, ry, 2.8, 2.8, radial(ctx, rx - 1, ry - 1, 0.2, 3.4, [
      [0, C.ivory],
      [0.45, C.gold],
      [1, '#85664f']
    ]));
    softGlow(ctx, rx - 1, ry - 1, 4, 4, C.goldLight, index % 2 === 0 ? 0.3 : 0.18);
  });

  softGlow(ctx, cx, 56, 22, 19, C.goldLight, 0.22);
  oval(ctx, cx, 55, 12, 12, radial(ctx, cx - 3, 51, 1, 14, [
    [0, C.ivory],
    [0.3, C.goldLight],
    [0.68, C.gold],
    [1, '#917052']
  ]), C.goldDeep, 1.1, 0, -0.35);
  drawLeaf(ctx, cx - 1, 55, 10, 4.4, -2.2, C.ivory, C.goldLight, C.goldDeep, true);
  drawLeaf(ctx, cx + 1, 55, 10, 4.4, -0.92, C.ivory, C.goldLight, C.goldDeep, true);

  fillRound(ctx, 72, 178, 36, 15, 6, linear(ctx, 72, 178, 108, 193, [
    [0, C.stoneLight],
    [0.46, C.stone],
    [0.8, C.stoneDark],
    [1, C.purpleShadow]
  ]), C.purpleShadow, 1.3, 0.36);
  strokeCurve(ctx, [[77, 181], [86, 179], [99, 181]], C.cream, 0.5, 1.3);
  fillBlob(ctx, 79, 180, 14, 4, 0x7a20, linear(ctx, 65, 174, 92, 184, [[0, '#cfe4b1'], [1, '#5c9182']]), 7, 0.16);
  for (let index = 0; index < 5; index += 1) {
    const x = 38 + index * 6;
    drawLeaf(ctx, x, 193, 17 + (index % 2) * 5, 5, -1.2 + index * 0.27, '#dceab5', '#80b68f', '#427a78', true);
  }
  drawLeaf(ctx, 116, 194, 17, 5, -1.86, '#d6e7b4', '#78ac8d', '#417775', true);
  drawLeaf(ctx, 127, 195, 14, 4.5, -1.58, '#d1e3af', '#6fa68a', '#3f7273', true);
  drawBlossom(ctx, 119, 188, 5.6, C.ivory, C.blush, C.gold, 0x7a30, 5);
  drawSparkle(ctx, 154, 39, 4.5, C.goldLight, 0.7);
}

function drawLampProp(ctx: Ctx, _width: number, height: number): void {
  const cx = 80;
  const baseY = height - 8;
  groundShadow(ctx, cx + 2, baseY - 1, 43, 9, 0.25);
  softGlow(ctx, cx, 68, 76, 74, C.goldLight, 0.16);
  softGlow(ctx, cx, 68, 43, 48, C.cream, 0.15);

  fillRound(ctx, 54, 226, 52, 18, 7, linear(ctx, 52, 224, 108, 244, [
    [0, '#f5ebd5'],
    [0.28, C.stoneLight],
    [0.6, C.stone],
    [0.86, C.stoneDark],
    [1, C.purpleShadow]
  ]), C.purpleShadow, 1.5, 0.38);
  fillRound(ctx, 61, 213, 38, 16, 5, linear(ctx, 60, 212, 100, 229, [
    [0, C.ivory],
    [0.34, C.stoneLight],
    [0.7, C.stoneMid],
    [1, '#506774']
  ]), C.purpleShadow, 1.3, 0.38);
  fillRound(ctx, 67, 202, 26, 13, 4.5, linear(ctx, 66, 201, 94, 215, [
    [0, C.cream],
    [0.45, C.stone],
    [1, C.stoneDark]
  ]), C.purpleShadow, 1.2, 0.36);
  strokeCurve(ctx, [[59, 229], [73, 227], [93, 229]], C.cream, 0.52, 1.5);
  strokeCurve(ctx, [[66, 216], [79, 214], [94, 217]], C.cream, 0.44, 1.2);
  fillBlob(ctx, 61, 228, 12, 4, 0x7b10, linear(ctx, 49, 222, 73, 232, [[0, '#cfe4b2'], [1, '#5e9282']]), 7, 0.17);

  const shaft = (): void => {
    ctx.beginPath();
    ctx.moveTo(74, 108);
    ctx.lineTo(86, 108);
    ctx.bezierCurveTo(85, 137, 87, 168, 83, 203);
    ctx.lineTo(77, 203);
    ctx.bezierCurveTo(73, 168, 75, 137, 74, 108);
    ctx.closePath();
  };
  ctx.save();
  shaft();
  ctx.fillStyle = linear(ctx, 73, 108, 88, 201, [
    [0, '#fff0bf'],
    [0.22, C.goldLight],
    [0.48, C.gold],
    [0.74, C.goldDeep],
    [1, '#71564e']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 87, 158, 12, 58, C.purpleShadow, 0.42);
  softGlow(ctx, 74, 144, 8, 45, C.ivory, 0.3);
  strokeCurve(ctx, [[78.5, 112], [78, 152], [80, 197]], C.woodDeep, 0.34, 1.2);
  strokeCurve(ctx, [[82.5, 112], [82.4, 156], [81.5, 198]], C.cream, 0.38, 1);
  ctx.restore();

  const collar = (cy: number, half: number): void => {
    fillRound(ctx, cx - half, cy - 4.5, half * 2, 9, 4.2, linear(ctx, cx - half, cy - 5, cx + half, cy + 5, [
      [0, C.ivory],
      [0.25, C.goldLight],
      [0.55, C.gold],
      [0.82, C.goldDeep],
      [1, '#6e5550']
    ]), '#74594e', 1.1, 0.4);
    strokeCurve(ctx, [[cx - half * 0.65, cy - 2], [cx, cy - 2.8], [cx + half * 0.55, cy - 2]], C.cream, 0.52, 1.1);
  };
  collar(204, 15);
  collar(174, 12);
  collar(143, 10);
  collar(112, 18);

  const scroll = (direction: number): void => {
    strokeCurve(ctx, [
      [cx + direction * 13, 108],
      [cx + direction * 31, 105],
      [cx + direction * 37, 92],
      [cx + direction * 27, 84],
      [cx + direction * 19, 90]
    ], C.goldDeep, 0.58, 2.2);
    strokeCurve(ctx, [
      [cx + direction * 13, 107],
      [cx + direction * 29, 103],
      [cx + direction * 34, 92]
    ], C.ivory, 0.54, 1.1);
    oval(ctx, cx + direction * 18.4, 91, 3.1, 3.1, linear(ctx, cx + direction * 18 - 3, 88, cx + direction * 18 + 3, 94, [[0, C.goldLight], [1, C.goldDeep]]));
  };
  scroll(-1);
  scroll(1);

  const glass = (): void => {
    ctx.beginPath();
    ctx.moveTo(66, 53);
    ctx.lineTo(94, 53);
    ctx.lineTo(103, 86);
    ctx.quadraticCurveTo(100, 99, 80, 101);
    ctx.quadraticCurveTo(60, 99, 57, 86);
    ctx.closePath();
  };
  ctx.save();
  glass();
  ctx.fillStyle = radial(ctx, 77, 68, 3, 43, [
    [0, '#fffef0'],
    [0.25, '#fff3bd'],
    [0.55, C.goldLight],
    [0.78, C.amber],
    [1, '#c87957']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 81, 76, 22, 28, C.coralLight, 0.42);
  fillPoly(ctx, [[64, 55], [72, 55], [63, 88], [59, 82]], linear(ctx, 60, 54, 72, 93, [[0, rgba(C.ivory, 0.74)], [1, rgba(C.ivory, 0.08)]]));
  fillPoly(ctx, [[92, 82], [100, 83], [98, 96], [88, 99]], rgba(C.skyLight, 0.32));
  oval(ctx, 81, 76, 5.6, 10.5, radial(ctx, 80, 72, 1, 10, [[0, '#fffef2'], [0.45, C.goldLight], [0.8, C.amber], [1, rgba(C.coral, 0)]]), '', 0, 0.08);
  ctx.restore();
  ctx.save();
  glass();
  softStroke(ctx, '#85624e', 0.52, 1.7);
  ctx.stroke();
  ctx.restore();

  fillRound(ctx, 78.6, 53, 2.8, 46, 1.4, linear(ctx, 78, 53, 82, 99, [[0, C.goldLight], [0.5, C.gold], [1, C.goldDeep]]));
  fillRound(ctx, 58, 51, 44, 5.5, 2.7, linear(ctx, 58, 50, 102, 57, [[0, C.ivory], [0.38, C.goldLight], [0.7, C.gold], [1, C.goldDeep]]), '#7a5e50', 1, 0.4);
  fillRound(ctx, 59, 91, 42, 4.2, 2.1, linear(ctx, 59, 91, 101, 96, [[0, C.goldLight], [0.5, C.gold], [1, '#87654f']]));

  const cap = (): void => {
    ctx.beginPath();
    ctx.moveTo(49, 52);
    ctx.quadraticCurveTo(64, 45, 73, 33);
    ctx.quadraticCurveTo(80, 27, 87, 33);
    ctx.quadraticCurveTo(96, 45, 111, 52);
    ctx.quadraticCurveTo(95, 58, 80, 56);
    ctx.quadraticCurveTo(64, 58, 49, 52);
    ctx.closePath();
  };
  ctx.save();
  cap();
  ctx.fillStyle = linear(ctx, 49, 34, 108, 58, [
    [0, C.ivory],
    [0.22, C.goldLight],
    [0.52, C.gold],
    [0.8, C.goldDeep],
    [1, '#6f5750']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 108, 50, 22, 18, C.purpleShadow, 0.36);
  ctx.restore();
  strokeCurve(ctx, [[54, 51], [67, 42], [78, 33]], C.cream, 0.56, 1.4);
  fillPoly(ctx, [[80, 18], [89, 32], [80, 46], [71, 32]], linear(ctx, 71, 18, 89, 46, [
    [0, C.ivory],
    [0.3, C.goldLight],
    [0.62, C.gold],
    [1, C.goldDeep]
  ]), '#7a5c4e', 1, 0.38);
  oval(ctx, 80, 31, 4.2, 4.2, radial(ctx, 78.6, 29.4, 0.4, 5, [[0, C.ivory], [0.45, C.goldLight], [1, C.goldDeep]]));
  strokeCurve(ctx, [[74, 104], [80, 111], [86, 104]], C.goldDeep, 0.56, 2);
  oval(ctx, 80, 112, 3.6, 5, linear(ctx, 77, 107, 84, 118, [[0, C.goldLight], [0.55, C.gold], [1, C.goldDeep]]));

  drawSparkle(ctx, 117, 61, 4.2, C.goldLight, 0.68);
  drawSparkle(ctx, 43, 82, 3.1, C.cream, 0.56);
  oval(ctx, 106, 40, 2.2, 2.2, rgba(C.goldLight, 0.62));
  oval(ctx, 51, 72, 1.8, 1.8, rgba(C.cream, 0.5));
  for (let index = 0; index < 4; index += 1) {
    drawLeaf(ctx, 48 + index * 5.5, 241, 16 + (index % 2) * 4, 5, -1.18 + index * 0.25, '#dceab4', '#80b58e', '#427a77', true);
  }
  drawLeaf(ctx, 103, 242, 16, 5, -1.83, '#d7e6b2', '#78ac8c', '#407675', true);
  drawBlossom(ctx, 105, 234, 5.2, C.ivory, C.blush, C.gold, 0x7b20, 5);
}

function drawCaveProp(ctx: Ctx, width: number, height: number): void {
  const baseY = height - 11;
  const cx = width / 2;
  groundShadow(ctx, cx + 3, baseY - 1, 91, 13, 0.28);
  softGlow(ctx, 56, 38, 93, 82, C.goldLight, 0.1);

  const mountain: readonly Point[] = [
    [19, baseY], [24, 172], [33, 149], [44, 125], [59, 103], [70, 80],
    [86, 62], [100, 38], [112, 24], [126, 30], [138, 47], [153, 63],
    [167, 83], [181, 106], [193, 133], [201, 163], [204, baseY]
  ];
  ctx.save();
  smoothThrough(ctx, mountain, true);
  ctx.fillStyle = linear(ctx, 41, 23, 188, 198, [
    [0, '#f1ead6'],
    [0.2, '#cbd8d0'],
    [0.45, '#92aeb0'],
    [0.7, '#627d8b'],
    [1, '#3c536a']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 90, 37, 82, 58, C.goldLight, 0.4);
  softGlow(ctx, 192, 174, 72, 86, C.purpleShadow, 0.46);
  softGlow(ctx, 110, 190, 86, 31, C.shadow, 0.32);

  fillPoly(ctx, [[25, 198], [33, 150], [59, 103], [86, 62], [103, 52], [86, 90], [67, 130], [57, 172], [57, 198]], linear(ctx, 26, 74, 97, 195, [
    [0, '#fff3d2'],
    [0.4, '#d6ddd0'],
    [0.76, '#9ab3b4'],
    [1, '#6d8b96']
  ]));
  fillPoly(ctx, [[110, 24], [138, 47], [167, 83], [193, 133], [204, 198], [163, 198], [162, 143], [138, 94], [112, 61]], linear(ctx, 113, 29, 202, 190, [
    [0, '#8fa9ad'],
    [0.42, '#637d8b'],
    [0.76, '#4a6378'],
    [1, '#354b66']
  ]));
  fillPoly(ctx, [[86, 62], [112, 24], [126, 30], [138, 47], [126, 58], [107, 49]], linear(ctx, 88, 27, 133, 60, [
    [0, '#fff6df'],
    [0.54, '#d9e0d2'],
    [1, '#a7b9b5']
  ]));
  fillPoly(ctx, [[165, 112], [181, 106], [193, 133], [201, 163], [204, 198], [179, 198], [178, 153]], rgba(C.purpleShadow, 0.22));

  const strata: readonly (readonly Point[])[] = [
    [[33, 147], [55, 137], [65, 118], [86, 104]],
    [[42, 177], [69, 160], [86, 134], [99, 112]],
    [[151, 64], [154, 91], [174, 112], [188, 142], [193, 174]],
    [[131, 58], [146, 82], [151, 108], [169, 137], [172, 178]],
    [[105, 49], [118, 68], [126, 91]],
    [[61, 87], [78, 77], [90, 59]],
    [[29, 183], [49, 166], [56, 145]]
  ];
  strata.forEach((points, index) => {
    strokeCurve(ctx, points, index < 4 ? '#f5eedb' : '#38556b', index < 4 ? 0.36 : 0.34, index % 2 === 0 ? 1.6 : 1.2);
    strokeCurve(ctx, points.map(([x, y]) => [x + 1.4, y + 2.6] as Point), '#38556b', 0.26, 1);
  });
  for (let index = 0; index < 9; index += 1) {
    const random = mulberry32(0x7c10 + index * 37);
    const px = 31 + random() * 152;
    const py = 48 + random() * 128;
    const size = 2 + random() * 4;
    fillPoly(ctx, [[px, py], [px + size * 1.8, py + size * 0.5], [px + size * 0.7, py + size * 1.5]], rgba(index % 3 === 0 ? C.cream : C.purpleShadow, 0.2));
  }
  ctx.restore();
  strokeCurve(ctx, [[34, 149], [44, 125], [59, 103], [70, 80], [86, 62], [100, 38], [112, 25]], C.cream, 0.58, 2);
  strokeCurve(ctx, [[126, 31], [138, 47], [153, 63], [167, 83], [181, 106], [193, 133]], C.purpleShadow, 0.32, 1.6);

  const caveMouth = (): void => {
    ctx.beginPath();
    ctx.moveTo(111, 95);
    ctx.bezierCurveTo(88, 97, 69, 116, 63, 141);
    ctx.bezierCurveTo(59, 160, 59, 181, 65, 194);
    ctx.lineTo(159, 194);
    ctx.bezierCurveTo(165, 180, 165, 159, 160, 140);
    ctx.bezierCurveTo(153, 115, 134, 97, 111, 95);
    ctx.closePath();
  };
  ctx.save();
  caveMouth();
  ctx.fillStyle = radial(ctx, 111, 170, 5, 77, [
    [0, '#3b6578'],
    [0.25, '#294f65'],
    [0.56, '#19364d'],
    [0.82, '#0e2439'],
    [1, '#091a2b']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 105, 177, 39, 23, C.skyLight, 0.23);
  softGlow(ctx, 142, 162, 21, 35, C.blueLight, 0.12);
  fillPoly(ctx, [[55, 194], [71, 165], [94, 151], [108, 159], [118, 157], [134, 148], [155, 169], [166, 194]], linear(ctx, 62, 146, 156, 195, [
    [0, rgba('#507d8b', 0.34)],
    [0.55, rgba('#233f58', 0.5)],
    [1, rgba('#10263b', 0.68)]
  ]));
  fillPoly(ctx, [[98, 195], [105, 164], [112, 159], [116, 165], [125, 195]], linear(ctx, 103, 158, 120, 196, [
    [0, rgba('#7bb1b5', 0.22)],
    [0.5, rgba('#3f6579', 0.28)],
    [1, rgba('#1c374c', 0.1)]
  ]));
  fillPoly(ctx, [[82, 197], [88, 180], [94, 177], [92, 197]], '#172f44');
  fillPoly(ctx, [[124, 197], [129, 180], [137, 175], [137, 197]], '#122b3f');
  fillPoly(ctx, [[145, 197], [149, 184], [155, 187], [157, 197]], '#10283b');
  const stalactites: readonly Point[][] = [
    [[84, 102], [96, 100], [101, 119], [96, 135], [89, 121]],
    [[106, 96], [121, 97], [125, 114], [117, 132], [111, 115]],
    [[130, 102], [142, 108], [144, 127], [137, 138], [134, 117]],
    [[70, 121], [79, 115], [82, 134], [76, 145], [72, 132]]
  ];
  stalactites.forEach((points, index) => {
    fillPoly(ctx, points, linear(ctx, points[0][0] - 5, 100, points[2][0] + 5, 138, [
      [0, '#78939c'],
      [0.46, '#456476'],
      [1, '#1f3b51']
    ]), '#162e44', 1, 0.34);
    strokeCurve(ctx, [points[0], points[1]], C.cream, 0.34, 1.1);
  });
  softGlow(ctx, 83, 158, 7, 12, C.skyLight, 0.44);
  fillPoly(ctx, [[80, 165], [83, 150], [86, 164], [84, 172], [82, 172]], linear(ctx, 80, 150, 88, 172, [[0, '#e5ffff'], [0.48, C.skyLight], [1, C.skyDeep]]));
  softGlow(ctx, 144, 153, 6, 10, C.blueLight, 0.38);
  fillPoly(ctx, [[142, 161], [145, 147], [148, 160], [146, 167], [143, 167]], linear(ctx, 142, 147, 149, 167, [[0, '#fff6d3'], [0.5, C.blueLight], [1, C.blue]]));
  for (let index = 0; index < 4; index += 1) {
    drawSparkle(ctx, 84 + index * 16, 139 + (index % 2) * 11, 2.3, C.cream, 0.46, index * 0.3);
  }
  ctx.restore();
  strokeCurve(ctx, [[110, 97], [84, 102], [67, 129], [62, 155]], '#91c6c8', 0.48, 1.8);
  strokeCurve(ctx, [[111, 97], [137, 103], [155, 131], [161, 158]], C.purpleShadow, 0.44, 1.7);

  const jambBlocks: readonly Point[][] = [
    [[42, 149], [61, 145], [59, 163], [45, 167]],
    [[45, 168], [59, 164], [57, 182], [48, 185]],
    [[47, 186], [58, 183], [61, 197], [53, 197]],
    [[160, 146], [179, 151], [176, 168], [162, 164]],
    [[162, 165], [176, 169], [173, 185], [160, 182]],
    [[160, 183], [172, 186], [170, 197], [158, 197]]
  ];
  jambBlocks.forEach((points, index) => {
    const warm = index % 2 === 0;
    fillPoly(ctx, points, linear(ctx, points[0][0], points[0][1], points[2][0], points[2][1], [
      [0, warm ? '#f4ebd7' : '#dce1d6'],
      [0.42, warm ? '#c4c9bc' : '#aabdbd'],
      [0.78, warm ? '#8fa0a2' : '#748e98'],
      [1, warm ? '#627b88' : '#496477']
    ]), C.purpleShadow, 1.2, 0.38);
    strokeCurve(ctx, [points[0], points[1]], C.cream, 0.45, 1.1);
  });
  const blockCount = 12;
  for (let index = 0; index < blockCount; index += 1) {
    const gap = 0.015;
    const a0 = Math.PI * (0.94 + (index / blockCount) * 1.12) + gap;
    const a1 = Math.PI * (0.94 + ((index + 1) / blockCount) * 1.12) - gap;
    const wedge: Point[] = [
      [111 + Math.cos(a0) * 72, 145 + Math.sin(a0) * 67],
      [111 + Math.cos(a1) * 72, 145 + Math.sin(a1) * 67],
      [111 + Math.cos(a1) * 57, 145 + Math.sin(a1) * 54],
      [111 + Math.cos(a0) * 57, 145 + Math.sin(a0) * 54]
    ];
    const lightBlock = index % 3 !== 1;
    fillPoly(ctx, wedge, linear(ctx, wedge[0][0] - 8, wedge[0][1] - 4, wedge[1][0] + 8, wedge[2][1] + 8, [
      [0, lightBlock ? '#fff1d3' : '#d9dfd5'],
      [0.35, lightBlock ? '#d6d4c2' : '#b9c5c1'],
      [0.72, lightBlock ? '#9cadab' : '#849da2'],
      [1, lightBlock ? '#6d8790' : '#536f7e']
    ]), C.purpleShadow, 1.3, 0.42);
    if (index === 4 || index === 5 || index === 6) {
      strokeCurve(ctx, [wedge[0], wedge[1]], C.cream, 0.56, 1.5);
    }
  }

  fillBlob(ctx, 68, 84, 24, 9, 0x7c20, linear(ctx, 44, 76, 93, 92, [[0, '#e1edbf'], [0.45, '#94c195'], [1, '#4d827a']]), 9, 0.16);
  fillBlob(ctx, 154, 104, 17, 7, 0x7c30, linear(ctx, 137, 98, 173, 112, [[0, '#daebb9'], [0.5, '#89b991'], [1, '#477b77']]), 8, 0.16);
  fillBlob(ctx, 33, 162, 11, 8, 0x7c40, linear(ctx, 22, 154, 46, 170, [[0, '#d8e8b6'], [1, '#53877d']]), 7, 0.16);
  fillBlob(ctx, 188, 173, 11, 8, 0x7c50, linear(ctx, 177, 165, 199, 181, [[0, '#cfe1b3'], [1, '#46736f']]), 7, 0.16);

  const vine = (points: readonly Point[], seed: number): void => {
    strokeCurve(ctx, points, C.leafDeep, 0.54, 1.8);
    for (let index = 1; index < points.length; index += 1) {
      const [x, y] = points[index];
      const side = index % 2 === 0 ? 1 : -1;
      drawLeaf(ctx, x, y, 13 + (index % 3) * 2, 4.8, side * 0.7 + 1.57, '#e0ecb9', '#84b991', '#3f7778', true);
      if (index === 2) drawBlossom(ctx, x + side * 7, y + 3, 5.4, C.ivory, C.blush, C.gold, seed + index * 17, 5);
    }
  };
  vine([[43, 109], [35, 125], [38, 142], [44, 157], [47, 176]], 0x7c60);
  vine([[180, 132], [189, 148], [184, 165], [176, 181]], 0x7c70);
  vine([[85, 69], [96, 73], [103, 84], [111, 89]], 0x7c80);

  for (let index = 0; index < 6; index += 1) {
    drawLeaf(ctx, 20 + index * 7, 199, 19 - (index % 2) * 3, 5.4, -1.28 + index * 0.16, '#dcebb8', '#82b790', '#427b78', true);
  }
  for (let index = 0; index < 6; index += 1) {
    drawLeaf(ctx, 176 + index * 6, 200, 18 - (index % 3) * 2, 5.2, -1.9 + index * 0.17, '#d4e5b4', '#76ab8c', '#3c7276', true);
  }
  drawBlossom(ctx, 31, 189, 6, C.ivory, C.blush, C.gold, 0x7c90, 5);
  drawBlossom(ctx, 191, 193, 5.4, C.cream, C.coralLight, C.gold, 0x7ca0, 5);
  oval(ctx, 164, 197, 8, 3.4, linear(ctx, 155, 193, 173, 201, [[0, '#d6ded1'], [1, '#607c87']]));
  oval(ctx, 73, 201, 5.8, 2.6, linear(ctx, 66, 198, 80, 204, [[0, '#d9e1d3'], [1, '#6a858c']]));

  const mushroom = (x: number, y: number, capWidth: number, capColor: string): void => {
    fillRound(ctx, x - capWidth * 0.12, y - capWidth * 0.45, capWidth * 0.24, capWidth * 0.6, 2, linear(ctx, x - 2, y - 8, x + 2, y, [[0, C.ivory], [1, C.linen]]));
    oval(ctx, x, y - capWidth * 0.48, capWidth * 0.58, capWidth * 0.31, radial(ctx, x - capWidth * 0.18, y - capWidth * 0.58, 1, capWidth * 0.64, [
      [0, C.ivory],
      [0.3, C.coralLight],
      [0.75, capColor],
      [1, mixHex(capColor, C.purpleShadow, 0.42)]
    ]), C.coralDeep, 1, 0, 0.34);
    oval(ctx, x - capWidth * 0.18, y - capWidth * 0.6, 2, 1.4, rgba(C.cream, 0.72));
  };
  mushroom(57, 197, 11, C.coral);
  mushroom(67, 200, 7, C.amber);
  drawSparkle(ctx, 23, 54, 4.5, C.goldLight, 0.64);
  drawSparkle(ctx, 199, 89, 3.6, C.cream, 0.54);
}

type AltarState = 'locked' | 'unlocked' | 'claimed';

function drawAltarProp(ctx: Ctx, width: number, height: number, state: AltarState): void {
  const cx = width / 2;
  const palette = state === 'locked'
    ? { light: '#e0e3d9', mid: '#9aaeb2', deep: '#617989', cool: '#3e566d', rune: '#8bb4be', aura: C.blueLight }
    : state === 'unlocked'
      ? { light: '#fff1d6', mid: '#c8c6b8', deep: '#778898', cool: '#405570', rune: C.skyLight, aura: C.goldLight }
      : { light: '#f9ecd5', mid: '#c1c7b7', deep: '#7d8c89', cool: '#4c5a70', rune: C.goldLight, aura: C.gold };
  groundShadow(ctx, cx + 2, 212, 94, 13, 0.27);
  if (state === 'unlocked') {
    softGlow(ctx, cx, 115, 106, 106, C.skyLight, 0.16);
    softGlow(ctx, cx, 115, 62, 74, C.goldLight, 0.14);
  } else if (state === 'claimed') {
    softGlow(ctx, cx, 144, 92, 68, C.goldLight, 0.12);
  } else {
    softGlow(ctx, cx, 128, 88, 86, C.blue, 0.07);
  }

  const step = (cy: number, rx: number, ry: number, thickness: number, tint: number): void => {
    ctx.beginPath();
    ctx.moveTo(cx + rx, cy);
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI);
    ctx.lineTo(cx - rx, cy + thickness);
    ctx.ellipse(cx, cy + thickness, rx, ry, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, cx - rx, cy, cx + rx, cy + thickness + ry, [
      [0, mixHex(palette.light, palette.mid, tint)],
      [0.38, palette.mid],
      [0.76, palette.deep],
      [1, palette.cool]
    ]);
    ctx.fill();
    ctx.save();
    softStroke(ctx, palette.cool, 0.42, 1.5);
    ctx.stroke();
    ctx.restore();
    oval(ctx, cx, cy, rx, ry, linear(ctx, cx - rx, cy - ry, cx + rx, cy + ry, [
      [0, palette.light],
      [0.42, mixHex(palette.light, palette.mid, 0.5)],
      [0.8, palette.mid],
      [1, palette.deep]
    ]), palette.cool, 1.4, 0, 0.36);
    strokeCurve(ctx, [
      [cx - rx * 0.78, cy + ry * 0.4],
      [cx, cy + ry * 0.97],
      [cx + rx * 0.78, cy + ry * 0.38]
    ], C.cream, 0.32, 1.2);
    softGlow(ctx, cx + rx * 0.5, cy + thickness + ry * 0.45, rx * 0.58, thickness * 1.2, C.purpleShadow, 0.24);
  };
  step(202, 98, 14, 8, 0.2);
  step(195, 83, 12, 8, 0.38);

  const drawRune = (x: number, y: number, size: number, variant: number, alpha: number): void => {
    const glowAlpha = state === 'unlocked' ? 0.44 : state === 'claimed' ? 0.2 : 0.08;
    softGlow(ctx, x, y, size * 2.2, size * 2.2, palette.rune, glowAlpha);
    const bold = state === 'unlocked';
    ctx.save();
    if (bold) {
      softStroke(ctx, palette.rune, alpha, 2.1);
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size * 0.72, y);
      ctx.lineTo(x, y + size);
      ctx.lineTo(x - size * 0.72, y);
      ctx.closePath();
      ctx.stroke();
    }
    softStroke(ctx, palette.rune, alpha, bold ? 1.7 : 1.4);
    ctx.beginPath();
    if (variant % 4 === 0) {
      ctx.moveTo(x, y - size * 0.72);
      ctx.lineTo(x + size * 0.48, y);
      ctx.lineTo(x, y + size * 0.72);
      ctx.lineTo(x - size * 0.48, y);
      ctx.closePath();
      ctx.moveTo(x, y - size * 0.22);
      ctx.lineTo(x, y + size * 0.25);
    } else if (variant % 4 === 1) {
      ctx.moveTo(x, y - size * 0.78);
      ctx.lineTo(x, y + size * 0.78);
      ctx.moveTo(x, y - size * 0.18);
      ctx.lineTo(x + size * 0.52, y - size * 0.52);
      ctx.moveTo(x, y + size * 0.15);
      ctx.lineTo(x - size * 0.5, y + size * 0.5);
    } else if (variant % 4 === 2) {
      ctx.arc(x, y + size * 0.12, size * 0.58, Math.PI * 1.08, Math.PI * 1.92);
      ctx.moveTo(x - size * 0.36, y + size * 0.42);
      ctx.lineTo(x, y + size * 0.05);
      ctx.lineTo(x + size * 0.36, y + size * 0.42);
    } else {
      ctx.moveTo(x - size * 0.5, y + size * 0.46);
      ctx.lineTo(x - size * 0.1, y - size * 0.48);
      ctx.lineTo(x + size * 0.18, y + size * 0.12);
      ctx.lineTo(x + size * 0.5, y - size * 0.46);
    }
    ctx.stroke();
    ctx.restore();
  };

  const pillar = (x: number, mirrored: boolean): void => {
    const main = (): void => {
      ctx.beginPath();
      ctx.moveTo(x, 122);
      ctx.lineTo(x + 21, 118);
      ctx.lineTo(x + 21, 184);
      ctx.lineTo(x, 189);
      ctx.closePath();
    };
    ctx.save();
    main();
    ctx.fillStyle = linear(ctx, x, 122, x + 23, 188, [
      [0, palette.light],
      [0.28, mixHex(palette.light, palette.mid, 0.42)],
      [0.64, palette.mid],
      [0.86, palette.deep],
      [1, palette.cool]
    ]);
    ctx.fill();
    ctx.clip();
    softGlow(ctx, x + 20, 170, 24, 38, C.purpleShadow, 0.38);
    softGlow(ctx, x + 2, 140, 9, 32, C.goldLight, state === 'locked' ? 0.12 : 0.3);
    ctx.restore();
    ctx.save();
    softStroke(ctx, palette.cool, 0.46, 1.5);
    main();
    ctx.stroke();
    ctx.restore();
    [129, 154, 175].forEach((y, index) => {
      const h = index === 2 ? 15 : 20;
      fillRound(ctx, x - 3, y - 8, 29, 8, 3.5, linear(ctx, x - 3, y - 8, x + 26, y, [
        [0, C.cream],
        [0.4, palette.light],
        [0.78, palette.mid],
        [1, palette.deep]
      ]), palette.cool, 1.1, 0.38);
      if (index < 2) {
        strokeCurve(ctx, [[x + 5, y - 3], [x + 9, y + h * 0.3], [x + 6, y + h * 0.66]], palette.deep, 0.3, 1);
      }
    });
    fillRound(ctx, x - 5, 114, 33, 12, 4.5, linear(ctx, x - 5, 114, x + 28, 126, [
      [0, palette.light],
      [0.42, palette.mid],
      [0.82, palette.deep],
      [1, palette.cool]
    ]), palette.cool, 1.2, 0.4);
    strokeCurve(ctx, [[x - 1, 117], [x + 8, 115.5], [x + 22, 117]], C.cream, state === 'locked' ? 0.34 : 0.54, 1.2);
    drawRune(x + 11, 143, 6.4, mirrored ? 2 : 1, state === 'locked' ? 0.42 : state === 'unlocked' ? 0.92 : 0.62);
    drawRune(x + 11, 168, 5.6, mirrored ? 3 : 0, state === 'locked' ? 0.36 : state === 'unlocked' ? 0.8 : 0.54);
  };
  pillar(58, false);
  pillar(162, true);

  const blockCount = 9;
  for (let index = 0; index < blockCount; index += 1) {
    const gap = 0.024;
    const a0 = Math.PI + (index / blockCount) * Math.PI + gap;
    const a1 = Math.PI + ((index + 1) / blockCount) * Math.PI - gap;
    const wedge: Point[] = [
      [cx + Math.cos(a0) * 58, 124 + Math.sin(a0) * 46],
      [cx + Math.cos(a1) * 58, 124 + Math.sin(a1) * 46],
      [cx + Math.cos(a1) * 41, 124 + Math.sin(a1) * 31],
      [cx + Math.cos(a0) * 41, 124 + Math.sin(a0) * 31]
    ];
    fillPoly(ctx, wedge, linear(ctx, wedge[0][0] - 4, wedge[0][1] - 8, wedge[1][0] + 6, wedge[2][1] + 12, [
      [0, palette.light],
      [0.34, palette.mid],
      [0.72, palette.deep],
      [1, palette.cool]
    ]), palette.cool, 1.35, 0.44);
    if (index === 3 || index === 4 || index === 5) {
      strokeCurve(ctx, [wedge[0], wedge[1]], C.cream, state === 'locked' ? 0.38 : 0.62, 1.5);
    }
    if (index % 2 === 0) {
      const midAngle = (a0 + a1) / 2;
      const rx = (58 + 41) * 0.46;
      const ry = (46 + 31) * 0.46;
      drawRune(cx + Math.cos(midAngle) * rx, 124 + Math.sin(midAngle) * ry, index % 4 === 0 ? 5.2 : 3.8, index, state === 'locked' ? 0.36 : state === 'unlocked' ? 0.9 : 0.58);
    }
  }

  if (state === 'locked') {
    softGlow(ctx, cx, 132, 45, 47, C.blueDeep, 0.18);
    const seal = (): void => {
      ctx.beginPath();
      ctx.moveTo(119, 89);
      ctx.bezierCurveTo(137, 89, 154, 105, 155, 127);
      ctx.bezierCurveTo(157, 147, 143, 166, 121, 168);
      ctx.bezierCurveTo(101, 169, 84, 153, 83, 132);
      ctx.bezierCurveTo(82, 110, 97, 91, 119, 89);
      ctx.closePath();
    };
    ctx.save();
    seal();
    ctx.fillStyle = radial(ctx, 104, 108, 3, 63, [
      [0, '#e9ebe0'],
      [0.32, '#c2cec8'],
      [0.66, '#889ea8'],
      [0.88, '#5d7587'],
      [1, '#3e546b']
    ]);
    ctx.fill();
    ctx.clip();
    softGlow(ctx, 153, 154, 46, 47, C.purpleShadow, 0.5);
    fillPoly(ctx, [[88, 142], [114, 129], [132, 147], [146, 173], [86, 170]], rgba(C.blueDeep, 0.26));
    strokeCurve(ctx, [[121, 90], [124, 108], [115, 121], [119, 136], [105, 151], [101, 167]], '#456176', 0.56, 1.8);
    strokeCurve(ctx, [[122, 109], [137, 115], [145, 128], [151, 140]], '#456176', 0.48, 1.5);
    strokeCurve(ctx, [[117, 136], [100, 131], [91, 119]], '#456176', 0.46, 1.4);
    strokeCurve(ctx, [[120, 91], [110, 104], [111, 116]], C.cream, 0.4, 1.4);
    drawRune(cx, 128, 17, 0, 0.42);
    oval(ctx, cx, 128, 9, 9, rgba(palette.rune, 0.1));
    ctx.restore();
    ctx.save();
    seal();
    softStroke(ctx, palette.cool, 0.48, 1.8);
    ctx.stroke();
    ctx.restore();
    fillBlob(ctx, 92, 164, 16, 7, 0x7d10, linear(ctx, 74, 157, 106, 170, [[0, '#d7e6b5'], [1, '#5d9182']]), 8, 0.16);
    fillBlob(ctx, 148, 113, 11, 5, 0x7d20, linear(ctx, 137, 108, 159, 118, [[0, '#d2e2b1'], [1, '#56877f']]), 7, 0.16);
    for (let index = 0; index < 4; index += 1) {
      drawLeaf(ctx, 144 + index * 4, 162 - index * 4, 12, 4.4, 0.8 - index * 0.35, '#d9e7b5', '#7db08d', '#487c79', true);
    }
    drawSparkle(ctx, 73, 78, 2.8, C.blueLight, 0.32);
    drawSparkle(ctx, 168, 94, 2.2, C.blueLight, 0.28);
  } else if (state === 'unlocked') {
    softGlow(ctx, cx, 126, 54, 58, C.skyLight, 0.3);
    softGlow(ctx, cx, 124, 31, 38, C.ivory, 0.36);
    fillPoly(ctx, [[96, 91], [112, 26], [129, 28], [145, 95]], linear(ctx, 101, 27, 139, 97, [[0, rgba(C.skyLight, 0)], [0.5, rgba(C.skyLight, 0.15)], [0.88, rgba(C.goldLight, 0.24)], [1, rgba(C.goldLight, 0)]]));
    fillPoly(ctx, [[105, 166], [110, 98], [130, 98], [136, 166]], linear(ctx, 108, 99, 134, 164, [[0, rgba(C.goldLight, 0.22)], [0.52, rgba(C.skyLight, 0.16)], [1, rgba(C.skyLight, 0)]]));
    ctx.save();
    ctx.translate(cx, 126);
    ctx.rotate(-0.22);
    ctx.beginPath();
    ctx.ellipse(0, 0, 51, 20, 0, 0.1, Math.PI * 1.28);
    const orbit = ctx.createLinearGradient(-48, 0, 48, 0);
    orbit.addColorStop(0, rgba(C.goldLight, 0.16));
    orbit.addColorStop(0.45, rgba(C.gold, 0.72));
    orbit.addColorStop(1, rgba(C.skyLight, 0.2));
    softStroke(ctx, C.goldLight, 0.6, 2.1);
    ctx.strokeStyle = orbit;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 41, 15, 0, Math.PI * 1.06, Math.PI * 1.94);
    softStroke(ctx, C.skyLight, 0.58, 1.8);
    ctx.stroke();
    ctx.restore();
    const star = (): void => {
      ctx.beginPath();
      ctx.moveTo(120, 85);
      ctx.quadraticCurveTo(124, 115, 149, 126);
      ctx.quadraticCurveTo(124, 136, 120, 165);
      ctx.quadraticCurveTo(115, 136, 91, 126);
      ctx.quadraticCurveTo(115, 116, 120, 85);
      ctx.closePath();
    };
    ctx.save();
    star();
    ctx.fillStyle = radial(ctx, 113, 113, 2, 53, [
      [0, '#ffffff'],
      [0.24, C.cream],
      [0.47, C.skyLight],
      [0.72, C.sky],
      [1, C.blue]
    ]);
    ctx.fill();
    ctx.clip();
    fillPoly(ctx, [[120, 86], [120, 126], [149, 126]], rgba(C.ivory, 0.55));
    fillPoly(ctx, [[120, 126], [149, 126], [120, 164]], rgba(C.blueDeep, 0.26));
    fillPoly(ctx, [[91, 126], [120, 126], [120, 164]], rgba(C.blue, 0.2));
    oval(ctx, 120, 126, 10, 10, radial(ctx, 117, 123, 1, 12, [[0, C.ivory], [0.5, C.goldLight], [1, C.gold]]));
    drawSparkle(ctx, 120, 126, 7.5, C.ivory, 0.94);
    ctx.restore();
    ctx.save();
    star();
    softStroke(ctx, C.skyLight, 0.58, 1.8);
    ctx.stroke();
    ctx.restore();
    fillPoly(ctx, [[120, 96], [128, 126], [120, 155], [112, 126]], rgba(C.ivory, 0.26));
    const motes: readonly Point[] = [[69, 96], [83, 71], [108, 62], [145, 74], [160, 105], [150, 149], [86, 152], [67, 130]];
    motes.forEach(([x, y], index) => {
      softGlow(ctx, x, y, 8, 8, index % 2 === 0 ? C.goldLight : C.skyLight, 0.34);
      if (index % 2 === 0) drawSparkle(ctx, x, y, 3.2 + (index % 3), C.ivory, 0.82, index * 0.27);
      else oval(ctx, x, y, 2.2, 2.2, rgba(C.goldLight, 0.8));
    });
  } else {
    softGlow(ctx, cx, 134, 48, 42, C.goldLight, 0.18);
    ctx.save();
    ctx.translate(cx, 133);
    ctx.beginPath();
    ctx.ellipse(0, 0, 40, 17, 0, 0, Math.PI * 1.7);
    softStroke(ctx, C.goldLight, 0.54, 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 12, 0, Math.PI * 0.2, Math.PI * 1.45);
    softStroke(ctx, C.sageLight, 0.46, 1.5);
    ctx.stroke();
    ctx.restore();
    const ember = (): void => {
      ctx.beginPath();
      ctx.moveTo(120, 106);
      ctx.bezierCurveTo(132, 113, 138, 124, 133, 138);
      ctx.bezierCurveTo(129, 149, 112, 152, 104, 140);
      ctx.bezierCurveTo(98, 129, 105, 115, 120, 106);
      ctx.closePath();
    };
    ctx.save();
    ember();
    ctx.fillStyle = radial(ctx, 114, 123, 2, 34, [
      [0, C.ivory],
      [0.25, C.goldLight],
      [0.54, C.gold],
      [0.8, C.amber],
      [1, rgba(C.coral, 0.58)]
    ]);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ember();
    softStroke(ctx, C.goldDeep, 0.48, 1.5);
    ctx.stroke();
    ctx.restore();
    oval(ctx, 116, 124, 5, 8, rgba(C.ivory, 0.72), '', 0, 0.2);
    drawLeaf(ctx, 119, 148, 18, 6.4, -2.16, '#eef1bd', '#a6cf96', '#568a7e', true);
    drawLeaf(ctx, 121, 149, 19, 6.6, -0.94, '#f2edba', '#a1ca92', '#517f7b', true);
    strokeCurve(ctx, [[120, 151], [121, 141], [120, 133]], C.leaf, 0.56, 1.8);
    drawBlossom(ctx, 96, 144, 6.2, C.ivory, C.blush, C.gold, 0x7d30, 5);
    drawBlossom(ctx, 149, 138, 5.4, C.cream, C.goldLight, C.goldDeep, 0x7d40, 5);
    [[78, 111], [161, 122], [144, 88]].forEach(([x, y], index) => {
      oval(ctx, x, y, 2.2, 2.2, rgba(C.goldLight, 0.58 - index * 0.1));
      softGlow(ctx, x, y, 6, 6, C.goldLight, 0.24);
    });
  }

  step(184, 68, 11, 12, state === 'locked' ? 0.26 : 0.4);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, 184, 52, 7.2, 0, 0, TAU);
  softStroke(ctx, palette.rune, state === 'locked' ? 0.34 : state === 'unlocked' ? 0.9 : 0.56, state === 'unlocked' ? 2.2 : 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, 184, 42, 5.2, 0, 0, TAU);
  softStroke(ctx, state === 'claimed' ? C.sageLight : C.cream, state === 'locked' ? 0.2 : 0.44, 1.1);
  ctx.stroke();
  ctx.restore();
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * TAU + Math.PI / 8;
    const rx = cx + Math.cos(angle) * 47;
    const ry = 184 + Math.sin(angle) * 6.4;
    drawRune(rx, ry, 2.9, index, state === 'locked' ? 0.36 : state === 'unlocked' ? 0.86 : 0.56);
  }
  softGlow(ctx, cx + 45, 202, 62, 13, C.purpleShadow, 0.26);
  fillBlob(ctx, 49, 205, 16, 6, 0x7d50, linear(ctx, 33, 200, 65, 211, [[0, '#d8e7b5'], [1, '#5c8e81']]), 8, 0.15);
  fillBlob(ctx, 190, 202, 13, 5, 0x7d60, linear(ctx, 177, 197, 203, 207, [[0, '#d1e3b2'], [1, '#538379']]), 7, 0.16);
  for (let index = 0; index < 4; index += 1) {
    drawLeaf(ctx, 36 + index * 5, 215, 16, 4.6, -1.25 + index * 0.25, '#dceab6', '#7fb48e', '#417875', true);
  }
  drawLeaf(ctx, 196, 216, 16, 4.8, -1.82, '#d7e7b4', '#76ab8c', '#3e7475', true);
  if (state !== 'locked') drawBlossom(ctx, 57, 210, 5.4, C.ivory, C.blush, C.gold, 0x7d70, 5);
  drawSparkle(ctx, 29, 65, 4, state === 'unlocked' ? C.goldLight : C.cream, state === 'claimed' ? 0.42 : 0.62);
  drawSparkle(ctx, 214, 86, 3.4, state === 'unlocked' ? C.skyLight : C.goldLight, state === 'claimed' ? 0.4 : 0.58);
}

function drawWaygateProp(ctx: Ctx, width: number, height: number, unlocked: boolean): void {
  const cx = width / 2;
  const cy = 105;
  groundShadow(ctx, cx + 3, 209, 82, 12, 0.27);
  softGlow(ctx, cx, cy, unlocked ? 96 : 78, unlocked ? 100 : 82, unlocked ? C.skyLight : C.blue, unlocked ? 0.16 : 0.06);
  if (unlocked) softGlow(ctx, cx, cy, 63, 71, C.goldLight, 0.13);

  const dais = (y: number, rx: number, ry: number, thickness: number, bright: number): void => {
    ctx.beginPath();
    ctx.moveTo(cx + rx, y);
    ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI);
    ctx.lineTo(cx - rx, y + thickness);
    ctx.ellipse(cx, y + thickness, rx, ry, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, cx - rx, y, cx + rx, y + thickness + ry, [
      [0, unlocked ? '#f4ecd8' : '#d9ded6'],
      [0.3, unlocked ? '#c6d0c7' : '#a6b6b7'],
      [0.62, unlocked ? '#899da4' : '#748b96'],
      [0.84, unlocked ? '#5f788a' : '#566d7e'],
      [1, C.blueDeep]
    ]);
    ctx.fill();
    ctx.save();
    softStroke(ctx, C.purpleShadow, 0.46, 1.5);
    ctx.stroke();
    ctx.restore();
    oval(ctx, cx, y, rx, ry, radial(ctx, cx - rx * 0.25, y - ry * 0.3, 2, rx * 1.08, [
      [0, bright > 0.6 ? C.goldLight : C.cream],
      [0.42, unlocked ? '#c3cfc6' : '#b4c1bf'],
      [0.78, unlocked ? '#8ca0a8' : '#7c929b'],
      [1, '#566f82']
    ]), C.blueDeep, 1.3, 0, 0.36);
    softGlow(ctx, cx + rx * 0.45, y + thickness + ry * 0.45, rx * 0.6, thickness * 1.15, C.purpleShadow, 0.26);
    strokeCurve(ctx, [[cx - rx * 0.7, y + ry * 0.45], [cx, y + ry * 0.94], [cx + rx * 0.7, y + ry * 0.45]], C.cream, 0.34, 1.2);
  };
  dais(200, 81, 13, 8, 0.4);
  dais(192, 68, 11, 9, 0.72);

  const outerRx = 66;
  const outerRy = 75;
  const innerRx = 45;
  const innerRy = 54;
  const count = 11;
  const stoneLight = unlocked ? '#f6edd8' : '#d3dad3';
  const stoneMid = unlocked ? '#bcc8c2' : '#91a6aa';
  const stoneDeep = unlocked ? '#718897' : '#5b7484';
  const stoneCool = unlocked ? '#40576f' : '#394d63';

  const mirror = (): void => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, innerRx, innerRy, 0, 0, TAU);
  };
  ctx.save();
  mirror();
  ctx.fillStyle = unlocked
    ? radial(ctx, cx - 13, cy - 19, 2, 67, [
      [0, '#fffef0'],
      [0.16, '#d5f5eb'],
      [0.38, C.skyLight],
      [0.58, C.sky],
      [0.78, C.skyDeep],
      [0.93, '#2b6585'],
      [1, '#203f66']
    ])
    : radial(ctx, cx - 8, cy - 15, 2, 66, [
      [0, '#9ab0ba'],
      [0.28, '#758c9b'],
      [0.56, '#536a80'],
      [0.78, '#3c506a'],
      [1, '#293b55']
    ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, cx + 13, cy + 23, 48, 54, C.purpleShadow, unlocked ? 0.18 : 0.46);
  if (unlocked) {
    softGlow(ctx, cx - 12, cy - 16, 36, 42, C.ivory, 0.34);
    fillPoly(ctx, [[61, 98], [80, 70], [96, 61], [110, 66], [128, 83], [137, 108], [121, 133], [96, 143], [73, 128]], radial(ctx, 93, 93, 2, 58, [
      [0, rgba(C.ivory, 0.64)],
      [0.35, rgba(C.skyLight, 0.46)],
      [0.72, rgba(C.sky, 0.24)],
      [1, rgba(C.ocean, 0.06)]
    ]));
    for (let index = 0; index < 4; index += 1) {
      const offset = 9 + index * 8;
      const points: Point[] = [];
      for (let step = 0; step <= 15; step += 1) {
        const angle = 0.15 + (step / 15) * Math.PI * 1.75;
        points.push([
          cx + Math.cos(angle) * (offset + step * 1.35) - 6 + index * 2,
          cy + Math.sin(angle) * (offset * 0.62 + step * 1.1) + 3
        ]);
      }
      strokeCurve(ctx, points, index % 2 === 0 ? C.ivory : C.skyLight, 0.62 - index * 0.09, 2 - index * 0.25);
    }
    ctx.save();
    ctx.translate(cx - 3, cy + 2);
    ctx.rotate(0.28);
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 16, 0, 0, Math.PI * 1.7);
    softStroke(ctx, C.ivory, 0.56, 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 9, 0, Math.PI * 0.38, Math.PI * 2.15);
    softStroke(ctx, C.goldLight, 0.66, 1.6);
    ctx.stroke();
    ctx.restore();
    const glints: readonly Point[] = [[76, 72], [97, 60], [119, 73], [132, 99], [113, 132], [85, 137], [66, 113], [126, 120]];
    glints.forEach(([x, y], index) => {
      softGlow(ctx, x, y, 7, 7, index % 3 === 0 ? C.goldLight : C.ivory, 0.42);
      if (index % 2 === 0) drawSparkle(ctx, x, y, 3.4 + (index % 3) * 0.8, C.ivory, 0.86, index * 0.36);
      else oval(ctx, x, y, 1.9, 1.9, rgba(C.goldLight, 0.78));
    });
    oval(ctx, cx - 11, cy - 20, 16, 23, rgba(C.ivory, 0.14), '', 0, -0.32);
  } else {
    softGlow(ctx, cx - 8, cy - 12, 30, 37, C.blueLight, 0.14);
    const ripples = [20, 32, 43];
    ripples.forEach((radius, index) => {
      ctx.save();
      ctx.translate(cx, cy + 4);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.72, radius, 0, Math.PI * 0.12, Math.PI * 1.06 + index * 0.2);
      softStroke(ctx, index === 0 ? C.blueLight : C.stone, 0.32 - index * 0.06, 1.4);
      ctx.stroke();
      ctx.restore();
    });
    strokeCurve(ctx, [[91, 58], [96, 78], [106, 88], [100, 106], [111, 124], [107, 149]], C.blueDeep, 0.48, 1.8);
    strokeCurve(ctx, [[94, 80], [81, 92], [77, 112], [84, 128]], C.blueDeep, 0.42, 1.5);
    strokeCurve(ctx, [[105, 87], [121, 86], [130, 103], [125, 118]], C.blueDeep, 0.4, 1.4);
    strokeCurve(ctx, [[92, 59], [97, 79], [106, 89]], C.cream, 0.22, 1);
    fillBlob(ctx, 90, 153, 13, 5, 0x7e10, linear(ctx, 77, 148, 103, 158, [[0, '#cfe1b4'], [1, '#5d8c83']]), 7, 0.16);
    fillBlob(ctx, 127, 67, 11, 5, 0x7e20, linear(ctx, 115, 62, 138, 72, [[0, '#c8dba9'], [1, '#507f7b']]), 7, 0.16);
  }
  ctx.restore();
  ctx.save();
  mirror();
  softStroke(ctx, unlocked ? C.goldLight : C.blueDeep, unlocked ? 0.62 : 0.48, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, innerRx + 3, innerRy + 3, 0, 0, TAU);
  softStroke(ctx, unlocked ? C.skyLight : C.stone, unlocked ? 0.42 : 0.24, 1.2);
  ctx.stroke();
  ctx.restore();

  for (let index = 0; index < count; index += 1) {
    const gap = 0.038;
    const a0 = (index / count) * TAU - Math.PI / 2 + gap;
    const a1 = ((index + 1) / count) * TAU - Math.PI / 2 - gap;
    const rm = (outerRx + innerRx) / 2;
    const rmY = (outerRy + innerRy) / 2;
    const points: Point[] = [
      [cx + Math.cos(a0) * outerRx, cy + Math.sin(a0) * outerRy],
      [cx + Math.cos(a1) * outerRx, cy + Math.sin(a1) * outerRy],
      [cx + Math.cos(a1) * innerRx, cy + Math.sin(a1) * innerRy],
      [cx + Math.cos(a0) * innerRx, cy + Math.sin(a0) * innerRy]
    ];
    const warm = index % 3 === 0;
    fillPoly(ctx, points, linear(ctx, points[0][0] - 6, points[0][1] - 6, points[2][0] + 8, points[2][1] + 8, [
      [0, warm ? stoneLight : mixHex(stoneLight, stoneMid, 0.45)],
      [0.3, stoneMid],
      [0.64, stoneDeep],
      [1, stoneCool]
    ]), stoneCool, 1.45, 0.46);
    if (warm) {
      strokeCurve(ctx, [points[0], [cx + Math.cos((a0 + a1) / 2) * outerRx, cy + Math.sin((a0 + a1) / 2) * outerRy], points[1]], unlocked ? C.cream : C.stoneLight, unlocked ? 0.64 : 0.34, 1.5);
    }
    const midAngle = (a0 + a1) / 2;
    const rx = cx + Math.cos(midAngle) * rm;
    const ry = cy + Math.sin(midAngle) * rmY;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(midAngle + Math.PI / 2);
    const runeAlpha = unlocked ? 0.9 : 0.36;
    softGlow(ctx, 0, 0, 10, 10, unlocked ? C.goldLight : C.blueLight, unlocked ? 0.34 : 0.08);
    softStroke(ctx, unlocked ? C.goldLight : '#7e9ca8', runeAlpha, unlocked ? 1.8 : 1.3);
    ctx.beginPath();
    if (index % 4 === 0) {
      ctx.moveTo(0, -5.6);
      ctx.lineTo(4.4, 0);
      ctx.lineTo(0, 5.6);
      ctx.lineTo(-4.4, 0);
      ctx.closePath();
      ctx.stroke();
    } else if (index % 4 === 1) {
      ctx.moveTo(0, -5.8);
      ctx.lineTo(0, 5.8);
      ctx.moveTo(0, -1.2);
      ctx.lineTo(4.4, -4);
      ctx.moveTo(0, 1.2);
      ctx.lineTo(-4.4, 4);
      ctx.stroke();
    } else if (index % 4 === 2) {
      ctx.arc(0, 0.6, 4.4, Math.PI * 1.08, Math.PI * 1.92);
      ctx.moveTo(-2.6, 3.2);
      ctx.lineTo(0, 0);
      ctx.lineTo(2.6, 3.2);
      ctx.stroke();
    } else {
      ctx.moveTo(-4.2, 3.6);
      ctx.lineTo(-1, -4.2);
      ctx.lineTo(1.1, 0.8);
      ctx.lineTo(4.2, -4.2);
      ctx.stroke();
    }
    ctx.restore();
    if (index === 3 || index === 4 || index === 7) {
      const crackStart = [cx + Math.cos(midAngle) * (rm + 4), cy + Math.sin(midAngle) * (rmY + 5)] as Point;
      const crackMid = [cx + Math.cos(midAngle + 0.09) * (rm - 2), cy + Math.sin(midAngle + 0.09) * (rmY - 2)] as Point;
      strokeCurve(ctx, [crackStart, crackMid], unlocked ? C.blueDeep : C.blueDeep, 0.42, 1.2);
    }
  }

  if (unlocked) {
    ctx.save();
    ctx.translate(cx, cy + 3);
    ctx.rotate(-0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, 75, 28, 0, 0.14, Math.PI * 0.93);
    const ringGradient = ctx.createLinearGradient(-75, 0, 75, 0);
    ringGradient.addColorStop(0, rgba(C.skyLight, 0.12));
    ringGradient.addColorStop(0.35, rgba(C.skyLight, 0.7));
    ringGradient.addColorStop(0.68, rgba(C.goldLight, 0.76));
    ringGradient.addColorStop(1, rgba(C.gold, 0.08));
    softStroke(ctx, C.skyLight, 0.64, 2.2);
    ctx.strokeStyle = ringGradient;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 68, 23, 0, Math.PI * 1.12, Math.PI * 1.93);
    softStroke(ctx, C.goldLight, 0.56, 1.6);
    ctx.stroke();
    ctx.restore();
    const sparks: readonly Point[] = [[35, 47], [62, 35], [149, 49], [173, 82], [164, 136], [138, 177], [66, 176], [31, 140], [23, 98]];
    sparks.forEach(([x, y], index) => {
      softGlow(ctx, x, y, 7 + (index % 3) * 2, 7 + (index % 3) * 2, index % 3 === 0 ? C.goldLight : C.skyLight, 0.34);
      if (index % 2 === 0) drawSparkle(ctx, x, y, 3.2 + (index % 3), C.ivory, 0.86, index * 0.31);
      else oval(ctx, x, y, 2.2, 2.2, rgba(C.goldLight, 0.78));
    });
    fillPoly(ctx, [[100, 28], [113, 9], [123, 30]], rgba(C.skyLight, 0.09));
  } else {
    oval(ctx, 58, 155, 9, 4, rgba(C.blueLight, 0.14));
    oval(ctx, 141, 156, 8, 3.6, rgba(C.blueLight, 0.12));
    drawSparkle(ctx, 45, 62, 2.7, C.blueLight, 0.32);
  }

  const frontY = 195;
  softGlow(ctx, cx + 42, 208, 58, 12, C.purpleShadow, 0.26);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, frontY, 62, 9, 0, 0.12, Math.PI - 0.12);
  softStroke(ctx, unlocked ? C.goldLight : C.stone, unlocked ? 0.62 : 0.34, 1.6);
  ctx.stroke();
  ctx.restore();
  for (let index = 0; index < 5; index += 1) {
    const x = 64 + index * 18;
    softGlow(ctx, x, 203, 5, 5, unlocked ? C.goldLight : C.blueLight, unlocked ? 0.27 : 0.06);
    softStroke(ctx, unlocked ? C.goldLight : C.stone, unlocked ? 0.74 : 0.34, 1.3);
    ctx.beginPath();
    ctx.moveTo(x, 198);
    ctx.lineTo(x + 3.4, 203);
    ctx.lineTo(x, 208);
    ctx.lineTo(x - 3.4, 203);
    ctx.closePath();
    ctx.stroke();
  }

  fillBlob(ctx, 39, 193, 14, 7, 0x7e30, linear(ctx, 24, 185, 54, 198, [[0, '#d9e9b7'], [0.52, '#89b891'], [1, '#4a7e7a']]), 8, 0.16);
  fillBlob(ctx, 162, 190, 13, 6, 0x7e40, linear(ctx, 148, 183, 176, 196, [[0, '#d4e5b4'], [0.54, '#80b28d'], [1, '#457873']]), 8, 0.16);
  for (let index = 0; index < 4; index += 1) {
    drawLeaf(ctx, 27 + index * 6, 212, 18, 5.2, -1.28 + index * 0.26, '#dceab5', '#81b691', '#427b78', true);
  }
  drawLeaf(ctx, 165, 214, 17, 5, -1.88, '#d5e6b2', '#78ac8d', '#3f7476', true);
  drawLeaf(ctx, 177, 214, 15, 4.7, -1.62, '#d0e3b0', '#70a589', '#3c7074', true);
  drawBlossom(ctx, 44, 204, unlocked ? 6.6 : 5.2, C.ivory, unlocked ? C.coralLight : C.blush, C.gold, 0x7e50, 5);
  if (unlocked) {
    drawBlossom(ctx, 156, 203, 5.6, C.cream, C.goldLight, C.goldDeep, 0x7e60, 5);
    drawSparkle(ctx, 100, 91, 7.5, C.ivory, 0.78);
  }
}

function drawWildHint(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const cy = height / 2;
  softGlow(ctx, cx + 2, cy + 3, 29, 29, C.blueDeep, 0.25);
  const badge = (): void => {
    ctx.beginPath();
    ctx.moveTo(cx, 5);
    ctx.bezierCurveTo(42, 7, 58, 23, 57, 36);
    ctx.bezierCurveTo(55, 48, 42, 57, cx, 59);
    ctx.bezierCurveTo(20, 57, 8, 47, 7, 35);
    ctx.bezierCurveTo(7, 21, 22, 7, cx, 5);
    ctx.closePath();
  };
  ctx.save();
  badge();
  ctx.fillStyle = radial(ctx, 24, 19, 2, 44, [
    [0, rgba(C.ivory, 0.98)],
    [0.3, rgba(C.skyLight, 0.95)],
    [0.64, rgba(C.sageLight, 0.92)],
    [0.86, rgba(C.sky, 0.9)],
    [1, rgba(C.skyDeep, 0.88)]
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 48, 48, 27, 24, C.blueDeep, 0.28);
  softGlow(ctx, 19, 16, 22, 19, C.goldLight, 0.34);
  oval(ctx, 24, 17, 13, 7, rgba(C.ivory, 0.42), '', 0, -0.6);
  ctx.restore();
  ctx.save();
  badge();
  softStroke(ctx, C.ivory, 0.58, 1.8);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 19, 0, 0, TAU);
  softStroke(ctx, C.goldLight, 0.66, 1.4);
  ctx.stroke();
  ctx.restore();
  softGlow(ctx, cx, cy - 1, 15, 15, C.goldLight, 0.42);
  drawSparkle(ctx, cx, cy - 1, 12.5, C.goldLight, 0.96, 0.08);
  drawSparkle(ctx, cx, cy - 1, 8, C.ivory, 0.96, 0.08);
  oval(ctx, cx - 2, cy - 3, 2.2, 2.2, rgba(C.ivory, 0.92));
  drawLeaf(ctx, 16, 42, 15, 5.2, -0.64, '#f1f4c8', '#9fd099', '#47817c', true);
  drawLeaf(ctx, 48, 42, 14, 5, -2.46, '#eef1c4', '#96c995', '#447b7b', true);
  drawSparkle(ctx, 49, 17, 4.4, C.ivory, 0.86, 0.24);
  drawSparkle(ctx, 15, 29, 2.8, C.cream, 0.72, 0.5);
}

function drawBuildingShadow(ctx: Ctx, cx: number, baseY: number, width: number): void {
  groundShadow(ctx, cx + 5, baseY - 10, width * 0.45, 15, 0.28);
  softGlow(ctx, cx + width * 0.18, baseY - 2, width * 0.39, 23, C.blueDeep, 0.13);
  softGlow(ctx, cx - width * 0.22, baseY - 90, width * 0.27, 145, C.goldLight, 0.07);
}

function drawTileRoof(
  ctx: Ctx,
  clip: () => void,
  x: number,
  y: number,
  width: number,
  height: number,
  rows: number,
  cols: number,
  seed: number,
  colors: readonly string[]
): void {
  ctx.save();
  clip();
  ctx.clip();
  const random = mulberry32(seed);
  const rowHeight = height / rows;
  const colWidth = width / cols;
  const tileWidth = colWidth * 1.07;
  const tileHeight = rowHeight * 1.14;
  for (let row = -1; row <= rows; row += 1) {
    const top = y + row * rowHeight;
    const offset = (row & 1) === 0 ? 0 : colWidth * 0.5;
    for (let col = -1; col <= cols; col += 1) {
      const left = x + col * colWidth + offset;
      const tilt = (random() - 0.5) * 2.4;
      const shade = Math.floor(random() * colors.length);
      ctx.beginPath();
      ctx.moveTo(left + tileWidth * 0.06, top + tilt);
      ctx.quadraticCurveTo(left + tileWidth * 0.5, top - rowHeight * 0.1, left + tileWidth * 0.94, top + tilt * 0.7);
      ctx.bezierCurveTo(left + tileWidth * 1.03, top + tileHeight * 0.52, left + tileWidth * 0.86, top + tileHeight * 0.9, left + tileWidth * 0.5, top + tileHeight);
      ctx.bezierCurveTo(left + tileWidth * 0.14, top + tileHeight * 0.9, left - tileWidth * 0.03, top + tileHeight * 0.52, left + tileWidth * 0.06, top + tilt);
      ctx.closePath();
      ctx.fillStyle = colors[shade % colors.length];
      ctx.fill();
      ctx.save();
      softStroke(ctx, colors[colors.length - 1], 0.24, 1.05);
      ctx.stroke();
      ctx.restore();
      if ((row + col) % 2 === 0) {
        strokeCurve(ctx, [
          [left + tileWidth * 0.18, top + tileHeight * 0.31],
          [left + tileWidth * 0.47, top + tileHeight * 0.19],
          [left + tileWidth * 0.74, top + tileHeight * 0.31]
        ], C.cream, 0.32, 1.05);
      }
      oval(ctx, left + tileWidth * 0.5, top + tileHeight * 0.74, tileWidth * 0.26, tileHeight * 0.1, rgba(C.purpleShadow, 0.1));
    }
  }
  ctx.fillStyle = linear(ctx, x, y, x + width, y + height, [
    [0, rgba(C.goldLight, 0.36)],
    [0.34, rgba(C.goldLight, 0)],
    [0.6, rgba(C.purpleShadow, 0)],
    [0.86, rgba(C.purpleShadow, 0.28)],
    [1, rgba(C.blueDeep, 0.44)]
  ]);
  ctx.fillRect(x - 4, y - 4, width + 8, height + 8);
  ctx.restore();
}

function drawMasonry(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  rows: number,
  seed: number,
  lineColor: string,
  alpha = 0.24
): void {
  const random = mulberry32(seed);
  const rowHeight = height / rows;
  for (let row = 0; row < rows; row += 1) {
    const top = y + row * rowHeight;
    strokeCurve(ctx, [[x, top], [x + width * 0.5, top + (random() - 0.5) * 1.4], [x + width, top]], lineColor, alpha, 1.1);
    const count = 5 + (row % 3);
    const offset = (row & 1) * (width / count) * 0.5;
    for (let col = 0; col <= count; col += 1) {
      const bx = x + offset + col * (width / count) + (random() - 0.5) * 5;
      if (bx < x + 3 || bx > x + width - 3) continue;
      strokeCurve(ctx, [[bx, top + 1], [bx + (random() - 0.5) * 2, top + rowHeight * 0.48], [bx + (random() - 0.5) * 2.5, top + rowHeight - 1]], lineColor, alpha * 0.82, 1);
    }
  }
}

function drawRoughStoneBlocks(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  rows: number,
  seed: number,
  colors: readonly string[],
  cool: string
): void {
  const random = mulberry32(seed);
  const rowHeight = height / rows;
  for (let row = 0; row < rows; row += 1) {
    const top = y + row * rowHeight;
    let cursor = x - (row & 1) * 24;
    let index = 0;
    while (cursor < x + width) {
      const blockWidth = 54 + random() * 45 - Math.min(16, index * 2);
      const left = Math.max(x, cursor + 1.5);
      const right = Math.min(x + width, cursor + blockWidth - 1.5);
      if (right - left > 8) {
        const nudge = (random() - 0.5) * 2.8;
        const points: Point[] = [
          [left, top + nudge + 1],
          [right, top - nudge * 0.5 + 1.2],
          [right - 1.2, top + rowHeight - 2],
          [left + 1.2, top + rowHeight - 1.2]
        ];
        const base = colors[Math.floor(random() * colors.length) % colors.length];
        fillPoly(ctx, points, linear(ctx, left, top, right, top + rowHeight, [
          [0, mixHex(base, C.cream, 0.34)],
          [0.34, base],
          [0.78, mixHex(base, cool, 0.44)],
          [1, cool]
        ]), cool, 1.15, 0.36);
        strokeCurve(ctx, [[left + 5, top + 5], [left + (right - left) * 0.54, top + 3.5], [right - 6, top + 5.3]], C.cream, 0.36, 1.15);
        if (random() > 0.62) {
          const crackX = left + 12 + random() * Math.max(8, right - left - 27);
          strokeCurve(ctx, [
            [crackX, top + rowHeight * 0.24],
            [crackX + 5, top + rowHeight * 0.47],
            [crackX + 1, top + rowHeight * 0.76]
          ], cool, 0.34, 1);
        }
      }
      cursor += blockWidth;
      index += 1;
    }
  }
}

function drawIvyVine(ctx: Ctx, points: readonly Point[], seed: number, scale = 1, blossoms = 0): void {
  const random = mulberry32(seed);
  strokeCurve(ctx, points, C.leafDeep, 0.54, 1.65 * scale);
  for (let index = 1; index < points.length; index += 1) {
    const [x, y] = points[index];
    const side = index % 2 === 0 ? 1 : -1;
    const length = (10 + random() * 7) * scale;
    drawLeaf(ctx, x, y, length, length * 0.36, Math.PI / 2 + side * (0.65 + random() * 0.25), '#e3efbb', '#86ba92', '#3e7778', true);
    if (index % 3 === 0) {
      drawLeaf(ctx, x - side * 2, y + 5 * scale, length * 0.82, length * 0.31, Math.PI / 2 - side * 0.75, '#d8e8b3', '#78ad8b', '#3a7075', true);
    }
  }
  for (let index = 0; index < blossoms; index += 1) {
    const point = points[1 + (index % Math.max(1, points.length - 1))];
    drawBlossom(ctx, point[0] + (index % 2 === 0 ? 7 : -6) * scale, point[1] + 4 * scale, 5.3 * scale, C.ivory, index % 2 === 0 ? C.blush : C.goldLight, C.gold, seed + index * 23, 5);
  }
}

function drawFlowerBed(
  ctx: Ctx,
  x: number,
  bottomY: number,
  width: number,
  depth: number,
  seed: number,
  petals: readonly string[],
  planterColors: readonly string[],
  blossomCount = 7
): void {
  const random = mulberry32(seed);
  const topY = bottomY - depth;
  for (let index = 0; index < blossomCount; index += 1) {
    const fx = x + width * (0.11 + (index / Math.max(1, blossomCount - 1)) * 0.78);
    const stemHeight = 14 + random() * 18;
    const top = topY - stemHeight;
    strokeCurve(ctx, [[fx, topY + 5], [fx + (random() - 0.5) * 8, topY - stemHeight * 0.5], [fx + (random() - 0.5) * 11, top]], C.leaf, 0.56, 1.4);
    drawLeaf(ctx, fx, topY - stemHeight * 0.4, 13 + random() * 5, 4.8, -0.5 + random() * 2.1, '#e0ebb6', '#83b68f', '#427a78', true);
    if (index % 2 === 0) {
      drawLeaf(ctx, fx - 2, topY - stemHeight * 0.22, 11 + random() * 4, 4.2, 0.5 - random() * 1.2, '#d8e8b2', '#79ad8b', '#3e7475', true);
    }
    const radius = 5.4 + random() * 2.8;
    drawBlossom(ctx, fx + (random() - 0.5) * 7, top, radius, C.ivory, petals[index % petals.length], C.gold, seed + index * 19, index % 3 === 0 ? 6 : 5);
  }
  const pot = (): void => {
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + width, topY);
    ctx.quadraticCurveTo(x + width + 3, bottomY - depth * 0.45, x + width - 4, bottomY);
    ctx.quadraticCurveTo(x + width * 0.5, bottomY + 4, x + 4, bottomY);
    ctx.quadraticCurveTo(x - 3, bottomY - depth * 0.45, x, topY);
    ctx.closePath();
  };
  ctx.save();
  pot();
  ctx.fillStyle = linear(ctx, x, topY, x + width, bottomY, [
    [0, planterColors[0]],
    [0.3, planterColors[1]],
    [0.68, planterColors[2]],
    [1, planterColors[3]]
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, x + width * 0.88, bottomY - 4, width * 0.5, depth * 1.2, C.purpleShadow, 0.34);
  for (let index = 0; index < 3; index += 1) {
    strokeCurve(ctx, [[x + 4, topY + 8 + index * 7], [x + width * 0.5, topY + 10 + index * 7], [x + width - 5, topY + 7 + index * 7]], planterColors[3], 0.26, 1);
  }
  ctx.restore();
  fillRound(ctx, x - 4, topY - 3, width + 8, 9, 4, linear(ctx, x, topY - 3, x + width, topY + 6, [
    [0, planterColors[0]],
    [0.42, planterColors[1]],
    [0.82, planterColors[2]],
    [1, planterColors[3]]
  ]), planterColors[3], 1.15, 0.38);
  strokeCurve(ctx, [[x + 4, topY], [x + width * 0.5, topY - 1], [x + width - 5, topY]], C.cream, 0.46, 1.2);
  oval(ctx, x + width * 0.5, topY + 1.8, width * 0.44, 3.2, rgba('#5f6e5d', 0.48));
}

function drawPotPlant(ctx: Ctx, cx: number, baseY: number, size: number, seed: number, petals: readonly string[]): void {
  const random = mulberry32(seed);
  const potHeight = size * 0.58;
  const topY = baseY - potHeight;
  for (let index = 0; index < 5; index += 1) {
    const angle = -1.9 + index * 0.48 + (random() - 0.5) * 0.16;
    const length = size * (0.75 + random() * 0.35);
    drawLeaf(ctx, cx + (index - 2) * size * 0.08, topY + 2, length, length * 0.34, angle, '#e4efbb', '#85b991', '#3e7778', true);
  }
  for (let index = 0; index < 3; index += 1) {
    const fx = cx - size * 0.3 + index * size * 0.3;
    const fy = topY - size * (0.34 + random() * 0.25);
    strokeCurve(ctx, [[cx, topY + 4], [fx * 0.68 + cx * 0.32, fy + 8], [fx, fy]], C.leaf, 0.52, 1.3);
    drawBlossom(ctx, fx, fy, size * 0.13 + random() * 2, C.ivory, petals[index % petals.length], C.gold, seed + index * 11, 5);
  }
  const pot = (): void => {
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.38, topY);
    ctx.lineTo(cx + size * 0.38, topY);
    ctx.quadraticCurveTo(cx + size * 0.43, baseY - 6, cx + size * 0.28, baseY);
    ctx.quadraticCurveTo(cx, baseY + 3, cx - size * 0.28, baseY);
    ctx.quadraticCurveTo(cx - size * 0.43, baseY - 6, cx - size * 0.38, topY);
    ctx.closePath();
  };
  ctx.save();
  pot();
  ctx.fillStyle = linear(ctx, cx - size * 0.4, topY, cx + size * 0.42, baseY, [
    [0, C.coralLight],
    [0.3, C.coral],
    [0.72, C.coralDeep],
    [1, '#74485a']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, cx + size * 0.35, baseY - 3, size * 0.45, potHeight, C.purpleShadow, 0.4);
  ctx.restore();
  fillRound(ctx, cx - size * 0.43, topY - 3, size * 0.86, 8, 3.6, linear(ctx, cx - size * 0.42, topY - 3, cx + size * 0.42, topY + 5, [
    [0, C.ivory],
    [0.32, C.coralLight],
    [0.68, C.coral],
    [1, C.coralDeep]
  ]), C.coralDeep, 1.1, 0.4);
  strokeCurve(ctx, [[cx - size * 0.3, topY + 0.5], [cx, topY - 0.5], [cx + size * 0.28, topY + 0.5]], C.cream, 0.5, 1.15);
  oval(ctx, cx, topY + 1.5, size * 0.32, 2.6, rgba('#64725f', 0.4));
}

function drawStoneSteps(ctx: Ctx, cx: number, bottomY: number, width: number, count: number, light: string, mid: string, deep: string): void {
  for (let index = count - 1; index >= 0; index -= 1) {
    const stepWidth = width - index * 10;
    const top = bottomY - (count - index) * 9;
    fillRound(ctx, cx - stepWidth / 2, top, stepWidth, 14, 4.5, linear(ctx, cx - stepWidth / 2, top, cx + stepWidth / 2, top + 14, [
      [0, light],
      [0.34, mixHex(light, mid, 0.45)],
      [0.72, mid],
      [1, deep]
    ]), deep, 1.25, 0.42);
    strokeCurve(ctx, [[cx - stepWidth / 2 + 7, top + 3], [cx, top + 2.1], [cx + stepWidth / 2 - 7, top + 3]], C.cream, 0.52, 1.25);
    softGlow(ctx, cx + stepWidth * 0.34, top + 11, stepWidth * 0.34, 4.5, C.purpleShadow, 0.22);
  }
}

function drawHouseBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = height - 19;
  drawBuildingShadow(ctx, cx + 4, baseY, 520);
  softGlow(ctx, 56, 76, 185, 150, C.goldLight, 0.11);

  fillPoly(ctx, [[430, 286], [476, 258], [550, 280], [543, 301]], linear(ctx, 430, 258, 550, 302, [
    [0, '#ffe8c0'],
    [0.35, '#efac8e'],
    [0.72, '#cd7160'],
    [1, '#8f5159']
  ]), C.coralDeep, 1.4, 0.4);
  for (let index = 0; index < 6; index += 1) {
    strokeCurve(ctx, [[446 + index * 15, 281 - index * 2.4], [451 + index * 15, 271 - index * 2.2], [466 + index * 15, 276 - index * 2]], C.cream, 0.34, 1.1);
  }
  const wing = (): void => {
    ctx.beginPath();
    ctx.moveTo(452, 298);
    ctx.lineTo(539, 295);
    ctx.lineTo(543, 406);
    ctx.quadraticCurveTo(495, 411, 449, 406);
    ctx.closePath();
  };
  ctx.save();
  wing();
  ctx.fillStyle = linear(ctx, 450, 297, 543, 408, [
    [0, '#fff4dc'],
    [0.3, '#f4e3c5'],
    [0.68, '#d7c4ad'],
    [1, '#9b8f91']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 535, 386, 76, 118, C.purpleShadow, 0.38);
  softGlow(ctx, 464, 314, 45, 62, C.goldLight, 0.18);
  for (let index = 0; index < 7; index += 1) {
    const random = mulberry32(0x8110 + index * 19);
    oval(ctx, 462 + random() * 66, 314 + random() * 70, 8 + random() * 13, 4 + random() * 7, rgba(index % 2 === 0 ? C.ivory : C.sand, 0.16));
  }
  ctx.restore();
  fillPoly(ctx, [[444, 295], [542, 290], [547, 298], [445, 304]], rgba(C.purpleShadow, 0.24));
  const wingWindow = (): void => {
    ctx.beginPath();
    ctx.moveTo(477, 384);
    ctx.lineTo(477, 340);
    ctx.quadraticCurveTo(477, 323, 495, 321);
    ctx.quadraticCurveTo(514, 323, 514, 340);
    ctx.lineTo(514, 384);
    ctx.closePath();
  };
  ctx.save();
  wingWindow();
  ctx.fillStyle = linear(ctx, 477, 322, 514, 385, [[0, '#ffe8a9'], [0.45, '#f3c36e'], [1, '#bd7e59']]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 494, 348, 22, 24, C.ivory, 0.46);
  fillPoly(ctx, [[478, 344], [486, 329], [490, 329], [482, 385], [477, 385]], rgba(C.cream, 0.34));
  ctx.restore();
  ctx.save();
  wingWindow();
  softStroke(ctx, C.woodDeep, 0.56, 2);
  ctx.stroke();
  ctx.restore();
  fillRound(ctx, 502, 334, 2.6, 50, 1.3, linear(ctx, 502, 334, 505, 384, [[0, C.woodLight], [1, C.woodDeep]]));
  fillRound(ctx, 478, 354, 36, 2.8, 1.4, linear(ctx, 478, 354, 514, 357, [[0, C.woodLight], [1, C.woodDeep]]));
  fillRound(ctx, 471, 382, 50, 7, 3.2, linear(ctx, 471, 382, 521, 389, [[0, C.ivory], [0.55, C.sand], [1, C.stoneDark]]), C.stoneDark, 1.1, 0.4);

  fillRound(ctx, 411, 52, 42, 104, 7, linear(ctx, 411, 52, 454, 156, [
    [0, '#ffe9c8'],
    [0.3, '#e9aa87'],
    [0.64, '#c97563'],
    [1, '#87505b']
  ]), C.coralDeep, 1.5, 0.42);
  drawMasonry(ctx, 413, 57, 38, 89, 7, 0x8120, C.coralDeep, 0.28);
  fillRound(ctx, 405, 42, 54, 13, 4.5, linear(ctx, 405, 42, 459, 55, [
    [0, C.ivory],
    [0.3, C.sandLight],
    [0.68, C.sand],
    [1, C.terracotta]
  ]), C.coralDeep, 1.3, 0.42);
  fillRound(ctx, 411, 33, 42, 11, 4, linear(ctx, 411, 33, 453, 44, [
    [0, C.cream],
    [0.42, C.coralLight],
    [0.8, C.coralDeep],
    [1, '#784957']
  ]), C.coralDeep, 1.2, 0.42);
  oval(ctx, 432, 32, 23, 6, linear(ctx, 409, 27, 455, 36, [[0, C.ivory], [0.46, C.stone], [1, C.stoneDark]]), C.stoneDark, 1.1, 0, 0.4);
  softGlow(ctx, 433, 48, 32, 20, C.goldLight, 0.22);

  const facade = (): void => {
    ctx.beginPath();
    ctx.moveTo(124, 214);
    ctx.lineTo(462, 208);
    ctx.lineTo(467, 407);
    ctx.quadraticCurveTo(295, 414, 119, 406);
    ctx.closePath();
  };
  ctx.save();
  facade();
  ctx.fillStyle = linear(ctx, 121, 210, 470, 410, [
    [0, '#fff9e9'],
    [0.26, '#f9edcf'],
    [0.54, '#ead8bd'],
    [0.8, '#c8bbb0'],
    [1, '#9996a3']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 164, 250, 124, 103, C.goldLight, 0.3);
  softGlow(ctx, 438, 362, 137, 136, C.purpleShadow, 0.36);
  const stucco = mulberry32(0x8130);
  for (let index = 0; index < 24; index += 1) {
    const px = 125 + stucco() * 337;
    const py = 212 + stucco() * 181;
    const rx = 7 + stucco() * 18;
    const ry = 4 + stucco() * 8;
    oval(ctx, px, py, rx, ry, rgba(index % 3 === 0 ? C.ivory : index % 3 === 1 ? C.sandLight : C.stone, 0.13), '', 0, stucco() * 0.8);
  }
  strokeCurve(ctx, [[139, 227], [172, 243], [210, 238], [243, 251]], C.cream, 0.24, 1.2);
  strokeCurve(ctx, [[387, 255], [415, 272], [434, 303], [449, 339]], C.purpleShadow, 0.16, 1.5);
  ctx.restore();

  const roof = (): void => {
    ctx.beginPath();
    ctx.moveTo(68, 228);
    ctx.quadraticCurveTo(145, 201, 181, 87);
    ctx.quadraticCurveTo(288, 58, 402, 85);
    ctx.quadraticCurveTo(436, 190, 531, 218);
    ctx.lineTo(517, 244);
    ctx.quadraticCurveTo(302, 208, 82, 250);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(5, 9);
  roof();
  ctx.fillStyle = rgba(C.blueDeep, 0.25);
  ctx.fill();
  ctx.restore();
  drawTileRoof(ctx, roof, 66, 62, 470, 188, 9, 15, 0x8140, [
    '#ffe2ba', '#f7b596', '#e98a69', '#d16c5c', '#b45457', '#834756'
  ]);
  ctx.save();
  roof();
  softStroke(ctx, '#754956', 0.54, 2.1);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[73, 228], [143, 203], [178, 92], [228, 76]], C.cream, 0.62, 2);
  strokeCurve(ctx, [[355, 74], [398, 86], [430, 178], [499, 219]], C.purpleShadow, 0.44, 2);
  fillRound(ctx, 180, 78, 222, 17, 8, linear(ctx, 180, 78, 402, 95, [
    [0, '#ffe8c4'],
    [0.28, '#f4ad8d'],
    [0.58, '#dd7a64'],
    [0.84, '#a65359'],
    [1, '#7a4758']
  ]), '#754856', 1.4, 0.46);
  [204, 236, 270, 305, 341, 376].forEach((x, index) => {
    fillRound(ctx, x - 9, 76 + index * 0.4, 19, 13, 5.5, linear(ctx, x - 9, 78, x + 10, 92, [[0, C.ivory], [0.42, C.coralLight], [0.8, C.coralDeep], [1, '#7c4a58']]), '#804e59', 1, 0.36);
    strokeCurve(ctx, [[x - 6, 80], [x, 78.3], [x + 6, 80]], C.cream, 0.54, 1.2);
  });
  const eave = (): void => {
    ctx.beginPath();
    ctx.moveTo(78, 240);
    ctx.quadraticCurveTo(296, 201, 521, 237);
    ctx.lineTo(515, 250);
    ctx.quadraticCurveTo(296, 215, 85, 254);
    ctx.closePath();
  };
  ctx.save();
  eave();
  ctx.fillStyle = linear(ctx, 80, 211, 520, 253, [
    [0, '#f6ddb1'],
    [0.28, '#cf9f72'],
    [0.62, '#9a6d54'],
    [0.86, '#6d5159'],
    [1, '#4a465d']
  ]);
  ctx.fill();
  ctx.clip();
  for (let index = 0; index < 17; index += 1) {
    strokeCurve(ctx, [[95 + index * 25, 244 - Math.sin(index * 0.19) * 5], [99 + index * 25, 247 - Math.sin(index * 0.19) * 5]], C.cream, 0.24, 1);
  }
  ctx.restore();
  [109, 160, 216, 276, 336, 396, 449, 494].forEach((x, index) => {
    const y = 241 - Math.sin(((x - 78) / 443) * Math.PI) * 13;
    fillPoly(ctx, [[x - 5, y], [x + 5, y - 1], [x + 4, y + 11 + (index % 2) * 2], [x, y + 16 + (index % 2) * 2], [x - 4, y + 11]], linear(ctx, x - 5, y, x + 5, y + 16, [[0, C.woodPale], [0.5, C.wood], [1, C.woodDeep]]), C.woodDeep, 0.9, 0.38);
  });

  const dormerWall = (): void => {
    ctx.beginPath();
    ctx.moveTo(251, 236);
    ctx.lineTo(251, 193);
    ctx.quadraticCurveTo(253, 182, 270, 170);
    ctx.lineTo(295, 146);
    ctx.lineTo(321, 170);
    ctx.quadraticCurveTo(338, 183, 339, 194);
    ctx.lineTo(339, 236);
    ctx.closePath();
  };
  ctx.save();
  dormerWall();
  ctx.fillStyle = linear(ctx, 251, 151, 340, 237, [[0, '#fff8e6'], [0.44, '#f2e2c5'], [0.78, '#cdbbaa'], [1, '#898594']]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 331, 218, 42, 46, C.purpleShadow, 0.36);
  ctx.restore();
  fillPoly(ctx, [[234, 194], [295, 137], [355, 194], [345, 202], [295, 151], [245, 202]], linear(ctx, 235, 140, 352, 201, [[0, '#ffe8c1'], [0.34, '#f4ad8c'], [0.68, '#d97762'], [1, '#8e5058']]), '#754856', 1.6, 0.48);
  for (let index = 0; index < 8; index += 1) {
    const t = index / 7;
    const lx = 241 + t * 48;
    const ly = 195 - t * 48;
    const rx = 349 - t * 48;
    const ry = 195 - t * 48;
    strokeCurve(ctx, [[lx, ly + 4], [(lx + rx) / 2, ly - 1], [rx, ry + 4]], index % 2 === 0 ? C.cream : C.coralDeep, 0.36, 1.15);
  }
  strokeCurve(ctx, [[238, 193], [295, 140], [352, 193]], C.cream, 0.6, 1.8);
  softGlow(ctx, 295, 192, 35, 35, C.goldLight, 0.24);
  oval(ctx, 295, 193, 23, 23, radial(ctx, 289, 186, 1, 25, [
    [0, '#fffef0'],
    [0.29, C.goldLight],
    [0.65, C.gold],
    [0.9, C.amber],
    [1, '#b87859']
  ]), C.woodDeep, 2, 0, 0.5);
  ctx.save();
  ctx.beginPath();
  ctx.arc(295, 193, 16.5, 0, TAU);
  softStroke(ctx, C.woodDeep, 0.48, 1.5);
  ctx.stroke();
  ctx.restore();
  fillRound(ctx, 293.7, 175, 2.6, 35, 1.3, linear(ctx, 293, 175, 297, 210, [[0, C.woodLight], [1, C.woodDeep]]));
  fillRound(ctx, 278, 191.7, 34, 2.6, 1.3, linear(ctx, 278, 191, 312, 195, [[0, C.woodLight], [1, C.woodDeep]]));
  fillRound(ctx, 244, 232, 102, 8, 3.5, linear(ctx, 244, 232, 346, 240, [[0, C.sandLight], [0.45, C.sand], [1, C.terracotta]]), C.woodDeep, 1.2, 0.44);
  strokeCurve(ctx, [[249, 234], [293, 232.6], [340, 234]], C.cream, 0.48, 1.25);

  ctx.save();
  ctx.beginPath();
  ctx.rect(114, 370, 357, 40);
  ctx.clip();
  drawRoughStoneBlocks(ctx, 111, 370, 364, 43, 2, 0x8150, ['#d9dfd5', '#bdcac7', '#e5decc', '#a9babb'], '#526d7b');
  softGlow(ctx, 455, 409, 110, 43, C.purpleShadow, 0.34);
  ctx.restore();
  fillRound(ctx, 119, 367, 347, 9, 4, linear(ctx, 119, 367, 466, 376, [[0, C.ivory], [0.35, C.sandLight], [0.72, C.stone], [1, C.stoneDark]]), C.stoneDark, 1.2, 0.42);

  const arch = (x: number, y: number, w: number, h: number, radius: number): void => {
    const r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 6);
  arch(252, 297, 96, 111, 44);
  ctx.fillStyle = rgba(C.blueDeep, 0.28);
  ctx.fill();
  ctx.restore();
  arch(248, 292, 106, 117, 49);
  ctx.save();
  ctx.fillStyle = linear(ctx, 248, 291, 354, 410, [[0, '#fff2d0'], [0.25, '#e8c18d'], [0.55, '#c68a62'], [0.82, '#906359'], [1, '#5b4959']]);
  ctx.fill();
  softStroke(ctx, C.woodDeep, 0.55, 2);
  ctx.stroke();
  ctx.restore();
  arch(260, 305, 82, 105, 38);
  ctx.save();
  ctx.fillStyle = linear(ctx, 258, 303, 346, 411, [
    [0, '#daaa7b'],
    [0.22, '#ba8060'],
    [0.52, '#945f50'],
    [0.78, '#6f4d52'],
    [1, '#4f4358']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 323, 389, 41, 64, C.purpleShadow, 0.38);
  softGlow(ctx, 273, 326, 25, 47, C.goldLight, 0.24);
  [276, 293, 311, 329].forEach((x) => {
    strokeCurve(ctx, [[x, 311], [x + 1, 354], [x - 0.6, 405]], C.woodDeep, 0.44, 1.35);
    strokeCurve(ctx, [[x + 2.4, 316], [x + 3, 357], [x + 1.4, 402]], C.woodPale, 0.26, 1);
  });
  for (let index = 0; index < 6; index += 1) {
    const y = 322 + index * 13;
    strokeCurve(ctx, [[266, y], [299, y + 2.2], [336, y - 1]], C.woodDeep, 0.18, 1);
  }
  ctx.restore();
  arch(260, 305, 82, 105, 38);
  ctx.save();
  softStroke(ctx, C.woodDeep, 0.52, 1.8);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  arch(277, 320, 48, 43, 22);
  ctx.fillStyle = radial(ctx, 294, 341, 2, 31, [[0, '#fffbd9'], [0.32, C.goldLight], [0.68, C.gold], [1, '#bd7d59']]);
  ctx.fill();
  ctx.clip();
  fillPoly(ctx, [[278, 342], [286, 323], [292, 323], [284, 363], [277, 363]], rgba(C.ivory, 0.38));
  ctx.restore();
  arch(277, 320, 48, 43, 22);
  ctx.save();
  softStroke(ctx, C.woodDeep, 0.55, 1.9);
  ctx.stroke();
  ctx.restore();
  fillRound(ctx, 300, 322, 2.8, 41, 1.4, linear(ctx, 300, 322, 304, 363, [[0, C.woodPale], [0.5, C.wood], [1, C.woodDeep]]));
  fillRound(ctx, 278, 340, 47, 2.8, 1.4, linear(ctx, 278, 340, 325, 343, [[0, C.woodPale], [0.5, C.wood], [1, C.woodDeep]]));
  oval(ctx, 328, 369, 6.4, 8, radial(ctx, 326, 367, 0.4, 8, [[0, C.ivory], [0.36, C.goldLight], [0.72, C.gold], [1, '#7f604f']]), C.woodDeep, 1.1, 0, 0.42);
  oval(ctx, 327, 368, 1.7, 2.8, '#685055');
  fillRound(ctx, 314, 386, 22, 5, 2.5, linear(ctx, 314, 386, 336, 391, [[0, C.goldLight], [0.45, C.gold], [1, C.goldDeep]]), C.woodDeep, 0.9, 0.42);

  const mainWindow = (): void => {
    roundRectPath(ctx, 143, 275, 98, 87, 9);
  };
  ctx.save();
  ctx.translate(4, 5);
  mainWindow();
  ctx.fillStyle = rgba(C.blueDeep, 0.2);
  ctx.fill();
  ctx.restore();
  fillRound(ctx, 139, 271, 106, 92, 11, linear(ctx, 139, 271, 245, 363, [
    [0, '#f8e0b6'],
    [0.28, '#d9a476'],
    [0.64, '#a66d55'],
    [1, '#5b4758']
  ]), C.woodDeep, 1.8, 0.52);
  fillRound(ctx, 149, 281, 86, 70, 6, radial(ctx, 182, 307, 2, 68, [
    [0, '#fffef0'],
    [0.25, '#fff0b4'],
    [0.55, '#f5c56d'],
    [0.82, '#df9962'],
    [1, '#aa6b5e']
  ]), C.woodDeep, 1.5, 0.5);
  ctx.save();
  roundRectPath(ctx, 150, 282, 84, 68, 5);
  ctx.clip();
  fillBlob(ctx, 158, 298, 20, 43, 0x8160, linear(ctx, 147, 278, 175, 350, [[0, rgba(C.coralLight, 0.92)], [0.5, rgba(C.coral, 0.78)], [1, rgba(C.coralDeep, 0.52)]]), 8, 0.12);
  fillBlob(ctx, 226, 298, 21, 43, 0x8170, linear(ctx, 211, 278, 239, 350, [[0, rgba(C.coralLight, 0.88)], [0.5, rgba(C.coral, 0.74)], [1, rgba(C.coralDeep, 0.5)]]), 8, 0.12);
  strokeCurve(ctx, [[160, 287], [166, 309], [161, 342]], C.goldLight, 0.45, 1.4);
  strokeCurve(ctx, [[223, 287], [217, 309], [222, 342]], C.goldLight, 0.45, 1.4);
  fillRound(ctx, 160, 307, 65, 4.5, 2.2, linear(ctx, 160, 307, 225, 312, [[0, C.goldLight], [0.5, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.8, 0.35);
  fillPoly(ctx, [[153, 286], [164, 282], [158, 346], [152, 344]], rgba(C.ivory, 0.24));
  ctx.restore();
  fillRound(ctx, 190, 281, 4.2, 70, 2.1, linear(ctx, 189, 281, 194, 351, [[0, C.ivory], [0.36, C.goldLight], [0.68, C.wood], [1, C.woodDeep]]));
  fillRound(ctx, 149, 314, 86, 4.2, 2.1, linear(ctx, 149, 314, 235, 318, [[0, C.ivory], [0.36, C.goldLight], [0.68, C.wood], [1, C.woodDeep]]));
  fillRound(ctx, 134, 359, 114, 10, 4.6, linear(ctx, 134, 359, 248, 369, [[0, C.ivory], [0.36, C.sandLight], [0.72, C.sand], [1, C.terracotta]]), C.woodDeep, 1.2, 0.42);
  strokeCurve(ctx, [[140, 361], [190, 360.3], [241, 361]], C.cream, 0.52, 1.2);
  softGlow(ctx, 192, 316, 67, 61, C.goldLight, 0.14);

  drawFlowerBed(ctx, 136, 369, 107, 23, 0x8180, [C.coralLight, C.blush, C.goldLight, C.rose], ['#f6dfbd', '#e6a785', '#cf7462', '#8c535c'], 7);
  drawPotPlant(ctx, 239, 408, 39, 0x8190, [C.coralLight, C.blush, C.goldLight]);
  drawPotPlant(ctx, 366, 409, 43, 0x81a0, [C.skyLight, C.blush, C.goldLight]);

  const lamp = (x: number, y: number, mirrored: boolean): void => {
    softGlow(ctx, x, y + 11, 22, 25, C.goldLight, 0.36);
    strokeCurve(ctx, [[x - (mirrored ? 6 : -6), y - 9], [x, y - 6], [x, y]], C.goldDeep, 0.65, 2.2);
    fillRound(ctx, x - 6, y - 1, 12, 23, 3, radial(ctx, x - 2, y + 7, 1, 15, [[0, C.ivory], [0.42, C.goldLight], [0.78, C.gold], [1, C.goldDeep]]), C.goldDeep, 1.1, 0.46);
    fillRound(ctx, x - 8, y - 3, 16, 5.5, 2.5, linear(ctx, x - 8, y - 3, x + 8, y + 3, [[0, C.ivory], [0.5, C.gold], [1, C.goldDeep]]));
    strokeCurve(ctx, [[x - 6, y + 21], [x, y + 26], [x + 6, y + 21]], C.goldDeep, 0.55, 1.5);
  };
  lamp(250, 310, false);
  lamp(350, 310, true);

  drawIvyVine(ctx, [[136, 396], [128, 365], [137, 338], [130, 308], [142, 279], [137, 249]], 0x81b0, 1.05, 2);
  drawIvyVine(ctx, [[446, 397], [453, 375], [448, 353], [457, 335]], 0x81c0, 0.86, 1);
  drawStoneSteps(ctx, 300, 428, 115, 2, '#f6e9cd', '#c5b6a1', '#6c6978');
  oval(ctx, 306, 426, 42, 4.2, rgba(C.blueDeep, 0.23));
  for (let index = 0; index < 7; index += 1) {
    drawLeaf(ctx, 71 + index * 8, 411 - (index % 2) * 2, 20, 6, -1.3 + index * 0.2, '#e0edb8', '#83b891', '#427c79', true);
  }
  for (let index = 0; index < 5; index += 1) {
    drawLeaf(ctx, 488 + index * 9, 413, 18, 5.5, -1.85 + index * 0.23, '#d7e8b3', '#79ae8c', '#3f7576', true);
  }
  drawBlossom(ctx, 82, 402, 6.4, C.ivory, C.blush, C.gold, 0x81d0, 5);
  drawBlossom(ctx, 529, 407, 5.8, C.cream, C.goldLight, C.goldDeep, 0x81e0, 5);
  drawSparkle(ctx, 120, 50, 4, C.goldLight, 0.58);
  drawSparkle(ctx, 543, 109, 4.4, C.cream, 0.52);
}

function drawLabBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = height - 19;
  drawBuildingShadow(ctx, cx + 6, baseY, 530);
  softGlow(ctx, 88, 73, 190, 165, C.goldLight, 0.12);
  softGlow(ctx, 305, 116, 220, 126, C.skyLight, 0.11);

  const towerWall = (): void => {
    ctx.beginPath();
    ctx.moveTo(111, 214);
    ctx.lineTo(183, 208);
    ctx.lineTo(185, 405);
    ctx.quadraticCurveTo(147, 409, 108, 404);
    ctx.closePath();
  };
  ctx.save();
  towerWall();
  ctx.fillStyle = linear(ctx, 108, 209, 188, 407, [
    [0, '#fff9e9'],
    [0.3, '#f2e7cf'],
    [0.64, '#d5c9bb'],
    [1, '#9693a2']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 179, 359, 55, 93, C.purpleShadow, 0.38);
  const towerSpecks = mulberry32(0x8210);
  for (let index = 0; index < 12; index += 1) {
    oval(ctx, 113 + towerSpecks() * 68, 220 + towerSpecks() * 154, 5 + towerSpecks() * 11, 3 + towerSpecks() * 5, rgba(C.ivory, 0.17), '', 0, towerSpecks() * 0.7);
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(109, 368, 78, 39);
  ctx.clip();
  drawRoughStoneBlocks(ctx, 106, 368, 84, 43, 2, 0x8220, ['#dae1d7', '#bdcbca', '#e4ddcc', '#a3b5b9'], '#4c6678');
  ctx.restore();
  fillRound(ctx, 113, 366, 70, 8, 3.6, linear(ctx, 113, 366, 183, 374, [[0, C.ivory], [0.4, C.stoneLight], [0.76, C.stone], [1, C.stoneDark]]), C.stoneDark, 1.1, 0.4);

  const towerWindow = (): void => {
    ctx.beginPath();
    ctx.moveTo(135, 323);
    ctx.lineTo(135, 268);
    ctx.quadraticCurveTo(136, 247, 148, 240);
    ctx.quadraticCurveTo(161, 247, 162, 268);
    ctx.lineTo(162, 323);
    ctx.closePath();
  };
  softGlow(ctx, 149, 288, 37, 47, C.goldLight, 0.18);
  towerWindow();
  ctx.save();
  ctx.fillStyle = radial(ctx, 147, 277, 2, 49, [[0, '#fffde8'], [0.28, C.goldLight], [0.6, C.gold], [0.86, '#d58b62'], [1, '#99615b']]);
  ctx.fill();
  ctx.clip();
  fillBlob(ctx, 137, 281, 9, 37, 0x8230, rgba(C.blueDeep, 0.38), 7, 0.14);
  fillBlob(ctx, 160, 280, 9, 36, 0x8240, rgba(C.blueDeep, 0.34), 7, 0.14);
  ctx.restore();
  towerWindow();
  ctx.save();
  softStroke(ctx, C.woodDeep, 0.54, 2);
  ctx.stroke();
  ctx.restore();
  fillRound(ctx, 147.6, 245, 2.8, 76, 1.4, linear(ctx, 147, 245, 152, 322, [[0, C.goldLight], [0.45, C.gold], [1, C.woodDeep]]));
  fillRound(ctx, 136, 281, 25, 2.8, 1.4, linear(ctx, 136, 281, 161, 285, [[0, C.goldLight], [0.45, C.gold], [1, C.woodDeep]]));
  fillRound(ctx, 130, 321, 37, 8, 3.6, linear(ctx, 130, 321, 167, 329, [[0, C.ivory], [0.44, C.sandLight], [0.76, C.sand], [1, C.terracotta]]), C.woodDeep, 1.1, 0.42);

  const towerRoof = (): void => {
    ctx.beginPath();
    ctx.moveTo(86, 218);
    ctx.quadraticCurveTo(108, 190, 130, 121);
    ctx.quadraticCurveTo(140, 88, 148, 69);
    ctx.quadraticCurveTo(153, 68, 158, 77);
    ctx.quadraticCurveTo(168, 114, 184, 162);
    ctx.quadraticCurveTo(194, 195, 210, 211);
    ctx.lineTo(201, 229);
    ctx.quadraticCurveTo(149, 241, 95, 230);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 7);
  towerRoof();
  ctx.fillStyle = rgba(C.blueDeep, 0.25);
  ctx.fill();
  ctx.restore();
  drawTileRoof(ctx, towerRoof, 89, 69, 119, 161, 9, 4, 0x8250, [
    '#e4f3ec', '#b7d9d8', '#7fb2c0', '#568ba5', '#3d6889', '#2f4d70'
  ]);
  ctx.save();
  towerRoof();
  softStroke(ctx, '#2e4a69', 0.54, 2);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[149, 71], [139, 117], [112, 187], [95, 219]], C.ivory, 0.58, 1.9);
  strokeCurve(ctx, [[156, 76], [172, 137], [195, 194], [203, 219]], C.purpleShadow, 0.44, 1.8);
  fillRound(ctx, 91, 220, 118, 10, 4.6, linear(ctx, 91, 220, 209, 230, [[0, '#f5e3bc'], [0.35, '#d1a97a'], [0.72, '#977466'], [1, '#4f586d']]), '#485067', 1.2, 0.44);
  const finial = (): void => {
    ctx.beginPath();
    ctx.moveTo(148, 87);
    ctx.lineTo(148, 51);
    ctx.moveTo(137, 59);
    ctx.quadraticCurveTo(148, 50, 160, 57);
  };
  ctx.save();
  finial();
  softStroke(ctx, C.goldDeep, 0.68, 2.2);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[140, 58], [148, 53], [156, 57]], C.goldLight, 0.65, 1.2);
  oval(ctx, 148, 69, 6.5, 7.5, radial(ctx, 146, 66, 0.5, 8, [[0, C.ivory], [0.36, C.goldLight], [0.72, C.gold], [1, C.goldDeep]]), C.goldDeep, 1.1, 0, 0.42);

  const mainWall = (): void => {
    ctx.beginPath();
    ctx.moveTo(169, 221);
    ctx.lineTo(441, 216);
    ctx.lineTo(445, 405);
    ctx.quadraticCurveTo(306, 412, 165, 405);
    ctx.closePath();
  };
  ctx.save();
  mainWall();
  ctx.fillStyle = linear(ctx, 164, 216, 448, 411, [
    [0, '#fffaf0'],
    [0.24, '#fbf0d7'],
    [0.52, '#e8dcc8'],
    [0.78, '#c8c0bd'],
    [1, '#9696aa']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 232, 255, 126, 92, C.goldLight, 0.25);
  softGlow(ctx, 427, 363, 126, 137, C.purpleShadow, 0.38);
  const plaster = mulberry32(0x8260);
  for (let index = 0; index < 19; index += 1) {
    oval(ctx, 174 + plaster() * 262, 223 + plaster() * 177, 8 + plaster() * 18, 3 + plaster() * 7, rgba(index % 2 === 0 ? C.ivory : C.sandLight, 0.14), '', 0, plaster() * 0.8);
  }
  ctx.restore();

  const timber = (x0: number, y0: number, x1: number, y1: number, thickness: number): void => {
    drawBranch(ctx, [x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1], thickness / 2, thickness / 2, '#d8ae80', '#9d6f58', '#4f566b');
  };
  timber(176, 220, 180, 405, 12);
  timber(434, 216, 437, 405, 12);
  timber(176, 244, 437, 241, 11);
  timber(177, 323, 438, 321, 10);
  timber(177, 372, 438, 370, 10);
  timber(182, 248, 239, 321, 8);
  timber(433, 247, 370, 322, 8);
  timber(185, 327, 238, 369, 7);
  timber(432, 325, 375, 369, 7);
  [183, 234, 371, 426].forEach((x, index) => {
    softGlow(ctx, x + 4, 300, 6, 82, C.purpleShadow, 0.16);
    oval(ctx, x - 2, 236 + (index % 2) * 86, 2.8, 2.8, radial(ctx, x - 3, 235 + (index % 2) * 86, 0.2, 3.4, [[0, C.goldLight], [0.5, C.gold], [1, C.goldDeep]]));
  });

  ctx.save();
  ctx.beginPath();
  ctx.rect(166, 372, 281, 37);
  ctx.clip();
  drawRoughStoneBlocks(ctx, 162, 371, 290, 41, 2, 0x8270, ['#dfe2d5', '#c0cbc7', '#eae0cb', '#a9b8ba'], '#4e6979');
  softGlow(ctx, 433, 407, 94, 39, C.purpleShadow, 0.34);
  ctx.restore();
  fillRound(ctx, 167, 368, 279, 9, 4, linear(ctx, 167, 368, 446, 377, [[0, C.ivory], [0.37, C.sandLight], [0.72, C.stone], [1, C.stoneDark]]), C.stoneDark, 1.2, 0.42);

  const roof = (): void => {
    ctx.beginPath();
    ctx.moveTo(125, 227);
    ctx.quadraticCurveTo(194, 204, 222, 102);
    ctx.quadraticCurveTo(238, 80, 306, 73);
    ctx.quadraticCurveTo(374, 80, 391, 102);
    ctx.quadraticCurveTo(416, 197, 483, 221);
    ctx.lineTo(473, 243);
    ctx.quadraticCurveTo(306, 214, 137, 247);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(5, 8);
  roof();
  ctx.fillStyle = rgba(C.blueDeep, 0.26);
  ctx.fill();
  ctx.restore();
  drawTileRoof(ctx, roof, 126, 70, 357, 179, 8, 13, 0x8280, [
    '#e3f3ed', '#b4d8d7', '#79afc1', '#5187a5', '#396789', '#2d4d70'
  ]);
  ctx.save();
  roof();
  softStroke(ctx, '#2c4968', 0.54, 2.1);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[132, 229], [190, 205], [220, 105], [267, 86]], C.ivory, 0.58, 1.9);
  strokeCurve(ctx, [[350, 85], [390, 103], [417, 192], [470, 221]], C.purpleShadow, 0.44, 1.9);
  fillRound(ctx, 224, 80, 164, 16, 7.5, linear(ctx, 224, 80, 388, 96, [[0, '#e4f3ec'], [0.3, '#a5cfd2'], [0.62, '#5c94ae'], [0.84, '#3d6689'], [1, '#2c4a6b']]), '#2c4866', 1.4, 0.46);
  [247, 278, 310, 342, 370].forEach((x, index) => {
    fillRound(ctx, x - 8, 78 + (index % 2) * 0.6, 17, 12, 5.2, linear(ctx, x - 8, 79, x + 9, 91, [[0, C.ivory], [0.38, C.skyLight], [0.74, C.sky], [1, C.blueDeep]]), C.blueDeep, 1, 0.4);
  });
  const eave = (): void => {
    ctx.beginPath();
    ctx.moveTo(135, 238);
    ctx.quadraticCurveTo(305, 206, 474, 238);
    ctx.lineTo(470, 251);
    ctx.quadraticCurveTo(305, 220, 141, 253);
    ctx.closePath();
  };
  ctx.save();
  eave();
  ctx.fillStyle = linear(ctx, 136, 214, 475, 253, [[0, '#f4e2be'], [0.27, '#cfa77d'], [0.6, '#8f7166'], [0.84, '#565a70'], [1, '#3d4660']]);
  ctx.fill();
  ctx.restore();
  strokeCurve(ctx, [[141, 242], [305, 215], [469, 242]], C.ivory, 0.46, 1.3);
  [159, 212, 267, 326, 386, 443].forEach((x, index) => {
    const y = 242 - Math.sin(((x - 135) / 339) * Math.PI) * 12;
    fillPoly(ctx, [[x - 4.5, y], [x + 4.5, y - 0.6], [x + 3.6, y + 12], [x, y + 16], [x - 3.8, y + 12]], linear(ctx, x - 4, y, x + 4, y + 16, [[0, C.goldLight], [0.42, C.goldDeep], [1, '#4d566b']]), '#465167', 0.9, 0.36);
  });

  const dome = (): void => {
    ctx.beginPath();
    ctx.moveTo(188, 105);
    ctx.bezierCurveTo(188, 76, 205, 58, 228, 55);
    ctx.bezierCurveTo(252, 58, 268, 77, 268, 105);
    ctx.closePath();
  };
  ctx.save();
  dome();
  ctx.fillStyle = radial(ctx, 209, 70, 2, 62, [
    [0, '#eef5e7'],
    [0.24, '#bfe0d7'],
    [0.52, '#7db5ba'],
    [0.78, '#4c8197'],
    [1, '#315670']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 262, 103, 37, 34, C.purpleShadow, 0.44);
  strokeCurve(ctx, [[190, 104], [202, 76], [228, 58], [253, 75], [267, 103]], C.ivory, 0.42, 1.2);
  ctx.restore();
  ctx.save();
  dome();
  softStroke(ctx, '#2f4c68', 0.56, 1.8);
  ctx.stroke();
  ctx.restore();
  [203, 228, 253].forEach((x, index) => {
    const top = index === 1 ? 56 : 68;
    strokeCurve(ctx, [[x, 104], [x + (228 - x) * 0.34, 82], [x + (228 - x) * 0.12, top]], index === 0 ? C.goldLight : '#416884', index === 0 ? 0.68 : 0.54, 1.8);
  });
  fillRound(ctx, 190, 103, 76, 11, 4.5, linear(ctx, 190, 103, 266, 114, [[0, '#fff5db'], [0.35, '#c7d5cb'], [0.7, '#728c99'], [1, '#3b526e']]), '#314b68', 1.2, 0.44);
  fillRound(ctx, 221, 51, 14, 8, 3.2, linear(ctx, 221, 51, 235, 59, [[0, C.ivory], [0.4, C.goldLight], [0.76, C.gold], [1, C.goldDeep]]), C.goldDeep, 1, 0.4);
  strokeCurve(ctx, [[228, 51], [228, 29], [228, 20]], C.goldDeep, 0.66, 2.1);
  strokeCurve(ctx, [[227, 27], [227, 21]], C.goldLight, 0.64, 1.2);
  fillPoly(ctx, [[228, 19], [250, 25], [228, 32]], linear(ctx, 228, 19, 250, 32, [[0, C.ivory], [0.42, C.goldLight], [0.78, C.gold], [1, C.goldDeep]]), C.goldDeep, 1.1, 0.46);
  fillPoly(ctx, [[228, 19], [208, 24], [228, 31]], linear(ctx, 208, 19, 228, 31, [[0, C.goldLight], [1, C.goldDeep]]), C.goldDeep, 1.1, 0.44);
  oval(ctx, 228, 38, 5.5, 5.5, radial(ctx, 226.5, 36.5, 0.4, 6.5, [[0, C.ivory], [0.4, C.goldLight], [0.78, C.gold], [1, C.goldDeep]]), C.goldDeep, 1, 0, 0.42);
  softGlow(ctx, 228, 26, 28, 21, C.goldLight, 0.22);

  const greenhouseWall = (): void => {
    ctx.beginPath();
    ctx.moveTo(423, 242);
    ctx.lineTo(566, 237);
    ctx.lineTo(572, 405);
    ctx.quadraticCurveTo(496, 409, 420, 404);
    ctx.closePath();
  };
  ctx.save();
  greenhouseWall();
  ctx.fillStyle = linear(ctx, 421, 238, 571, 407, [[0, '#fff7e4'], [0.33, '#eadbc1'], [0.67, '#c1b7b0'], [1, '#7e8395']]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 561, 390, 70, 103, C.purpleShadow, 0.38);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(423, 347, 148, 58);
  ctx.clip();
  drawMasonry(ctx, 421, 343, 153, 65, 5, 0x8290, '#6c6d79', 0.27);
  softGlow(ctx, 564, 399, 69, 56, C.purpleShadow, 0.34);
  ctx.restore();
  fillRound(ctx, 417, 343, 155, 9, 4, linear(ctx, 417, 343, 572, 352, [[0, C.ivory], [0.34, C.sandLight], [0.67, C.stone], [1, C.stoneDark]]), C.stoneDark, 1.2, 0.42);

  const glassWall = (): void => {
    ctx.beginPath();
    ctx.moveTo(426, 247);
    ctx.lineTo(560, 242);
    ctx.lineTo(562, 345);
    ctx.lineTo(425, 345);
    ctx.closePath();
  };
  ctx.save();
  glassWall();
  ctx.fillStyle = linear(ctx, 425, 245, 560, 346, [
    [0, rgba('#e5f5e7', 0.94)],
    [0.23, rgba('#fff1c9', 0.93)],
    [0.56, rgba(C.goldLight, 0.86)],
    [0.82, rgba(C.skyLight, 0.82)],
    [1, rgba('#6ba4a6', 0.86)]
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 489, 307, 58, 47, C.ivory, 0.48);
  fillPoly(ctx, [[428, 322], [459, 296], [479, 304], [438, 344]], rgba(C.sage, 0.36));
  fillPoly(ctx, [[486, 344], [513, 283], [533, 295], [513, 344]], rgba(C.leaf, 0.36));
  fillPoly(ctx, [[532, 344], [544, 312], [558, 326], [558, 344]], rgba(C.leafDeep, 0.34));
  for (let index = 0; index < 9; index += 1) {
    const px = 447 + index * 12;
    const py = 331 + (index % 3) * 3;
    drawLeaf(ctx, px, py, 18 + (index % 3) * 4, 6, -2 + index * 0.38, '#edf0bd', '#8fbd88', '#417772', true);
  }
  fillPoly(ctx, [[432, 249], [460, 245], [441, 342], [428, 342]], rgba(C.ivory, 0.3));
  fillPoly(ctx, [[523, 244], [542, 243], [513, 343], [497, 343]], rgba(C.ivory, 0.22));
  fillPoly(ctx, [[553, 267], [561, 269], [561, 343], [548, 343]], rgba(C.purpleShadow, 0.22));
  ctx.restore();
  [459, 494, 528].forEach((x) => {
    fillRound(ctx, x - 1.6, 245, 3.2, 100, 1.5, linear(ctx, x - 2, 245, x + 2, 345, [[0, C.ivory], [0.35, C.goldLight], [0.68, C.wood], [1, C.woodDeep]]));
  });
  [281, 313].forEach((y) => {
    fillRound(ctx, 426, y - 1.6, 135, 3.2, 1.5, linear(ctx, 426, y - 2, 561, y + 2, [[0, C.ivory], [0.35, C.goldLight], [0.68, C.wood], [1, C.woodDeep]]));
  });
  ctx.save();
  glassWall();
  softStroke(ctx, C.woodDeep, 0.52, 1.8);
  ctx.stroke();
  ctx.restore();

  const greenRoof = (): void => {
    ctx.beginPath();
    ctx.moveTo(405, 246);
    ctx.lineTo(451, 207);
    ctx.quadraticCurveTo(491, 194, 532, 205);
    ctx.lineTo(580, 241);
    ctx.lineTo(569, 253);
    ctx.lineTo(414, 256);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(3, 6);
  greenRoof();
  ctx.fillStyle = rgba(C.blueDeep, 0.24);
  ctx.fill();
  ctx.restore();
  ctx.save();
  greenRoof();
  ctx.fillStyle = linear(ctx, 405, 204, 580, 256, [
    [0, rgba('#f3f8e8', 0.96)],
    [0.26, rgba(C.goldLight, 0.94)],
    [0.58, rgba(C.skyLight, 0.9)],
    [0.82, rgba(C.sky, 0.88)],
    [1, rgba('#396c86', 0.92)]
  ]);
  ctx.fill();
  ctx.clip();
  fillPoly(ctx, [[414, 246], [455, 210], [471, 207], [431, 250]], rgba(C.ivory, 0.34));
  fillPoly(ctx, [[491, 204], [509, 205], [470, 250], [451, 251]], rgba(C.ivory, 0.22));
  softGlow(ctx, 498, 244, 64, 27, C.goldLight, 0.34);
  ctx.restore();
  const roofBars: readonly [Point, Point][] = [
    [[407, 248], [452, 208]], [[411, 253], [536, 205]], [[457, 204], [576, 242]], [[442, 208], [417, 254]],
    [[480, 198], [458, 255]], [[511, 198], [504, 255]], [[542, 206], [547, 254]], [[572, 236], [568, 253]]
  ];
  roofBars.forEach(([a, b], index) => {
    drawBranch(ctx, a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b, index < 2 ? 2.5 : 1.9, index < 2 ? 2.3 : 1.8, '#fff1d2', '#c59872', '#49616f');
  });
  ctx.save();
  greenRoof();
  softStroke(ctx, C.woodDeep, 0.52, 1.9);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[412, 246], [456, 208], [492, 201]], C.ivory, 0.58, 1.8);

  const greenhouseDoor = (): void => {
    ctx.beginPath();
    ctx.moveTo(476, 399);
    ctx.lineTo(476, 342);
    ctx.quadraticCurveTo(478, 311, 498, 306);
    ctx.quadraticCurveTo(518, 311, 519, 342);
    ctx.lineTo(519, 399);
    ctx.closePath();
  };
  greenhouseDoor();
  ctx.save();
  ctx.fillStyle = linear(ctx, 476, 307, 519, 400, [[0, '#fff4ca'], [0.46, C.goldLight], [0.78, '#e5a86c'], [1, '#a56c5f']]);
  ctx.fill();
  softStroke(ctx, C.woodDeep, 0.55, 2);
  ctx.stroke();
  ctx.restore();
  fillRound(ctx, 496.4, 308, 3.2, 90, 1.6, linear(ctx, 496, 308, 500, 398, [[0, C.ivory], [0.38, C.goldLight], [0.74, C.wood], [1, C.woodDeep]]));
  fillRound(ctx, 477, 352, 41, 3.1, 1.5, linear(ctx, 477, 351, 518, 355, [[0, C.ivory], [0.4, C.goldLight], [0.74, C.wood], [1, C.woodDeep]]));
  oval(ctx, 511, 371, 3.5, 4.6, radial(ctx, 510, 369, 0.2, 5, [[0, C.ivory], [0.45, C.goldLight], [1, C.goldDeep]]), C.goldDeep, 0.9, 0, 0.4);
  softGlow(ctx, 498, 350, 28, 42, C.goldLight, 0.26);

  const gable = (): void => {
    ctx.beginPath();
    ctx.moveTo(236, 258);
    ctx.lineTo(242, 190);
    ctx.quadraticCurveTo(263, 160, 305, 111);
    ctx.quadraticCurveTo(348, 160, 370, 190);
    ctx.lineTo(376, 258);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 5);
  gable();
  ctx.fillStyle = rgba(C.blueDeep, 0.24);
  ctx.fill();
  ctx.restore();
  ctx.save();
  gable();
  ctx.fillStyle = linear(ctx, 238, 115, 376, 258, [[0, '#fff8e8'], [0.38, '#f3e8cf'], [0.72, '#d3c7bd'], [1, '#9b9aad']]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 254, 161, 53, 57, C.goldLight, 0.28);
  softGlow(ctx, 368, 239, 51, 57, C.purpleShadow, 0.36);
  ctx.restore();
  drawBranch(ctx, [238, 257], [262, 192], [305, 115], 5, 4.6, '#e0b282', '#a06c54', '#4c5068');
  drawBranch(ctx, [373, 257], [348, 192], [305, 115], 5, 4.6, '#d0a176', '#91634f', '#484d66');
  strokeCurve(ctx, [[243, 192], [267, 158], [305, 117]], C.ivory, 0.58, 1.8);
  fillRound(ctx, 237, 247, 140, 12, 5, linear(ctx, 237, 247, 377, 259, [[0, '#ffe8be'], [0.35, '#d7ad80'], [0.68, '#9e7668'], [1, '#575b73']]), '#4c5068', 1.3, 0.44);

  softGlow(ctx, 306, 185, 45, 45, C.goldLight, 0.26);
  oval(ctx, 306, 185, 31, 31, radial(ctx, 298, 177, 1, 34, [
    [0, '#fffef0'],
    [0.22, C.goldLight],
    [0.48, C.skyLight],
    [0.72, C.sky],
    [0.9, C.blue],
    [1, C.blueDeep]
  ]), C.goldDeep, 2.1, 0, 0.58);
  ctx.save();
  ctx.beginPath();
  ctx.arc(306, 185, 24.5, 0, TAU);
  softStroke(ctx, C.ivory, 0.52, 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(306, 185, 15, 0, TAU);
  softStroke(ctx, C.skyLight, 0.48, 1.2);
  ctx.stroke();
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * TAU;
    strokeCurve(ctx, [[306 + Math.cos(angle) * 14, 185 + Math.sin(angle) * 14], [306 + Math.cos(angle) * 23.5, 185 + Math.sin(angle) * 23.5]], C.goldLight, 0.58, 1.6);
    if (index % 2 === 0) drawSparkle(ctx, 306 + Math.cos(angle + Math.PI / 8) * 19, 185 + Math.sin(angle + Math.PI / 8) * 19, 2.3, C.ivory, 0.78);
  }
  drawSparkle(ctx, 306, 185, 9.5, C.ivory, 0.96);
  oval(ctx, 306, 185, 4.2, 4.2, radial(ctx, 304.8, 183.8, 0.2, 5.2, [[0, C.ivory], [0.42, C.goldLight], [0.82, C.gold], [1, C.goldDeep]]));
  ctx.restore();
  drawSparkle(ctx, 306, 185, 13, C.ivory, 0.26);

  const plaque = (): void => {
    roundRectPath(ctx, 264, 263, 84, 25, 9);
  };
  plaque();
  ctx.save();
  ctx.fillStyle = linear(ctx, 264, 263, 348, 288, [[0, C.ivory], [0.27, C.goldLight], [0.57, C.gold], [0.82, C.goldDeep], [1, '#6e5860']]);
  ctx.fill();
  softStroke(ctx, '#67555c', 0.52, 1.5);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[269, 267], [301, 266], [342, 267]], C.cream, 0.6, 1.3);
  oval(ctx, 280, 275.5, 8.5, 8.5, radial(ctx, 277.5, 273, 0.4, 10, [[0, C.ivory], [0.42, C.goldLight], [1, C.goldDeep]]), '#75605c', 1.1, 0, 0.42);
  drawLeaf(ctx, 278.5, 275, 8, 3.6, -2.2, C.ivory, C.goldLight, C.goldDeep, true);
  drawLeaf(ctx, 281, 275, 8, 3.6, -0.94, C.ivory, C.goldLight, C.goldDeep, true);
  fillRound(ctx, 297, 272, 42, 2.6, 1.3, rgba(C.goldDeep, 0.46));
  fillRound(ctx, 297, 278, 29, 2.2, 1.1, rgba(C.ivory, 0.56));

  const mainDoor = (): void => {
    ctx.beginPath();
    ctx.moveTo(263, 407);
    ctx.lineTo(263, 351);
    ctx.quadraticCurveTo(263, 315, 306, 303);
    ctx.quadraticCurveTo(348, 315, 348, 351);
    ctx.lineTo(348, 407);
    ctx.closePath();
  };
  softGlow(ctx, 306, 359, 61, 59, C.goldLight, 0.17);
  mainDoor();
  ctx.save();
  ctx.fillStyle = linear(ctx, 263, 304, 348, 407, [[0, '#fff4d6'], [0.24, '#e7c397'], [0.54, '#b4836c'], [0.82, '#70646d'], [1, '#4a5067']]);
  ctx.fill();
  softStroke(ctx, C.woodDeep, 0.56, 2);
  ctx.stroke();
  ctx.restore();
  const doorPanel = (): void => {
    ctx.beginPath();
    ctx.moveTo(274, 405);
    ctx.lineTo(274, 354);
    ctx.quadraticCurveTo(275, 327, 306, 318);
    ctx.quadraticCurveTo(337, 327, 337, 354);
    ctx.lineTo(337, 405);
    ctx.closePath();
  };
  doorPanel();
  ctx.save();
  ctx.fillStyle = linear(ctx, 274, 319, 337, 406, [[0, '#8cc3c1'], [0.3, '#5797a0'], [0.66, '#386f83'], [1, '#2c4e68']]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 330, 392, 37, 48, C.blueDeep, 0.46);
  fillPoly(ctx, [[278, 353], [289, 327], [297, 323], [286, 402], [277, 402]], rgba(C.ivory, 0.22));
  ctx.restore();
  doorPanel();
  ctx.save();
  softStroke(ctx, '#263f5a', 0.56, 1.9);
  ctx.stroke();
  ctx.restore();
  fillRound(ctx, 304.3, 319, 3.4, 86, 1.7, linear(ctx, 304, 319, 308, 405, [[0, C.goldLight], [0.43, C.gold], [0.78, C.goldDeep], [1, '#61515a']]));
  [350, 379].forEach((y) => {
    fillRound(ctx, 276, y, 61, 2.7, 1.3, linear(ctx, 276, y, 337, y + 3, [[0, C.goldLight], [0.48, C.goldDeep], [1, '#59515d']]));
  });
  oval(ctx, 315, 366, 4, 6.6, radial(ctx, 313.8, 364, 0.3, 7, [[0, C.ivory], [0.38, C.goldLight], [0.76, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0, 0.4);
  oval(ctx, 296, 366, 4, 6.6, radial(ctx, 294.8, 364, 0.3, 7, [[0, C.ivory], [0.38, C.goldLight], [0.76, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0, 0.4);
  oval(ctx, 306, 323, 7.8, 7.8, radial(ctx, 303.8, 320.6, 0.4, 9, [[0, C.ivory], [0.35, C.goldLight], [0.72, C.gold], [1, C.goldDeep]]), C.goldDeep, 1.1, 0, 0.42);
  drawSparkle(ctx, 306, 323, 5, C.ivory, 0.86);

  const sideWindow = (x: number, seed: number): void => {
    const windowPath = (): void => {
      ctx.beginPath();
      ctx.moveTo(x, 354);
      ctx.lineTo(x, 298);
      ctx.quadraticCurveTo(x + 2, 272, x + 23, 266);
      ctx.quadraticCurveTo(x + 44, 272, x + 46, 298);
      ctx.lineTo(x + 46, 354);
      ctx.closePath();
    };
    softGlow(ctx, x + 23, 310, 35, 43, C.goldLight, 0.17);
    windowPath();
    ctx.save();
    ctx.fillStyle = radial(ctx, x + 19, 300, 2, 47, [[0, '#fffef0'], [0.3, C.goldLight], [0.62, C.gold], [0.86, '#dc9866'], [1, '#a16a5e']]);
    ctx.fill();
    ctx.clip();
    fillBlob(ctx, x + 4, 305, 9, 35, seed, rgba(C.blueDeep, 0.32), 7, 0.14);
    fillBlob(ctx, x + 42, 305, 9, 35, seed + 7, rgba(C.blueDeep, 0.3), 7, 0.14);
    fillPoly(ctx, [[x + 9, 286], [x + 17, 275], [x + 22, 275], [x + 14, 339], [x + 9, 339]], rgba(C.ivory, 0.23));
    ctx.restore();
    windowPath();
    ctx.save();
    softStroke(ctx, C.woodDeep, 0.54, 1.9);
    ctx.stroke();
    ctx.restore();
    fillRound(ctx, x + 21.6, 268, 2.8, 86, 1.4, linear(ctx, x + 21, 268, x + 25, 354, [[0, C.goldLight], [0.45, C.gold], [1, C.woodDeep]]));
    fillRound(ctx, x, 312, 46, 2.8, 1.4, linear(ctx, x, 312, x + 46, 316, [[0, C.goldLight], [0.45, C.gold], [1, C.woodDeep]]));
    fillRound(ctx, x - 6, 352, 58, 8, 3.6, linear(ctx, x - 6, 352, x + 52, 360, [[0, C.ivory], [0.4, C.sandLight], [0.74, C.sand], [1, C.terracotta]]), C.woodDeep, 1.1, 0.42);
  };
  sideWindow(200, 0x82a0);
  sideWindow(381, 0x82b0);

  drawIvyVine(ctx, [[117, 396], [110, 364], [122, 332], [114, 296], [125, 257], [123, 226]], 0x82c0, 1.08, 2);
  drawIvyVine(ctx, [[185, 395], [194, 370], [188, 342], [199, 318]], 0x82d0, 0.9, 1);
  drawIvyVine(ctx, [[563, 245], [568, 270], [559, 300], [565, 325]], 0x82e0, 0.95, 2);
  drawIvyVine(ctx, [[417, 251], [407, 277], [415, 303], [406, 326]], 0x82f0, 0.9, 1);
  drawFlowerBed(ctx, 71, 409, 105, 23, 0x8300, [C.coralLight, C.goldLight, C.blush], ['#f6dfbd', '#e6a785', '#cc7563', '#8b555d'], 7);
  drawFlowerBed(ctx, 82, 389, 29, 17, 0x8310, [C.goldLight, C.ivory], ['#b9ccc3', '#94afb0', '#6f8d9e', '#455b72'], 3);
  drawPotPlant(ctx, 411, 405, 37, 0x8320, [C.coralLight, C.goldLight, C.blush]);
  drawStoneSteps(ctx, 306, 428, 122, 3, '#f6ead0', '#c6b8a6', '#666b7f');
  for (let index = 0; index < 6; index += 1) {
    drawLeaf(ctx, 138 + index * 9, 414, 18, 5.4, -1.25 + index * 0.23, '#ddebb7', '#7eb390', '#407778', true);
  }
  for (let index = 0; index < 5; index += 1) {
    drawLeaf(ctx, 493 + index * 10, 415, 18, 5.3, -1.86 + index * 0.24, '#d6e7b3', '#75aa8c', '#3c7276', true);
  }
  drawSparkle(ctx, 56, 72, 4.2, C.goldLight, 0.58);
  drawSparkle(ctx, 556, 169, 4.5, C.skyLight, 0.56);
  drawBlossom(ctx, 567, 375, 6.2, C.ivory, C.blush, C.gold, 0x8330, 5);
}

function drawCenterBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = height - 19;
  drawBuildingShadow(ctx, cx + 3, baseY, 530);
  softGlow(ctx, 95, 74, 205, 154, C.goldLight, 0.13);
  softGlow(ctx, 300, 186, 242, 118, C.skyLight, 0.09);

  const clockTowerBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(264, 170);
    ctx.lineTo(268, 69);
    ctx.quadraticCurveTo(300, 57, 332, 69);
    ctx.lineTo(336, 170);
    ctx.closePath();
  };
  ctx.save();
  clockTowerBody();
  ctx.fillStyle = linear(ctx, 260, 64, 338, 170, [
    [0, '#fff9e9'],
    [0.28, '#faedcf'],
    [0.58, '#e8d4b8'],
    [0.82, '#bfb2ad'],
    [1, '#8f91a9']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 274, 86, 34, 62, C.goldLight, 0.28);
  softGlow(ctx, 326, 146, 36, 68, C.purpleShadow, 0.34);
  drawMasonry(ctx, 266, 70, 70, 94, 9, 0x9101, C.stoneDark, 0.18);
  ctx.restore();
  strokeCurve(ctx, [[264, 170], [268, 69]], C.stoneDark, 0.4, 1.4);
  strokeCurve(ctx, [[336, 170], [332, 69]], C.stoneDark, 0.48, 1.4);

  const towerCap = (): void => {
    ctx.beginPath();
    ctx.moveTo(249, 83);
    ctx.quadraticCurveTo(265, 61, 281, 48);
    ctx.quadraticCurveTo(300, 39, 319, 48);
    ctx.quadraticCurveTo(335, 61, 351, 83);
    ctx.closePath();
  };
  drawTileRoof(ctx, towerCap, 248, 41, 104, 44, 4, 7, 0x9102, ['#ffe0c3', '#f9b692', '#ee9275', '#d87563', '#a85254']);
  fillRound(ctx, 246, 80, 108, 7, 3.5, linear(ctx, 246, 80, 354, 87, [
    [0, C.ivory],
    [0.34, C.coralLight],
    [0.72, C.coral],
    [1, C.coralDeep]
  ]), C.coralDeep, 1.2, 0.44);
  fillRound(ctx, 300, 25, 4.6, 22, 2.3, linear(ctx, 297, 25, 304, 47, [
    [0, C.ivory],
    [0.36, C.goldLight],
    [0.72, C.gold],
    [1, C.goldDeep]
  ]), C.goldDeep, 0.9, 0.4);
  oval(ctx, 300, 25, 6.4, 6.4, radial(ctx, 298, 23, 0.5, 8, [
    [0, C.ivory],
    [0.38, C.goldLight],
    [0.78, C.gold],
    [1, C.goldDeep]
  ]), C.goldDeep, 1, 0, 0.42);
  strokeCurve(ctx, [[255, 84], [282, 66], [300, 43], [318, 66], [345, 84]], C.cream, 0.46, 1.2);

  const louverWindow = (x: number): void => {
    const shape = (): void => {
      ctx.beginPath();
      ctx.moveTo(x - 7, 91);
      ctx.lineTo(x - 7, 77);
      ctx.quadraticCurveTo(x, 69, x + 7, 77);
      ctx.lineTo(x + 7, 91);
      ctx.closePath();
    };
    ctx.save();
    shape();
    ctx.fillStyle = linear(ctx, x - 7, 70, x + 7, 92, [
      [0, '#ffe5a4'],
      [0.46, '#d9916e'],
      [1, '#76536a']
    ]);
    ctx.fill();
    ctx.clip();
    for (let index = 0; index < 3; index += 1) {
      strokeCurve(ctx, [[x - 8, 79 + index * 4], [x, 78 + index * 4], [x + 8, 79 + index * 4]], C.woodDeep, 0.48, 1.3);
    }
    ctx.restore();
    ctx.save();
    shape();
    softStroke(ctx, C.woodDeep, 0.5, 1.5);
    ctx.stroke();
    ctx.restore();
  };
  louverWindow(286);
  louverWindow(314);

  oval(ctx, 300, 119, 28, 28, radial(ctx, 294, 112, 2, 31, [
    [0, '#fff5c8'],
    [0.5, C.gold],
    [0.82, C.goldDeep],
    [1, C.woodDeep]
  ]), C.goldDeep, 1.4, 0, 0.48);
  oval(ctx, 300, 119, 23.5, 23.5, radial(ctx, 294, 112, 1, 27, [
    [0, C.ivory],
    [0.42, '#fff6df'],
    [0.8, C.sandLight],
    [1, C.sand]
  ]), C.woodDeep, 1.05, 0, 0.38);
  ctx.save();
  ctx.translate(300, 119);
  for (let index = 0; index < 12; index += 1) {
    ctx.save();
    ctx.rotate((index / 12) * TAU);
    const major = index % 3 === 0;
    softStroke(ctx, C.woodDeep, major ? 0.56 : 0.34, major ? 1.8 : 1.05);
    ctx.beginPath();
    ctx.moveTo(0, -21.5);
    ctx.lineTo(0, -18.5 + (major ? 0 : 2.4));
    ctx.stroke();
    ctx.restore();
  }
  strokeCurve(ctx, [[0, 0], [5.5, -9], [11, -12]], C.goldDeep, 0.7, 1.9);
  strokeCurve(ctx, [[0, 0], [-7.5, 4.5], [-9, 11]], C.blueDeep, 0.7, 2);
  oval(ctx, 0, 0, 2.8, 2.8, radial(ctx, -0.8, -0.8, 0.2, 3.2, [[0, C.ivory], [0.5, C.goldLight], [1, C.goldDeep]]));
  ctx.restore();
  drawSparkle(ctx, 270, 102, 3.2, C.skyLight, 0.6);

  const plinth = (): void => {
    ctx.beginPath();
    ctx.moveTo(61, 394);
    ctx.lineTo(539, 394);
    ctx.lineTo(545, 411);
    ctx.quadraticCurveTo(300, 418, 55, 411);
    ctx.closePath();
  };
  ctx.save();
  plinth();
  ctx.fillStyle = linear(ctx, 58, 393, 544, 414, [
    [0, '#fff5df'],
    [0.26, '#ebd9bf'],
    [0.58, '#c8b6ad'],
    [0.82, '#858b9f'],
    [1, '#5e687e']
  ]);
  ctx.fill();
  ctx.clip();
  drawMasonry(ctx, 58, 395, 488, 18, 2, 0x9103, C.stoneDark, 0.26);
  softGlow(ctx, 520, 412, 88, 24, C.purpleShadow, 0.3);
  ctx.restore();
  strokeCurve(ctx, [[63, 397], [300, 395.6], [537, 397]], C.cream, 0.5, 1.25);

  const drawSideWing = (side: -1 | 1): void => {
    const x = side < 0 ? 68 : 532;
    const inner = side < 0 ? 238 : 362;
    const wing = (): void => {
      ctx.beginPath();
      ctx.moveTo(x + (side < 0 ? 5 : -5), 303);
      ctx.quadraticCurveTo(x + (side < 0 ? 0 : 0), 276, x + (side < 0 ? 43 : -43), 272);
      ctx.lineTo(inner, 273);
      ctx.lineTo(inner + (side < 0 ? 3 : -3), 404);
      ctx.quadraticCurveTo((x + inner) / 2, 411, x + (side < 0 ? 1 : -1), 405);
      ctx.closePath();
    };
    ctx.save();
    wing();
    ctx.fillStyle = linear(ctx, side < 0 ? 64 : 362, 272, side < 0 ? 240 : 538, 410, [
      [0, side < 0 ? '#fff9e9' : '#f7ead0'],
      [0.28, side < 0 ? '#f8ecd2' : '#ecd9bd'],
      [0.6, '#d9c4ae'],
      [0.84, '#a8a0ac'],
      [1, '#74768e']
    ]);
    ctx.fill();
    ctx.clip();
    softGlow(ctx, side < 0 ? 112 : 492, 306, 84, 76, C.goldLight, side < 0 ? 0.28 : 0.12);
    softGlow(ctx, side < 0 ? 234 : 374, 384, 96, 98, C.purpleShadow, side < 0 ? 0.26 : 0.38);
    const random = mulberry32(side < 0 ? 0x9130 : 0x9131);
    for (let index = 0; index < 17; index += 1) {
      oval(ctx, x + 16 + random() * 148, 283 + random() * 108, 8 + random() * 16, 4 + random() * 7, rgba(index % 2 === 0 ? C.ivory : C.sandLight, 0.14), '', 0, random() * 0.8);
    }
    ctx.restore();

    const roofShape = (): void => {
      ctx.beginPath();
      ctx.moveTo(x - 11, 294);
      ctx.quadraticCurveTo(x + 3, 257, x + (side < 0 ? 76 : -76), 249);
      ctx.quadraticCurveTo((x + inner) / 2 + (side < 0 ? 24 : -24), 243, inner + (side < 0 ? 1 : -1), 269);
      ctx.lineTo(inner + (side < 0 ? 3 : -3), 289);
      ctx.quadraticCurveTo((x + inner) / 2, 279, x - 3, 305);
      ctx.closePath();
    };
    drawTileRoof(ctx, roofShape, x - 12, 243, 188, 62, 4, 11, side < 0 ? 0x9132 : 0x9133, ['#ffe0c3', '#f9b692', '#ee9275', '#d87563', '#a85254']);
    strokeCurve(ctx, [[x - 8, 292], [x + 32, 261], [inner - (side < 0 ? 4 : 4), 269]], C.cream, 0.45, 1.25);
    fillRound(ctx, Math.min(x - 5, inner - 4), 288, Math.abs(inner - x) + 9, 7, 3.4, linear(ctx, x - 10, 288, inner + 10, 295, [
      [0, '#fff6e5'],
      [0.4, C.coralLight],
      [0.76, C.coral],
      [1, C.coralDeep]
    ]), C.coralDeep, 1.1, 0.42);

    const windowX = side < 0 ? 154 : 446;
    const windowShape = (): void => {
      ctx.beginPath();
      ctx.moveTo(windowX - 29, 376);
      ctx.lineTo(windowX - 29, 327);
      ctx.quadraticCurveTo(windowX - 29, 303, windowX, 301);
      ctx.quadraticCurveTo(windowX + 29, 303, windowX + 29, 327);
      ctx.lineTo(windowX + 29, 376);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(3, 4);
    windowShape();
    ctx.fillStyle = rgba(C.blueDeep, 0.2);
    ctx.fill();
    ctx.restore();
    fillRound(ctx, windowX - 36, 330, 14, 47, 5, linear(ctx, windowX - 36, 330, windowX - 22, 377, [
      [0, '#b8e0d2'],
      [0.45, '#6eaead'],
      [1, '#3a717e']
    ]), C.shadow, 1, 0.38);
    fillRound(ctx, windowX + 22, 330, 14, 47, 5, linear(ctx, windowX + 22, 330, windowX + 36, 377, [
      [0, '#9dd1c7'],
      [0.45, '#5b9da4'],
      [1, '#315e72']
    ]), C.shadow, 1, 0.42);
    ctx.save();
    windowShape();
    ctx.fillStyle = radial(ctx, windowX - 6, 333, 2, 58, [
      [0, '#fffef1'],
      [0.28, '#fff0b8'],
      [0.58, '#f4c66e'],
      [0.82, '#d99065'],
      [1, '#95626d']
    ]);
    ctx.fill();
    ctx.clip();
    fillBlob(ctx, windowX - 23, 340, 15, 39, side < 0 ? 0x9140 : 0x9141, linear(ctx, windowX - 38, 302, windowX - 8, 380, [[0, rgba(C.coralLight, 0.8)], [0.6, rgba(C.coral, 0.54)], [1, rgba(C.coralDeep, 0.4)]]), 7, 0.1);
    fillBlob(ctx, windowX + 23, 341, 14, 38, side < 0 ? 0x9142 : 0x9143, linear(ctx, windowX + 8, 302, windowX + 38, 380, [[0, rgba(C.coralLight, 0.74)], [0.6, rgba(C.coral, 0.5)], [1, rgba(C.coralDeep, 0.36)]]), 7, 0.1);
    softGlow(ctx, windowX, 340, 29, 34, C.ivory, 0.26);
    fillPoly(ctx, [[windowX - 25, 315], [windowX - 12, 310], [windowX - 22, 374], [windowX - 27, 370]], rgba(C.ivory, 0.25));
    ctx.restore();
    ctx.save();
    windowShape();
    softStroke(ctx, C.woodDeep, 0.52, 1.8);
    ctx.stroke();
    ctx.restore();
    fillRound(ctx, windowX - 2.2, 314, 4.4, 63, 2.2, linear(ctx, windowX - 2, 314, windowX + 3, 377, [[0, C.ivory], [0.38, C.goldLight], [0.72, C.gold], [1, C.woodDeep]]));
    fillRound(ctx, windowX - 29, 340, 58, 4.2, 2.1, linear(ctx, windowX - 29, 340, windowX + 29, 345, [[0, C.ivory], [0.4, C.goldLight], [0.72, C.gold], [1, C.woodDeep]]));
    fillRound(ctx, windowX - 36, 374, 72, 8, 3.8, linear(ctx, windowX - 36, 374, windowX + 36, 382, [[0, C.ivory], [0.38, C.sandLight], [0.72, C.sand], [1, C.terracotta]]), C.woodDeep, 1.1, 0.42);
    strokeCurve(ctx, [[windowX - 31, 376], [windowX, 375.4], [windowX + 31, 376]], C.cream, 0.5, 1.15);
  };
  drawSideWing(-1);
  drawSideWing(1);

  const rotunda = (): void => {
    ctx.beginPath();
    ctx.moveTo(202, 405);
    ctx.lineTo(202, 221);
    ctx.quadraticCurveTo(202, 193, 234, 190);
    ctx.lineTo(366, 190);
    ctx.quadraticCurveTo(398, 193, 398, 221);
    ctx.lineTo(398, 405);
    ctx.closePath();
  };
  ctx.save();
  rotunda();
  ctx.fillStyle = linear(ctx, 198, 190, 404, 407, [
    [0, '#fffbed'],
    [0.24, '#fbf0d6'],
    [0.51, '#ead8bb'],
    [0.76, '#c9bbb0'],
    [1, '#8e90a6']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 231, 252, 102, 92, C.goldLight, 0.34);
  softGlow(ctx, 376, 367, 107, 138, C.purpleShadow, 0.32);
  const plaster = mulberry32(0x9148);
  for (let index = 0; index < 24; index += 1) {
    oval(ctx, 205 + plaster() * 190, 204 + plaster() * 194, 7 + plaster() * 17, 3.5 + plaster() * 7, rgba(index % 3 === 0 ? C.ivory : index % 3 === 1 ? C.sandLight : C.stone, 0.13), '', 0, plaster() * 0.85);
  }
  for (let index = 0; index < 4; index += 1) {
    const x = 230 + index * 47;
    strokeCurve(ctx, [[x, 205], [x + 2, 280], [x - 1, 392]], C.cream, 0.28, 1.1);
  }
  strokeCurve(ctx, [[212, 264], [219, 314], [214, 386]], C.goldLight, 0.3, 1.2);
  strokeCurve(ctx, [[389, 266], [381, 332], [388, 392]], C.purpleShadow, 0.22, 1.4);
  ctx.restore();
  for (const px of [209, 372]) {
    fillRound(ctx, px, 221, 19, 177, 8, linear(ctx, px, 222, px + 19, 398, [
      [0, '#fff9e9'],
      [0.34, '#f0dfc3'],
      [0.72, '#cbb8aa'],
      [1, '#898b9f']
    ]), C.stoneDark, 1.2, 0.36);
    strokeCurve(ctx, [[px + 6, 230], [px + 5, 300], [px + 7, 387]], C.ivory, 0.46, 1.15);
    strokeCurve(ctx, [[px + 13, 230], [px + 14, 300], [px + 12, 387]], C.purpleShadow, 0.18, 1.1);
    fillRound(ctx, px - 4, 216, 27, 9, 3.5, linear(ctx, px - 4, 216, px + 23, 225, [[0, C.ivory], [0.35, C.coralLight], [0.72, C.coral], [1, C.coralDeep]]), C.coralDeep, 0.9, 0.38);
    fillRound(ctx, px - 4, 393, 27, 9, 3.5, linear(ctx, px - 4, 393, px + 23, 402, [[0, C.ivory], [0.35, C.sandLight], [0.72, C.sand], [1, C.terracotta]]), C.woodDeep, 0.9, 0.38);
  }

  const mainRoof = (): void => {
    ctx.beginPath();
    ctx.moveTo(145, 206);
    ctx.quadraticCurveTo(171, 177, 224, 159);
    ctx.quadraticCurveTo(263, 148, 300, 148);
    ctx.quadraticCurveTo(337, 148, 376, 159);
    ctx.quadraticCurveTo(429, 177, 455, 206);
    ctx.quadraticCurveTo(300, 220, 145, 206);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(3, 4);
  mainRoof();
  ctx.fillStyle = rgba(C.blueDeep, 0.2);
  ctx.fill();
  ctx.restore();
  drawTileRoof(ctx, mainRoof, 142, 145, 316, 76, 5, 17, 0x9150, ['#ffe3c7', '#f8b692', '#ec8f73', '#d67362', '#a85154']);
  const mainEave = (): void => {
    ctx.beginPath();
    ctx.moveTo(143, 202);
    ctx.quadraticCurveTo(300, 216, 457, 202);
    ctx.lineTo(451, 216);
    ctx.quadraticCurveTo(300, 229, 149, 216);
    ctx.closePath();
  };
  fillPoly(ctx, [[143, 202], [207, 211], [207, 220], [149, 216]], linear(ctx, 143, 202, 207, 221, [
    [0, '#fff7e7'],
    [0.4, '#f4c6a5'],
    [0.76, '#d67e68'],
    [1, '#a15659']
  ]));
  fillPoly(ctx, [[393, 211], [457, 202], [451, 216], [393, 220]], linear(ctx, 393, 203, 457, 222, [
    [0, '#f2b493'],
    [0.38, '#df8770'],
    [0.73, '#b65d59'],
    [1, '#76485d']
  ]));
  fillRound(ctx, 201, 210, 198, 9.5, 4.7, linear(ctx, 201, 209, 399, 220, [
    [0, '#fff6e4'],
    [0.32, '#f2c4a2'],
    [0.68, '#dc8068'],
    [0.88, '#bb5e59'],
    [1, '#89505b']
  ]), C.coralDeep, 1.1, 0.42);
  strokeCurve(ctx, [[147, 204], [300, 218], [453, 204]], C.cream, 0.58, 1.4);
  strokeCurve(ctx, [[155, 210], [300, 224], [445, 210]], C.purpleShadow, 0.28, 1.3);
  for (const sx of [163, 437]) {
    drawSparkle(ctx, sx, 207, 3.6, C.goldLight, 0.7);
  }

  oval(ctx, 300, 227, 27, 27, linear(ctx, 272, 200, 328, 254, [
    [0, '#fff5d4'],
    [0.3, C.goldLight],
    [0.64, C.gold],
    [0.86, C.goldDeep],
    [1, '#8e654d']
  ]), C.woodDeep, 1.45, 0, 0.48);
  oval(ctx, 300, 227, 22, 22, radial(ctx, 293, 219, 1, 27, [
    [0, C.ivory],
    [0.4, '#fff5dc'],
    [0.76, C.sandLight],
    [1, C.sand]
  ]), C.woodDeep, 1.05, 0, 0.38);
  const heartMark = (tx: number, ty: number, scale: number): void => {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-4, 6, -13, 1, -11, -6);
    ctx.bezierCurveTo(-9, -12, -2, -11, 0, -6);
    ctx.bezierCurveTo(2, -11, 9, -12, 11, -6);
    ctx.bezierCurveTo(13, 1, 4, 6, 0, 10);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, -10, -10, 10, 11, [
      [0, '#ffc4a1'],
      [0.34, C.coral],
      [0.76, C.coralDeep],
      [1, '#7e4d61']
    ]);
    ctx.fill();
    ctx.save();
    softStroke(ctx, C.coralDeep, 0.48, 1.15);
    ctx.stroke();
    ctx.restore();
    fillRound(ctx, -1.7, -7, 3.4, 13, 1.7, linear(ctx, -2, -7, 2, 6, [[0, C.ivory], [0.55, C.cream], [1, C.sandLight]]));
    fillRound(ctx, -6.7, -2, 13.4, 3.4, 1.7, linear(ctx, -7, -2, 7, 2, [[0, C.ivory], [0.55, C.cream], [1, C.sandLight]]));
    ctx.restore();
  };
  heartMark(300, 227, 0.92);
  for (let index = 0; index < 8; index += 1) {
    const angle = index * (TAU / 8);
    oval(ctx, 300 + Math.cos(angle) * 24.4, 227 + Math.sin(angle) * 24.4, 1.4, 1.4, C.ivory);
  }

  const portalOuter = (): void => {
    ctx.beginPath();
    ctx.moveTo(226, 405);
    ctx.lineTo(226, 286);
    ctx.bezierCurveTo(226, 260, 251, 248, 300, 248);
    ctx.bezierCurveTo(349, 248, 374, 260, 374, 286);
    ctx.lineTo(374, 405);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 5);
  portalOuter();
  ctx.fillStyle = rgba(C.blueDeep, 0.22);
  ctx.fill();
  ctx.restore();
  const portalInner = (): void => {
    ctx.beginPath();
    ctx.moveTo(237, 404);
    ctx.lineTo(237, 288);
    ctx.bezierCurveTo(237, 268, 259, 259, 300, 259);
    ctx.bezierCurveTo(341, 259, 363, 268, 363, 288);
    ctx.lineTo(363, 404);
    ctx.closePath();
  };
  ctx.save();
  portalOuter();
  ctx.fillStyle = linear(ctx, 224, 248, 378, 406, [
    [0, '#fff9e8'],
    [0.28, '#f8deb9'],
    [0.55, '#e5a886'],
    [0.78, '#bf6d62'],
    [1, '#754c60']
  ]);
  ctx.fill();
  ctx.clip();
  for (let index = 0; index < 7; index += 1) {
    const angle = Math.PI + (index / 6) * Math.PI;
    const wx = 300 + Math.cos(angle) * 58;
    const wy = 294 + Math.sin(angle) * 46;
    strokeCurve(ctx, [[wx, wy], [300 + Math.cos(angle) * 46, 294 + Math.sin(angle) * 37]], C.coralDeep, 0.34, 1.15);
  }
  softGlow(ctx, 253, 282, 44, 46, C.goldLight, 0.34);
  softGlow(ctx, 371, 361, 57, 78, C.purpleShadow, 0.3);
  ctx.restore();
  oval(ctx, 300, 253, 10, 7.5, linear(ctx, 288, 246, 312, 260, [[0, C.ivory], [0.36, C.goldLight], [0.68, C.gold], [1, C.goldDeep]]), C.goldDeep, 1.05, 0, 0.44);

  softGlow(ctx, 300, 334, 110, 106, C.goldLight, 0.24);
  ctx.save();
  portalInner();
  ctx.fillStyle = radial(ctx, 288, 332, 2, 94, [
    [0, '#fffef2'],
    [0.23, '#fff5ca'],
    [0.48, '#f7d48a'],
    [0.7, '#c5c6b3'],
    [0.88, '#7fb3bc'],
    [1, '#3a667a']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 285, 310, 60, 50, C.ivory, 0.42);
  fillPoly(ctx, [[237, 313], [363, 266], [363, 304], [237, 354]], rgba(C.ivory, 0.16));
  fillPoly(ctx, [[237, 380], [363, 330], [363, 348], [237, 399]], rgba(C.skyLight, 0.15));
  fillRound(ctx, 238, 363, 124, 41, 4, linear(ctx, 238, 363, 362, 404, [
    [0, rgba('#f2b67d', 0.86)],
    [0.44, rgba('#cc8f69', 0.76)],
    [1, rgba('#7f5865', 0.88)]
  ]));
  softGlow(ctx, 275, 344, 29, 40, C.coralLight, 0.4);
  fillBlob(ctx, 271, 362, 18, 30, 0x9160, linear(ctx, 252, 330, 291, 397, [[0, '#dceeb8'], [0.45, '#79b58f'], [1, '#3a7074']]), 8, 0.13);
  for (let index = 0; index < 5; index += 1) {
    drawLeaf(ctx, 270 + (index - 2) * 4, 354, 22 + (index % 2) * 5, 6.5, -2.3 + index * 0.6, '#e7efbd', '#82b790', '#3b7378', true);
  }
  oval(ctx, 252, 283, 9, 7, radial(ctx, 250, 281, 0.4, 10, [[0, C.ivory], [0.5, C.goldLight], [1, rgba(C.gold, 0.2)]]));
  strokeCurve(ctx, [[252, 274], [252, 252], [252, 254]], C.goldDeep, 0.58, 1.45);
  oval(ctx, 342, 281, 8, 6.5, radial(ctx, 340, 279, 0.4, 9, [[0, C.ivory], [0.5, C.goldLight], [1, rgba(C.gold, 0.2)]]));
  strokeCurve(ctx, [[342, 273], [342, 253], [342, 255]], C.goldDeep, 0.58, 1.45);
  ctx.restore();
  ctx.save();
  portalInner();
  softStroke(ctx, C.woodDeep, 0.56, 2);
  ctx.stroke();
  ctx.restore();
  for (const mx of [237, 279, 300, 321, 363]) {
    const mw = mx === 300 ? 4.2 : mx === 279 || mx === 321 ? 2.6 : 3.8;
    fillRound(ctx, mx - mw / 2, 268, mw, 136, mw / 2, linear(ctx, mx - 2, 268, mx + 2, 404, [
      [0, C.ivory],
      [0.35, C.goldLight],
      [0.68, C.gold],
      [1, C.woodDeep]
    ]), C.woodDeep, 0.8, 0.35);
  }
  fillRound(ctx, 237, 327, 126, 5, 2.5, linear(ctx, 237, 327, 363, 332, [[0, C.ivory], [0.38, C.goldLight], [0.72, C.gold], [1, C.goldDeep]]), C.woodDeep, 0.9, 0.38);
  fillRound(ctx, 237, 289, 126, 3.2, 1.6, linear(ctx, 237, 289, 363, 293, [[0, C.goldLight], [0.5, C.gold], [1, C.goldDeep]]), C.woodDeep, 0.8, 0.3);
  for (const hx of [294, 306]) {
    fillRound(ctx, hx - 1.8, 342, 3.6, 22, 1.8, linear(ctx, hx - 2, 342, hx + 2, 364, [[0, C.ivory], [0.45, C.goldLight], [1, C.goldDeep]]), C.woodDeep, 0.8, 0.42);
    oval(ctx, hx, 343, 3.2, 3.2, radial(ctx, hx - 0.8, 341.8, 0.3, 4, [[0, C.ivory], [0.55, C.goldLight], [1, C.goldDeep]]));
  }

  fillRound(ctx, 62, 397, 476, 13, 5.6, linear(ctx, 62, 397, 538, 411, [
    [0, '#fff8e8'],
    [0.24, '#ead9be'],
    [0.54, '#c7b8ab'],
    [0.8, '#858b9f'],
    [1, '#59657d']
  ]), C.stoneDark, 1.2, 0.4);
  drawMasonry(ctx, 68, 399, 465, 10, 1, 0x9168, C.stoneDark, 0.24);
  strokeCurve(ctx, [[68, 399], [300, 398.2], [532, 399]], C.cream, 0.55, 1.25);
  drawStoneSteps(ctx, 300, 428, 160, 3, '#fbf0d8', '#cbbba5', '#64677d');
  softGlow(ctx, 302, 428, 102, 10, C.blueDeep, 0.24);

  const drawDove = (x: number, y: number, scale: number, flying: boolean, flip = 1): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * flip, scale);
    if (flying) {
      fillPoly(ctx, [[-2, 3], [-21, -16], [-14, -23], [-4, -7], [5, -26], [13, -24], [8, -5], [24, -15], [27, -7], [9, 7]], linear(ctx, -22, -25, 25, 10, [
        [0, C.ivory],
        [0.42, C.cream],
        [0.8, C.blueLight],
        [1, C.stoneMid]
      ]), C.stoneDark, 1, 0.34);
      for (let index = 0; index < 3; index += 1) {
        strokeCurve(ctx, [[4, -24 + index * 3], [8 + index * 2, -11 + index * 2], [15 + index * 3, -7 + index * 2]], C.stoneMid, 0.42, 1);
      }
    } else {
      fillPoly(ctx, [[0, 1], [-14, 16], [-18, 22], [-8, 19], [-2, 24], [2, 15]], linear(ctx, -17, 1, 11, 23, [[0, C.ivory], [0.55, C.cream], [1, C.blueLight]]), C.stoneDark, 1, 0.32);
      fillBlob(ctx, 0, 4, 16, 10.5, 0x916c, linear(ctx, -16, -8, 15, 15, [[0, C.ivory], [0.44, C.cream], [0.8, C.sandLight], [1, C.blueLight]]), 8, 0.04, C.stoneDark, 1, 0.32);
      strokeCurve(ctx, [[-5, 1], [2, 8], [10, 9]], C.blueLight, 0.52, 1.2);
    }
    oval(ctx, flying ? 10 : 14, flying ? 0 : -4, 5.4, 4.8, radial(ctx, flying ? 8 : 12, flying ? -2 : -6, 0.4, 7, [[0, C.ivory], [0.58, C.cream], [1, C.blueLight]]), C.stoneDark, 0.9, 0, 0.32);
    fillPoly(ctx, [[flying ? 15 : 19, flying ? -1 : -4], [flying ? 22 : 26, flying ? 1 : -2], [flying ? 15 : 19, flying ? 2 : -1]], C.gold);
    oval(ctx, flying ? 11 : 15, flying ? -1.5 : -5.2, 1.1, 1.1, C.blueDeep);
    oval(ctx, flying ? 10.5 : 14.4, flying ? -2 : -5.8, 0.4, 0.4, C.ivory);
    ctx.restore();
  };
  softGlow(ctx, 103, 69, 46, 28, C.ivory, 0.2);
  drawDove(103, 66, 0.86, true, 1);
  drawLeaf(ctx, 104, 66, 14, 4.4, -0.52, '#e6efbc', '#85b991', '#3e7778', true);
  drawDove(498, 69, 0.75, true, -1);
  drawDove(117, 246, 0.6, false, 1);
  drawDove(493, 270, 0.56, false, -1);

  drawFlowerBed(ctx, 82, 411, 106, 22, 0x9170, [C.coralLight, C.blush, C.goldLight, C.rose], ['#f8e6c8', '#ebc09e', '#d47d68', '#8f5961'], 7);
  drawFlowerBed(ctx, 412, 411, 107, 22, 0x9171, [C.ivory, C.goldLight, C.skyLight, C.blush], ['#f4e4cb', '#e4b794', '#cb7968', '#87545f'], 7);
  drawPotPlant(ctx, 60, 411, 38, 0x9172, [C.goldLight, C.coralLight, C.blush]);
  drawPotPlant(ctx, 541, 411, 38, 0x9173, [C.ivory, C.skyLight, C.coralLight]);
  drawIvyVine(ctx, [[71, 400], [72, 371], [65, 342], [74, 311], [68, 282]], 0x9174, 0.96, 2);
  drawIvyVine(ctx, [[531, 399], [534, 370], [528, 342], [538, 314]], 0x9175, 0.92, 2);
  drawIvyVine(ctx, [[223, 397], [218, 372], [224, 348]], 0x9176, 0.78, 1);
  drawIvyVine(ctx, [[378, 397], [383, 374], [377, 349]], 0x9177, 0.76, 1);
  for (let index = 0; index < 6; index += 1) {
    drawLeaf(ctx, 80 + index * 9, 416, 18, 5.5, -1.28 + index * 0.22, '#e8f0c0', '#84b991', '#417b7a', true);
  }
  for (let index = 0; index < 6; index += 1) {
    drawLeaf(ctx, 459 + index * 9, 416, 18, 5.4, -1.9 + index * 0.22, '#e3edbb', '#7fb48f', '#3e7778', true);
  }
  drawBlossom(ctx, 59, 389, 5.8, C.ivory, C.coralLight, C.gold, 0x9178, 5);
  drawBlossom(ctx, 538, 391, 5.8, C.ivory, C.goldLight, C.goldDeep, 0x9179, 5);
  drawSparkle(ctx, 228, 118, 4, C.goldLight, 0.65);
  drawSparkle(ctx, 429, 121, 4.6, C.ivory, 0.58);
  drawSparkle(ctx, 554, 159, 3.4, C.skyLight, 0.58);
  drawSparkle(ctx, 49, 164, 3.2, C.cream, 0.54);
}

function drawMartBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = height - 19;
  drawBuildingShadow(ctx, cx + 6, baseY, 548);
  softGlow(ctx, 74, 64, 185, 144, C.goldLight, 0.15);
  softGlow(ctx, 486, 174, 150, 126, C.skyLight, 0.12);
  softGlow(ctx, 330, 102, 190, 90, C.skyLight, 0.08);

  const chimney = (): void => {
    ctx.beginPath();
    ctx.moveTo(112, 136);
    ctx.lineTo(115, 54);
    ctx.lineTo(151, 51);
    ctx.lineTo(156, 136);
    ctx.closePath();
  };
  ctx.save();
  chimney();
  ctx.fillStyle = linear(ctx, 111, 51, 157, 136, [
    [0, '#fff0d2'],
    [0.28, '#e9b496'],
    [0.61, '#cb7e6d'],
    [0.84, '#985b69'],
    [1, '#65556f']
  ]);
  ctx.fill();
  ctx.clip();
  drawMasonry(ctx, 114, 57, 40, 76, 7, 0xa101, C.coralDeep, 0.3);
  softGlow(ctx, 119, 68, 22, 36, C.goldLight, 0.34);
  softGlow(ctx, 156, 126, 28, 44, C.purpleShadow, 0.34);
  ctx.restore();
  fillRound(ctx, 109, 46, 48, 12, 4.5, linear(ctx, 109, 46, 157, 58, [
    [0, C.ivory],
    [0.34, C.sandLight],
    [0.68, C.sand],
    [1, C.terracotta]
  ]), C.woodDeep, 1.15, 0.42);
  fillRound(ctx, 115, 38, 36, 10, 3.8, linear(ctx, 115, 38, 151, 48, [
    [0, '#fff6e2'],
    [0.42, C.coralLight],
    [0.8, C.coralDeep],
    [1, '#754b5b']
  ]), C.coralDeep, 1.1, 0.42);
  oval(ctx, 133, 38, 20, 5.2, linear(ctx, 113, 33, 153, 43, [[0, C.ivory], [0.5, C.stone], [1, C.stoneDark]]), C.stoneDark, 1, 0, 0.38);
  strokeCurve(ctx, [[126, 28], [122, 20], [130, 14], [141, 9]], C.ivory, 0.32, 1.5);
  strokeCurve(ctx, [[136, 26], [142, 19], [139, 12], [147, 6]], C.cream, 0.22, 1.4);

  const upperWall = (): void => {
    ctx.beginPath();
    ctx.moveTo(89, 198);
    ctx.lineTo(90, 262);
    ctx.lineTo(512, 262);
    ctx.lineTo(513, 198);
    ctx.quadraticCurveTo(300, 181, 89, 198);
    ctx.closePath();
  };
  ctx.save();
  upperWall();
  ctx.fillStyle = linear(ctx, 84, 181, 516, 263, [
    [0, '#fff9e8'],
    [0.24, '#f9edd1'],
    [0.52, '#ead7b9'],
    [0.78, '#c6b6aa'],
    [1, '#8c8ea3']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 122, 213, 85, 60, C.goldLight, 0.31);
  softGlow(ctx, 497, 249, 100, 56, C.purpleShadow, 0.32);
  const grain = mulberry32(0xa110);
  for (let index = 0; index < 18; index += 1) {
    oval(ctx, 94 + grain() * 414, 195 + grain() * 62, 8 + grain() * 16, 3.5 + grain() * 6, rgba(index % 2 === 0 ? C.ivory : C.sandLight, 0.14), '', 0, grain() * 0.9);
  }
  ctx.restore();
  for (const bx of [87, 200, 388, 505]) {
    fillRound(ctx, bx, 195, 10, 64, 4, linear(ctx, bx, 195, bx + 10, 259, [
      [0, C.woodPale],
      [0.36, C.woodLight],
      [0.7, C.wood],
      [1, C.woodDeep]
    ]), C.woodDeep, 1, 0.4);
    strokeCurve(ctx, [[bx + 3, 201], [bx + 3.4, 226], [bx + 2.8, 254]], C.cream, 0.42, 1);
  }
  fillRound(ctx, 84, 250, 432, 11, 4, linear(ctx, 84, 250, 516, 261, [
    [0, '#fff4dd'],
    [0.34, C.woodLight],
    [0.68, C.wood],
    [1, '#614c60']
  ]), C.woodDeep, 1.15, 0.42);
  strokeCurve(ctx, [[90, 252.5], [300, 253.4], [510, 252.3]], C.cream, 0.5, 1.15);

  const mainRoof = (): void => {
    ctx.beginPath();
    ctx.moveTo(48, 184);
    ctx.quadraticCurveTo(77, 127, 178, 91);
    ctx.quadraticCurveTo(243, 69, 300, 67);
    ctx.quadraticCurveTo(354, 67, 421, 84);
    ctx.quadraticCurveTo(524, 119, 552, 181);
    ctx.quadraticCurveTo(300, 210, 48, 184);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 5);
  mainRoof();
  ctx.fillStyle = rgba(C.blueDeep, 0.22);
  ctx.fill();
  ctx.restore();
  drawTileRoof(ctx, mainRoof, 45, 63, 511, 140, 8, 22, 0xa111, ['#daf0e6', '#a6d9d1', '#77c0c0', '#509ba7', '#36798a', '#52637d']);
  strokeCurve(ctx, [[55, 182], [109, 134], [184, 97], [256, 79]], C.cream, 0.43, 1.35);
  strokeCurve(ctx, [[45, 181], [300, 206], [555, 178]], C.cream, 0.5, 1.35);
  strokeCurve(ctx, [[48, 186], [300, 213], [551, 184]], C.shadow, 0.3, 1.3);
  for (const ex of [77, 525]) {
    fillRound(ctx, ex - 8, 181, 16, 16, 5, radial(ctx, ex - 2, 186, 1, 11, [[0, C.ivory], [0.4, C.woodLight], [0.75, C.wood], [1, C.woodDeep]]), C.woodDeep, 1, 0.4);
    oval(ctx, ex, 189, 2.5, 2.5, rgba(C.blueDeep, 0.42));
  }
  fillRound(ctx, 61, 178, 478, 9, 4.5, linear(ctx, 61, 178, 539, 188, [
    [0, '#fff8e9'],
    [0.3, '#f2d5ae'],
    [0.62, '#cda57f'],
    [0.84, '#8a6e6c'],
    [1, '#5e5b72']
  ]), C.woodDeep, 1.2, 0.42);
  strokeCurve(ctx, [[68, 180.3], [300, 189.6], [532, 180.1]], C.cream, 0.54, 1.15);

  const crossGable = (): void => {
    ctx.beginPath();
    ctx.moveTo(211, 181);
    ctx.quadraticCurveTo(230, 137, 300, 106);
    ctx.quadraticCurveTo(370, 137, 389, 181);
    ctx.quadraticCurveTo(300, 191, 211, 181);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(3, 4);
  crossGable();
  ctx.fillStyle = rgba(C.blueDeep, 0.2);
  ctx.fill();
  ctx.restore();
  drawTileRoof(ctx, crossGable, 208, 102, 184, 88, 5, 10, 0xa112, ['#edf5dc', '#c8e6d1', '#99cec3', '#6fafb4', '#4d8ea0']);
  strokeCurve(ctx, [[216, 178], [242, 135], [300, 109], [358, 135], [384, 178]], C.cream, 0.42, 1.2);
  const eave = (): void => {
    ctx.beginPath();
    ctx.moveTo(207, 176);
    ctx.quadraticCurveTo(300, 190, 393, 176);
    ctx.lineTo(389, 187);
    ctx.quadraticCurveTo(300, 200, 211, 187);
    ctx.closePath();
  };
  ctx.save();
  eave();
  ctx.fillStyle = linear(ctx, 207, 176, 393, 198, [
    [0, '#fff8e9'],
    [0.32, '#f3d5ac'],
    [0.65, '#cf9d78'],
    [0.86, '#8c6c6c'],
    [1, '#5b5c75']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 222, 181, 50, 15, C.goldLight, 0.36);
  softGlow(ctx, 386, 192, 70, 19, C.purpleShadow, 0.3);
  ctx.restore();
  strokeCurve(ctx, [[213, 180], [300, 193], [387, 180]], C.ivory, 0.5, 1.3);
  fillRound(ctx, 299, 88, 3.8, 26, 1.9, linear(ctx, 296, 88, 303, 114, [[0, C.ivory], [0.35, C.goldLight], [0.7, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0.4);
  drawLeaf(ctx, 300, 92, 18, 6.2, -0.74, C.goldLight, C.gold, C.terracotta, true);
  drawLeaf(ctx, 300, 92, 18, 6.2, -2.4, C.goldLight, C.gold, C.terracotta, true);
  oval(ctx, 300, 91, 5.2, 5.2, radial(ctx, 298.4, 89.4, 0.4, 6.5, [[0, C.ivory], [0.38, C.goldLight], [0.76, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0, 0.4);

  const drawUpperWindow = (wx: number, seed: number): void => {
    const shape = (): void => {
      ctx.beginPath();
      ctx.moveTo(wx - 25, 251);
      ctx.lineTo(wx - 25, 216);
      ctx.quadraticCurveTo(wx - 25, 198, wx, 197);
      ctx.quadraticCurveTo(wx + 25, 198, wx + 25, 216);
      ctx.lineTo(wx + 25, 251);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(3, 4);
    shape();
    ctx.fillStyle = rgba(C.blueDeep, 0.18);
    ctx.fill();
    ctx.restore();
    fillRound(ctx, wx - 34, 214, 10, 38, 4.5, linear(ctx, wx - 34, 214, wx - 24, 252, [
      [0, '#c4e7d9'],
      [0.4, '#7bbab8'],
      [0.75, '#4f92a2'],
      [1, '#35687e']
    ]), C.shadow, 1, 0.38);
    fillRound(ctx, wx + 24, 214, 10, 38, 4.5, linear(ctx, wx + 24, 214, wx + 34, 252, [
      [0, '#a7d9cf'],
      [0.4, '#69aab0'],
      [0.75, '#447f95'],
      [1, '#2e5a76']
    ]), C.shadow, 1, 0.42);
    ctx.save();
    shape();
    ctx.fillStyle = radial(ctx, wx - 5, 224, 2, 50, [
      [0, '#fffef0'],
      [0.28, '#fff0b8'],
      [0.58, '#f3c46d'],
      [0.82, '#d5956a'],
      [1, '#8f6572']
    ]);
    ctx.fill();
    ctx.clip();
    softGlow(ctx, wx - 8, 222, 24, 30, C.ivory, 0.34);
    fillBlob(ctx, wx - 20, 227, 14, 32, seed, linear(ctx, wx - 35, 198, wx - 6, 252, [[0, rgba(C.coralLight, 0.82)], [0.56, rgba(C.coral, 0.58)], [1, rgba(C.coralDeep, 0.42)]]), 7, 0.1);
    fillBlob(ctx, wx + 21, 228, 13, 31, seed + 5, linear(ctx, wx + 6, 198, wx + 34, 252, [[0, rgba(C.coralLight, 0.76)], [0.56, rgba(C.coral, 0.53)], [1, rgba(C.coralDeep, 0.38)]]), 7, 0.1);
    fillPoly(ctx, [[wx - 22, 207], [wx - 10, 202], [wx - 19, 249], [wx - 24, 246]], rgba(C.ivory, 0.26));
    ctx.restore();
    ctx.save();
    shape();
    softStroke(ctx, C.woodDeep, 0.52, 1.8);
    ctx.stroke();
    ctx.restore();
    fillRound(ctx, wx - 2.1, 202, 4.2, 49, 2.1, linear(ctx, wx - 2, 202, wx + 3, 251, [[0, C.ivory], [0.38, C.goldLight], [0.72, C.gold], [1, C.woodDeep]]));
    fillRound(ctx, wx - 25, 226, 50, 4, 2, linear(ctx, wx - 25, 226, wx + 25, 230, [[0, C.ivory], [0.4, C.goldLight], [0.72, C.gold], [1, C.woodDeep]]));
    fillRound(ctx, wx - 32, 249, 64, 9, 4, linear(ctx, wx - 32, 249, wx + 32, 258, [
      [0, C.ivory],
      [0.36, C.sandLight],
      [0.7, C.woodLight],
      [1, C.woodDeep]
    ]), C.woodDeep, 1.1, 0.42);
    fillRound(ctx, wx - 27, 256, 54, 10, 4, linear(ctx, wx - 27, 256, wx + 27, 266, [
      [0, '#f6e7ca'],
      [0.38, '#e4b592'],
      [0.74, '#c47969'],
      [1, '#805364']
    ]), C.terracotta, 1, 0.4);
    for (let index = 0; index < 4; index += 1) {
      const fx = wx - 19 + index * 12.5;
      drawLeaf(ctx, fx, 257, 13, 4.5, -0.62 + index * 0.3, '#e5efbb', '#82b68f', '#3f7777', true);
      drawBlossom(ctx, fx + 2, 251 - (index % 2) * 3, 4.6 + (index % 2) * 0.6, C.ivory, index % 2 === 0 ? C.coralLight : C.goldLight, C.gold, seed + 31 + index, 5);
    }
  };
  drawUpperWindow(171, 0xa120);
  drawUpperWindow(429, 0xa130);

  const shopSign = (): void => {
    fillRound(ctx, 241, 183, 118, 46, 12, linear(ctx, 241, 183, 359, 229, [
      [0, '#e4bc8c'],
      [0.3, C.woodLight],
      [0.64, C.wood],
      [0.86, C.woodDeep],
      [1, '#57485f']
    ]), C.woodDeep, 1.5, 0.52);
    fillRound(ctx, 248, 189, 104, 33, 8, linear(ctx, 248, 189, 352, 222, [
      [0, '#fffdf3'],
      [0.34, '#fff8e5'],
      [0.7, '#f2e1c1'],
      [1, '#d1bfa8']
    ]), C.goldDeep, 1.05, 0.44);
    fillRound(ctx, 251, 192, 98, 27, 5.5, linear(ctx, 251, 192, 349, 219, [
      [0, '#fffdf5'],
      [0.55, '#fff9e8'],
      [1, '#f2e5c9']
    ]));
    for (const [sx, sy] of [[247, 189], [353, 189], [247, 223], [353, 223]] as const) {
      oval(ctx, sx, sy, 3, 3, radial(ctx, sx - 0.8, sy - 0.8, 0.2, 3.8, [[0, C.ivory], [0.48, C.goldLight], [0.85, C.goldDeep], [1, C.woodDeep]]), C.woodDeep, 0.8, 0, 0.4);
    }
    strokeCurve(ctx, [[258, 187], [300, 185.4], [342, 187]], C.cream, 0.58, 1.2);
    for (const hx of [267, 333]) {
      fillRound(ctx, hx, 175, 4, 12, 2, linear(ctx, hx, 175, hx + 4, 187, [[0, C.ivory], [0.45, C.goldLight], [1, C.goldDeep]]), C.goldDeep, 0.8, 0.4);
    }
  };
  shopSign();

  const tankX = 483;
  fillRound(ctx, 458, 132, 7, 55, 3, linear(ctx, 458, 132, 465, 187, [[0, '#c9d5c8'], [0.45, '#7e9293'], [1, '#4b596e']]), C.shadow, 1, 0.42);
  fillRound(ctx, 506, 132, 7, 51, 3, linear(ctx, 506, 132, 513, 183, [[0, '#b7cbc6'], [0.45, '#708a90'], [1, '#435369']]), C.shadow, 1, 0.42);
  strokeCurve(ctx, [[460, 167], [486, 148], [510, 170]], C.stoneDark, 0.54, 1.5);
  strokeCurve(ctx, [[510, 168], [484, 148], [460, 171]], C.stoneDark, 0.46, 1.35);
  fillRound(ctx, 452, 143, 66, 8, 4, linear(ctx, 452, 143, 518, 151, [[0, C.ivory], [0.34, C.woodLight], [0.7, C.wood], [1, C.woodDeep]]), C.woodDeep, 1, 0.42);
  const tank = (): void => {
    ctx.beginPath();
    ctx.moveTo(453, 73);
    ctx.quadraticCurveTo(452, 134, 457, 146);
    ctx.quadraticCurveTo(483, 157, 509, 146);
    ctx.quadraticCurveTo(514, 134, 513, 73);
    ctx.quadraticCurveTo(483, 64, 453, 73);
    ctx.closePath();
  };
  ctx.save();
  tank();
  ctx.fillStyle = linear(ctx, 451, 70, 516, 151, [
    [0, '#fff7df'],
    [0.18, '#c5e9e0'],
    [0.44, '#81c1c6'],
    [0.7, '#5595aa'],
    [0.88, '#4a6786'],
    [1, '#384562']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 462, 92, 24, 46, C.goldLight, 0.42);
  softGlow(ctx, 515, 132, 32, 52, C.purpleShadow, 0.4);
  for (let index = 0; index < 7; index += 1) {
    const sx = 458 + index * 8.7;
    strokeCurve(ctx, [[sx, 70], [sx - 1, 107], [sx + 0.8, 151]], C.blueDeep, 0.26, 1.15);
    strokeCurve(ctx, [[sx + 2.1, 72], [sx + 1.3, 105], [sx + 2.7, 146]], C.ivory, 0.26, 1);
  }
  softGlow(ctx, 483, 139, 36, 13, C.purpleShadow, 0.26);
  ctx.restore();
  ctx.save();
  tank();
  softStroke(ctx, C.woodDeep, 0.45, 1.4);
  ctx.stroke();
  ctx.restore();
  for (const hy of [87, 111, 136]) {
    fillRound(ctx, 451.5, hy, 63, 5.2, 2.6, linear(ctx, 451, hy, 515, hy + 5, [
      [0, '#fff1bf'],
      [0.26, C.goldLight],
      [0.56, C.gold],
      [0.82, C.amber],
      [1, C.woodDeep]
    ]), C.woodDeep, 0.9, 0.44);
    strokeCurve(ctx, [[456, hy + 1.4], [483, hy + 2.2], [510, hy + 1.2]], C.ivory, 0.5, 1);
  }
  oval(ctx, 483, 72, 31, 10, linear(ctx, 452, 63, 514, 82, [
    [0, '#fff7e2'],
    [0.32, '#bde2d8'],
    [0.68, '#6fabb3'],
    [1, '#476780']
  ]), C.woodDeep, 1.2, 0, 0.42);
  oval(ctx, 483, 72, 16, 4.5, rgba(C.blueDeep, 0.22));
  const tankCap = (): void => {
    ctx.beginPath();
    ctx.moveTo(447, 69);
    ctx.quadraticCurveTo(461, 53, 480, 43);
    ctx.lineTo(486, 43);
    ctx.quadraticCurveTo(505, 52, 519, 68);
    ctx.quadraticCurveTo(483, 78, 447, 69);
    ctx.closePath();
  };
  ctx.save();
  tankCap();
  ctx.fillStyle = linear(ctx, 446, 43, 520, 77, [
    [0, '#eaf5df'],
    [0.26, '#a8d7cf'],
    [0.56, '#69a9ac'],
    [0.82, '#447987'],
    [1, '#3e4e6b']
  ]);
  ctx.fill();
  ctx.clip();
  for (let index = 0; index < 8; index += 1) {
    strokeCurve(ctx, [[483 + (index - 3.5) * 3, 44], [483 + (index - 3.5) * 7.2, 60], [452 + index * 9.4, 73]], C.purpleShadow, 0.28, 1);
  }
  softGlow(ctx, 461, 53, 16, 17, C.goldLight, 0.4);
  ctx.restore();
  strokeCurve(ctx, [[448, 68], [483, 76], [518, 67]], C.cream, 0.52, 1.25);
  fillRound(ctx, 481, 30, 4, 19, 2, linear(ctx, 478, 30, 485, 49, [[0, C.ivory], [0.36, C.goldLight], [0.72, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0.4);
  oval(ctx, 483, 30, 5.5, 5.5, radial(ctx, 481.4, 28.5, 0.3, 6.8, [[0, C.ivory], [0.4, C.goldLight], [0.78, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0, 0.4);
  strokeCurve(ctx, [[511, 146], [520, 161], [518, 180], [524, 191]], C.goldDeep, 0.58, 1.9);
  fillRound(ctx, 518, 174, 10, 6, 2.4, linear(ctx, 518, 174, 528, 180, [[0, C.ivory], [0.45, C.goldLight], [1, C.goldDeep]]), C.goldDeep, 0.8, 0.4);
  drawSparkle(ctx, 447, 58, 3.4, C.goldLight, 0.66);

  const shopWall = (): void => {
    ctx.beginPath();
    ctx.moveTo(82, 259);
    ctx.lineTo(518, 259);
    ctx.lineTo(519, 405);
    ctx.quadraticCurveTo(300, 413, 81, 405);
    ctx.closePath();
  };
  ctx.save();
  shopWall();
  ctx.fillStyle = linear(ctx, 79, 257, 521, 409, [
    [0, '#fff8e8'],
    [0.22, '#f9ebcf'],
    [0.48, '#ecd8bc'],
    [0.73, '#cdbcb0'],
    [1, '#8f90a4']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 115, 311, 96, 98, C.goldLight, 0.29);
  softGlow(ctx, 504, 371, 115, 116, C.purpleShadow, 0.34);
  const stucco = mulberry32(0xa140);
  for (let index = 0; index < 26; index += 1) {
    oval(ctx, 87 + stucco() * 425, 266 + stucco() * 136, 9 + stucco() * 19, 4 + stucco() * 7, rgba(index % 3 === 0 ? C.ivory : index % 3 === 1 ? C.sandLight : C.stone, 0.13), '', 0, stucco() * 0.8);
  }
  ctx.restore();

  fillRound(ctx, 85, 381, 430, 27, 5, linear(ctx, 84, 381, 516, 409, [
    [0, '#f8e5c3'],
    [0.22, '#e4bd92'],
    [0.48, '#bd8c68'],
    [0.72, '#876a6e'],
    [0.9, '#5e5f78'],
    [1, '#454e68']
  ]), C.woodDeep, 1.2, 0.42);
  ctx.save();
  roundRectPath(ctx, 85, 381, 430, 27, 5);
  ctx.clip();
  softGlow(ctx, 124, 389, 74, 19, C.goldLight, 0.31);
  softGlow(ctx, 495, 405, 115, 24, C.purpleShadow, 0.38);
  for (let index = 0; index < 11; index += 1) {
    const px = 99 + index * 39.5;
    strokeCurve(ctx, [[px, 386], [px + (index % 2 === 0 ? 1 : -1), 395], [px, 407]], C.woodDeep, 0.33, 1.15);
    strokeCurve(ctx, [[px + 3.5, 386], [px + 4, 396], [px + 3.2, 406]], C.ivory, 0.29, 1);
    oval(ctx, px + 8, 400 + (index % 3) * 2.2, 9 + (index % 2) * 4, 1.6, rgba(C.woodPale, 0.2));
  }
  ctx.restore();
  fillRound(ctx, 81, 378, 438, 8, 3.8, linear(ctx, 81, 378, 519, 386, [
    [0, '#fff4dc'],
    [0.3, C.woodPale],
    [0.58, C.woodLight],
    [0.82, C.wood],
    [1, C.woodDeep]
  ]), C.woodDeep, 1.1, 0.42);
  strokeCurve(ctx, [[88, 380], [300, 379.7], [512, 380]], C.cream, 0.54, 1.2);

  for (const bx of [86, 223, 241, 359, 377, 505]) {
    fillRound(ctx, bx, 303, 11, 100, 4.5, linear(ctx, bx, 303, bx + 11, 404, [
      [0, '#fff0d5'],
      [0.25, C.woodLight],
      [0.56, C.wood],
      [0.8, '#835d5a'],
      [1, '#514b62']
    ]), C.woodDeep, 1.05, 0.42);
    strokeCurve(ctx, [[bx + 3.5, 309], [bx + 3.8, 353], [bx + 3.1, 397]], C.cream, 0.44, 1.05);
    oval(ctx, bx + 5.5, 315, 2.8, 2.8, radial(ctx, bx + 4.8, 314.2, 0.2, 3.3, [[0, C.ivory], [0.5, C.goldLight], [1, C.goldDeep]]));
  }

  const displayWindow = (x: number, seed: number, variant: number): void => {
    const w = 114;
    const top = 315;
    const h = 66;
    fillRound(ctx, x - 8, top - 8, w + 16, h + 16, 7, linear(ctx, x - 8, top - 8, x + w + 8, top + h + 8, [
      [0, '#fff3d8'],
      [0.25, C.woodLight],
      [0.55, C.wood],
      [0.78, '#86605c'],
      [1, '#514c63']
    ]), C.woodDeep, 1.55, 0.5);
    fillRound(ctx, x - 3, top - 3, w + 6, h + 6, 4.5, linear(ctx, x, top - 3, x + w, top + h + 3, [
      [0, rgba(C.woodDeep, 0.8)],
      [0.45, rgba('#6e584d', 0.68)],
      [1, rgba(C.blueDeep, 0.56)]
    ]));
    ctx.save();
    roundRectPath(ctx, x, top, w, h, 3.5);
    ctx.fillStyle = radial(ctx, x + w * 0.38, top + h * 0.42, 1, 78, [
      [0, '#fffef2'],
      [0.2, '#fff2c4'],
      [0.45, '#f7d28b'],
      [0.68, '#dba477'],
      [0.86, '#9d8c88'],
      [1, '#5a637c']
    ]);
    ctx.fill();
    ctx.clip();
    const random = mulberry32(seed);
    softGlow(ctx, x + 35, top + 19, 46, 35, C.ivory, 0.44);
    softGlow(ctx, x + w - 10, top + h - 7, 46, 40, C.purpleShadow, 0.25);
    for (let shelf = 0; shelf < 2; shelf += 1) {
      const sy = top + 25 + shelf * 25;
      fillRound(ctx, x + 2, sy, w - 4, 4.2, 1.5, linear(ctx, x, sy, x + w, sy + 4, [
        [0, '#d9b389'],
        [0.4, '#9b715a'],
        [1, '#5a4e62']
      ]));
      strokeCurve(ctx, [[x + 5, sy + 0.9], [x + w * 0.54, sy + 1.3], [x + w - 5, sy + 0.8]], C.cream, 0.46, 1);
      const count = variant === 0 ? 6 : 5;
      for (let item = 0; item < count; item += 1) {
        const ix = x + 11 + item * ((w - 24) / (count - 1)) + (random() - 0.5) * 4;
        const iw = 8 + random() * 5;
        const ih = 11 + random() * 6;
        if (variant === 0 && item % 3 === 0) {
          oval(ctx, ix, sy - ih * 0.45, iw * 0.75, ih * 0.44, radial(ctx, ix - 2, sy - ih * 0.56, 0.4, iw, [[0, '#ffe7aa'], [0.4, '#e7b26d'], [0.82, '#b8785e'], [1, '#704f61']]));
          strokeCurve(ctx, [[ix - 3, sy - ih * 0.62], [ix, sy - ih * 0.7], [ix + 3, sy - ih * 0.64]], C.ivory, 0.44, 1);
        } else {
          fillRound(ctx, ix - iw * 0.5, sy - ih, iw, ih, iw * 0.34, linear(ctx, ix - iw * 0.5, sy - ih, ix + iw * 0.5, sy, [
            [0, variant === 0 ? '#fff2c1' : '#d8f0e4'],
            [0.38, variant === 0 ? '#e9ad76' : '#79bdb6'],
            [0.74, variant === 0 ? '#be7767' : '#4b8e9e'],
            [1, '#5a5d77']
          ]), C.woodDeep, 0.8, 0.38);
          fillRound(ctx, ix - iw * 0.45, sy - ih - 2.5, iw * 0.9, 4, 1.6, linear(ctx, ix, sy - ih - 2.5, ix + iw * 0.5, sy - ih + 1.5, [[0, C.ivory], [0.6, C.gold], [1, C.woodDeep]]));
          oval(ctx, ix - iw * 0.15, sy - ih + 4, 1.2, 3.2, rgba(C.ivory, 0.46));
        }
      }
    }
    const counterY = top + 53;
    fillRound(ctx, x + 2, counterY, w - 4, 15, 2, linear(ctx, x, counterY, x + w, top + h, [
      [0, rgba('#f6deac', 0.72)],
      [0.42, rgba('#cf9d7c', 0.76)],
      [1, rgba('#725f74', 0.88)]
    ]));
    strokeCurve(ctx, [[x + 6, counterY + 1.2], [x + w * 0.52, counterY + 2.2], [x + w - 6, counterY + 1]], C.cream, 0.46, 1.1);
    fillBlob(ctx, x + w * 0.2, top + 54, 12, 9, seed + 3, linear(ctx, x + 6, top + 43, x + 34, top + 63, [[0, '#e0edb7'], [0.46, '#83b88f'], [1, '#3d7476']]), 7, 0.12);
    for (let index = 0; index < 4; index += 1) {
      drawLeaf(ctx, x + w * 0.2 + (index - 1.5) * 4, top + 52, 15, 4.8, -2.3 + index * 0.6, '#e8f0bd', '#82b68f', '#3d7477', true);
    }
    const lampX = x + w * (0.5 + ((seed % 5) - 2) * 0.08);
    strokeCurve(ctx, [[lampX, top], [lampX, top + 10]], C.goldDeep, 0.62, 1.5);
    softGlow(ctx, lampX, top + 16, 16, 15, C.goldLight, 0.54);
    oval(ctx, lampX, top + 15, 6, 7.5, radial(ctx, lampX - 1.6, top + 12.8, 0.3, 8, [[0, C.ivory], [0.36, C.goldLight], [0.76, C.gold], [1, C.goldDeep]]), C.goldDeep, 1, 0, 0.4);
    fillRound(ctx, lampX - 5.5, top + 7.5, 11, 4, 1.8, linear(ctx, lampX - 5, top + 7, lampX + 6, top + 12, [[0, C.ivory], [0.5, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.8, 0.4);
    fillPoly(ctx, [[x + 7, top + 2], [x + 26, top + 2], [x + 12, top + h - 4], [x + 4, top + h - 4]], rgba(C.ivory, 0.2));
    fillPoly(ctx, [[x + 38, top + 2], [x + 46, top + 2], [x + 30, top + h - 4], [x + 24, top + h - 4]], rgba(C.ivory, 0.13));
    fillPoly(ctx, [[x + w - 42, top + h * 0.48], [x + w - 11, top + h * 0.23], [x + w - 7, top + h * 0.48], [x + w - 31, top + h * 0.8]], rgba(C.skyLight, 0.17));
    fillRound(ctx, x, top + 37, w, 4.2, 1.8, linear(ctx, x, top + 37, x + w, top + 41, [
      [0, '#fff1d0'],
      [0.24, '#d8a87d'],
      [0.6, '#a57763'],
      [0.84, '#6e596c'],
      [1, '#4b506a']
    ]), C.woodDeep, 1, 0.42);
    ctx.restore();
    for (const mx of [x + w * 0.34, x + w * 0.67]) {
      fillRound(ctx, mx - 2.4, top, 4.8, h, 2.4, linear(ctx, mx - 2, top, mx + 3, top + h, [
        [0, '#fff0d4'],
        [0.32, C.woodLight],
        [0.64, C.wood],
        [1, '#564d63']
      ]), C.woodDeep, 0.85, 0.38);
    }
    fillRound(ctx, x - 14, top + h + 4, w + 28, 10, 4.5, linear(ctx, x - 14, top + h + 4, x + w + 14, top + h + 14, [
      [0, '#fff4dc'],
      [0.28, C.sandLight],
      [0.58, C.woodLight],
      [0.83, C.wood],
      [1, '#5c4d62']
    ]), C.woodDeep, 1.2, 0.45);
    strokeCurve(ctx, [[x - 8, top + h + 6.4], [x + w * 0.5, top + h + 5.9], [x + w + 8, top + h + 6.5]], C.cream, 0.55, 1.2);
    softGlow(ctx, x + w * 0.63, top + h + 20, w * 0.55, 10, C.purpleShadow, 0.26);
    for (const px of [x + 13, x + 98]) {
      drawPotPlant(ctx, px, top + h + 3, 21, seed + Math.round(px), px < x + 50 ? [C.coralLight, C.blush, C.goldLight] : [C.skyLight, C.ivory, C.goldLight]);
    }
  };
  displayWindow(104, 0xa150, 0);
  displayWindow(383, 0xa160, 1);
  const doorFrame = (): void => {
    ctx.beginPath();
    ctx.moveTo(251, 407);
    ctx.lineTo(251, 286);
    ctx.quadraticCurveTo(251, 263, 300, 262);
    ctx.quadraticCurveTo(349, 263, 349, 286);
    ctx.lineTo(349, 407);
    ctx.closePath();
  };
  const doorGlassFan = (): void => {
    ctx.beginPath();
    ctx.moveTo(261, 339);
    ctx.lineTo(261, 291);
    ctx.quadraticCurveTo(261, 273, 300, 272);
    ctx.quadraticCurveTo(339, 273, 339, 291);
    ctx.lineTo(339, 339);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 5);
  doorFrame();
  ctx.fillStyle = rgba(C.blueDeep, 0.22);
  ctx.fill();
  ctx.restore();
  ctx.save();
  doorFrame();
  ctx.fillStyle = linear(ctx, 248, 262, 352, 409, [
    [0, '#fff7e5'],
    [0.24, '#f1d6ae'],
    [0.53, C.woodLight],
    [0.76, C.wood],
    [1, '#5a4c63']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 265, 292, 36, 42, C.goldLight, 0.38);
  softGlow(ctx, 349, 385, 52, 76, C.purpleShadow, 0.36);
  for (let index = 0; index < 7; index += 1) {
    strokeCurve(ctx, [[256, 295 + index * 16], [300, 293 + index * 16], [344, 295 + index * 16]], C.woodDeep, 0.2, 1);
  }
  ctx.restore();
  ctx.save();
  doorFrame();
  softStroke(ctx, C.woodDeep, 0.52, 1.8);
  ctx.stroke();
  ctx.restore();
  fillRound(ctx, 247, 400, 106, 9, 4, linear(ctx, 247, 400, 353, 409, [[0, C.ivory], [0.35, C.sandLight], [0.68, C.woodLight], [1, C.woodDeep]]), C.woodDeep, 1.1, 0.42);

  softGlow(ctx, 300, 324, 74, 56, C.goldLight, 0.28);
  ctx.save();
  doorGlassFan();
  ctx.fillStyle = radial(ctx, 289, 312, 1, 58, [
    [0, '#fffef2'],
    [0.26, '#fff2c3'],
    [0.54, '#f3c978'],
    [0.78, '#c59b80'],
    [1, '#6e6d85']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 288, 304, 29, 24, C.ivory, 0.46);
  fillPoly(ctx, [[265, 326], [319, 274], [331, 274], [277, 336]], rgba(C.ivory, 0.18));
  ctx.restore();
  ctx.save();
  doorGlassFan();
  softStroke(ctx, C.woodDeep, 0.56, 1.65);
  ctx.stroke();
  ctx.restore();
  for (const angle of [-0.78, 0, 0.78]) {
    ctx.save();
    ctx.translate(300, 324);
    ctx.rotate(angle);
    fillRound(ctx, -1.5, -45, 3, 40, 1.5, linear(ctx, -1.5, -45, 2, -6, [[0, C.ivory], [0.36, C.goldLight], [0.72, C.gold], [1, C.goldDeep]]));
    ctx.restore();
  }
  fillRound(ctx, 261, 338, 78, 4.6, 2.3, linear(ctx, 261, 338, 339, 343, [[0, C.ivory], [0.35, C.goldLight], [0.72, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0.42);
  fillRound(ctx, 296, 323, 8, 8, 4, radial(ctx, 298, 325, 0.3, 5.5, [[0, C.ivory], [0.38, C.goldLight], [0.78, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.8, 0.42);

  const doorLeaf = (x: number, mirrored: boolean): void => {
    const leaf = (): void => {
      ctx.beginPath();
      ctx.moveTo(x, 405);
      ctx.lineTo(x, 344);
      ctx.quadraticCurveTo(x + 19, 338, x + 38, 344);
      ctx.lineTo(x + 38, 405);
      ctx.closePath();
    };
    ctx.save();
    leaf();
    ctx.fillStyle = linear(ctx, x, 342, x + 38, 406, mirrored ? [
      [0, '#b8dcc2'],
      [0.26, '#7eb79d'],
      [0.57, '#4f9183'],
      [0.8, '#376c71'],
      [1, '#2d4e62']
    ] : [
      [0, '#d5ead0'],
      [0.27, '#96c9af'],
      [0.58, '#5e9e8d'],
      [0.81, '#3f7777'],
      [1, '#315566']
    ]);
    ctx.fill();
    ctx.clip();
    softGlow(ctx, x + 9, 361, 17, 38, C.goldLight, 0.28);
    softGlow(ctx, x + 37, 397, 20, 33, C.purpleShadow, 0.32);
    for (let index = 0; index < 5; index += 1) {
      strokeCurve(ctx, [[x + 3, 353 + index * 10], [x + 19, 351 + index * 10], [x + 35, 353 + index * 10]], C.leafDeep, 0.2, 1);
    }
    ctx.restore();
    ctx.save();
    leaf();
    softStroke(ctx, C.leafDeep, 0.52, 1.55);
    ctx.stroke();
    ctx.restore();
    fillRound(ctx, x + 5, 348, 28, 30, 4, radial(ctx, x + 13, 356, 1, 38, [
      [0, '#fffef1'],
      [0.25, '#fff0bb'],
      [0.55, '#f2c675'],
      [0.82, '#bd917c'],
      [1, '#686987']
    ]), C.woodDeep, 1.3, 0.52);
    ctx.save();
    roundRectPath(ctx, x + 7, 350, 24, 26, 3);
    ctx.clip();
    fillPoly(ctx, [[x + 8, 374], [x + 24, 350], [x + 30, 350], [x + 8, 380]], rgba(C.ivory, 0.25));
    softGlow(ctx, x + 13, 355, 12, 12, C.ivory, 0.35);
    ctx.restore();
    fillRound(ctx, x + 7, 382, 24, 16, 3.5, linear(ctx, x + 7, 382, x + 31, 398, [
      [0, rgba(C.leafDeep, 0.78)],
      [0.44, rgba('#2f6b61', 0.88)],
      [0.75, rgba('#285666', 0.9)],
      [1, rgba('#344463', 0.94)]
    ]), C.leafDeep, 1, 0.42);
    fillRound(ctx, x + 10, 385, 18, 10, 2.6, linear(ctx, x + 10, 385, x + 28, 395, [
      [0, rgba(C.ivory, 0.16)],
      [0.35, rgba(C.goldLight, 0.36)],
      [0.72, rgba(C.gold, 0.28)],
      [1, rgba(C.woodDeep, 0.42)]
    ]), C.goldDeep, 0.9, 0.38);
    strokeCurve(ctx, [[x + 11, 387.1], [x + 19, 386.3], [x + 27, 387.1]], C.cream, 0.52, 1.05);
    fillRound(ctx, x + 4, 396, 30, 8, 3.2, linear(ctx, x + 4, 396, x + 34, 404, [
      [0, '#fff0ba'],
      [0.28, C.goldLight],
      [0.55, C.gold],
      [0.8, C.amber],
      [1, C.woodDeep]
    ]), C.goldDeep, 0.85, 0.42);
    for (const by of [399.3, 402.2]) {
      strokeCurve(ctx, [[x + 6, by], [x + 19, by + 0.5], [x + 32, by]], C.woodDeep, 0.34, 1);
    }
    const handleX = mirrored ? x + 6 : x + 32;
    fillRound(ctx, handleX - 2.2, 367, 4.4, 17, 2.2, linear(ctx, handleX - 2, 367, handleX + 2, 384, [[0, C.ivory], [0.36, C.goldLight], [0.7, C.gold], [1, C.goldDeep]]), C.woodDeep, 0.85, 0.42);
    oval(ctx, handleX, 367, 3.8, 3.8, radial(ctx, handleX - 1, 366, 0.2, 4.5, [[0, C.ivory], [0.42, C.goldLight], [0.8, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.85, 0, 0.42);
    oval(ctx, x + 19, 376, 3.6, 4.8, linear(ctx, x + 15, 370, x + 23, 381, [[0, C.ivory], [0.4, C.goldLight], [1, C.goldDeep]]), C.goldDeep, 0.8, 0, 0.38);
  };
  doorLeaf(261, false);
  doorLeaf(301, true);
  fillRound(ctx, 298.8, 343, 2.6, 63, 1.3, linear(ctx, 298.8, 343, 301.4, 406, [[0, C.ivory], [0.4, C.goldLight], [0.72, C.gold], [1, C.woodDeep]]));
  fillRound(ctx, 248, 405, 104, 10, 4.5, linear(ctx, 248, 405, 352, 415, [
    [0, '#fbf0d8'],
    [0.34, '#d2c0a8'],
    [0.68, '#9b929d'],
    [1, '#5e637a']
  ]), C.stoneDark, 1.15, 0.42);
  strokeCurve(ctx, [[255, 407], [300, 406.4], [345, 407]], C.cream, 0.52, 1.15);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(72, 300);
  ctx.quadraticCurveTo(300, 310, 528, 300);
  ctx.lineTo(520, 329);
  ctx.quadraticCurveTo(300, 340, 80, 329);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 300, 300, 300, 339, [
    [0, rgba(C.purpleShadow, 0.34)],
    [0.52, rgba(C.purpleShadow, 0.18)],
    [1, rgba(C.purpleShadow, 0)]
  ]);
  ctx.fill();
  ctx.restore();

  const awningBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(65, 256);
    ctx.lineTo(535, 256);
    ctx.quadraticCurveTo(548, 272, 554, 296);
    ctx.quadraticCurveTo(300, 308, 46, 296);
    ctx.quadraticCurveTo(52, 272, 65, 256);
    ctx.closePath();
  };
  const stripeColors: readonly (readonly string[])[] = [
    ['#fff6de', '#cbece1', '#84c9cb', '#4b9ba7', '#327285'],
    ['#edf5df', '#9bd7d0', '#55a6b3', '#378295', '#2d647b'],
    ['#ddf1e4', '#7ac5cb', '#4997aa', '#32798f', '#295c75'],
    ['#c7e8dc', '#66b5c0', '#3d899e', '#2d6e86', '#274f6a']
  ];
  const stripeCount = 16;
  const stripeGradient = (i: number, x0: number, y0: number, x1: number, y1: number): CanvasGradient => {
    const colors = stripeColors[i % stripeColors.length];
    return linear(ctx, x0, y0, x1, y1, [
      [0, colors[0]],
      [0.2, colors[1]],
      [0.56, colors[2]],
      [0.82, colors[3]],
      [1, colors[4]]
    ]);
  };
  ctx.save();
  awningBody();
  ctx.clip();
  for (let index = 0; index < stripeCount; index += 1) {
    const t0 = index / stripeCount;
    const t1 = (index + 1) / stripeCount;
    const topX0 = 65 + 470 * t0;
    const topX1 = 65 + 470 * t1;
    const botX0 = 46 + 508 * t0;
    const botX1 = 46 + 508 * t1;
    const botY0 = 296 + 6 * Math.sin(Math.PI * t0);
    const botY1 = 296 + 6 * Math.sin(Math.PI * t1);
    ctx.beginPath();
    ctx.moveTo(topX0, 256);
    ctx.lineTo(topX1, 256);
    ctx.lineTo(botX1, botY1 + 5);
    ctx.lineTo(botX0, botY0 + 5);
    ctx.closePath();
    ctx.fillStyle = stripeGradient(index, topX0, 256, botX0, botY0 + 7);
    ctx.fill();
    if (index > 0) {
      strokeCurve(ctx, [[topX0, 256], [(topX0 + botX0) * 0.5 + 2, 279], [botX0, botY0 + 5]], C.ivory, 0.29, 1.1);
      strokeCurve(ctx, [[topX0 + 2.1, 256], [(topX0 + botX0) * 0.5 + 4.4, 279], [botX0 + 2.4, botY0 + 5]], C.shadow, 0.28, 1.45);
    }
  }
  softGlow(ctx, 117, 266, 110, 44, C.goldLight, 0.5);
  softGlow(ctx, 522, 302, 126, 52, C.purpleShadow, 0.34);
  ctx.fillStyle = linear(ctx, 46, 256, 554, 306, [
    [0, rgba(C.cream, 0.2)],
    [0.26, rgba(C.goldLight, 0.12)],
    [0.56, rgba(C.ivory, 0)],
    [0.82, rgba(C.blueDeep, 0.16)],
    [1, rgba(C.blueDeep, 0.3)]
  ]);
  ctx.fillRect(40, 250, 520, 64);
  for (let index = 1; index < stripeCount; index += 2) {
    const t = index / stripeCount;
    const topX = 65 + 470 * t;
    const botX = 46 + 508 * t;
    const sag = 3.5 + Math.sin(Math.PI * t) * 4;
    strokeCurve(ctx, [[topX - 5, 259], [topX - 9, 278], [botX, 298 + sag]], C.cream, 0.12, 1.8);
  }
  ctx.restore();
  for (let index = 0; index < stripeCount; index += 1) {
    const t0 = index / stripeCount;
    const t1 = (index + 1) / stripeCount;
    const x0 = 46 + 508 * t0;
    const x1 = 46 + 508 * t1;
    const y0 = 296 + 6 * Math.sin(Math.PI * t0);
    const y1 = 296 + 6 * Math.sin(Math.PI * t1);
    const colors = stripeColors[index % stripeColors.length];
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 1.5);
    ctx.lineTo(x1, y1 - 1.5);
    ctx.lineTo(x1, y1 + 8);
    ctx.quadraticCurveTo((x0 + x1) * 0.5 + 1, y1 + 22, x0, y0 + 8);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, x0, y0, x1, y1 + 19, [
      [0, colors[1]],
      [0.32, colors[2]],
      [0.7, colors[3]],
      [1, colors[4]]
    ]);
    ctx.fill();
    ctx.save();
    softStroke(ctx, colors[4], 0.38, 1.15);
    ctx.stroke();
    ctx.restore();
    strokeCurve(ctx, [[x0, y0 + 8], [(x0 + x1) * 0.5, y0 + 21], [x1, y1 + 7.5]], C.cream, 0.28, 1.05);
    if (index > 0) {
      strokeCurve(ctx, [[x0, y0 - 1], [x0, y0 + 8.5]], C.shadow, 0.3, 1.4);
    }
  }
  strokeCurve(ctx, [[48, 296], [300, 304.5], [552, 296]], C.ivory, 0.54, 1.25);
  for (const endX of [49, 551]) {
    const dir = endX < 300 ? -1 : 1;
    strokeCurve(ctx, [[endX + dir * 13, 265], [endX + dir * 7, 283], [endX, 298]], C.woodDeep, 0.58, 2);
    strokeCurve(ctx, [[endX + dir * 11.5, 266.4], [endX + dir * 5.8, 283.3], [endX - dir * 1, 296]], C.cream, 0.4, 1);
    oval(ctx, endX, 298, 4.4, 4.4, radial(ctx, endX - 1.4, 296.4, 0.3, 5.5, [[0, C.ivory], [0.36, C.goldLight], [0.74, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.95, 0, 0.42);
  }
  fillRound(ctx, 60, 250, 480, 10, 5, linear(ctx, 60, 250, 540, 260, [
    [0, '#fff5de'],
    [0.26, C.woodPale],
    [0.54, C.woodLight],
    [0.78, C.wood],
    [1, '#5c4e63']
  ]), C.woodDeep, 1.15, 0.42);
  strokeCurve(ctx, [[68, 252.6], [300, 251.8], [532, 252.7]], C.cream, 0.57, 1.25);
  for (const capX of [60, 534]) {
    fillRound(ctx, capX - 1, 246, 8, 18, 3.5, linear(ctx, capX - 1, 246, capX + 7, 264, [
      [0, '#fff4da'],
      [0.32, C.goldLight],
      [0.66, C.gold],
      [0.86, C.amber],
      [1, C.woodDeep]
    ]), C.goldDeep, 0.9, 0.42);
    oval(ctx, capX + 3, 246, 4.4, 4.4, radial(ctx, capX + 1.7, 244.8, 0.2, 5.2, [[0, C.ivory], [0.4, C.goldLight], [0.8, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.85, 0, 0.42);
  }

  const wallLamp = (x: number, y: number, seed: number): void => {
    softGlow(ctx, x, y + 8, 39, 37, C.goldLight, 0.48);
    softGlow(ctx, x + 2, y + 10, 24, 25, C.ivory, 0.2);
    strokeCurve(ctx, [[x, 309], [x + (seed % 2 === 0 ? 1.6 : -1.6), 319], [x, y - 10]], C.goldDeep, 0.62, 1.7);
    fillRound(ctx, x - 11, y - 14, 22, 6, 3, linear(ctx, x - 11, y - 14, x + 11, y - 8, [
      [0, '#fff5db'],
      [0.32, C.goldLight],
      [0.67, C.gold],
      [1, C.goldDeep]
    ]), C.goldDeep, 0.9, 0.42);
    oval(ctx, x, y - 16, 5.2, 3.2, radial(ctx, x - 1, y - 17, 0.2, 5, [[0, C.ivory], [0.45, C.goldLight], [0.85, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.8, 0, 0.38);
    const glass = (): void => {
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 8);
      ctx.quadraticCurveTo(x - 10, y + 6, x - 5, y + 14);
      ctx.quadraticCurveTo(x, y + 19, x + 5, y + 14);
      ctx.quadraticCurveTo(x + 10, y + 6, x + 8, y - 8);
      ctx.closePath();
    };
    ctx.save();
    glass();
    ctx.fillStyle = radial(ctx, x - 2.5, y + 1, 0.5, 20, [
      [0, '#fffef2'],
      [0.24, '#fff2be'],
      [0.55, '#f5cb75'],
      [0.82, '#d39662'],
      [1, '#8d6a6b']
    ]);
    ctx.fill();
    ctx.clip();
    softGlow(ctx, x - 2, y + 1, 10, 12, C.ivory, 0.56);
    fillPoly(ctx, [[x - 6, y - 6], [x - 2, y - 8], [x - 5, y + 15], [x - 9, y + 6]], rgba(C.ivory, 0.35));
    ctx.restore();
    ctx.save();
    glass();
    softStroke(ctx, C.goldDeep, 0.54, 1.25);
    ctx.stroke();
    ctx.restore();
    fillRound(ctx, x - 7, y - 10, 14, 4.5, 2, linear(ctx, x - 7, y - 10, x + 7, y - 5, [[0, C.ivory], [0.48, C.goldLight], [1, C.goldDeep]]), C.goldDeep, 0.8, 0.4);
    fillRound(ctx, x - 6, y + 13, 12, 4.5, 2, linear(ctx, x - 6, y + 13, x + 6, y + 18, [[0, '#fff3d1'], [0.45, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.8, 0.4);
    oval(ctx, x, y + 19, 2.4, 2.8, radial(ctx, x - 0.6, y + 18, 0.2, 3.5, [[0, C.ivory], [0.5, C.goldLight], [1, C.goldDeep]]), C.goldDeep, 0.7, 0, 0.4);
  };
  wallLamp(232, 335, 0);
  wallLamp(368, 335, 1);

  const fruit = (fx: number, fy: number, radius: number, light: string, mid: string, deep: string, seed: number): void => {
    softGlow(ctx, fx + radius * 0.25, fy + radius * 0.42, radius * 1.15, radius * 0.92, C.purpleShadow, 0.24);
    oval(ctx, fx, fy, radius, radius * 0.92, radial(ctx, fx - radius * 0.34, fy - radius * 0.32, 0.4, radius * 1.35, [
      [0, C.ivory],
      [0.2, light],
      [0.56, mid],
      [0.84, deep],
      [1, '#544b68']
    ]), deep, 0.85, 0, 0.42);
    oval(ctx, fx - radius * 0.32, fy - radius * 0.32, radius * 0.26, radius * 0.18, rgba(C.ivory, 0.68), '', 0, -0.5);
    if (seed % 3 === 0) {
      drawLeaf(ctx, fx, fy - radius * 0.82, radius * 1.55, radius * 0.55, -0.64, '#e8efb9', '#82b68f', '#3e7677', true);
    }
  };

  const crate = (x: number, y: number, cw: number, ch: number, seed: number): void => {
    softGlow(ctx, x + cw * 0.62, y + ch + 2, cw * 0.54, ch * 0.34, C.purpleShadow, 0.27);
    fillRound(ctx, x, y, cw, ch, 4, linear(ctx, x, y, x + cw, y + ch, [
      [0, '#fff0d0'],
      [0.24, C.woodPale],
      [0.48, C.woodLight],
      [0.72, C.wood],
      [0.9, '#77595f'],
      [1, '#515068']
    ]), C.woodDeep, 1.35, 0.48);
    ctx.save();
    roundRectPath(ctx, x + 1, y + 1, cw - 2, ch - 2, 3.5);
    ctx.clip();
    softGlow(ctx, x + cw * 0.16, y + ch * 0.2, cw * 0.38, ch * 0.5, C.goldLight, 0.36);
    softGlow(ctx, x + cw * 0.98, y + ch * 0.94, cw * 0.46, ch * 0.6, C.purpleShadow, 0.34);
    const random = mulberry32(seed);
    for (let index = 0; index < Math.max(2, Math.round(ch / 12)); index += 1) {
      const sy = y + ch * ((index + 1) / (Math.round(ch / 12) + 1));
      strokeCurve(ctx, [[x + 3, sy], [x + cw * 0.5, sy + (random() - 0.5) * 1.6], [x + cw - 3, sy]], C.woodDeep, 0.36, 1.15);
      strokeCurve(ctx, [[x + 3, sy + 2.1], [x + cw * 0.5, sy + 2.1], [x + cw - 3, sy + 2]], C.cream, 0.28, 1);
      for (let knot = 0; knot < 2; knot += 1) {
        oval(ctx, x + 8 + random() * (cw - 16), sy + 5, 5 + random() * 8, 1.25, rgba(C.woodDeep, 0.2), '', 0, random() * 0.2);
      }
    }
    ctx.restore();
    for (const vx of [x + 2, x + cw - 11]) {
      fillRound(ctx, vx, y + 2, 9, ch - 4, 2.4, linear(ctx, vx, y, vx + 9, y + ch, [
        [0, '#fff1d4'],
        [0.3, C.woodPale],
        [0.62, C.woodLight],
        [0.86, C.wood],
        [1, '#67505f']
      ]), C.woodDeep, 0.9, 0.42);
    }
    fillRound(ctx, x + 1, y + 2, cw - 2, 7, 3, linear(ctx, x, y + 2, x + cw, y + 9, [
      [0, '#fff1d4'],
      [0.34, C.woodPale],
      [0.7, C.woodLight],
      [1, C.wood]
    ]), C.woodDeep, 0.85, 0.38);
    for (const [nx, ny] of [[x + 6, y + 6], [x + cw - 6, y + 6], [x + 6, y + ch - 6], [x + cw - 6, y + ch - 6]] as const) {
      oval(ctx, nx, ny, 2.1, 2.1, radial(ctx, nx - 0.6, ny - 0.6, 0.1, 2.8, [[0, C.ivory], [0.42, C.goldLight], [0.8, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.65, 0, 0.42);
    }
  };

  crate(80, 386, 47, 24, 0xa170);
  for (let index = 0; index < 5; index += 1) {
    drawLeaf(ctx, 87 + index * 7, 388, 22 + (index % 2) * 5, 7, -2.18 + index * 0.26, '#e9f1bd', '#87ba91', '#3e7677', true);
  }
  drawBlossom(ctx, 96, 375, 6.2, C.ivory, C.coralLight, C.gold, 0xa174, 5);
  drawBlossom(ctx, 115, 378, 5.3, C.ivory, C.goldLight, C.goldDeep, 0xa175, 5);

  crate(488, 376, 66, 34, 0xa171);
  for (let index = 0; index < 5; index += 1) {
    drawLeaf(ctx, 493 + index * 5, 378, 24 + (index % 2) * 5, 7.5, -2.22 + index * 0.28, '#e7efb9', '#83b68f', '#3c7477', true);
  }
  fruit(542, 367, 8.4, '#ffe7b1', C.gold, C.amber, 0xa172);
  fruit(550, 376, 7.2, '#ffd4b1', C.coralLight, C.coralDeep, 0xa173);
  crate(501, 349, 46, 28, 0xa176);
  fruit(512, 344, 7.8, '#fff0b9', C.gold, C.amber, 0xa177);
  fruit(525, 340, 9, '#ffd4b2', C.coralLight, C.coralDeep, 0xa178);
  fruit(538, 345, 8, '#edf5bf', C.sage, C.leaf, 0xa179);
  strokeCurve(ctx, [[536, 340], [543, 352], [540, 372], [547, 385]], C.leafDeep, 0.52, 1.45);
  drawLeaf(ctx, 542, 358, 14, 4.7, 0.42, '#e8efbb', '#82b58f', '#3d7577', true);
  drawLeaf(ctx, 543, 369, 13, 4.5, 1.3, '#e3edb8', '#7db28e', '#3c7376', true);
  drawBlossom(ctx, 548, 386, 5.3, C.ivory, C.goldLight, C.goldDeep, 0xa17a, 5);

  drawPotPlant(ctx, 55, 411, 41, 0xa180, [C.coralLight, C.blush, C.goldLight]);
  drawPotPlant(ctx, 566, 411, 36, 0xa181, [C.ivory, C.skyLight, C.goldLight]);
  drawIvyVine(ctx, [[85, 403], [92, 375], [84, 345], [92, 317], [86, 291]], 0xa182, 0.9, 2);
  drawIvyVine(ctx, [[517, 402], [511, 373], [518, 344], [513, 318]], 0xa183, 0.86, 2);
  drawStoneSteps(ctx, 300, 429, 128, 2, '#fbf0d9', '#c7b8a3', '#66697f');
  softGlow(ctx, 301, 429, 87, 8, C.blueDeep, 0.24);
  for (let index = 0; index < 6; index += 1) {
    drawLeaf(ctx, 68 + index * 7, 418, 17, 5.2, -1.32 + index * 0.22, '#e8f0bd', '#82b68f', '#3e7878', true);
  }
  for (let index = 0; index < 5; index += 1) {
    drawLeaf(ctx, 521 + index * 7, 418, 16, 5, -1.88 + index * 0.22, '#e2edb9', '#7db28e', '#3c7476', true);
  }
  drawSparkle(ctx, 110, 40, 4.2, C.ivory, 0.66);
  drawSparkle(ctx, 407, 72, 4.8, C.goldLight, 0.64);
  drawSparkle(ctx, 550, 121, 3.5, C.ivory, 0.58);
  drawSparkle(ctx, 40, 138, 3.2, C.skyLight, 0.58);
}

function drawBrazier(ctx: Ctx, cx: number, rimY: number, scale: number, seed: number): void {
  const random = mulberry32(seed);
  softGlow(ctx, cx, rimY - 22 * scale, 52 * scale, 44 * scale, C.goldLight, 0.44);
  softGlow(ctx, cx, rimY - 15 * scale, 29 * scale, 29 * scale, C.amber, 0.3);
  const outerFlame = (): void => {
    ctx.beginPath();
    ctx.moveTo(cx - 10 * scale, rimY - 1 * scale);
    ctx.bezierCurveTo(cx - 17 * scale, rimY - 12 * scale, cx - 5 * scale, rimY - 19 * scale, cx - 1 * scale, rimY - 35 * scale);
    ctx.bezierCurveTo(cx + 9 * scale, rimY - 24 * scale, cx + 17 * scale, rimY - 14 * scale, cx + 10 * scale, rimY - 1 * scale);
    ctx.closePath();
  };
  ctx.save();
  outerFlame();
  ctx.fillStyle = linear(ctx, cx, rimY - 36 * scale, cx, rimY + 2 * scale, [
    [0, '#fff7d6'],
    [0.22, C.goldLight],
    [0.48, C.gold],
    [0.74, C.amber],
    [0.92, C.coral],
    [1, C.coralDeep]
  ]);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx + 3 * scale, rimY - 2 * scale);
  ctx.bezierCurveTo(cx + 4 * scale, rimY - 13 * scale, cx + 14 * scale, rimY - 18 * scale, cx + 16 * scale, rimY - 29 * scale);
  ctx.bezierCurveTo(cx + 21 * scale, rimY - 16 * scale, cx + 20 * scale, rimY - 6 * scale, cx + 13 * scale, rimY - 1 * scale);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, cx + 8 * scale, rimY - 30 * scale, cx + 16 * scale, rimY, [
    [0, C.goldLight],
    [0.42, C.amber],
    [1, rgba(C.coralDeep, 0.82)]
  ]);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 7 * scale, rimY - 1 * scale);
  ctx.bezierCurveTo(cx - 11 * scale, rimY - 10 * scale, cx - 2 * scale, rimY - 14 * scale, cx - 1 * scale, rimY - 25 * scale);
  ctx.bezierCurveTo(cx + 5 * scale, rimY - 16 * scale, cx + 9 * scale, rimY - 8 * scale, cx + 6 * scale, rimY - 1 * scale);
  ctx.closePath();
  ctx.fillStyle = radial(ctx, cx - 1 * scale, rimY - 7 * scale, 0.4, 17 * scale, [
    [0, C.ivory],
    [0.42, C.goldLight],
    [0.78, C.gold],
    [1, rgba(C.amber, 0.78)]
  ]);
  ctx.fill();
  ctx.restore();
  for (let index = 0; index < 4; index += 1) {
    const sparkX = cx + (random() - 0.5) * 28 * scale;
    const sparkY = rimY - (25 + random() * 17) * scale;
    oval(ctx, sparkX, sparkY, 1.4 * scale, 1.8 * scale, rgba(index % 2 === 0 ? C.ivory : C.goldLight, 0.64 + random() * 0.24));
  }
  const bowl = (): void => {
    ctx.beginPath();
    ctx.moveTo(cx - 21 * scale, rimY - 1 * scale);
    ctx.quadraticCurveTo(cx - 18 * scale, rimY + 10 * scale, cx - 9 * scale, rimY + 15 * scale);
    ctx.quadraticCurveTo(cx, rimY + 18 * scale, cx + 9 * scale, rimY + 15 * scale);
    ctx.quadraticCurveTo(cx + 18 * scale, rimY + 10 * scale, cx + 21 * scale, rimY - 1 * scale);
    ctx.quadraticCurveTo(cx, rimY + 7 * scale, cx - 21 * scale, rimY - 1 * scale);
    ctx.closePath();
  };
  ctx.save();
  bowl();
  ctx.fillStyle = linear(ctx, cx - 20 * scale, rimY, cx + 20 * scale, rimY + 16 * scale, [
    [0, '#fff6db'],
    [0.24, C.goldLight],
    [0.5, C.gold],
    [0.76, C.amber],
    [0.92, C.coralDeep],
    [1, '#554a66']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, cx + 17 * scale, rimY + 10 * scale, 19 * scale, 17 * scale, C.purpleShadow, 0.44);
  softGlow(ctx, cx - 8 * scale, rimY + 5 * scale, 13 * scale, 9 * scale, C.ivory, 0.44);
  for (let index = -1; index <= 1; index += 1) {
    strokeCurve(ctx, [[cx + index * 9 * scale, rimY + 2 * scale], [cx + index * 8 * scale, rimY + 8 * scale], [cx + index * 5 * scale, rimY + 14 * scale]], C.woodDeep, 0.34, 1.05 * scale);
  }
  ctx.restore();
  oval(ctx, cx, rimY, 22 * scale, 6 * scale, linear(ctx, cx - 22 * scale, rimY - 4 * scale, cx + 22 * scale, rimY + 5 * scale, [
    [0, C.ivory],
    [0.3, C.goldLight],
    [0.56, C.gold],
    [0.8, C.amber],
    [1, C.woodDeep]
  ]), C.goldDeep, 1, 0, 0.42);
  oval(ctx, cx, rimY + 0.4 * scale, 17 * scale, 3.6 * scale, radial(ctx, cx, rimY, 0.3, 16 * scale, [[0, C.goldLight], [0.52, C.coral], [1, C.coralDeep]]));
  strokeCurve(ctx, [[cx - 17 * scale, rimY - 2 * scale], [cx, rimY - 4 * scale], [cx + 17 * scale, rimY - 2 * scale]], C.cream, 0.55, 1.2);
}

function drawGymBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = height - 19;
  drawBuildingShadow(ctx, cx, baseY, 552);
  softGlow(ctx, 114, 86, 182, 142, C.goldLight, 0.14);
  softGlow(ctx, 496, 318, 132, 122, C.blueDeep, 0.12);
  softGlow(ctx, 300, 204, 170, 94, C.cream, 0.1);

  const leftSpire: Point[] = [
    [66, 402], [72, 310], [86, 242], [108, 194], [128, 174], [146, 204],
    [157, 258], [164, 330], [162, 398], [132, 406], [94, 406]
  ];
  ctx.save();
  polygonPath(ctx, leftSpire);
  ctx.fillStyle = linear(ctx, 68, 180, 166, 390, [
    [0, '#fff8e4'],
    [0.2, '#f2d9aa'],
    [0.46, '#d9b58a'],
    [0.7, '#a8938c'],
    [0.88, '#73758c'],
    [1, '#4d5872']
  ]);
  ctx.fill();
  ctx.clip();
  fillPoly(ctx, [[78, 316], [102, 208], [128, 174], [128, 248], [108, 322], [86, 386], [68, 382]], linear(ctx, 80, 188, 118, 378, [[0, '#fff5d9'], [0.42, '#efd2a2'], [1, '#b59686']]));
  fillPoly(ctx, [[128, 174], [146, 204], [157, 258], [164, 330], [162, 398], [134, 342], [126, 258]], linear(ctx, 126, 184, 166, 382, [[0, '#bfa590'], [0.5, '#858296'], [1, '#495570']]));
  fillPoly(ctx, [[74, 366], [102, 276], [116, 302], [102, 374], [84, 398]], rgba(C.purpleShadow, 0.26));
  strokeCurve(ctx, [[80, 310], [98, 244], [113, 206]], C.cream, 0.52, 1.35);
  strokeCurve(ctx, [[90, 342], [98, 302], [114, 278], [121, 302], [111, 350]], C.blueDeep, 0.34, 1.1);
  strokeCurve(ctx, [[132, 250], [143, 302], [140, 360]], C.blueDeep, 0.32, 1.05);
  softGlow(ctx, 156, 342, 36, 74, C.purpleShadow, 0.36);
  fillBlob(ctx, 128, 184, 16, 8, 0x9a02, linear(ctx, 110, 174, 144, 194, [[0, '#e2efba'], [0.5, '#8fbf97'], [1, '#4d817d']]), 7, 0.16);
  ctx.restore();
  polygonPath(ctx, leftSpire);
  softStroke(ctx, C.blueDeep, 0.36, 1.6);
  ctx.stroke();

  const rightSpire: Point[] = [
    [436, 400], [442, 316], [455, 246], [476, 204], [496, 214], [518, 268],
    [530, 334], [528, 384], [502, 406], [466, 408]
  ];
  ctx.save();
  polygonPath(ctx, rightSpire);
  ctx.fillStyle = linear(ctx, 436, 208, 534, 396, [
    [0, '#f6e3bd'],
    [0.24, '#dcbf98'],
    [0.5, '#b39e94'],
    [0.74, '#7e8097'],
    [1, '#4b5974']
  ]);
  ctx.fill();
  ctx.clip();
  fillPoly(ctx, [[442, 322], [464, 230], [476, 204], [496, 214], [480, 282], [462, 366], [438, 390]], linear(ctx, 440, 226, 490, 380, [[0, '#fff2d4'], [0.4, '#eccda0'], [1, '#b29386']]));
  fillPoly(ctx, [[476, 204], [496, 214], [518, 268], [530, 334], [528, 384], [502, 406], [488, 336], [478, 272]], linear(ctx, 476, 208, 528, 398, [[0, '#aeb0a7'], [0.44, '#75809a'], [1, '#3f4d6a']]));
  strokeCurve(ctx, [[456, 298], [470, 240], [482, 218]], C.cream, 0.48, 1.3);
  strokeCurve(ctx, [[496, 286], [510, 336], [506, 384]], C.blueDeep, 0.36, 1.15);
  softGlow(ctx, 522, 356, 32, 62, C.purpleShadow, 0.34);
  fillBlob(ctx, 498, 218, 14, 7, 0x9a03, linear(ctx, 482, 208, 512, 226, [[0, '#e5f0bd'], [0.5, '#8dbe95'], [1, '#4a7f7b']]), 7, 0.14);
  ctx.restore();
  polygonPath(ctx, rightSpire);
  softStroke(ctx, C.blueDeep, 0.4, 1.6);
  ctx.stroke();

  const hall: Point[] = [
    [142, 408], [146, 294], [158, 252], [186, 224], [220, 204], [254, 194],
    [346, 194], [380, 204], [414, 224], [442, 252], [454, 294], [458, 408],
    [386, 412], [300, 414], [214, 412]
  ];
  ctx.save();
  polygonPath(ctx, hall);
  ctx.fillStyle = linear(ctx, 142, 196, 460, 414, [
    [0, '#fff7e2'],
    [0.16, '#f6dfb4'],
    [0.38, '#e4c194'],
    [0.6, '#c5a287'],
    [0.8, '#8e8795'],
    [1, '#56617b']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 176, 242, 112, 118, C.cream, 0.32);
  softGlow(ctx, 470, 352, 132, 150, C.purpleShadow, 0.38);
  softGlow(ctx, 300, 418, 190, 48, C.blueDeep, 0.32);
  drawRoughStoneBlocks(ctx, 146, 200, 314, 216, 8, 0x9a10, ['#f4d9ab', '#e9c79c', '#d8b48e', '#bf9f89', '#aa918f'], '#617089');
  const cracks = mulberry32(0x9a14);
  for (let index = 0; index < 12; index += 1) {
    const crackX = 162 + cracks() * 280;
    const crackY = 250 + cracks() * 130;
    const drift = (cracks() - 0.5) * 14;
    strokeCurve(ctx, [
      [crackX, crackY],
      [crackX + drift * 0.45, crackY + 9],
      [crackX + drift, crackY + 22]
    ], C.blueDeep, 0.24 + cracks() * 0.12, 1.05);
  }
  for (let index = 0; index < 7; index += 1) {
    const mossX = 164 + cracks() * 274;
    const mossY = index < 3 ? 214 + cracks() * 18 : 370 + cracks() * 33;
    fillBlob(ctx, mossX, mossY, 12 + cracks() * 17, 5 + cracks() * 6, 0x9a20 + index * 13, linear(ctx, mossX - 18, mossY - 8, mossX + 18, mossY + 8, [
      [0, rgba('#e4efb9', 0.62)],
      [0.5, rgba('#8ab992', 0.7)],
      [1, rgba('#44817c', 0.78)]
    ]), 7, 0.18);
  }
  ctx.fillStyle = linear(ctx, 160, 196, 450, 224, [
    [0, rgba(C.cream, 0.3)],
    [0.54, rgba(C.cream, 0.06)],
    [1, rgba(C.blueDeep, 0.16)]
  ]);
  ctx.fillRect(140, 192, 322, 34);
  ctx.restore();
  polygonPath(ctx, hall);
  softStroke(ctx, C.blueDeep, 0.38, 1.7);
  ctx.stroke();

  for (const bandY of [244, 258]) {
    fillRound(ctx, 152, bandY, 296, bandY === 244 ? 8 : 6, 3, linear(ctx, 152, bandY, 448, bandY + 8, [
      [0, '#fff4da'],
      [0.22, '#f0d3a4'],
      [0.48, '#cfaa85'],
      [0.72, '#9c8886'],
      [1, '#61647c']
    ]), C.blueDeep, 1.1, 0.38);
    strokeCurve(ctx, [[160, bandY + 2.2], [300, bandY + 3.5], [440, bandY + 2]], C.cream, 0.48, 1.1);
  }
  const bandDots = mulberry32(0x9a16);
  for (let index = 0; index < 17; index += 1) {
    const dotX = 166 + index * 16.6;
    if (dotX > 254 && dotX < 346) continue;
    oval(ctx, dotX, 262.5 + (bandDots() - 0.5) * 1.4, 2.3, 2.3, radial(ctx, dotX - 0.7, 261.8, 0.1, 3.1, [[0, C.ivory], [0.42, C.goldLight], [0.8, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.7, 0, 0.36);
  }

  const rearPeak: Point[] = [[260, 190], [278, 164], [299, 147], [318, 158], [328, 177], [320, 194], [286, 194]];
  fillPoly(ctx, rearPeak, linear(ctx, 266, 150, 326, 194, [
    [0, '#fff4d8'],
    [0.3, '#ddbe95'],
    [0.62, '#a69391'],
    [0.84, '#6f7389'],
    [1, '#4b5872']
  ]), C.blueDeep, 1.25, 0.36);
  strokeCurve(ctx, [[278, 164], [290, 172], [294, 189]], C.cream, 0.44, 1.15);
  strokeCurve(ctx, [[299, 147], [306, 170], [320, 188]], C.blueDeep, 0.3, 1.05);

  const eave: Point[] = [
    [112, 246], [132, 224], [170, 206], [216, 194], [260, 188], [340, 188],
    [384, 194], [430, 206], [468, 224], [488, 246], [468, 258], [432, 248],
    [392, 241], [342, 239], [300, 241], [258, 239], [208, 241], [170, 247],
    [132, 258]
  ];
  ctx.save();
  polygonPath(ctx, eave);
  ctx.fillStyle = linear(ctx, 112, 188, 490, 258, [
    [0, '#fff9e6'],
    [0.18, '#f5dab0'],
    [0.42, '#dfb98d'],
    [0.64, '#b99b88'],
    [0.82, '#858196'],
    [1, '#52607a']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 178, 218, 100, 34, C.cream, 0.4);
  softGlow(ctx, 470, 242, 78, 34, C.purpleShadow, 0.38);
  const eaveRandom = mulberry32(0x9a30);
  for (let index = 0; index < 15; index += 1) {
    const seamX = 126 + index * 25 + (eaveRandom() - 0.5) * 6;
    strokeCurve(ctx, [[seamX, 194 + Math.abs(seamX - 300) * 0.16], [seamX + (eaveRandom() - 0.5) * 5, 224], [seamX + (eaveRandom() - 0.5) * 8, 252]], C.woodDeep, 0.28, 1.05);
  }
  for (let index = 0; index < 5; index += 1) {
    const mossX = 142 + eaveRandom() * 316;
    fillBlob(ctx, mossX, 240 + (eaveRandom() - 0.5) * 8, 13 + eaveRandom() * 15, 4.5 + eaveRandom() * 4, 0x9a34 + index * 17, linear(ctx, mossX - 18, 232, mossX + 18, 248, [[0, rgba('#e7f1bc', 0.7)], [0.5, rgba('#8abb93', 0.72)], [1, rgba('#457d79', 0.78)]]), 7, 0.16);
  }
  ctx.restore();
  polygonPath(ctx, eave);
  softStroke(ctx, C.blueDeep, 0.36, 1.5);
  ctx.stroke();
  strokeCurve(ctx, [[122, 242], [166, 213], [232, 195], [300, 190], [370, 195], [434, 213], [478, 242]], C.cream, 0.56, 1.35);
  strokeCurve(ctx, [[134, 252], [210, 238], [300, 235], [390, 238], [466, 252]], C.blueDeep, 0.34, 1.25);

  const leftCrown: Point[] = [[168, 214], [187, 186], [227, 169], [267, 176], [273, 196], [237, 210], [202, 219]];
  fillPoly(ctx, leftCrown, linear(ctx, 170, 172, 272, 218, [
    [0, '#fff9e7'],
    [0.26, '#f4dab1'],
    [0.56, '#d8b28a'],
    [0.8, '#a28f8d'],
    [1, '#6c7087']
  ]), C.blueDeep, 1.35, 0.38);
  strokeCurve(ctx, [[176, 210], [190, 185], [228, 171], [258, 176]], C.cream, 0.56, 1.35);
  strokeCurve(ctx, [[214, 184], [225, 196], [213, 211]], C.blueDeep, 0.3, 1.05);
  fillBlob(ctx, 212, 180, 17, 7, 0x9a36, linear(ctx, 194, 172, 230, 188, [[0, '#e7f0bd'], [0.5, '#8cbc95'], [1, '#497e7a']]), 7, 0.16);

  const centerCrown: Point[] = [[252, 197], [267, 168], [291, 154], [309, 154], [333, 168], [348, 197], [323, 206], [300, 203], [278, 206]];
  fillPoly(ctx, centerCrown, linear(ctx, 254, 156, 348, 206, [
    [0, '#fffbea'],
    [0.22, '#f8e2be'],
    [0.48, '#e2bd91'],
    [0.72, '#bda08d'],
    [0.9, '#8d8a9b'],
    [1, '#606983']
  ]), C.blueDeep, 1.4, 0.4);
  strokeCurve(ctx, [[260, 194], [270, 170], [292, 157], [308, 157], [329, 169], [340, 194]], C.cream, 0.58, 1.4);
  strokeCurve(ctx, [[300, 158], [300, 174], [296, 190], [300, 202]], C.blueDeep, 0.3, 1.08);
  strokeCurve(ctx, [[286, 168], [292, 182], [284, 196]], C.blueDeep, 0.24, 1);
  oval(ctx, 310, 174, 3.2, 2.2, rgba(C.cream, 0.5), '', 0, -0.3);
  fillBlob(ctx, 320, 170, 15, 6, 0x9a37, linear(ctx, 302, 162, 338, 178, [[0, '#e8f0be'], [0.52, '#8bbc95'], [1, '#497e7b']]), 7, 0.14);

  const rightCrown: Point[] = [[326, 196], [342, 171], [378, 162], [414, 178], [439, 212], [405, 217], [370, 208], [343, 201]];
  fillPoly(ctx, rightCrown, linear(ctx, 330, 164, 438, 216, [
    [0, '#f9e6c2'],
    [0.24, '#e5c398'],
    [0.5, '#c2a58e'],
    [0.74, '#95909d'],
    [1, '#646d86']
  ]), C.blueDeep, 1.35, 0.4);
  strokeCurve(ctx, [[336, 194], [346, 173], [378, 165], [408, 179], [428, 205]], C.cream, 0.5, 1.3);
  strokeCurve(ctx, [[386, 170], [392, 186], [384, 205]], C.blueDeep, 0.32, 1.05);
  strokeCurve(ctx, [[360, 178], [366, 190], [360, 201]], C.blueDeep, 0.24, 1);
  drawLeaf(ctx, 404, 184, 15, 4.8, -0.72, '#e9f0bc', '#88bb93', '#447c7a', true);
  drawLeaf(ctx, 410, 188, 13, 4.4, -2.34, '#e2edb8', '#7fb28e', '#3f7778', true);

  const shoulderStoneL: Point[] = [[122, 250], [134, 229], [151, 224], [161, 238], [156, 254], [137, 257]];
  fillPoly(ctx, shoulderStoneL, linear(ctx, 122, 226, 160, 256, [[0, '#fff5dd'], [0.4, '#ebd0a7'], [0.76, '#bba08e'], [1, '#76788d']]), C.blueDeep, 1.2, 0.36);
  const shoulderStoneR: Point[] = [[442, 250], [448, 232], [466, 222], [479, 236], [474, 252], [455, 257]];
  fillPoly(ctx, shoulderStoneR, linear(ctx, 444, 224, 478, 256, [[0, '#f1dbb6'], [0.42, '#cfb295'], [0.76, '#9b929c'], [1, '#58647c']]), C.blueDeep, 1.2, 0.38);

  const buttressL = (): void => {
    ctx.beginPath();
    ctx.moveTo(92, 412);
    ctx.bezierCurveTo(95, 360, 100, 310, 108, 268);
    ctx.quadraticCurveTo(115, 248, 132, 242);
    ctx.quadraticCurveTo(151, 246, 157, 270);
    ctx.bezierCurveTo(164, 316, 164, 364, 169, 412);
    ctx.quadraticCurveTo(130, 418, 92, 412);
    ctx.closePath();
  };
  ctx.save();
  buttressL();
  ctx.fillStyle = linear(ctx, 94, 246, 168, 414, [
    [0, '#fff8e5'],
    [0.2, '#f2d7aa'],
    [0.44, '#d9b389'],
    [0.66, '#b29286'],
    [0.84, '#7e7b91'],
    [1, '#4d5873']
  ]);
  ctx.fill();
  ctx.clip();
  drawRoughStoneBlocks(ctx, 94, 256, 78, 158, 6, 0x9a40, ['#f6dfb3', '#ebca9f', '#d8b38c', '#bd9c88', '#a38d8f'], '#5e6c86');
  softGlow(ctx, 106, 304, 42, 88, C.cream, 0.42);
  softGlow(ctx, 166, 356, 42, 90, C.purpleShadow, 0.46);
  softGlow(ctx, 128, 412, 50, 15, C.blueDeep, 0.34);
  const brRandom = mulberry32(0x9a42);
  for (let index = 0; index < 4; index += 1) {
    strokeCurve(ctx, [[108 + brRandom() * 40, 278 + index * 27], [116 + brRandom() * 36, 292 + index * 27], [110 + brRandom() * 42, 306 + index * 27]], C.blueDeep, 0.3, 1.05);
  }
  for (let index = 0; index < 4; index += 1) {
    const mx = 102 + index * 16;
    const my = 394 + (index % 2) * 9;
    fillBlob(ctx, mx, my, 14, 9, 0x9a44 + index * 11, linear(ctx, mx - 14, my - 8, mx + 14, my + 8, [[0, rgba('#e8f1bc', 0.7)], [0.5, rgba('#8bbb93', 0.72)], [1, rgba('#477e7a', 0.78)]]), 7, 0.16);
  }
  ctx.restore();
  ctx.save();
  buttressL();
  softStroke(ctx, C.blueDeep, 0.4, 1.7);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[99, 402], [103, 320], [113, 270], [130, 247]], C.cream, 0.46, 1.25);

  const capL: Point[] = [[97, 262], [107, 242], [129, 232], [150, 238], [159, 254], [148, 267], [120, 271], [102, 270]];
  fillPoly(ctx, capL, linear(ctx, 98, 234, 158, 270, [
    [0, '#fffbea'],
    [0.28, '#f5ddb5'],
    [0.56, '#dbb991'],
    [0.8, '#a99390'],
    [1, '#6d7088']
  ]), C.blueDeep, 1.35, 0.42);
  strokeCurve(ctx, [[103, 259], [112, 243], [131, 236], [148, 241]], C.cream, 0.56, 1.3);
  fillBlob(ctx, 128, 236, 17, 7, 0x9a46, linear(ctx, 110, 228, 146, 244, [[0, '#e9f1be'], [0.5, '#8ebd96'], [1, '#4a807c']]), 7, 0.16);
  drawLeaf(ctx, 144, 237, 15, 4.8, -0.7, '#e8f0bd', '#84b991', '#417b7a', true);

  const buttressR = (): void => {
    ctx.beginPath();
    ctx.moveTo(441, 412);
    ctx.bezierCurveTo(445, 362, 447, 312, 452, 272);
    ctx.quadraticCurveTo(459, 250, 476, 244);
    ctx.quadraticCurveTo(495, 250, 501, 280);
    ctx.bezierCurveTo(508, 322, 512, 366, 517, 412);
    ctx.quadraticCurveTo(480, 418, 441, 412);
    ctx.closePath();
  };
  ctx.save();
  buttressR();
  ctx.fillStyle = linear(ctx, 442, 248, 518, 414, [
    [0, '#fff1d6'],
    [0.18, '#ebcda2'],
    [0.42, '#cfaf8d'],
    [0.64, '#ac948f'],
    [0.82, '#7c7a92'],
    [1, '#4b5672']
  ]);
  ctx.fill();
  ctx.clip();
  drawRoughStoneBlocks(ctx, 442, 256, 78, 158, 6, 0x9a48, ['#f1d8af', '#e4c49c', '#cfac8a', '#b39589', '#99878f'], '#5a6a85');
  softGlow(ctx, 456, 310, 38, 82, C.cream, 0.34);
  softGlow(ctx, 516, 360, 42, 88, C.purpleShadow, 0.48);
  softGlow(ctx, 478, 412, 52, 15, C.blueDeep, 0.34);
  for (let index = 0; index < 4; index += 1) {
    const mx = 466 + index * 13;
    const my = 396 + (index % 2) * 8;
    fillBlob(ctx, mx, my, 12, 8, 0x9a4a + index * 11, linear(ctx, mx - 13, my - 7, mx + 13, my + 7, [[0, rgba('#e5f0bc', 0.68)], [0.5, rgba('#89b992', 0.7)], [1, rgba('#447b78', 0.76)]]), 7, 0.16);
  }
  ctx.restore();
  ctx.save();
  buttressR();
  softStroke(ctx, C.blueDeep, 0.42, 1.7);
  ctx.stroke();
  ctx.restore();
  strokeCurve(ctx, [[452, 392], [453, 320], [460, 276], [476, 250]], C.cream, 0.42, 1.2);
  const capR: Point[] = [[448, 260], [461, 240], [485, 233], [504, 249], [513, 276], [487, 268], [459, 270]];
  fillPoly(ctx, capR, linear(ctx, 450, 234, 512, 274, [
    [0, '#fff6df'],
    [0.28, '#eed5ae'],
    [0.56, '#d2b18e'],
    [0.8, '#a08f94'],
    [1, '#666c86']
  ]), C.blueDeep, 1.35, 0.42);
  strokeCurve(ctx, [[456, 259], [465, 242], [485, 236], [501, 249]], C.cream, 0.52, 1.25);
  fillBlob(ctx, 489, 238, 14, 6, 0x9a4c, linear(ctx, 474, 230, 505, 246, [[0, '#e4efba'], [0.5, '#8aba93'], [1, '#467c79']]), 7, 0.14);

  const banner = (bx: number, seed: number): void => {
    const cloth = (): void => {
      ctx.beginPath();
      ctx.moveTo(bx - 12, 254);
      ctx.lineTo(bx + 12, 254);
      ctx.bezierCurveTo(bx + 11, 274, bx + 13, 292, bx + 11, 308);
      ctx.lineTo(bx + 1, 326);
      ctx.lineTo(bx, 316);
      ctx.lineTo(bx - 1, 326);
      ctx.lineTo(bx - 11, 308);
      ctx.bezierCurveTo(bx - 13, 292, bx - 11, 274, bx - 12, 254);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(3.5, 4.5);
    cloth();
    ctx.fillStyle = rgba(C.blueDeep, 0.26);
    ctx.fill();
    ctx.restore();
    ctx.save();
    cloth();
    ctx.fillStyle = linear(ctx, bx - 12, 254, bx + 12, 324, [
      [0, '#ffd4bd'],
      [0.24, C.coralLight],
      [0.52, C.coral],
      [0.78, C.coralDeep],
      [1, '#69445e']
    ]);
    ctx.fill();
    ctx.clip();
    softGlow(ctx, bx - 8, 282, 18, 40, C.ivory, 0.34);
    softGlow(ctx, bx + 12, 318, 19, 34, C.purpleShadow, 0.42);
    strokeCurve(ctx, [[bx - 6, 256], [bx - 8, 284], [bx - 4, 310]], C.cream, 0.36, 1.2);
    strokeCurve(ctx, [[bx + 4, 256], [bx + 6, 286], [bx + 3, 312]], C.coralDeep, 0.36, 1.15);
    oval(ctx, bx, 296, 16, 12, rgba(C.goldLight, 0.16));
    ctx.restore();
    ctx.save();
    cloth();
    softStroke(ctx, C.coralDeep, 0.5, 1.35);
    ctx.stroke();
    ctx.restore();
    strokeCurve(ctx, [[bx - 9, 260], [bx - 9, 287], [bx - 8, 307], [bx - 1, 321]], C.goldLight, 0.56, 1.15);
    strokeCurve(ctx, [[bx + 9, 260], [bx + 9, 287], [bx + 8, 307], [bx + 1, 321]], C.goldLight, 0.48, 1.1);
    softGlow(ctx, bx, 286, 18, 17, C.goldLight, 0.34);
    fillPoly(ctx, [[bx - 9, 294], [bx - 3, 275], [bx + 2, 288], [bx + 7, 276], [bx + 10, 294], [bx, 302]], linear(ctx, bx - 9, 274, bx + 10, 302, [[0, C.ivory], [0.4, C.goldLight], [0.78, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0.42);
    strokeCurve(ctx, [[bx - 5, 292], [bx - 3, 281], [bx, 293]], C.ivory, 0.56, 1);
    oval(ctx, bx + 1, 267, 2.8, 2.8, radial(ctx, bx, 266, 0.1, 3.5, [[0, C.ivory], [0.5, C.goldLight], [1, C.goldDeep]]), C.goldDeep, 0.7, 0, 0.38);
    fillRound(ctx, bx - 17, 248, 34, 5.4, 2.7, linear(ctx, bx - 17, 248, bx + 17, 253.4, [[0, C.ivory], [0.36, C.goldLight], [0.7, C.gold], [1, C.woodDeep]]), C.goldDeep, 0.95, 0.42);
    for (const endX of [bx - 17, bx + 17]) {
      oval(ctx, endX, 250.6, 3.6, 3.6, radial(ctx, endX - 1, 249.6, 0.2, 4.3, [[0, C.ivory], [0.42, C.goldLight], [0.8, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.8, 0, 0.38);
    }
    void seed;
  };
  banner(174, 0x9a50);
  banner(426, 0x9a51);

  softGlow(ctx, 300, 222, 66, 62, C.goldLight, 0.32);
  oval(ctx, 304, 227, 44, 44, radial(ctx, 304, 227, 6, 46, [[0, rgba(C.blueDeep, 0.34)], [0.5, rgba(C.blueDeep, 0.22)], [1, rgba(C.blueDeep, 0)]]));
  oval(ctx, 300, 222, 41, 41, linear(ctx, 265, 188, 336, 258, [
    [0, '#fffbe9'],
    [0.2, '#ffeeb6'],
    [0.44, C.gold],
    [0.68, C.amber],
    [0.86, '#916b60'],
    [1, '#504e6b']
  ]), C.goldDeep, 1.5, 0, 0.5);
  oval(ctx, 300, 222, 36, 36, linear(ctx, 300, 222, 300, 222, [[0, rgba(C.ivory, 0)], [1, rgba(C.ivory, 0)]]), C.goldDeep, 1.05, 0, 0.42);
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * TAU + 0.16;
    const rx = 300 + Math.cos(angle) * 38;
    const ry = 222 + Math.sin(angle) * 38;
    oval(ctx, rx, ry, 2.15, 2.15, radial(ctx, rx - 0.6, ry - 0.6, 0.1, 2.8, [[0, C.ivory], [0.42, C.goldLight], [0.8, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.7, 0, 0.4);
  }
  strokeCurve(ctx, [[268, 211], [276, 194], [293, 186], [310, 188]], C.cream, 0.6, 1.45);
  strokeCurve(ctx, [[325, 245], [314, 254], [300, 257]], C.blueDeep, 0.32, 1.25);
  oval(ctx, 300, 222, 32, 32, radial(ctx, 291, 212, 2, 38, [
    [0, '#94aab0'],
    [0.3, '#6b8192'],
    [0.64, '#475b76'],
    [0.88, '#31425d'],
    [1, '#27354e']
  ]), C.goldDeep, 1.2, 0, 0.46);
  fillPoly(ctx, [[300, 195], [286, 199], [276, 212], [292, 212]], linear(ctx, 276, 195, 300, 214, [[0, '#fffdf0'], [0.45, '#fff0b8'], [1, C.gold]]));
  fillPoly(ctx, [[300, 195], [316, 205], [314, 214], [292, 212]], linear(ctx, 294, 196, 316, 216, [[0, C.ivory], [0.38, C.goldLight], [0.78, C.gold], [1, C.amber]]));
  fillPoly(ctx, [[276, 212], [292, 212], [296, 230], [278, 232]], linear(ctx, 277, 211, 297, 233, [[0, C.goldLight], [0.48, C.gold], [1, C.coralLight]]));
  fillPoly(ctx, [[292, 212], [314, 214], [310, 236], [296, 230]], linear(ctx, 294, 212, 312, 237, [[0, '#fffbea'], [0.35, C.goldLight], [0.7, C.gold], [1, C.amber]]));
  fillPoly(ctx, [[314, 214], [323, 224], [311, 242], [310, 236]], linear(ctx, 312, 214, 323, 242, [[0, C.gold], [0.42, C.amber], [0.78, C.coral], [1, C.coralDeep]]));
  fillPoly(ctx, [[278, 232], [296, 230], [310, 236], [294, 246]], linear(ctx, 280, 230, 311, 247, [[0, C.coralLight], [0.42, C.coral], [0.78, C.coralDeep], [1, '#67465f']]));
  fillPoly(ctx, [[296, 230], [310, 236], [311, 242], [294, 246]], linear(ctx, 296, 230, 312, 247, [[0, C.amber], [0.42, C.coralDeep], [0.8, '#6d495f'], [1, C.purpleShadow]]));
  strokeCurve(ctx, [[300, 195], [292, 212], [296, 230], [294, 246]], C.cream, 0.55, 1.1);
  strokeCurve(ctx, [[292, 212], [314, 214]], C.ivory, 0.5, 1.05);
  strokeCurve(ctx, [[314, 214], [310, 236], [311, 242]], C.blueDeep, 0.36, 1.05);
  strokeCurve(ctx, [[278, 232], [296, 230], [310, 236]], C.cream, 0.42, 1);
  strokeCurve(ctx, [[291, 212], [294, 230], [294, 246]], C.goldLight, 0.42, 1);
  drawSparkle(ctx, 291, 204, 4.8, C.ivory, 0.88, 0.14);
  drawSparkle(ctx, 306, 222, 2.7, C.cream, 0.76, 0.2);
  drawLeaf(ctx, 259, 220, 18, 5.6, -2.92, C.goldLight, C.gold, C.terracotta, true);
  drawLeaf(ctx, 265, 231, 15, 5, -2.52, C.ivory, C.goldLight, C.goldDeep, true);
  drawLeaf(ctx, 341, 220, 18, 5.6, -0.22, C.goldLight, C.gold, C.terracotta, true);
  drawLeaf(ctx, 335, 231, 15, 5, -0.62, C.ivory, C.goldLight, C.goldDeep, true);

  fillPoly(ctx, [[277, 258], [323, 258], [336, 278], [264, 278]], linear(ctx, 264, 258, 336, 278, [
    [0, '#fff5dc'],
    [0.28, '#eed2a4'],
    [0.56, '#cfac89'],
    [0.78, '#9c8b91'],
    [1, '#5f6882']
  ]), C.blueDeep, 1.3, 0.42);
  strokeCurve(ctx, [[272, 273], [285, 264], [300, 271], [315, 264], [328, 273]], C.goldDeep, 0.48, 1.2);
  oval(ctx, 286, 271, 2.2, 2.2, radial(ctx, 285.4, 270.4, 0.1, 2.9, [[0, C.ivory], [0.5, C.goldLight], [1, C.goldDeep]]));
  oval(ctx, 314, 271, 2.2, 2.2, radial(ctx, 313.4, 270.4, 0.1, 2.9, [[0, C.ivory], [0.5, C.goldLight], [1, C.goldDeep]]));

  const entryOuter = (inset: number): void => {
    const left = 246 + inset;
    const right = 354 - inset;
    const top = 278 + inset * 1.2;
    const spring = 337;
    ctx.beginPath();
    ctx.moveTo(left, 410);
    ctx.lineTo(left, spring);
    ctx.bezierCurveTo(left, spring - (spring - top) * 0.56, left + (right - left) * 0.22, top, cx, top);
    ctx.bezierCurveTo(right - (right - left) * 0.22, top, right, spring - (spring - top) * 0.56, right, spring);
    ctx.lineTo(right, 410);
    ctx.closePath();
  };
  ctx.save();
  entryOuter(0);
  ctx.fillStyle = linear(ctx, 246, 274, 354, 410, [
    [0, '#fff7df'],
    [0.24, '#f2d3a2'],
    [0.52, '#cead8d'],
    [0.78, '#8b8594'],
    [1, '#5a637c']
  ]);
  ctx.fill();
  softStroke(ctx, C.blueDeep, 0.38, 1.6);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  entryOuter(12);
  ctx.fillStyle = linear(ctx, 258, 290, 342, 411, [
    [0, '#ffeab0'],
    [0.18, '#eeb173'],
    [0.42, '#b26e58'],
    [0.68, '#744b55'],
    [0.88, '#423f58'],
    [1, '#273449']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, 300, 342, 68, 76, C.goldLight, 0.42);
  for (const leafX of [260, 298]) {
    fillRound(ctx, leafX, 306, 40, 104, 12, linear(ctx, leafX, 306, leafX + 40, 410, [
      [0, '#edb175'],
      [0.34, '#b66c55'],
      [0.68, '#734957'],
      [1, '#343b52']
    ]), '#533c4e', 1.1, 0.4);
    softGlow(ctx, leafX + 17, 337, 23, 27, C.goldLight, 0.46);
    fillRound(ctx, leafX + 7, 315, 26, 42, 12, linear(ctx, leafX + 7, 315, leafX + 33, 357, [
      [0, '#fff7dc'],
      [0.26, '#ffe6a0'],
      [0.62, '#eaa45b'],
      [0.86, '#9d6255'],
      [1, '#5a4b5c']
    ]), C.goldDeep, 1.05, 0.4);
    strokeCurve(ctx, [[leafX + 20, 317], [leafX + 20, 355]], C.woodDeep, 0.47, 1.1);
    strokeCurve(ctx, [[leafX + 9, 336], [leafX + 31, 336]], C.woodDeep, 0.42, 1.05);
    strokeCurve(ctx, [[leafX + 9, 321], [leafX + 15, 317], [leafX + 23, 318]], C.ivory, 0.54, 1.15);
    for (let plank = 0; plank < 4; plank += 1) {
      const lineX = leafX + 5 + plank * 10;
      strokeCurve(ctx, [[lineX, 362], [lineX + 0.8, 384], [lineX - 0.5, 406]], '#4d3d53', 0.27, 1);
    }
    oval(ctx, leafX + (leafX < 300 ? 34 : 6), 373, 4.4, 4.4, radial(ctx, leafX + 33, 372, 0.1, 5, [[0, '#fffce9'], [0.35, C.goldLight], [0.72, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.85, 0, 0.44);
    oval(ctx, leafX + (leafX < 300 ? 34 : 6) + 0.8, 374.5, 2.2, 1.5, rgba(C.woodDeep, 0.42));
  }
  fillRound(ctx, 256, 402, 88, 10, 3, linear(ctx, 256, 402, 344, 412, [[0, '#f4d6a4'], [0.42, '#b39182'], [1, '#4b536d']]), C.blueDeep, 1, 0.34);
  ctx.restore();
  ctx.save();
  entryOuter(12);
  softStroke(ctx, C.blueDeep, 0.42, 1.5);
  ctx.stroke();
  ctx.restore();
  for (let index = 1; index <= 6; index += 1) {
    const angle = Math.PI + (index / 7) * Math.PI;
    const innerX = cx + Math.cos(angle) * 46;
    const innerY = 337 + Math.sin(angle) * 49;
    const outerX = cx + Math.cos(angle) * 57;
    const outerY = 337 + Math.sin(angle) * 62;
    strokeCurve(ctx, [[innerX, innerY], [outerX, outerY]], C.blueDeep, 0.3, 1.05);
  }
  fillPoly(ctx, [[291, 275], [309, 275], [313, 287], [300, 293], [287, 287]], linear(ctx, 285, 275, 314, 293, [[0, C.ivory], [0.35, '#f7dfb0'], [0.7, '#c9a585'], [1, '#7a7188']]), C.goldDeep, 1, 0.42);
  drawSparkle(ctx, 300, 282, 4.1, C.ivory, 0.8, 0.12);
  drawFlowerBed(ctx, 112, 417, 92, 26, 0x9a60, ['#f8d6c5', '#ffe39c', '#f3b28d'], ['#f8e2c0', '#d9b388', '#aa8f85', '#6a7188'], 7);
  drawFlowerBed(ctx, 396, 417, 92, 26, 0x9a61, ['#f8d6c5', '#ffe39c', '#f3b28d'], ['#f8e2c0', '#d9b388', '#aa8f85', '#6a7188'], 7);
  drawBrazier(ctx, 216, 394, 1.02, 0x9a62);
  drawBrazier(ctx, 384, 394, 1.02, 0x9a63);
  drawStoneSteps(ctx, cx, 429, 148, 3, '#fff1d4', '#c9b59c', '#62657c');
  drawIvyVine(ctx, [[92, 400], [90, 368], [97, 338], [92, 308], [100, 280]], 0x9a64, 1.05, 3);
  drawIvyVine(ctx, [[510, 398], [512, 362], [505, 332], [510, 300], [503, 274]], 0x9a65, 1, 2);
  softGlow(ctx, 214, 354, 48, 58, C.goldLight, 0.17);
  softGlow(ctx, 386, 352, 48, 58, C.goldLight, 0.16);
  drawSparkle(ctx, 242, 278, 3.6, C.ivory, 0.66);
  drawSparkle(ctx, 357, 254, 3.1, C.goldLight, 0.6);
}

function drawMuseumBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = height - 19;
  drawBuildingShadow(ctx, cx, baseY, 540);
  softGlow(ctx, 128, 104, 190, 166, C.goldLight, 0.16);
  softGlow(ctx, 486, 310, 142, 142, C.blueDeep, 0.14);
  softGlow(ctx, cx, 214, 248, 94, C.cream, 0.12);

  oval(ctx, 314, 180, 108, 18, rgba(C.blueDeep, 0.16));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(204, 188);
  ctx.bezierCurveTo(206, 128, 246, 82, cx, 82);
  ctx.bezierCurveTo(354, 82, 394, 128, 396, 188);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 202, 76, 402, 186, [
    [0, '#fffbe9'],
    [0.14, '#d8e8cc'],
    [0.34, '#9bc9b6'],
    [0.56, '#66a7a4'],
    [0.78, '#417f8b'],
    [0.92, '#345d77'],
    [1, '#2d435f']
  ]);
  ctx.fill();
  ctx.clip();
  fillBlob(ctx, 254, 130, 34, 43, 0x9b01, rgba(C.cream, 0.34), 8, 0.16);
  fillBlob(ctx, 354, 148, 33, 42, 0x9b02, rgba(C.blueDeep, 0.24), 8, 0.15);
  fillBlob(ctx, 306, 102, 28, 22, 0x9b03, rgba(C.sagePale, 0.4), 8, 0.16);
  for (let index = 0; index < 7; index += 1) {
    const spread = (index - 3) / 3;
    ctx.beginPath();
    ctx.moveTo(cx, 83);
    ctx.quadraticCurveTo(cx + spread * 42, 116, cx + spread * 86, 183);
    softStroke(ctx, index < 3 ? C.ivory : C.blueDeep, index < 3 ? 0.38 : 0.34, 1.35);
    ctx.stroke();
  }
  strokeCurve(ctx, [[214, 162], [232, 120], [264, 94], [292, 85]], C.ivory, 0.58, 1.6);
  softGlow(ctx, 380, 176, 50, 48, C.purpleShadow, 0.34);
  ctx.restore();
  fillRound(ctx, 268, 49, 64, 32, 8, linear(ctx, 268, 49, 332, 81, [[0, '#fff8e4'], [0.32, '#ebd3ac'], [0.66, '#b49f96'], [1, '#59657e']]), C.blueDeep, 1.2, 0.36);
  fillPoly(ctx, [[264, 50], [336, 50], [322, 37], [278, 37]], linear(ctx, 264, 37, 336, 50, [[0, '#fff1d2'], [0.45, '#e3bd8d'], [1, '#8c7c8c']]), C.blueDeep, 1.1, 0.38);
  fillRound(ctx, 285, 53, 12, 20, 6, linear(ctx, 285, 53, 297, 73, [[0, '#fffbe7'], [0.4, '#ffe1a1'], [0.82, '#d79a5e'], [1, '#815c66']]), C.goldDeep, 0.9, 0.4);
  fillRound(ctx, 303, 53, 12, 20, 6, linear(ctx, 303, 53, 315, 73, [[0, '#fff6d8'], [0.4, '#efcc90'], [0.82, '#bd825b'], [1, '#61536a']]), C.goldDeep, 0.9, 0.4);
  oval(ctx, 300, 34, 4.3, 4.3, radial(ctx, 299, 33, 0.1, 5, [[0, C.ivory], [0.35, C.goldLight], [0.75, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.8, 0, 0.42);
  strokeCurve(ctx, [[300, 30], [300, 20]], C.goldDeep, 0.6, 1.5);
  oval(ctx, 300, 68, 19, 10, radial(ctx, 294, 64, 1, 24, [[0, '#fffdee'], [0.28, '#ffe7aa'], [0.58, '#9cc7c4'], [0.84, '#406d83'], [1, '#2d4662']]), C.goldDeep, 1.25, 0, 0.46);
  strokeCurve(ctx, [[284, 66], [293, 60], [303, 61]], C.ivory, 0.62, 1.3);
  strokeCurve(ctx, [[300, 58], [300, 78]], C.blueDeep, 0.32, 1.05);
  softGlow(ctx, 300, 35, 20, 17, C.goldLight, 0.46);

  const wing = (mirror: boolean): void => {
    const points: Point[] = mirror
      ? [[534, 389], [530, 270], [520, 246], [442, 240], [430, 252], [424, 389]]
      : [[66, 389], [70, 270], [80, 246], [158, 240], [170, 252], [176, 389]];
    fillPoly(ctx, points, linear(ctx, mirror ? 534 : 66, 244, mirror ? 424 : 176, 390, [
      [0, mirror ? '#d7dfd3' : '#fff7e3'],
      [0.24, '#f1d7aa'],
      [0.52, '#d5b593'],
      [0.78, '#9a919c'],
      [1, '#5e6880']
    ]), C.blueDeep, 1.25, 0.36);
    ctx.save();
    polygonPath(ctx, points);
    ctx.clip();
    drawMasonry(ctx, 66, 244, 110, 146, 6, mirror ? 0x9b12 : 0x9b11, C.blueDeep, 0.25);
    softGlow(ctx, mirror ? 474 : 126, 372, 70, 82, C.blueDeep, 0.29);
    ctx.restore();
    const winX = mirror ? 502 : 98;
    for (let index = 0; index < 2; index += 1) {
      const wx = winX + index * (mirror ? -34 : 34);
      fillRound(ctx, wx - 1, 274, 26, 64, 12, linear(ctx, wx, 274, wx + 23, 338, [[0, C.cream], [0.4, '#e6c99f'], [1, '#8d8594']]), C.blueDeep, 1.15, 0.36);
      fillRound(ctx, wx + 3, 283, 18, 47, 8, linear(ctx, wx + 3, 283, wx + 21, 330, [
        [0, '#bde8e4'],
        [0.28, '#79c0ca'],
        [0.56, '#d5e4c3'],
        [0.78, '#efc27a'],
        [1, '#9e6d61']
      ]), C.goldDeep, 0.95, 0.38);
      strokeCurve(ctx, [[wx + 8, 288], [wx + 15, 300], [wx + 15, 313]], C.ivory, 0.56, 1.25);
      strokeCurve(ctx, [[wx + 12, 285], [wx + 12, 327]], C.woodDeep, 0.34, 1);
    }
    fillRound(ctx, mirror ? 460 : 62, 242, 80, 8, 3.5, linear(ctx, mirror ? 460 : 62, 242, mirror ? 540 : 142, 250, [[0, C.ivory], [0.38, '#f3d8aa'], [0.72, '#c9aa8a'], [1, '#697187']]), C.blueDeep, 1.05, 0.34);
  };
  wing(false);
  wing(true);

  fillRound(ctx, 104, 238, 392, 153, 9, linear(ctx, 102, 238, 498, 391, [
    [0, '#fff8e5'],
    [0.2, '#f6e0b7'],
    [0.46, '#e0c19b'],
    [0.7, '#b49c9a'],
    [0.88, '#837f96'],
    [1, '#58627c']
  ]), C.blueDeep, 1.25, 0.34);
  ctx.save();
  roundRectPath(ctx, 104, 238, 392, 153, 9);
  ctx.clip();
  softGlow(ctx, 150, 254, 122, 106, C.cream, 0.28);
  softGlow(ctx, 490, 368, 122, 136, C.blueDeep, 0.35);
  drawMasonry(ctx, 106, 244, 388, 146, 7, 0x9b20, C.blueDeep, 0.24);
  ctx.restore();
  const archedOpening = (x: number, top: number, openingWidth: number, bottom: number): void => {
    const half = openingWidth / 2;
    ctx.beginPath();
    ctx.moveTo(x - half, bottom);
    ctx.lineTo(x - half, top + half);
    ctx.bezierCurveTo(x - half, top + half * 0.38, x - half * 0.48, top, x, top);
    ctx.bezierCurveTo(x + half * 0.48, top, x + half, top + half * 0.38, x + half, top + half);
    ctx.lineTo(x + half, bottom);
    ctx.closePath();
  };
  for (const wx of [144, 210, 390, 456]) {
    ctx.save();
    archedOpening(wx, 279, 26, 344);
    ctx.fillStyle = linear(ctx, wx - 14, 279, wx + 14, 344, [
      [0, C.ivory],
      [0.22, '#d7c5a3'],
      [0.48, '#9d9599'],
      [0.76, '#68768f'],
      [1, '#43516d']
    ]);
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = linear(ctx, wx - 10, 285, wx + 10, 342, [
      [0, '#c5eae4'],
      [0.24, '#7ec5ce'],
      [0.48, '#f8dca2'],
      [0.72, '#e19864'],
      [1, '#775269']
    ]);
    ctx.fillRect(wx - 10, 285, 20, 59);
    softGlow(ctx, wx + 3, 320, 9, 28, C.goldLight, 0.44);
    strokeCurve(ctx, [[wx - 6, 289], [wx + 3, 302], [wx + 3, 328]], C.ivory, 0.58, 1.25);
    ctx.restore();
    ctx.save();
    archedOpening(wx, 279, 26, 344);
    softStroke(ctx, C.blueDeep, 0.38, 1.15);
    ctx.stroke();
    ctx.restore();
    strokeCurve(ctx, [[wx, 283], [wx, 344]], C.woodDeep, 0.34, 1);
    strokeCurve(ctx, [[wx - 11, 311], [wx + 11, 311]], C.woodDeep, 0.3, 1);
  }
  ctx.save();
  archedOpening(cx, 287, 58, 389);
  ctx.fillStyle = linear(ctx, 270, 287, 330, 389, [
    [0, '#fff3cf'],
    [0.2, '#e5c595'],
    [0.44, '#9ea7a0'],
    [0.7, '#5e787f'],
    [1, '#354c61']
  ]);
  ctx.fill();
  ctx.clip();
  softGlow(ctx, cx, 338, 34, 48, C.goldLight, 0.44);
  fillRound(ctx, 273, 337, 26, 54, 5, linear(ctx, 273, 337, 299, 391, [[0, '#e6bc8a'], [0.34, '#b88169'], [0.7, '#6b6071'], [1, '#37455c']]), C.goldDeep, 0.9, 0.36);
  fillRound(ctx, 301, 337, 26, 54, 5, linear(ctx, 301, 337, 327, 391, [[0, '#d8a979'], [0.32, '#9d7268'], [0.66, '#595469'], [1, '#2e3f58']]), C.blueDeep, 0.9, 0.36);
  for (const lineX of [279, 287, 295, 307, 315, 323]) {
    strokeCurve(ctx, [[lineX, 342], [lineX + 0.5, 365], [lineX - 0.3, 391]], C.blueDeep, 0.28, 1);
  }
  oval(ctx, 300, 368, 3.6, 3.6, radial(ctx, 299, 367, 0.1, 4.4, [[0, C.ivory], [0.35, C.goldLight], [0.72, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.8, 0, 0.42);
  oval(ctx, 297, 371, 1.6, 2.6, rgba(C.goldDeep, 0.55));
  oval(ctx, 303, 371, 1.6, 2.6, rgba(C.goldDeep, 0.55));
  ctx.restore();
  ctx.save();
  archedOpening(cx, 287, 58, 389);
  softStroke(ctx, C.blueDeep, 0.42, 1.45);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  archedOpening(cx, 291, 42, 337);
  softStroke(ctx, C.purpleShadow, 0.42, 1.2);
  ctx.stroke();
  ctx.restore();
  fillPoly(ctx, [[278, 292], [282, 304], [300, 309], [318, 304], [322, 292], [311, 296], [300, 300], [289, 296]], linear(ctx, 278, 292, 322, 309, [[0, '#fffbe7'], [0.35, C.goldLight], [0.7, C.gold], [1, C.goldDeep]]), C.goldDeep, 0.9, 0.4);
  softGlow(ctx, cx, 304, 26, 25, C.goldLight, 0.44);

  const columnXs = [112, 176, 244, 356, 424, 488];
  for (const columnX of columnXs) {
    softGlow(ctx, columnX + 11, 318, 14, 76, C.blueDeep, 0.25);
    fillPoly(ctx, [[columnX - 10, 260], [columnX + 10, 260], [columnX + 12, 367], [columnX - 12, 367]], linear(ctx, columnX - 12, 258, columnX + 13, 368, [
      [0, '#fffbe8'],
      [0.18, '#f5dfb6'],
      [0.42, '#e0c098'],
      [0.63, '#c1a28e'],
      [0.82, '#928b99'],
      [1, '#5c6881']
    ]), C.blueDeep, 1.15, 0.34);
    for (let flute = -2; flute <= 2; flute += 1) {
      const fx = columnX + flute * 3.7;
      strokeCurve(ctx, [[fx, 261], [fx + 0.6, 314], [fx + flute * 0.35, 364]], flute < 0 ? C.cream : C.blueDeep, flute < 0 ? 0.46 : 0.26, 1.05);
      strokeCurve(ctx, [[fx + 1.5, 263], [fx + 2.1, 316], [fx + 1.2, 363]], C.goldDeep, 0.18, 0.9);
    }
    fillRound(ctx, columnX - 15, 252, 30, 8, 3.6, linear(ctx, columnX - 15, 252, columnX + 15, 260, [[0, '#fffbe9'], [0.36, '#f1d8ae'], [0.72, '#bd9d8a'], [1, '#6a7188']]), C.goldDeep, 1.05, 0.38);
    fillPoly(ctx, [[columnX - 13, 255], [columnX - 10, 263], [columnX + 10, 263], [columnX + 13, 255]], linear(ctx, columnX - 13, 255, columnX + 13, 263, [[0, '#e8c99e'], [0.45, '#c8a38d'], [1, '#736e85']]));
    oval(ctx, columnX - 10, 256, 4.2, 4.2, radial(ctx, columnX - 11, 255, 0.1, 5, [[0, C.ivory], [0.45, '#f1d4a5'], [1, '#9a8791']]), C.goldDeep, 0.8, 0, 0.36);
    oval(ctx, columnX + 10, 256, 4.2, 4.2, radial(ctx, columnX + 9, 255, 0.1, 5, [[0, C.cream], [0.45, '#d4b492'], [1, '#77758a']]), C.blueDeep, 0.8, 0, 0.34);
    softGlow(ctx, columnX + 7, 270, 8, 15, C.goldLight, 0.3);
    fillRound(ctx, columnX - 14, 365, 28, 7, 3.2, linear(ctx, columnX - 14, 365, columnX + 14, 372, [[0, '#fff7e4'], [0.4, '#e7caa0'], [0.74, '#b79c8e'], [1, '#647089']]), C.blueDeep, 1.05, 0.36);
    fillRound(ctx, columnX - 17, 372, 34, 9, 4.2, linear(ctx, columnX - 17, 372, columnX + 17, 381, [[0, '#fffbe9'], [0.34, '#ebd0a6'], [0.68, '#bea090'], [1, '#5d6881']]), C.blueDeep, 1.15, 0.38);
    strokeCurve(ctx, [[columnX - 13, 376], [columnX, 374.5], [columnX + 13, 376]], C.ivory, 0.55, 1.15);
  }
  fillPoly(ctx, [[66, 211], [534, 211], [518, 245], [82, 245]], linear(ctx, 70, 210, 530, 246, [
    [0, '#fffbe9'],
    [0.2, '#f7e1b9'],
    [0.46, '#e6c69e'],
    [0.68, '#c5a596'],
    [0.86, '#8e879b'],
    [1, '#5c6881']
  ]), C.blueDeep, 1.35, 0.36);
  strokeCurve(ctx, [[78, 217], [300, 215.5], [522, 217]], C.ivory, 0.62, 1.45);
  strokeCurve(ctx, [[86, 235], [300, 233.5], [514, 235]], C.blueDeep, 0.34, 1.15);
  for (let x = 106; x <= 494; x += 15) {
    fillRound(ctx, x - 4.5, 226, 9, 10, 2.5, linear(ctx, x - 4.5, 226, x + 4.5, 236, [[0, '#fff8e2'], [0.48, '#efd5aa'], [1, '#8d8697']]), C.goldDeep, 0.75, 0.32);
  }
  fillPoly(ctx, [[66, 211], [534, 211], [547, 201], [53, 201]], linear(ctx, 54, 200, 546, 212, [[0, '#fffdf2'], [0.32, '#f9e3bb'], [0.68, '#d5b595'], [1, '#778099']]), C.blueDeep, 1.15, 0.34);
  strokeCurve(ctx, [[58, 203], [300, 201], [542, 203]], C.ivory, 0.58, 1.4);

  fillPoly(ctx, [[66, 209], [300, 119], [534, 209]], linear(ctx, 72, 120, 530, 210, [
    [0, '#fffbe9'],
    [0.2, '#f8e2b9'],
    [0.48, '#e7c8a0'],
    [0.72, '#c3a798'],
    [0.9, '#8f899d'],
    [1, '#5e6a84']
  ]), C.blueDeep, 1.5, 0.38);
  fillPoly(ctx, [[104, 198], [300, 137], [496, 198]], linear(ctx, 106, 138, 496, 199, [
    [0, '#f9e5be'],
    [0.34, '#e4c59e'],
    [0.68, '#bca096'],
    [1, '#70738b']
  ]), C.goldDeep, 1.05, 0.38);
  strokeCurve(ctx, [[66, 209], [300, 119], [534, 209]], C.ivory, 0.58, 1.6);
  softGlow(ctx, 188, 184, 72, 26, C.cream, 0.3);
  softGlow(ctx, 438, 200, 78, 28, C.blueDeep, 0.24);
  softGlow(ctx, cx, 182, 64, 50, C.goldLight, 0.28);
  oval(ctx, cx + 3, 183, 28, 28, radial(ctx, cx + 4, 185, 8, 30, [[0, rgba(C.blueDeep, 0.26)], [1, rgba(C.blueDeep, 0)]]));
  oval(ctx, cx, 180, 26, 26, linear(ctx, 274, 154, 326, 206, [
    [0, '#fffdf0'],
    [0.22, '#ffe9ad'],
    [0.48, '#edc170'],
    [0.72, '#b88a62'],
    [0.9, '#7f7a82'],
    [1, '#506078']
  ]), C.goldDeep, 1.4, 0, 0.44);
  oval(ctx, cx, 180, 20.5, 20.5, radial(ctx, cx - 5, 174, 1, 24, [[0, '#fffbe7'], [0.34, '#e9d4a1'], [0.7, '#a69182'], [1, '#5a6378']]), C.goldDeep, 1, 0, 0.4);
  ctx.save();
  ctx.beginPath();
  for (let index = 0; index <= 44; index += 1) {
    const t = index / 44;
    const angle = t * Math.PI * 2.35;
    const radius = 2.4 + t * 15.5;
    const px = cx + Math.cos(angle) * radius;
    const py = 180 + Math.sin(angle) * radius * 0.92;
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  softStroke(ctx, C.goldDeep, 0.62, 1.5);
  ctx.stroke();
  ctx.restore();
  for (let index = 0; index < 2; index += 1) {
    const side = index === 0 ? -1 : 1;
    const branch: Point[] = [];
    for (let step = 0; step < 6; step += 1) {
      const t = step / 5;
      branch.push([cx + side * (30 + t * 48), 188 - Math.sin(t * Math.PI * 0.94) * 16 - t * 4]);
    }
    strokeCurve(ctx, branch, C.goldDeep, 0.56, 1.35);
    for (let step = 0; step < 7; step += 1) {
      const t = (step + 0.4) / 7.4;
      const lx = cx + side * (30 + t * 48);
      const ly = 188 - Math.sin(t * Math.PI * 0.94) * 16 - t * 4;
      drawLeaf(ctx, lx, ly, 12 + step * 0.5, 4.4, side > 0 ? -1.15 + step * 0.22 : Math.PI + 1.15 - step * 0.22, C.cream, C.gold, C.goldDeep, true);
      drawLeaf(ctx, lx, ly + 2, 10 + step * 0.45, 3.9, side > 0 ? 0.85 - step * 0.2 : Math.PI - 0.85 + step * 0.2, C.ivory, C.goldLight, C.terracotta, true);
    }
  }
  drawLeaf(ctx, 270, 180, 24, 7, -2.86, C.ivory, C.gold, C.goldDeep, true);
  drawLeaf(ctx, 270, 183, 21, 6.2, -2.52, C.cream, C.gold, C.goldDeep, true);
  drawLeaf(ctx, 330, 180, 24, 7, -0.28, C.cream, C.gold, C.goldDeep, true);
  drawLeaf(ctx, 330, 183, 21, 6.2, -0.62, C.ivory, C.goldLight, C.terracotta, true);

  drawStoneSteps(ctx, cx, 429, 300, 5, '#fff3d9', '#d6bf9f', '#606981');
  fillRound(ctx, 148, 370, 38, 15, 5, linear(ctx, 148, 370, 186, 385, [[0, '#fff6df'], [0.38, '#e8cba1'], [0.74, '#b49a8d'], [1, '#656d83']]), C.blueDeep, 1.05, 0.36);
  fillRound(ctx, 414, 370, 38, 15, 5, linear(ctx, 414, 370, 452, 385, [[0, '#fff6df'], [0.38, '#e8cba1'], [0.74, '#b49a8d'], [1, '#656d83']]), C.blueDeep, 1.05, 0.36);
  drawPotPlant(ctx, 167, 382, 48, 0x9b40, ['#f4c8b3', '#f6dc92', '#f7e8bf']);
  drawPotPlant(ctx, 433, 382, 48, 0x9b41, ['#f4c8b3', '#f6dc92', '#f7e8bf']);
  drawFlowerBed(ctx, 54, 419, 86, 25, 0x9b42, ['#f8d6c5', '#ffe39c', '#f1b493'], ['#f8e2c0', '#d9b388', '#aa8f85', '#6a7188'], 6);
  drawFlowerBed(ctx, 460, 419, 86, 25, 0x9b43, ['#f8d6c5', '#ffe39c', '#f1b493'], ['#f8e2c0', '#d9b388', '#aa8f85', '#6a7188'], 6);
  drawIvyVine(ctx, [[76, 384], [74, 350], [82, 318], [76, 288]], 0x9b44, 0.95, 2);
  drawIvyVine(ctx, [[524, 386], [526, 348], [518, 322], [522, 298]], 0x9b45, 0.9, 2);
  drawSparkle(ctx, 252, 104, 4.2, C.ivory, 0.68, 0.15);
  drawSparkle(ctx, 424, 270, 3.2, C.goldLight, 0.58);
  drawSparkle(ctx, 96, 188, 3.1, C.cream, 0.56);
}

function registerWorldArtTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: TextureDrawer
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.context as Ctx;
  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.save();
  draw(ctx, width, height);
  ctx.restore();
  texture.refresh();
}

export function ensureWorldArtTextures(scene: Phaser.Scene): void {
  const tile = (key: string, draw: TextureDrawer): void => registerWorldArtTexture(scene, key, TILE_ART_SIZE, TILE_ART_SIZE, draw);
  WORLD_ART.grass.forEach((key, index) => tile(key, (ctx, w, h) => drawGrassTile(ctx, w, h, index)));
  WORLD_ART.tallGrass.forEach((key, index) => tile(key, (ctx, w, h) => drawTallGrassTile(ctx, w, h, index)));
  WORLD_ART.meadow.forEach((key, index) => tile(key, (ctx, w, h) => drawMeadowTile(ctx, w, h, index)));
  WORLD_ART.water.forEach((key, index) => tile(key, (ctx, w, h) => drawWaterTile(ctx, w, h, index)));
  WORLD_ART.path.forEach((key, index) => tile(key, (ctx, w, h) => drawPathTile(ctx, w, h, index)));
  WORLD_ART.stone.forEach((key, index) => tile(key, (ctx, w, h) => drawStoneTile(ctx, w, h, index)));
  WORLD_ART.plaza.forEach((key, index) => tile(key, (ctx, w, h) => drawPlazaTile(ctx, w, h, index)));
  WORLD_ART.caveFloor.forEach((key, index) => tile(key, (ctx, w, h) => drawCaveFloorTile(ctx, w, h, index)));
  WORLD_ART.caveWall.forEach((key, index) => tile(key, (ctx, w, h) => drawCaveWallTile(ctx, w, h, index)));
  WORLD_ART.indoor.floors.forEach((key, index) => tile(key, (ctx, w, h) => drawIndoorFloorTile(ctx, w, h, index)));
  tile(WORLD_ART.indoor.wall, (ctx, w, h) => drawIndoorWallTile(ctx, w, h));
  tile(WORLD_ART.indoor.door, (ctx, w, h) => drawIndoorDoorTile(ctx, w, h));
  WORLD_ART.trees.forEach((key, index) => registerWorldArtTexture(scene, key, 260, 300, (ctx, w, h) => drawTree(ctx, w, h, index)));
  WORLD_ART.flowers.forEach((key, index) => registerWorldArtTexture(scene, key, 160, 148, (ctx, w, h) => drawFlowerProp(ctx, w, h, index)));
  WORLD_ART.rocks.forEach((key, index) => registerWorldArtTexture(scene, key, 192, 148, (ctx, w, h) => drawRockProp(ctx, w, h, index)));
  registerWorldArtTexture(scene, WORLD_ART.props.sign, 180, 200, drawSignProp);
  registerWorldArtTexture(scene, WORLD_ART.props.lamp, 160, 256, drawLampProp);
  registerWorldArtTexture(scene, WORLD_ART.props.cave, 220, 210, drawCaveProp);
  registerWorldArtTexture(scene, WORLD_ART.props.altar.locked, 240, 224, (ctx, w, h) => drawAltarProp(ctx, w, h, 'locked'));
  registerWorldArtTexture(scene, WORLD_ART.props.altar.unlocked, 240, 224, (ctx, w, h) => drawAltarProp(ctx, w, h, 'unlocked'));
  registerWorldArtTexture(scene, WORLD_ART.props.altar.claimed, 240, 224, (ctx, w, h) => drawAltarProp(ctx, w, h, 'claimed'));
  registerWorldArtTexture(scene, WORLD_ART.props.waygate.locked, 200, 220, (ctx, w, h) => drawWaygateProp(ctx, w, h, false));
  registerWorldArtTexture(scene, WORLD_ART.props.waygate.unlocked, 200, 220, (ctx, w, h) => drawWaygateProp(ctx, w, h, true));
  registerWorldArtTexture(scene, WORLD_ART.wildHint, 64, 64, drawWildHint);
  registerWorldArtTexture(scene, WORLD_ART.buildings.house, 600, 430, drawHouseBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.lab, 600, 430, drawLabBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.center, 600, 430, drawCenterBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.mart, 600, 430, drawMartBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.gym, 600, 430, drawGymBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.museum, 600, 430, drawMuseumBuilding);
}
