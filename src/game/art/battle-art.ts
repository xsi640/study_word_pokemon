import type Phaser from 'phaser';

export type BattleArenaTheme = 'route' | 'forest' | 'cave' | 'gym' | 'lab';

const ART_WIDTH = 1280;
const ART_HEIGHT = 720;
const ART_SCALE = 2;
const TAU = Math.PI * 2;
const INK = '#2e312b';
const TEXTURE_VERSION = 'battle-arena-art-v1';

type C = CanvasRenderingContext2D;
type Rng = () => number;
type Point = readonly [number, number];
type GradientStop = readonly [number, string];
type LeafPalette = { dark: string; mid: string; light: string; glow: string; ink?: string };
type RockPalette = { light: string; mid: string; dark: string; shade: string; ink?: string };
type FernPalette = { dark: string; mid: string; light: string; stem: string; glow?: string; ink?: string };
type FlowerKind = 'daisy' | 'poppy' | 'buttercup' | 'bluebell';

const paintedArenas = new Map<BattleArenaTheme, HTMLCanvasElement>();
let grainTile: HTMLCanvasElement | null = null;
const rgbCache = new Map<string, readonly [number, number, number]>();

const mulberry32 = (seed: number): Rng => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const rand = (rng: Rng, min: number, max: number): number => min + (max - min) * rng();
const randInt = (rng: Rng, min: number, max: number): number => Math.floor(rand(rng, min, max + 1));
const pick = <T>(rng: Rng, values: readonly T[]): T => values[Math.floor(rng() * values.length)]!;
const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const hexRgb = (hex: string): readonly [number, number, number] => {
  const cached = rgbCache.get(hex);
  if (cached) return cached;
  const normalized = hex.replace('#', '');
  const value = parseInt(normalized.length === 3 ? normalized.replace(/(.)/g, '$1$1') : normalized, 16);
  const rgb = [(value >> 16) & 255, (value >> 8) & 255, value & 255] as const;
  rgbCache.set(hex, rgb);
  return rgb;
};

const rgba = (hex: string, alpha = 1): string => {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const mixHex = (a: string, b: string, t: number): string => {
  const [ar, ag, ab] = hexRgb(a);
  const [br, bg, bb] = hexRgb(b);
  const toHex = (value: number): string => Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0');
  return `#${toHex(lerp(ar, br, t))}${toHex(lerp(ag, bg, t))}${toHex(lerp(ab, bb, t))}`;
};

const linear = (ctx: C, x0: number, y0: number, x1: number, y1: number, stops: readonly GradientStop[]): CanvasGradient => {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
};

const radial = (ctx: C, cx: number, cy: number, r0: number, r1: number, stops: readonly GradientStop[]): CanvasGradient => {
  const gradient = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
};

const roundRectPath = (ctx: C, x: number, y: number, w: number, h: number, radius: number): void => {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const fillRoundRect = (ctx: C, x: number, y: number, w: number, h: number, radius: number, fill: string | CanvasGradient): void => {
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
};

const ellipsePath = (ctx: C, cx: number, cy: number, rx: number, ry: number, rotation = 0): void => {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rotation, 0, TAU);
};

const fillEllipse = (ctx: C, cx: number, cy: number, rx: number, ry: number, fill: string | CanvasGradient, rotation = 0): void => {
  ellipsePath(ctx, cx, cy, rx, ry, rotation);
  ctx.fillStyle = fill;
  ctx.fill();
};

const strokeEllipse = (ctx: C, cx: number, cy: number, rx: number, ry: number, stroke: string, lineWidth = 1, rotation = 0, start = 0, end = TAU): void => {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rotation, start, end);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
};

const fillPolygon = (ctx: C, points: readonly Point[], fill: string | CanvasGradient, stroke?: string, lineWidth = 1): void => {
  ctx.beginPath();
  ctx.moveTo(points[0]![0], points[0]![1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i]![0], points[i]![1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
};

const softEllipseGlow = (ctx: C, cx: number, cy: number, rx: number, ry: number, color: string, alpha: number): void => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = radial(ctx, 0, 0, 0, rx, [
    [0, rgba(color, alpha)],
    [0.45, rgba(color, alpha * 0.62)],
    [1, rgba(color, 0)]
  ]);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
};

const strokeWavy = (ctx: C, x0: number, y0: number, x1: number, y1: number, steps: number, amplitude: number, rng: Rng, stroke: string, lineWidth: number): void => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const offset = i === 0 || i === steps ? 0 : rand(rng, -amplitude, amplitude);
    const x = x0 + dx * t + nx * offset;
    const y = y0 + dy * t + ny * offset;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
};

const leaf = (ctx: C, x: number, y: number, length: number, width: number, angle: number, fill: string | CanvasGradient, stroke?: string, lineWidth = 1, vein?: string): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.24, -width, length * 0.7, -width * 0.92, length, 0);
  ctx.bezierCurveTo(length * 0.7, width * 0.92, length * 0.24, width, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  if (vein) {
    ctx.beginPath();
    ctx.moveTo(length * 0.08, 0);
    ctx.quadraticCurveTo(length * 0.46, -width * 0.08, length * 0.88, -width * 0.01);
    ctx.strokeStyle = vein;
    ctx.lineWidth = Math.max(0.6, lineWidth * 0.6);
    ctx.stroke();
  }
  ctx.restore();
};

const smoothPath = (ctx: C, points: readonly Point[]): void => {
  const n = points.length;
  if (n < 3) return;
  const startX = (points[n - 1]![0] + points[0]![0]) / 2;
  const startY = (points[n - 1]![1] + points[0]![1]) / 2;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  for (let i = 0; i < n; i += 1) {
    const current = points[i]!;
    const next = points[(i + 1) % n]!;
    ctx.quadraticCurveTo(current[0], current[1], (current[0] + next[0]) / 2, (current[1] + next[1]) / 2);
  }
  ctx.closePath();
};

const softRock = (ctx: C, x: number, y: number, width: number, height: number, rng: Rng, colors: RockPalette, detail = 1): void => {
  const points: Point[] = [];
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * TAU - Math.PI / 2;
    const rx = width * rand(rng, 0.42, 0.54);
    const ry = height * rand(rng, 0.43, 0.54);
    points.push([x + Math.cos(angle) * rx, y + Math.sin(angle) * ry]);
  }
  const ink = colors.ink ?? INK;
  ctx.save();
  ctx.translate(0, height * 0.08);
  ctx.fillStyle = rgba('#141b1a', 0.2);
  smoothPath(ctx, points);
  ctx.fill();
  ctx.restore();

  smoothPath(ctx, points);
  ctx.fillStyle = linear(ctx, x - width * 0.45, y - height * 0.5, x + width * 0.45, y + height * 0.55, [
    [0, colors.light],
    [0.36, colors.mid],
    [0.76, colors.dark],
    [1, colors.shade]
  ]);
  ctx.fill();
  ctx.save();
  smoothPath(ctx, points);
  ctx.clip();
  fillPolygon(ctx, [
    [x + width * 0.08, y - height * 0.52],
    [x + width * 0.56, y - height * 0.2],
    [x + width * 0.52, y + height * 0.5],
    [x - width * 0.04, y + height * 0.58],
    [x + width * 0.12, y + height * 0.06]
  ], rgba(colors.shade, 0.62));
  fillPolygon(ctx, [
    [x - width * 0.46, y - height * 0.2],
    [x - width * 0.12, y - height * 0.52],
    [x + width * 0.04, y - height * 0.1],
    [x - width * 0.3, y + height * 0.08]
  ], rgba(colors.light, 0.38));
  ctx.beginPath();
  ctx.moveTo(x - width * 0.14, y - height * 0.32);
  ctx.lineTo(x + width * 0.02, y - height * 0.04);
  ctx.lineTo(x - width * 0.08, y + height * 0.18);
  ctx.lineTo(x + width * 0.08, y + height * 0.37);
  ctx.strokeStyle = rgba(ink, 0.5);
  ctx.lineWidth = 1.3 * detail;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - width * 0.3, y - height * 0.1);
  ctx.quadraticCurveTo(x - width * 0.18, y - height * 0.15, x - width * 0.12, y - height * 0.24);
  ctx.strokeStyle = rgba(colors.light, 0.5);
  ctx.lineWidth = 2 * detail;
  ctx.stroke();
  ctx.restore();
  smoothPath(ctx, points);
  ctx.strokeStyle = rgba(ink, 0.72);
  ctx.lineWidth = 2.1 * detail;
  ctx.stroke();
};

const fern = (ctx: C, x: number, y: number, length: number, angle: number, bend: number, scale: number, colors: FernPalette, alpha = 1, detail = 1): void => {
  const ink = colors.ink ?? INK;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  const center = (t: number): Point => [t * length, bend * t * t * length];
  ctx.beginPath();
  for (let i = 0; i <= 18; i += 1) {
    const point = center(i / 18);
    if (i === 0) ctx.moveTo(point[0], point[1]);
    else ctx.lineTo(point[0], point[1]);
  }
  ctx.strokeStyle = rgba(ink, 0.55);
  ctx.lineWidth = (3.2 + scale * 1.4) * detail;
  ctx.stroke();
  ctx.strokeStyle = colors.stem;
  ctx.lineWidth = (1.7 + scale * 0.8) * detail;
  ctx.stroke();
  const pairs = Math.max(8, Math.round(11 * scale));
  for (let i = 1; i <= pairs; i += 1) {
    const t = i / (pairs + 0.6);
    const point = center(t);
    const tangent = Math.atan2(2 * bend * t, 1);
    const size = Math.sin(Math.min(1, t * 1.16) * Math.PI) * 0.78 + 0.24;
    const pinnaLength = length * 0.25 * size * (1 - t * 0.3);
    for (const side of [-1, 1]) {
      const pinAngle = tangent + side * (1.07 - t * 0.26);
      const tone = side < 0 ? colors.light : colors.mid;
      const fill = linear(ctx, point[0], point[1], point[0] + Math.cos(pinAngle) * pinnaLength, point[1] + Math.sin(pinAngle) * pinnaLength, [
        [0, colors.dark],
        [1, tone]
      ]);
      leaf(ctx, point[0], point[1], pinnaLength, pinnaLength * 0.2, pinAngle, fill, rgba(ink, 0.5), Math.max(0.8, detail * 0.95), rgba(colors.glow ?? colors.light, 0.28));
    }
  }
  const tip = center(1);
  leaf(ctx, tip[0] - 3, tip[1], length * 0.1, length * 0.024, Math.atan2(2 * bend, 1), colors.light, rgba(ink, 0.5), 0.9, rgba(colors.glow ?? colors.light, 0.3));
  ctx.restore();
};

const grassTuft = (ctx: C, x: number, y: number, scale: number, rng: Rng, colors: readonly [string, string, string], ink = INK, inkAlpha = 0.45): void => {
  const blades = randInt(rng, 5, 8);
  for (let i = 0; i < blades; i += 1) {
    const offset = rand(rng, -9, 9) * scale;
    const height = rand(rng, 14, 30) * scale;
    const lean = rand(rng, -0.9, 0.9) * height;
    const baseWidth = rand(rng, 2.5, 4.2) * scale;
    const tone = pick(rng, colors);
    ctx.beginPath();
    ctx.moveTo(x + offset - baseWidth, y + 2);
    ctx.quadraticCurveTo(x + offset - baseWidth * 0.25, y - height * 0.52, x + offset + lean, y - height);
    ctx.quadraticCurveTo(x + offset + baseWidth * 0.5, y - height * 0.46, x + offset + baseWidth, y + 2);
    ctx.closePath();
    ctx.fillStyle = tone;
    ctx.fill();
    if (inkAlpha > 0) {
      ctx.strokeStyle = rgba(ink, inkAlpha);
      ctx.lineWidth = Math.max(0.7, 0.9 * scale);
      ctx.stroke();
    }
  }
};

const flower = (ctx: C, x: number, y: number, size: number, kind: FlowerKind, rng: Rng, inkAlpha = 0.45): void => {
  const stemTop = y - size * 2.4;
  ctx.save();
  ctx.strokeStyle = rgba('#355a3c', 0.82);
  ctx.lineWidth = Math.max(1, size * 0.16);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + size * 0.55, y - size * 1.2, x + rand(rng, -0.28, 0.28) * size, stemTop);
  ctx.stroke();
  leaf(ctx, x + 1, y - size * 0.9, size * 1.65, size * 0.44, -0.65, rgba('#5f9055', 0.94), rgba(INK, 0.42), 0.8, rgba('#bad083', 0.4));
  leaf(ctx, x + 1, y - size * 1.15, size * 1.4, size * 0.4, 0.58, rgba('#4e8050', 0.94), rgba(INK, 0.42), 0.8, rgba('#bad083', 0.35));
  const fx = x;
  const fy = stemTop;
  const ink = rgba(INK, inkAlpha);
  const lw = Math.max(0.75, size * 0.085);
  if (kind === 'daisy') {
    const petals = 8;
    for (let i = 0; i < petals; i += 1) {
      const angle = (i / petals) * TAU + 0.2;
      leaf(ctx, fx, fy, size * 1.15, size * 0.31, angle, i % 2 === 0 ? '#fff8e4' : '#f5edd5', ink, lw, rgba('#c7cab8', 0.45));
    }
    fillEllipse(ctx, fx, fy, size * 0.36, size * 0.33, '#e9b84b');
    strokeEllipse(ctx, fx, fy, size * 0.36, size * 0.33, ink, lw);
    fillEllipse(ctx, fx - size * 0.1, fy - size * 0.1, size * 0.13, size * 0.1, '#fff0a4');
  } else if (kind === 'poppy') {
    const petals = 5;
    for (let i = 0; i < petals; i += 1) {
      const angle = (i / petals) * TAU + 0.1;
      const px = fx + Math.cos(angle) * size * 0.46;
      const py = fy + Math.sin(angle) * size * 0.46;
      fillEllipse(ctx, px, py, size * 0.72, size * 0.57, i % 2 === 0 ? '#d86146' : '#e47950', angle);
      strokeEllipse(ctx, px, py, size * 0.72, size * 0.57, ink, lw, angle);
      fillEllipse(ctx, px - size * 0.16, py - size * 0.2, size * 0.29, size * 0.14, rgba('#ffd18a', 0.45), angle);
    }
    fillEllipse(ctx, fx, fy, size * 0.36, size * 0.32, '#5c3a32');
    strokeEllipse(ctx, fx, fy, size * 0.36, size * 0.32, ink, lw);
    fillEllipse(ctx, fx - size * 0.09, fy - size * 0.09, size * 0.12, size * 0.1, '#efc468');
  } else if (kind === 'buttercup') {
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * TAU - Math.PI / 2;
      const px = fx + Math.cos(angle) * size * 0.43;
      const py = fy + Math.sin(angle) * size * 0.43;
      fillEllipse(ctx, px, py, size * 0.62, size * 0.48, i % 2 === 0 ? '#f4cb48' : '#f8dc64', angle);
      strokeEllipse(ctx, px, py, size * 0.62, size * 0.48, ink, lw, angle);
      fillEllipse(ctx, px - size * 0.12, py - size * 0.16, size * 0.24, size * 0.12, rgba('#fff6b3', 0.55), angle);
    }
    fillEllipse(ctx, fx, fy, size * 0.28, size * 0.24, '#d9952f');
    strokeEllipse(ctx, fx, fy, size * 0.28, size * 0.24, ink, lw);
  } else {
    for (let i = 0; i < 4; i += 1) {
      const angle = -0.8 + i * 0.55;
      const px = fx + Math.sin(i * 1.7) * size * 0.52;
      const py = fy + Math.cos(i * 1.3) * size * 0.26 - size * 0.12;
      leaf(ctx, px, py + size * 0.26, size * 0.95, size * 0.38, angle, i % 2 === 0 ? '#7989c7' : '#91a0d4', ink, lw, rgba('#dce0ff', 0.45));
      fillEllipse(ctx, px, py, size * 0.18, size * 0.22, '#5264a0');
    }
  }
  ctx.restore();
};

const mushroom = (ctx: C, x: number, y: number, size: number, cap: readonly [string, string, string], stem: readonly [string, string], spots = true, glowColor?: string): void => {
  if (glowColor) softEllipseGlow(ctx, x, y - size * 0.9, size * 3.4, size * 2.8, glowColor, 0.26);
  ctx.beginPath();
  ctx.moveTo(x - size * 0.27, y);
  ctx.quadraticCurveTo(x - size * 0.2, y - size * 0.52, x - size * 0.16, y - size * 0.86);
  ctx.lineTo(x + size * 0.16, y - size * 0.86);
  ctx.quadraticCurveTo(x + size * 0.2, y - size * 0.52, x + size * 0.3, y);
  ctx.quadraticCurveTo(x, y + size * 0.12, x - size * 0.27, y);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x - size * 0.2, y, x + size * 0.25, y, [
    [0, stem[0]],
    [0.5, stem[1]],
    [1, stem[0]]
  ]);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.68);
  ctx.lineWidth = Math.max(1, size * 0.075);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - size * 0.98, y - size * 0.7);
  ctx.bezierCurveTo(x - size * 0.86, y - size * 1.7, x + size * 0.84, y - size * 1.72, x + size * 0.98, y - size * 0.7);
  ctx.quadraticCurveTo(x + size * 0.55, y - size * 0.56, x, y - size * 0.62);
  ctx.quadraticCurveTo(x - size * 0.55, y - size * 0.55, x - size * 0.98, y - size * 0.7);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x - size, y - size * 1.6, x + size, y - size * 0.55, [
    [0, cap[0]],
    [0.5, cap[1]],
    [1, cap[2]]
  ]);
  ctx.fill();
  ctx.strokeStyle = rgba(INK, 0.74);
  ctx.lineWidth = Math.max(1, size * 0.085);
  ctx.stroke();
  if (spots) {
    const dots: readonly [number, number, number][] = [[-0.46, -1.05, 0.17], [0.15, -1.28, 0.2], [0.54, -0.92, 0.14], [-0.05, -0.88, 0.1]];
    for (const [dx, dy, r] of dots) {
      fillEllipse(ctx, x + dx * size, y + dy * size, r * size * 1.2, r * size, rgba('#fff2d2', 0.86));
    }
  }
  strokeEllipse(ctx, x - size * 0.24, y - size * 1.25, size * 0.28, size * 0.1, rgba('#ffffff', 0.28), Math.max(0.8, size * 0.07), -0.48);
};

const smoothOpenPath = (ctx: C, points: readonly Point[]): void => {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0]![0], points[0]![1]);
  for (let i = 1; i < points.length - 1; i += 1) {
    const current = points[i]!;
    const next = points[i + 1]!;
    ctx.quadraticCurveTo(current[0], current[1], (current[0] + next[0]) / 2, (current[1] + next[1]) / 2);
  }
  const last = points[points.length - 1]!;
  ctx.quadraticCurveTo(last[0], last[1], last[0], last[1]);
};

const lobedBlobPoints = (cx: number, cy: number, rx: number, ry: number, rng: Rng, count = 16, jitter = 0.12): Point[] => {
  const points: Point[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * TAU;
    const swell = i % 2 === 0 ? 1.04 : 0.92;
    const radius = swell + rand(rng, -jitter, jitter);
    points.push([cx + Math.cos(angle) * rx * radius, cy + Math.sin(angle) * ry * radius]);
  }
  return points;
};

const lobedBlobPath = (ctx: C, cx: number, cy: number, rx: number, ry: number, rng: Rng, count = 16, jitter = 0.12): void => {
  smoothPath(ctx, lobedBlobPoints(cx, cy, rx, ry, rng, count, jitter));
};

const cloud = (ctx: C, x: number, y: number, width: number, height: number, rng: Rng, colors: readonly [string, string, string], alpha = 1): void => {
  const w = width * rand(rng, 0.92, 1.08);
  const h = height * rand(rng, 0.9, 1.1);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y + h * 0.25);
  ctx.bezierCurveTo(x - w * 0.56, y - h * 0.02, x - w * 0.43, y - h * 0.26, x - w * 0.28, y - h * 0.27);
  ctx.bezierCurveTo(x - w * 0.3, y - h * 0.57, x - w * 0.06, y - h * 0.68, x + w * 0.05, y - h * 0.42);
  ctx.bezierCurveTo(x + w * 0.18, y - h * 0.72, x + w * 0.42, y - h * 0.55, x + w * 0.36, y - h * 0.23);
  ctx.bezierCurveTo(x + w * 0.54, y - h * 0.28, x + w * 0.61, y + h * 0.02, x + w * 0.44, y + h * 0.14);
  ctx.bezierCurveTo(x + w * 0.56, y + h * 0.27, x + w * 0.44, y + h * 0.43, x + w * 0.23, y + h * 0.36);
  ctx.bezierCurveTo(x + w * 0.09, y + h * 0.5, x - w * 0.22, y + h * 0.48, x - w * 0.34, y + h * 0.3);
  ctx.bezierCurveTo(x - w * 0.5, y + h * 0.34, x - w * 0.55, y + h * 0.14, x - w * 0.5, y + h * 0.25);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x - w * 0.3, y - h * 0.72, x + w * 0.24, y + h * 0.5, [
    [0, colors[0]],
    [0.52, colors[1]],
    [1, colors[2]]
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  softEllipseGlow(ctx, x - w * 0.16, y - h * 0.28, w * 0.28, h * 0.22, '#fffdf2', 0.48);
  softEllipseGlow(ctx, x + w * 0.26, y + h * 0.16, w * 0.3, h * 0.2, colors[2], 0.55);
  fillEllipse(ctx, x - w * 0.14, y - h * 0.35, w * 0.21, h * 0.16, rgba('#fffaf0', 0.26), -0.12);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.3, y + h * 0.23);
  ctx.quadraticCurveTo(x - w * 0.05, y + h * 0.32, x + w * 0.25, y + h * 0.24);
  ctx.strokeStyle = rgba(INK, 0.12);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = rgba(INK, 0.2);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
};

const canopy = (ctx: C, cx: number, cy: number, rx: number, ry: number, rng: Rng, colors: LeafPalette, detail = 1): void => {
  const ink = colors.ink ?? INK;
  fillEllipse(ctx, cx + rx * 0.08, cy + ry * 0.22, rx * 1.03, ry * 0.88, rgba('#173026', 0.2));
  const silhouette = lobedBlobPoints(cx, cy, rx, ry, rng, 16, 0.1);
  smoothPath(ctx, silhouette);
  ctx.fillStyle = linear(ctx, cx - rx * 0.75, cy - ry * 0.9, cx + rx * 0.55, cy + ry * 0.72, [
    [0, colors.light],
    [0.34, colors.mid],
    [0.78, colors.dark],
    [1, mixHex(colors.dark, ink, 0.35)]
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  softEllipseGlow(ctx, cx + rx * 0.38, cy + ry * 0.38, rx * 0.66, ry * 0.56, colors.dark, 0.55);
  for (let i = 0; i < 5; i += 1) {
    const lx = cx + rand(rng, -0.46, 0.22) * rx;
    const ly = cy + rand(rng, -0.54, 0.02) * ry;
    const lr = rand(rng, 0.22, 0.39) * rx;
    const tone = i === 0 ? colors.glow : i < 3 ? colors.mid : colors.light;
    lobedBlobPath(ctx, lx, ly, lr, lr * rand(rng, 0.62, 0.88), rng, 10, 0.12);
    ctx.fillStyle = linear(ctx, lx - lr, ly - lr * 0.7, lx + lr * 0.6, ly + lr * 0.6, [
      [0, rgba(tone, i === 0 ? 0.72 : 0.86)],
      [1, rgba(colors.mid, 0.12)]
    ]);
    ctx.fill();
    ctx.strokeStyle = rgba(ink, 0.16);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  const dabs = Math.round(18 * clamp(detail, 0.6, 1.8));
  for (let i = 0; i < dabs; i += 1) {
    const angle = rand(rng, 0, TAU);
    const distance = Math.sqrt(rng()) * 0.82;
    const lx = cx + Math.cos(angle) * rx * distance;
    const ly = cy + Math.sin(angle) * ry * distance;
    const size = rand(rng, 5, 11) * clamp(detail, 0.8, 1.3);
    const lit = Math.cos(angle) < 0.1 && Math.sin(angle) < 0.2;
    leaf(ctx, lx, ly, size, size * 0.42, rand(rng, -1.6, 1.9), lit ? colors.light : i % 3 === 0 ? colors.dark : colors.mid, rgba(ink, lit ? 0.34 : 0.24), 0.9, rgba(colors.glow, lit ? 0.48 : 0.16));
  }
  const strokes = Math.round(8 * clamp(detail, 0.6, 1.5));
  for (let i = 0; i < strokes; i += 1) {
    const sx = cx + rand(rng, -0.56, 0.42) * rx;
    const sy = cy + rand(rng, -0.6, -0.08) * ry;
    const length = rand(rng, 0.16, 0.28) * rx;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + length * 0.48, sy - sizeScaled(ry, 0.13), sx + length, sy + sizeScaled(ry, 0.04));
    ctx.strokeStyle = rgba(colors.glow, 0.36);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
  smoothPath(ctx, silhouette);
  ctx.strokeStyle = rgba(ink, 0.68);
  ctx.lineWidth = Math.max(1.8, 2.25 * clamp(detail, 0.75, 1.35));
  ctx.stroke();
};

const sizeScaled = (value: number, factor: number): number => value * factor;

type TrunkPalette = { light: string; mid: string; dark: string; shade: string; moss: string; ink?: string };

const treeRound = (ctx: C, x: number, baseY: number, trunkHeight: number, trunkWidth: number, canopyRx: number, canopyRy: number, rng: Rng, foliage: LeafPalette, trunk: TrunkPalette, detail = 1, lean = 0, groundShadow = true): void => {
  const ink = trunk.ink ?? INK;
  const topX = x + lean;
  const topY = baseY - trunkHeight;
  const canopyCy = topY - canopyRy * 0.32;
  if (groundShadow) {
    softEllipseGlow(ctx, x + trunkWidth * 0.12, baseY + 3, trunkWidth * 2.3, trunkWidth * 0.68, '#1d2d25', 0.3);
  }
  const baseHalf = trunkWidth * 0.68;
  const topHalf = trunkWidth * 0.3;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - baseHalf * 1.18, baseY + 4);
  ctx.bezierCurveTo(x - baseHalf * 0.72, baseY - trunkHeight * 0.07, x - baseHalf * 0.86, baseY - trunkHeight * 0.25, topX - topHalf, topY);
  ctx.lineTo(topX + topHalf, topY);
  ctx.bezierCurveTo(x + baseHalf * 0.82, baseY - trunkHeight * 0.26, x + baseHalf * 0.7, baseY - trunkHeight * 0.07, x + baseHalf * 1.2, baseY + 4);
  ctx.quadraticCurveTo(x + baseHalf * 0.3, baseY + trunkWidth * 0.2, x - baseHalf * 1.18, baseY + 4);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, x - baseHalf, 0, x + baseHalf, 0, [
    [0, trunk.light],
    [0.3, trunk.mid],
    [0.72, trunk.dark],
    [1, trunk.shade]
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  fillPolygon(ctx, [
    [x + baseHalf * 0.1, topY - 12],
    [x + baseHalf * 1.3, topY],
    [x + baseHalf * 1.3, baseY + 18],
    [x + baseHalf * 0.22, baseY + 18],
    [x + baseHalf * 0.34, baseY - trunkHeight * 0.38]
  ], rgba(trunk.shade, 0.58));
  fillPolygon(ctx, [
    [x - baseHalf * 0.65, baseY],
    [x - baseHalf * 0.35, baseY - trunkHeight * 0.12],
    [x - baseHalf * 0.22, baseY - trunkHeight * 0.72],
    [x - topHalf * 0.46, topY],
    [x - baseHalf * 0.14, topY],
    [x - baseHalf * 0.16, baseY - trunkHeight * 0.32]
  ], rgba(trunk.light, 0.36));
  const barkLines = Math.round(clamp(trunkWidth * 0.13, 5, 11) * clamp(detail, 0.75, 1.4));
  for (let i = 0; i < barkLines; i += 1) {
    const bx = x + rand(rng, -0.55, 0.56) * trunkWidth;
    const by = baseY - rand(rng, 0.08, 0.78) * trunkHeight;
    const length = rand(rng, 0.18, 0.44) * trunkHeight;
    strokeWavy(ctx, bx, by, bx + lean * (by - topY) / Math.max(1, trunkHeight) * -0.25 + rand(rng, -5, 5), by - length, 5, 2.4, rng, rgba(ink, rand(rng, 0.22, 0.46)), rand(rng, 1, 2));
  }
  for (let i = 0; i < 3; i += 1) {
    const kx = x + rand(rng, -0.34, 0.3) * trunkWidth;
    const ky = baseY - rand(rng, 0.22, 0.65) * trunkHeight;
    fillEllipse(ctx, kx, ky, rand(rng, 3.2, 5.4), rand(rng, 5, 8.5), rgba(trunk.shade, 0.58));
    strokeEllipse(ctx, kx, ky, 4.5, 7, rgba(ink, 0.35), 1.2);
  }
  const rootCount = 4;
  for (let i = 0; i < rootCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const spread = (0.75 + Math.floor(i / 2) * 0.38) * trunkWidth;
    ctx.beginPath();
    ctx.moveTo(x + side * trunkWidth * 0.22, baseY - trunkHeight * 0.1);
    ctx.quadraticCurveTo(x + side * spread * 0.62, baseY + 1, x + side * spread, baseY + 9 + i * 2);
    ctx.quadraticCurveTo(x + side * spread * 0.58, baseY + 12, x + side * trunkWidth * 0.18, baseY + 5);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, x, baseY - 12, x + side * spread, baseY + 12, [
      [0, trunk.mid],
      [1, trunk.shade]
    ]);
    ctx.fill();
    ctx.strokeStyle = rgba(ink, 0.66);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    fillEllipse(ctx, x + side * spread * 0.56, baseY + 5, trunkWidth * 0.18, 4.2, rgba(trunk.moss, 0.66), side * 0.2);
  }
  for (let i = 0; i < 5; i += 1) {
    fillEllipse(ctx, x + rand(rng, -0.46, 0.36) * trunkWidth, baseY - rand(rng, 0.02, 0.17) * trunkHeight, rand(rng, 7, 15), rand(rng, 3, 6), rgba(trunk.moss, rand(rng, 0.52, 0.8)), rand(rng, -0.3, 0.3));
  }
  ctx.restore();
  ctx.strokeStyle = rgba(ink, 0.74);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(topX + side * topHalf * 0.2, topY + 8);
    ctx.quadraticCurveTo(topX + side * canopyRx * 0.26, topY - 12, topX + side * canopyRx * 0.48, topY - canopyRy * 0.26);
    ctx.strokeStyle = rgba(ink, 0.68);
    ctx.lineWidth = Math.max(3.5, trunkWidth * 0.12);
    ctx.stroke();
    ctx.strokeStyle = trunk.mid;
    ctx.lineWidth = Math.max(2, trunkWidth * 0.07);
    ctx.stroke();
  }
  ctx.restore();
  canopy(ctx, topX + canopyRx * 0.02, canopyCy, canopyRx, canopyRy, rng, foliage, detail);
};

const bushCluster = (ctx: C, x: number, y: number, width: number, height: number, rng: Rng, colors: LeafPalette, detail = 1): void => {
  softEllipseGlow(ctx, x + width * 0.05, y + height * 0.16, width * 0.72, height * 0.34, '#1c3027', 0.28);
  const count = 3;
  for (let i = 0; i < count; i += 1) {
    const offset = (i - (count - 1) / 2) * width * 0.26;
    const rx = width * (i === 1 ? 0.42 : 0.34);
    const ry = height * (i === 1 ? 0.58 : 0.46);
    canopy(ctx, x + offset, y - ry * 0.4 + Math.abs(offset) * 0.08, rx, ry, rng, colors, detail * 0.78);
  }
};

type MountainPalette = { light: string; mid: string; dark: string; haze: string; snow?: string; ink?: string };

const mountainRange = (ctx: C, baseY: number, peakHeight: number, rng: Rng, colors: MountainPalette, opacity = 1): void => {
  const ink = colors.ink ?? INK;
  const peaks: { x: number; y: number; half: number }[] = [];
  const profile: Point[] = [[-80, baseY + 150], [-80, baseY - peakHeight * 0.08]];
  const count = 7;
  for (let i = 0; i < count; i += 1) {
    const px = 24 + (i / (count - 1)) * 1230 + rand(rng, -28, 28);
    const py = baseY - peakHeight * rand(rng, 0.56, 1.02);
    const half = rand(rng, 62, 104);
    peaks.push({ x: px, y: py, half });
    profile.push([px - half * 0.94, baseY - peakHeight * rand(rng, 0.08, 0.18)]);
    profile.push([px - half * rand(rng, 0.1, 0.22), py + peakHeight * rand(rng, 0.12, 0.23)]);
    profile.push([px, py]);
    profile.push([px + half * rand(rng, 0.16, 0.28), py + peakHeight * rand(rng, 0.1, 0.19)]);
    profile.push([px + half * 0.92, baseY - peakHeight * rand(rng, 0.06, 0.16)]);
  }
  profile.push([1360, baseY - peakHeight * 0.05], [1360, baseY + 150]);
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.beginPath();
  ctx.moveTo(profile[0]![0], profile[0]![1]);
  for (let i = 1; i < profile.length; i += 1) ctx.lineTo(profile[i]![0], profile[i]![1]);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, baseY - peakHeight, 0, baseY + 60, [
    [0, colors.light],
    [0.48, colors.mid],
    [1, colors.haze]
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const peak of peaks) {
    fillPolygon(ctx, [
      [peak.x, peak.y],
      [peak.x - peak.half, baseY + 60],
      [peak.x + peak.half * 0.18, baseY + 60],
      [peak.x - peak.half * 0.06, peak.y + peakHeight * 0.46]
    ], rgba(colors.light, 0.44));
    fillPolygon(ctx, [
      [peak.x, peak.y],
      [peak.x + peak.half, baseY + 60],
      [peak.x + peak.half * 0.12, baseY + 60],
      [peak.x + peak.half * 0.26, peak.y + peakHeight * 0.28]
    ], rgba(colors.dark, 0.45));
    ctx.beginPath();
    ctx.moveTo(peak.x, peak.y + 3);
    ctx.quadraticCurveTo(peak.x - peak.half * 0.2, peak.y + peakHeight * 0.36, peak.x - peak.half * 0.3, baseY - 12);
    ctx.strokeStyle = rgba(colors.dark, 0.32);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(peak.x - peak.half * 0.42, peak.y + peakHeight * 0.42);
    ctx.quadraticCurveTo(peak.x - peak.half * 0.22, peak.y + peakHeight * 0.52, peak.x - peak.half * 0.02, peak.y + peakHeight * 0.66);
    ctx.strokeStyle = rgba(colors.light, 0.24);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    if (colors.snow) {
      const snowDepth = peakHeight * rand(rng, 0.18, 0.3);
      fillPolygon(ctx, [
        [peak.x, peak.y + 1],
        [peak.x - peak.half * 0.35, peak.y + snowDepth],
        [peak.x - peak.half * 0.16, peak.y + snowDepth * 0.77],
        [peak.x - peak.half * 0.02, peak.y + snowDepth * 1.12],
        [peak.x + peak.half * 0.15, peak.y + snowDepth * 0.74],
        [peak.x + peak.half * 0.35, peak.y + snowDepth * 0.94]
      ], rgba(colors.snow, 0.72));
      fillPolygon(ctx, [
        [peak.x, peak.y + 1],
        [peak.x + peak.half * 0.02, peak.y + snowDepth * 1.1],
        [peak.x + peak.half * 0.35, peak.y + snowDepth * 0.94]
      ], rgba(colors.dark, 0.2));
    }
  }
  const mist = linear(ctx, 0, baseY - peakHeight * 0.16, 0, baseY + 100, [
    [0, rgba(colors.haze, 0)],
    [1, rgba(colors.haze, 0.55)]
  ]);
  ctx.fillStyle = mist;
  ctx.fillRect(-100, baseY - peakHeight * 0.3, 1480, peakHeight * 0.45 + 130);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(profile[0]![0], profile[0]![1]);
  for (let i = 1; i < profile.length; i += 1) ctx.lineTo(profile[i]![0], profile[i]![1]);
  ctx.strokeStyle = rgba(ink, 0.37);
  ctx.lineWidth = 2.1;
  ctx.stroke();
  ctx.restore();
};

const rollingHill = (ctx: C, baseY: number, height: number, rng: Rng, phase: number, colors: readonly [string, string], ink: string, inkAlpha = 0.26): void => {
  const points: Point[] = [];
  const count = 9;
  for (let i = 0; i <= count; i += 1) {
    const x = -80 + (i / count) * 1440;
    const wave = Math.sin(i * 0.78 + phase) * height * 0.42;
    const y = baseY - wave + rand(rng, -height * 0.13, height * 0.13);
    points.push([x, y]);
  }
  smoothOpenPath(ctx, points);
  ctx.lineTo(1360, 760);
  ctx.lineTo(-100, 760);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, baseY - height * 0.62, 0, baseY + 160, [
    [0, colors[0]],
    [1, colors[1]]
  ]);
  ctx.fill();
  smoothOpenPath(ctx, points);
  ctx.strokeStyle = rgba(ink, inkAlpha);
  ctx.lineWidth = 2.2;
  ctx.stroke();
};

const grassField = (ctx: C, x0: number, x1: number, y0: number, y1: number, count: number, rng: Rng, colors: readonly [string, string, string], scaleMin = 0.45, scaleMax = 1.05, inkAlpha = 0.28): void => {
  for (let i = 0; i < count; i += 1) {
    const x = rand(rng, x0, x1);
    const y = rand(rng, y0, y1);
    const depth = clamp((y - y0) / Math.max(1, y1 - y0), 0, 1);
    const scale = lerp(scaleMin, scaleMax, depth) * rand(rng, 0.78, 1.22);
    grassTuft(ctx, x, y, scale, rng, colors, INK, inkAlpha);
  }
};

const scatterFlowers = (ctx: C, x0: number, x1: number, y0: number, y1: number, count: number, rng: Rng, kinds: readonly FlowerKind[], sizeMin = 3.2, sizeMax = 5.8, inkAlpha = 0.34): void => {
  for (let i = 0; i < count; i += 1) {
    const x = rand(rng, x0, x1);
    const y = rand(rng, y0, y1);
    const depth = clamp((y - y0) / Math.max(1, y1 - y0), 0, 1);
    flower(ctx, x, y, lerp(sizeMin, sizeMax, depth) * rand(rng, 0.8, 1.22), pick(rng, kinds), rng, inkAlpha);
  }
};

const bezierRibbon = (ctx: C, p0: Point, p1: Point, p2: Point, p3: Point, w0: number, w1: number, fill: string | CanvasGradient, stroke?: string, lineWidth = 2): void => {
  const left: Point[] = [];
  const right: Point[] = [];
  const samples = 28;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const inv = 1 - t;
    const x = inv * inv * inv * p0[0] + 3 * inv * inv * t * p1[0] + 3 * inv * t * t * p2[0] + t * t * t * p3[0];
    const y = inv * inv * inv * p0[1] + 3 * inv * inv * t * p1[1] + 3 * inv * t * t * p2[1] + t * t * t * p3[1];
    const dx = 3 * inv * inv * (p1[0] - p0[0]) + 6 * inv * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
    const dy = 3 * inv * inv * (p1[1] - p0[1]) + 6 * inv * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
    const len = Math.hypot(dx, dy) || 1;
    const half = lerp(w0, w1, t) * 0.5;
    left.push([x - (dy / len) * half, y + (dx / len) * half]);
    right.push([x + (dy / len) * half, y - (dx / len) * half]);
  }
  ctx.beginPath();
  ctx.moveTo(left[0]![0], left[0]![1]);
  for (let i = 1; i < left.length; i += 1) ctx.lineTo(left[i]![0], left[i]![1]);
  for (let i = right.length - 1; i >= 0; i -= 1) ctx.lineTo(right[i]![0], right[i]![1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
};

const lightShafts = (ctx: C, ox: number, oy: number, length: number, angles: readonly number[], spreadBase: number, spreadEnd: number, color: string, alpha: number): void => {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const angle of angles) {
    const ex = ox + Math.cos(angle) * length;
    const ey = oy + Math.sin(angle) * length;
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    fillPolygon(ctx, [
      [ox + nx * spreadBase, oy + ny * spreadBase],
      [ox - nx * spreadBase, oy - ny * spreadBase],
      [ex - nx * spreadEnd, ey - ny * spreadEnd],
      [ex + nx * spreadEnd, ey + ny * spreadEnd]
    ], linear(ctx, ox, oy, ex, ey, [
      [0, rgba(color, alpha)],
      [0.5, rgba(color, alpha * 0.54)],
      [1, rgba(color, 0)]
    ]));
  }
  ctx.restore();
};

const lightMotes = (ctx: C, rng: Rng, count: number, x0: number, y0: number, x1: number, y1: number, colors: readonly string[], radiusMin: number, radiusMax: number, glowAlpha = 0.32, sparkle = true): void => {
  for (let i = 0; i < count; i += 1) {
    const x = rand(rng, x0, x1);
    const y = rand(rng, y0, y1);
    const radius = rand(rng, radiusMin, radiusMax);
    const color = pick(rng, colors);
    const glow = radius * rand(rng, 3.4, 6);
    softEllipseGlow(ctx, x, y, glow, glow, color, glowAlpha * rand(rng, 0.6, 1.25));
    fillEllipse(ctx, x, y, radius, radius, rgba(mixHex(color, '#ffffff', 0.45), rand(rng, 0.54, 0.92)));
    if (sparkle && i % 4 === 0) {
      ctx.strokeStyle = rgba('#fffdf2', 0.44);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - radius * 2.2, y);
      ctx.lineTo(x + radius * 2.2, y);
      ctx.moveTo(x, y - radius * 2.2);
      ctx.lineTo(x, y + radius * 2.2);
      ctx.stroke();
    }
  }
};

const woodPlankFloor = (ctx: C, yStart: number, bottom: number, rng: Rng, colors: { light: string; mid: string; dark: string; seam: string; gloss: string }, vpX = 640, vpY = 255, columns = 18): void => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, yStart, ART_WIDTH, bottom - yStart);
  ctx.clip();
  ctx.fillStyle = linear(ctx, 0, yStart, 0, bottom, [
    [0, colors.mid],
    [0.42, colors.mid],
    [1, colors.dark]
  ]);
  ctx.fillRect(0, yStart, ART_WIDTH, bottom - yStart);
  const edges: number[] = [];
  for (let i = 0; i <= columns; i += 1) {
    edges.push(-620 + (i / columns) * (ART_WIDTH + 1240));
  }
  const atY = (xBottom: number, y: number): number => vpX + (xBottom - vpX) * ((y - vpY) / Math.max(1, bottom - vpY));
  for (let i = 0; i < columns; i += 1) {
    const xb0 = edges[i]!;
    const xb1 = edges[i + 1]!;
    const xt0 = atY(xb0, yStart);
    const xt1 = atY(xb1, yStart);
    const shade = i % 2 === 0 ? colors.light : colors.dark;
    fillPolygon(ctx, [
      [xt0, yStart],
      [xt1, yStart],
      [xb1, bottom],
      [xb0, bottom]
    ], rgba(shade, rand(rng, 0.12, 0.25)));
    ctx.beginPath();
    ctx.moveTo(xt0, yStart);
    ctx.lineTo(xb0, bottom);
    ctx.strokeStyle = rgba(colors.seam, 0.46);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(xt0 + 2, yStart);
    ctx.lineTo(xb0 + 4, bottom);
    ctx.strokeStyle = rgba(colors.gloss, 0.16);
    ctx.lineWidth = 1;
    ctx.stroke();
    for (let g = 0; g < 3; g += 1) {
      const gxBottom = lerp(xb0, xb1, rand(rng, 0.18, 0.82));
      const gxTop = lerp(xt0, xt1, rand(rng, 0.18, 0.82));
      const yA = lerp(yStart, bottom, rand(rng, 0, 0.25));
      const yB = lerp(yStart, bottom, rand(rng, 0.48, 1));
      ctx.beginPath();
      ctx.moveTo(lerp(gxTop, gxBottom, (yA - yStart) / (bottom - yStart)), yA);
      ctx.quadraticCurveTo(lerp(gxTop, gxBottom, 0.52) + rand(rng, -4, 4), (yA + yB) / 2, lerp(gxTop, gxBottom, (yB - yStart) / (bottom - yStart)), yB);
      ctx.strokeStyle = rgba(g % 2 === 0 ? colors.seam : colors.light, rand(rng, 0.1, 0.22));
      ctx.lineWidth = rand(rng, 0.8, 1.5);
      ctx.stroke();
    }
  }
  let rowY = yStart;
  let gap = 18;
  let row = 0;
  while (rowY < bottom) {
    rowY += gap;
    gap *= 1.34;
    row += 1;
    ctx.beginPath();
    ctx.moveTo(0, rowY);
    ctx.lineTo(ART_WIDTH, rowY);
    ctx.strokeStyle = rgba(colors.seam, 0.4);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, rowY + 1.6);
    ctx.lineTo(ART_WIDTH, rowY + 1.6);
    ctx.strokeStyle = rgba(colors.light, 0.14);
    ctx.lineWidth = 1;
    ctx.stroke();
    if (row % 2 === 0) {
      const count = 6 + (row % 3) * 2;
      for (let k = 0; k < count; k += 1) {
        const x = rand(rng, 20, ART_WIDTH - 20);
        ctx.beginPath();
        ctx.moveTo(x, rowY - 1);
        ctx.lineTo(x, rowY + gap * 0.55);
        ctx.strokeStyle = rgba(colors.seam, 0.28);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  }
  ctx.restore();
};

const stoneBlock = (ctx: C, x: number, y: number, width: number, height: number, rng: Rng, colors: RockPalette, bevel = 3, inkAlpha = 0.56): void => {
  const ink = colors.ink ?? INK;
  const j = clamp(Math.min(width, height) * 0.045, 1.2, 3.2);
  const points: Point[] = [
    [x + rand(rng, -j, j), y + rand(rng, -j, j)],
    [x + width + rand(rng, -j, j), y + rand(rng, -j, j)],
    [x + width + rand(rng, -j, j), y + height + rand(rng, -j, j)],
    [x + rand(rng, -j, j), y + height + rand(rng, -j, j)]
  ];
  fillPolygon(ctx, points, linear(ctx, x, y, x + width * 0.72, y + height, [
    [0, colors.light],
    [0.34, colors.mid],
    [0.85, colors.dark],
    [1, colors.shade]
  ]), rgba(ink, inkAlpha), 1.8);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(points[0]![0], points[0]![1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i]![0], points[i]![1]);
  ctx.closePath();
  ctx.clip();
  fillPolygon(ctx, [
    [x + bevel, y + bevel],
    [x + width - bevel, y + bevel],
    [x + width - bevel, y + height * 0.34],
    [x + bevel, y + height * 0.46]
  ], rgba(colors.light, 0.3));
  fillPolygon(ctx, [
    [x, y + height * 0.72],
    [x + width, y + height * 0.54],
    [x + width, y + height],
    [x, y + height]
  ], rgba(colors.shade, 0.38));
  ctx.beginPath();
  ctx.moveTo(x + width * rand(rng, 0.18, 0.38), y + height * 0.2);
  ctx.lineTo(x + width * rand(rng, 0.42, 0.58), y + height * rand(rng, 0.42, 0.62));
  ctx.lineTo(x + width * rand(rng, 0.34, 0.7), y + height * 0.84);
  ctx.strokeStyle = rgba(ink, 0.32);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
};

const woodBeam = (ctx: C, x: number, y: number, width: number, height: number, rng: Rng, colors: { light: string; mid: string; dark: string; ink?: string }, bolts = true): void => {
  const ink = colors.ink ?? INK;
  fillRoundRect(ctx, x, y + 4, width, height, Math.min(7, height * 0.25), rgba('#1c1712', 0.22));
  fillRoundRect(ctx, x, y, width, height, Math.min(7, height * 0.25), linear(ctx, x, y, x, y + height, [
    [0, colors.light],
    [0.2, colors.mid],
    [0.82, colors.dark],
    [1, colors.dark]
  ]));
  roundRectPath(ctx, x, y, width, height, Math.min(7, height * 0.25));
  ctx.strokeStyle = rgba(ink, 0.72);
  ctx.lineWidth = 2;
  ctx.stroke();
  const lines = Math.max(2, Math.round(height * 0.16));
  for (let i = 0; i < lines; i += 1) {
    const ly = y + rand(rng, 0.16, 0.86) * height;
    strokeWavy(ctx, x + 6, ly, x + width - 6, ly + rand(rng, -3, 3), 12, 2.2, rng, rgba(ink, rand(rng, 0.14, 0.26)), rand(rng, 0.9, 1.5));
  }
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 2.2);
  ctx.lineTo(x + width - 6, y + 2.2);
  ctx.strokeStyle = rgba('#fff2ce', 0.24);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (bolts) {
    for (const bx of [x + 11, x + width - 11]) {
      fillEllipse(ctx, bx, y + height * 0.5, 3.6, 3.6, '#bc9657');
      fillEllipse(ctx, bx - 1, y + height * 0.5 - 1, 1.5, 1.5, '#fff0bd');
      strokeEllipse(ctx, bx, y + height * 0.5, 3.6, 3.6, rgba(ink, 0.72), 1.1);
    }
  }
};

const paintRouteArena = (ctx: C, rng: Rng): void => {
  const sky = linear(ctx, 0, 0, 0, 430, [
    [0, '#58a6bb'],
    [0.36, '#8dc9c7'],
    [0.72, '#cce8d7'],
    [1, '#f6e9c5']
  ]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);

  softEllipseGlow(ctx, 164, 102, 204, 180, '#fff3bd', 0.72);
  fillEllipse(ctx, 164, 102, 49, 49, radial(ctx, 156, 92, 4, 52, [
    [0, '#fffde7'],
    [0.58, '#ffefaf'],
    [1, '#efd48a']
  ]));
  strokeEllipse(ctx, 164, 102, 49, 49, rgba('#b68f45', 0.38), 2);
  ctx.strokeStyle = rgba('#fff8d8', 0.34);
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * TAU + 0.12;
    const inner = 59 + (i % 3) * 4;
    const outer = inner + 15 + (i % 2) * 8;
    ctx.beginPath();
    ctx.moveTo(164 + Math.cos(angle) * inner, 102 + Math.sin(angle) * inner);
    ctx.lineTo(164 + Math.cos(angle) * outer, 102 + Math.sin(angle) * outer);
    ctx.stroke();
  }

  cloud(ctx, 380, 104, 176, 54, rng, ['#fff9e9', '#f1ead7', '#c9d9cd'], 0.9);
  cloud(ctx, 702, 78, 144, 42, rng, ['#fff9e9', '#f2ead7', '#cdd9cb'], 0.76);
  cloud(ctx, 1122, 100, 184, 56, rng, ['#fff8e6', '#eee6d2', '#c4d6cc'], 0.9);
  cloud(ctx, 520, 176, 112, 31, rng, ['#fff7e2', '#eae2cd', '#c5d4c7'], 0.56);
  cloud(ctx, 814, 150, 96, 26, rng, ['#fff7e2', '#eae2cd', '#c5d4c7'], 0.42);
  cloud(ctx, 74, 224, 126, 36, rng, ['#fff7e2', '#e9e1cb', '#c3d3c7'], 0.62);

  mountainRange(ctx, 352, 146, mulberry32(101), {
    light: '#a7c5bd',
    mid: '#83afaa',
    dark: '#5d8f91',
    haze: '#d7e4d2',
    snow: '#fff6dc',
    ink: '#426a6e'
  }, 0.8);
  mountainRange(ctx, 374, 104, mulberry32(102), {
    light: '#87ad96',
    mid: '#65947f',
    dark: '#477767',
    haze: '#c0d8be',
    snow: '#f8efd2',
    ink: '#396355'
  }, 0.9);

  rollingHill(ctx, 384, 30, mulberry32(103), 0.4, ['#8ab67c', '#6f9b68'], '#3f6650', 0.24);

  const farTree = (x: number, y: number, rx: number, ry: number, tone: number): void => {
    const foliage: LeafPalette = {
      dark: mixHex('#4d7c66', '#5f8b6c', tone),
      mid: mixHex('#6c9a77', '#7ba780', tone),
      light: mixHex('#8db58a', '#9ec493', tone),
      glow: '#d5dca0',
      ink: '#3b6154'
    };
    fillEllipse(ctx, x + 2, y + 4, rx * 0.94, ry * 0.5, rgba('#3d614d', 0.2));
    canopy(ctx, x, y, rx, ry, rng, foliage, 0.55);
    ctx.fillStyle = rgba('#6f6650', 0.72);
    ctx.fillRect(x - rx * 0.08, y + ry * 0.4, rx * 0.16, ry * 0.75);
  };
  const farTrees: readonly [number, number, number, number, number][] = [
    [118, 366, 36, 28, 0.2],
    [168, 376, 30, 24, 0.65],
    [266, 378, 34, 26, 0.34],
    [330, 368, 27, 22, 0.8],
    [412, 379, 35, 27, 0.12],
    [486, 370, 28, 22, 0.55],
    [854, 374, 32, 24, 0.36],
    [916, 382, 38, 28, 0.12],
    [970, 376, 28, 22, 0.68],
    [1076, 374, 38, 28, 0.3],
    [1136, 382, 30, 23, 0.62]
  ];
  for (const [x, y, rx, ry, tone] of farTrees) farTree(x, y, rx, ry, tone);

  const windmillX = 604;
  const windmillBase = 367;
  ctx.save();
  softEllipseGlow(ctx, windmillX + 4, windmillBase + 2, 58, 18, '#3c5b47', 0.26);
  fillPolygon(ctx, [
    [windmillX - 24, windmillBase],
    [windmillX - 17, windmillBase - 100],
    [windmillX + 17, windmillBase - 100],
    [windmillX + 25, windmillBase]
  ], linear(ctx, windmillX - 24, 270, windmillX + 26, 360, [
    [0, '#f5ead0'],
    [0.42, '#e4d6b6'],
    [1, '#b9aa8b']
  ]), rgba('#625a42', 0.72), 2);
  fillPolygon(ctx, [
    [windmillX + 2, windmillBase - 99],
    [windmillX + 17, windmillBase - 100],
    [windmillX + 25, windmillBase],
    [windmillX + 8, windmillBase]
  ], rgba('#9d8e72', 0.44));
  for (let i = 0; i < 4; i += 1) {
    const y = windmillBase - 74 + i * 18;
    const half = 16 + i * 2.1;
    ctx.beginPath();
    ctx.moveTo(windmillX - half, y);
    ctx.quadraticCurveTo(windmillX, y + 3.5, windmillX + half, y - 1);
    ctx.strokeStyle = rgba('#7a6e55', 0.42);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  fillPolygon(ctx, [
    [windmillX - 26, windmillBase - 100],
    [windmillX, windmillBase - 132],
    [windmillX + 26, windmillBase - 100],
    [windmillX + 18, windmillBase - 92],
    [windmillX, windmillBase - 109],
    [windmillX - 18, windmillBase - 92]
  ], linear(ctx, windmillX - 20, windmillBase - 130, windmillX + 20, windmillBase - 92, [
    [0, '#d08b64'],
    [0.56, '#af684b'],
    [1, '#7d4d3d']
  ]), rgba('#583d32', 0.78), 2);
  fillRoundRect(ctx, windmillX - 8, windmillBase - 27, 16, 27, 7, '#835e40');
  roundRectPath(ctx, windmillX - 8, windmillBase - 27, 16, 27, 7);
  ctx.strokeStyle = rgba('#4c3a2d', 0.74);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  fillEllipse(ctx, windmillX, windmillBase - 66, 7, 8, '#f6df9d');
  strokeEllipse(ctx, windmillX, windmillBase - 66, 7, 8, rgba('#66553d', 0.75), 1.8);
  ctx.beginPath();
  ctx.moveTo(windmillX, windmillBase - 66);
  ctx.lineTo(windmillX, windmillBase - 72);
  ctx.moveTo(windmillX, windmillBase - 66);
  ctx.lineTo(windmillX + 5, windmillBase - 63);
  ctx.strokeStyle = rgba('#6a5439', 0.8);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  const hubX = windmillX;
  const hubY = windmillBase - 113;
  fillEllipse(ctx, hubX, hubY, 8, 8, '#c79b56', 0);
  strokeEllipse(ctx, hubX, hubY, 8, 8, rgba('#594731', 0.8), 2);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.translate(hubX, hubY);
    ctx.rotate(0.38 + i * (Math.PI / 2));
    ctx.beginPath();
    ctx.moveTo(6, -2);
    ctx.lineTo(55, -6);
    ctx.strokeStyle = rgba('#6d5738', 0.86);
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = '#e4cf9f';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    fillPolygon(ctx, [[14, -12], [55, -18], [58, -2], [17, -4]], linear(ctx, 14, -18, 58, 0, [
      [0, '#fff6da'],
      [0.6, '#ead6a7'],
      [1, '#c9b17c']
    ]), rgba('#6a583d', 0.76), 1.7);
    for (let j = 0; j < 4; j += 1) {
      const sx = 22 + j * 9;
      ctx.beginPath();
      ctx.moveTo(sx, -14);
      ctx.lineTo(sx + 2, -3);
      ctx.strokeStyle = rgba('#8b7650', 0.55);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }
  fillEllipse(ctx, hubX, hubY, 4.6, 4.6, '#efd18b');
  strokeEllipse(ctx, hubX, hubY, 4.6, 4.6, rgba('#55452f', 0.85), 1.4);
  ctx.restore();

  const houseX = 758;
  const houseBase = 369;
  ctx.save();
  softEllipseGlow(ctx, houseX + 2, houseBase + 2, 55, 17, '#3c5b47', 0.22);
  fillRoundRect(ctx, houseX - 34, houseBase - 38, 68, 38, 3, linear(ctx, houseX - 34, 326, houseX + 34, 370, [
    [0, '#f1e4c8'],
    [1, '#c7b796']
  ]));
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(houseX - 26 + i * 11, houseBase - 36);
    ctx.lineTo(houseX - 26 + i * 11, houseBase - 2);
    ctx.strokeStyle = rgba('#8e7f62', 0.32);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  fillPolygon(ctx, [
    [houseX - 44, houseBase - 37],
    [houseX, houseBase - 68],
    [houseX + 44, houseBase - 37],
    [houseX + 34, houseBase - 32],
    [houseX, houseBase - 55],
    [houseX - 34, houseBase - 32]
  ], linear(ctx, houseX - 40, houseBase - 64, houseX + 35, houseBase - 34, [
    [0, '#d78c62'],
    [0.55, '#b66549'],
    [1, '#804b3c']
  ]), rgba('#593a31', 0.78), 2);
  for (let i = 0; i < 5; i += 1) {
    const tx = houseX - 26 + i * 13;
    ctx.beginPath();
    ctx.moveTo(tx, houseBase - 45);
    ctx.lineTo(tx + 4, houseBase - 50);
    ctx.strokeStyle = rgba('#f2c296', 0.38);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  fillRoundRect(ctx, houseX + 17, houseBase - 27, 13, 27, 2, '#805d3e');
  roundRectPath(ctx, houseX + 17, houseBase - 27, 13, 27, 2);
  ctx.strokeStyle = rgba('#4e3b2d', 0.72);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  fillEllipse(ctx, houseX - 16, houseBase - 20, 7.5, 8, '#ffe8a3');
  strokeEllipse(ctx, houseX - 16, houseBase - 20, 7.5, 8, rgba('#63533c', 0.8), 1.6);
  ctx.beginPath();
  ctx.moveTo(houseX - 16, houseBase - 28);
  ctx.lineTo(houseX - 16, houseBase - 12);
  ctx.moveTo(houseX - 24, houseBase - 20);
  ctx.lineTo(houseX - 8, houseBase - 20);
  ctx.strokeStyle = rgba('#756144', 0.65);
  ctx.lineWidth = 1;
  ctx.stroke();
  fillPolygon(ctx, [[houseX + 24, houseBase - 58], [houseX + 24, houseBase - 79], [houseX + 34, houseBase - 79], [houseX + 34, houseBase - 47]], '#b17d61', rgba('#5c4439', 0.7), 1.6);
  softEllipseGlow(ctx, houseX + 38, houseBase - 86, 24, 18, '#f9f1db', 0.34);
  fillEllipse(ctx, houseX + 38, houseBase - 89, 8, 6, rgba('#fff7e6', 0.46));
  fillEllipse(ctx, houseX + 46, houseBase - 102, 11, 8, rgba('#fff7e6', 0.32));
  ctx.restore();

  rollingHill(ctx, 400, 34, mulberry32(104), 2.05, ['#82ae6b', '#5f8c55'], '#385b43', 0.25);
  ctx.fillStyle = linear(ctx, 0, 388, 0, 720, [
    [0, '#8bb46d'],
    [0.3, '#7ca560'],
    [0.7, '#608d4e'],
    [1, '#486e42']
  ]);
  ctx.fillRect(0, 382, ART_WIDTH, 340);

  const meadowBand = (y: number, amplitude: number, phase: number, fill: string, alpha: number): void => {
    const points: Point[] = [];
    for (let i = 0; i <= 8; i += 1) {
      const x = -60 + (i / 8) * 1400;
      points.push([x, y + Math.sin(i * 0.8 + phase) * amplitude + rand(rng, -5, 5)]);
    }
    smoothOpenPath(ctx, points);
    ctx.lineTo(1340, 740);
    ctx.lineTo(-60, 740);
    ctx.closePath();
    ctx.fillStyle = rgba(fill, alpha);
    ctx.fill();
  };
  meadowBand(422, 16, 0.4, '#a3c979', 0.32);
  meadowBand(478, 22, 1.5, '#547e48', 0.25);
  meadowBand(552, 20, 2.4, '#9cc172', 0.18);
  softEllipseGlow(ctx, 616, 452, 270, 74, '#eae49e', 0.3);
  softEllipseGlow(ctx, 248, 500, 210, 48, '#2f5f45', 0.22);
  softEllipseGlow(ctx, 1074, 486, 240, 54, '#315d43', 0.2);
  softEllipseGlow(ctx, 768, 592, 290, 58, '#294f3a', 0.16);

  const pathSegments: readonly [Point, Point, Point, Point, number, number][] = [
    [[716, 377], [652, 404], [594, 432], [672, 470], 16, 46],
    [[672, 470], [748, 501], [727, 548], [658, 602], 46, 76],
    [[658, 602], [597, 650], [626, 700], [574, 748], 76, 112]
  ];
  for (const [p0, p1, p2, p3, w0, w1] of pathSegments) {
    bezierRibbon(ctx, p0, p1, p2, p3, w0 + 15, w1 + 16, rgba('#536d47', 0.46));
  }
  for (const [p0, p1, p2, p3, w0, w1] of pathSegments) {
    bezierRibbon(ctx, p0, p1, p2, p3, w0, w1, linear(ctx, 0, 380, 0, 720, [
      [0, '#eee0b7'],
      [0.46, '#dfcba0'],
      [1, '#c2aa7e']
    ]), rgba('#665a42', 0.62), 2.2);
  }
  const stoneOnPath = (x: number, y: number, size: number, tone: string): void => {
    const points: Point[] = [];
    const count = 9;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU;
      const wobble = rand(rng, 0.82, 1.12);
      points.push([x + Math.cos(angle) * size * 1.28 * wobble, y + Math.sin(angle) * size * 0.55 * wobble]);
    }
    smoothPath(ctx, points);
    ctx.fillStyle = linear(ctx, x - size, y - size * 0.5, x + size, y + size * 0.5, [
      [0, mixHex(tone, '#fff6d8', 0.42)],
      [0.5, tone],
      [1, mixHex(tone, '#75664b', 0.28)]
    ]);
    ctx.fill();
    ctx.strokeStyle = rgba('#5e5641', 0.58);
    ctx.lineWidth = Math.max(1.2, size * 0.13);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - size * 0.58, y - size * 0.14);
    ctx.quadraticCurveTo(x - size * 0.1, y - size * 0.38, x + size * 0.5, y - size * 0.12);
    ctx.strokeStyle = rgba('#fff6d7', 0.5);
    ctx.lineWidth = Math.max(1, size * 0.1);
    ctx.stroke();
    if (rng() > 0.52) {
      ctx.beginPath();
      ctx.moveTo(x - size * 0.16, y + size * 0.02);
      ctx.lineTo(x + size * 0.12, y + size * 0.16);
      ctx.lineTo(x + size * 0.32, y + size * 0.06);
      ctx.strokeStyle = rgba('#6a5b43', 0.44);
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  };
  for (const [p0, p1, p2, p3, w0, w1] of pathSegments) {
    for (let i = 0; i < 12; i += 1) {
      const t = (i + rand(rng, 0.14, 0.84)) / 12;
      const inv = 1 - t;
      const x = inv * inv * inv * p0[0] + 3 * inv * inv * t * p1[0] + 3 * inv * t * t * p2[0] + t * t * t * p3[0];
      const y = inv * inv * inv * p0[1] + 3 * inv * inv * t * p1[1] + 3 * inv * t * t * p2[1] + t * t * t * p3[1];
      const width = lerp(w0, w1, t);
      stoneOnPath(x + rand(rng, -width * 0.28, width * 0.28), y + rand(rng, -width * 0.12, width * 0.12), lerp(5, 11, t) * rand(rng, 0.75, 1.2), pick(rng, ['#dcc79d', '#e8d5ad', '#cdb587']));
    }
  }

  const routeTrunk: TrunkPalette = {
    light: '#bd9b6d',
    mid: '#92714d',
    dark: '#624a36',
    shade: '#40342b',
    moss: '#708f56',
    ink: '#3a3129'
  };
  const routeFoliageDark: LeafPalette = { dark: '#3d6b4d', mid: '#598b5b', light: '#83b16d', glow: '#d3d88a', ink: '#2d4130' };
  const routeFoliageMid: LeafPalette = { dark: '#4b7a54', mid: '#6c9b65', light: '#9ac17c', glow: '#e0df96', ink: '#334b35' };
  treeRound(ctx, 54, 476, 104, 46, 95, 72, rng, routeFoliageDark, routeTrunk, 1.06, 8);
  treeRound(ctx, 1224, 474, 108, 48, 88, 68, rng, routeFoliageDark, routeTrunk, 1, -7);
  treeRound(ctx, 430, 418, 56, 25, 47, 36, rng, routeFoliageMid, routeTrunk, 0.78, 4);
  treeRound(ctx, 810, 414, 55, 25, 45, 35, rng, routeFoliageMid, routeTrunk, 0.76, -3);
  treeRound(ctx, 1072, 432, 68, 30, 59, 44, rng, routeFoliageMid, routeTrunk, 0.84, 5);
  bushCluster(ctx, 214, 422, 88, 44, rng, routeFoliageMid, 0.72);
  bushCluster(ctx, 934, 411, 76, 38, rng, routeFoliageMid, 0.68);
  bushCluster(ctx, 1144, 441, 98, 47, rng, routeFoliageMid, 0.74);

  const grassColors: readonly [string, string, string] = ['#4f7c47', '#6c9652', '#9cbb67'];
  grassField(ctx, 0, 1280, 396, 704, 155, rng, grassColors, 0.34, 1.05, 0.2);
  grassField(ctx, 0, 240, 475, 704, 45, rng, ['#355f3d', '#4d7844', '#71964d'], 0.65, 1.28, 0.24);
  grassField(ctx, 1000, 1280, 450, 704, 48, rng, ['#355f3d', '#4d7844', '#71964d'], 0.65, 1.28, 0.24);
  scatterFlowers(ctx, 22, 250, 452, 688, 28, rng, ['daisy', 'buttercup', 'poppy', 'bluebell'], 2.6, 5.5, 0.28);
  scatterFlowers(ctx, 1018, 1262, 442, 682, 32, rng, ['daisy', 'poppy', 'buttercup', 'bluebell'], 2.7, 5.7, 0.28);
  scatterFlowers(ctx, 430, 822, 396, 488, 22, rng, ['daisy', 'buttercup', 'poppy'], 1.7, 3.2, 0.2);
  scatterFlowers(ctx, 500, 900, 620, 708, 20, rng, ['poppy', 'daisy', 'bluebell'], 3.8, 6.4, 0.28);
  for (let i = 0; i < 34; i += 1) {
    const x = rand(rng, 12, 1268);
    const y = rand(rng, 414, 694);
    const size = lerp(2.2, 7.4, (y - 390) / 330);
    fillEllipse(ctx, x, y, size * 1.25, size * 0.48, rgba(pick(rng, ['#526a4e', '#6d7e5d', '#445e47']), 0.54), rand(rng, -0.2, 0.2));
    fillEllipse(ctx, x - size * 0.25, y - size * 0.16, size * 0.42, size * 0.16, rgba('#c2caa5', 0.32), -0.2);
  }

  lightShafts(ctx, 110, 20, 860, [0.66, 0.82, 0.98, 1.15], 9, 76, '#fff1b2', 0.115);
  softEllipseGlow(ctx, 548, 372, 350, 90, '#fff0c3', 0.12);
  const seed = (x: number, y: number, scale: number): void => {
    softEllipseGlow(ctx, x, y, 15 * scale, 15 * scale, '#fff7d4', 0.28);
    ctx.strokeStyle = rgba('#fff8df', 0.72);
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 9; i += 1) {
      const angle = (i / 9) * TAU + 0.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(angle + 0.3) * 5 * scale, y + Math.sin(angle + 0.3) * 5 * scale, x + Math.cos(angle) * 9 * scale, y + Math.sin(angle) * 9 * scale);
      ctx.stroke();
    }
    fillEllipse(ctx, x, y, 1.7 * scale, 1.7 * scale, '#f1d987');
    ctx.beginPath();
    ctx.moveTo(x, y + 2 * scale);
    ctx.quadraticCurveTo(x - 3 * scale, y + 8 * scale, x - 6 * scale, y + 11 * scale);
    ctx.strokeStyle = rgba('#e7dfbd', 0.42);
    ctx.lineWidth = 0.9;
    ctx.stroke();
  };
  const seeds: readonly [number, number, number][] = [[474, 184, 0.72], [556, 264, 0.9], [782, 196, 0.66], [860, 342, 0.86], [410, 336, 0.82], [1036, 280, 0.64], [278, 200, 0.72], [736, 384, 0.92], [1138, 372, 0.7]];
  for (const [x, y, s] of seeds) seed(x, y, s);
  lightMotes(ctx, rng, 22, 260, 100, 1040, 500, ['#fff5c4', '#f5dfa4'], 1.2, 2.5, 0.22, false);

  ctx.save();
  ctx.globalAlpha = 0.86;
  ctx.beginPath();
  ctx.moveTo(0, 110);
  ctx.bezierCurveTo(42, 90, 96, 72, 152, 76);
  ctx.bezierCurveTo(128, 89, 107, 102, 94, 120);
  ctx.strokeStyle = rgba('#5b4532', 0.84);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = rgba('#8c6947', 0.72);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  const branchLeaves: readonly [number, number, number, number][] = [[28, 92, 28, 0.25], [62, 82, 26, -0.45], [92, 78, 30, 0.1], [122, 84, 24, 0.62], [46, 112, 24, 0.82], [144, 92, 22, -0.18]];
  for (const [x, y, length, angle] of branchLeaves) {
    leaf(ctx, x, y, length, length * 0.36, angle, pick(rng, ['#31593a', '#3e6b42', '#4e7b46']), rgba('#233a2c', 0.68), 1.5, rgba('#a6c379', 0.24));
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.9;
  const fgPalette: FernPalette = { dark: '#294b37', mid: '#365f40', light: '#52794c', stem: '#3e6041', ink: '#1f3328' };
  fern(ctx, 24, 696, 142, -1.84, 0.16, 1.25, fgPalette, 0.92, 1.1);
  fern(ctx, 68, 706, 118, -1.42, -0.2, 1.16, fgPalette, 0.9, 1.05);
  fern(ctx, 1256, 698, 148, -1.31, -0.16, 1.3, fgPalette, 0.94, 1.1);
  fern(ctx, 1206, 706, 114, -1.72, 0.2, 1.1, fgPalette, 0.88, 1);
  grassField(ctx, 0, 146, 572, 714, 28, rng, ['#274732', '#355e3b', '#4e7344'], 1.15, 1.68, 0.25);
  grassField(ctx, 1150, 1280, 560, 714, 30, rng, ['#274732', '#355e3b', '#4e7344'], 1.15, 1.68, 0.25);
  flower(ctx, 56, 688, 7.2, 'poppy', rng, 0.26);
  flower(ctx, 96, 706, 6.1, 'daisy', rng, 0.24);
  flower(ctx, 1218, 696, 7.1, 'buttercup', rng, 0.25);
  flower(ctx, 1250, 668, 5.8, 'bluebell', rng, 0.24);
  ctx.restore();
};

const paintForestArena = (ctx: C, rng: Rng): void => {
  ctx.fillStyle = linear(ctx, 0, 0, 0, 460, [
    [0, '#102a2a'],
    [0.3, '#1c413a'],
    [0.62, '#2c5849'],
    [0.86, '#4b735a'],
    [1, '#6d8b64']
  ]);
  ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);

  softEllipseGlow(ctx, 420, 158, 270, 200, '#eef1bc', 0.48);
  softEllipseGlow(ctx, 640, 248, 430, 190, '#b4d5ae', 0.22);
  softEllipseGlow(ctx, 936, 128, 190, 140, '#a9caa1', 0.16);

  const farFoliage: LeafPalette = { dark: '#315a4e', mid: '#3e6d5a', light: '#58856b', glow: '#a2bc8e', ink: '#23453e' };
  const farTree = (x: number, baseY: number, height: number, width: number, alpha: number): void => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    const topY = baseY - height;
    fillPolygon(ctx, [
      [x - width * 0.13, baseY],
      [x - width * 0.05, topY + height * 0.24],
      [x + width * 0.05, topY + height * 0.24],
      [x + width * 0.15, baseY]
    ], linear(ctx, x - width * 0.15, 0, x + width * 0.15, 0, [
      [0, '#3c5b4e'],
      [0.55, '#29473f'],
      [1, '#1c3531']
    ]), rgba('#17302c', 0.5), 1.4);
    canopy(ctx, x, topY + height * 0.2, width * 0.66, height * 0.34, rng, farFoliage, 0.55);
    canopy(ctx, x - width * 0.3, topY + height * 0.36, width * 0.45, height * 0.25, rng, farFoliage, 0.45);
    canopy(ctx, x + width * 0.32, topY + height * 0.34, width * 0.48, height * 0.26, rng, farFoliage, 0.45);
    ctx.restore();
  };
  const farTrees: readonly [number, number, number, number, number][] = [
    [34, 378, 190, 86, 0.72],
    [142, 370, 226, 104, 0.8],
    [250, 384, 166, 78, 0.62],
    [344, 374, 208, 92, 0.72],
    [452, 388, 150, 72, 0.54],
    [552, 376, 190, 86, 0.58],
    [660, 392, 144, 70, 0.42],
    [756, 374, 196, 90, 0.62],
    [862, 388, 164, 78, 0.68],
    [968, 372, 214, 98, 0.76],
    [1078, 386, 174, 82, 0.68],
    [1178, 374, 224, 104, 0.8],
    [1262, 388, 178, 80, 0.7]
  ];
  for (const [x, y, h, w, a] of farTrees) farTree(x, y, h, w, a);

  rollingHill(ctx, 382, 30, mulberry32(203), 0.8, ['#3c6a56', '#284f46'], '#1b3731', 0.52);
  rollingHill(ctx, 404, 26, mulberry32(204), 2.35, ['#4d7859', '#345e4a'], '#17312b', 0.56);

  lightShafts(ctx, 352, -20, 830, [0.7, 0.86, 1.02, 1.18, 1.32], 9, 92, '#f8edb2', 0.145);
  lightShafts(ctx, 590, -40, 740, [0.78, 0.94, 1.08], 8, 68, '#e9efbd', 0.075);

  const trunkDark: TrunkPalette = {
    light: '#836b4f',
    mid: '#5e4c3b',
    dark: '#3b322c',
    shade: '#242522',
    moss: '#517853',
    ink: '#1b2624'
  };
  const trunkMid: TrunkPalette = {
    light: '#8a7254',
    mid: '#66513e',
    dark: '#45392f',
    shade: '#2b2c28',
    moss: '#5a8054',
    ink: '#1e2a26'
  };
  const deepFoliage: LeafPalette = { dark: '#1f493e', mid: '#2f6650', light: '#4d8861', glow: '#a9c681', ink: '#132e29' };
  const midFoliage: LeafPalette = { dark: '#285344', mid: '#3c7356', light: '#629768', glow: '#c4d38b', ink: '#19372f' };

  treeRound(ctx, 72, 532, 432, 116, 212, 158, rng, deepFoliage, trunkDark, 1.22, 12);
  treeRound(ctx, 1210, 530, 424, 112, 206, 154, rng, deepFoliage, trunkDark, 1.2, -10);
  treeRound(ctx, 252, 470, 306, 62, 132, 98, rng, midFoliage, trunkMid, 1.04, 7);
  treeRound(ctx, 1034, 462, 296, 58, 122, 92, rng, midFoliage, trunkMid, 1, -6);

  ctx.fillStyle = linear(ctx, 0, 378, 0, 720, [
    [0, '#4a7354'],
    [0.24, '#3b6149'],
    [0.58, '#2c4d3e'],
    [0.84, '#223e34'],
    [1, '#18312c']
  ]);
  ctx.fillRect(0, 378, ART_WIDTH, 342);

  const mossBank = (y: number, h: number, phase: number, c0: string, c1: string, alpha: number): void => {
    ctx.save();
    ctx.globalAlpha = alpha;
    rollingHill(ctx, y, h, rng, phase, [c0, c1], '#132a26', 0.4);
    ctx.restore();
  };
  mossBank(414, 30, 0.6, '#527b56', '#315340', 0.88);
  mossBank(446, 28, 2.5, '#436b49', '#274636', 0.9);
  softEllipseGlow(ctx, 640, 356, 420, 112, '#bad1a8', 0.16);
  softEllipseGlow(ctx, 642, 522, 520, 150, '#132b27', 0.24);

  const streamSegments: readonly [Point, Point, Point, Point, number, number][] = [
    [[858, 398], [808, 432], [792, 486], [726, 558], 34, 62],
    [[726, 558], [690, 594], [714, 638], [666, 690], 62, 98],
    [[666, 690], [650, 708], [638, 734], [620, 756], 98, 138]
  ];
  for (const [p0, p1, p2, p3, w0, w1] of streamSegments) {
    bezierRibbon(ctx, p0, p1, p2, p3, w0 + 20, w1 + 24, rgba('#1c3831', 0.76));
  }
  for (const [p0, p1, p2, p3, w0, w1] of streamSegments) {
    bezierRibbon(ctx, p0, p1, p2, p3, w0, w1, linear(ctx, 0, 390, 0, 720, [
      [0, '#6cab9a'],
      [0.36, '#4c8d83'],
      [0.72, '#386f70'],
      [1, '#264f58']
    ]), rgba('#152f31', 0.8), 2.4);
  }
  for (const [p0, p1, p2, p3, w0, w1] of streamSegments) {
    for (let i = 0; i < 5; i += 1) {
      const inset = lerp(-0.28, 0.28, i / 4);
      const wobble = (t: number): Point => {
        const inv = 1 - t;
        const x = inv * inv * inv * p0[0] + 3 * inv * inv * t * p1[0] + 3 * inv * t * t * p2[0] + t * t * t * p3[0];
        const y = inv * inv * inv * p0[1] + 3 * inv * inv * t * p1[1] + 3 * inv * t * t * p2[1] + t * t * t * p3[1];
        return [x + inset * lerp(w0, w1, t), y];
      };
      const a = wobble(0.12 + i * 0.03);
      const b = wobble(0.48 + i * 0.03);
      const c = wobble(0.84 - i * 0.02);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo(b[0] + rand(rng, -8, 8), b[1], c[0], c[1]);
      ctx.strokeStyle = rgba(i % 2 === 0 ? '#c8eeda' : '#9bd3c4', rand(rng, 0.22, 0.44));
      ctx.lineWidth = rand(rng, 1.1, 2.1);
      ctx.stroke();
    }
  }
  const steppingStone = (x: number, y: number, rx: number, ry: number): void => {
    fillEllipse(ctx, x + 2, y + ry * 0.72, rx * 1.06, ry * 0.55, rgba('#132c2b', 0.46));
    fillEllipse(ctx, x, y + 2, rx, ry, linear(ctx, x - rx, y - ry, x + rx, y + ry, [
      [0, '#b2b29b'],
      [0.45, '#838a7c'],
      [1, '#505e59']
    ]));
    strokeEllipse(ctx, x, y + 2, rx, ry, rgba('#1a2d2b', 0.78), 1.8);
    strokeEllipse(ctx, x - rx * 0.12, y - ry * 0.18, rx * 0.62, ry * 0.48, rgba('#e5ebd0', 0.4), 1.4, -0.12, Math.PI, Math.PI * 1.55);
    fillEllipse(ctx, x - rx * 0.34, y - ry * 0.64, rx * 0.4, ry * 0.2, rgba('#64805f', 0.72), -0.1);
  };
  steppingStone(738, 526, 28, 9);
  steppingStone(706, 588, 33, 10);
  steppingStone(680, 654, 38, 11);
  steppingStone(656, 718, 44, 12);

  const rootStrand = (x0: number, y0: number, x1: number, y1: number, width: number): void => {
    const mx = (x0 + x1) / 2;
    const my = Math.max(y0, y1) + 18;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.strokeStyle = rgba('#152923', 0.82);
    ctx.lineWidth = width + 3;
    ctx.stroke();
    ctx.strokeStyle = '#594b3b';
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.strokeStyle = rgba('#8c7858', 0.62);
    ctx.lineWidth = Math.max(1.2, width * 0.28);
    ctx.stroke();
  };
  rootStrand(86, 516, 236, 498, 12);
  rootStrand(72, 528, 186, 528, 9);
  rootStrand(260, 474, 350, 490, 7);
  rootStrand(1196, 516, 1052, 494, 12);
  rootStrand(1212, 530, 1114, 522, 9);
  rootStrand(1018, 470, 928, 486, 7);

  const logX = 1096;
  const logY = 462;
  ctx.save();
  softEllipseGlow(ctx, logX + 6, logY + 21, 108, 24, '#10231f', 0.46);
  fillRoundRect(ctx, logX - 92, logY - 10, 176, 34, 17, linear(ctx, logX - 92, logY - 12, logX - 68, logY + 24, [
    [0, '#8a7353'],
    [0.36, '#65523f'],
    [0.8, '#413a31'],
    [1, '#292b29']
  ]));
  roundRectPath(ctx, logX - 92, logY - 10, 176, 34, 17);
  ctx.strokeStyle = rgba('#192824', 0.88);
  ctx.lineWidth = 2.8;
  ctx.stroke();
  for (let i = 0; i < 7; i += 1) {
    const bx = logX - 72 + i * 22 + rand(rng, -5, 5);
    strokeWavy(ctx, bx, logY - 5 + rand(rng, 0, 7), bx + rand(rng, -5, 8), logY + 15 + rand(rng, -2, 4), 4, 1.8, rng, rgba('#2e2a25', rand(rng, 0.36, 0.64)), rand(rng, 1, 1.8));
  }
  fillEllipse(ctx, logX + 82, logY + 7, 13, 18, '#c5a577');
  strokeEllipse(ctx, logX + 82, logY + 7, 13, 18, rgba('#302920', 0.84), 2.2);
  for (let i = 1; i <= 3; i += 1) strokeEllipse(ctx, logX + 82, logY + 7, i * 3.4, i * 4.7, rgba('#725a3f', 0.72), 1.1);
  fillEllipse(ctx, logX - 54, logY - 11, 48, 8, rgba('#658457', 0.94), -0.06);
  fillEllipse(ctx, logX - 8, logY - 12, 28, 6, rgba('#7e9c62', 0.8), 0.04);
  mushroom(ctx, logX - 48, logY - 10, 8.5, ['#e9dfc7', '#c5b696', '#8a7a61'], ['#f5ecd9', '#c9b99b'], true);
  mushroom(ctx, logX - 27, logY - 7, 5.8, ['#d8c6a5', '#ad9a7b', '#7d6e57'], ['#f2e9d4', '#b9a98b'], false);
  fern(ctx, logX + 58, logY - 2, 54, -2.1, 0.2, 0.66, { dark: '#2f5a43', mid: '#467655', light: '#6f9865', stem: '#3a6248', glow: '#c8d594', ink: '#173129' }, 0.9, 0.82);
  ctx.restore();

  const rockColorsA: RockPalette = { light: '#a9b39c', mid: '#7c8f80', dark: '#51685d', shade: '#304740', ink: '#192b28' };
  const rockColorsB: RockPalette = { light: '#8fa18e', mid: '#657d70', dark: '#445b52', shade: '#273c37', ink: '#162724' };
  softRock(ctx, 144, 472, 78, 42, rng, rockColorsA, 1.1);
  softRock(ctx, 188, 486, 42, 24, rng, rockColorsB, 0.92);
  softRock(ctx, 1138, 488, 84, 44, rng, rockColorsB, 1.1);
  softRock(ctx, 1178, 476, 42, 25, rng, rockColorsA, 0.9);
  softRock(ctx, 352, 444, 52, 28, rng, rockColorsB, 0.9);
  softRock(ctx, 898, 456, 48, 26, rng, rockColorsA, 0.88);

  const forestFern: FernPalette = { dark: '#254b3b', mid: '#386650', light: '#628c5f', stem: '#3c634b', glow: '#c8d79b', ink: '#132c26' };
  fern(ctx, 122, 492, 84, -2.34, 0.22, 0.86, forestFern, 0.92, 0.9);
  fern(ctx, 104, 498, 64, -2.62, -0.18, 0.72, forestFern, 0.86, 0.86);
  fern(ctx, 1164, 504, 92, -0.78, -0.22, 0.9, forestFern, 0.94, 0.92);
  fern(ctx, 1192, 498, 66, -0.52, 0.16, 0.72, forestFern, 0.88, 0.86);
  fern(ctx, 430, 456, 64, -2.08, 0.2, 0.68, forestFern, 0.82, 0.8);
  fern(ctx, 812, 452, 62, -1.06, -0.18, 0.66, forestFern, 0.78, 0.8);

  mushroom(ctx, 152, 470, 12, ['#e4d7b6', '#b99e72', '#7e6648'], ['#f7efdb', '#cdbb97'], true, '#f7e4ae');
  mushroom(ctx, 174, 480, 8, ['#d5bf95', '#a9865c', '#74583d'], ['#f5ecd8', '#c9b593'], true);
  mushroom(ctx, 1128, 482, 11, ['#d8b48a', '#b18158', '#7c573c'], ['#f4ead3', '#c7b08c'], true, '#f4d7a0');
  mushroom(ctx, 1105, 488, 7, ['#caa77f', '#9b7250', '#6d4f38'], ['#efe4cc', '#bda98a'], false);
  mushroom(ctx, 356, 452, 7.5, ['#d6d2b3', '#a8aa85', '#747b62'], ['#f3ecd8', '#c5b999'], false, '#dcebc2');

  for (let i = 0; i < 5; i += 1) {
    const x = 520 + i * 44 + rand(rng, -14, 14);
    const y = 444 + i * 13 + rand(rng, -8, 8);
    softEllipseGlow(ctx, x, y, 30, 12, '#e1ebc5', 0.26);
  }

  const grassColors: readonly [string, string, string] = ['#355c42', '#4c744a', '#70945c'];
  grassField(ctx, 0, 1280, 408, 706, 98, rng, grassColors, 0.3, 0.92, 0.2);
  grassField(ctx, 0, 230, 438, 706, 44, rng, ['#244a39', '#386244', '#557e4d'], 0.62, 1.25, 0.28);
  grassField(ctx, 1040, 1280, 436, 706, 46, rng, ['#244a39', '#386244', '#557e4d'], 0.62, 1.25, 0.28);
  grassField(ctx, 430, 840, 486, 706, 30, rng, ['#2c5140', '#41694a', '#607f53'], 0.38, 0.78, 0.2);
  scatterFlowers(ctx, 18, 190, 470, 686, 14, rng, ['bluebell', 'daisy'], 2.1, 4.3, 0.22);
  scatterFlowers(ctx, 1080, 1260, 470, 686, 16, rng, ['bluebell', 'daisy'], 2.2, 4.5, 0.22);

  const vine = (x: number, length: number, sway: number): void => {
    const points: Point[] = [[x, -8], [x + sway * 0.25, length * 0.34], [x + sway * 0.7, length * 0.66], [x + sway, length]];
    smoothOpenPath(ctx, points);
    ctx.strokeStyle = rgba('#162c26', 0.9);
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = '#4d7150';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    for (let i = 1; i <= 5; i += 1) {
      const t = i / 5.6;
      const px = x + sway * t * t;
      const py = length * t;
      leaf(ctx, px, py, 17 + (i % 2) * 5, 6.6, i % 2 === 0 ? 0.55 : 2.5, i % 2 === 0 ? '#4f7c58' : '#3b6650', rgba('#16302a', 0.8), 1.2, rgba('#c5d99a', 0.28));
    }
  };
  vine(176, 150, 18);
  vine(386, 112, -14);
  vine(902, 104, 16);
  vine(1094, 146, -20);

  ctx.save();
  ctx.globalAlpha = 0.24;
  softEllipseGlow(ctx, 500, 410, 360, 54, '#d9e8c5', 0.52);
  softEllipseGlow(ctx, 900, 450, 300, 46, '#c6dab9', 0.4);
  ctx.restore();
  lightShafts(ctx, 410, -30, 830, [0.7, 0.86, 1.02, 1.17], 12, 104, '#fbf1b8', 0.11);
  lightMotes(ctx, rng, 34, 150, 130, 1130, 600, ['#f6e7a8', '#c7e7b4', '#e9f2c9'], 1.1, 2.7, 0.3, true);

  ctx.save();
  ctx.filter = 'blur(1.5px)';
  ctx.globalAlpha = 0.9;
  const fgFern: FernPalette = { dark: '#122a25', mid: '#1e3f33', light: '#315b43', stem: '#254635', glow: '#7fa272', ink: '#081916' };
  fern(ctx, 14, 708, 162, -1.86, 0.16, 1.36, fgFern, 0.95, 1.2);
  fern(ctx, 66, 716, 132, -1.36, -0.22, 1.22, fgFern, 0.92, 1.12);
  fern(ctx, 1264, 710, 166, -1.28, -0.16, 1.36, fgFern, 0.95, 1.2);
  fern(ctx, 1200, 718, 128, -1.76, 0.22, 1.18, fgFern, 0.92, 1.1);
  leaf(ctx, 22, 614, 96, 22, -1.04, '#17352c', rgba('#091c18', 0.86), 2, rgba('#739364', 0.26));
  leaf(ctx, 1248, 608, 104, 24, -2.06, '#17352c', rgba('#091c18', 0.86), 2, rgba('#739364', 0.26));
  grassField(ctx, 0, 140, 598, 716, 24, rng, ['#102823', '#1a3a2f', '#2b513c'], 1.1, 1.62, 0.24);
  grassField(ctx, 1150, 1280, 594, 716, 24, rng, ['#102823', '#1a3a2f', '#2b513c'], 1.1, 1.62, 0.24);
  ctx.restore();
};

type CrystalPalette = { light: string; mid: string; dark: string; core: string; ink: string; glow: string };

const crystalCluster = (ctx: C, x: number, baseY: number, size: number, count: number, rng: Rng, palette: CrystalPalette): void => {
  softEllipseGlow(ctx, x, baseY - size * 0.7, size * 3.4, size * 2.6, palette.glow, 0.34);
  const shards: { offset: number; height: number; width: number; lean: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    const middle = i === Math.floor(count / 2);
    const offset = (i - (count - 1) / 2) * size * 0.34 + rand(rng, -size * 0.12, size * 0.12);
    shards.push({
      offset,
      height: size * (middle ? 1.58 : rand(rng, 0.62, 1.16)),
      width: size * rand(rng, 0.2, 0.33),
      lean: offset / (size * 2.5) + rand(rng, -0.16, 0.16)
    });
  }
  shards.sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));
  for (const shard of shards) {
    const bx = x + shard.offset;
    const tipX = bx + shard.lean * shard.height * 0.6;
    const tipY = baseY - shard.height;
    const w = shard.width;
    const points: Point[] = [
      [bx - w, baseY],
      [bx - w * 0.82 + shard.lean * shard.height * 0.24, baseY - shard.height * 0.56],
      [tipX, tipY],
      [bx + w * 0.8 + shard.lean * shard.height * 0.24, baseY - shard.height * 0.52],
      [bx + w, baseY]
    ];
    fillPolygon(ctx, points, linear(ctx, bx - w, baseY, tipX + w, tipY, [
      [0, palette.dark],
      [0.34, palette.mid],
      [0.72, palette.light],
      [1, palette.core]
    ]), rgba(palette.ink, 0.86), Math.max(1.5, size * 0.065));
    ctx.save();
    fillPolygon(ctx, points, palette.mid);
    ctx.clip();
    fillPolygon(ctx, [
      [tipX, tipY],
      [bx + w, baseY],
      [bx + w * 0.16, baseY],
      [bx + w * 0.12, baseY - shard.height * 0.44]
    ], rgba(palette.dark, 0.5));
    fillPolygon(ctx, [
      [tipX, tipY],
      [bx - w, baseY],
      [bx - w * 0.38, baseY],
      [bx - w * 0.28, baseY - shard.height * 0.52]
    ], rgba(palette.light, 0.48));
    ctx.beginPath();
    ctx.moveTo(tipX, tipY + shard.height * 0.05);
    ctx.lineTo(bx - w * 0.1 + shard.lean * shard.height * 0.16, baseY - shard.height * 0.1);
    ctx.strokeStyle = rgba(palette.core, 0.86);
    ctx.lineWidth = Math.max(1.1, w * 0.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + w * 0.08, baseY - shard.height * 0.66);
    ctx.lineTo(bx + w * 0.42, baseY - shard.height * 0.22);
    ctx.strokeStyle = rgba(palette.ink, 0.34);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < 4; i += 1) {
    const px = x + rand(rng, -size * 0.9, size * 0.9);
    const py = baseY + rand(rng, -1, 5);
    softRock(ctx, px, py, size * rand(rng, 0.38, 0.62), size * rand(rng, 0.16, 0.28), rng, {
      light: palette.light,
      mid: palette.mid,
      dark: palette.dark,
      shade: palette.ink,
      ink: palette.ink
    }, 0.7);
  }
};

const rockSpire = (ctx: C, x: number, baseY: number, width: number, height: number, rng: Rng, colors: RockPalette, lean = 0, ribs = true): void => {
  const half = width * 0.5;
  const tipX = x + lean;
  const tipY = baseY - height;
  const ink = colors.ink ?? INK;
  const points: Point[] = [
    [x - half, baseY],
    [x - half * rand(rng, 0.76, 0.94), baseY - height * rand(rng, 0.26, 0.42)],
    [x - half * rand(rng, 0.34, 0.54), baseY - height * rand(rng, 0.64, 0.82)],
    [tipX - half * 0.1, tipY + height * 0.08],
    [tipX, tipY],
    [tipX + half * 0.13, tipY + height * 0.1],
    [x + half * rand(rng, 0.36, 0.56), baseY - height * rand(rng, 0.58, 0.78)],
    [x + half * rand(rng, 0.8, 1), baseY - height * rand(rng, 0.24, 0.4)],
    [x + half, baseY]
  ];
  softEllipseGlow(ctx, x + 6, baseY + 2, width * 0.9, width * 0.24, '#0d1518', 0.42);
  fillPolygon(ctx, points, linear(ctx, x - half, tipY, x + half, baseY, [
    [0, colors.light],
    [0.3, colors.mid],
    [0.7, colors.dark],
    [1, colors.shade]
  ]), rgba(ink, 0.88), 2.2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(points[0]![0], points[0]![1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i]![0], points[i]![1]);
  ctx.closePath();
  ctx.clip();
  fillPolygon(ctx, [
    [tipX + half * 0.16, tipY + height * 0.12],
    [x + half * 1.2, baseY],
    [x + half * 0.16, baseY],
    [x + half * 0.08, baseY - height * 0.4]
  ], rgba(colors.shade, 0.56));
  fillPolygon(ctx, [
    [tipX, tipY],
    [x - half * 0.4, baseY],
    [x - half * 0.88, baseY],
    [x - half * 0.42, baseY - height * 0.54]
  ], rgba(colors.light, 0.34));
  if (ribs) {
    for (let i = 0; i < 4; i += 1) {
      const t = 0.24 + i * 0.17;
      const y = baseY - height * t;
      const halfSpan = half * (1 - t * 0.7) * rand(rng, 0.62, 0.86);
      ctx.beginPath();
      ctx.moveTo(x - halfSpan, y);
      ctx.quadraticCurveTo(x + rand(rng, -half * 0.1, half * 0.14), y + rand(rng, 4, 11), x + halfSpan, y - rand(rng, 2, 8));
      ctx.strokeStyle = rgba(ink, rand(rng, 0.26, 0.44));
      ctx.lineWidth = rand(rng, 1.1, 1.9);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.moveTo(tipX - half * 0.08, tipY + height * 0.14);
  ctx.lineTo(x - half * 0.14, baseY - height * 0.3);
  ctx.lineTo(x + half * 0.04, baseY - height * 0.18);
  ctx.strokeStyle = rgba(ink, 0.54);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
};

const hangingStalactite = (ctx: C, x: number, topY: number, width: number, length: number, rng: Rng, colors: RockPalette, lean = 0): void => {
  const half = width * 0.5;
  const ink = colors.ink ?? INK;
  const tipX = x + lean;
  const tipY = topY + length;
  const points: Point[] = [
    [x - half, topY],
    [x - half * rand(rng, 0.7, 0.9) + lean * 0.18, topY + length * 0.34],
    [x - half * rand(rng, 0.22, 0.4) + lean * 0.6, topY + length * 0.72],
    [tipX, tipY],
    [x + half * rand(rng, 0.24, 0.42) + lean * 0.58, topY + length * 0.68],
    [x + half * rand(rng, 0.72, 0.94) + lean * 0.18, topY + length * 0.3],
    [x + half, topY]
  ];
  fillPolygon(ctx, points, linear(ctx, x - half, topY, x + half, tipY, [
    [0, colors.light],
    [0.32, colors.mid],
    [0.74, colors.dark],
    [1, colors.shade]
  ]), rgba(ink, 0.86), 2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(points[0]![0], points[0]![1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i]![0], points[i]![1]);
  ctx.closePath();
  ctx.clip();
  fillPolygon(ctx, [
    [x + half * 0.08, topY],
    [x + half * 1.1, topY],
    [tipX + half * 0.12, tipY],
    [tipX, tipY],
    [x + half * 0.12 + lean * 0.4, topY + length * 0.46]
  ], rgba(colors.shade, 0.5));
  ctx.beginPath();
  ctx.moveTo(x - half * 0.42, topY + length * 0.12);
  ctx.quadraticCurveTo(x - half * 0.24 + lean * 0.3, topY + length * 0.5, tipX - half * 0.04, tipY - length * 0.1);
  ctx.strokeStyle = rgba(colors.light, 0.48);
  ctx.lineWidth = Math.max(1.2, width * 0.08);
  ctx.stroke();
  for (let i = 0; i < 2; i += 1) {
    const ly = topY + length * (0.28 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(x - half * 0.62, ly);
    ctx.quadraticCurveTo(x, ly + 5, x + half * 0.6, ly - 2);
    ctx.strokeStyle = rgba(ink, 0.32);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
};

const cavernRidge = (ctx: C, baseY: number, amplitude: number, seed: number, colors: readonly [string, string], ink: string, inkAlpha = 0.42): void => {
  const rng = mulberry32(seed);
  const points: Point[] = [[-70, baseY + 10]];
  const count = 15;
  for (let i = 0; i <= count; i += 1) {
    const x = -70 + (i / count) * 1420;
    const y = baseY - rand(rng, 0.12, 1) * amplitude;
    points.push([x, y]);
  }
  points.push([1350, baseY + 160], [-70, baseY + 160]);
  ctx.beginPath();
  ctx.moveTo(points[0]![0], points[0]![1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i]![0], points[i]![1]);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, baseY - amplitude, 0, baseY + 120, [
    [0, colors[0]],
    [1, colors[1]]
  ]);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(points[0]![0], points[0]![1]);
  for (let i = 1; i < points.length - 2; i += 1) ctx.lineTo(points[i]![0], points[i]![1]);
  ctx.strokeStyle = rgba(ink, inkAlpha);
  ctx.lineWidth = 2.2;
  ctx.stroke();
};

const CAVE_CYAN: CrystalPalette = {
  light: '#c9fff5',
  mid: '#63ded7',
  dark: '#287f8c',
  core: '#f7fffc',
  ink: '#07222b',
  glow: '#7ef3e8'
};

const CAVE_AMBER: CrystalPalette = {
  light: '#ffe9b0',
  mid: '#e9b75d',
  dark: '#9b642f',
  core: '#fff9df',
  ink: '#2e2016',
  glow: '#ffd184'
};

const CAVE_ROCK_A: RockPalette = { light: '#899994', mid: '#596e6f', dark: '#344a50', shade: '#1a2a32', ink: '#0b171e' };
const CAVE_ROCK_B: RockPalette = { light: '#7e8b82', mid: '#54656a', dark: '#304448', shade: '#16262c', ink: '#08151b' };
const CAVE_ROCK_WARM: RockPalette = { light: '#a39478', mid: '#746756', dark: '#4a423b', shade: '#27292a', ink: '#13191c' };

const paintCaveBackdrop = (ctx: C, rng: Rng): void => {
  ctx.fillStyle = linear(ctx, 0, 0, 0, 430, [
    [0, '#0a151e'],
    [0.24, '#142630'],
    [0.52, '#24383f'],
    [0.76, '#354747'],
    [1, '#465046']
  ]);
  ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);

  fillPolygon(ctx, [
    [-20, -10], [318, -10], [286, 74], [304, 156], [256, 236], [272, 308], [-20, 340]
  ], linear(ctx, 0, 40, 290, 330, [
    [0, '#435758'],
    [0.38, '#2c4249'],
    [0.72, '#1b2d36'],
    [1, '#101e26']
  ]), rgba('#09151b', 0.84), 2.4);
  fillPolygon(ctx, [
    [1300, -10], [982, -10], [1012, 82], [984, 166], [1036, 238], [1012, 314], [1300, 342]
  ], linear(ctx, 1300, 30, 1010, 334, [
    [0, '#3e5357'],
    [0.4, '#293f48'],
    [0.74, '#192b35'],
    [1, '#0e1c25']
  ]), rgba('#09151b', 0.84), 2.4);

  ctx.fillStyle = linear(ctx, 0, 60, 0, 330, [
    [0, '#1b303a'],
    [0.44, '#213b44'],
    [0.78, '#29464b'],
    [1, '#38514d']
  ]);
  fillPolygon(ctx, [[260, 42], [1010, 48], [1050, 320], [222, 326]], rgba('#1f3941', 0.76));

  const strata = (x0: number, x1: number, y0: number, y1: number, color: string, alpha: number, rows: number): void => {
    for (let i = 0; i < rows; i += 1) {
      const y = lerp(y0, y1, (i + 0.5) / rows) + rand(rng, -9, 9);
      ctx.beginPath();
      ctx.moveTo(x0 + rand(rng, 0, 24), y);
      for (let k = 1; k <= 5; k += 1) {
        const x = lerp(x0, x1, k / 5);
        ctx.lineTo(x, y + rand(rng, -10, 10));
      }
      ctx.strokeStyle = rgba(color, alpha * rand(rng, 0.68, 1.1));
      ctx.lineWidth = rand(rng, 1.2, 2.2);
      ctx.stroke();
    }
  };
  strata(-10, 290, 26, 292, '#93aaa2', 0.2, 8);
  strata(1008, 1290, 34, 296, '#93aaa2', 0.18, 8);
  strata(222, 1058, 150, 300, '#0c1d26', 0.26, 6);

  const skylightPoints: Point[] = [
    [306, -12], [326, 18], [356, 36], [392, 45], [424, 33], [454, 46], [486, 24], [514, -12]
  ];
  softEllipseGlow(ctx, 410, 18, 218, 156, '#dcf8eb', 0.56);
  fillPolygon(ctx, skylightPoints, radial(ctx, 410, 8, 10, 165, [
    [0, '#fbfff4'],
    [0.38, '#e3f5e7'],
    [0.72, '#a8d5cf'],
    [1, '#5e9697']
  ]), rgba('#0c2028', 0.9), 3.4);
  const skylightRim: readonly [number, number, number, number, number][] = [[320, 8, 46, 18, -0.5], [366, 34, 44, 16, -0.12], [442, 34, 40, 15, 0.2], [486, 16, 44, 18, 0.58]];
  for (const [x, y, w, h, a] of skylightRim) softRock(ctx, x, y + h * 0.32, w, h, rng, CAVE_ROCK_A, 0.86);

  softEllipseGlow(ctx, 640, 256, 440, 150, '#5ca3a3', 0.16);
  softEllipseGlow(ctx, 372, 174, 190, 120, '#b7e1d5', 0.22);

  const backCrystalVein = (points: readonly Point[], color: string, scale: number): void => {
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i]!;
      const b = points[i + 1]!;
      softEllipseGlow(ctx, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 26 * scale, 18 * scale, color, 0.24);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo((a[0] + b[0]) / 2 + rand(rng, -5, 5), (a[1] + b[1]) / 2 + rand(rng, -5, 5));
      ctx.lineTo(b[0], b[1]);
      ctx.strokeStyle = rgba('#09171e', 0.86);
      ctx.lineWidth = 5.2 * scale;
      ctx.stroke();
      ctx.strokeStyle = rgba(color, 0.8);
      ctx.lineWidth = 2.4 * scale;
      ctx.stroke();
      ctx.strokeStyle = rgba('#f3fffb', 0.72);
      ctx.lineWidth = 0.9 * scale;
      ctx.stroke();
    }
  };
  backCrystalVein([[18, 196], [78, 222], [116, 278], [98, 324], [146, 366]], '#6ce4dd', 1);
  backCrystalVein([[1260, 176], [1208, 206], [1180, 266], [1198, 314], [1160, 352]], '#6ce4dd', 1);
  backCrystalVein([[298, 132], [330, 158], [322, 206]], '#6ce4dd', 0.7);
  backCrystalVein([[992, 128], [962, 160], [974, 212]], '#6ce4dd', 0.7);
  backCrystalVein([[344, 286], [380, 306], [414, 298]], '#efbd6f', 0.62);
  backCrystalVein([[956, 288], [920, 304], [892, 294]], '#efbd6f', 0.62);

  const ceilingPoints: Point[] = [
    [-20, -20], [1300, -20], [1300, 28], [1224, 48], [1140, 26], [1052, 52], [960, 24], [864, 42], [770, 22], [672, 40], [580, 22], [486, 44], [396, 20], [310, 46], [224, 24], [134, 50], [52, 30], [-20, 54]
  ];
  fillPolygon(ctx, ceilingPoints, linear(ctx, 0, 0, 0, 60, [
    [0, '#091319'],
    [0.62, '#172932'],
    [1, '#263b41']
  ]), rgba('#060f14', 0.9), 2.4);
  const stalactites: readonly [number, number, number, number, number][] = [
    [34, 26, 58, 132, 8], [104, 28, 40, 86, -5], [176, 26, 48, 116, 7], [244, 24, 34, 72, -3],
    [316, 20, 30, 52, 4], [472, 22, 26, 42, -2], [552, 20, 24, 32, 3], [716, 22, 24, 36, -3],
    [792, 22, 26, 44, 2], [858, 22, 30, 54, -4], [934, 22, 28, 48, 3], [1020, 26, 40, 96, -6],
    [1088, 28, 34, 68, 5], [1158, 24, 44, 118, -8], [1232, 28, 56, 142, 9]
  ];
  for (const [x, top, w, h, lean] of stalactites) hangingStalactite(ctx, x, top, w, h, rng, CAVE_ROCK_A, lean);
  hangingStalactite(ctx, 68, 44, 26, 58, rng, CAVE_ROCK_B, -3);
  hangingStalactite(ctx, 1210, 48, 28, 68, rng, CAVE_ROCK_B, 4);
  hangingStalactite(ctx, 276, 36, 22, 38, rng, CAVE_ROCK_B, 2);
  hangingStalactite(ctx, 1004, 42, 24, 44, rng, CAVE_ROCK_B, -2);

  const lake = (): void => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(190, 318);
    ctx.bezierCurveTo(330, 304, 520, 312, 678, 326);
    ctx.bezierCurveTo(760, 334, 834, 344, 872, 360);
    ctx.bezierCurveTo(760, 374, 500, 380, 246, 358);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 306, 0, 378, [
      [0, '#4f898b'],
      [0.34, '#316c75'],
      [0.7, '#1d4a58'],
      [1, '#12323f']
    ]);
    ctx.fill();
    ctx.clip();
    for (let i = 0; i < 26; i += 1) {
      const y = rand(rng, 314, 372);
      const x = rand(rng, 210, 840);
      const width = rand(rng, 26, 128);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + width * 0.5, y + rand(rng, -3, 3), x + width, y);
      ctx.strokeStyle = rgba(i % 3 === 0 ? '#bdebe2' : i % 3 === 1 ? '#74cfcb' : '#e3bf7b', rand(rng, 0.14, 0.42));
      ctx.lineWidth = rand(rng, 1, 2.4);
      ctx.stroke();
    }
    for (let i = 0; i < 5; i += 1) {
      const x = 340 + i * 98 + rand(rng, -24, 24);
      softEllipseGlow(ctx, x, 336, 42, 9, i % 2 === 0 ? '#8be9e0' : '#f1c77c', 0.26);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(190, 318);
    ctx.bezierCurveTo(330, 304, 520, 312, 678, 326);
    ctx.bezierCurveTo(760, 334, 834, 344, 872, 360);
    ctx.strokeStyle = rgba('#0b1c22', 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(246, 358);
    ctx.bezierCurveTo(500, 380, 760, 374, 872, 360);
    ctx.strokeStyle = rgba('#0b1c22', 0.76);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(238, 362);
    ctx.bezierCurveTo(500, 385, 760, 380, 880, 363);
    ctx.strokeStyle = rgba('#9ab5a6', 0.34);
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  lake();

  crystalCluster(ctx, 112, 478, 25, 5, rng, CAVE_CYAN);
  crystalCluster(ctx, 274, 420, 14, 3, rng, CAVE_CYAN);
  crystalCluster(ctx, 1174, 468, 27, 6, rng, CAVE_CYAN);
  crystalCluster(ctx, 1042, 424, 13, 3, rng, CAVE_CYAN);
  crystalCluster(ctx, 536, 460, 10, 3, rng, CAVE_AMBER);
  crystalCluster(ctx, 866, 452, 9, 3, rng, CAVE_AMBER);
  crystalCluster(ctx, 366, 312, 11, 3, rng, CAVE_CYAN);
  crystalCluster(ctx, 904, 318, 10, 3, rng, CAVE_CYAN);

  const pillarX = 1134;
  const pillarBase = 416;
  softEllipseGlow(ctx, pillarX + 2, pillarBase + 3, 38, 12, '#071418', 0.52);
  const ruinColors: RockPalette = { light: '#c0b492', mid: '#90856e', dark: '#625b4d', shade: '#393a36', ink: '#1b2221' };
  stoneBlock(ctx, pillarX - 20, pillarBase - 26, 40, 26, rng, ruinColors, 3, 0.78);
  stoneBlock(ctx, pillarX - 17, pillarBase - 70, 34, 44, rng, ruinColors, 3, 0.74);
  stoneBlock(ctx, pillarX - 15, pillarBase - 112, 30, 42, rng, ruinColors, 3, 0.74);
  fillPolygon(ctx, [[pillarX - 15, pillarBase - 112], [pillarX + 1, pillarBase - 126], [pillarX + 15, pillarBase - 108], [pillarX + 4, pillarBase - 116]], ruinColors.mid, rgba(ruinColors.ink!, 0.8), 1.8);
  for (let i = 0; i < 3; i += 1) {
    const gy = pillarBase - 44 - i * 28;
    ctx.beginPath();
    ctx.moveTo(pillarX - 10, gy);
    ctx.lineTo(pillarX - 2, gy - 5);
    ctx.lineTo(pillarX + 4, gy + 1);
    ctx.lineTo(pillarX + 11, gy - 4);
    ctx.strokeStyle = rgba('#72e5db', 0.72);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    softEllipseGlow(ctx, pillarX, gy - 2, 17, 11, '#78e9df', 0.2);
  }
  stoneBlock(ctx, 212, 444, 54, 22, rng, ruinColors, 3, 0.66);
  stoneBlock(ctx, 224, 412, 32, 32, rng, ruinColors, 2.5, 0.65);
  fillPolygon(ctx, [[224, 414], [244, 396], [257, 412], [244, 408]], ruinColors.mid, rgba(ruinColors.ink!, 0.8), 1.6);

  lightShafts(ctx, 404, -14, 820, [0.76, 0.9, 1.04, 1.18, 1.34], 11, 108, '#d8f5e9', 0.14);
  softEllipseGlow(ctx, 474, 220, 180, 56, '#d7f2e7', 0.12);

  ctx.save();
  ctx.filter = 'blur(1.9px)';
  const fgCave: RockPalette = { light: '#455c60', mid: '#263b42', dark: '#14272e', shade: '#09171e', ink: '#040e14' };
  hangingStalactite(ctx, 26, -10, 86, 174, rng, fgCave, -14);
  hangingStalactite(ctx, 118, -14, 58, 120, rng, fgCave, 10);
  hangingStalactite(ctx, 1256, -10, 88, 178, rng, fgCave, 14);
  hangingStalactite(ctx, 1160, -16, 54, 116, rng, fgCave, -9);
  softRock(ctx, -8, 696, 242, 178, rng, fgCave, 1.12);
  softRock(ctx, 100, 736, 170, 110, rng, fgCave, 1.05);
  softRock(ctx, 1288, 700, 250, 184, rng, fgCave, 1.12);
  softRock(ctx, 1178, 738, 178, 112, rng, fgCave, 1.05);
  crystalCluster(ctx, 54, 670, 15, 4, rng, CAVE_CYAN);
  crystalCluster(ctx, 1232, 674, 16, 5, rng, CAVE_CYAN);
  ctx.restore();
  softEllipseGlow(ctx, 0, 730, 170, 134, '#07141b', 0.54);
  softEllipseGlow(ctx, 1280, 730, 170, 134, '#07141b', 0.54);
};

const paintGymArena = (ctx: C, rng: Rng): void => {
  ctx.fillStyle = linear(ctx, 0, 0, 0, 430, [
    [0, '#8f6d50'],
    [0.12, '#d7b98a'],
    [0.42, '#e3c79a'],
    [0.76, '#c69f6f'],
    [1, '#9b714d']
  ]);
  ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);

  softEllipseGlow(ctx, 640, 172, 420, 190, '#fff0bc', 0.22);
  softEllipseGlow(ctx, 94, 196, 150, 190, '#5f4030', 0.22);
  softEllipseGlow(ctx, 1192, 194, 154, 190, '#5b3e30', 0.22);

  const brickColors = ['#dcbd8d', '#d2af7e', '#caa574', '#e1c596', '#c39d6d'];
  const brickRow = 22;
  for (let row = 0; row < 13; row += 1) {
    const y = 25 + row * brickRow;
    let x = -30 - (row % 2) * 38;
    while (x < ART_WIDTH + 20) {
      const width = rand(rng, 58, 86);
      const tone = pick(rng, brickColors);
      fillPolygon(ctx, [
        [x + rand(rng, -2, 2), y + rand(rng, -1.2, 1.2)],
        [x + width + rand(rng, -2, 2), y + rand(rng, -1.2, 1.2)],
        [x + width + rand(rng, -2, 2), y + brickRow - 2 + rand(rng, -1, 1)],
        [x + rand(rng, -2, 2), y + brickRow - 2 + rand(rng, -1, 1)]
      ], rgba(tone, rand(rng, 0.46, 0.76)));
      if (row % 3 === 0 || rng() > 0.65) {
        ctx.beginPath();
        ctx.moveTo(x + 7, y + 5.5);
        ctx.quadraticCurveTo(x + width * 0.42, y + rand(rng, 2, 8), x + width - 8, y + 5);
        ctx.strokeStyle = rgba('#fff0ca', rand(rng, 0.1, 0.22));
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x, y + brickRow - 2);
      ctx.lineTo(x + width, y + brickRow - 2);
      ctx.strokeStyle = rgba('#70513b', 0.28);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      x += width;
    }
  }
  for (let i = 0; i < 28; i += 1) {
    const x = rand(rng, 20, 1260);
    const y = rand(rng, 52, 282);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + rand(rng, 12, 34), y + rand(rng, -7, 7), x + rand(rng, 34, 76), y + rand(rng, -3, 3));
    ctx.strokeStyle = rgba(pick(rng, ['#86654a', '#f1d7a7', '#a37d56']), rand(rng, 0.08, 0.18));
    ctx.lineWidth = rand(rng, 1.2, 3);
    ctx.stroke();
  }

  for (const gx of [112, 456, 752, 1094]) {
    fillPolygon(ctx, [[gx, -18], [gx + 86, -18], [gx + 102, 34], [gx - 16, 34]], linear(ctx, gx, 0, gx + 86, 34, [
      [0, '#6f5744'],
      [0.42, '#967655'],
      [1, '#5a4638']
    ]), rgba('#322b27', 0.76), 2);
  }
  woodBeam(ctx, -20, 2, 1320, 32, rng, { light: '#b79062', mid: '#8d6848', dark: '#5f4535', ink: '#2e2925' }, true);
  woodBeam(ctx, -20, 38, 1320, 12, rng, { light: '#a88259', mid: '#7b5a41', dark: '#513b30', ink: '#2e2925' }, false);

  const archPath = (x: number, y: number, width: number, height: number): void => {
    const radius = width * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y + height);
    ctx.lineTo(x, y + radius);
    ctx.bezierCurveTo(x, y + radius * 0.38, x + width * 0.22, y, x + width * 0.5, y);
    ctx.bezierCurveTo(x + width * 0.78, y, x + width, y + radius * 0.38, x + width, y + radius);
    ctx.lineTo(x + width, y + height);
    ctx.closePath();
  };

  const alcove = (x: number, y: number, width: number, height: number, glow: string, flip: number): void => {
    ctx.save();
    ctx.shadowColor = rgba('#38271f', 0.34);
    ctx.shadowBlur = 14;
    archPath(x, y, width, height);
    ctx.fillStyle = linear(ctx, x, y, x + width, y + height, [
      [0, '#7c5e48'],
      [0.38, '#9b7857'],
      [0.76, '#b08a62'],
      [1, '#725541']
    ]);
    ctx.fill();
    ctx.restore();
    ctx.save();
    archPath(x, y, width, height);
    ctx.clip();
    softEllipseGlow(ctx, x + width * 0.5, y + height * 0.36, width * 0.55, height * 0.38, glow, 0.24);
    const midX = x + width * 0.5;
    fillPolygon(ctx, [
      [midX - width * 0.36, y + height * 0.86],
      [midX - width * 0.16, y + height * 0.38],
      [midX - width * 0.02, y + height * 0.53],
      [midX + width * 0.14, y + height * 0.3],
      [midX + width * 0.38, y + height * 0.86]
    ], linear(ctx, x, y + height * 0.3, x + width, y + height, [
      [0, '#d1b183'],
      [0.46, '#a9855e'],
      [1, '#6f5541']
    ]), rgba('#483a31', 0.54), 2);
    fillPolygon(ctx, [[midX + width * 0.05 * flip, y + height * 0.54], [midX + width * 0.38 * flip, y + height * 0.86], [midX + width * 0.14 * flip, y + height * 0.86]], rgba('#5f493a', 0.44));
    fillPolygon(ctx, [[midX - width * 0.16, y + height * 0.38], [midX - width * 0.02, y + height * 0.53], [midX - width * 0.11, y + height * 0.86], [midX - width * 0.34, y + height * 0.86]], rgba('#f0d8ad', 0.26));
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 13, y + height * 0.54 + i * 19);
      ctx.bezierCurveTo(x + width * 0.32, y + height * 0.5 + i * 19, x + width * 0.68, y + height * 0.58 + i * 19, x + width - 13, y + height * 0.55 + i * 19);
      ctx.strokeStyle = rgba('#4c3a31', rand(rng, 0.18, 0.34));
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();
    archPath(x - 8, y - 8, width + 16, height + 10);
    ctx.strokeStyle = rgba('#4d3c33', 0.76);
    ctx.lineWidth = 11;
    ctx.stroke();
    archPath(x - 8, y - 8, width + 16, height + 10);
    ctx.strokeStyle = '#c7a372';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    archPath(x - 7, y - 8, width + 14, height + 8);
    ctx.strokeStyle = rgba('#fff0c8', 0.42);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    archPath(x, y, width, height);
    ctx.strokeStyle = rgba('#3d322d', 0.82);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    fillPolygon(ctx, [[x - 17, y + height - 2], [x + width + 17, y + height - 2], [x + width + 10, y + height + 15], [x - 10, y + height + 15]], '#b59065', rgba('#41332c', 0.8), 2.2);
    fillPolygon(ctx, [[x - 12, y + height - 2], [x + width + 12, y + height - 2], [x + width + 7, y + height + 5], [x - 7, y + height + 5]], rgba('#f5ddb0', 0.38));
  };
  alcove(70, 74, 162, 216, '#ffd58c', 1);
  alcove(1048, 74, 162, 216, '#f8cc82', -1);

  const pilaster = (x: number, width: number): void => {
    fillPolygon(ctx, [[x - 7, 34], [x + width + 7, 34], [x + width - 2, 300], [x + 2, 300]], linear(ctx, x, 0, x + width, 0, [
      [0, '#e5c697'], [0.3, '#c69f70'], [0.78, '#a8825b'], [1, '#775843']
    ]), rgba('#42332c', 0.78), 2.2);
    for (let i = 0; i < 6; i += 1) {
      const y = 48 + i * 41;
      fillPolygon(ctx, [[x, y], [x + width, y + rand(rng, -2, 2)], [x + width, y + 39], [x, y + 40]], rgba(i % 2 === 0 ? '#f3d6a2' : '#6d5140', rand(rng, 0.08, 0.2)));
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 40);
      ctx.lineTo(x + width - 2, y + 39);
      ctx.strokeStyle = rgba('#48382f', 0.42);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    fillRoundRect(ctx, x - 9, 30, width + 18, 15, 4, '#d5b280');
    roundRectPath(ctx, x - 9, 30, width + 18, 15, 4);
    ctx.strokeStyle = rgba('#3f332d', 0.82);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    fillRoundRect(ctx, x - 10, 292, width + 20, 13, 3, '#9e7b59');
    roundRectPath(ctx, x - 10, 292, width + 20, 13, 3);
    ctx.strokeStyle = rgba('#3f332d', 0.78);
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  pilaster(12, 36);
  pilaster(258, 32);
  pilaster(990, 32);
  pilaster(1230, 36);

  const banner = (cx: number, top: number, width: number, length: number): void => {
    softEllipseGlow(ctx, cx + 4, top + length * 0.52, width * 1.25, length * 0.56, '#3e2824', 0.24);
    const shape: Point[] = [
      [cx - width / 2, top],
      [cx + width / 2, top],
      [cx + width / 2 + 2, top + length],
      [cx, top + length - 15],
      [cx - width / 2 - 2, top + length]
    ];
    fillPolygon(ctx, shape, linear(ctx, cx - width * 0.5, top, cx + width * 0.5, top + length, [
      [0, '#9a5a45'],
      [0.42, '#7e4438'],
      [0.76, '#65362f'],
      [1, '#4e2b2a']
    ]), rgba('#332621', 0.86), 2.4);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(shape[0]![0], shape[0]![1]);
    for (let i = 1; i < shape.length; i += 1) ctx.lineTo(shape[i]![0], shape[i]![1]);
    ctx.closePath();
    ctx.clip();
    fillPolygon(ctx, [[cx - width * 0.45, top], [cx - width * 0.14, top], [cx - width * 0.05, top + length], [cx - width * 0.34, top + length]], rgba('#f3cb86', 0.16));
    fillPolygon(ctx, [[cx + width * 0.12, top], [cx + width * 0.42, top], [cx + width * 0.32, top + length], [cx + width * 0.08, top + length]], rgba('#2d2020', 0.24));
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx - width * 0.3, top + 18 + i * 27);
      ctx.quadraticCurveTo(cx, top + 25 + i * 27, cx + width * 0.32, top + 15 + i * 27);
      ctx.strokeStyle = rgba('#f0c984', 0.17);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#e1b96e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.38, top + 5);
    ctx.lineTo(cx + width * 0.38, top + 5);
    ctx.moveTo(cx - width * 0.35, top + length - 13);
    ctx.lineTo(cx, top + length - 27);
    ctx.lineTo(cx + width * 0.35, top + length - 13);
    ctx.stroke();
    fillPolygon(ctx, [[cx, top + 62], [cx - 17, top + 86], [cx, top + 108], [cx + 17, top + 86]], rgba('#f0c87e', 0.9), rgba('#402a25', 0.8), 1.6);
    fillPolygon(ctx, [[cx, top + 70], [cx - 8, top + 86], [cx, top + 100], [cx + 8, top + 86]], rgba('#8a4b3c', 0.9));
    fillEllipse(ctx, cx, top + 85, 3.5, 3.5, '#fff0bd');
    woodBeam(ctx, cx - width * 0.62, top - 8, width * 1.24, 9, rng, { light: '#d7b475', mid: '#a67f50', dark: '#6e513b', ink: '#322a25' }, true);
  };
  banner(398, 48, 50, 140);
  banner(882, 48, 50, 140);

  const garland = (x0: number, x1: number, sag: number, count: number): void => {
    ctx.beginPath();
    ctx.moveTo(x0, 43);
    ctx.quadraticCurveTo((x0 + x1) / 2, 43 + sag, x1, 43);
    ctx.strokeStyle = rgba('#3b2c25', 0.72);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const x = lerp(x0, x1, t);
      const y = 43 + sag * 4 * t * (1 - t);
      const color = i % 3 === 0 ? '#8d5140' : i % 3 === 1 ? '#d4aa61' : '#6d7f69';
      fillPolygon(ctx, [[x - 10, y], [x + 10, y], [x + 1, y + 27 + (i % 2) * 5]], linear(ctx, x - 10, y, x + 10, y + 30, [[0, mixHex(color, '#fff1c8', 0.24)], [1, mixHex(color, '#4a332b', 0.25)]]), rgba('#352a25', 0.68), 1.4);
    }
  };
  garland(48, 334, 38, 8);
  garland(946, 1232, 38, 8);

  softEllipseGlow(ctx, 640, 184, 94, 92, '#ffe2a1', 0.2);
  fillRoundRect(ctx, 636, 24, 8, 82, 4, linear(ctx, 636, 24, 644, 106, [[0, '#725b45'], [0.5, '#b69568'], [1, '#5e4a3a']]));
  roundRectPath(ctx, 636, 24, 8, 82, 4);
  ctx.strokeStyle = rgba('#322a25', 0.76);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  fillEllipse(ctx, 640, 180, 62, 62, radial(ctx, 631, 166, 8, 72, [
    [0, '#f4d89e'], [0.46, '#c89f6b'], [0.82, '#8e694c'], [1, '#5f4738']
  ]));
  strokeEllipse(ctx, 640, 180, 62, 62, rgba('#352b26', 0.86), 4);
  strokeEllipse(ctx, 640, 180, 53, 53, rgba('#f7dca3', 0.68), 2.2);
  strokeEllipse(ctx, 640, 180, 47, 47, rgba('#533f34', 0.72), 2);
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * TAU;
    fillEllipse(ctx, 640 + Math.cos(angle) * 55, 180 + Math.sin(angle) * 55, 2.8, 2.8, i % 2 === 0 ? '#f5d697' : '#6c5240');
  }
  fillPolygon(ctx, [[640, 143], [610, 195], [627, 195], [640, 172], [653, 195], [670, 195]], linear(ctx, 610, 145, 670, 198, [[0, '#f6dba3'], [0.6, '#c39661'], [1, '#8b6549']]), rgba('#41332c', 0.86), 2.2);
  fillPolygon(ctx, [[640, 163], [625, 190], [633, 190], [640, 177], [648, 190], [656, 190]], '#8b6047', rgba('#f0cf8c', 0.5), 1.2);
  fillPolygon(ctx, [[640, 180], [630, 202], [640, 215], [650, 202]], linear(ctx, 630, 180, 650, 215, [[0, '#f8cf72'], [0.48, '#d49448'], [1, '#8c5a35']]), rgba('#402f27', 0.9), 2);
  fillPolygon(ctx, [[640, 184], [635, 197], [640, 206], [645, 197]], rgba('#fff2bc', 0.72));
  softEllipseGlow(ctx, 640, 198, 28, 22, '#ffd47d', 0.24);

  for (let i = 0; i < 5; i += 1) {
    const x = 42 + i * 58;
    const y = 274 + (i % 2) * 5;
    softEllipseGlow(ctx, x, y + 17, 30, 24, '#3a2d28', 0.38);
    fillEllipse(ctx, x, y - 14, 11, 13, rgba('#5e4c40', 0.64));
    fillPolygon(ctx, [[x - 21, y + 16], [x - 15, y - 2], [x, y - 6], [x + 16, y - 1], [x + 23, y + 16]], rgba('#5b493d', 0.7), rgba('#2e2623', 0.46), 1.4);
    fillEllipse(ctx, x - 4, y - 19, 4, 2.6, rgba('#d7b88a', 0.26), -0.3);
  }
  for (let i = 0; i < 4; i += 1) {
    const x = 1036 + i * 55;
    const y = 276 + ((i + 1) % 2) * 4;
    softEllipseGlow(ctx, x, y + 17, 28, 22, '#3a2d28', 0.34);
    fillEllipse(ctx, x, y - 13, 10, 12, rgba('#604d41', 0.58));
    fillPolygon(ctx, [[x - 19, y + 17], [x - 13, y], [x, y - 5], [x + 14, y], [x + 21, y + 17]], rgba('#5b493d', 0.66), rgba('#2e2623', 0.42), 1.4);
    fillEllipse(ctx, x - 4, y - 17, 3.6, 2.4, rgba('#d7b88a', 0.23), -0.3);
  }
  woodBeam(ctx, 24, 286, 310, 10, rng, { light: '#bb9567', mid: '#8c684a', dark: '#5f4738', ink: '#312924' }, false);
  woodBeam(ctx, 950, 286, 306, 10, rng, { light: '#bb9567', mid: '#8c684a', dark: '#5f4738', ink: '#312924' }, false);
  for (const x of [56, 152, 248, 326, 980, 1070, 1158, 1238]) {
    fillRoundRect(ctx, x - 3, 280, 6, 22, 2, '#b18d61');
    roundRectPath(ctx, x - 3, 280, 6, 22, 2);
    ctx.strokeStyle = rgba('#352b26', 0.7);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    fillEllipse(ctx, x, 281, 4.5, 4.5, '#d1ae75');
    strokeEllipse(ctx, x, 281, 4.5, 4.5, rgba('#3d3029', 0.78), 1.3);
  }

  woodPlankFloor(ctx, 310, ART_HEIGHT, rng, {
    light: '#d8ac74',
    mid: '#b78456',
    dark: '#875d40',
    seam: '#493326',
    gloss: '#ffe4a8'
  }, 640, 222, 22);

  const floorBorder = (left: boolean): void => {
    const outerX = left ? 0 : ART_WIDTH;
    const innerTop = left ? 46 : ART_WIDTH - 46;
    const innerBottom = left ? 112 : ART_WIDTH - 112;
    fillPolygon(ctx, [
      [outerX, 310], [innerTop, 310], [innerBottom, ART_HEIGHT], [outerX, ART_HEIGHT]
    ], linear(ctx, 0, 310, 0, ART_HEIGHT, [
      [0, '#a47d57'],
      [0.36, '#8e6849'],
      [0.78, '#6d503c'],
      [1, '#503b30']
    ]), rgba('#2d2420', 0.78), 2.6);
    for (let i = 0; i < 6; i += 1) {
      const t0 = i / 6;
      const t1 = (i + 1) / 6;
      const xOuter0 = left ? 0 : ART_WIDTH;
      const xOuter1 = left ? 0 : ART_WIDTH;
      const xIn0 = lerp(innerTop, innerBottom, t0);
      const xIn1 = lerp(innerTop, innerBottom, t1);
      const y0 = lerp(310, ART_HEIGHT, t0);
      const y1 = lerp(310, ART_HEIGHT, t1);
      const pts: Point[] = left
        ? [[xOuter0, y0], [xIn0, y0], [xIn1, y1], [xOuter1, y1]]
        : [[xIn0, y0], [xOuter0, y0], [xOuter1, y1], [xIn1, y1]];
      fillPolygon(ctx, pts, rgba(i % 2 === 0 ? '#d4ad79' : '#77583f', i % 2 === 0 ? 0.2 : 0.18));
      ctx.beginPath();
      ctx.moveTo(xIn0, y0);
      ctx.lineTo(xIn1, y1);
      ctx.strokeStyle = rgba('#2e2520', 0.58);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xIn0 + (left ? 5 : -5), y0 + 1);
      ctx.lineTo(xIn1 + (left ? 5 : -5), y1 + 1);
      ctx.strokeStyle = rgba('#ffe3a5', 0.2);
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    if (left) {
      fillPolygon(ctx, [[43, 312], [49, 312], [114, 718], [104, 718]], rgba('#f6d89a', 0.28));
    } else {
      fillPolygon(ctx, [[1237, 312], [1231, 312], [1166, 718], [1176, 718]], rgba('#f6d89a', 0.26));
    }
  };
  floorBorder(true);
  floorBorder(false);

  fillRoundRect(ctx, 0, 294, ART_WIDTH, 22, 2, linear(ctx, 0, 294, 0, 316, [
    [0, '#c69f6c'],
    [0.32, '#9e7650'],
    [0.82, '#72513b'],
    [1, '#4f392d']
  ]));
  ctx.fillStyle = rgba('#2f2622', 0.82);
  ctx.fillRect(0, 294, ART_WIDTH, 2.4);
  ctx.fillStyle = rgba('#543b2c', 0.8);
  ctx.fillRect(0, 314, ART_WIDTH, 3.2);
  ctx.fillStyle = rgba('#ffe2a4', 0.26);
  ctx.fillRect(0, 297, ART_WIDTH, 1.8);
  for (let x = 20; x < ART_WIDTH; x += 58) {
    ctx.beginPath();
    ctx.moveTo(x, 300);
    ctx.lineTo(x + rand(rng, -1.5, 1.5), 314);
    ctx.strokeStyle = rgba('#382b24', 0.52);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 2.5, 301);
    ctx.lineTo(x + 2.2, 312);
    ctx.strokeStyle = rgba('#f7d79b', 0.2);
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  for (let i = 0; i < 8; i += 1) {
    const x = 66 + i * 164 + rand(rng, -24, 24);
    const y = 350 + (i % 3) * 68 + rand(rng, -16, 16);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 20, y + 4, x + 34, y - 3, x + 58, y + 5);
    ctx.strokeStyle = rgba('#483326', 0.16);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 2.2);
    ctx.bezierCurveTo(x + 26, y + 5.4, x + 38, y + 0.3, x + 54, y + 6.3);
    ctx.strokeStyle = rgba('#ffe6ae', 0.15);
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const pendant = (x: number, chainEnd: number, size: number, alpha: number): void => {
    const lampY = chainEnd + 30 * size;
    softEllipseGlow(ctx, x, lampY + 8, 102 * size, 90 * size, '#ffe2a0', 0.26 * alpha);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, chainEnd);
    ctx.strokeStyle = rgba('#332a25', 0.84);
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 0.8, 0);
    ctx.lineTo(x - 0.8, chainEnd);
    ctx.strokeStyle = rgba('#e3c58c', 0.64);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (let linkY = 7; linkY < chainEnd - 4; linkY += 11) {
      strokeEllipse(ctx, x, linkY, 2.5, 4.3, rgba('#9a7e59', 0.82), 1.1, 0.22);
    }
    fillEllipse(ctx, x, chainEnd + 4, 16 * size, 6.2 * size, linear(ctx, x, chainEnd, x, chainEnd + 10, [
      [0, '#d7b475'], [0.5, '#8f6a45'], [1, '#5d4636']
    ]));
    strokeEllipse(ctx, x, chainEnd + 4, 16 * size, 6.2 * size, rgba('#302722', 0.86), 1.8);
    fillPolygon(ctx, [
      [x - 9 * size, chainEnd + 8],
      [x - 32 * size, chainEnd + 36 * size],
      [x + 32 * size, chainEnd + 36 * size],
      [x + 9 * size, chainEnd + 8]
    ], linear(ctx, x - 32 * size, chainEnd, x + 32 * size, chainEnd + 40 * size, [
      [0, '#e4bf7a'],
      [0.36, '#b58750'],
      [0.76, '#765439'],
      [1, '#4c392f']
    ]), rgba('#2e2520', 0.9), 2.2);
    fillEllipse(ctx, x, chainEnd + 37 * size, 32 * size, 8 * size, linear(ctx, x - 30 * size, 0, x + 32 * size, 0, [
      [0, '#f3d58f'], [0.46, '#bd8e54'], [1, '#65503d']
    ]));
    strokeEllipse(ctx, x, chainEnd + 37 * size, 32 * size, 8 * size, rgba('#2a221f', 0.9), 2.2);
    fillEllipse(ctx, x, chainEnd + 42 * size, 18 * size, 7 * size, rgba('#fff0bd', 0.72 * alpha));
    softEllipseGlow(ctx, x, chainEnd + 44 * size, 46 * size, 40 * size, '#ffd888', 0.34 * alpha);
    fillEllipse(ctx, x, chainEnd + 43 * size, 4.2 * size, 8.2 * size, '#fff9d8');
    for (let k = 0; k < 4; k += 1) {
      const angle = -Math.PI / 2 + (k - 1.5) * 0.45;
      ctx.beginPath();
      ctx.moveTo(x, chainEnd + 20 * size);
      ctx.lineTo(x + Math.cos(angle) * 31 * size, chainEnd + 20 * size + Math.sin(angle) * 13 * size);
      ctx.strokeStyle = rgba('#5b4334', 0.46);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  };
  pendant(142, 102, 1, 1);
  pendant(350, 92, 0.82, 0.86);
  pendant(932, 92, 0.84, 0.88);
  pendant(1138, 104, 1, 1);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  lightShafts(ctx, 142, 144, 620, [1.04, 1.15], 12, 92, '#ffe3a1', 0.09);
  lightShafts(ctx, 350, 126, 610, [1.0, 1.1], 9, 74, '#ffe7ad', 0.075);
  lightShafts(ctx, 932, 126, 600, [2.02, 2.12], 9, 74, '#ffe7ad', 0.07);
  lightShafts(ctx, 1138, 146, 620, [1.96, 2.08], 12, 90, '#ffe3a1', 0.085);
  softEllipseGlow(ctx, 340, 452, 210, 76, '#ffe5a8', 0.13);
  softEllipseGlow(ctx, 965, 432, 190, 66, '#ffe3a2', 0.1);
  softEllipseGlow(ctx, 642, 330, 360, 96, '#ffe8ae', 0.07);
  ctx.restore();

  lightMotes(ctx, rng, 18, 110, 130, 1170, 440, ['#ffe5a7', '#f5cf83', '#fff1c5'], 1.1, 2.3, 0.22, true);
  softEllipseGlow(ctx, 640, 402, 360, 86, '#ffe2a1', 0.055);

  ctx.save();
  ctx.filter = 'blur(1.6px)';
  const cornerRock: RockPalette = { light: '#8c6b4d', mid: '#644b39', dark: '#3f312b', shade: '#201c1c', ink: '#120f0f' };
  softRock(ctx, 20, 674, 170, 132, rng, cornerRock, 1.05);
  softRock(ctx, 1260, 686, 178, 142, rng, cornerRock, 1.05);
  softEllipseGlow(ctx, 24, 562, 62, 92, '#392b24', 0.58);
  softEllipseGlow(ctx, 1258, 568, 66, 96, '#392b24', 0.6);
  ctx.restore();
};

const specimenJar = (
  ctx: C,
  x: number,
  baseY: number,
  width: number,
  height: number,
  liquid: string,
  plant: string,
  rng: Rng
): void => {
  const top = baseY - height;
  softEllipseGlow(ctx, x + 2, baseY + 3, width * 0.72, height * 0.17, '#24362f', 0.28);
  ctx.save();
  roundRectPath(ctx, x - width / 2, top + 8, width, height - 8, width * 0.26);
  ctx.fillStyle = linear(ctx, x - width / 2, top, x + width / 2, baseY, [
    [0, rgba('#ffffff', 0.58)],
    [0.38, rgba('#dcebe2', 0.46)],
    [0.78, rgba('#a8c8c1', 0.38)],
    [1, rgba('#789f9a', 0.44)]
  ]);
  ctx.fill();
  ctx.clip();
  fillRoundRect(ctx, x - width / 2 - 2, baseY - height * 0.58, width + 4, height * 0.58 + 3, 3, linear(ctx, 0, baseY - height * 0.58, 0, baseY, [
    [0, rgba(liquid, 0.54)],
    [0.55, rgba(liquid, 0.64)],
    [1, rgba(mixHex(liquid, '#203831', 0.34), 0.74)]
  ]));
  fillEllipse(ctx, x, baseY - height * 0.58, width * 0.43, width * 0.075, rgba(mixHex(liquid, '#ffffff', 0.36), 0.62));
  ctx.beginPath();
  ctx.moveTo(x - 3, baseY - 6);
  ctx.bezierCurveTo(x - width * 0.12, baseY - height * 0.32, x + width * 0.18, baseY - height * 0.42, x + width * 0.08, baseY - height * 0.64);
  ctx.strokeStyle = rgba('#385c4c', 0.72);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    leaf(ctx, x + side * 2, baseY - height * (0.2 + i * 0.09), width * (0.25 + (i % 2) * 0.07), width * 0.095, side < 0 ? -2.6 + rand(rng, -0.25, 0.25) : -0.5 + rand(rng, -0.25, 0.25), rgba(plant, 0.88), rgba('#244238', 0.66), 1, rgba('#d7e8b9', 0.4));
  }
  for (let i = 0; i < 4; i += 1) {
    const bx = x + rand(rng, -width * 0.28, width * 0.28);
    const by = rand(rng, baseY - height * 0.48, baseY - 10);
    strokeEllipse(ctx, bx, by, 1.8, 1.8, rgba('#f4fff2', 0.5), 0.8);
  }
  fillPolygon(ctx, [[x - width * 0.32, top + 10], [x - width * 0.2, top + 10], [x - width * 0.24, baseY - 4], [x - width * 0.37, baseY - 8]], rgba('#ffffff', 0.3));
  fillPolygon(ctx, [[x + width * 0.22, top + 12], [x + width * 0.3, top + 12], [x + width * 0.35, baseY - 8], [x + width * 0.26, baseY - 5]], rgba('#5e8580', 0.22));
  ctx.restore();
  roundRectPath(ctx, x - width / 2, top + 8, width, height - 8, width * 0.26);
  ctx.strokeStyle = rgba('#2e4d45', 0.76);
  ctx.lineWidth = 1.7;
  ctx.stroke();
  fillRoundRect(ctx, x - width * 0.42, top, width * 0.84, 11, 4, linear(ctx, x - width * 0.42, top, x + width * 0.42, top + 11, [
    [0, '#d7b982'], [0.45, '#a78155'], [1, '#6e513c']
  ]));
  roundRectPath(ctx, x - width * 0.42, top, width * 0.84, 11, 4);
  ctx.strokeStyle = rgba('#342b25', 0.84);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  fillRoundRect(ctx, x - width * 0.3, top - 4, width * 0.6, 5, 2.5, '#c59e67');
};

const glassFlask = (ctx: C, x: number, baseY: number, size: number, liquid: string, rng: Rng): void => {
  softEllipseGlow(ctx, x + 1, baseY + 3, size * 0.72, size * 0.19, '#243932', 0.3);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - size * 0.18, baseY - size * 1.08);
  ctx.lineTo(x + size * 0.18, baseY - size * 1.08);
  ctx.lineTo(x + size * 0.17, baseY - size * 0.7);
  ctx.bezierCurveTo(x + size * 0.23, baseY - size * 0.55, x + size * 0.52, baseY - size * 0.34, x + size * 0.48, baseY - size * 0.12);
  ctx.bezierCurveTo(x + size * 0.46, baseY, x - size * 0.46, baseY, x - size * 0.48, baseY - size * 0.12);
  ctx.bezierCurveTo(x - size * 0.52, baseY - size * 0.34, x - size * 0.23, baseY - size * 0.55, x - size * 0.17, baseY - size * 0.7);
  ctx.closePath();
  ctx.fillStyle = rgba('#eaf7ed', 0.4);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = linear(ctx, 0, baseY - size * 0.42, 0, baseY, [
    [0, rgba(liquid, 0.62)],
    [0.64, rgba(liquid, 0.78)],
    [1, rgba(mixHex(liquid, '#263f37', 0.3), 0.86)]
  ]);
  ctx.fillRect(x - size * 0.6, baseY - size * 0.42, size * 1.2, size * 0.5);
  fillEllipse(ctx, x, baseY - size * 0.42, size * 0.43, size * 0.085, rgba(mixHex(liquid, '#ffffff', 0.48), 0.72));
  for (let i = 0; i < 5; i += 1) {
    strokeEllipse(ctx, x + rand(rng, -size * 0.25, size * 0.25), rand(rng, baseY - size * 0.35, baseY - size * 0.09), rand(rng, 1, 2.4), rand(rng, 1, 2.4), rgba('#f7ffec', 0.54), 0.8);
  }
  fillPolygon(ctx, [[x - size * 0.34, baseY - size * 0.42], [x - size * 0.2, baseY - size * 0.4], [x - size * 0.12, baseY - size * 0.13], [x - size * 0.3, baseY - size * 0.12]], rgba('#ffffff', 0.36));
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - size * 0.18, baseY - size * 1.08);
  ctx.lineTo(x + size * 0.18, baseY - size * 1.08);
  ctx.lineTo(x + size * 0.17, baseY - size * 0.7);
  ctx.bezierCurveTo(x + size * 0.23, baseY - size * 0.55, x + size * 0.52, baseY - size * 0.34, x + size * 0.48, baseY - size * 0.12);
  ctx.bezierCurveTo(x + size * 0.46, baseY, x - size * 0.46, baseY, x - size * 0.48, baseY - size * 0.12);
  ctx.bezierCurveTo(x - size * 0.52, baseY - size * 0.34, x - size * 0.23, baseY - size * 0.55, x - size * 0.17, baseY - size * 0.7);
  ctx.closePath();
  ctx.strokeStyle = rgba('#31544b', 0.78);
  ctx.lineWidth = 1.74;
  ctx.stroke();
  fillRoundRect(ctx, x - size * 0.23, baseY - size * 1.16, size * 0.46, 6, 2.5, '#c7a66e');
  roundRectPath(ctx, x - size * 0.23, baseY - size * 1.16, size * 0.46, 6, 2.5);
  ctx.strokeStyle = rgba('#3d3229', 0.82);
  ctx.lineWidth = 1.2;
  ctx.stroke();
};

const bookStack = (ctx: C, x: number, baseY: number, count: number, rng: Rng): void => {
  const colors = ['#8c5d4c', '#577d73', '#b18e59', '#75657f', '#4d6d7e'];
  const widths = [54, 49, 57, 45, 52];
  let y = baseY;
  for (let i = 0; i < count; i += 1) {
    const w = widths[i % widths.length]!;
    const h = rand(rng, 8, 11);
    const dx = rand(rng, -5, 5);
    fillRoundRect(ctx, x - w / 2 + dx, y - h, w, h, 2.2, linear(ctx, x - w / 2, y - h, x + w / 2, y, [
      [0, mixHex(colors[i % colors.length]!, '#fff0cb', 0.24)],
      [0.46, colors[i % colors.length]!],
      [1, mixHex(colors[i % colors.length]!, '#28231f', 0.32)]
    ]));
    roundRectPath(ctx, x - w / 2 + dx, y - h, w, h, 2.2);
    ctx.strokeStyle = rgba('#302923', 0.74);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    fillRoundRect(ctx, x + w * 0.36 + dx, y - h + 1.4, w * 0.1, h - 2.8, 0.8, '#eadbb8');
    fillRoundRect(ctx, x - w * 0.34 + dx, y - h + 1.8, w * 0.26, h - 3.6, 1, rgba('#e9c278', 0.54));
    y -= h - 0.8;
  }
  ctx.beginPath();
  ctx.moveTo(x - 23, y + 1);
  ctx.lineTo(x + 17, y + 1);
  ctx.strokeStyle = rgba('#fff1c4', 0.4);
  ctx.lineWidth = 1.2;
  ctx.stroke();
};

const microscope = (ctx: C, x: number, baseY: number, scale = 1): void => {
  const k = scale;
  softEllipseGlow(ctx, x + 2 * k, baseY + 3 * k, 25 * k, 7 * k, '#20322e', 0.28);
  fillEllipse(ctx, x, baseY - 3 * k, 24 * k, 6 * k, linear(ctx, x - 24 * k, baseY, x + 24 * k, baseY - 6 * k, [
    [0, '#d0aa6e'], [0.55, '#947044'], [1, '#5c4735']
  ]));
  strokeEllipse(ctx, x, baseY - 3 * k, 24 * k, 6 * k, rgba('#302a24', 0.86), 1.8 * k);
  ctx.beginPath();
  ctx.moveTo(x + 5 * k, baseY - 9 * k);
  ctx.bezierCurveTo(x + 25 * k, baseY - 18 * k, x + 26 * k, baseY - 44 * k, x + 8 * k, baseY - 52 * k);
  ctx.strokeStyle = rgba('#342e29', 0.92);
  ctx.lineWidth = 9 * k;
  ctx.stroke();
  ctx.strokeStyle = '#b79157';
  ctx.lineWidth = 5.4 * k;
  ctx.stroke();
  ctx.strokeStyle = rgba('#f1d18d', 0.62);
  ctx.lineWidth = 1.5 * k;
  ctx.stroke();
  ctx.save();
  ctx.translate(x - 3 * k, baseY - 38 * k);
  ctx.rotate(-0.26);
  fillRoundRect(ctx, -6 * k, -24 * k, 12 * k, 39 * k, 4 * k, linear(ctx, -6 * k, 0, 6 * k, 0, [
    [0, '#e0be7d'], [0.42, '#a27c4b'], [1, '#5e4937']
  ]));
  roundRectPath(ctx, -6 * k, -24 * k, 12 * k, 39 * k, 4 * k);
  ctx.strokeStyle = rgba('#2e2823', 0.86);
  ctx.lineWidth = 1.8 * k;
  ctx.stroke();
  fillRoundRect(ctx, -8 * k, -31 * k, 16 * k, 9 * k, 3 * k, '#6c5945');
  roundRectPath(ctx, -8 * k, -31 * k, 16 * k, 9 * k, 3 * k);
  ctx.strokeStyle = rgba('#2b2521', 0.88);
  ctx.lineWidth = 1.6 * k;
  ctx.stroke();
  fillRoundRect(ctx, -4 * k, 13 * k, 8 * k, 10 * k, 2 * k, '#5e4d3e');
  fillEllipse(ctx, 0, 23 * k, 5 * k, 3.4 * k, '#85c7bf');
  fillEllipse(ctx, -1 * k, 22 * k, 2 * k, 1.2 * k, rgba('#ffffff', 0.7));
  ctx.restore();
  fillRoundRect(ctx, x - 17 * k, baseY - 27 * k, 30 * k, 5 * k, 2 * k, '#d2b477');
  roundRectPath(ctx, x - 17 * k, baseY - 27 * k, 30 * k, 5 * k, 2 * k);
  ctx.strokeStyle = rgba('#342c26', 0.82);
  ctx.lineWidth = 1.5 * k;
  ctx.stroke();
  fillEllipse(ctx, x - 10 * k, baseY - 23 * k, 5 * k, 2 * k, rgba('#e6f7ef', 0.62));
  fillEllipse(ctx, x + 5 * k, baseY - 15 * k, 4 * k, 4 * k, '#c9a360');
  strokeEllipse(ctx, x + 5 * k, baseY - 15 * k, 4 * k, 4 * k, rgba('#352c25', 0.8), 1.2 * k);
};

const pottedPlant = (
  ctx: C,
  x: number,
  baseY: number,
  scale: number,
  rng: Rng,
  colors: LeafPalette
): void => {
  const k = scale;
  const ink = colors.ink ?? INK;
  softEllipseGlow(ctx, x + 2 * k, baseY + 3 * k, 34 * k, 9 * k, '#1c2c25', 0.34);
  const pot: Point[] = [
    [x - 24 * k, baseY - 33 * k],
    [x + 24 * k, baseY - 33 * k],
    [x + 18 * k, baseY - 2 * k],
    [x - 18 * k, baseY - 2 * k]
  ];
  fillPolygon(ctx, pot, linear(ctx, x - 24 * k, baseY - 34 * k, x + 24 * k, baseY, [
    [0, '#d3a071'],
    [0.42, '#b27a54'],
    [0.8, '#855840'],
    [1, '#583e32']
  ]), rgba('#342a24', 0.84), 2 * k);
  fillRoundRect(ctx, x - 28 * k, baseY - 40 * k, 56 * k, 10 * k, 4 * k, linear(ctx, x - 28 * k, baseY - 40 * k, x + 28 * k, baseY - 30 * k, [
    [0, '#e1b380'], [0.42, '#bb845a'], [1, '#74503a']
  ]));
  roundRectPath(ctx, x - 28 * k, baseY - 40 * k, 56 * k, 10 * k, 4 * k);
  ctx.strokeStyle = rgba('#322923', 0.86);
  ctx.lineWidth = 1.9 * k;
  ctx.stroke();
  fillEllipse(ctx, x, baseY - 39 * k, 23 * k, 4.2 * k, '#4e3b2c');
  const stems: readonly [number, number, number][] = [[-0.76, 58, -0.24], [-0.18, 77, -0.06], [0.5, 65, 0.24], [0.98, 50, 0.36], [-1.14, 46, -0.38], [0.14, 91, 0.12]];
  for (let i = 0; i < stems.length; i += 1) {
    const [angle, length, bend] = stems[i]!;
    const leafLen = length * k;
    const sx = x + (i - 2.5) * 3.4 * k;
    const sy = baseY - 38 * k;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + Math.sin(angle) * leafLen * 0.34 + bend * leafLen * 0.2, sy - leafLen * 0.52, sx + Math.sin(angle) * leafLen * 0.46 + bend * leafLen * 0.35, sy - leafLen);
    ctx.strokeStyle = rgba('#3e5d42', 0.8);
    ctx.lineWidth = 2 * k;
    ctx.stroke();
    const tone = i % 3 === 0 ? colors.light : i % 3 === 1 ? colors.mid : colors.dark;
    leaf(ctx, sx + Math.sin(angle) * leafLen * 0.22, sy - leafLen * 0.48, leafLen * 0.65, leafLen * 0.12, angle + bend, linear(ctx, sx, sy - leafLen, sx + Math.sin(angle) * leafLen, sy - leafLen * 1.45, [
      [0, colors.dark], [0.5, tone], [1, colors.light]
    ]), rgba(ink, 0.68), 1.3 * k, rgba(colors.glow, 0.4));
  }
  const soilSpecks = 5;
  for (let i = 0; i < soilSpecks; i += 1) {
    fillEllipse(ctx, x + rand(rng, -17, 17) * k, baseY - 39 * k + rand(rng, -2, 2) * k, 2.2 * k, 1 * k, rgba('#c8a577', 0.42));
  }
};

const botanicalFrame = (ctx: C, x: number, y: number, width: number, height: number, kind: number, rng: Rng): void => {
  softEllipseGlow(ctx, x + width * 0.55, y + height * 0.6, width * 0.66, height * 0.6, '#2c3930', 0.22);
  fillRoundRect(ctx, x - 3, y - 3, width + 6, height + 6, 5, linear(ctx, x, y, x + width, y + height, [
    [0, '#c79f68'], [0.46, '#9b764b'], [1, '#674d37']
  ]));
  roundRectPath(ctx, x - 3, y - 3, width + 6, height + 6, 5);
  ctx.strokeStyle = rgba('#312923', 0.86);
  ctx.lineWidth = 2;
  ctx.stroke();
  fillRoundRect(ctx, x + 2, y + 2, width - 4, height - 4, 2, linear(ctx, x, y, x + width, y + height, [
    [0, '#f5efd7'], [0.58, '#e8e0c4'], [1, '#cfc6a7']
  ]));
  ctx.save();
  roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, 2);
  ctx.clip();
  const cx = x + width / 2;
  const stemTop = y + height * 0.19;
  ctx.beginPath();
  ctx.moveTo(cx, y + height * 0.86);
  ctx.quadraticCurveTo(cx + (kind % 2 === 0 ? 8 : -7), y + height * 0.55, cx + (kind % 3 - 1) * 3, stemTop);
  ctx.strokeStyle = rgba('#5f7758', 0.82);
  ctx.lineWidth = 1.7;
  ctx.stroke();
  const leaves = kind === 0 ? 5 : 4;
  for (let i = 0; i < leaves; i += 1) {
    const t = (i + 1) / (leaves + 1);
    const side = i % 2 === 0 ? -1 : 1;
    leaf(ctx, cx, lerp(y + height * 0.82, stemTop + 6, t), width * (0.28 - t * 0.08), width * 0.075, side < 0 ? -2.45 + rand(rng, -0.28, 0.28) : -0.56 + rand(rng, -0.28, 0.28), rgba(i % 2 === 0 ? '#668660' : '#879d6d', 0.76), rgba('#415341', 0.56), 1, rgba('#d5dea9', 0.36));
  }
  if (kind === 0) {
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * TAU;
      fillEllipse(ctx, cx + Math.cos(angle) * 7, stemTop + Math.sin(angle) * 7, 5.5, 3.2, rgba('#d8b66f', 0.68), angle);
    }
    fillEllipse(ctx, cx, stemTop, 4.2, 4.2, '#947142');
  } else {
    ctx.beginPath();
    ctx.arc(cx, y + height * 0.5, width * 0.23, 0.3, 2.4);
    ctx.strokeStyle = rgba('#8e7652', 0.6);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) fillEllipse(ctx, cx + Math.cos(0.7 + i * 0.43) * width * 0.23, y + height * 0.5 + Math.sin(0.7 + i * 0.43) * width * 0.23, 2.5, 2.5, rgba('#b78e54', 0.7));
  }
  fillRoundRect(ctx, cx - 16, y + height - 15, 32, 2.2, 1, rgba('#7b725e', 0.42));
  fillRoundRect(ctx, cx - 10, y + height - 11, 20, 1.6, 0.8, rgba('#7b725e', 0.32));
  ctx.restore();
};

const paintLabArena = (ctx: C, rng: Rng): void => {
  ctx.fillStyle = linear(ctx, 0, 0, 0, 360, [
    [0, '#d8caab'],
    [0.24, '#ebe1c6'],
    [0.62, '#e3d6b7'],
    [0.88, '#cabd9e'],
    [1, '#a89475']
  ]);
  ctx.fillRect(0, 0, ART_WIDTH, 360);

  softEllipseGlow(ctx, 224, 142, 330, 250, '#fff1c8', 0.34);
  softEllipseGlow(ctx, 982, 154, 320, 220, '#fff0c4', 0.16);
  softEllipseGlow(ctx, 1182, 244, 150, 170, '#809b83', 0.14);

  for (let i = 0; i < 58; i += 1) {
    const y = rand(rng, 18, 330);
    const x = rand(rng, -40, 1220);
    const length = rand(rng, 70, 270);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length * 0.48, y + rand(rng, -6, 6), x + length, y + rand(rng, -4, 4));
    ctx.strokeStyle = rgba(pick(rng, ['#fff6dd', '#bca987', '#f0e4c7', '#8ca28d']), rand(rng, 0.04, 0.13));
    ctx.lineWidth = rand(rng, 1.1, 3.6);
    ctx.stroke();
  }
  for (let i = 0; i < 30; i += 1) {
    const x = rand(rng, 460, 1250);
    const y = rand(rng, 54, 246);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand(rng, -12, 12), y + rand(rng, 10, 28));
    ctx.lineTo(x + rand(rng, -16, 16), y + rand(rng, 28, 46));
    ctx.strokeStyle = rgba('#7e705a', rand(rng, 0.08, 0.16));
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  ctx.save();
  ctx.filter = 'blur(4px)';
  ctx.globalAlpha = 0.16;
  const wallShadow: LeafPalette = { dark: '#4c6e5e', mid: '#678774', light: '#8a9f82', glow: '#c2cfa6', ink: '#425e52' };
  for (let i = 0; i < 8; i += 1) {
    const lx = 928 + i * 38 + rand(rng, -16, 16);
    const ly = 84 + i * 15 + rand(rng, -10, 10);
    leaf(ctx, lx, ly, rand(rng, 54, 88), rand(rng, 11, 19), rand(rng, 0.45, 1.15), rgba(i % 2 === 0 ? '#567967' : '#7b9880', 0.5), undefined, 1, rgba('#dde6bf', 0.2));
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.38;
  ctx.strokeStyle = '#9d8b6c';
  ctx.lineWidth = 2;
  for (const px of [812, 1218]) {
    ctx.beginPath();
    ctx.moveTo(px, 36);
    ctx.lineTo(px, 258);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + 3, 36);
    ctx.lineTo(px + 3, 258);
    ctx.strokeStyle = rgba('#fff3d5', 0.56);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = '#9d8b6c';
    ctx.lineWidth = 2;
  }
  ctx.restore();

  ctx.fillStyle = linear(ctx, 0, 246, 0, 343, [
    [0, '#8fa793'],
    [0.32, '#7f9b88'],
    [0.78, '#688576'],
    [1, '#526e63']
  ]);
  ctx.fillRect(0, 250, ART_WIDTH, 92);
  for (let x = -8; x < ART_WIDTH + 12; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 258);
    ctx.lineTo(x, 340);
    ctx.strokeStyle = rgba('#3e5d53', 0.28);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 2.2, 260);
    ctx.lineTo(x + 2.2, 338);
    ctx.strokeStyle = rgba('#d8e4cc', 0.13);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  fillRoundRect(ctx, 0, 246, ART_WIDTH, 9, 2, linear(ctx, 0, 246, 0, 255, [
    [0, '#b8a17a'],
    [0.42, '#927b5c'],
    [1, '#655342']
  ]));
  fillRoundRect(ctx, 0, 251, ART_WIDTH, 2.2, 1, rgba('#fff0cb', 0.34));
  ctx.fillStyle = rgba('#2f2d28', 0.57);
  ctx.fillRect(0, 255, ART_WIDTH, 2);

  const windowShape = (x: number, y: number, width: number, height: number): void => {
    const radius = width * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y + height);
    ctx.lineTo(x, y + radius);
    ctx.bezierCurveTo(x, y + radius * 0.36, x + width * 0.2, y, x + width * 0.5, y);
    ctx.bezierCurveTo(x + width * 0.8, y, x + width, y + radius * 0.36, x + width, y + radius);
    ctx.lineTo(x + width, y + height);
    ctx.closePath();
  };
  const winX = 34;
  const winY = 38;
  const winW = 422;
  const winH = 270;

  ctx.save();
  ctx.shadowColor = rgba('#4a3b2e', 0.34);
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  windowShape(winX - 11, winY - 11, winW + 22, winH + 22);
  ctx.fillStyle = '#6c5740';
  ctx.fill();
  ctx.restore();
  fillRoundRect(ctx, winX - 17, winY + winH - 4, winW + 34, 22, 5, linear(ctx, 0, winY + winH - 4, 0, winY + winH + 18, [
    [0, '#d5b480'],
    [0.38, '#a98558'],
    [0.82, '#795a40'],
    [1, '#4f3b30']
  ]));
  fillRoundRect(ctx, winX - 12, winY + winH - 2, winW + 24, 6, 2, rgba('#fff0c9', 0.48));

  ctx.save();
  windowShape(winX, winY, winW, winH);
  ctx.clip();
  ctx.fillStyle = linear(ctx, 0, winY, 0, winY + winH, [
    [0, '#65adbe'],
    [0.36, '#9bcfd0'],
    [0.68, '#d8e9cf'],
    [1, '#f6e7bd']
  ]);
  ctx.fillRect(winX, winY, winW, winH);
  softEllipseGlow(ctx, winX + winW * 0.72, winY + 72, 126, 112, '#fff4bf', 0.76);
  fillEllipse(ctx, winX + winW * 0.72, winY + 72, 32, 32, radial(ctx, winX + winW * 0.72 - 8, winY + 62, 2, 38, [
    [0, '#fffef0'],
    [0.58, '#ffecaf'],
    [1, '#e8c87d']
  ]));
  strokeEllipse(ctx, winX + winW * 0.72, winY + 72, 32, 32, rgba('#b18f4d', 0.3), 1.6);
  cloud(ctx, winX + 104, winY + 92, 142, 40, rng, ['#fff9e8', '#efe8d3', '#c5d7cc'], 0.88);
  cloud(ctx, winX + 310, winY + 124, 112, 30, rng, ['#fff8e4', '#eae2cd', '#c5d5ca'], 0.6);
  cloud(ctx, winX + 174, winY + 168, 94, 22, rng, ['#fff8e4', '#e9e2ce', '#c2d2c7'], 0.42);

  mountainRange(ctx, winY + winH - 42, 106, mulberry32(704), {
    light: '#a9c6bf',
    mid: '#85b0ad',
    dark: '#648e93',
    haze: '#dce8d5',
    snow: '#fff4d8',
    ink: '#537c7e'
  }, 0.72);
  rollingHill(ctx, winY + winH - 36, 32, mulberry32(705), 0.74, ['#96b88a', '#739b76'], '#456e59', 0.3);
  rollingHill(ctx, winY + winH - 12, 34, mulberry32(706), 2.4, ['#7ea673', '#587f62'], '#355b4e', 0.36);

  const outsideFoliage: LeafPalette = { dark: '#456f5e', mid: '#5f8c6e', light: '#88ad82', glow: '#d2dba0', ink: '#35564d' };
  const outsideTrunk: TrunkPalette = { light: '#8d765c', mid: '#695846', dark: '#483e35', shade: '#2e2e2a', moss: '#5f8055', ink: '#30332d' };
  treeRound(ctx, winX + 42, winY + winH - 6, 62, 18, 49, 37, rng, outsideFoliage, outsideTrunk, 0.55, 4, false);
  treeRound(ctx, winX + 384, winY + winH - 4, 54, 16, 45, 32, rng, outsideFoliage, outsideTrunk, 0.5, -4, false);
  ctx.save();
  ctx.globalAlpha = 0.72;
  bushCluster(ctx, winX + 298, winY + winH - 12, 92, 42, rng, outsideFoliage, 0.55);
  bushCluster(ctx, winX + 112, winY + winH - 8, 80, 34, rng, outsideFoliage, 0.5);
  ctx.restore();

  fillPolygon(ctx, [[winX + 32, winY + 42], [winX + 122, winY + 42], [winX + 42, winY + winH], [winX - 22, winY + winH]], rgba('#fff7dd', 0.13));
  fillPolygon(ctx, [[winX + 186, winY + 32], [winX + 228, winY + 32], [winX + 98, winY + winH], [winX + 58, winY + winH]], rgba('#fff7dd', 0.1));
  ctx.fillStyle = linear(ctx, winX, 0, winX + 38, 0, [[0, rgba('#e9dfc2', 0.34)], [1, rgba('#e9dfc2', 0)]]);
  ctx.fillRect(winX, winY, 42, winH);
  ctx.fillStyle = linear(ctx, winX + winW - 34, 0, winX + winW, 0, [[0, rgba('#46544b', 0)], [1, rgba('#46544b', 0.24)]]);
  ctx.fillRect(winX + winW - 36, winY, 40, winH);

  const mullion = '#75583e';
  const mullionLight = '#c39a68';
  ctx.fillStyle = rgba('#352a23', 0.82);
  ctx.fillRect(winX + winW / 2 - 5, winY, 10, winH);
  ctx.fillRect(winX, winY + 148, winW, 9);
  ctx.fillStyle = mullion;
  ctx.fillRect(winX + winW / 2 - 3.6, winY, 7.2, winH);
  ctx.fillStyle = mullionLight;
  ctx.fillRect(winX + winW / 2 - 3, winY + 4, 1.8, winH - 4);
  ctx.fillStyle = '#694e39';
  ctx.fillRect(winX, winY + 149.5, winW, 6.5);
  ctx.fillStyle = rgba('#d0a773', 0.78);
  ctx.fillRect(winX, winY + 150, winW, 1.4);
  ctx.restore();

  windowShape(winX - 7, winY - 7, winW + 14, winH + 12);
  ctx.strokeStyle = rgba('#3f332b', 0.86);
  ctx.lineWidth = 14;
  ctx.stroke();
  windowShape(winX - 5.5, winY - 5.5, winW + 11, winH + 9);
  ctx.strokeStyle = linear(ctx, winX, winY, winX + winW, winY + winH, [
    [0, '#d1ae79'],
    [0.36, '#a47d53'],
    [0.78, '#76583e'],
    [1, '#513e31']
  ]);
  ctx.lineWidth = 8.5;
  ctx.stroke();
  windowShape(winX - 8, winY - 7, winW + 16, winH + 11);
  ctx.strokeStyle = rgba('#fff0c3', 0.3);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  pottedPlant(ctx, winX + 52, winY + winH + 11, 0.62, rng, {
    dark: '#3b6750', mid: '#588668', light: '#84a77c', glow: '#d6dd9a', ink: '#233d35'
  });
  pottedPlant(ctx, winX + 382, winY + winH + 11, 0.52, rng, {
    dark: '#46664c', mid: '#668464', light: '#95a87a', glow: '#dfdc9d', ink: '#2b3c31'
  });

  const hutchX = 514;
  const hutchY = 96;
  const hutchW = 248;
  const hutchH = 242;
  softEllipseGlow(ctx, hutchX + hutchW * 0.54, hutchY + hutchH * 0.72, hutchW * 0.68, hutchH * 0.64, '#574431', 0.28);

  fillRoundRect(ctx, hutchX - 14, hutchY - 19, hutchW + 28, 17, 5, linear(ctx, 0, hutchY - 19, 0, hutchY - 2, [
    [0, '#d1ad77'], [0.4, '#a47b50'], [0.82, '#76573d'], [1, '#4e3b30']
  ]));
  roundRectPath(ctx, hutchX - 14, hutchY - 19, hutchW + 28, 17, 5);
  ctx.strokeStyle = rgba('#322a24', 0.86);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  fillRoundRect(ctx, hutchX - 10, hutchY - 10, hutchW + 20, hutchH + 14, 7, linear(ctx, hutchX - 10, 0, hutchX + hutchW + 10, 0, [
    [0, '#c09863'],
    [0.26, '#9b744a'],
    [0.7, '#76563d'],
    [1, '#4f3b31']
  ]));
  roundRectPath(ctx, hutchX - 10, hutchY - 10, hutchW + 20, hutchH + 14, 7);
  ctx.strokeStyle = rgba('#302823', 0.88);
  ctx.lineWidth = 2.6;
  ctx.stroke();
  fillRoundRect(ctx, hutchX - 4, hutchY - 5, hutchW + 8, 3, 1.5, rgba('#f7dba5', 0.36));
  fillRoundRect(ctx, hutchX, hutchY, hutchW, hutchH - 8, 3, linear(ctx, 0, hutchY, 0, hutchY + hutchH, [
    [0, '#88ad9e'],
    [0.34, '#73998b'],
    [0.74, '#5f8378'],
    [1, '#4e7068']
  ]));
  ctx.save();
  roundRectPath(ctx, hutchX, hutchY, hutchW, hutchH - 8, 3);
  ctx.clip();
  for (let x = hutchX + 24; x < hutchX + hutchW; x += 37) {
    ctx.beginPath();
    ctx.moveTo(x, hutchY);
    ctx.lineTo(x, hutchY + hutchH);
    ctx.strokeStyle = rgba('#34564f', 0.2);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 2, hutchY);
    ctx.lineTo(x + 2, hutchY + hutchH);
    ctx.strokeStyle = rgba('#dfead6', 0.09);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let i = 0; i < 18; i += 1) {
    const x = rand(rng, hutchX + 12, hutchX + hutchW - 12);
    const y = rand(rng, hutchY + 12, hutchY + hutchH - 26);
    softEllipseGlow(ctx, x, y, rand(rng, 18, 42), rand(rng, 10, 24), i % 2 === 0 ? '#d4e5c8' : '#365e59', 0.08);
  }
  softEllipseGlow(ctx, hutchX + hutchW * 0.42, hutchY + 48, 150, 68, '#f3e8bc', 0.2);
  ctx.restore();
  roundRectPath(ctx, hutchX, hutchY, hutchW, hutchH - 8, 3);
  ctx.strokeStyle = rgba('#302823', 0.88);
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const shelfFront = (y: number): void => {
    fillRoundRect(ctx, hutchX + 4, y, hutchW - 8, 10, 3, linear(ctx, 0, y, 0, y + 10, [
      [0, '#d4b17a'], [0.34, '#a47d51'], [0.78, '#70533d'], [1, '#49382e']
    ]));
    roundRectPath(ctx, hutchX + 4, y, hutchW - 8, 10, 3);
    ctx.strokeStyle = rgba('#302823', 0.86);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    fillRoundRect(ctx, hutchX + 10, y + 1.7, hutchW - 20, 2.2, 1, rgba('#f8dc9f', 0.4));
    fillRoundRect(ctx, hutchX + 8, y + 10, hutchW - 16, 5, 2, rgba('#2d2b24', 0.26));
  };
  shelfFront(hutchY + 72);
  shelfFront(hutchY + 134);

  botanicalFrame(ctx, hutchX + 18, hutchY + 13, 46, 52, 0, rng);
  botanicalFrame(ctx, hutchX + 72, hutchY + 13, 46, 52, 1, rng);
  specimenJar(ctx, hutchX + 152, hutchY + 70, 28, 47, '#6dbda3', '#7ea45f', rng);
  glassFlask(ctx, hutchX + 196, hutchY + 70, 21, '#d6a35b', rng);
  glassFlask(ctx, hutchX + 225, hutchY + 70, 15, '#77bca9', rng);

  specimenJar(ctx, hutchX + 25, hutchY + 132, 32, 47, '#d4aa6a', '#9a915d', rng);
  glassFlask(ctx, hutchX + 70, hutchY + 132, 26, '#70b6a5', rng);
  bookStack(ctx, hutchX + 128, hutchY + 132, 3, rng);
  microscope(ctx, hutchX + 198, hutchY + 132, 0.64);

  pottedPlant(ctx, hutchX + 36, hutchY + 204, 0.54, rng, {
    dark: '#3e6650', mid: '#5e8567', light: '#89a77d', glow: '#d5dc9b', ink: '#243c34'
  });
  bookStack(ctx, hutchX + 100, hutchY + 204, 4, rng);
  specimenJar(ctx, hutchX + 174, hutchY + 204, 31, 53, '#7fbda7', '#82a15e', rng);
  glassFlask(ctx, hutchX + 219, hutchY + 204, 21, '#deb06d', rng);

  ctx.strokeStyle = rgba('#3c2e26', 0.72);
  ctx.lineWidth = 2.2;
  for (const bx of [hutchX - 4, hutchX + hutchW + 4]) {
    for (const by of [hutchY + 24, hutchY + 86, hutchY + 148, hutchY + 208]) {
      fillEllipse(ctx, bx, by, 3.2, 3.2, '#c6a46a');
      fillEllipse(ctx, bx - 1, by - 1, 1.3, 1.3, '#fff0bd');
      strokeEllipse(ctx, bx, by, 3.2, 3.2, rgba('#332a24', 0.8), 1);
    }
  }

  const globePendant = (x: number, chainEnd: number, scale: number, alpha: number): void => {
    const gy = chainEnd + 18 * scale;
    softEllipseGlow(ctx, x, gy, 88 * scale, 92 * scale, '#ffe2a0', 0.26 * alpha);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, chainEnd);
    ctx.strokeStyle = rgba('#3f352c', 0.76);
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 0.9, 0);
    ctx.lineTo(x - 0.9, chainEnd);
    ctx.strokeStyle = rgba('#e1c38c', 0.6);
    ctx.lineWidth = 1.1;
    ctx.stroke();
    fillRoundRect(ctx, x - 9 * scale, chainEnd - 2, 18 * scale, 8 * scale, 3, '#a78352');
    fillEllipse(ctx, x, gy, 19 * scale, 23 * scale, radial(ctx, x - 5 * scale, gy - 8 * scale, 2, 27 * scale, [
      [0, rgba('#fffbe7', 0.95 * alpha)],
      [0.38, rgba('#ffe9b1', 0.72 * alpha)],
      [0.82, rgba('#d8ad69', 0.38 * alpha)],
      [1, rgba('#8d6a45', 0.26 * alpha)]
    ]));
    strokeEllipse(ctx, x, gy, 19 * scale, 23 * scale, rgba('#554432', 0.72), 1.8 * scale);
    ctx.beginPath();
    ctx.arc(x, gy, 15 * scale, -1.9, -0.72);
    ctx.strokeStyle = rgba('#fffdf0', 0.54 * alpha);
    ctx.lineWidth = 2.4 * scale;
    ctx.stroke();
    fillEllipse(ctx, x, gy + 10 * scale, 5 * scale, 9 * scale, rgba('#fff8d9', 0.9 * alpha));
  };
  globePendant(478, 40, 0.82, 0.92);
  globePendant(824, 44, 0.78, 0.86);

  woodPlankFloor(ctx, 342, ART_HEIGHT, rng, {
    light: '#ddbd8a',
    mid: '#bd9466',
    dark: '#8d6948',
    seam: '#503b2e',
    gloss: '#fff0c9'
  }, 640, 232, 18);

  const floorEdge = (left: boolean): void => {
    const edgeX = (inner: boolean, t: number): number => {
      const top = left ? (inner ? 80 : 22) : (inner ? 1200 : 1258);
      const bottom = left ? (inner ? 156 : -58) : (inner ? 1124 : 1338);
      return lerp(top, bottom, t);
    };
    const ys = [342, 392, 450, 520, 610, 720];
    for (let i = 0; i < ys.length - 1; i += 1) {
      const y0 = ys[i]!;
      const y1 = ys[i + 1]!;
      const t0 = (y0 - 342) / (720 - 342);
      const t1 = (y1 - 342) / (720 - 342);
      const o0 = edgeX(false, t0);
      const i0 = edgeX(true, t0);
      const o1 = edgeX(false, t1);
      const i1 = edgeX(true, t1);
      const colors = i % 2 === 0 ? ['#b7c0a7', '#cbd0b8', '#8d9c8f'] : ['#587f76', '#789e91', '#3c625d'];
      fillPolygon(ctx, [[o0, y0], [i0, y0], [i1, y1], [o1, y1]], linear(ctx, 0, y0, 0, y1, [
        [0, colors[0]!],
        [0.48, colors[1]!],
        [1, colors[2]!]
      ]), rgba('#334b45', 0.56), 2);
      ctx.beginPath();
      ctx.moveTo(lerp(o0, i0, 0.12), y0 + 2);
      ctx.lineTo(lerp(o1, i1, 0.12), y1 - 2);
      ctx.strokeStyle = rgba('#f8f3d9', 0.24);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i0, y0);
      ctx.lineTo(i1, y1);
      ctx.strokeStyle = rgba('#37483f', 0.52);
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(edgeX(true, 0), 342);
    ctx.lineTo(edgeX(true, 1), 720);
    ctx.strokeStyle = rgba('#3b352d', 0.62);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(edgeX(true, 0) - 2.2, 342);
    ctx.lineTo(edgeX(true, 1) - 2.2, 720);
    ctx.strokeStyle = rgba('#fff0ca', 0.28);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };
  floorEdge(true);
  floorEdge(false);

  fillRoundRect(ctx, 0, 327, ART_WIDTH, 20, 2, linear(ctx, 0, 327, 0, 347, [
    [0, '#c0a57b'],
    [0.28, '#988064'],
    [0.72, '#6c5844'],
    [1, '#46372e']
  ]));
  ctx.fillStyle = rgba('#2e2823', 0.72);
  ctx.fillRect(0, 330, ART_WIDTH, 2.2);
  ctx.fillStyle = rgba('#ffe7b3', 0.35);
  ctx.fillRect(0, 334, ART_WIDTH, 1.6);
  ctx.fillStyle = rgba('#322a24', 0.8);
  ctx.fillRect(0, 345, ART_WIDTH, 3);
  for (let x = 18; x < ART_WIDTH; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 333);
    ctx.lineTo(x + rand(rng, -1.2, 1.2), 345);
    ctx.strokeStyle = rgba('#3c3028', 0.42);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  for (let i = 0; i < 7; i += 1) {
    const x = 84 + i * 186 + rand(rng, -28, 28);
    const y = 372 + i * 42 + rand(rng, -16, 16);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 18, y + 4, x + 34, y - 2, x + 58, y + 5);
    ctx.strokeStyle = rgba('#4e392b', 0.16);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 2.3);
    ctx.bezierCurveTo(x + 24, y + 5.2, x + 38, y + 0.6, x + 54, y + 6.2);
    ctx.strokeStyle = rgba('#fff0c9', 0.16);
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  lightShafts(ctx, 262, 98, 690, [0.42, 0.54, 0.67, 0.8], 18, 98, '#ffedb7', 0.105);
  lightShafts(ctx, 366, 126, 560, [0.52, 0.66, 0.81], 12, 64, '#fff2ca', 0.07);
  softEllipseGlow(ctx, 362, 452, 238, 84, '#ffe8b0', 0.15);
  softEllipseGlow(ctx, 704, 476, 270, 90, '#ffe7ae', 0.085);
  ctx.restore();
  lightMotes(ctx, rng, 22, 90, 116, 884, 540, ['#fff1c4', '#e8efd4', '#f4d9a0'], 1, 2.25, 0.21, true);

  pottedPlant(ctx, 1264, 350, 0.86, rng, {
    dark: '#355f4d', mid: '#517c62', light: '#799b76', glow: '#cbd797', ink: '#213a33'
  });
  ctx.save();
  ctx.globalAlpha = 0.3;
  fillRoundRect(ctx, 1218, 310, 76, 40, 7, linear(ctx, 0, 310, 0, 350, [
    [0, '#c9a570'], [0.5, '#94704b'], [1, '#5d4636']
  ]));
  ctx.restore();

  ctx.save();
  ctx.filter = 'blur(1.7px)';
  ctx.globalAlpha = 0.94;
  const fgLeaf: LeafPalette = { dark: '#1d4035', mid: '#315c49', light: '#537e5d', glow: '#b2c986', ink: '#0d211b' };
  const fgFern: FernPalette = { dark: '#15382f', mid: '#244d3d', light: '#3d674e', stem: '#294c3c', glow: '#9ab27a', ink: '#0a1b16' };
  fern(ctx, 16, 712, 148, -1.84, 0.17, 1.22, fgFern, 0.95, 1.15);
  fern(ctx, 62, 722, 118, -1.33, -0.2, 1.12, fgFern, 0.9, 1.05);
  leaf(ctx, -18, 702, 172, 44, -0.86, linear(ctx, -18, 702, 130, 590, [
    [0, '#183a30'], [0.5, '#2d5845'], [1, '#4f7958']
  ]), rgba('#0b1d18', 0.86), 2.4, rgba('#9cb37a', 0.24));
  leaf(ctx, 48, 732, 130, 35, -1.16, linear(ctx, 48, 732, 148, 632, [
    [0, '#1b3e33'], [0.55, '#315e49'], [1, '#57825e']
  ]), rgba('#0b1d18', 0.84), 2.1, rgba('#9cb37a', 0.22));
  fern(ctx, 1264, 712, 150, -1.3, -0.17, 1.22, fgFern, 0.95, 1.15);
  fern(ctx, 1216, 722, 118, -1.81, 0.2, 1.12, fgFern, 0.9, 1.05);
  leaf(ctx, 1298, 702, 172, 44, -2.28, linear(ctx, 1298, 702, 1150, 590, [
    [0, '#183a30'], [0.5, '#2d5845'], [1, '#4f7958']
  ]), rgba('#0b1d18', 0.86), 2.4, rgba('#9cb37a', 0.24));
  leaf(ctx, 1232, 732, 130, 35, -1.98, linear(ctx, 1232, 732, 1132, 632, [
    [0, '#1b3e33'], [0.55, '#315e49'], [1, '#57825e']
  ]), rgba('#0b1d18', 0.84), 2.1, rgba('#9cb37a', 0.22));
  ctx.restore();
  softEllipseGlow(ctx, 0, 716, 118, 108, '#102a23', 0.44);
  softEllipseGlow(ctx, 1280, 716, 118, 108, '#102a23', 0.44);
};

type PlatformSpec = { cx: number; cy: number; rx: number; ry: number; thickness: number };
type PlatformSkin = {
  ink: string;
  side: readonly [string, string, string, string];
  seam: string;
  glow: string;
  rune: string;
  groove: string;
  top: { light: string; mid: string; dark: string; ink: string; rim: string; rimLight: string };
};
type RuneKind = 'leaf' | 'stone' | 'crystal' | 'block' | 'sprout';
type PlatformSeam = 'cracks' | 'roots' | 'strata' | 'blocks' | 'tiles';

const ENEMY_PLATFORM: PlatformSpec = { cx: 944, cy: 330, rx: 155, ry: 43, thickness: 15 };
const PLAYER_PLATFORM: PlatformSpec = { cx: 330, cy: 548, rx: 175, ry: 47, thickness: 17 };
const ARENA_EMBLEM = { cx: 640, cy: 408, rx: 172, ry: 49 };

const PLATFORM_SKINS: Record<BattleArenaTheme, PlatformSkin> = {
  route: {
    ink: '#2f2a22',
    side: ['#b18b5b', '#94704a', '#72573c', '#48382c'],
    seam: '#e2bd82',
    glow: '#fff0b8',
    rune: '#f3e0a2',
    groove: '#514a33',
    top: { light: '#d2e094', mid: '#a2c173', dark: '#759b5b', ink: '#30442f', rim: '#e9d593', rimLight: '#f8f0c2' }
  },
  forest: {
    ink: '#14261f',
    side: ['#5c6b4f', '#445441', '#303f35', '#1c2a26'],
    seam: '#95a676',
    glow: '#c8e798',
    rune: '#d5dda2',
    groove: '#213a2e',
    top: { light: '#a8b48c', mid: '#789071', dark: '#4f6958', ink: '#1a2d27', rim: '#6f905f', rimLight: '#d5dba2' }
  },
  cave: {
    ink: '#08161c',
    side: ['#5d7375', '#43585d', '#2c4048', '#162730'],
    seam: '#7d9a99',
    glow: '#79ebe0',
    rune: '#8cebe3',
    groove: '#0c2830',
    top: { light: '#a5bbb6', mid: '#738c8d', dark: '#4b6168', ink: '#0b1a21', rim: '#4f9497', rimLight: '#c2eae2' }
  },
  gym: {
    ink: '#35271f',
    side: ['#b88f63', '#997450', '#7a5b41', '#4f3a2c'],
    seam: '#e0bd84',
    glow: '#ffe3a1',
    rune: '#f2d085',
    groove: '#503a2a',
    top: { light: '#ecd09c', mid: '#cda97a', dark: '#a17f59', ink: '#3b2c24', rim: '#d7a958', rimLight: '#ffedc0' }
  },
  lab: {
    ink: '#2c3e37',
    side: ['#d2cfb2', '#b4b79b', '#8f9e8f', '#5f746b'],
    seam: '#f1ead0',
    glow: '#e8f0d0',
    rune: '#4e9a94',
    groove: '#456158',
    top: { light: '#f5f0dd', mid: '#ded9bb', dark: '#b4b9a0', ink: '#35473f', rim: '#5aa49c', rimLight: '#fffdf2' }
  }
};

const ellipsePoint = (cx: number, cy: number, rx: number, ry: number, angle: number): Point => [
  cx + Math.cos(angle) * rx,
  cy + Math.sin(angle) * ry
];

const platformSidePath = (ctx: C, p: PlatformSpec): void => {
  const { cx, cy, rx, ry, thickness } = p;
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx - rx, cy + thickness);
  ctx.ellipse(cx, cy + thickness, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, cy);
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false);
  ctx.closePath();
};

const platformTopAt = (p: PlatformSpec, x: number, offset = 0): number => {
  const ratio = clamp((x - p.cx) / p.rx, -1, 1);
  return p.cy + p.ry * Math.sqrt(Math.max(0, 1 - ratio * ratio)) + offset;
};

const paintPlatformContact = (ctx: C, rng: Rng, p: PlatformSpec, skin: PlatformSkin, theme: BattleArenaTheme): void => {
  const { cx, cy, rx, ry, thickness } = p;
  const baseY = cy + thickness + ry;
  softEllipseGlow(ctx, cx + 7, baseY + 3, rx * 1.17, ry * 0.98, skin.ink, 0.52);
  if (theme === 'cave') softEllipseGlow(ctx, cx, baseY - 2, rx * 0.96, ry * 0.56, '#5bd9d2', 0.2);
  if (theme === 'lab') softEllipseGlow(ctx, cx - 12, baseY + 1, rx * 1.02, ry * 0.72, '#31423b', 0.16);
  fillEllipse(ctx, cx + 3, baseY - 1, rx * 0.99, ry * 0.78, rgba(skin.ink, 0.36));
  fillEllipse(ctx, cx - 4, baseY + 1, rx * 0.86, ry * 0.64, rgba(skin.ink, 0.24));

  const debrisCount = theme === 'lab' ? 4 : 8;
  for (let i = 0; i < debrisCount; i += 1) {
    const angle = (0.13 + (i / Math.max(1, debrisCount - 1)) * 0.74) * Math.PI + rand(rng, -0.08, 0.08);
    const px = cx + Math.cos(angle) * rx * rand(rng, 0.95, 1.06);
    const py = cy + thickness + Math.sin(angle) * ry + rand(rng, 1, 5);
    if (theme === 'route' || theme === 'forest') {
      const tones = theme === 'route' ? ['#3d633e', '#547a45', '#7b9b56'] : ['#233d31', '#33533d', '#52724d'];
      const blades = randInt(rng, 2, 4);
      for (let b = 0; b < blades; b += 1) {
        const bx = px + rand(rng, -5, 5);
        const height = rand(rng, 5, 11);
        const lean = rand(rng, -5, 5);
        ctx.beginPath();
        ctx.moveTo(bx - 1.6, py + 1);
        ctx.quadraticCurveTo(bx + lean * 0.3, py - height * 0.55, bx + lean, py - height);
        ctx.strokeStyle = rgba(tones[b % tones.length]!, 0.9);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - 1.6, py + 1);
        ctx.quadraticCurveTo(bx + lean * 0.3, py - height * 0.55, bx + lean, py - height);
        ctx.strokeStyle = rgba(skin.ink, 0.34);
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    } else {
      const size = rand(rng, 1.8, 4.1);
      const pebbleTones = theme === 'cave' ? ['#516b6d', '#3e565b', '#668080'] : theme === 'gym' ? ['#b9966c', '#967551', '#d2b285'] : ['#c3c2a6', '#a4b2a0', '#e0d9bd'];
      const px2 = px;
      const py2 = py;
      fillEllipse(ctx, px2, py2, size * 1.35, size * 0.72, rgba(pick(rng, pebbleTones), 0.92), rand(rng, -0.2, 0.2));
      strokeEllipse(ctx, px2, py2, size * 1.35, size * 0.72, rgba(skin.ink, 0.42), 0.85, rand(rng, -0.2, 0.2));
      fillEllipse(ctx, px2 - size * 0.35, py2 - size * 0.2, size * 0.5, size * 0.2, rgba('#fff3d2', 0.32));
    }
  }
};

const paintArenaFloorEmblem = (ctx: C, rng: Rng, theme: BattleArenaTheme): void => {
  const { cx, cy, rx, ry } = ARENA_EMBLEM;
  const palette = {
    route: { base: '#f0e1aa', low: '#91a766', ink: '#3c4a34', accent: '#e6b457', glow: '#fff2b8' },
    forest: { base: '#a4b78a', low: '#4e6d54', ink: '#15261f', accent: '#d8dd99', glow: '#d7f2b0' },
    cave: { base: '#759698', low: '#2d4a54', ink: '#06151c', accent: '#70e8e1', glow: '#a6fff4' },
    gym: { base: '#e2c590', low: '#a47e52', ink: '#392a22', accent: '#dfaa4f', glow: '#ffe8b5' },
    lab: { base: '#efe8cb', low: '#9ebaa7', ink: '#2b433c', accent: '#57a5a0', glow: '#fff8da' }
  }[theme];

  softEllipseGlow(ctx, cx + 2, cy + 5, rx * 1.04, ry * 0.96, palette.ink, 0.32);
  fillEllipse(ctx, cx, cy, rx, ry, linear(ctx, cx - rx * 0.7, cy - ry, cx + rx * 0.65, cy + ry * 1.1, [
    [0, rgba(palette.base, theme === 'cave' ? 0.42 : 0.5)],
    [0.52, rgba(palette.low, 0.36)],
    [1, rgba(palette.ink, 0.34)]
  ]));
  ctx.save();
  ellipsePath(ctx, cx, cy, rx, ry);
  ctx.clip();
  for (let i = 0; i < 28; i += 1) {
    const a = rand(rng, 0, TAU);
    const r = Math.sqrt(rng()) * 0.92;
    const px = cx + Math.cos(a) * rx * r;
    const py = cy + Math.sin(a) * ry * r;
    softEllipseGlow(ctx, px, py, rand(rng, 22, 62), rand(rng, 6, 17), i % 3 === 0 ? palette.base : palette.low, rand(rng, 0.05, 0.12));
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 9, ry - 5, 0, Math.PI * 1.04, Math.PI * 1.58);
  ctx.strokeStyle = rgba(palette.glow, 0.3);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  strokeEllipse(ctx, cx, cy, rx, ry, rgba(palette.ink, 0.52), 2.6);
  strokeEllipse(ctx, cx, cy - 1.6, rx - 4, ry - 3, rgba(palette.glow, 0.34), 1.3);
  strokeEllipse(ctx, cx, cy + 0.6, rx - 15, ry - 8, rgba(palette.accent, 0.62), 2.2);
  ctx.save();
  ctx.setLineDash([16, 9, 5, 9]);
  strokeEllipse(ctx, cx, cy + 0.6, rx - 26, ry - 14, rgba(palette.ink, 0.44), 1.7);
  ctx.restore();

  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU + 0.09;
    const p0 = ellipsePoint(cx, cy, rx - 16, ry - 9, a);
    const p1 = ellipsePoint(cx, cy, rx - 6, ry - 3.5, a);
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.strokeStyle = rgba(palette.accent, i % 3 === 0 ? 0.66 : 0.42);
    ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.4;
    ctx.stroke();
  }
  strokeEllipse(ctx, cx, cy + 0.4, rx * 0.42, ry * 0.42, rgba(palette.accent, 0.42), 1.8);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + 0.2;
    const p0 = ellipsePoint(cx, cy, rx * 0.43, ry * 0.43, a);
    const p1 = ellipsePoint(cx, cy, rx * 0.55, ry * 0.55, a);
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.strokeStyle = rgba(palette.ink, 0.36);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (theme === 'route') {
    const leafAngles: readonly [number, number, number][] = [[-0.3, 35, 15], [0.4, 31, 13], [2.7, 31, 13], [3.4, 35, 15]];
    for (const [angle, length, width] of leafAngles) {
      leaf(ctx, cx, cy, length, width, angle, rgba('#86a95e', 0.65), rgba(palette.ink, 0.48), 1.4, rgba('#e8efba', 0.5));
    }
    fillEllipse(ctx, cx, cy, 7, 4, rgba('#e6b457', 0.85));
    strokeEllipse(ctx, cx, cy, 7, 4, rgba(palette.ink, 0.52), 1.2);
    fillEllipse(ctx, cx - 2, cy - 1.2, 2.3, 1.2, rgba('#fff6cb', 0.74));
  } else if (theme === 'forest') {
    for (let i = 0; i < 3; i += 1) {
      strokeEllipse(ctx, cx, cy, 66 - i * 16, 18 - i * 4.4, rgba(i === 0 ? '#e9dc9d' : '#bdcb86', 0.52 - i * 0.1), 1.7);
    }
    leaf(ctx, cx - 2, cy + 1, 36, 14, 0.2, rgba('#9dbe6f', 0.62), rgba(palette.ink, 0.46), 1.3, rgba('#eef4bd', 0.45));
    leaf(ctx, cx - 2, cy, 32, 13, 3.32, rgba('#bdd18a', 0.58), rgba(palette.ink, 0.44), 1.3, rgba('#eef4bd', 0.45));
    fillEllipse(ctx, cx - 2, cy, 4.5, 2.7, rgba('#e9d998', 0.76));
  } else if (theme === 'cave') {
    softEllipseGlow(ctx, cx, cy, 78, 24, '#78efe6', 0.24);
    const star: Point[] = [[cx, cy - 24], [cx + 35, cy], [cx + 18, cy + 11], [cx, cy + 23], [cx - 18, cy + 11], [cx - 35, cy]];
    fillPolygon(ctx, star, rgba('#4bbfc4', 0.26), rgba('#a4fff6', 0.86), 1.8);
    fillPolygon(ctx, [[cx, cy - 13], [cx + 17, cy], [cx, cy + 12], [cx - 17, cy]], rgba('#a7f4eb', 0.3), rgba('#e2fffa', 0.86), 1.2);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx, cy + 21);
    ctx.moveTo(cx - 32, cy);
    ctx.lineTo(cx + 32, cy);
    ctx.strokeStyle = rgba('#d9fff9', 0.42);
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (theme === 'gym') {
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy - 4, 44, 13, 0, Math.PI, TAU);
    ctx.strokeStyle = rgba('#f6d590', 0.62);
    ctx.lineWidth = 2.6;
    ctx.stroke();
    const peaks: readonly Point[][] = [
      [[cx - 64, cy + 9], [cx - 34, cy - 11], [cx - 4, cy + 9]],
      [[cx - 16, cy + 9], [cx + 16, cy - 21], [cx + 52, cy + 9]],
      [[cx + 34, cy + 9], [cx + 55, cy - 8], [cx + 76, cy + 9]]
    ];
    for (const peak of peaks) fillPolygon(ctx, peak, rgba('#efcd86', 0.5), rgba('#463022', 0.62), 1.6);
    fillPolygon(ctx, [[cx + 6, cy - 13], [cx + 16, cy - 21], [cx + 24, cy - 11], [cx + 15, cy - 13], [cx + 11, cy - 7]], rgba('#fff4cd', 0.68));
    ctx.beginPath();
    ctx.moveTo(cx - 72, cy + 11);
    ctx.lineTo(cx + 82, cy + 11);
    ctx.strokeStyle = rgba('#523827', 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    strokeEllipse(ctx, cx, cy, 64, 18, rgba('#49968f', 0.6), 2.2);
    strokeEllipse(ctx, cx, cy - 1, 53, 14.5, rgba('#c5a25f', 0.74), 1.4);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      const p0 = ellipsePoint(cx, cy, 55, 15.2, a);
      const p1 = ellipsePoint(cx, cy, 75, 21, a);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.strokeStyle = rgba(i % 2 === 0 ? '#4b9790' : '#c5a25f', 0.68);
      ctx.lineWidth = i % 2 === 0 ? 2.1 : 1.2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy + 7);
    ctx.quadraticCurveTo(cx - 3, cy - 2, cx + 2, cy - 13);
    ctx.strokeStyle = rgba('#4c8e7d', 0.74);
    ctx.lineWidth = 2;
    ctx.stroke();
    leaf(ctx, cx, cy - 2, 31, 13, 3.62, rgba('#72ac84', 0.62), rgba(palette.ink, 0.44), 1.3, rgba('#e4f3d7', 0.55));
    leaf(ctx, cx + 1, cy - 5, 28, 12, -0.5, rgba('#8fbd92', 0.6), rgba(palette.ink, 0.44), 1.3, rgba('#e4f3d7', 0.55));
    fillEllipse(ctx, cx + 1, cy - 13, 3.8, 2.4, rgba('#f6edc8', 0.92));
    strokeEllipse(ctx, cx + 1, cy - 13, 3.8, 2.4, rgba(palette.ink, 0.42), 0.9);
  }
};

const paintPlatformSideBase = (ctx: C, rng: Rng, p: PlatformSpec, skin: PlatformSkin, seamKind: PlatformSeam): void => {
  const { cx, cy, rx, ry, thickness } = p;
  const bottomY = cy + thickness + ry;
  ctx.save();
  platformSidePath(ctx, p);
  ctx.fillStyle = linear(ctx, 0, cy + ry * 0.35, 0, bottomY, [
    [0, skin.side[0]],
    [0.26, skin.side[1]],
    [0.64, skin.side[2]],
    [1, skin.side[3]]
  ]);
  ctx.fill();

  ctx.save();
  platformSidePath(ctx, p);
  ctx.clip();

  ctx.fillStyle = linear(ctx, cx - rx, 0, cx + rx, 0, [
    [0, rgba('#fff1cc', 0.24)],
    [0.28, rgba('#fff1cc', 0.05)],
    [0.56, rgba(skin.ink, 0)],
    [0.86, rgba(skin.ink, 0.22)],
    [1, rgba(skin.ink, 0.46)]
  ]);
  ctx.fillRect(cx - rx - 8, cy, rx * 2 + 16, thickness + ry + 12);
  softEllipseGlow(ctx, cx - rx * 0.22, cy + ry * 0.55 + thickness * 0.5, rx * 0.72, thickness * 1.4, '#fff4d2', 0.12);
  softEllipseGlow(ctx, cx + rx * 0.48, cy + ry * 0.62 + thickness * 0.5, rx * 0.58, thickness * 1.8, skin.ink, 0.34);

  const sideRect = (f0: number, f1: number, fill: string | CanvasGradient): void => {
    ctx.beginPath();
    const steps = 36;
    for (let i = 0; i <= steps; i += 1) {
      const x = cx - rx + (rx * 2 * i) / steps;
      const y = platformTopAt(p, x, thickness * f0);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i -= 1) {
      const x = cx - rx + (rx * 2 * i) / steps;
      ctx.lineTo(x, platformTopAt(p, x, thickness * f1));
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  const sideCurve = (frac: number, color: string, width: number, yShift = 0): void => {
    ctx.beginPath();
    for (let i = 0; i <= 32; i += 1) {
      const x = cx - rx + (rx * 2 * i) / 32;
      const y = platformTopAt(p, x, thickness * frac + yShift);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  for (let i = 0; i < 28; i += 1) {
    const px = cx + rand(rng, -rx * 0.96, rx * 0.96);
    const topY = platformTopAt(p, px, 0);
    const py = topY + rand(rng, thickness * 0.15, thickness * 0.95);
    fillEllipse(ctx, px, py, rand(rng, 2, 8), rand(rng, 0.8, 2.1), rgba(i % 2 === 0 ? skin.seam : skin.ink, 0.1), rand(rng, -0.3, 0.3));
  }

  if (seamKind === 'blocks') {
    const rows = 2;
    for (let row = 0; row < rows; row += 1) {
      const f0 = row / rows;
      const f1 = (row + 1) / rows;
      const jointGap = 34;
      const offset = row % 2 === 0 ? -rx + 8 : -rx + 24;
      let previous = -rx;
      let index = 0;
      for (let x = offset; x < rx; x += jointGap) {
        if (index % 3 !== 1) sideRect(0, 1, rgba(index % 2 === 0 ? '#fff3d3' : skin.ink, index % 2 === 0 ? 0.05 : 0.05));
        if (x > previous + 10) {
          ctx.beginPath();
          ctx.moveTo(cx + previous, platformTopAt(p, cx + previous, thickness * f0));
          ctx.lineTo(cx + x, platformTopAt(p, cx + x, thickness * f0));
          ctx.strokeStyle = rgba(skin.ink, 0.34);
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
        const px = cx + x;
        const top = platformTopAt(p, px, thickness * f0);
        const bottom = platformTopAt(p, px, thickness * f1);
        ctx.beginPath();
        ctx.moveTo(px + rand(rng, -1, 1), top);
        ctx.lineTo(px + rand(rng, -1.2, 1.2), bottom);
        ctx.strokeStyle = rgba(skin.ink, 0.46);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px - 1.2, top + 1.5);
        ctx.lineTo(px - 1.1, bottom - 1.5);
        ctx.strokeStyle = rgba(skin.seam, 0.34);
        ctx.lineWidth = 0.9;
        ctx.stroke();
        previous = x;
        index += 1;
      }
    }
    sideCurve(0.5, rgba(skin.ink, 0.48), 1.8);
    sideCurve(0.5, rgba(skin.seam, 0.32), 1, (0.5 * thickness + 1.6) - 0.5 * thickness);
    sideCurve(0.77, rgba('#f6d17e', 0.48), 4.2);
    sideCurve(0.745, rgba('#fff1c6', 0.46), 1.1);
    sideCurve(0.81, rgba('#4c3425', 0.46), 1.1);
    for (let i = 0; i < 11; i += 1) {
      const px = cx - rx * 0.86 + (rx * 1.72 * i) / 10;
      const py = platformTopAt(p, px, thickness * 0.776);
      fillEllipse(ctx, px, py, 1.9, 1.15, rgba('#fff0bd', 0.68));
      strokeEllipse(ctx, px, py, 1.9, 1.15, rgba(skin.ink, 0.46), 0.7);
    }
  } else if (seamKind === 'tiles') {
    sideRect(0.46, 0.69, rgba('#4b9c95', 0.84));
    sideRect(0.46, 0.5, rgba('#e7fff8', 0.25));
    sideRect(0, 0.06, rgba('#fffdf0', 0.28));
    sideCurve(0.32, rgba('#b99155', 0.74), 2.3);
    sideCurve(0.3, rgba('#fff1c4', 0.48), 0.9);
    sideCurve(0.46, rgba(skin.ink, 0.42), 1.6);
    sideCurve(0.69, rgba(skin.ink, 0.42), 1.7);
    sideCurve(0.73, rgba('#f3ffe9', 0.4), 1);
    const rowBounds = [0, 0.46, 0.69, 1];
    for (let row = 0; row < 3; row += 1) {
      const f0 = rowBounds[row]!;
      const f1 = rowBounds[row + 1]!;
      const gap = 25;
      const offset = row % 2 === 0 ? 5 : 17;
      for (let x = -rx + offset; x < rx; x += gap) {
        const px = cx + x;
        const top = platformTopAt(p, px, thickness * f0);
        const bottom = platformTopAt(p, px, thickness * f1);
        ctx.beginPath();
        ctx.moveTo(px, top);
        ctx.lineTo(px + rand(rng, -0.7, 0.7), bottom);
        ctx.strokeStyle = rgba(row === 1 ? '#d9f4e7' : skin.ink, row === 1 ? 0.36 : 0.3);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + 1.2, top + 1);
        ctx.lineTo(px + 1.2, bottom - 1);
        ctx.strokeStyle = rgba('#fffdf2', 0.38);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    for (let i = 0; i < 8; i += 1) {
      const px = cx - rx * 0.8 + (rx * 1.6 * i) / 7;
      const py = platformTopAt(p, px, thickness * 0.56);
      fillEllipse(ctx, px, py, 5, 0.9, rgba('#e9fff6', 0.28), -0.04);
    }
  } else {
    for (let i = 0; i < 3; i += 1) {
      const frac = (i + 1) / 4;
      sideCurve(frac, rgba(skin.seam, i % 2 === 0 ? 0.2 : 0.28), 1.5);
      sideCurve(frac, rgba(skin.ink, 0.32), 1.1, 1.5);
    }
    if (seamKind === 'strata') {
      sideRect(0.16, 0.36, rgba('#a9c3bd', 0.08));
      sideRect(0.58, 0.76, rgba(skin.ink, 0.12));
      for (let i = 0; i < 3; i += 1) {
        const x0 = rand(rng, -rx * 0.72, rx * 0.15);
        const x1 = x0 + rand(rng, rx * 0.45, rx * 0.85);
        const yBase = thickness * rand(rng, 0.32, 0.76);
        ctx.beginPath();
        for (let s = 0; s <= 7; s += 1) {
          const t = s / 7;
          const x = lerp(x0, x1, t);
          const y = platformTopAt(p, cx + x, yBase + rand(rng, -2.2, 2.2));
          if (s === 0) ctx.moveTo(cx + x, y);
          else ctx.lineTo(cx + x, y);
        }
        ctx.strokeStyle = rgba(skin.ink, 0.52);
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.beginPath();
        for (let s = 0; s <= 7; s += 1) {
          const t = s / 7;
          const x = lerp(x0, x1, t);
          const y = platformTopAt(p, cx + x, yBase + 1.4);
          if (s === 0) ctx.moveTo(cx + x, y);
          else ctx.lineTo(cx + x, y);
        }
        ctx.strokeStyle = rgba(skin.seam, 0.32);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const veinStarts = [-rx * 0.5, -rx * 0.1, rx * 0.34, rx * 0.66];
      for (const start of veinStarts) {
        ctx.beginPath();
        let vx = start;
        let frac = rand(rng, 0.16, 0.32);
        ctx.moveTo(cx + vx, platformTopAt(p, cx + vx, thickness * frac));
        for (let s = 0; s < 5; s += 1) {
          vx += rand(rng, 5, 14) * (start < 0 ? 1 : -1);
          frac += rand(rng, 0.09, 0.15);
          ctx.lineTo(cx + vx, platformTopAt(p, cx + vx, thickness * Math.min(0.95, frac)));
        }
        ctx.strokeStyle = rgba('#7cf1e8', 0.2);
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.strokeStyle = rgba('#9ffaf1', 0.76);
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else if (seamKind === 'roots') {
      for (let i = 0; i < 4; i += 1) {
        const sx = rand(rng, -rx * 0.82, rx * 0.82);
        const startY = platformTopAt(p, cx + sx, thickness * 0.1);
        const dir = sx < 0 ? 1 : -1;
        const midX = cx + sx + dir * rand(rng, 12, 42);
        const endX = cx + sx + dir * rand(rng, 26, 66);
        const endY = startY + rand(rng, thickness * 0.62, thickness * 1.02);
        ctx.beginPath();
        ctx.moveTo(cx + sx, startY);
        ctx.bezierCurveTo(cx + sx + dir * 3, startY + thickness * 0.4, midX, startY + thickness * 0.36, endX, endY);
        ctx.strokeStyle = rgba(skin.ink, 0.86);
        ctx.lineWidth = rand(rng, 3.2, 5);
        ctx.stroke();
        ctx.strokeStyle = rgba('#6d7d57', 0.92);
        ctx.lineWidth = 2.1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + sx - 0.7, startY + 1);
        ctx.bezierCurveTo(cx + sx + dir * 2, startY + thickness * 0.34, midX - 0.8, startY + thickness * 0.3, endX - 0.8, endY - 1.5);
        ctx.strokeStyle = rgba('#b6bd88', 0.44);
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      for (let i = 0; i < 10; i += 1) {
        const px = rand(rng, -rx * 0.88, rx * 0.88);
        const py = platformTopAt(p, cx + px, thickness * rand(rng, 0.15, 0.86));
        fillEllipse(ctx, cx + px, py, rand(rng, 4, 11), rand(rng, 1.6, 3.2), rgba(pick(rng, ['#6e8b55', '#87a268', '#4d6c47']), 0.52));
      }
    } else {
      for (let i = 0; i < 12; i += 1) {
        const sx = rand(rng, -rx * 0.86, rx * 0.86);
        let px = sx;
        let frac = rand(rng, 0.1, 0.36);
        ctx.beginPath();
        ctx.moveTo(cx + px, platformTopAt(p, cx + px, thickness * frac));
        for (let s = 0; s < 4; s += 1) {
          px += rand(rng, -7, 7);
          frac += rand(rng, 0.08, 0.16);
          ctx.lineTo(cx + px, platformTopAt(p, cx + px, thickness * Math.min(0.98, frac)));
        }
        ctx.strokeStyle = rgba(skin.ink, 0.56);
        ctx.lineWidth = rand(rng, 1, 1.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + sx + 1.1, platformTopAt(p, cx + sx, thickness * 0.3));
        ctx.lineTo(cx + px + 1.1, platformTopAt(p, cx + px, thickness * 0.74));
        ctx.strokeStyle = rgba(skin.seam, 0.26);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      for (let i = 0; i < 6; i += 1) {
        const px = rand(rng, -rx * 0.78, rx * 0.78);
        const py = platformTopAt(p, cx + px, thickness * rand(rng, 0.3, 0.8));
        const size = rand(rng, 2, 5);
        fillEllipse(ctx, cx + px, py, size * 1.3, size * 0.62, rgba(skin.seam, 0.28), rand(rng, -0.25, 0.25));
        strokeEllipse(ctx, cx + px, py, size * 1.3, size * 0.62, rgba(skin.ink, 0.42), 0.8, rand(rng, -0.25, 0.25));
      }
    }
  }
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(cx - rx, cy + 0.5);
  ctx.lineTo(cx - rx, cy + thickness);
  ctx.ellipse(cx, cy + thickness, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, cy + 0.5);
  ctx.strokeStyle = rgba(skin.ink, 0.94);
  ctx.lineWidth = 3.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy + thickness, rx - 1.6, ry - 1.1, 0, Math.PI * 0.2, Math.PI * 0.82);
  ctx.strokeStyle = rgba(skin.seam, 0.36);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
};

const paintPlatformTopBase = (ctx: C, p: PlatformSpec, skin: PlatformSkin): void => {
  const { cx, cy, rx, ry } = p;
  const colors = skin.top;
  fillEllipse(ctx, cx, cy, rx, ry, linear(ctx, cx - rx * 0.5, cy - ry, cx + rx * 0.45, cy + ry, [
    [0, colors.light],
    [0.38, colors.mid],
    [0.82, colors.dark],
    [1, mixHex(colors.dark, colors.ink, 0.45)]
  ]));
  ctx.save();
  ellipsePath(ctx, cx, cy, rx, ry);
  ctx.clip();
  ctx.fillStyle = linear(ctx, cx - rx * 0.22, cy - ry, cx + rx * 0.2, cy + ry, [
    [0, rgba('#fff6d8', 0.26)],
    [0.38, rgba('#fff6d8', 0.04)],
    [0.7, rgba('#1b2420', 0.06)],
    [1, rgba('#1b2420', 0.34)]
  ]);
  ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  strokeEllipse(ctx, cx, cy + 1.5, rx - 9, ry - 6, rgba(colors.ink, 0.34), 6);
  strokeEllipse(ctx, cx, cy - 1.5, rx - 13, ry - 9, rgba(colors.rimLight, 0.3), 2.2);
  ctx.restore();

  strokeEllipse(ctx, cx, cy, rx, ry, rgba(colors.ink, 0.94), 3.2);
  strokeEllipse(ctx, cx, cy - 1.8, rx - 4.5, ry - 3.2, rgba(colors.rim, 0.82), 1.6);
  ctx.beginPath();
  ctx.ellipse(cx, cy - 1, rx - 9, ry - 6, 0, Math.PI * 1.03, Math.PI * 1.72);
  ctx.strokeStyle = rgba(colors.rimLight, 0.72);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, rx - 6, ry - 4, 0, 0.06 * Math.PI, 0.94 * Math.PI);
  ctx.strokeStyle = rgba(colors.ink, 0.44);
  ctx.lineWidth = 1.8;
  ctx.stroke();
};

const paintPlatformRuneRing = (
  ctx: C,
  p: PlatformSpec,
  opts: { inset: number; insetY: number; glyphs: number; kind: RuneKind; skin: PlatformSkin; glowAlpha?: number }
): void => {
  const { skin } = opts;
  const cx = p.cx;
  const cy = p.cy + 0.5;
  const rx = p.rx - opts.inset;
  const ry = p.ry - opts.insetY;
  strokeEllipse(ctx, cx, cy + 1.2, rx, ry, rgba(skin.groove, 0.5), 3.4);
  strokeEllipse(ctx, cx, cy - 0.8, rx, ry, rgba(skin.seam, 0.36), 1.15);
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1.4, rx - 4.5, ry - 2.3, 0, Math.PI * 1.04, Math.PI * 1.64);
  ctx.strokeStyle = rgba(skin.glow, 0.36);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const segments = 20;
  for (let i = 0; i < segments; i += 1) {
    if (i % 5 === 2) continue;
    const a0 = (i / segments) * TAU + 0.05;
    const a1 = a0 + (TAU / segments) * 0.58;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 5.2, ry - 2.6, 0, a0, a1);
    ctx.strokeStyle = rgba(skin.rune, i % 4 === 0 ? 0.84 : 0.54);
    ctx.lineWidth = i % 4 === 0 ? 2.1 : 1.35;
    ctx.stroke();
  }

  for (let i = 0; i < opts.glyphs; i += 1) {
    const a = (i / opts.glyphs) * TAU + 0.17;
    const [gx, gy] = ellipsePoint(cx, cy, rx, ry, a);
    const rot = Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(rot);
    fillRoundRect(ctx, -6.8, -4.3, 13.6, 8.6, 3.4, rgba(skin.groove, 0.28));
    const drawGlyph = (color: string, width: number, dx = 0, dy = 0): void => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      if (opts.kind === 'crystal') {
        ctx.moveTo(-4.4, 0);
        ctx.lineTo(0, -3.2);
        ctx.lineTo(4.4, 0);
        ctx.lineTo(0, 3.2);
        ctx.closePath();
        ctx.moveTo(0, -3.2);
        ctx.lineTo(0, 3.2);
      } else if (opts.kind === 'block') {
        ctx.moveTo(-4.2, 2.6);
        ctx.lineTo(-4.2, -2.6);
        ctx.lineTo(4.2, -2.6);
        ctx.lineTo(4.2, 1);
        ctx.moveTo(-4.2, 0);
        ctx.lineTo(1.2, 0);
      } else if (opts.kind === 'sprout') {
        ctx.moveTo(-4, 2.4);
        ctx.quadraticCurveTo(0, 1.6, 4, 2.4);
        ctx.moveTo(0, 2.2);
        ctx.lineTo(0, -2.4);
        ctx.moveTo(0, -0.2);
        ctx.quadraticCurveTo(-4.5, -1, -4.4, -3.2);
        ctx.moveTo(0, 0.4);
        ctx.quadraticCurveTo(4, -0.4, 4.5, -2.6);
      } else if (opts.kind === 'stone') {
        ctx.moveTo(-4.2, 2.2);
        ctx.lineTo(0, -2.8);
        ctx.lineTo(4.2, 2.2);
        ctx.moveTo(-1.8, 2.2);
        ctx.lineTo(0, 0.2);
        ctx.lineTo(1.8, 2.2);
      } else {
        ctx.moveTo(-4.8, 2.4);
        ctx.quadraticCurveTo(0, -4.2, 4.8, 2.4);
        ctx.quadraticCurveTo(0, 0.2, -4.8, 2.4);
        ctx.moveTo(-4.4, 2.4);
        ctx.lineTo(4.4, 2.4);
      }
      ctx.stroke();
      ctx.restore();
    };
    drawGlyph(rgba(skin.glow, opts.glowAlpha ?? 0.28), 4.2);
    drawGlyph(rgba(skin.ink, 0.38), 2.1, 0.5, 0.9);
    drawGlyph(rgba(skin.rune, 0.9), 1.55);
    ctx.restore();
  }
};

const paintPlatformCenterCrest = (ctx: C, rng: Rng, p: PlatformSpec, theme: BattleArenaTheme, skin: PlatformSkin): void => {
  const { cx, cy } = p;
  const s = p.rx / 165;
  const cyc = cy - 0.6;
  fillEllipse(ctx, cx, cyc, 59 * s, 15.5 * s, rgba(skin.groove, 0.16));
  strokeEllipse(ctx, cx, cyc, 64 * s, 17 * s, rgba(skin.groove, 0.3), 1.6);
  strokeEllipse(ctx, cx, cyc - 1.1, 64 * s, 17 * s, rgba(skin.glow, 0.26), 0.9);

  if (theme === 'route') {
    const leafAngles: readonly [number, number, number][] = [[-0.36, 34, 14], [0.42, 30, 12], [2.7, 31, 13], [3.44, 35, 14]];
    for (const [angle, length, width] of leafAngles) {
      leaf(ctx, cx + Math.cos(angle) * 4 * s, cyc + Math.sin(angle) * 2 * s, length * s, width * s, angle, rgba('#f4e3a5', 0.58), rgba(skin.ink, 0.46), 1.4, rgba('#fff9dd', 0.5));
    }
    fillEllipse(ctx, cx, cyc, 6.6 * s, 4.2 * s, rgba('#e0b052', 0.82));
    strokeEllipse(ctx, cx, cyc, 6.6 * s, 4.2 * s, rgba(skin.ink, 0.5), 1.2);
    fillEllipse(ctx, cx - 2 * s, cyc - 1.3 * s, 2.2 * s, 1.2 * s, rgba('#fff5c4', 0.7));
  } else if (theme === 'forest') {
    for (let i = 0; i < 3; i += 1) {
      strokeEllipse(ctx, cx, cyc, (16 + i * 10) * s, (4.4 + i * 2.8) * s, rgba(i === 0 ? '#f1e2a1' : '#c7d08a', 0.5 - i * 0.1), 1.3);
    }
    leaf(ctx, cx - 2 * s, cyc + 1, 25 * s, 10 * s, 0.18, rgba('#a7c777', 0.62), rgba(skin.ink, 0.48), 1.2, rgba('#edf4bd', 0.4));
    leaf(ctx, cx + 1 * s, cyc - 1, 22 * s, 9 * s, 3.32, rgba('#c3d58d', 0.58), rgba(skin.ink, 0.46), 1.2, rgba('#edf4bd', 0.4));
    fillEllipse(ctx, cx, cyc, 4 * s, 2.6 * s, rgba('#e8d99a', 0.72));
  } else if (theme === 'cave') {
    softEllipseGlow(ctx, cx, cyc, 72 * s, 22 * s, '#78efe6', 0.22);
    const star: Point[] = [
      [cx, cyc - 17 * s],
      [cx + 26 * s, cyc - 2 * s],
      [cx + 13 * s, cyc + 6 * s],
      [cx, cyc + 15 * s],
      [cx - 13 * s, cyc + 6 * s],
      [cx - 26 * s, cyc - 2 * s]
    ];
    fillPolygon(ctx, star, rgba('#4bbfc4', 0.24), rgba('#a4fff6', 0.86), 1.8);
    fillPolygon(ctx, [[cx, cyc - 10 * s], [cx + 12 * s, cyc - 1.4 * s], [cx, cyc + 8.5 * s], [cx - 12 * s, cyc - 1.4 * s]], rgba('#a7f4eb', 0.28), rgba('#e2fffa', 0.86), 1.2);
    ctx.beginPath();
    ctx.moveTo(cx, cyc - 16 * s);
    ctx.lineTo(cx, cyc + 14 * s);
    ctx.moveTo(cx - 24 * s, cyc - 2 * s);
    ctx.lineTo(cx + 24 * s, cyc - 2 * s);
    ctx.strokeStyle = rgba('#d9fff9', 0.42);
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (theme === 'gym') {
    ctx.beginPath();
    ctx.ellipse(cx + 4 * s, cyc - 4 * s, 26 * s, 8.4 * s, 0, Math.PI, TAU);
    ctx.strokeStyle = rgba('#f6d590', 0.62);
    ctx.lineWidth = 2.2 * s;
    ctx.stroke();
    const peaks: readonly Point[][] = [
      [[cx - 46 * s, cyc + 7 * s], [cx - 24 * s, cyc - 9 * s], [cx - 4 * s, cyc + 7 * s]],
      [[cx - 10 * s, cyc + 7 * s], [cx + 11 * s, cyc - 15 * s], [cx + 37 * s, cyc + 7 * s]],
      [[cx + 24 * s, cyc + 7 * s], [cx + 40 * s, cyc - 6 * s], [cx + 55 * s, cyc + 7 * s]]
    ];
    for (const peak of peaks) fillPolygon(ctx, peak, rgba('#f0cf89', 0.46), rgba('#4a3325', 0.6), 1.5);
    fillPolygon(ctx, [[cx + 4 * s, cyc - 10 * s], [cx + 11 * s, cyc - 15 * s], [cx + 16 * s, cyc - 8 * s], [cx + 10 * s, cyc - 9 * s], [cx + 7 * s, cyc - 5 * s]], rgba('#fff4cd', 0.66));
    ctx.beginPath();
    ctx.moveTo(cx - 52 * s, cyc + 8.6 * s);
    ctx.lineTo(cx + 60 * s, cyc + 8.6 * s);
    ctx.strokeStyle = rgba('#553b28', 0.58);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 50 * s, cyc + 7.2 * s);
    ctx.lineTo(cx + 58 * s, cyc + 7.2 * s);
    ctx.strokeStyle = rgba('#ffeab7', 0.56);
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    strokeEllipse(ctx, cx, cyc, 46 * s, 12.4 * s, rgba('#49968f', 0.6), 2.1);
    strokeEllipse(ctx, cx, cyc - 1 * s, 38 * s, 10 * s, rgba('#c5a25f', 0.74), 1.3);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      const p0 = ellipsePoint(cx, cyc, 40 * s, 10.6 * s, a);
      const p1 = ellipsePoint(cx, cyc, 54 * s, 14.5 * s, a);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.strokeStyle = rgba(i % 2 === 0 ? '#4b9790' : '#c5a25f', 0.68);
      ctx.lineWidth = i % 2 === 0 ? 2 : 1.2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, cyc + 6 * s);
    ctx.quadraticCurveTo(cx - 2 * s, cyc - 2 * s, cx + 1.5 * s, cyc - 9 * s);
    ctx.strokeStyle = rgba('#4c8e7d', 0.74);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    leaf(ctx, cx, cyc - 2 * s, 22 * s, 9.5 * s, 3.62, rgba('#72ac84', 0.62), rgba(skin.ink, 0.44), 1.2, rgba('#e4f3d7', 0.55));
    leaf(ctx, cx + 1 * s, cyc - 4 * s, 20 * s, 9 * s, -0.5, rgba('#8fbd92', 0.6), rgba(skin.ink, 0.44), 1.2, rgba('#e4f3d7', 0.55));
    fillEllipse(ctx, cx + 1 * s, cyc - 9.5 * s, 3 * s, 2 * s, rgba('#f6edc8', 0.9));
    strokeEllipse(ctx, cx + 1 * s, cyc - 9.5 * s, 3 * s, 2 * s, rgba(skin.ink, 0.42), 0.9);
  }
  for (let i = 0; i < 5; i += 1) {
    const px = cx + rand(rng, -42, 42) * s;
    const py = cyc + rand(rng, -7, 7) * s;
    fillEllipse(ctx, px, py, rand(rng, 2, 6) * s, rand(rng, 0.7, 1.5) * s, rgba(i % 2 === 0 ? skin.glow : skin.ink, 0.12), rand(rng, -0.25, 0.25));
  }
};

const paintRoutePlatform = (ctx: C, rng: Rng, p: PlatformSpec): void => {
  const skin = PLATFORM_SKINS.route;
  const { cx, cy, rx, ry, thickness } = p;
  paintPlatformContact(ctx, rng, p, skin, 'route');
  paintPlatformSideBase(ctx, rng, p, skin, 'cracks');
  paintPlatformTopBase(ctx, p, skin);

  ctx.save();
  ellipsePath(ctx, cx, cy, rx - 5, ry - 3.5);
  ctx.clip();
  softEllipseGlow(ctx, cx - rx * 0.26, cy - ry * 0.24, rx * 0.58, ry * 0.56, '#fff0a8', 0.25);
  softEllipseGlow(ctx, cx + rx * 0.42, cy + ry * 0.3, rx * 0.54, ry * 0.58, '#355b3d', 0.22);
  for (let i = 0; i < 20; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = rand(rng, 0.26, 0.94);
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    const tone = pick(rng, ['#d7df98', '#8eb362', '#638a4d', '#f0e2a8']);
    softEllipseGlow(ctx, px, py, rand(rng, 15, 38), rand(rng, 5, 12), tone, rand(rng, 0.1, 0.2));
  }

  const paving: readonly [number, number, number, number][] = [
    [-0.67, 0.56, 15, 4.4],
    [-0.83, 0.28, 12, 3.6],
    [-0.49, 0.76, 11, 3.5],
    [0.65, 0.58, 14, 4.2],
    [0.81, 0.3, 11, 3.4],
    [0.42, 0.8, 10.5, 3.2]
  ];
  for (let i = 0; i < paving.length; i += 1) {
    const [fx, fy, stoneRx, stoneRy] = paving[i]!;
    const px = cx + fx * rx;
    const py = cy + fy * ry;
    const rotation = fx < 0 ? -0.18 : 0.18;
    fillEllipse(ctx, px + 1.4, py + 2.4, stoneRx, stoneRy, rgba(skin.ink, 0.32), rotation);
    fillEllipse(ctx, px, py, stoneRx, stoneRy, linear(ctx, px - stoneRx, py - stoneRy, px + stoneRx, py + stoneRy, [
      [0, i % 2 === 0 ? '#ead7aa' : '#dcc594'],
      [0.58, i % 2 === 0 ? '#c9b183' : '#bba178'],
      [1, '#8e785a']
    ]), rotation);
    strokeEllipse(ctx, px, py, stoneRx, stoneRy, rgba(skin.ink, 0.58), 1.15, rotation);
    fillEllipse(ctx, px - stoneRx * 0.24, py - stoneRy * 0.28, stoneRx * 0.46, stoneRy * 0.26, rgba('#fff4cf', 0.42), rotation);
    ctx.beginPath();
    ctx.moveTo(px - stoneRx * 0.18, py + stoneRy * 0.06);
    ctx.quadraticCurveTo(px + stoneRx * 0.12, py - stoneRy * 0.18, px + stoneRx * 0.44, py + stoneRy * 0.06);
    ctx.strokeStyle = rgba('#5f5642', 0.46);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  const grassTones = ['#e7d99b', '#c4dc80', '#a2ca73', '#7fa75a'];
  for (let i = 0; i < 54; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = rand(rng, 0.72, 0.98);
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    const height = rand(rng, 4, 9);
    const lean = rand(rng, -3.2, 3.2);
    ctx.beginPath();
    ctx.moveTo(px, py + 1.2);
    ctx.quadraticCurveTo(px + lean * 0.24, py - height * 0.52, px + lean, py - height);
    ctx.strokeStyle = rgba(skin.ink, 0.34);
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.strokeStyle = rgba(pick(rng, grassTones), 0.9);
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  const flowerAngles = [2.45, 2.68, 2.88, 0.27, 0.49, 0.72];
  for (let i = 0; i < flowerAngles.length; i += 1) {
    const angle = flowerAngles[i]!;
    const [px, py] = ellipsePoint(cx, cy, rx * 0.83, ry * 0.83, angle);
    const kinds: readonly FlowerKind[] = ['daisy', 'buttercup', 'bluebell', 'poppy'];
    flower(ctx, px, py + 2, rand(rng, 2.1, 2.9), kinds[i % kinds.length]!, rng, 0.36);
  }
  ctx.restore();

  const frontAngles = [0.92, 1.16, 1.38, 1.76, 1.98, 2.22];
  for (let i = 0; i < frontAngles.length; i += 1) {
    const angle = frontAngles[i]!;
    const [px, py] = ellipsePoint(cx, cy, rx - 7, ry - 3, angle);
    grassTuft(ctx, px, py + 2.2, rand(rng, 0.55, 0.72), rng, ['#497743', '#6c9a52', '#93ba68'], skin.ink, 0.48);
  }
  for (let i = 0; i < 7; i += 1) {
    const px = cx + rand(rng, -rx * 0.72, rx * 0.72);
    const py = platformTopAt(p, px, thickness * rand(rng, 0.14, 0.52));
    fillEllipse(ctx, px, py, rand(rng, 5, 11), rand(rng, 1.6, 3.1), rgba(pick(rng, ['#67894b', '#547742', '#8aa25e']), 0.58));
    fillEllipse(ctx, px - 1, py - 1, rand(rng, 2, 4), 0.9, rgba('#c6d78d', 0.38));
  }

  paintPlatformRuneRing(ctx, p, { inset: 20, insetY: 8.5, glyphs: 10, kind: 'leaf', skin, glowAlpha: 0.34 });
  paintPlatformCenterCrest(ctx, rng, p, 'route', skin);
};

const paintForestPlatform = (ctx: C, rng: Rng, p: PlatformSpec): void => {
  const skin = PLATFORM_SKINS.forest;
  const { cx, cy, rx, ry, thickness } = p;
  paintPlatformContact(ctx, rng, p, skin, 'forest');
  paintPlatformSideBase(ctx, rng, p, skin, 'roots');
  paintPlatformTopBase(ctx, p, skin);

  ctx.save();
  ellipsePath(ctx, cx, cy, rx - 5, ry - 3.5);
  ctx.clip();
  softEllipseGlow(ctx, cx - rx * 0.2, cy - ry * 0.22, rx * 0.58, ry * 0.5, '#d4eca2', 0.2);
  softEllipseGlow(ctx, cx + rx * 0.4, cy + ry * 0.26, rx * 0.6, ry * 0.64, '#132a25', 0.26);
  for (let i = 0; i < 24; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = rand(rng, 0.22, 0.96);
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    const patchTone = pick(rng, ['#5f7e52', '#7c9862', '#3d5e4b', '#b4c587', '#4c6b55']);
    softEllipseGlow(ctx, px, py, rand(rng, 14, 40), rand(rng, 5, 13), patchTone, rand(rng, 0.12, 0.25));
  }

  for (let i = 0; i < 6; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const startX = side * rand(rng, rx * 0.62, rx * 0.9);
    const startY = rand(rng, -ry * 0.34, ry * 0.56);
    const endX = side * rand(rng, rx * 0.36, rx * 0.58);
    const endY = startY + rand(rng, 4, 13);
    const ctrlX = (startX + endX) * 0.52;
    const ctrlY = startY - rand(rng, 5, 13);
    ctx.beginPath();
    ctx.moveTo(cx + startX, cy + startY);
    ctx.bezierCurveTo(cx + ctrlX, cy + ctrlY, cx + endX + side * 9, cy + endY - 4, cx + endX, cy + endY);
    ctx.strokeStyle = rgba(skin.ink, 0.74);
    ctx.lineWidth = rand(rng, 3.2, 5.2);
    ctx.stroke();
    ctx.strokeStyle = rgba(pick(rng, ['#586b46', '#6d7e50', '#465b42']), 0.94);
    ctx.lineWidth = rand(rng, 1.6, 2.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + startX - side * 0.8, cy + startY - 1.1);
    ctx.bezierCurveTo(cx + ctrlX - side * 0.8, cy + ctrlY - 1.1, cx + endX, cy + endY - 1.6, cx + endX, cy + endY - 1.6);
    ctx.strokeStyle = rgba('#c0c68c', 0.38);
    ctx.lineWidth = 0.95;
    ctx.stroke();
  }

  for (let i = 0; i < 26; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = rand(rng, 0.58, 0.96);
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    const length = rand(rng, 6.5, 12);
    const leafAngle = rand(rng, 0, TAU);
    const tone = pick(rng, ['#b9a45f', '#8d9a51', '#6d8c4d', '#c4864d', '#5d7950']);
    leaf(ctx, px, py, length, length * rand(rng, 0.28, 0.42), leafAngle, rgba(tone, 0.84), rgba(skin.ink, 0.58), 0.85, rgba('#f1e6a5', 0.38));
  }

  for (let i = 0; i < 28; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = rand(rng, 0.68, 0.98);
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    const height = rand(rng, 4.5, 9);
    const lean = rand(rng, -3.4, 3.4);
    ctx.beginPath();
    ctx.moveTo(px, py + 1);
    ctx.quadraticCurveTo(px + lean * 0.28, py - height * 0.5, px + lean, py - height);
    ctx.strokeStyle = rgba(skin.ink, 0.46);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = rgba(pick(rng, ['#8caf70', '#a6bf7b', '#63895e', '#c3cf8b']), 0.9);
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  for (let i = 0; i < 12; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = rand(rng, 0.7, 0.96);
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    fillEllipse(ctx, px + 0.8, py + 1.2, rand(rng, 2.2, 4.2), rand(rng, 1.1, 2), rgba(skin.ink, 0.38), rand(rng, -0.3, 0.3));
    fillEllipse(ctx, px, py, rand(rng, 1.8, 3.5), rand(rng, 0.8, 1.5), rgba(pick(rng, ['#6c8270', '#82957c', '#525f58']), 0.8), rand(rng, -0.3, 0.3));
  }
  ctx.restore();

  const fernDark: FernPalette = { dark: '#1e4234', mid: '#345f43', light: '#5f8451', stem: '#3c5f41', glow: '#c6d890', ink: '#10231d' };
  const leftFernBase = ellipsePoint(cx, cy, rx * 0.82, ry * 0.7, 2.48);
  const rightFernBase = ellipsePoint(cx, cy, rx * 0.82, ry * 0.7, 0.65);
  fern(ctx, leftFernBase[0], leftFernBase[1] + 4, 43, -1.98, 0.18, 0.76, fernDark, 0.92, 0.95);
  fern(ctx, rightFernBase[0], rightFernBase[1] + 4, 40, -1.12, -0.18, 0.72, fernDark, 0.9, 0.92);
  mushroom(ctx, cx - rx * 0.78, cy + ry * 0.58 + 5, 7.2, ['#d9bd7a', '#b48e5c', '#7e6247'], ['#eee1bd', '#bca57e'], true, '#c8e999');
  mushroom(ctx, cx - rx * 0.69, cy + ry * 0.66 + 5, 4.8, ['#e0c16f', '#bd9452', '#866143'], ['#f5e8c7', '#c7af83'], true);
  mushroom(ctx, cx + rx * 0.76, cy + ry * 0.58 + 5, 6.4, ['#c9a57a', '#a77e59', '#73563f'], ['#f0e2c4', '#c3aa80'], true, '#bde6c7');

  const frontAngles = [1.02, 1.28, 1.86, 2.12];
  for (let i = 0; i < frontAngles.length; i += 1) {
    const [px, py] = ellipsePoint(cx, cy, rx - 8, ry - 3, frontAngles[i]!);
    grassTuft(ctx, px, py + 2, rand(rng, 0.5, 0.68), rng, ['#365b42', '#557b4d', '#7f9d5c'], skin.ink, 0.54);
  }
  for (let i = 0; i < 6; i += 1) {
    const px = cx + rand(rng, -rx * 0.7, rx * 0.7);
    const py = platformTopAt(p, px, thickness * rand(rng, 0.12, 0.48));
    fillEllipse(ctx, px, py, rand(rng, 6, 12), rand(rng, 1.8, 3.2), rgba(pick(rng, ['#496c49', '#395c42', '#658353']), 0.52));
  }

  softEllipseGlow(ctx, cx, cy - 0.5, rx * 0.86, ry * 0.82, '#a5dda8', 0.08);
  paintPlatformRuneRing(ctx, p, { inset: 20, insetY: 8.5, glyphs: 11, kind: 'leaf', skin, glowAlpha: 0.42 });
  paintPlatformCenterCrest(ctx, rng, p, 'forest', skin);
};

const paintCavePlatform = (ctx: C, rng: Rng, p: PlatformSpec): void => {
  const skin = PLATFORM_SKINS.cave;
  const { cx, cy, rx, ry, thickness } = p;
  paintPlatformContact(ctx, rng, p, skin, 'cave');
  paintPlatformSideBase(ctx, rng, p, skin, 'strata');
  paintPlatformTopBase(ctx, p, skin);

  ctx.save();
  ellipsePath(ctx, cx, cy, rx - 5, ry - 3.4);
  ctx.clip();
  softEllipseGlow(ctx, cx - rx * 0.28, cy - ry * 0.2, rx * 0.6, ry * 0.58, '#b6fff5', 0.22);
  softEllipseGlow(ctx, cx + rx * 0.44, cy + ry * 0.28, rx * 0.58, ry * 0.62, '#05151d', 0.34);
  softEllipseGlow(ctx, cx - rx * 0.06, cy + ry * 0.18, rx * 0.46, ry * 0.42, '#54d8d1', 0.12);

  const slabs: readonly [number, number, number, number, number][] = [
    [-0.64, -0.34, 0.26, 0.32, -0.16],
    [-0.22, -0.42, 0.3, 0.28, 0.09],
    [0.28, -0.34, 0.26, 0.34, -0.08],
    [0.67, -0.06, 0.19, 0.44, 0.24],
    [-0.68, 0.24, 0.22, 0.38, 0.2],
    [-0.24, 0.38, 0.32, 0.32, -0.11],
    [0.26, 0.34, 0.28, 0.36, 0.14],
    [0.62, 0.3, 0.2, 0.32, -0.22]
  ];
  for (let i = 0; i < slabs.length; i += 1) {
    const [fx, fy, fw, fh, rot] = slabs[i]!;
    const sx = cx + fx * rx;
    const sy = cy + fy * ry;
    const sw = fw * rx * 0.5;
    const sh = fh * ry * 0.5;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    const corners: Point[] = [
      [-sw * 0.92, -sh * 0.58],
      [-sw * 0.2, -sh],
      [sw * 0.86, -sh * 0.68],
      [sw, sh * 0.24],
      [sw * 0.44, sh * 0.94],
      [-sw * 0.68, sh * 0.8],
      [-sw, sh * 0.04]
    ];
    fillPolygon(ctx, corners, linear(ctx, -sw, -sh, sw, sh, [
      [0, i % 2 === 0 ? 'rgba(193, 221, 214, 0.28)' : 'rgba(143, 177, 178, 0.24)'],
      [0.5, 'rgba(85, 121, 130, 0.18)'],
      [1, 'rgba(14, 32, 42, 0.34)']
    ]), rgba(skin.ink, 0.46), 1.05);
    ctx.beginPath();
    ctx.moveTo(-sw * 0.78, -sh * 0.54);
    ctx.lineTo(-sw * 0.16, -sh * 0.84);
    ctx.lineTo(sw * 0.62, -sh * 0.6);
    ctx.strokeStyle = rgba('#d9fff6', 0.3);
    ctx.lineWidth = 0.95;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-sw * 0.44, sh * 0.56);
    ctx.lineTo(sw * 0.32, sh * 0.66);
    ctx.strokeStyle = rgba(skin.ink, 0.36);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < 12; i += 1) {
    let vx = cx + rand(rng, -rx * 0.86, rx * 0.86);
    let vy = cy + rand(rng, -ry * 0.74, ry * 0.58);
    const points: Point[] = [[vx, vy]];
    const segments = 4 + Math.floor(rng() * 3);
    for (let s = 0; s < segments; s += 1) {
      vx += rand(rng, -11, 11);
      vy += rand(rng, -4.4, 7.2);
      points.push([vx, vy]);
    }
    ctx.beginPath();
    points.forEach(([px, py], index) => {
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = rgba(skin.ink, 0.7);
    ctx.lineWidth = rand(rng, 1.1, 1.9);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.save();
      ctx.translate(-0.5, 0.9);
      ctx.beginPath();
      points.forEach(([px, py], index) => {
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = rgba('#7ef1e7', 0.42);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
  }

  const veinPaths: readonly Point[][] = [
    [[-rx * 0.78, cy + 4], [-rx * 0.5, cy - 7], [-rx * 0.28, cy + 5], [-rx * 0.04, cy - 2]],
    [[rx * 0.14, cy + 13], [rx * 0.36, cy + 2], [rx * 0.54, cy + 11], [rx * 0.78, cy + 1]],
    [[-rx * 0.42, cy - ry * 0.52], [-rx * 0.25, cy - ry * 0.32], [-rx * 0.12, cy - ry * 0.44]]
  ];
  for (const vein of veinPaths) {
    ctx.beginPath();
    vein.forEach(([px, py], index) => {
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = rgba('#63e8df', 0.2);
    ctx.lineWidth = 5.2;
    ctx.stroke();
    ctx.strokeStyle = rgba('#b2fff6', 0.72);
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  for (let i = 0; i < 46; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = Math.sqrt(rng()) * 0.95;
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    fillEllipse(ctx, px, py, rand(rng, 1.1, 3.6), rand(rng, 0.6, 1.5), rgba(pick(rng, ['#b9d8d2', '#6a9498', '#d7f7ed', '#23434e']), rand(rng, 0.2, 0.56)), rand(rng, -0.4, 0.4));
  }
  for (let i = 0; i < 18; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = rand(rng, 0.2, 0.9);
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    softEllipseGlow(ctx, px, py, rand(rng, 4, 11), rand(rng, 1.6, 3.6), '#8cf5ec', rand(rng, 0.18, 0.36));
    fillEllipse(ctx, px, py, rand(rng, 0.9, 1.8), rand(rng, 0.5, 0.9), rgba('#e1fff9', 0.78));
  }
  ctx.restore();

  const crystalAnchors: readonly [number, number, number, CrystalPalette][] = [
    [2.62, 0.82, 10.2, CAVE_CYAN],
    [0.46, 0.82, 9.2, CAVE_CYAN],
    [1.36, 0.9, 6.2, CAVE_CYAN],
    [1.78, 0.82, 5.4, CAVE_AMBER]
  ];
  for (const [angle, radius, size, palette] of crystalAnchors) {
    const [px, py] = ellipsePoint(cx, cy, rx * radius, ry * radius, angle);
    fillEllipse(ctx, px + 1, py + 2.4, size * 1.5, size * 0.36, rgba(skin.ink, 0.36));
    crystalCluster(ctx, px, py + 2.2, size, size > 8 ? 4 : 3, rng, palette);
  }

  const rubble: readonly [number, number, number, number, number][] = [
    [-0.94, 0.18, 8.6, 3.7, -0.1],
    [-0.74, 0.66, 6.4, 2.8, 0.14],
    [0.92, 0.16, 7.8, 3.4, 0.12],
    [0.78, 0.6, 9.4, 4.1, -0.14],
    [0.16, 0.96, 5.2, 2.2, 0.04]
  ];
  for (let i = 0; i < rubble.length; i += 1) {
    const [fx, fy, sw, sh, rot] = rubble[i]!;
    const px = cx + fx * rx;
    const py = cy + fy * ry;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    softRock(ctx, 0, 0, sw, sh, rng, i % 2 === 0 ? CAVE_ROCK_A : CAVE_ROCK_B, 0.74);
    ctx.restore();
  }

  softEllipseGlow(ctx, cx, cy - 1, rx * 0.86, ry * 0.8, '#75eee4', 0.08);
  paintPlatformRuneRing(ctx, p, { inset: 19, insetY: 8, glyphs: 10, kind: 'crystal', skin, glowAlpha: 0.58 });
  paintPlatformCenterCrest(ctx, rng, p, 'cave', skin);
};

const paintGymPlatform = (ctx: C, rng: Rng, p: PlatformSpec): void => {
  const skin = PLATFORM_SKINS.gym;
  const { cx, cy, rx, ry, thickness } = p;
  paintPlatformContact(ctx, rng, p, skin, 'gym');
  paintPlatformSideBase(ctx, rng, p, skin, 'blocks');
  paintPlatformTopBase(ctx, p, skin);

  ctx.save();
  ellipsePath(ctx, cx, cy, rx - 5, ry - 3.4);
  ctx.clip();
  softEllipseGlow(ctx, cx - rx * 0.32, cy - ry * 0.22, rx * 0.64, ry * 0.6, '#fff0bd', 0.3);
  softEllipseGlow(ctx, cx + rx * 0.42, cy + ry * 0.3, rx * 0.58, ry * 0.62, '#422b1d', 0.24);

  const rowEdges = [-0.94, -0.5, -0.05, 0.42, 0.94];
  for (let row = 0; row < rowEdges.length - 1; row += 1) {
    const y0 = rowEdges[row]! * ry;
    const y1 = rowEdges[row + 1]! * ry;
    const tileWidth = 36 + row * 6.2;
    const stagger = row % 2 === 0 ? -tileWidth * 0.55 : -tileWidth * 0.12;
    let col = 0;
    for (let tx = -rx - tileWidth + stagger; tx < rx + tileWidth; tx += tileWidth) {
      const x0 = Math.max(-rx - 8, tx + 1.5);
      const x1 = Math.min(rx + 8, tx + tileWidth - 1.5);
      if (x1 - x0 < 6) continue;
      const inset = 1.4;
      const xa = x0 + rand(rng, -0.7, 0.7);
      const xb = x1 + rand(rng, -0.7, 0.7);
      const ya = y0 + inset + rand(rng, -0.7, 0.7);
      const yb = y1 - inset + rand(rng, -0.7, 0.7);
      const lightX = (row * 17 + (col % 2) * 7) % 3;
      const fill = linear(ctx, xa, ya, xb, yb, [
        [0, lightX === 0 ? '#f4dfb2' : lightX === 1 ? '#ecd2a0' : '#e8ca94'],
        [0.48, lightX === 0 ? '#d6b482' : '#cda97a'],
        [1, '#9d7955']
      ]);
      ctx.beginPath();
      ctx.moveTo(xa + 2.4, ya);
      ctx.lineTo(xb - 2.4, ya);
      ctx.quadraticCurveTo(xb, ya, xb, ya + 2.4);
      ctx.lineTo(xb, yb - 2.4);
      ctx.quadraticCurveTo(xb, yb, xb - 2.4, yb);
      ctx.lineTo(xa + 2.4, yb);
      ctx.quadraticCurveTo(xa, yb, xa, yb - 2.4);
      ctx.lineTo(xa, ya + 2.4);
      ctx.quadraticCurveTo(xa, ya, xa + 2.4, ya);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = rgba(skin.ink, 0.56);
      ctx.lineWidth = 1.35;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xa + 3.2, ya + 1.5);
      ctx.lineTo(xb - 3.2, ya + 1.5);
      ctx.strokeStyle = rgba('#fff1c8', 0.58);
      ctx.lineWidth = 1.05;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xa + 1.4, ya + 4.2);
      ctx.lineTo(xa + 1.4, yb - 4);
      ctx.strokeStyle = rgba('#fff1cb', 0.32);
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xa + 4, yb - 1.8);
      ctx.lineTo(xb - 4, yb - 1.8);
      ctx.strokeStyle = rgba(skin.ink, 0.34);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if ((row * 7 + col * 3) % 4 === 0) {
        const sx = rand(rng, xa + 7, Math.max(xa + 8, xb - 7));
        const sy = rand(rng, ya + 4, Math.max(ya + 5, yb - 4));
        ctx.beginPath();
        ctx.moveTo(sx - 3.6, sy - 1);
        ctx.quadraticCurveTo(sx, sy - 2.8, sx + 3.8, sy + 0.6);
        ctx.strokeStyle = rgba(skin.ink, 0.24);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      col += 1;
    }
  }

  strokeEllipse(ctx, cx, cy + 1.5, rx - 10, ry - 7, rgba(skin.ink, 0.46), 4.8);
  strokeEllipse(ctx, cx, cy - 0.5, rx - 12, ry - 8, rgba('#ffe4a3', 0.44), 2);
  strokeEllipse(ctx, cx, cy + 1.2, rx - 14, ry - 9, rgba(skin.ink, 0.3), 1.4);
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, rx - 13, ry - 9, 0, Math.PI * 1.04, Math.PI * 1.72);
  ctx.strokeStyle = rgba('#fff6d4', 0.68);
  ctx.lineWidth = 1.8;
  ctx.stroke();

  for (let i = 0; i < 72; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = Math.sqrt(rng()) * 0.94;
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    fillEllipse(ctx, px, py, rand(rng, 1.1, 3.8), rand(rng, 0.5, 1.4), rgba(pick(rng, ['#fff0c5', '#8a6848', '#d5b37f']), rand(rng, 0.16, 0.42)), rand(rng, -0.3, 0.3));
  }
  ctx.restore();

  const rivetCount = 12;
  for (let i = 0; i < rivetCount; i += 1) {
    const angle = (i / rivetCount) * TAU + 0.26;
    const [px, py] = ellipsePoint(cx, cy, rx - 13, ry - 7, angle);
    fillEllipse(ctx, px + 0.7, py + 1.4, 3.4, 2.4, rgba(skin.ink, 0.5));
    fillEllipse(ctx, px, py, 3.1, 2.2, linear(ctx, px - 3, py - 2, px + 3, py + 2, [
      [0, '#fff1b6'],
      [0.45, '#dcb45e'],
      [1, '#8d652f']
    ]));
    strokeEllipse(ctx, px, py, 3.1, 2.2, rgba(skin.ink, 0.56), 0.85);
    fillEllipse(ctx, px - 1, py - 0.7, 1.15, 0.58, rgba('#fffbe3', 0.82));
  }

  const chiselMarks: readonly [number, number, number][] = [
    [-0.72, 0.56, -0.14],
    [0.7, 0.48, 0.18],
    [-0.56, -0.52, 0.12],
    [0.58, -0.44, -0.1],
    [0.08, 0.94, 0.04]
  ];
  for (const [fx, fy, rot] of chiselMarks) {
    const px = cx + fx * rx;
    const py = cy + fy * ry;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-2, -2.4);
    ctx.lineTo(6, 1.2);
    ctx.moveTo(-5, 2.8);
    ctx.lineTo(3, 3.4);
    ctx.strokeStyle = rgba(skin.ink, 0.42);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8.4, -1.2);
    ctx.lineTo(-2, -3.5);
    ctx.strokeStyle = rgba('#fff0c4', 0.42);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }

  softEllipseGlow(ctx, cx - rx * 0.18, cy - ry * 0.16, rx * 0.7, ry * 0.64, '#ffe7a7', 0.08);
  paintPlatformRuneRing(ctx, p, { inset: 18.5, insetY: 7.5, glyphs: 10, kind: 'stone', skin, glowAlpha: 0.42 });
  paintPlatformCenterCrest(ctx, rng, p, 'gym', skin);
};

const paintLabPlatform = (ctx: C, rng: Rng, p: PlatformSpec): void => {
  const skin = PLATFORM_SKINS.lab;
  const { cx, cy, rx, ry, thickness } = p;
  const s = rx / 165;
  paintPlatformContact(ctx, rng, p, skin, 'lab');
  paintPlatformSideBase(ctx, rng, p, skin, 'tiles');
  paintPlatformTopBase(ctx, p, skin);

  ctx.save();
  ellipsePath(ctx, cx, cy, rx - 5, ry - 3.4);
  ctx.clip();
  softEllipseGlow(ctx, cx - rx * 0.3, cy - ry * 0.22, rx * 0.68, ry * 0.62, '#fffbe0', 0.42);
  softEllipseGlow(ctx, cx + rx * 0.44, cy + ry * 0.3, rx * 0.58, ry * 0.64, '#527568', 0.2);

  const rowEdges = [-0.94, -0.46, 0.02, 0.48, 0.94];
  for (let row = 0; row < rowEdges.length - 1; row += 1) {
    const y0 = rowEdges[row]! * ry;
    const y1 = rowEdges[row + 1]! * ry;
    const tileWidth = 30 + row * 3.6;
    const stagger = row % 2 === 0 ? -tileWidth * 0.54 : -tileWidth * 0.1;
    let col = 0;
    for (let tx = -rx - tileWidth + stagger; tx < rx + tileWidth; tx += tileWidth) {
      const x0 = Math.max(-rx - 8, tx + 1.4);
      const x1 = Math.min(rx + 8, tx + tileWidth - 1.4);
      if (x1 - x0 < 6) continue;
      const ya = y0 + 1.8 + rand(rng, -0.55, 0.55);
      const yb = y1 - 1.8 + rand(rng, -0.55, 0.55);
      const xa = x0 + rand(rng, -0.48, 0.48);
      const xb = x1 + rand(rng, -0.48, 0.48);
      const variant = (row * 3 + col + (col % 2)) % 4;
      const topColor = variant === 0 ? '#fbf6e5' : variant === 1 ? '#eef1de' : variant === 2 ? '#e6ecda' : '#f3e8ce';
      const midColor = variant === 0 ? '#e1ddc3' : variant === 1 ? '#d5dcc8' : variant === 2 ? '#cfdbc9' : '#dfd5b8';
      const lowColor = variant === 0 ? '#aab6a2' : '#9bafa0';
      fillRoundRect(ctx, xa, ya, xb - xa, yb - ya, 2.8, linear(ctx, xa, ya, xb, yb, [
        [0, topColor],
        [0.56, midColor],
        [1, lowColor]
      ]));
      ctx.beginPath();
      ctx.moveTo(xa + 2.4, ya + 1.1);
      ctx.lineTo(xb - 2.4, ya + 1.1);
      ctx.strokeStyle = rgba('#ffffff', 0.62);
      ctx.lineWidth = 0.95;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xa + 1, ya + 2.4);
      ctx.lineTo(xa + 1, yb - 2.6);
      ctx.strokeStyle = rgba('#ffffff', 0.34);
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xa + 2.4, yb - 1.1);
      ctx.lineTo(xb - 2.4, yb - 1.1);
      ctx.strokeStyle = rgba(skin.ink, 0.34);
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.strokeStyle = rgba(skin.ink, 0.46);
      ctx.lineWidth = 0.9;
      ctx.strokeRect(xa + 0.4, ya + 0.4, xb - xa - 0.8, yb - ya - 0.8);
      col += 1;
    }
  }

  fillPolygon(ctx, [
    [cx - rx * 0.78, cy - ry * 0.86],
    [cx - rx * 0.48, cy - ry * 0.98],
    [cx + rx * 0.06, cy + ry * 0.92],
    [cx - rx * 0.25, cy + ry * 0.98]
  ], rgba('#ffffff', 0.12));
  fillPolygon(ctx, [
    [cx - rx * 0.18, cy - ry * 0.98],
    [cx - rx * 0.02, cy - ry * 0.98],
    [cx + rx * 0.44, cy + ry * 0.9],
    [cx + rx * 0.3, cy + ry * 0.9]
  ], rgba('#fffbea', 0.08));

  const leafShadows: readonly [number, number, number, number][] = [
    [-rx * 0.72, cy - ry * 0.16, 13, 4.3],
    [-rx * 0.66, cy - ry * 0.02, 10, 3.5],
    [rx * 0.76, cy + ry * 0.2, 12, 4.1],
    [rx * 0.68, cy + ry * 0.36, 9, 3.2]
  ];
  for (const [px, py, length, width] of leafShadows) {
    leaf(ctx, px, py, length * s, width * s, px < cx ? -0.52 : -2.68, rgba('#587f70', 0.2), undefined, 1, rgba('#ffffff', 0.14));
  }

  strokeEllipse(ctx, cx, cy + 1.2, rx - 10, ry - 6.8, rgba(skin.ink, 0.38), 4.4);
  strokeEllipse(ctx, cx, cy - 0.5, rx - 12.5, ry - 8, rgba('#fffef2', 0.62), 2);
  strokeEllipse(ctx, cx, cy + 1.3, rx - 15, ry - 9.4, rgba('#4d9b95', 0.46), 1.55);
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2.1, rx - 13, ry - 9, 0, Math.PI * 1.04, Math.PI * 1.72);
  ctx.strokeStyle = rgba('#ffffff', 0.82);
  ctx.lineWidth = 1.7;
  ctx.stroke();

  for (let i = 0; i < 58; i += 1) {
    const angle = rand(rng, 0, TAU);
    const radius = Math.sqrt(rng()) * 0.94;
    const px = cx + Math.cos(angle) * rx * radius;
    const py = cy + Math.sin(angle) * ry * radius;
    fillEllipse(ctx, px, py, rand(rng, 0.9, 3.1), rand(rng, 0.45, 1.2), rgba(pick(rng, ['#ffffff', '#739186', '#d8c596']), rand(rng, 0.14, 0.36)), rand(rng, -0.3, 0.3));
  }
  ctx.restore();

  const studCount = 10;
  for (let i = 0; i < studCount; i += 1) {
    const angle = (i / studCount) * TAU + 0.18;
    const [px, py] = ellipsePoint(cx, cy, rx - 12.5, ry - 6.8, angle);
    fillEllipse(ctx, px + 0.7, py + 1.3, 2.9, 2, rgba(skin.ink, 0.42));
    fillEllipse(ctx, px, py, 2.65, 1.85, linear(ctx, px - 2.5, py - 1.8, px + 2.5, py + 1.8, [
      [0, '#fff4c5'],
      [0.5, '#d1ae6d'],
      [1, '#806a45']
    ]));
    strokeEllipse(ctx, px, py, 2.65, 1.85, rgba(skin.ink, 0.5), 0.78);
    fillEllipse(ctx, px - 0.9, py - 0.6, 0.95, 0.46, rgba('#fffbe9', 0.86));
  }

  const plantBase = ellipsePoint(cx, cy, rx * 0.86, ry * 0.76, 2.74);
  fillEllipse(ctx, plantBase[0] + 1.2, plantBase[1] + 2.8, 10.5 * s, 3.4 * s, rgba(skin.ink, 0.4));
  fillRoundRect(ctx, plantBase[0] - 7.2 * s, plantBase[1] - 7 * s, 14.4 * s, 10.2 * s, 3 * s, linear(ctx, plantBase[0] - 8 * s, 0, plantBase[0] + 8 * s, 0, [
    [0, '#e8c28a'],
    [0.5, '#c89a65'],
    [1, '#8e6849']
  ]));
  fillRoundRect(ctx, plantBase[0] - 8.2 * s, plantBase[1] - 9 * s, 16.4 * s, 3.6 * s, 1.8 * s, '#e4bd82');
  ctx.strokeStyle = rgba(skin.ink, 0.62);
  ctx.lineWidth = 1.05;
  ctx.strokeRect(plantBase[0] - 7.2 * s, plantBase[1] - 7 * s, 14.4 * s, 10.2 * s);
  ctx.beginPath();
  ctx.moveTo(plantBase[0], plantBase[1] - 8 * s);
  ctx.quadraticCurveTo(plantBase[0] - 1 * s, plantBase[1] - 16 * s, plantBase[0] + 1.5 * s, plantBase[1] - 22 * s);
  ctx.strokeStyle = rgba('#365c4c', 0.9);
  ctx.lineWidth = 1.7 * s;
  ctx.stroke();
  leaf(ctx, plantBase[0] + 1 * s, plantBase[1] - 17 * s, 15 * s, 6.4 * s, -2.55, rgba('#6c9f75', 0.9), rgba(skin.ink, 0.52), 1, rgba('#e3f3cb', 0.5));
  leaf(ctx, plantBase[0] + 1 * s, plantBase[1] - 13 * s, 14 * s, 6 * s, -0.42, rgba('#83b283', 0.9), rgba(skin.ink, 0.52), 1, rgba('#e3f3cb', 0.5));
  leaf(ctx, plantBase[0] + 1.4 * s, plantBase[1] - 21 * s, 12.5 * s, 5.3 * s, -1.62, rgba('#9bc18d', 0.86), rgba(skin.ink, 0.48), 1, rgba('#f2f7d4', 0.5));

  const sprigBase = ellipsePoint(cx, cy, rx * 0.9, ry * 0.78, 0.56);
  for (let i = 0; i < 3; i += 1) {
    const angle = -0.62 - i * 0.46 + rand(rng, -0.12, 0.12);
    leaf(ctx, sprigBase[0], sprigBase[1] + 2, rand(rng, 9, 13) * s, rand(rng, 3.6, 4.9) * s, angle, rgba(pick(rng, ['#6fa27c', '#8bb78b', '#5f9276']), 0.84), rgba(skin.ink, 0.54), 0.9, rgba('#eff9d8', 0.42));
  }

  softEllipseGlow(ctx, cx - rx * 0.18, cy - ry * 0.16, rx * 0.72, ry * 0.66, '#fffbe1', 0.1);
  paintPlatformRuneRing(ctx, p, { inset: 18.5, insetY: 7.5, glyphs: 12, kind: 'sprout', skin, glowAlpha: 0.38 });
  paintPlatformCenterCrest(ctx, rng, p, 'lab', skin);
};

const paintBattlePlatforms = (ctx: C, rng: Rng, theme: BattleArenaTheme): void => {
  paintArenaFloorEmblem(ctx, rng, theme);
  const painter = theme === 'route'
    ? paintRoutePlatform
    : theme === 'forest'
      ? paintForestPlatform
      : theme === 'cave'
        ? paintCavePlatform
        : theme === 'gym'
          ? paintGymPlatform
          : paintLabPlatform;
  painter(ctx, rng, ENEMY_PLATFORM);
  painter(ctx, rng, PLAYER_PLATFORM);
};

const getGrainTile = (): HTMLCanvasElement => {
  if (grainTile) return grainTile;
  const tile = document.createElement('canvas');
  const size = 192;
  tile.width = size;
  tile.height = size;
  const tileCtx = tile.getContext('2d')!;
  const image = tileCtx.createImageData(size, size);
  const grainRng = mulberry32(9317);
  for (let i = 0; i < image.data.length; i += 4) {
    const noise = grainRng();
    const bright = noise > 0.5;
    const amount = Math.abs(noise - 0.5) * 2;
    image.data[i] = bright ? 255 : 18;
    image.data[i + 1] = bright ? 250 : 24;
    image.data[i + 2] = bright ? 236 : 22;
    image.data[i + 3] = Math.floor(amount * 25);
  }
  tileCtx.putImageData(image, 0, 0);
  for (let i = 0; i < 90; i += 1) {
    const x = rand(grainRng, 0, size);
    const y = rand(grainRng, 0, size);
    const length = rand(grainRng, 3, 15);
    const angle = rand(grainRng, -0.6, 0.6);
    tileCtx.beginPath();
    tileCtx.moveTo(x, y);
    tileCtx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    tileCtx.strokeStyle = i % 2 === 0 ? rgba('#fff8e8', 0.06) : rgba('#16221d', 0.05);
    tileCtx.lineWidth = rand(grainRng, 0.45, 0.9);
    tileCtx.stroke();
  }
  grainTile = tile;
  return tile;
};

const paintGrainAndVignette = (ctx: C, theme: BattleArenaTheme): void => {
  const pattern = ctx.createPattern(getGrainTile(), 'repeat');
  if (pattern) {
    ctx.save();
    ctx.globalAlpha = 0.56;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);
    ctx.restore();
  }

  const vignetteInk: Record<BattleArenaTheme, string> = {
    route: '#22382c',
    forest: '#0a1c19',
    cave: '#020b12',
    gym: '#2c1d14',
    lab: '#24372f'
  };
  const ink = vignetteInk[theme];
  const strength = theme === 'cave' ? 0.34 : theme === 'gym' || theme === 'lab' ? 0.2 : 0.27;
  ctx.save();
  ctx.fillStyle = radial(ctx, ART_WIDTH * 0.5, ART_HEIGHT * 0.48, 285, 820, [
    [0, rgba(ink, 0)],
    [0.56, rgba(ink, strength * 0.2)],
    [0.82, rgba(ink, strength * 0.64)],
    [1, rgba(ink, strength)]
  ]);
  ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);
  ctx.restore();
};

const ARENA_SEEDS: Record<BattleArenaTheme, number> = {
  route: 1001,
  forest: 1002,
  cave: 1003,
  gym: 1004,
  lab: 1005
};

export const arenaTextureKey = (theme: BattleArenaTheme): string => `${TEXTURE_VERSION}-${theme}`;

export const createBattleArenaCanvas = (theme: BattleArenaTheme): HTMLCanvasElement => {
  const cached = paintedArenas.get(theme);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = ART_WIDTH * ART_SCALE;
  canvas.height = ART_HEIGHT * ART_SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(ART_SCALE, 0, 0, ART_SCALE, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const rng = mulberry32(ARENA_SEEDS[theme]);
  if (theme === 'route') paintRouteArena(ctx, rng);
  else if (theme === 'forest') paintForestArena(ctx, rng);
  else if (theme === 'cave') paintCaveBackdrop(ctx, rng);
  else if (theme === 'gym') paintGymArena(ctx, rng);
  else paintLabArena(ctx, rng);
  paintBattlePlatforms(ctx, rng, theme);
  paintGrainAndVignette(ctx, theme);
  paintedArenas.set(theme, canvas);
  return canvas;
};

export const ensureBattleArenaTexture = (
  textures: Phaser.Textures.TextureManager,
  theme: BattleArenaTheme
): string => {
  const key = arenaTextureKey(theme);
  if (!textures.exists(key)) {
    textures.addCanvas(key, createBattleArenaCanvas(theme));
  }
  return key;
};
