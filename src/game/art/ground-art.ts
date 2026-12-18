import Phaser from 'phaser';
import { DUNGEON_MAP_IDS } from '../data/maps';
import type { MapId, WorldMapDefinition } from '../types';

type Ctx = CanvasRenderingContext2D;

interface Point {
  x: number;
  y: number;
}

interface EdgePoint extends Point {
  key: string;
}

interface Segment {
  a: EdgePoint;
  b: EdgePoint;
}

interface Curve {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
}

interface CurveGroup {
  color: string;
  width: number;
  alpha: number;
  curves: Curve[];
}

interface ContourSample extends Point {
  tx: number;
  ty: number;
}

interface TileCell {
  x: number;
  y: number;
  tile: string;
}

type TilePredicate = (tile: string, x: number, y: number) => boolean;

const TAU = Math.PI * 2;
const GROUND_SCALE = 2;
const CAVE_IDS = new Set<MapId>(DUNGEON_MAP_IDS);

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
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

function cellRandom(seed: number, x: number, y: number, salt: number): () => number {
  const mixed = (seed ^ Math.imul(x + 0x9e37, 0x85ebca6b) ^ Math.imul(y + 0x7f4a, 0xc2b2ae35) ^ salt) >>> 0;
  return mulberry32(mixed);
}

function latticeHash(x: number, y: number, seed: number): number {
  let hash = (Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ seed) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = latticeHash(ix, iy, seed);
  const b = latticeHash(ix + 1, iy, seed);
  const c = latticeHash(ix, iy + 1, seed);
  const d = latticeHash(ix + 1, iy + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbm(x: number, y: number, seed: number): number {
  return valueNoise(x * 0.016, y * 0.016, seed) * 0.62 + valueNoise(x * 0.041, y * 0.041, seed + 37) * 0.38;
}

function parseHex(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgba(hex: string, alpha: number): string {
  const [red, green, blue] = parseHex(hex);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length) % items.length];
}

function tileAtWorld(map: WorldMapDefinition, tileSize: number, x: number, y: number): string {
  const tx = Math.floor(x / tileSize);
  const ty = Math.floor(y / tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return '';
  return map.terrain[ty]?.[tx] ?? '';
}

function collectTiles(map: WorldMapDefinition, predicate: TilePredicate): TileCell[] {
  const tiles: TileCell[] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const tile = map.terrain[y]?.[x] ?? '';
      if (predicate(tile, x, y)) tiles.push({ x, y, tile });
    }
  }
  return tiles;
}

function hasTiles(map: WorldMapDefinition, predicate: TilePredicate): boolean {
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (predicate(map.terrain[y]?.[x] ?? '', x, y)) return true;
    }
  }
  return false;
}

function scatterJittered(
  width: number,
  height: number,
  stepX: number,
  stepY: number,
  random: () => number,
  jitter: number,
  callback: (x: number, y: number) => void
): void {
  for (let gy = 0; gy < height + stepY; gy += stepY) {
    for (let gx = 0; gx < width + stepX; gx += stepX) {
      const x = gx + (random() * 2 - 1) * stepX * jitter;
      const y = gy + (random() * 2 - 1) * stepY * jitter;
      if (x < -8 || y < -8 || x > width + 8 || y > height + 8) continue;
      callback(x, y);
    }
  }
}

function addCurve(
  groups: Map<string, CurveGroup>,
  color: string,
  width: number,
  alpha: number,
  curve: Curve
): void {
  const widthKey = width.toFixed(1);
  const alphaKey = alpha.toFixed(2);
  const key = `${color}|${widthKey}|${alphaKey}`;
  let group = groups.get(key);
  if (!group) {
    group = { color, width, alpha, curves: [] };
    groups.set(key, group);
  }
  group.curves.push(curve);
}

function flushCurves(ctx: Ctx, groups: Map<string, CurveGroup>): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  groups.forEach((group) => {
    ctx.strokeStyle = rgba(group.color, group.alpha);
    ctx.lineWidth = group.width;
    ctx.beginPath();
    group.curves.forEach((curve) => {
      ctx.moveTo(curve.x0, curve.y0);
      ctx.quadraticCurveTo(curve.cx, curve.cy, curve.x1, curve.y1);
    });
    ctx.stroke();
  });
  ctx.restore();
}

function fillSoftBlob(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, alpha: number): void {
  if (rx <= 0 || ry <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, rgba(color, alpha));
  gradient.addColorStop(0.52, rgba(color, alpha * 0.66));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function polygonArea(points: Point[]): number {
  let area = 0;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    area += current.x * next.y - next.x * current.y;
  }
  return area * 0.5;
}

function addSplineLoop(ctx: Ctx, points: Point[], tension = 1): void {
  const count = points.length;
  if (count < 3) return;
  const scale = tension / 6;
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 0; index < count; index += 1) {
    const p0 = points[(index - 1 + count) % count];
    const p1 = points[index];
    const p2 = points[(index + 1) % count];
    const p3 = points[(index + 2) % count];
    const c1x = p1.x + (p2.x - p0.x) * scale;
    const c1y = p1.y + (p2.y - p0.y) * scale;
    const c2x = p2.x - (p3.x - p1.x) * scale;
    const c2y = p2.y - (p3.y - p1.y) * scale;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
  }
  ctx.closePath();
}

function traceLoops(ctx: Ctx, loops: Point[][], tension = 1): void {
  loops.forEach((loop) => addSplineLoop(ctx, loop, tension));
}

interface RegionBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function loopBounds(loops: Point[][]): RegionBounds {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  loops.forEach((loop) => {
    loop.forEach((point) => {
      if (point.x < minX) minX = point.x;
      if (point.y < minY) minY = point.y;
      if (point.x > maxX) maxX = point.x;
      if (point.y > maxY) maxY = point.y;
    });
  });
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return { minX, minY, maxX, maxY };
}

function traceRoundedRect(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.min(radius, width * 0.5, height * 0.5);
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

function fillLoops(ctx: Ctx, loops: Point[][], fill: string | CanvasGradient, tension = 1): void {
  if (loops.length === 0) return;
  ctx.save();
  ctx.beginPath();
  traceLoops(ctx, loops, tension);
  ctx.fillStyle = fill;
  ctx.fill('evenodd');
  ctx.restore();
}

function strokeLoops(
  ctx: Ctx,
  loops: Point[][],
  color: string,
  width: number,
  alpha: number,
  tension = 1,
  dash?: number[]
): void {
  if (loops.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width;
  if (dash) {
    ctx.setLineDash(dash);
    ctx.lineDashOffset = (hashString(`${loops.length}:${width}`) % 31) * 0.1;
  }
  ctx.beginPath();
  traceLoops(ctx, loops, tension);
  ctx.stroke();
  ctx.restore();
}

function withClip(ctx: Ctx, loops: Point[][], draw: () => void, tension = 1): void {
  if (loops.length === 0) return;
  ctx.save();
  ctx.beginPath();
  traceLoops(ctx, loops, tension);
  ctx.clip('evenodd');
  draw();
  ctx.restore();
}

function buildRegionLoops(
  map: WorldMapDefinition,
  tileSize: number,
  seed: number,
  predicate: TilePredicate,
  noiseAmplitude: number,
  tension: number
): Point[][] {
  const samples = 2;
  const step = tileSize / samples;
  const nx = map.width * samples + 2;
  const ny = map.height * samples + 2;
  const raw = new Float32Array(nx * ny);
  const posX = (index: number): number => (index - 0.5) * step;
  const posY = (index: number): number => (index - 0.5) * step;
  const mapWidth = map.width * tileSize;
  const mapHeight = map.height * tileSize;

  for (let gy = 0; gy < ny; gy += 1) {
    const sampleY = posY(gy);
    const ty = Math.floor(sampleY / tileSize);
    for (let gx = 0; gx < nx; gx += 1) {
      const sampleX = posX(gx);
      if (sampleX < 0 || sampleY < 0 || sampleX >= mapWidth || sampleY >= mapHeight) {
        raw[gx + gy * nx] = 0;
        continue;
      }
      const tx = Math.floor(sampleX / tileSize);
      const tile = map.terrain[ty]?.[tx] ?? '';
      raw[gx + gy * nx] = predicate(tile, tx, ty) ? 1 : 0;
    }
  }

  const horizontal = new Float32Array(nx * ny);
  for (let gy = 0; gy < ny; gy += 1) {
    for (let gx = 0; gx < nx; gx += 1) {
      const left = raw[Math.max(0, gx - 1) + gy * nx];
      const center = raw[gx + gy * nx];
      const right = raw[Math.min(nx - 1, gx + 1) + gy * nx];
      horizontal[gx + gy * nx] = left * 0.18 + center * 0.64 + right * 0.18;
    }
  }

  const field = new Float32Array(nx * ny);
  for (let gy = 0; gy < ny; gy += 1) {
    for (let gx = 0; gx < nx; gx += 1) {
      const top = horizontal[gx + Math.max(0, gy - 1) * nx];
      const center = horizontal[gx + gy * nx];
      const bottom = horizontal[gx + Math.min(ny - 1, gy + 1) * nx];
      const blurred = top * 0.18 + center * 0.64 + bottom * 0.18;
      const wobble = (fbm(posX(gx), posY(gy), seed) - 0.5) * noiseAmplitude;
      field[gx + gy * nx] = blurred + wobble;
    }
  }

  const threshold = 0.5;
  const segments: Segment[] = [];
  const edgeCache = new Map<string, EdgePoint>();
  const horizontalEdge = (gx: number, gy: number, v0: number, v1: number): EdgePoint => {
    const key = `h:${gx},${gy}`;
    const cached = edgeCache.get(key);
    if (cached) return cached;
    const span = v1 - v0;
    const t = Math.abs(span) < 1e-6 ? 0.5 : clamp((threshold - v0) / span, 0, 1);
    const point: EdgePoint = {
      key,
      x: lerp(posX(gx), posX(gx + 1), t),
      y: posY(gy)
    };
    edgeCache.set(key, point);
    return point;
  };
  const verticalEdge = (gx: number, gy: number, v0: number, v1: number): EdgePoint => {
    const key = `v:${gx},${gy}`;
    const cached = edgeCache.get(key);
    if (cached) return cached;
    const span = v1 - v0;
    const t = Math.abs(span) < 1e-6 ? 0.5 : clamp((threshold - v0) / span, 0, 1);
    const point: EdgePoint = {
      key,
      x: posX(gx),
      y: lerp(posY(gy), posY(gy + 1), t)
    };
    edgeCache.set(key, point);
    return point;
  };

  for (let gy = 0; gy < ny - 1; gy += 1) {
    for (let gx = 0; gx < nx - 1; gx += 1) {
      const v00 = field[gx + gy * nx];
      const v10 = field[gx + 1 + gy * nx];
      const v11 = field[gx + 1 + (gy + 1) * nx];
      const v01 = field[gx + (gy + 1) * nx];
      const tl = v00 >= threshold;
      const tr = v10 >= threshold;
      const br = v11 >= threshold;
      const bl = v01 >= threshold;
      const code = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
      if (code === 0 || code === 15) continue;

      const top = (): EdgePoint => horizontalEdge(gx, gy, v00, v10);
      const right = (): EdgePoint => verticalEdge(gx + 1, gy, v10, v11);
      const bottom = (): EdgePoint => horizontalEdge(gx, gy + 1, v01, v11);
      const left = (): EdgePoint => verticalEdge(gx, gy, v00, v01);
      const push = (a: EdgePoint, b: EdgePoint): void => {
        segments.push({ a, b });
      };
      const centerInside = (v00 + v10 + v11 + v01) * 0.25 >= threshold;

      switch (code) {
        case 1:
        case 14:
          push(left(), bottom());
          break;
        case 2:
        case 13:
          push(bottom(), right());
          break;
        case 3:
        case 12:
          push(left(), right());
          break;
        case 4:
        case 11:
          push(top(), right());
          break;
        case 6:
        case 9:
          push(top(), bottom());
          break;
        case 7:
        case 8:
          push(top(), left());
          break;
        case 5:
          if (centerInside) {
            push(top(), left());
            push(bottom(), right());
          } else {
            push(top(), right());
            push(left(), bottom());
          }
          break;
        case 10:
          if (centerInside) {
            push(top(), right());
            push(left(), bottom());
          } else {
            push(top(), left());
            push(bottom(), right());
          }
          break;
        default:
          break;
      }
    }
  }

  if (segments.length === 0) return [];

  const adjacency = new Map<string, number[]>();
  segments.forEach((segment, index) => {
    const fromA = adjacency.get(segment.a.key);
    if (fromA) fromA.push(index);
    else adjacency.set(segment.a.key, [index]);
    const fromB = adjacency.get(segment.b.key);
    if (fromB) fromB.push(index);
    else adjacency.set(segment.b.key, [index]);
  });

  const visited = new Uint8Array(segments.length);
  const loops: Point[][] = [];
  const otherEnd = (segment: Segment, key: string): EdgePoint => (segment.a.key === key ? segment.b : segment.a);

  for (let startId = 0; startId < segments.length; startId += 1) {
    if (visited[startId]) continue;
    const first = segments[startId];
    const startKey = first.a.key;
    const points: Point[] = [{ x: first.a.x, y: first.a.y }];
    let currentKey = startKey;
    let currentId = startId;
    let closed = false;
    let previous: EdgePoint = first.a;

    for (let guard = 0; guard < segments.length + 4; guard += 1) {
      if (visited[currentId]) break;
      visited[currentId] = 1;
      const segment = segments[currentId];
      const next = otherEnd(segment, currentKey);
      if (next.key === startKey) {
        closed = true;
        break;
      }
      points.push({ x: next.x, y: next.y });
      const candidates = (adjacency.get(next.key) ?? []).filter((index) => !visited[index]);
      if (candidates.length === 0) break;
      let nextId = candidates[0];
      if (candidates.length > 1) {
        const inX = next.x - previous.x;
        const inY = next.y - previous.y;
        let bestDot = -Infinity;
        candidates.forEach((candidateId) => {
          const candidateEnd = otherEnd(segments[candidateId], next.key);
          const dot = (candidateEnd.x - next.x) * inX + (candidateEnd.y - next.y) * inY;
          if (dot > bestDot) {
            bestDot = dot;
            nextId = candidateId;
          }
        });
      }
      previous = next;
      currentKey = next.key;
      currentId = nextId;
    }

    if (closed && points.length >= 3 && Math.abs(polygonArea(points)) > 18) {
      loops.push(points);
    }
  }

  return loops;
}

function sampleContour(loops: Point[][], spacing: number, jitter: number, random: () => number): ContourSample[] {
  const samples: ContourSample[] = [];
  loops.forEach((loop) => {
    let carry = random() * spacing;
    for (let index = 0; index < loop.length; index += 1) {
      const a = loop[index];
      const b = loop[(index + 1) % loop.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      if (length < 1e-4) continue;
      const tx = dx / length;
      const ty = dy / length;
      let distance = carry;
      while (distance < length) {
        samples.push({
          x: lerp(a.x, b.x, distance / length),
          y: lerp(a.y, b.y, distance / length),
          tx,
          ty
        });
        distance += spacing * (1 - jitter + random() * jitter * 2);
      }
      carry = distance - length;
    }
  });
  return samples;
}

function paintRoundedBlob(
  ctx: Ctx,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  rotation: number,
  random: () => number,
  fill: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1
): void {
  const points: Point[] = [];
  const count = 7;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * TAU;
    const wobble = 0.8 + random() * 0.32;
    const localX = Math.cos(angle) * radiusX * wobble;
    const localY = Math.sin(angle) * radiusY * wobble;
    points.push({
      x: x + localX * Math.cos(rotation) - localY * Math.sin(rotation),
      y: y + localX * Math.sin(rotation) + localY * Math.cos(rotation)
    });
  }
  ctx.save();
  ctx.beginPath();
  addSplineLoop(ctx, points, 0.9);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawGrassTuft(
  ctx: Ctx,
  x: number,
  y: number,
  count: number,
  height: number,
  random: () => number,
  colors: string[],
  alpha: number,
  width = 1.2
): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let index = 0; index < count; index += 1) {
    const offset = (random() - 0.5) * count * 2.1;
    const bladeHeight = height * (0.62 + random() * 0.62);
    const lean = (random() - 0.44) * height * 0.55;
    ctx.strokeStyle = rgba(pick(colors, random), alpha * (0.72 + random() * 0.35));
    ctx.lineWidth = width * (0.78 + random() * 0.45);
    ctx.beginPath();
    ctx.moveTo(x + offset, y);
    ctx.quadraticCurveTo(x + offset + lean * 0.32, y - bladeHeight * 0.58, x + offset + lean, y - bladeHeight);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTinyFlower(ctx: Ctx, x: number, y: number, size: number, petal: string, center: string, random: () => number): void {
  const petals = 5;
  const rotation = random() * TAU;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = rgba(petal, 0.94);
  for (let index = 0; index < petals; index += 1) {
    const angle = (index / petals) * TAU;
    ctx.beginPath();
    ctx.ellipse(Math.cos(angle) * size * 0.54, Math.sin(angle) * size * 0.54, size * 0.52, size * 0.34, angle, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = rgba(center, 1);
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.7, size * 0.3), 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 252, 232, 0.45)';
  ctx.beginPath();
  ctx.arc(-size * 0.26, -size * 0.28, Math.max(0.4, size * 0.14), 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawLeafyFlower(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  petal: string,
  center: string,
  random: () => number
): void {
  const stemHeight = size * (0.9 + random() * 0.6);
  const baseX = x + (random() - 0.5) * size * 0.9;
  const baseY = y + stemHeight;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(78, 124, 91, 0.54)';
  ctx.lineWidth = Math.max(0.65, size * 0.22);
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo(x + (baseX - x) * 0.4, y + stemHeight * 0.46, x, y);
  ctx.stroke();
  ctx.fillStyle = 'rgba(92, 141, 102, 0.54)';
  ctx.beginPath();
  ctx.ellipse(baseX - size * 0.44, baseY - stemHeight * 0.38, size * 0.6, size * 0.27, -0.55, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(baseX + size * 0.5, baseY - stemHeight * 0.32, size * 0.55, size * 0.25, 0.62, 0, TAU);
  ctx.fill();
  ctx.restore();
  drawTinyFlower(ctx, x, y, size, petal, center, random);
}

function drawMeadowFlower(
  ctx: Ctx,
  x: number,
  y: number,
  random: () => number,
  seed: number
): void {
  const petalSets = [
    ['#fff0d0', '#f2c165'],
    ['#f39f9b', '#ffe29a'],
    ['#f4d074', '#e0a14b'],
    ['#c8b2e4', '#fff0c8'],
    ['#93b7e2', '#fff4d8'],
    ['#f6bbb0', '#e9ab61'],
    ['#f8e8c8', '#e7b65e']
  ] as const;
  const tone = fbm(x * 0.018, y * 0.018, seed + 71);
  const baseIndex = Math.floor(tone * 3.2 + random() * 2.2) % petalSets.length;
  const palette = petalSets[baseIndex];
  const size = 1.8 + random() * 1.6;
  if (random() < 0.45) {
    drawLeafyFlower(ctx, x, y, size, palette[0], palette[1], random);
  } else {
    drawTinyFlower(ctx, x, y, size, palette[0], palette[1], random);
  }
}

function paintGrassBase(
  ctx: Ctx,
  width: number,
  height: number,
  seed: number
): void {
  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, '#cadb99');
  base.addColorStop(0.36, '#b7d38e');
  base.addColorStop(0.7, '#9ec78b');
  base.addColorStop(1, '#86b48f');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  fillSoftBlob(ctx, width * 0.14, height * 0.1, width * 0.76, height * 0.68, '#fff0b5', 0.28);
  fillSoftBlob(ctx, width * 0.92, height * 0.94, width * 0.62, height * 0.72, '#58899a', 0.12);
  fillSoftBlob(ctx, width * 0.54, height * 0.42, width * 0.45, height * 0.42, '#dfe3a2', 0.14);

  const random = mulberry32(seed ^ 0x632be5ab);
  const washColors = ['#e6e5a6', '#8ec08d', '#75ad92', '#d5d99c', '#a8ce90', '#6fa28e'];
  for (let index = 0; index < 18; index += 1) {
    const x = random() * width;
    const y = random() * height;
    fillSoftBlob(ctx, x, y, 68 + random() * 190, 46 + random() * 120, pick(washColors, random), 0.08 + random() * 0.085);
  }
  for (let index = 0; index < 6; index += 1) {
    const x = random() * width;
    const y = random() * height;
    fillSoftBlob(ctx, x, y, 130 + random() * 180, 55 + random() * 80, '#557f90', 0.055);
  }

  const grainColors = ['#e4e9a8', '#a9ce8e', '#7ca986', '#f1e8b2'];
  grainColors.forEach((color, colorIndex) => {
    ctx.fillStyle = rgba(color, 0.16);
    const colorRandom = mulberry32((seed + colorIndex * 977) >>> 0);
    for (let index = 0; index < 260; index += 1) {
      const x = colorRandom() * width;
      const y = colorRandom() * height;
      const size = 0.65 + colorRandom() * 0.9;
      ctx.fillRect(x, y, size, size * (0.8 + colorRandom() * 0.9));
    }
  });

  const curves = new Map<string, CurveGroup>();
  const strokePalette = [
    { color: '#f0efb8', alpha: 0.22, width: 0.85 },
    { color: '#c1d69d', alpha: 0.24, width: 0.9 },
    { color: '#84ae82', alpha: 0.22, width: 1.0 },
    { color: '#6d987c', alpha: 0.18, width: 1.15 }
  ];
  const strokeRandom = mulberry32(seed ^ 0x8d31f043);
  scatterJittered(width, height, 20, 16, strokeRandom, 0.46, (x, y) => {
    const density = 0.26 + fbm(x * 0.012, y * 0.012, seed + 19) * 0.42;
    if (strokeRandom() > density) return;
    const strokes = 1 + (strokeRandom() < 0.28 ? 1 : 0);
    for (let index = 0; index < strokes; index += 1) {
      const style = strokePalette[Math.floor(strokeRandom() * strokePalette.length)];
      const length = 2.6 + strokeRandom() * 3.8;
      const lean = (strokeRandom() - 0.45) * 3.6;
      const ox = x + (strokeRandom() - 0.5) * 6;
      const oy = y + (strokeRandom() - 0.5) * 5;
      addCurve(curves, style.color, style.width, style.alpha, {
        x0: ox,
        y0: oy,
        cx: ox + lean * 0.35,
        cy: oy - length * 0.55,
        x1: ox + lean,
        y1: oy - length
      });
    }
  });
  flushCurves(ctx, curves);

  const cloverRandom = mulberry32(seed ^ 0x37ef82c1);
  scatterJittered(width, height, 68, 58, cloverRandom, 0.44, (x, y) => {
    if (cloverRandom() > 0.42 + fbm(x * 0.02, y * 0.02, seed + 11) * 0.3) return;
    const radius = 1.5 + cloverRandom() * 1.5;
    ctx.save();
    ctx.fillStyle = rgba('#7faf7c', 0.4);
    for (let index = 0; index < 3; index += 1) {
      const angle = (index / 3) * TAU + cloverRandom() * 0.3;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(angle) * radius * 0.72, y + Math.sin(angle) * radius * 0.72, radius * 0.8, radius * 0.58, angle, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = rgba('#dce9ae', 0.28);
    ctx.beginPath();
    ctx.arc(x - radius * 0.28, y - radius * 0.34, radius * 0.34, 0, TAU);
    ctx.fill();
    ctx.restore();
  });

  const flowerRandom = mulberry32(seed ^ 0x1b9e4f25);
  const fieldFlowers = [
    ['#fff2d9', '#e9b95e'],
    ['#f8d47b', '#dd9a4b'],
    ['#f5b6b0', '#fbe0a1'],
    ['#cbb7e3', '#fff0cd']
  ] as const;
  scatterJittered(width, height, 94, 80, flowerRandom, 0.45, (x, y) => {
    if (flowerRandom() > 0.2 + fbm(x * 0.014, y * 0.014, seed + 117) * 0.32) return;
    const palette = pick(fieldFlowers, flowerRandom);
    drawTinyFlower(ctx, x, y, 1.3 + flowerRandom() * 1.2, palette[0], palette[1], flowerRandom);
  });
}

function paintForestFloor(
  ctx: Ctx,
  map: WorldMapDefinition,
  width: number,
  height: number,
  tileSize: number,
  seed: number,
  loops: Point[][]
): void {
  if (loops.length === 0) return;
  strokeLoops(ctx, loops, '#527b66', 12, 0.34);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#709b7c');
  gradient.addColorStop(0.55, '#5b896f');
  gradient.addColorStop(1, '#477465');
  fillLoops(ctx, loops, gradient);

  const tiles = collectTiles(map, (tile) => tile === 'T' || tile === '#');
  const random = mulberry32(seed ^ 0x5fd24e91);
  withClip(ctx, loops, () => {
    tiles.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x71);
      const count = 1 + (cellRng() < 0.55 ? 1 : 0);
      for (let index = 0; index < count; index += 1) {
        const x = (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 1.3;
        const y = (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 1.25;
        const radius = 38 + cellRng() * 64;
        const light = cellRng() < 0.45;
        fillSoftBlob(ctx, x, y, radius * 1.25, radius, light ? '#b3d09a' : '#315e5a', light ? 0.12 : 0.17);
      }
    });
    const curves = new Map<string, CurveGroup>();
    scatterJittered(width, height, 15, 13, random, 0.46, (x, y) => {
      const tile = tileAtWorld(map, tileSize, x, y);
      if (tile !== 'T' && tile !== '#') return;
      if (random() > 0.48) return;
      const length = 2.4 + random() * 4.2;
      const lean = (random() - 0.42) * 4.4;
      addCurve(curves, random() < 0.55 ? '#c3d196' : '#315f55', 1.05, 0.2, {
        x0: x,
        y0: y,
        cx: x + lean * 0.4,
        cy: y - length * 0.44,
        x1: x + lean,
        y1: y - length
      });
    });
    flushCurves(ctx, curves);
    const litterColors = ['#d5bd82', '#9eb07d', '#e1cfa0', '#385f58'];
    for (let pass = 0; pass < 4; pass += 1) {
      ctx.fillStyle = rgba(litterColors[pass], 0.19);
      for (let index = 0; index < 135; index += 1) {
        const x = random() * width;
        const y = random() * height;
        const tile = tileAtWorld(map, tileSize, x, y);
        if (tile !== 'T' && tile !== '#') continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(random() * TAU);
        ctx.beginPath();
        ctx.ellipse(0, 0, 1.7 + random() * 1.8, 0.7 + random() * 0.8, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  });
  strokeLoops(ctx, loops, '#b1c992', 1.5, 0.17);
}

function paintFlowerMeadows(
  ctx: Ctx,
  map: WorldMapDefinition,
  width: number,
  height: number,
  tileSize: number,
  seed: number,
  loops: Point[][]
): void {
  if (loops.length === 0) return;
  strokeLoops(ctx, loops, '#6f9e7a', 8, 0.27);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#b4d29b');
  gradient.addColorStop(0.52, '#9dc68d');
  gradient.addColorStop(1, '#88b887');
  fillLoops(ctx, loops, gradient);

  const tiles = collectTiles(map, (tile) => tile === 'f');
  const random = mulberry32(seed ^ 0x4fbe72a9);
  withClip(ctx, loops, () => {
    tiles.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x2b);
      fillSoftBlob(
        ctx,
        (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize,
        (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize,
        tileSize * (1.2 + cellRng() * 0.8),
        tileSize * (0.9 + cellRng() * 0.6),
        cellRng() < 0.48 ? '#e7e3a0' : '#6fa383',
        0.15
      );
    });

    const curves = new Map<string, CurveGroup>();
    scatterJittered(width, height, 13, 11, random, 0.46, (x, y) => {
      const tile = tileAtWorld(map, tileSize, x, y);
      if (tile !== 'f') return;
      if (random() > 0.44) return;
      const length = 3.6 + random() * 5.2;
      const lean = (random() - 0.4) * 4.5;
      addCurve(curves, random() < 0.45 ? '#d6e3a1' : '#69977e', 1.0, 0.21, {
        x0: x,
        y0: y,
        cx: x + lean * 0.34,
        cy: y - length * 0.56,
        x1: x + lean,
        y1: y - length
      });
    });
    flushCurves(ctx, curves);

    tiles.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x9f);
      const count = 11 + Math.floor(cellRng() * 8);
      for (let index = 0; index < count; index += 1) {
        const x = cell.x * tileSize - 5 + cellRng() * (tileSize + 10);
        const y = cell.y * tileSize - 5 + cellRng() * (tileSize + 10);
        drawMeadowFlower(ctx, x, y, cellRng, seed);
      }
    });
  });

  const edgeRandom = mulberry32(seed ^ 0x990ce3d1);
  const edgePts = sampleContour(loops, 14, 0.42, edgeRandom);
  edgePts.forEach((point) => {
    if (edgeRandom() < 0.5) {
      drawGrassTuft(ctx, point.x + (edgeRandom() - 0.5) * 3, point.y + (edgeRandom() - 0.5) * 3, 2, 5.5 + edgeRandom() * 4, edgeRandom, ['#709c7d', '#91b887', '#b7ce96'], 0.65, 1.05);
    }
    if (edgeRandom() < 0.18) {
      drawMeadowFlower(ctx, point.x + (edgeRandom() - 0.5) * 4, point.y + (edgeRandom() - 0.5) * 4, edgeRandom, seed + 9);
    }
  });
  strokeLoops(ctx, loops, '#d7e3a9', 1.2, 0.2);
}

function paintHighGrass(
  ctx: Ctx,
  map: WorldMapDefinition,
  width: number,
  height: number,
  tileSize: number,
  seed: number,
  loops: Point[][]
): void {
  if (loops.length === 0) return;
  strokeLoops(ctx, loops, '#7ca683', 14, 0.24);
  strokeLoops(ctx, loops, '#5f8f7b', 5, 0.14);
  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, '#8ebc89');
  base.addColorStop(0.5, '#7faf88');
  base.addColorStop(1, '#6b9f85');
  fillLoops(ctx, loops, base);

  const random = mulberry32(seed ^ 0x3a9d61c7);
  withClip(ctx, loops, () => {
    const tiles = collectTiles(map, (tile) => tile === 'G');
    tiles.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x11);
      const light = cellRng() < 0.48;
      fillSoftBlob(
        ctx,
        (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 1.15,
        (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 1.1,
        tileSize * (0.72 + cellRng() * 0.82),
        tileSize * (0.54 + cellRng() * 0.6),
        light ? '#b6d49b' : '#5d8f7f',
        0.1 + cellRng() * 0.08
      );
    });

    const shadowCurves = new Map<string, CurveGroup>();
    const shadowRandom = mulberry32(seed ^ 0x6f2a90d3);
    scatterJittered(width, height, 17, 13, shadowRandom, 0.48, (x, y) => {
      if (shadowRandom() > 0.32 + fbm(x * 0.021, y * 0.021, seed + 301) * 0.4) return;
      const count = 1 + (shadowRandom() < 0.4 ? 1 : 0);
      for (let index = 0; index < count; index += 1) {
        const bx = x + (shadowRandom() - 0.5) * 8;
        const by = y + (shadowRandom() - 0.5) * 6;
        const bladeHeight = 6 + shadowRandom() * 6;
        const lean = (shadowRandom() - 0.42) * 5.4;
        addCurve(shadowCurves, shadowRandom() < 0.5 ? '#5b8e7b' : '#6c9c80', 1.65, 0.32, {
          x0: bx,
          y0: by + 1,
          cx: bx + lean * 0.35,
          cy: by - bladeHeight * 0.56,
          x1: bx + lean,
          y1: by - bladeHeight
        });
      }
    });
    flushCurves(ctx, shadowCurves);

    const midCurves = new Map<string, CurveGroup>();
    const midRandom = mulberry32(seed ^ 0x1fa83c67);
    const midColors = ['#76a883', '#82b489', '#6f9f82', '#8ebb8c'];
    scatterJittered(width, height, 13, 10, midRandom, 0.48, (x, y) => {
      if (midRandom() > 0.42 + fbm(x * 0.016, y * 0.016, seed + 411) * 0.38) return;
      const count = 1 + (midRandom() < 0.55 ? 1 : 0);
      for (let index = 0; index < count; index += 1) {
        const bx = x + (midRandom() - 0.5) * 9;
        const by = y + (midRandom() - 0.5) * 7;
        const bladeHeight = 7 + midRandom() * 8;
        const lean = (midRandom() - 0.42) * 6;
        addCurve(midCurves, pick(midColors, midRandom), 1.25, 0.56, {
          x0: bx,
          y0: by + 1.5,
          cx: bx + lean * 0.28,
          cy: by - bladeHeight * 0.58,
          x1: bx + lean,
          y1: by - bladeHeight
        });
      }
    });
    flushCurves(ctx, midCurves);

    const tipCurves = new Map<string, CurveGroup>();
    const tipRandom = mulberry32(seed ^ 0x52bd07e9);
    const tipColors = ['#a9cf99', '#c3dba4', '#d7d6a0', '#9ec593'];
    scatterJittered(width, height, 19, 15, tipRandom, 0.47, (x, y) => {
      if (tipRandom() > 0.26 + fbm(x * 0.019, y * 0.019, seed + 433) * 0.34) return;
      const bx = x + (tipRandom() - 0.5) * 10;
      const by = y + (tipRandom() - 0.5) * 8;
      const bladeHeight = 5 + tipRandom() * 6.5;
      const lean = (tipRandom() - 0.38) * 5.6;
      addCurve(tipCurves, pick(tipColors, tipRandom), 0.95, 0.58, {
        x0: bx,
        y0: by + 1,
        cx: bx + lean * 0.3,
        cy: by - bladeHeight * 0.58,
        x1: bx + lean,
        y1: by - bladeHeight
      });
    });
    flushCurves(ctx, tipCurves);

    const accentRandom = mulberry32(seed ^ 0x4c9b22e5);
    scatterJittered(width, height, 42, 35, accentRandom, 0.48, (x, y) => {
      const patch = fbm(x * 0.02, y * 0.02, seed + 517);
      if (accentRandom() > 0.1 + patch * 0.34) return;
      const count = 1 + (accentRandom() < 0.32 ? 1 : 0);
      for (let index = 0; index < count; index += 1) {
        const bx = x + (accentRandom() - 0.5) * 12;
        const by = y + (accentRandom() - 0.5) * 10;
        const stalk = 11 + accentRandom() * 8;
        const lean = (accentRandom() - 0.35) * 6;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(103, 144, 108, 0.62)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(bx, by + 2);
        ctx.quadraticCurveTo(bx + lean * 0.3, by - stalk * 0.55, bx + lean, by - stalk);
        ctx.stroke();
        if (accentRandom() < 0.45) {
          const angle = Math.atan2(lean, stalk);
          ctx.fillStyle = 'rgba(224, 204, 147, 0.82)';
          ctx.beginPath();
          ctx.ellipse(bx + lean, by - stalk - 1.2, 1.5, 3.6, angle, 0, TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 246, 214, 0.45)';
          ctx.beginPath();
          ctx.ellipse(bx + lean - 0.4, by - stalk - 2, 0.6, 1.6, angle, 0, TAU);
          ctx.fill();
        } else {
          drawTinyFlower(
            ctx,
            bx + lean,
            by - stalk,
            1.6 + accentRandom() * 0.8,
            accentRandom() < 0.55 ? '#c7b5e8' : '#f7e6bd',
            '#ffe8a0',
            accentRandom
          );
        }
        ctx.restore();
      }
    });
  });

  const edgeRandom = mulberry32(seed ^ 0x8e55c7a1);
  const edgePoints = sampleContour(loops, 7.5, 0.45, edgeRandom);
  edgePoints.forEach((point) => {
    if (edgeRandom() > 0.72) return;
    drawGrassTuft(
      ctx,
      point.x + (edgeRandom() - 0.5) * 4,
      point.y + (edgeRandom() - 0.5) * 4,
      2 + (edgeRandom() < 0.25 ? 1 : 0),
      5.5 + edgeRandom() * 4.5,
      edgeRandom,
      ['#76a680', '#8cb98a', '#a9cc96', '#d1d9a2'],
      0.72,
      1.15
    );
  });
  strokeLoops(ctx, loops, '#c7dc9f', 1.3, 0.18);
}

function paintCourtyards(
  ctx: Ctx,
  map: WorldMapDefinition,
  width: number,
  height: number,
  tileSize: number,
  seed: number
): void {
  const loops = buildRegionLoops(
    map,
    tileSize,
    seed ^ 0x4b75696c,
    (tile) => tile === 'B' || tile === 'D',
    0.22,
    0.85
  );
  if (loops.length === 0) return;

  strokeLoops(ctx, loops, '#99c486', 30, 0.22);
  strokeLoops(ctx, loops, '#d3d19c', 18, 0.34);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#ecdfba');
  gradient.addColorStop(0.55, '#e3d5ad');
  gradient.addColorStop(1, '#d5c79f');
  fillLoops(ctx, loops, gradient);

  const random = mulberry32(seed ^ 0x2fb1a7c3);
  withClip(ctx, loops, () => {
    const tiles = collectTiles(map, (tile) => tile === 'B' || tile === 'D');
    tiles.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x27);
      if (cellRng() > 0.55) return;
      fillSoftBlob(
        ctx,
        (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.8,
        (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.8,
        tileSize * (0.72 + cellRng() * 0.7),
        tileSize * (0.54 + cellRng() * 0.5),
        cellRng() < 0.5 ? '#fff0c4' : '#c9b488',
        0.13
      );
    });
    tiles.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x83);
      const slabs = 1 + Math.floor(cellRng() * 2);
      for (let index = 0; index < slabs; index += 1) {
        const cx = (cell.x + 0.12 + cellRng() * 0.76) * tileSize;
        const cy = (cell.y + 0.14 + cellRng() * 0.72) * tileSize;
        const rx = 8 + cellRng() * 8;
        const ry = 5 + cellRng() * 5;
        const rotation = (cellRng() - 0.5) * 0.9;
        paintRoundedBlob(ctx, cx + 1.8, cy + 2.2, rx, ry, rotation, cellRng, 'rgba(128, 104, 72, 0.15)');
        paintRoundedBlob(
          ctx,
          cx,
          cy,
          rx,
          ry,
          rotation,
          cellRng,
          pick(['#e4d8b8', '#d9ccaa', '#eee3c5', '#cfc2a0'], cellRng),
          'rgba(255, 247, 224, 0.4)',
          1
        );
      }
    });
    strokeLoops(ctx, loops, '#b9a680', 10, 0.14, 0.85);
    strokeLoops(ctx, loops, '#fff3d2', 2.4, 0.34, 0.85);
  });

  const edgeRandom = mulberry32(seed ^ 0x7bc413a5);
  const edgePoints = sampleContour(loops, 11, 0.44, edgeRandom);
  edgePoints.forEach((point) => {
    if (edgeRandom() < 0.5) {
      drawGrassTuft(
        ctx,
        point.x + (edgeRandom() - 0.5) * 3,
        point.y + (edgeRandom() - 0.5) * 3,
        2,
        4.5 + edgeRandom() * 3.5,
        edgeRandom,
        ['#83ab81', '#9bbd8b', '#c2d39a'],
        0.58,
        1
      );
    }
  });
}

function paintPaths(
  ctx: Ctx,
  map: WorldMapDefinition,
  width: number,
  height: number,
  tileSize: number,
  seed: number
): void {
  const loops = buildRegionLoops(
    map,
    tileSize,
    seed ^ 0x50a7bc3d,
    (tile) => tile === 'p' || tile === 'D',
    0.42,
    1
  );
  if (loops.length === 0) return;
  const bounds = loopBounds(loops);

  strokeLoops(ctx, loops, '#98c386', 16, 0.28);
  strokeLoops(ctx, loops, '#ccd39d', 9, 0.32);
  strokeLoops(ctx, loops, '#ead9ae', 4, 0.4);

  const gradient = ctx.createLinearGradient(bounds.minX, bounds.minY, bounds.maxX, bounds.maxY);
  gradient.addColorStop(0, '#f6e7c1');
  gradient.addColorStop(0.46, '#edd8ab');
  gradient.addColorStop(1, '#e2c896');
  fillLoops(ctx, loops, gradient);

  const random = mulberry32(seed ^ 0x67d8ef11);
  withClip(ctx, loops, () => {
    const tiles = collectTiles(map, (tile) => tile === 'p' || tile === 'D');
    tiles.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x3c);
      if (cellRng() > 0.58) return;
      fillSoftBlob(
        ctx,
        (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize,
        (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize,
        tileSize * (0.85 + cellRng() * 0.75),
        tileSize * (0.55 + cellRng() * 0.5),
        cellRng() < 0.5 ? '#fff2c8' : '#ceb386',
        0.11 + cellRng() * 0.05
      );
    });

    const grainPalette = ['#c3a87b', '#f9edcd', '#d8be90', '#b69d75'];
    grainPalette.forEach((color, colorIndex) => {
      const grainRandom = mulberry32((seed + colorIndex * 811 + 97) >>> 0);
      ctx.fillStyle = rgba(color, 0.14);
      for (let index = 0; index < 420; index += 1) {
        const x = bounds.minX + grainRandom() * (bounds.maxX - bounds.minX);
        const y = bounds.minY + grainRandom() * (bounds.maxY - bounds.minY);
        const size = 0.7 + grainRandom() * 1.2;
        ctx.beginPath();
        ctx.ellipse(x, y, size, size * (0.55 + grainRandom() * 0.5), grainRandom() * TAU, 0, TAU);
        ctx.fill();
      }
    });

    strokeLoops(ctx, loops, '#b19b72', 10, 0.15);
    strokeLoops(ctx, loops, '#fff5d8', 2.6, 0.34);

    tiles.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x64);
      if (cellRng() > 0.22) return;
      const horizontal = tileAtWorld(map, tileSize, (cell.x + 0.5) * tileSize - tileSize, (cell.y + 0.5) * tileSize) === 'p'
        || tileAtWorld(map, tileSize, (cell.x + 0.5) * tileSize + tileSize, (cell.y + 0.5) * tileSize) === 'p';
      const cx = (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.45;
      const cy = (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.45;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(horizontal ? (cellRng() - 0.5) * 0.12 : Math.PI / 2 + (cellRng() - 0.5) * 0.12);
      const warm = cellRng() < 0.52;
      for (let ring = 3; ring >= 1; ring -= 1) {
        ctx.fillStyle = warm ? 'rgba(255, 243, 206, 0.13)' : 'rgba(177, 148, 108, 0.1)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 9 + ring * 7, 2.4 + ring * 2, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    });

    const stonePalette = ['#e5d6b4', '#dbc9a4', '#f0e4c6', '#cdbc99', '#e1d2b1'];
    const stoneRandom = mulberry32(seed ^ 0x2a64d715);
    scatterJittered(width, height, 46, 38, stoneRandom, 0.47, (x, y) => {
      if (stoneRandom() > 0.22 + fbm(x * 0.022, y * 0.022, seed + 613) * 0.42) return;
      const count = 1 + (stoneRandom() < 0.38 ? 1 : 0);
      for (let index = 0; index < count; index += 1) {
        const cx = x + (stoneRandom() - 0.5) * 16;
        const cy = y + (stoneRandom() - 0.5) * 13;
        const rx = 2.4 + stoneRandom() * 4.8;
        const ry = rx * (0.52 + stoneRandom() * 0.32);
        const rotation = (stoneRandom() - 0.5) * 1.2;
        ctx.fillStyle = 'rgba(117, 94, 68, 0.18)';
        ctx.beginPath();
        ctx.ellipse(cx + 1.5, cy + 1.8, rx, ry, rotation, 0, TAU);
        ctx.fill();
        paintRoundedBlob(ctx, cx, cy, rx, ry, rotation, stoneRandom, pick(stonePalette, stoneRandom));
        ctx.fillStyle = 'rgba(255, 250, 232, 0.44)';
        ctx.beginPath();
        ctx.ellipse(cx - rx * 0.26, cy - ry * 0.3, rx * 0.42, ry * 0.32, rotation, 0, TAU);
        ctx.fill();
      }
    });

    const flagRandom = mulberry32(seed ^ 0x7e91b335);
    scatterJittered(width, height, 63, 55, flagRandom, 0.46, (x, y) => {
      const patch = fbm(x * 0.018, y * 0.018, seed + 677);
      if (flagRandom() > 0.16 + patch * 0.25) return;
      const rx = 10 + flagRandom() * 8;
      const ry = 6.5 + flagRandom() * 4.5;
      const rotation = (flagRandom() - 0.5) * 0.75;
      paintRoundedBlob(ctx, x + 2.2, y + 2.8, rx, ry, rotation, flagRandom, 'rgba(120, 98, 70, 0.17)');
      paintRoundedBlob(
        ctx,
        x,
        y,
        rx,
        ry,
        rotation,
        flagRandom,
        pick(['#e1d3b0', '#e9dcc0', '#d6c7a3', '#ecdfc1'], flagRandom),
        'rgba(255, 248, 228, 0.34)',
        1
      );
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.strokeStyle = 'rgba(255, 247, 224, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(-1.4, -1.4, rx * 0.62, ry * 0.48, 0, Math.PI * 1.04, Math.PI * 1.72);
      ctx.stroke();
      ctx.restore();
    });
  });

  const edgeRandom = mulberry32(seed ^ 0x4f92c1ad);
  const edgePoints = sampleContour(loops, 10.5, 0.46, edgeRandom);
  edgePoints.forEach((point) => {
    const normalX = -point.ty;
    const normalY = point.tx;
    if (edgeRandom() < 0.6) {
      const side = edgeRandom() < 0.5 ? -1 : 1;
      drawGrassTuft(
        ctx,
        point.x + normalX * side * (2 + edgeRandom() * 3),
        point.y + normalY * side * (2 + edgeRandom() * 3),
        2 + (edgeRandom() < 0.22 ? 1 : 0),
        4.2 + edgeRandom() * 4.2,
        edgeRandom,
        ['#7fa37e', '#95b889', '#bfd09a', '#e0d7a2'],
        0.66,
        1
      );
    }
    if (edgeRandom() < 0.12) {
      const side = edgeRandom() < 0.5 ? -1 : 1;
      drawMeadowFlower(
        ctx,
        point.x + normalX * side * (4 + edgeRandom() * 3),
        point.y + normalY * side * (4 + edgeRandom() * 3),
        edgeRandom,
        seed + 37
      );
    }
    if (edgeRandom() < 0.34) {
      const side = edgeRandom() < 0.5 ? -1 : 1;
      const px = point.x + normalX * side * (1.4 + edgeRandom() * 2.4);
      const py = point.y + normalY * side * (1.4 + edgeRandom() * 2.4);
      const rx = 1.8 + edgeRandom() * 2.4;
      ctx.fillStyle = 'rgba(117, 94, 68, 0.2)';
      ctx.beginPath();
      ctx.ellipse(px + 1, py + 1.2, rx, rx * 0.62, edgeRandom() * TAU, 0, TAU);
      ctx.fill();
      ctx.fillStyle = pick(['#ddcfae', '#e8dabb', '#cbbd9c'], edgeRandom);
      ctx.beginPath();
      ctx.ellipse(px, py, rx, rx * 0.62, edgeRandom() * TAU, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 249, 232, 0.48)';
      ctx.beginPath();
      ctx.ellipse(px - rx * 0.25, py - rx * 0.2, rx * 0.38, rx * 0.24, 0, 0, TAU);
      ctx.fill();
    }
  });
  strokeLoops(ctx, loops, '#d6c193', 1.2, 0.26);
}

function paintWater(
  ctx: Ctx,
  map: WorldMapDefinition,
  tileSize: number,
  seed: number
): void {
  const loops = buildRegionLoops(
    map,
    tileSize,
    seed ^ 0x2f8be13d,
    (tile) => tile === 'w',
    0.35,
    1
  );
  if (loops.length === 0) return;
  const bounds = loopBounds(loops);
  const tiles = collectTiles(map, (tile) => tile === 'w');
  const pondWidth = bounds.maxX - bounds.minX;
  const pondHeight = bounds.maxY - bounds.minY;

  strokeLoops(ctx, loops, '#b3ca8d', 28, 0.24);
  strokeLoops(ctx, loops, '#eadcb4', 19, 0.6);
  strokeLoops(ctx, loops, '#d3c097', 11, 0.36);

  ctx.save();
  ctx.translate(4, 5);
  fillLoops(ctx, loops, 'rgba(68, 100, 102, 0.17)');
  ctx.restore();

  const waterGradient = ctx.createLinearGradient(bounds.minX, bounds.minY, bounds.maxX, bounds.maxY);
  waterGradient.addColorStop(0, '#93ddd2');
  waterGradient.addColorStop(0.36, '#6bc3c4');
  waterGradient.addColorStop(0.74, '#4ba1af');
  waterGradient.addColorStop(1, '#3c839c');
  fillLoops(ctx, loops, waterGradient);

  const random = mulberry32(seed ^ 0x5aa31dd7);
  withClip(ctx, loops, () => {
    fillSoftBlob(
      ctx,
      bounds.minX + pondWidth * 0.27,
      bounds.minY + pondHeight * 0.27,
      pondWidth * 0.42,
      pondHeight * 0.4,
      '#c5f2e5',
      0.34
    );
    fillSoftBlob(
      ctx,
      bounds.minX + pondWidth * 0.82,
      bounds.minY + pondHeight * 0.8,
      pondWidth * 0.36,
      pondHeight * 0.34,
      '#2f7a9c',
      0.22
    );
    if (tiles.length > 12) {
      for (let index = 0; index < 5; index += 1) {
        fillSoftBlob(
          ctx,
          bounds.minX + (0.12 + random() * 0.76) * pondWidth,
          bounds.minY + (0.12 + random() * 0.76) * pondHeight,
          24 + random() * 34,
          14 + random() * 22,
          random() < 0.55 ? '#d9f7ed' : '#3a8ba9',
          0.16
        );
      }
    }

    strokeLoops(ctx, loops, '#cdf0e2', 27, 0.42);
    strokeLoops(ctx, loops, '#9ee1d4', 13, 0.36);
    strokeLoops(ctx, loops, '#e3f8ee', 3.4, 0.34);

    const rippleCurves = new Map<string, CurveGroup>();
    const rippleCount = clamp(Math.round(tiles.length * 3.4), 16, 96);
    for (let index = 0; index < rippleCount; index += 1) {
      const x = bounds.minX + random() * pondWidth;
      const y = bounds.minY + random() * pondHeight;
      if (tileAtWorld(map, tileSize, x, y) !== 'w') continue;
      const length = 5 + random() * 15;
      const swell = 1 + random() * 1.5;
      const bright = random() < 0.58;
      addCurve(
        rippleCurves,
        bright ? '#dcf8ef' : '#2f83a1',
        bright ? 1 : 1.3,
        bright ? 0.36 : 0.22,
        {
          x0: x - length * 0.5,
          y0: y,
          cx: x,
          cy: y - swell,
          x1: x + length * 0.5,
          y1: y + (random() - 0.5) * 1.2
        }
      );
    }
    flushCurves(ctx, rippleCurves);

    const foamRandom = mulberry32(seed ^ 0x7db1a365);
    const foamPoints = sampleContour(loops, 13, 0.46, foamRandom);
    foamPoints.forEach((point) => {
      if (foamRandom() > 0.58) return;
      const normalX = -point.ty;
      const normalY = point.tx;
      const inset = 2 + foamRandom() * 3;
      const cx = point.x + normalX * inset;
      const cy = point.y + normalY * inset;
      const half = 2.6 + foamRandom() * 3.4;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 251, 236, 0.58)';
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - point.tx * half, cy - point.ty * half);
      ctx.quadraticCurveTo(
        cx + normalX * (1.4 + foamRandom() * 1.4),
        cy + normalY * (1.4 + foamRandom() * 1.4),
        cx + point.tx * half,
        cy + point.ty * half
      );
      ctx.stroke();
      ctx.restore();
    });

    const padPalette = ['#83bd8f', '#75b18a', '#9aca94', '#6fa988'];
    const padRandom = mulberry32(seed ^ 0x638ac2ef);
    const padCount = clamp(Math.round(tiles.length * 0.5), 3, 15);
    let attempts = 0;
    let placed = 0;
    while (placed < padCount && attempts < padCount * 8) {
      attempts += 1;
      const x = bounds.minX + 14 + padRandom() * (pondWidth - 28);
      const y = bounds.minY + 12 + padRandom() * (pondHeight - 24);
      if (
        tileAtWorld(map, tileSize, x, y) !== 'w'
        || tileAtWorld(map, tileSize, x - 9, y) !== 'w'
        || tileAtWorld(map, tileSize, x + 9, y) !== 'w'
        || tileAtWorld(map, tileSize, x, y - 7) !== 'w'
        || tileAtWorld(map, tileSize, x, y + 7) !== 'w'
      ) {
        continue;
      }
      placed += 1;
      const rx = 5.5 + padRandom() * 5.2;
      const ry = rx * (0.5 + padRandom() * 0.16);
      const rotation = (padRandom() - 0.5) * 1.1;
      ctx.fillStyle = 'rgba(28, 79, 96, 0.2)';
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 2.4, rx, ry, rotation, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(pick(padPalette, padRandom), 0.94);
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(207, 237, 185, 0.5)';
      ctx.beginPath();
      ctx.ellipse(x - rx * 0.26, y - ry * 0.3, rx * 0.58, ry * 0.46, rotation, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(57, 111, 97, 0.46)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(rotation + 0.42) * rx * 0.92, y + Math.sin(rotation + 0.42) * rx * 0.46);
      ctx.stroke();
      if (padRandom() < 0.3) {
        const fx = x + (padRandom() - 0.5) * rx * 0.55;
        const fy = y + (padRandom() - 0.5) * ry * 0.55;
        drawTinyFlower(ctx, fx, fy, 1.5 + padRandom() * 0.8, '#fff1df', '#f0c56f', padRandom);
      }
    }

    const leafRandom = mulberry32(seed ^ 0x4d5cf0a9);
    for (let index = 0; index < 9; index += 1) {
      const x = bounds.minX + 12 + leafRandom() * (pondWidth - 24);
      const y = bounds.minY + 10 + leafRandom() * (pondHeight - 20);
      if (tileAtWorld(map, tileSize, x, y) !== 'w') continue;
      const size = 2 + leafRandom() * 2.2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(leafRandom() * TAU);
      ctx.fillStyle = rgba(leafRandom() < 0.5 ? '#d9bb80' : '#9cc491', 0.78);
      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * 0.48, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(93, 112, 77, 0.42)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-size * 0.8, 0);
      ctx.lineTo(size * 0.8, 0);
      ctx.stroke();
      ctx.restore();
    }
  });

  const shoreRandom = mulberry32(seed ^ 0x1c74b2db);
  const shorePoints = sampleContour(loops, 16, 0.45, shoreRandom);
  shorePoints.forEach((point) => {
    if (shoreRandom() > 0.42) return;
    const normalX = -point.ty;
    const normalY = point.tx;
    const side = shoreRandom() < 0.5 ? -1 : 1;
    const x = point.x + normalX * side * (4 + shoreRandom() * 3);
    const y = point.y + normalY * side * (4 + shoreRandom() * 3);
    drawGrassTuft(
      ctx,
      x,
      y,
      2 + (shoreRandom() < 0.3 ? 1 : 0),
      5 + shoreRandom() * 5,
      shoreRandom,
      ['#6f9f7d', '#8ab884', '#b2ca91'],
      0.64,
      1.05
    );
  });
  strokeLoops(ctx, loops, '#4a8ca3', 1.3, 0.38);
  strokeLoops(ctx, loops, '#f7f3d9', 1.1, 0.24);
}

function drawCrystalCluster(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  random: () => number,
  violet = false
): void {
  const colors = violet ? ['#b9a7e8', '#8f7dc8', '#e5d8ff'] : ['#8ed9de', '#58b8c7', '#d8fbef'];
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 3.4);
  glow.addColorStop(0, rgba(colors[0], 0.3));
  glow.addColorStop(1, rgba(colors[0], 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, size * 3.4, 0, TAU);
  ctx.fill();
  for (let index = 0; index < 3; index += 1) {
    const angle = (index - 1) * 0.42 + (random() - 0.5) * 0.25;
    const height = size * (index === 1 ? 1.35 : 0.85 + random() * 0.3);
    const width = size * (0.26 + random() * 0.1);
    ctx.save();
    ctx.translate(x + (index - 1) * size * 0.34, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-width, 0);
    ctx.lineTo(-width * 0.82, -height * 0.72);
    ctx.lineTo(0, -height);
    ctx.lineTo(width * 0.86, -height * 0.66);
    ctx.lineTo(width, 0);
    ctx.closePath();
    const crystal = ctx.createLinearGradient(-width, 0, width, -height);
    crystal.addColorStop(0, rgba(colors[1], 0.78));
    crystal.addColorStop(0.55, rgba(colors[0], 0.88));
    crystal.addColorStop(1, rgba(colors[2], 0.92));
    ctx.fillStyle = crystal;
    ctx.fill();
    ctx.strokeStyle = rgba(colors[2], 0.62);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -height);
    ctx.lineTo(0, 0);
    ctx.strokeStyle = rgba(colors[2], 0.5);
    ctx.lineWidth = 0.75;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255, 252, 226, 0.78)';
  ctx.beginPath();
  ctx.arc(x - size * 0.16, y - size * 0.74, Math.max(0.7, size * 0.13), 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paintRocks(
  ctx: Ctx,
  map: WorldMapDefinition,
  width: number,
  height: number,
  tileSize: number,
  seed: number
): void {
  const loops = buildRegionLoops(
    map,
    tileSize,
    seed ^ 0x726f636b,
    (tile) => tile === 'R',
    0.30,
    0.95
  );
  if (loops.length === 0) return;
  const bounds = loopBounds(loops);
  const random = mulberry32(seed ^ 0x1a2b3c4d);
  strokeLoops(ctx, loops, '#6d9b82', 26, 0.22);
  strokeLoops(ctx, loops, '#b6c998', 15, 0.34);
  strokeLoops(ctx, loops, '#8c9b88', 6, 0.36);
  ctx.save();
  ctx.translate(3, 5);
  fillLoops(ctx, loops, 'rgba(50, 86, 88, 0.16)');
  ctx.restore();
  const stone = ctx.createLinearGradient(bounds.minX, bounds.minY, bounds.maxX, bounds.maxY);
  stone.addColorStop(0, '#b9c4c4');
  stone.addColorStop(0.42, '#91a2b1');
  stone.addColorStop(1, '#6d7f99');
  fillLoops(ctx, loops, stone);
  withClip(ctx, loops, () => {
    const cells = collectTiles(map, (tile) => tile === 'R');
    cells.forEach((cell) => {
      const cellRng = cellRandom(seed, cell.x, cell.y, 0x52);
      const cx = (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.35;
      const cy = (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.35;
      const palette = ['#aab9c1', '#9eafbb', '#b9c3c4', '#8ea1b2', '#a8b4b3'];
      paintRoundedBlob(
        ctx,
        cx,
        cy,
        tileSize * (0.62 + cellRng() * 0.24),
        tileSize * (0.5 + cellRng() * 0.22),
        (cellRng() - 0.5) * 0.7,
        cellRng,
        palette[Math.floor(cellRng() * palette.length) % palette.length]
      );
      fillSoftBlob(
        ctx,
        cx - tileSize * 0.18,
        cy - tileSize * 0.2,
        tileSize * 0.4,
        tileSize * 0.22,
        '#fff5d8',
        0.2
      );
      fillSoftBlob(
        ctx,
        cx + tileSize * 0.2,
        cy + tileSize * 0.25,
        tileSize * 0.42,
        tileSize * 0.25,
        '#526b8d',
        0.18
      );
      if (cellRng() < 0.38) {
        fillSoftBlob(
          ctx,
          cx + (cellRng() - 0.5) * tileSize * 0.7,
          cy + (cellRng() - 0.5) * tileSize * 0.6,
          tileSize * (0.24 + cellRng() * 0.24),
          tileSize * (0.16 + cellRng() * 0.16),
          cellRng() < 0.5 ? '#89b28f' : '#b2c99a',
          0.38
        );
      }
    });
    for (let index = 0; index < Math.max(8, cells.length * 2); index += 1) {
      const x = bounds.minX + random() * (bounds.maxX - bounds.minX);
      const y = bounds.minY + random() * (bounds.maxY - bounds.minY);
      const length = 10 + random() * 22;
      const angle = -0.9 + random() * 1.8;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.strokeStyle = random() < 0.5 ? 'rgba(74, 92, 119, 0.34)' : 'rgba(236, 239, 220, 0.32)';
      ctx.lineWidth = 0.8 + random() * 0.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-length * 0.5, 0);
      ctx.quadraticCurveTo(0, (random() - 0.5) * 7, length * 0.5, (random() - 0.5) * 4);
      ctx.stroke();
      ctx.restore();
    }
    for (let index = 0; index < Math.max(6, cells.length); index += 1) {
      const x = bounds.minX + random() * (bounds.maxX - bounds.minX);
      const y = bounds.minY + random() * (bounds.maxY - bounds.minY);
      const rx = 4 + random() * 6;
      paintRoundedBlob(ctx, x, y, rx, rx * 0.65, random() * 0.8, random, random() < 0.5 ? '#d3c8b4' : '#8195a7');
      fillSoftBlob(ctx, x - rx * 0.24, y - rx * 0.24, rx * 0.5, rx * 0.26, '#fff4da', 0.3);
    }
    if (cells.length >= 4) {
      const cx = (bounds.minX + bounds.maxX) * 0.5;
      const cy = (bounds.minY + bounds.maxY) * 0.5;
      if (tileAtWorld(map, tileSize, cx, cy) === 'R') {
        drawCrystalCluster(ctx, cx + (random() - 0.5) * tileSize, cy + (random() - 0.5) * tileSize, 8 + random() * 4, random, random() < 0.4);
      }
    }
  });
  strokeLoops(ctx, loops, '#fbf0d2', 1.7, 0.28);
  strokeLoops(ctx, loops, '#5d7292', 1.4, 0.26);
  const contour = sampleContour(loops, 13, 0.5, random);
  contour.forEach((point) => {
    if (random() > 0.48) return;
    const normalX = -point.ty;
    const normalY = point.tx;
    const side = random() < 0.5 ? -1 : 1;
    const x = point.x + normalX * side * (4 + random() * 5);
    const y = point.y + normalY * side * (4 + random() * 5);
    if (random() < 0.55) {
      drawGrassTuft(ctx, x, y, 3 + Math.floor(random() * 2), 5 + random() * 5, random, ['#6f9f7d', '#8ab884', '#b2ca91'], 0.62, 1);
    } else {
      const pebble = 2 + random() * 2.8;
      paintRoundedBlob(ctx, x, y, pebble, pebble * 0.66, 0, random, '#aab7ba', 'rgba(81, 99, 119, 0.4)', 0.7);
    }
  });
  fillSoftBlob(ctx, width * 0.14, height * 0.12, width * 0.4, height * 0.32, '#fff0c0', 0.08);
}

function paintCave(
  ctx: Ctx,
  map: WorldMapDefinition,
  width: number,
  height: number,
  tileSize: number,
  seed: number
): void {
  const random = mulberry32(seed ^ 0x63617665);
  const backdrop = ctx.createLinearGradient(0, 0, width, height);
  backdrop.addColorStop(0, '#314a63');
  backdrop.addColorStop(0.48, '#283d58');
  backdrop.addColorStop(1, '#252a49');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, width, height);
  for (let index = 0; index < 34; index += 1) {
    fillSoftBlob(
      ctx,
      random() * width,
      random() * height,
      width * (0.07 + random() * 0.16),
      height * (0.06 + random() * 0.13),
      random() < 0.55 ? '#4d8291' : '#625b86',
      0.08 + random() * 0.06
    );
  }

  const wallLoops = buildRegionLoops(
    map,
    tileSize,
    seed ^ 0x77616c6c,
    (tile) => tile === 'R' || tile === 'T' || tile === '#',
    0.26,
    0.9
  );
  const floorLoops = buildRegionLoops(
    map,
    tileSize,
    seed ^ 0x666c6f6f,
    (tile) => tile === 'c',
    0.32,
    1
  );
  if (floorLoops.length > 0) {
    const bounds = loopBounds(floorLoops);
    strokeLoops(ctx, floorLoops, '#1e304b', 24, 0.42);
    strokeLoops(ctx, floorLoops, '#527d8d', 11, 0.26);
    const floorGradient = ctx.createLinearGradient(bounds.minX, bounds.minY, bounds.maxX, bounds.maxY);
    floorGradient.addColorStop(0, '#607c94');
    floorGradient.addColorStop(0.45, '#526b8b');
    floorGradient.addColorStop(1, '#484e78');
    fillLoops(ctx, floorLoops, floorGradient);
    withClip(ctx, floorLoops, () => {
      for (let index = 0; index < 26; index += 1) {
        fillSoftBlob(
          ctx,
          bounds.minX + random() * (bounds.maxX - bounds.minX),
          bounds.minY + random() * (bounds.maxY - bounds.minY),
          tileSize * (1.2 + random() * 2.8),
          tileSize * (0.8 + random() * 1.8),
          random() < 0.5 ? '#9bd4cf' : '#b1b5e3',
          0.07 + random() * 0.07
        );
      }
      const tiles = collectTiles(map, (tile) => tile === 'c');
      tiles.forEach((cell) => {
        const cellRng = cellRandom(seed, cell.x, cell.y, 0x64);
        if (cellRng() > 0.58) return;
        const cx = (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.55;
        const cy = (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.55;
        paintRoundedBlob(
          ctx,
          cx,
          cy,
          tileSize * (0.58 + cellRng() * 0.36),
          tileSize * (0.42 + cellRng() * 0.3),
          (cellRng() - 0.5) * 0.5,
          cellRng,
          cellRng() < 0.5 ? 'rgba(113, 146, 168, 0.24)' : 'rgba(72, 88, 127, 0.2)'
        );
        fillSoftBlob(ctx, cx - tileSize * 0.12, cy - tileSize * 0.16, tileSize * 0.3, tileSize * 0.14, '#c2efe1', 0.1);
      });
      for (let index = 0; index < Math.max(12, tiles.length * 2); index += 1) {
        const x = bounds.minX + random() * (bounds.maxX - bounds.minX);
        const y = bounds.minY + random() * (bounds.maxY - bounds.minY);
        const length = 12 + random() * 30;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.7 + random() * 1.4);
        ctx.strokeStyle = random() < 0.55 ? 'rgba(37, 53, 84, 0.42)' : 'rgba(178, 221, 218, 0.2)';
        ctx.lineWidth = 0.8 + random();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-length * 0.5, 0);
        ctx.quadraticCurveTo(0, (random() - 0.5) * 8, length * 0.5, (random() - 0.5) * 5);
        ctx.stroke();
        ctx.restore();
      }
      const pools = sampleContour(floorLoops, 56, 0.6, random);
      pools.forEach((point) => {
        if (random() > 0.45) return;
        const poolX = point.x + (-point.ty) * (12 + random() * 10);
        const poolY = point.y + point.tx * (12 + random() * 10);
        fillSoftBlob(ctx, poolX, poolY, tileSize * (0.65 + random() * 0.7), tileSize * (0.34 + random() * 0.4), '#9ce2db', 0.1);
        ctx.strokeStyle = 'rgba(216, 248, 236, 0.22)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(poolX, poolY, tileSize * (0.3 + random() * 0.3), tileSize * 0.15, random() * 0.5, 0, TAU);
        ctx.stroke();
      });
      for (let index = 0; index < Math.max(6, tiles.length * 0.45); index += 1) {
        const x = bounds.minX + 24 + random() * (bounds.maxX - bounds.minX - 48);
        const y = bounds.minY + 24 + random() * (bounds.maxY - bounds.minY - 48);
        if (tileAtWorld(map, tileSize, x, y) === 'c' && random() < 0.35) {
          drawCrystalCluster(ctx, x, y, 5 + random() * 4, random, random() < 0.5);
        }
      }
      const glowPoints = sampleContour(floorLoops, 78, 0.55, random);
      glowPoints.forEach((point) => {
        if (random() > 0.34) return;
        const x = point.x + (-point.ty) * (5 + random() * 8);
        const y = point.y + point.tx * (5 + random() * 8);
        ctx.fillStyle = random() < 0.5 ? 'rgba(168, 233, 218, 0.65)' : 'rgba(208, 190, 244, 0.55)';
        ctx.beginPath();
        ctx.arc(x, y, 1 + random() * 1.4, 0, TAU);
        ctx.fill();
      });
    });
    strokeLoops(ctx, floorLoops, '#b6e1d6', 1.4, 0.22);
    strokeLoops(ctx, floorLoops, '#273b58', 2, 0.36);
  }

  if (wallLoops.length > 0) {
    strokeLoops(ctx, wallLoops, '#1b2a43', 18, 0.4);
    const wallGradient = ctx.createLinearGradient(0, 0, width, height);
    wallGradient.addColorStop(0, '#435976');
    wallGradient.addColorStop(0.52, '#354465');
    wallGradient.addColorStop(1, '#2a3152');
    fillLoops(ctx, wallLoops, wallGradient);
    withClip(ctx, wallLoops, () => {
      const wallCells = collectTiles(map, (tile) => tile === 'R' || tile === 'T' || tile === '#');
      wallCells.forEach((cell) => {
        const cellRng = cellRandom(seed, cell.x, cell.y, 0x77);
        const cx = (cell.x + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.32;
        const cy = (cell.y + 0.5) * tileSize + (cellRng() - 0.5) * tileSize * 0.32;
        paintRoundedBlob(
          ctx,
          cx,
          cy,
          tileSize * (0.66 + cellRng() * 0.3),
          tileSize * (0.48 + cellRng() * 0.26),
          (cellRng() - 0.5) * 0.6,
          cellRng,
          cellRng() < 0.5 ? '#506682' : '#455a79'
        );
        fillSoftBlob(ctx, cx - tileSize * 0.18, cy - tileSize * 0.18, tileSize * 0.32, tileSize * 0.2, '#b9dce3', 0.12);
        fillSoftBlob(ctx, cx + tileSize * 0.22, cy + tileSize * 0.18, tileSize * 0.36, tileSize * 0.26, '#1d2947', 0.18);
      });
      for (let index = 0; index < Math.max(12, wallCells.length); index += 1) {
        const x = random() * width;
        const y = random() * height;
        if (!wallLoops.length) break;
        const length = 9 + random() * 19;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((random() - 0.5) * 2.4);
        ctx.strokeStyle = 'rgba(25, 37, 63, 0.36)';
        ctx.lineWidth = 0.8 + random() * 0.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-length * 0.5, 0);
        ctx.lineTo(length * 0.5, (random() - 0.5) * 5);
        ctx.stroke();
        ctx.restore();
      }
    });
    strokeLoops(ctx, wallLoops, '#a7cfda', 1.8, 0.3);
    strokeLoops(ctx, wallLoops, '#263b59', 1.5, 0.3);
    const wallContour = sampleContour(wallLoops, 68, 0.55, random);
    wallContour.forEach((point) => {
      if (random() > 0.5) return;
      const side = random() < 0.5 ? -1 : 1;
      const x = point.x + (-point.ty) * side * 14;
      const y = point.y + point.tx * side * 14;
      if (tileAtWorld(map, tileSize, x, y) !== 'c') return;
      if (random() < 0.3) {
        drawCrystalCluster(ctx, x, y, 5 + random() * 4, random, true);
      } else {
        fillSoftBlob(ctx, x, y, 15 + random() * 10, 8 + random() * 5, random() < 0.5 ? '#7ea2ad' : '#7a73a8', 0.2);
      }
    });
  }

  const vignette = ctx.createRadialGradient(width * 0.46, height * 0.4, width * 0.12, width * 0.5, height * 0.5, Math.max(width, height) * 0.72);
  vignette.addColorStop(0, 'rgba(177, 223, 220, 0.06)');
  vignette.addColorStop(0.62, 'rgba(42, 52, 86, 0)');
  vignette.addColorStop(1, 'rgba(18, 24, 52, 0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function paintIndoor(
  ctx: Ctx,
  map: WorldMapDefinition,
  width: number,
  height: number,
  tileSize: number,
  seed: number
): void {
  const random = mulberry32(seed ^ 0x696e646f);
  const shell = ctx.createLinearGradient(0, 0, width, height);
  shell.addColorStop(0, '#f4e7ca');
  shell.addColorStop(0.52, '#ead8b6');
  shell.addColorStop(1, '#dcc6a4');
  ctx.fillStyle = shell;
  ctx.fillRect(0, 0, width, height);

  const floorLoops = buildRegionLoops(
    map,
    tileSize,
    seed ^ 0x666c6f72,
    (tile) => tile === 'i' || tile === 'D',
    0.045,
    0.72
  );
  const wallLoops = buildRegionLoops(
    map,
    tileSize,
    seed ^ 0x77616c6c,
    (tile) => tile === 'W',
    0.05,
    0.8
  );

  if (floorLoops.length > 0) {
    const floorBounds = loopBounds(floorLoops);
    strokeLoops(ctx, floorLoops, '#a98a68', 10, 0.26);
    const floorGradient = ctx.createLinearGradient(floorBounds.minX, floorBounds.minY, floorBounds.maxX, floorBounds.maxY);
    floorGradient.addColorStop(0, '#f5e8cb');
    floorGradient.addColorStop(0.45, '#eed9b5');
    floorGradient.addColorStop(1, '#dfc39d');
    fillLoops(ctx, floorLoops, floorGradient);
    withClip(ctx, floorLoops, () => {
      const rowHeight = 19;
      const rows = Math.ceil(height / rowHeight) + 1;
      for (let row = 0; row < rows; row += 1) {
        const y = row * rowHeight;
        const offset = (row % 2) * 57 + (((row * 37) % 11) - 5) * 2;
        let x = -offset - 42;
        let column = 0;
        while (x < width + 30) {
          const boardWidth = 78 + ((row * 19 + column * 31) % 5) * 9;
          const tone = ((row * 7 + column * 13) % 5 - 2) * 0.016;
          ctx.save();
          ctx.fillStyle = tone >= 0
            ? `rgba(255, 245, 218, ${tone + 0.1})`
            : `rgba(125, 91, 57, ${-tone + 0.05})`;
          ctx.fillRect(x + 0.5, y + 0.5, boardWidth - 1, rowHeight - 1);
          ctx.restore();
          ctx.strokeStyle = 'rgba(125, 94, 62, 0.25)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(x, y + rowHeight);
          ctx.lineTo(x + boardWidth, y + rowHeight);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(123, 91, 59, 0.18)';
          ctx.beginPath();
          ctx.moveTo(x, y + 2);
          ctx.lineTo(x, y + rowHeight - 2);
          ctx.stroke();
          if ((row * 11 + column * 17) % 3 === 0) {
            const grainX = x + 12 + ((row * 23 + column * 41) % 45);
            const grainY = y + 6 + ((row * 13 + column * 7) % 8);
            ctx.strokeStyle = 'rgba(131, 95, 58, 0.15)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(grainX, grainY);
            ctx.quadraticCurveTo(grainX + 22, grainY - 2, grainX + 44, grainY + 1);
            ctx.stroke();
          }
          x += boardWidth;
          column += 1;
        }
        ctx.strokeStyle = 'rgba(255, 250, 232, 0.16)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(0, y + 1);
        ctx.lineTo(width, y + 1);
        ctx.stroke();
      }
      for (let index = 0; index < 10; index += 1) {
        fillSoftBlob(
          ctx,
          random() * width,
          random() * height,
          tileSize * (1.1 + random() * 2.4),
          tileSize * (0.55 + random() * 1.15),
          index % 2 === 0 ? '#fff3ce' : '#cfa77a',
          index % 2 === 0 ? 0.17 : 0.07
        );
      }
      const doors = collectTiles(map, (tile) => tile === 'D');
      doors.forEach((door) => {
        const px = (door.x + 0.5) * tileSize;
        const py = (door.y + 0.5) * tileSize;
        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = 'rgba(114, 83, 57, 0.17)';
        ctx.beginPath();
        traceRoundedRect(ctx, -tileSize * 0.37 + 2, -tileSize * 0.21 + 3, tileSize * 0.74, tileSize * 0.42, 8);
        ctx.fill();
        ctx.fillStyle = '#c78367';
        ctx.beginPath();
        traceRoundedRect(ctx, -tileSize * 0.37, -tileSize * 0.21, tileSize * 0.74, tileSize * 0.42, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 224, 172, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        traceRoundedRect(ctx, -tileSize * 0.32, -tileSize * 0.16, tileSize * 0.64, tileSize * 0.32, 6);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 235, 190, 0.5)';
        ctx.beginPath();
        ctx.ellipse(0, -3, tileSize * 0.19, tileSize * 0.055, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      });
    });
    strokeLoops(ctx, floorLoops, '#8d755b', 1.6, 0.26);
    strokeLoops(ctx, floorLoops, '#fff2d0', 1.2, 0.4);
  }

  if (wallLoops.length > 0) {
    strokeLoops(ctx, wallLoops, '#a98a68', 9, 0.25);
    const wallGradient = ctx.createLinearGradient(0, 0, width, height);
    wallGradient.addColorStop(0, '#dfc5a0');
    wallGradient.addColorStop(0.5, '#d1b38c');
    wallGradient.addColorStop(1, '#b99979');
    fillLoops(ctx, wallLoops, wallGradient);
    withClip(ctx, wallLoops, () => {
      for (let x = -12; x < width + 30; x += 37) {
        const jitter = ((Math.floor(x / 37) * 17) % 7) - 3;
        ctx.strokeStyle = 'rgba(112, 82, 56, 0.2)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x + jitter, 0);
        ctx.lineTo(x + jitter + 1, height);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 244, 216, 0.18)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x + jitter + 2, 0);
        ctx.lineTo(x + jitter + 3, height);
        ctx.stroke();
      }
      for (let index = 0; index < 16; index += 1) {
        fillSoftBlob(
          ctx,
          random() * width,
          random() * height,
          42 + random() * 90,
          22 + random() * 46,
          index % 3 === 0 ? '#ffeab8' : '#9e775c',
          index % 3 === 0 ? 0.14 : 0.1
        );
      }
    });
    strokeLoops(ctx, wallLoops, '#8f6d4d', 5.5, 0.55);
    strokeLoops(ctx, wallLoops, '#f8e2b0', 3.2, 0.7);
    strokeLoops(ctx, wallLoops, '#fff1c8', 1.1, 0.52);
  }

  const light = ctx.createRadialGradient(width * 0.24, height * 0.2, 20, width * 0.3, height * 0.28, Math.max(width, height) * 0.75);
  light.addColorStop(0, 'rgba(255, 237, 184, 0.2)');
  light.addColorStop(0.55, 'rgba(255, 228, 170, 0.04)');
  light.addColorStop(1, 'rgba(118, 86, 114, 0.1)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);
}

function paintAmbientLighting(ctx: Ctx, width: number, height: number): void {
  const warm = ctx.createRadialGradient(width * 0.08, height * 0.02, 0, width * 0.08, height * 0.02, Math.max(width, height) * 0.9);
  warm.addColorStop(0, 'rgba(255, 231, 166, 0.19)');
  warm.addColorStop(0.46, 'rgba(255, 234, 181, 0.05)');
  warm.addColorStop(1, 'rgba(255, 234, 181, 0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, width, height);
  const cool = ctx.createLinearGradient(0, 0, width, height);
  cool.addColorStop(0, 'rgba(108, 138, 171, 0)');
  cool.addColorStop(0.56, 'rgba(104, 121, 172, 0.025)');
  cool.addColorStop(1, 'rgba(69, 72, 137, 0.16)');
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, width, height);
  const bloom = ctx.createRadialGradient(width * 0.5, height * 0.48, width * 0.12, width * 0.5, height * 0.5, width * 0.72);
  bloom.addColorStop(0, 'rgba(255, 255, 238, 0.06)');
  bloom.addColorStop(0.7, 'rgba(255, 255, 238, 0)');
  bloom.addColorStop(1, 'rgba(45, 69, 92, 0.09)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, width, height);
}

const GROUND_TEXTURE_CACHE_LIMIT = 3;
const groundTextureCache: string[] = [];

const touchGroundTexture = (key: string): void => {
  const index = groundTextureCache.indexOf(key);
  if (index >= 0) groundTextureCache.splice(index, 1);
  groundTextureCache.push(key);
};

export function ensureGroundTexture(scene: Phaser.Scene, map: WorldMapDefinition, tileSize: number): string {
  const key = `luxe_ground_${map.id}`;
  if (scene.textures.exists(key)) {
    touchGroundTexture(key);
    return key;
  }
  const width = map.width * tileSize;
  const height = map.height * tileSize;
  const texture = scene.textures.createCanvas(key, width * GROUND_SCALE, height * GROUND_SCALE);
  if (!texture) return key;
  const ctx = texture.getContext();
  const seed = hashString(`${map.id}:${map.width}x${map.height}`) >>> 0;
  ctx.save();
  ctx.scale(GROUND_SCALE, GROUND_SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (map.isIndoor) {
    paintIndoor(ctx, map, width, height, tileSize, seed);
  } else if (CAVE_IDS.has(map.id)) {
    paintCave(ctx, map, width, height, tileSize, seed);
  } else {
    const forestLoops = buildRegionLoops(
      map,
      tileSize,
      seed ^ 0x466f7265,
      (tile) => tile === 'T' || tile === '#',
      0.26,
      0.88
    );
    const tallLoops = buildRegionLoops(
      map,
      tileSize,
      seed ^ 0x47617373,
      (tile) => tile === 'G',
      0.28,
      0.9
    );
    const flowerLoops = buildRegionLoops(
      map,
      tileSize,
      seed ^ 0x466c6f77,
      (tile) => tile === 'f',
      0.34,
      0.92
    );
    paintGrassBase(ctx, width, height, seed);
    paintForestFloor(ctx, map, width, height, tileSize, seed, forestLoops);
    paintHighGrass(ctx, map, width, height, tileSize, seed, tallLoops);
    paintFlowerMeadows(ctx, map, width, height, tileSize, seed, flowerLoops);
    paintCourtyards(ctx, map, width, height, tileSize, seed);
    paintPaths(ctx, map, width, height, tileSize, seed);
    paintWater(ctx, map, tileSize, seed);
    paintRocks(ctx, map, width, height, tileSize, seed);
    paintAmbientLighting(ctx, width, height);
  }
  ctx.restore();
  texture.refresh();
  touchGroundTexture(key);
  while (groundTextureCache.length > GROUND_TEXTURE_CACHE_LIMIT) {
    const oldest = groundTextureCache.shift();
    if (oldest && oldest !== key && scene.textures.exists(oldest)) scene.textures.remove(oldest);
  }
  return key;
}
