import Phaser from 'phaser';

type Ctx = CanvasRenderingContext2D;
type TextureDrawer = (ctx: Ctx, width: number, height: number) => void;

const TAU = Math.PI * 2;
const TILE_ART_SIZE = 192;
const INK = '#3b342c';
const PAPER = '#fff8e8';
const CREAM = '#f4e8c8';
const CORAL = '#c85f4a';
const CORAL_LIGHT = '#e78d73';
const GOLD = '#d5a649';
const GOLD_LIGHT = '#f3d58b';
const TEAL = '#4b9ea6';
const TEAL_DARK = '#34787c';
const WOOD_DARK = '#5d4030';
const WOOD = '#9a6a43';
const WOOD_LIGHT = '#c8935b';
const STONE_DARK = '#6f5d4b';
const STONE = '#aa9474';
const STONE_LIGHT = '#d2bd98';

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

function roundedRectPath(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2);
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

function setInk(ctx: Ctx, width = 4, color = INK, alpha = 1): void {
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function fillRoundedRect(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string | CanvasGradient,
  stroke = INK,
  lineWidth = 4
): void {
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    setInk(ctx, lineWidth, stroke);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function ellipse(
  ctx: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
  stroke = '',
  lineWidth = 0,
  rotation = 0
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && lineWidth > 0) {
    setInk(ctx, lineWidth, stroke);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function polygonPath(ctx: Ctx, points: Array<[number, number]>): void {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function fillPolygon(
  ctx: Ctx,
  points: Array<[number, number]>,
  fill: string | CanvasGradient,
  stroke = INK,
  lineWidth = 4
): void {
  polygonPath(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    setInk(ctx, lineWidth, stroke);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawLine(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lineWidth: number, alpha = 1): void {
  ctx.save();
  setInk(ctx, lineWidth, color, alpha);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawLeaf(ctx: Ctx, x: number, y: number, length: number, width: number, angle: number, fill: string, stroke = INK, lineWidth = 2): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.45, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.45, width, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    setInk(ctx, lineWidth, stroke, 0.78);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function wrapItems(
  x: number,
  y: number,
  margin: number,
  width: number,
  height: number,
  draw: (nx: number, ny: number) => void
): void {
  for (const ox of [-width, 0, width]) {
    for (const oy of [-height, 0, height]) {
      const nx = x + ox;
      const ny = y + oy;
      if (nx + margin < 0 || nx - margin > width || ny + margin < 0 || ny - margin > height) continue;
      draw(nx, ny);
    }
  }
}

function wrappedEllipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, width: number, height: number, rotation = 0): void {
  const margin = Math.max(rx, ry) + 2;
  wrapItems(x, y, margin, width, height, (nx, ny) => {
    ellipse(ctx, nx, ny, rx, ry, fill, '', 0, rotation);
  });
}

function drawMottles(
  ctx: Ctx,
  width: number,
  height: number,
  seed: number,
  count: number,
  colors: string[],
  minRadius: number,
  maxRadius: number,
  maxAlpha: number
): void {
  const random = mulberry32(seed);
  for (let index = 0; index < count; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = minRadius + random() * (maxRadius - minRadius);
    const ry = radius * (0.55 + random() * 0.55);
    const color = colors[index % colors.length];
    const alpha = maxAlpha * (0.55 + random() * 0.45);
    wrappedEllipse(ctx, x, y, radius, ry, rgba(color, alpha), width, height, random() * Math.PI);
  }
}

function drawSpeckles(
  ctx: Ctx,
  width: number,
  height: number,
  seed: number,
  count: number,
  colors: string[],
  minSize: number,
  maxSize: number,
  maxAlpha: number
): void {
  const random = mulberry32(seed);
  for (let index = 0; index < count; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const size = minSize + random() * (maxSize - minSize);
    const color = rgba(colors[index % colors.length], maxAlpha * (0.45 + random() * 0.55));
    wrapItems(x, y, size + 2, width, height, (nx, ny) => {
      ellipse(ctx, nx, ny, size, size * (0.62 + random() * 0.35), color);
    });
  }
}

function drawWrappedBlade(
  ctx: Ctx,
  width: number,
  height: number,
  x: number,
  y: number,
  length: number,
  angle: number,
  curve: number,
  color: string,
  lineWidth: number,
  alpha: number
): void {
  const margin = length + Math.abs(curve) + lineWidth + 2;
  wrapItems(x, y, margin, width, height, (nx, ny) => {
    const endX = nx + Math.cos(angle) * length;
    const endY = ny + Math.sin(angle) * length;
    const normalX = -Math.sin(angle) * curve;
    const normalY = Math.cos(angle) * curve;
    ctx.save();
    setInk(ctx, lineWidth, color, alpha);
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.quadraticCurveTo((nx + endX) / 2 + normalX, (ny + endY) / 2 + normalY, endX, endY);
    ctx.stroke();
    ctx.restore();
  });
}

function drawOrganicBlob(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  fill: string | CanvasGradient,
  stroke = '',
  lineWidth = 0,
  lobes = 12
): void {
  const random = mulberry32(seed);
  const points: Array<{ x: number; y: number }> = [];
  for (let index = 0; index < lobes; index += 1) {
    const angle = (index / lobes) * TAU;
    const jitter = 0.84 + random() * 0.28;
    points.push({ x: cx + Math.cos(angle) * rx * jitter, y: cy + Math.sin(angle) * ry * jitter });
  }
  const midpoint = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2
  });
  const first = midpoint(points[points.length - 1], points[0]);
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    const mid = midpoint(current, next);
    ctx.quadraticCurveTo(current.x, current.y, mid.x, mid.y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && lineWidth > 0) {
    setInk(ctx, lineWidth, stroke);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawSoftShadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, alpha = 0.22): void {
  ellipse(ctx, cx, cy, rx * 1.18, ry * 1.32, rgba('#4b3e31', alpha * 0.26));
  ellipse(ctx, cx, cy, rx, ry, rgba('#4b3e31', alpha * 0.58));
  ellipse(ctx, cx, cy + ry * 0.08, rx * 0.74, ry * 0.66, rgba('#3b342c', alpha * 0.52));
}

function drawGrassTile(ctx: Ctx, width: number, height: number, variant: number): void {
  const bases = ['#9ebf7e', '#97b979', '#a4c384', '#94b776'];
  ctx.fillStyle = bases[variant % bases.length];
  ctx.fillRect(0, 0, width, height);
  drawMottles(ctx, width, height, 0x1100 + variant * 97, 24, ['#b2cf91', '#86a96c', '#c1d9a0', '#769c62'], 24, 62, 0.16);

  const random = mulberry32(0x2200 + variant * 191);
  const bladeColors = ['#72975b', '#61864f', '#bdd597', '#d7e6b7', '#88ab6e'];
  for (let index = 0; index < 108; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const length = 8 + random() * 15;
    const angle = -Math.PI / 2 + (random() - 0.5) * 1.35;
    drawWrappedBlade(
      ctx,
      width,
      height,
      x,
      y,
      length,
      angle,
      (random() - 0.5) * 6,
      bladeColors[index % bladeColors.length],
      2.2 + random() * 2,
      0.28 + random() * 0.44
    );
  }

  for (let index = 0; index < 10; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const color = index % 2 === 0 ? '#dce9c0' : '#f4d78e';
    wrapItems(x, y, 10, width, height, (nx, ny) => {
      ellipse(ctx, nx, ny, 3.2, 2.5, rgba(color, 0.5));
      ellipse(ctx, nx + 4, ny + 2, 2.3, 1.8, rgba(color, 0.38));
    });
  }

  for (let index = 0; index < 5; index += 1) {
    const x = random() * width;
    const y = random() * height;
    wrapItems(x, y, 12, width, height, (nx, ny) => {
      drawLeaf(ctx, nx, ny, 9, 3.4, random() * TAU, 'rgba(90,124,72,0.52)', '', 0);
      drawLeaf(ctx, nx + 3, ny + 2, 7, 2.7, random() * TAU, 'rgba(210,229,177,0.45)', '', 0);
    });
  }
}

function drawTallGrassTile(ctx: Ctx, width: number, height: number, variant: number): void {
  const bases = ['#73965c', '#6e9157', '#799c61', '#6c8f55'];
  ctx.fillStyle = bases[variant % bases.length];
  ctx.fillRect(0, 0, width, height);
  drawMottles(ctx, width, height, 0x3300 + variant * 113, 27, ['#56794f', '#86a96b', '#476b47', '#93b475'], 26, 66, 0.24);

  const random = mulberry32(0x4400 + variant * 173);
  const darkColors = ['#476b47', '#53794d', '#3f6042'];
  const lightColors = ['#8fb274', '#a6c485', '#779c64'];
  for (let index = 0; index < 40; index += 1) {
    const x = random() * width;
    const y = 12 + random() * (height - 8);
    const length = 18 + random() * 28;
    const angle = -Math.PI / 2 + (random() - 0.5) * 0.95;
    drawWrappedBlade(
      ctx,
      width,
      height,
      x,
      y,
      length,
      angle,
      (random() - 0.5) * 10,
      index % 3 === 0 ? lightColors[index % lightColors.length] : darkColors[index % darkColors.length],
      4 + random() * 4,
      index % 3 === 0 ? 0.22 : 0.34
    );
  }

  for (let index = 0; index < 14; index += 1) {
    const x = random() * width;
    const y = random() * height;
    drawWrappedBlade(ctx, width, height, x, y, 8 + random() * 12, -Math.PI / 2 + (random() - 0.5), 2, '#c3d99f', 2.2, 0.44);
  }

  drawSpeckles(ctx, width, height, 0x5500 + variant * 31, 12, ['#f6d888', '#fff0bc'], 2.4, 4.4, 0.6);
  drawSpeckles(ctx, width, height, 0x5600 + variant * 37, 18, ['#b7d18e', '#d6e6b4'], 2, 4, 0.34);
}

function drawMeadowTile(ctx: Ctx, width: number, height: number, variant: number): void {
  ctx.fillStyle = variant === 0 ? '#aac688' : '#a3c181';
  ctx.fillRect(0, 0, width, height);
  drawMottles(ctx, width, height, 0x6600 + variant * 83, 24, ['#c2dba1', '#8eb071', '#d2dfb2', '#7fa267'], 24, 58, 0.18);

  const random = mulberry32(0x7700 + variant * 157);
  for (let index = 0; index < 84; index += 1) {
    const x = random() * width;
    const y = random() * height;
    drawWrappedBlade(
      ctx,
      width,
      height,
      x,
      y,
      8 + random() * 13,
      -Math.PI / 2 + (random() - 0.5) * 1.4,
      (random() - 0.5) * 5,
      index % 2 === 0 ? '#7ca065' : '#d3e3b4',
      2.2 + random() * 1.8,
      0.3 + random() * 0.35
    );
  }

  for (let index = 0; index < 14; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const palette = index % 3 === 0 ? ['#f8ecd2', '#e6b866'] : index % 3 === 1 ? ['#e6957c', '#f6d872'] : ['#d8b8d6', '#ffe7a3'];
    wrapItems(x, y, 12, width, height, (nx, ny) => {
      for (let petal = 0; petal < 5; petal += 1) {
        const angle = (petal / 5) * TAU;
        ellipse(ctx, nx + Math.cos(angle) * 3.8, ny + Math.sin(angle) * 3.8, 3.4, 2.4, rgba(palette[0], 0.78), '', 0, angle);
      }
      ellipse(ctx, nx, ny, 2.2, 2.2, rgba(palette[1], 0.96));
    });
  }

  for (let index = 0; index < 6; index += 1) {
    const x = random() * width;
    const y = random() * height;
    wrapItems(x, y, 12, width, height, (nx, ny) => {
      drawLeaf(ctx, nx, ny, 11, 4.2, random() * TAU, 'rgba(92,127,73,0.56)', '', 0);
      drawLeaf(ctx, nx + 4, ny + 3, 9, 3.5, random() * TAU, 'rgba(208,228,174,0.5)', '', 0);
    });
  }
}

function drawWaterTile(ctx: Ctx, width: number, height: number, frame: number): void {
  ctx.fillStyle = '#71b4b6';
  ctx.fillRect(0, 0, width, height);
  drawMottles(ctx, width, height, 0x8800 + frame * 59, 20, ['#8cc9c1', '#4f92a0', '#a9d9cf', '#62a7b0'], 24, 70, 0.18);

  const phase = frame * (Math.PI / 2);
  const wave = (baseY: number, amplitude: number, cycles: number, color: string, lineWidth: number, alpha: number, offset: number): void => {
    for (const dy of [-height, 0, height]) {
      if (baseY + dy + amplitude + 6 < 0 || baseY + dy - amplitude - 6 > height) continue;
      ctx.save();
      setInk(ctx, lineWidth, color, alpha);
      ctx.beginPath();
      for (let step = 0; step <= 96; step += 1) {
        const t = step / 96;
        const localPhase = phase + offset;
        const waveY = baseY + dy
          + amplitude * (Math.sin(t * TAU * cycles) * Math.cos(localPhase) + Math.sin(t * TAU * (cycles + 1)) * Math.sin(localPhase));
        if (step === 0) ctx.moveTo(t * width, waveY);
        else ctx.lineTo(t * width, waveY);
      }
      ctx.stroke();
      ctx.restore();
    }
  };

  wave(24 + frame * 2, 5.2, 2, '#4c8f9c', 5.5, 0.22, 0.4);
  wave(78 - frame * 2, 6.2, 2, '#c7e8de', 3.2, 0.44, 1.3);
  wave(128 + frame, 4.8, 3, '#4f94a0', 4.4, 0.24, 2.1);
  wave(174 - frame * 2, 5.2, 2, '#d4efe6', 2.8, 0.42, 0.9);

  const random = mulberry32(0x9900 + frame * 131);
  for (let index = 0; index < 9; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = 10 + random() * 14;
    const start = random() * Math.PI;
    const span = 1.1 + random() * 0.9;
    wrapItems(x, y, radius + 6, width, height, (nx, ny) => {
      ctx.save();
      setInk(ctx, 4.4, '#4c8e99', 0.24);
      ctx.beginPath();
      ctx.arc(nx, ny + 2.2, radius, start, start + span);
      ctx.stroke();
      setInk(ctx, 2.5, '#dcf2e9', 0.58);
      ctx.beginPath();
      ctx.arc(nx, ny, radius, start, start + span);
      ctx.stroke();
      ctx.restore();
    });
  }

  for (let index = 0; index < 24; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const size = 1.6 + random() * 2.4;
    wrapItems(x, y, size + 3, width, height, (nx, ny) => {
      ellipse(ctx, nx, ny, size, size * 0.62, rgba('#fff8df', 0.46 + random() * 0.22));
    });
  }

  for (let index = 0; index < 6; index += 1) {
    const x = random() * width;
    const y = random() * height;
    wrapItems(x, y, 10, width, height, (nx, ny) => {
      ctx.save();
      setInk(ctx, 2.2, rgba('#fff7d9', 0.72));
      ctx.beginPath();
      ctx.moveTo(nx - 4, ny);
      ctx.lineTo(nx + 4, ny);
      ctx.moveTo(nx, ny - 4);
      ctx.lineTo(nx, ny + 4);
      ctx.stroke();
      ctx.restore();
    });
  }
}

function makeLinearGradient(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Array<[number, string]>
): CanvasGradient {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  return gradient;
}

function makeRadialGradient(
  ctx: Ctx,
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  stops: Array<[number, string]>
): CanvasGradient {
  const gradient = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  return gradient;
}

function drawWrappedPath(
  ctx: Ctx,
  width: number,
  height: number,
  x: number,
  y: number,
  points: Array<[number, number]>,
  color: string,
  lineWidth: number,
  alpha = 1
): void {
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  for (const [ox, oy] of points) {
    minX = Math.min(minX, ox);
    maxX = Math.max(maxX, ox);
    minY = Math.min(minY, oy);
    maxY = Math.max(maxY, oy);
  }
  const left = x + minX - lineWidth;
  const right = x + maxX + lineWidth;
  const top = y + minY - lineWidth;
  const bottom = y + maxY + lineWidth;
  for (const shiftX of [-width, 0, width]) {
    for (const shiftY of [-height, 0, height]) {
      if (right + shiftX < 0 || left + shiftX > width || bottom + shiftY < 0 || top + shiftY > height) continue;
      ctx.save();
      setInk(ctx, lineWidth, color, alpha);
      ctx.beginPath();
      points.forEach(([ox, oy], index) => {
        if (index === 0) ctx.moveTo(x + ox + shiftX, y + oy + shiftY);
        else ctx.lineTo(x + ox + shiftX, y + oy + shiftY);
      });
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawSparkle(ctx: Ctx, cx: number, cy: number, radius: number, color: string, rotation = 0): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * TAU - Math.PI / 2;
    const length = index % 2 === 0 ? radius : radius * 0.3;
    const px = Math.cos(angle) * length;
    const py = Math.sin(angle) * length;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawBlossom(
  ctx: Ctx,
  cx: number,
  cy: number,
  radius: number,
  petal: string,
  center: string,
  rotation = 0,
  outlined = false
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  for (let petalIndex = 0; petalIndex < 5; petalIndex += 1) {
    const angle = (petalIndex / 5) * TAU;
    const px = Math.cos(angle) * radius * 0.58;
    const py = Math.sin(angle) * radius * 0.58;
    ellipse(ctx, px, py, radius * 0.6, radius * 0.42, petal, outlined ? INK : '', outlined ? Math.max(1.6, radius * 0.16) : 0, angle);
    ellipse(ctx, px - radius * 0.1, py - radius * 0.13, radius * 0.28, radius * 0.2, rgba('#fff8e8', 0.32));
  }
  ellipse(ctx, 0, 0, radius * 0.34, radius * 0.34, center, outlined ? INK : '', outlined ? Math.max(1.2, radius * 0.12) : 0);
  ellipse(ctx, -radius * 0.08, -radius * 0.12, radius * 0.14, radius * 0.11, rgba('#fff8e8', 0.75));
  ctx.restore();
}

function drawPathTile(ctx: Ctx, width: number, height: number, variant: number): void {
  const random = mulberry32(0xa100 + variant * 137);
  ctx.fillStyle = makeLinearGradient(ctx, 0, 0, width, height, [
    [0, variant === 1 ? '#dfc795' : '#d9bd87'],
    [0.55, variant === 2 ? '#d0b27b' : '#d4b57e'],
    [1, '#c7a771']
  ]);
  ctx.fillRect(0, 0, width, height);
  drawMottles(ctx, width, height, 0xa200 + variant * 79, 28, ['#edd7a8', '#bd9a69', '#f0ddb4', '#c6a270'], 26, 66, 0.18);

  for (let index = 0; index < 13; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 7 + random() * 14;
    const ry = rx * (0.52 + random() * 0.25);
    const rotation = (random() - 0.5) * 0.75;
    const fill = index % 3 === 0 ? '#e8d2a3' : index % 3 === 1 ? '#bfa06f' : '#d6bd8d';
    wrapItems(x, y, rx + 8, width, height, (nx, ny) => {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(rotation);
      ellipse(ctx, 2, ry * 0.38, rx * 0.96, ry * 0.92, rgba('#6e5438', 0.2));
      ellipse(ctx, 0, 0, rx, ry, fill, rgba('#6b4d31', 0.34), 2.4);
      ellipse(ctx, -rx * 0.22, -ry * 0.28, rx * 0.55, ry * 0.42, rgba('#fff3cf', 0.4));
      ctx.restore();
    });
  }

  for (let index = 0; index < 32; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const length = 8 + random() * 13;
    const angle = random() * 0.7 - 0.35;
    wrapItems(x, y, length + 4, width, height, (nx, ny) => {
      ctx.save();
      setInk(ctx, 2.2 + random() * 1.4, index % 4 === 0 ? '#f5e5be' : '#a98759', 0.26 + random() * 0.18);
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.quadraticCurveTo(nx + length * 0.5, ny - 3, nx + length, ny + Math.sin(angle) * 4);
      ctx.stroke();
      ctx.restore();
    });
  }

  for (let index = 0; index < 46; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const size = 1.4 + random() * 2.6;
    wrapItems(x, y, size + 2, width, height, (nx, ny) => {
      ellipse(ctx, nx, ny, size, size * 0.68, rgba(index % 3 === 0 ? '#fff0c8' : '#92744c', 0.32));
    });
  }

  for (let index = 0; index < 9; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const length = 9 + random() * 10;
    const angle = -Math.PI / 2 + (random() - 0.5) * 1.1;
    drawWrappedBlade(ctx, width, height, x, y, length, angle, 3, index % 2 === 0 ? '#8da663' : '#b6c381', 2.8, 0.74);
    drawWrappedBlade(ctx, width, height, x + 5, y + 1, length * 0.8, angle + 0.35, -2, '#77955b', 2.4, 0.7);
  }
}

function drawStoneTile(ctx: Ctx, width: number, height: number, variant: number): void {
  const random = mulberry32(0xb100 + variant * 113);
  ctx.fillStyle = makeLinearGradient(ctx, 0, 0, width, height, [[0, '#7d7665'], [1, '#6e6557']]);
  ctx.fillRect(0, 0, width, height);
  drawMottles(ctx, width, height, 0xb200 + variant * 47, 20, ['#8e876f', '#625c50', '#7c8561', '#928a73'], 18, 46, 0.2);

  const rowHeights = variant === 0 ? [62, 66, 64] : [64, 62, 66];
  const layouts = variant === 0
    ? [[70, 64, 58], [56, 82, 54], [68, 58, 66]]
    : [[60, 72, 60], [74, 54, 64], [58, 66, 68]];
  const palette = ['#c9bda5', '#d4c8ad', '#bdb198', '#cfc2a5', '#c6b699', '#d8cdb4'];
  let stoneIndex = 0;
  let top = 0;
  rowHeights.forEach((rowHeight, rowIndex) => {
    let left = 0;
    layouts[rowIndex].forEach((stoneWidth) => {
      const inset = 2.7;
      const x = left + inset;
      const y = top + inset;
      const w = stoneWidth - inset * 2;
      const h = rowHeight - inset * 2;
      const base = palette[(stoneIndex + variant) % palette.length];
      const highlight = stoneIndex % 2 === 0 ? '#f1e7cc' : '#e8ddc0';
      const shade = stoneIndex % 3 === 0 ? '#958c79' : '#9f9580';
      fillRoundedRect(ctx, x + 1.5, y + 2.5, w, h, 11, rgba('#453d34', 0.34), '', 0);
      fillRoundedRect(ctx, x, y, w, h, 11, makeLinearGradient(ctx, x, y, x + w, y + h, [
        [0, highlight],
        [0.38, base],
        [1, shade]
      ]), '#5b5145', 2.8);
      ctx.save();
      roundedRectPath(ctx, x + 3, y + 3, w - 6, h - 6, 8);
      ctx.clip();
      drawMottles(ctx, w, h, 0xb300 + stoneIndex * 53, 4, ['#fff5dc', '#746b5b'], 8, 22, 0.15);
      drawWrappedPath(ctx, w, h, w * (0.24 + random() * 0.35), h * (0.28 + random() * 0.28), [
        [0, 0], [6 + random() * 9, 6], [-2 + random() * 6, 15], [8 + random() * 8, 23]
      ], '#756c5c', 2, 0.52);
      if (stoneIndex % 3 === 1) {
        drawSparkle(ctx, w * 0.68, h * 0.3, 4.4, rgba('#e5d9ba', 0.38), 0.5);
      }
      ctx.restore();
      ctx.save();
      setInk(ctx, 2.2, rgba('#fff4d5', 0.52));
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 5);
      ctx.quadraticCurveTo(x + w * 0.45, y + 2.5, x + w - 10, y + 5);
      ctx.stroke();
      ctx.restore();
      left += stoneWidth;
      stoneIndex += 1;
    });
    top += rowHeight;
  });

  for (let index = 0; index < 10; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 9 + random() * 13;
    wrapItems(x, y, rx + 4, width, height, (nx, ny) => {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(random() * Math.PI);
      ellipse(ctx, 0, 0, rx, rx * 0.42, rgba('#718158', 0.5));
      ellipse(ctx, -rx * 0.25, -1, rx * 0.55, rx * 0.22, rgba('#a6b17d', 0.42));
      ctx.restore();
    });
  }
}

function drawPlazaTile(ctx: Ctx, width: number, height: number, variant: number): void {
  const random = mulberry32(0xc100 + variant * 131);
  ctx.fillStyle = makeLinearGradient(ctx, 0, 0, width, height, [[0, '#806856'], [1, '#705847']]);
  ctx.fillRect(0, 0, width, height);
  const palette = variant === 0
    ? ['#e1cda7', '#c8a987', '#d69f80', '#e8d8b6', '#bfa184']
    : ['#d9c39b', '#c39c78', '#d9a17b', '#e5d1aa', '#b89c7d'];
  const rows = [[96, 96], [48, 96, 48], [96, 96], [48, 96, 48]];
  const rowHeight = 48;
  rows.forEach((row, rowIndex) => {
    let left = 0;
    row.forEach((brickWidth, colIndex) => {
      const inset = 2.8;
      const x = left + inset;
      const y = rowIndex * rowHeight + inset;
      const w = brickWidth - inset * 2;
      const h = rowHeight - inset * 2;
      const color = palette[(rowIndex * 2 + colIndex + variant) % palette.length];
      fillRoundedRect(ctx, x + 1.5, y + 2.5, w, h, 7, rgba('#49382d', 0.34), '', 0);
      fillRoundedRect(ctx, x, y, w, h, 7, makeLinearGradient(ctx, x, y, x + w * 0.3, y + h, [
        [0, '#f5e7c8'],
        [0.28, color],
        [1, '#a17e67']
      ]), '#624c3e', 2.8);
      ctx.save();
      roundedRectPath(ctx, x + 3, y + 3, w - 6, h - 6, 5);
      ctx.clip();
      drawMottles(ctx, w, h, 0xc200 + rowIndex * 59 + colIndex * 37, 3, ['#fff1cf', '#7d6655'], 8, 21, 0.14);
      drawWrappedPath(ctx, w, h, w * 0.18, h * 0.3, [[0, 0], [12, 5], [22, 3], [34, 9]], '#806856', 1.8, 0.42);
      ctx.restore();
      ctx.save();
      setInk(ctx, 2.2, rgba('#fff7df', 0.52));
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 5);
      ctx.lineTo(x + w - 8, y + 5);
      ctx.stroke();
      ctx.restore();
      if ((colIndex + rowIndex + variant) % 2 === 0) {
        const cx = x + w / 2;
        const cy = y + h / 2;
        const size = Math.min(w, h) * 0.19;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        fillRoundedRect(ctx, -size, -size, size * 2, size * 2, 2.5, rowIndex % 2 === 0 ? rgba('#6a9c99', 0.72) : rgba('#c98a63', 0.72), rgba('#5e4a3c', 0.58), 1.8);
        ctx.restore();
        ellipse(ctx, cx - 1.4, cy - 1.6, size * 0.28, size * 0.24, rgba('#fff2cd', 0.65));
      }
      left += brickWidth;
    });
  });
  for (let index = 0; index < 8; index += 1) {
    const x = random() * width;
    const y = random() * height;
    wrapItems(x, y, 15, width, height, (nx, ny) => {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(random() * Math.PI);
      ellipse(ctx, 0, 0, 11, 4.5, rgba('#718158', 0.46));
      ellipse(ctx, -3, -1, 5, 2.2, rgba('#a6b17d', 0.4));
      ctx.restore();
    });
  }
}

function drawCaveFloorTile(ctx: Ctx, width: number, height: number, variant: number): void {
  const random = mulberry32(0xd100 + variant * 127);
  ctx.fillStyle = makeLinearGradient(ctx, 0, 0, width, height, [
    [0, variant === 1 ? '#827461' : '#7d6f5d'],
    [0.55, '#6e6253'],
    [1, '#60564a']
  ]);
  ctx.fillRect(0, 0, width, height);
  drawMottles(ctx, width, height, 0xd200 + variant * 53, 32, ['#9b8b73', '#50483f', '#a99a7f', '#655b4f', '#7f8769'], 24, 66, 0.22);

  for (let index = 0; index < 18; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 5 + random() * 11;
    const ry = rx * (0.5 + random() * 0.35);
    wrapItems(x, y, rx + 6, width, height, (nx, ny) => {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(random() * Math.PI);
      ellipse(ctx, 1.5, 2, rx, ry, rgba('#322d29', 0.28));
      ellipse(ctx, 0, 0, rx, ry, index % 3 === 0 ? '#96856e' : '#746858', rgba('#423b34', 0.55), 2, random());
      ellipse(ctx, -rx * 0.2, -ry * 0.25, rx * 0.48, ry * 0.35, rgba('#d4c3a2', 0.24));
      ctx.restore();
    });
  }

  for (let index = 0; index < 5; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const len = 22 + random() * 32;
    const angle = random() * TAU;
    const points: Array<[number, number]> = [[0, 0]];
    let px = 0;
    let py = 0;
    for (let step = 1; step <= 4; step += 1) {
      px += Math.cos(angle + (random() - 0.5) * 1.15) * (len / 4);
      py += Math.sin(angle + (random() - 0.5) * 1.15) * (len / 4);
      points.push([px, py]);
    }
    drawWrappedPath(ctx, width, height, x, y, points, '#40372f', 3.2, 0.5);
    drawWrappedPath(ctx, width, height, x + 1.3, y + 1.6, points, '#b4a282', 1.3, 0.24);
  }

  for (let index = 0; index < 9; index += 1) {
    const x = random() * width;
    const y = random() * height;
    wrapItems(x, y, 11, width, height, (nx, ny) => {
      ellipse(ctx, nx, ny, 5.5, 2.6, rgba(index % 3 === 0 ? '#7aa39a' : '#b38d57', 0.34));
      ellipse(ctx, nx - 1.2, ny - 1, 2.2, 1.2, rgba('#d9ddc1', 0.28));
    });
  }
  drawSpeckles(ctx, width, height, 0xd300 + variant * 17, 26, ['#c7b492', '#f0d68c'], 1.5, 3, 0.34);
}

function drawCaveWallTile(ctx: Ctx, width: number, height: number, variant: number): void {
  const random = mulberry32(0xe100 + variant * 163);
  ctx.fillStyle = '#473f39';
  ctx.fillRect(0, 0, width, height);
  const boundaries = [42, 91, 142].map((base, index) => (x: number) => base + Math.sin((x / width) * TAU * (1 + (index % 2))) * (6 + index * 1.5));
  const tones = variant === 0
    ? ['#5d5047', '#6b5b4d', '#51463f', '#766554']
    : variant === 1
      ? ['#594d45', '#655649', '#4e433d', '#6e5d4e']
      : ['#5b4e45', '#69594b', '#4d423c', '#746250'];
  const tops = [0, ...boundaries.map((fn) => fn(0)), height];
  for (let band = 0; band < 4; band += 1) {
    const top = band === 0 ? 0 : boundaries[band - 1];
    const bottom = band === 3 ? null : boundaries[band];
    ctx.beginPath();
    for (let step = 0; step <= 48; step += 1) {
      const x = (step / 48) * width;
      const y = typeof top === 'number' ? top : top(x);
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    if (bottom) {
      for (let step = 48; step >= 0; step -= 1) {
        const x = (step / 48) * width;
        ctx.lineTo(x, bottom(x));
      }
    } else {
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
    }
    ctx.closePath();
    ctx.fillStyle = makeLinearGradient(ctx, 0, typeof top === 'number' ? top : 0, 0, typeof top === 'number' ? 80 : 192, [
      [0, tones[band % tones.length]],
      [0.18, tones[(band + 1) % tones.length]],
      [0.72, tones[(band + 2) % tones.length]],
      [1, '#403731']
    ]);
    ctx.fill();
    if (band < 3) {
      ctx.save();
      setInk(ctx, 4.5, '#332c27', 0.62);
      ctx.beginPath();
      for (let step = 0; step <= 48; step += 1) {
        const x = (step / 48) * width;
        const y = boundaries[band](x);
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      ctx.save();
      setInk(ctx, 2.5, rgba('#d2bd98', 0.32));
      ctx.beginPath();
      for (let step = 0; step <= 48; step += 1) {
        const x = (step / 48) * width;
        const y = boundaries[band](x) + 4.5;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  for (let index = 0; index < 11; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const length = 24 + random() * 44;
    const lean = (random() - 0.5) * 24;
    const points: Array<[number, number]> = [[0, 0], [lean * 0.3, length * 0.35], [lean, length * 0.72], [lean * 0.7 + 6, length]];
    drawWrappedPath(ctx, width, height, x, y, points, '#2f2925', 3.4, 0.58);
    drawWrappedPath(ctx, width, height, x + 1.5, y + 1, points, '#aa9676', 1.3, 0.22);
  }

  for (let index = 0; index < 8; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const rx = 10 + random() * 16;
    wrapItems(x, y, rx + 4, width, height, (nx, ny) => {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(random() * Math.PI);
      ellipse(ctx, 0, 0, rx, rx * 0.36, rgba(index % 3 === 0 ? '#647c58' : '#826f59', 0.48));
      ellipse(ctx, -rx * 0.25, -1.5, rx * 0.5, rx * 0.18, rgba('#a1b280', 0.32));
      ctx.restore();
    });
  }

  for (let index = 0; index < 4; index += 1) {
    const x = 22 + random() * (width - 44);
    const y = 20 + random() * (height - 40);
    wrapItems(x, y, 18, width, height, (nx, ny) => {
      ctx.save();
      ellipse(ctx, nx, ny, 14, 14, makeRadialGradient(ctx, nx, ny, 1, 14, [[0, 'rgba(244,211,122,0.38)'], [1, 'rgba(244,211,122,0)']]));
      const shard = index % 2 === 0 ? '#e6c86f' : '#78b9ad';
      fillPolygon(ctx, [[nx - 4, ny + 6], [nx - 1, ny - 7], [nx + 3, ny - 2], [nx + 5, ny + 6]], shard, '#4c4032', 1.8);
      fillPolygon(ctx, [[nx - 1, ny - 7], [nx + 3, ny - 2], [nx + 1, ny + 5], [nx - 1, ny + 2]], rgba('#fff4c4', 0.62), '', 0);
      ctx.restore();
    });
  }
  drawSpeckles(ctx, width, height, 0xe200 + variant * 19, 20, ['#b7a181', '#dbc89e'], 1.4, 2.8, 0.26);
}

function drawIndoorFloorTile(ctx: Ctx, width: number, height: number, variant: number): void {
  if (variant === 0) {
    const random = mulberry32(0xf100);
    ctx.fillStyle = '#9a673f';
    ctx.fillRect(0, 0, width, height);
    const tones = ['#bd8652', '#b27b49', '#c7915c', '#aa7344'];
    for (let row = 0; row < 4; row += 1) {
      const y = row * 48;
      const color = tones[row % tones.length];
      ctx.fillStyle = makeLinearGradient(ctx, 0, y, 0, y + 48, [
        [0, '#d6a36c'],
        [0.22, color],
        [0.82, color],
        [1, '#98643e']
      ]);
      ctx.fillRect(0, y, width, 48);
      ctx.save();
      setInk(ctx, 3.2, '#70462d', 0.72);
      ctx.beginPath();
      ctx.moveTo(0, y + 1.5);
      ctx.lineTo(width, y + 1.5);
      ctx.stroke();
      setInk(ctx, 2, rgba('#ffe1ae', 0.4));
      ctx.beginPath();
      ctx.moveTo(0, y + 5);
      ctx.lineTo(width, y + 5);
      ctx.stroke();
      ctx.restore();
      const joint = (row * 67 + 35) % width;
      [joint, (joint + width * 0.53) % width].forEach((jx) => {
        drawLine(ctx, jx, y + 3, jx, y + 45, rgba('#65412c', 0.74), 3);
        drawLine(ctx, jx + 2.4, y + 5, jx + 2.4, y + 43, rgba('#f0bd84', 0.3), 1.4);
      });
      for (let line = 0; line < 6; line += 1) {
        const ly = y + 11 + line * 6 + random() * 2;
        const start = random() * width;
        const length = 26 + random() * 64;
        wrapItems(start, ly, length + 5, width, height, (nx, ny) => {
          ctx.save();
          setInk(ctx, 1.8 + random() * 1.2, line % 3 === 0 ? '#eec08a' : '#835936', 0.26 + random() * 0.15);
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.bezierCurveTo(nx + length * 0.3, ny - 3, nx + length * 0.62, ny + 3, nx + length, ny);
          ctx.stroke();
          ctx.restore();
        });
      }
      if (row % 2 === 0) {
        const kx = 40 + row * 37;
        wrapItems(kx, y + 26, 12, width, height, (nx, ny) => {
          ellipse(ctx, nx, ny, 8, 4.5, '#845936', '#6b452d', 1.8);
          ellipse(ctx, nx - 1.4, ny - 1, 4.5, 2.2, '#aa7749');
          ellipse(ctx, nx, ny, 3.1, 1.8, '#69442d');
        });
      }
    }
    drawMottles(ctx, width, height, 0xf110, 9, ['#ffe0a5', '#744a30'], 34, 88, 0.08);
    return;
  }

  ctx.fillStyle = '#806b59';
  ctx.fillRect(0, 0, width, height);
  const colors = ['#ead8b3', '#d4a17f', '#eedfbe', '#c58b6c'];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = col * 48;
      const y = row * 48;
      const color = colors[(row + col) % colors.length];
      fillRoundedRect(ctx, x + 2.5, y + 2.5, 43, 43, 6, makeLinearGradient(ctx, x, y, x + 43, y + 43, [
        [0, '#fbf0d7'],
        [0.28, color],
        [1, '#9f7b65']
      ]), '#6a5445', 2.6);
      ctx.save();
      roundedRectPath(ctx, x + 5, y + 5, 38, 38, 4);
      ctx.clip();
      ellipse(ctx, x + 14, y + 12, 16, 8, rgba('#fff8e8', 0.24));
      ctx.restore();
      if ((row + col) % 2 === 0) {
        const cx = x + 24;
        const cy = y + 24;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        fillRoundedRect(ctx, -7, -7, 14, 14, 2, (row + col) % 4 === 0 ? rgba('#649c97', 0.72) : rgba('#d5a649', 0.68), rgba('#604c3e', 0.45), 1.6);
        ctx.restore();
        ellipse(ctx, cx - 1, cy - 1, 2.4, 2, rgba('#fff4d3', 0.72));
      }
    }
  }
  drawMottles(ctx, width, height, 0xf120, 12, ['#fff0cd', '#775d4d'], 20, 58, 0.1);
}

function drawIndoorWallTile(ctx: Ctx, width: number, height: number): void {
  const random = mulberry32(0x10200);
  ctx.fillStyle = makeLinearGradient(ctx, 0, 0, 0, 112, [[0, '#e9d5ad'], [0.5, '#f2e2bf'], [1, '#e4cc9f']]);
  ctx.fillRect(0, 0, width, 118);
  for (let y = 22; y < 104; y += 34) {
    for (let x = 0; x < width; x += 48) {
      const cx = x + ((Math.floor(y / 34) % 2) * 24);
      ctx.save();
      ctx.translate(cx, y);
      ctx.rotate(Math.PI / 4);
      fillRoundedRect(ctx, -7, -7, 14, 14, 1.5, rgba('#c7a979', 0.34), rgba('#b39060', 0.22), 1.5);
      ctx.restore();
      ellipse(ctx, cx, y, 3, 3, rgba('#6f9a91', 0.52));
      drawLeaf(ctx, cx + 23, y + 7, 10, 3.6, -0.9, rgba('#9faa78', 0.62), '', 0);
      drawLeaf(ctx, cx + 23, y + 7, 9, 3.2, 0.6, rgba('#7f9e78', 0.56), '', 0);
    }
  }
  ctx.fillStyle = makeLinearGradient(ctx, 0, 0, 0, 18, [[0, '#62442f'], [0.35, '#a5764e'], [0.72, '#765137'], [1, '#4d3427']]);
  ctx.fillRect(0, 0, width, 18);
  fillRoundedRect(ctx, -4, 14, width + 8, 7, 3.5, '#c69863', '#573a29', 2.4);
  ctx.fillStyle = makeLinearGradient(ctx, 0, 108, 0, 128, [[0, '#a1724a'], [0.45, '#704b32'], [1, '#5b3c29']]);
  ctx.fillRect(0, 110, width, 18);
  drawLine(ctx, 0, 111, width, 111, rgba('#f3cd97', 0.72), 2.6);

  ctx.fillStyle = makeLinearGradient(ctx, 0, 126, 0, 188, [[0, '#8f603d'], [0.5, '#a9754a'], [1, '#744a30']]);
  ctx.fillRect(0, 126, width, 66);
  for (let panel = 0; panel < 2; panel += 1) {
    const x = 8 + panel * 96;
    fillRoundedRect(ctx, x, 136, 80, 48, 7, makeLinearGradient(ctx, x, 136, x + 80, 184, [
      [0, '#b78354'],
      [0.4, '#9f6c43'],
      [1, '#815437']
    ]), '#5d3e2b', 3);
    ctx.save();
    roundedRectPath(ctx, x + 5, 141, 70, 38, 4);
    ctx.clip();
    for (let line = 0; line < 3; line += 1) {
      drawLine(ctx, x + 10, 150 + line * 10, x + 68, 149 + line * 10, rgba('#e4b27b', 0.32), 1.5);
    }
    ctx.restore();
    ellipse(ctx, x + 15, 144, 4, 4, '#d4ad70', '#5a3c29', 1.6);
    ellipse(ctx, x + 65, 144, 4, 4, '#d4ad70', '#5a3c29', 1.6);
  }
  ctx.fillStyle = makeLinearGradient(ctx, 0, 184, 0, 192, [[0, '#4b3326'], [0.35, '#795238'], [1, '#37261e']]);
  ctx.fillRect(0, 184, width, 8);
  drawMottles(ctx, width, height, 0x10210, 8, ['#fff2cf', '#5c4131'], 20, 54, 0.08);
  for (let index = 0; index < 4; index += 1) {
    const x = 18 + random() * (width - 36);
    drawLine(ctx, x, 28, x + 2, 38, rgba('#b89a6b', 0.36), 1.6);
  }
}

function drawIndoorDoorTile(ctx: Ctx, width: number, height: number): void {
  ctx.fillStyle = makeLinearGradient(ctx, 0, 0, 0, height, [[0, '#694a36'], [0.5, '#8e603e'], [1, '#5b3b2b']]);
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#e9d5ad';
  ctx.fillRect(0, 0, 18, height);
  ctx.fillRect(width - 18, 0, 18, height);
  ellipse(ctx, 78, 50, 9, 9, rgba('#c7a979', 0.5));
  ellipse(ctx, 121, 50, 9, 9, rgba('#c7a979', 0.5));
  fillRoundedRect(ctx, 18, 8, width - 36, height - 8, 18, makeLinearGradient(ctx, 20, 0, 180, 192, [
    [0, '#b77d4c'],
    [0.5, '#895834'],
    [1, '#68422d']
  ]), '#3b2d25', 5);
  const arch = (): void => {
    ctx.beginPath();
    ctx.moveTo(40, 181);
    ctx.lineTo(40, 76);
    ctx.quadraticCurveTo(42, 30, 96, 24);
    ctx.quadraticCurveTo(150, 30, 152, 76);
    ctx.lineTo(152, 181);
    ctx.closePath();
  };
  ctx.save();
  arch();
  ctx.clip();
  ctx.fillStyle = makeLinearGradient(ctx, 40, 24, 152, 181, [[0, '#c99058'], [0.55, '#a46c40'], [1, '#774a31']]);
  ctx.fillRect(36, 20, 124, 166);
  for (let x = 50; x < 150; x += 20) {
    drawLine(ctx, x, 28, x, 184, rgba('#623f2c', 0.64), 2.6);
    drawLine(ctx, x + 3, 29, x + 3, 182, rgba('#f0be82', 0.34), 1.3);
  }
  ellipse(ctx, 96, 74, 24, 24, makeRadialGradient(ctx, 90, 68, 2, 28, [[0, '#fff3c0'], [0.5, '#f0c272'], [1, '#c4794c']]), '#543829', 4);
  ctx.save();
  setInk(ctx, 3, '#704a31', 0.8);
  ctx.beginPath();
  ctx.moveTo(96, 52);
  ctx.lineTo(96, 96);
  ctx.moveTo(74, 74);
  ctx.lineTo(118, 74);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, 84, 62, 8, 5, rgba('#fff8e8', 0.52), '', 0, -0.5);
  fillRoundedRect(ctx, 62, 110, 68, 43, 7, rgba('#6b432d', 0.42), rgba('#5e3d2b', 0.85), 2.8);
  fillRoundedRect(ctx, 66, 114, 60, 35, 5, rgba('#c48c57', 0.36), rgba('#e2b076', 0.6), 1.6);
  fillRoundedRect(ctx, 62, 158, 68, 22, 5, rgba('#744a31', 0.46), rgba('#5e3d2b', 0.85), 2.8);
  ctx.restore();
  arch();
  setInk(ctx, 5, '#3b2d25', 1);
  ctx.stroke();
  ellipse(ctx, 137, 119, 6, 6, '#f1ce76', '#5c412e', 2.4);
  ellipse(ctx, 135.5, 117.5, 2, 2, '#fff6c7');
  fillRoundedRect(ctx, 14, 176, width - 28, 12, 5, makeLinearGradient(ctx, 0, 176, 0, 188, [[0, '#d8be95'], [1, '#8c7258']]), '#4d3c30', 3);
  ctx.fillStyle = makeLinearGradient(ctx, 0, 188, 0, 192, [[0, '#4b392e'], [1, '#2e241f']]);
  ctx.fillRect(0, 188, width, 4);
  const random = mulberry32(0x10220);
  for (let index = 0; index < 8; index += 1) {
    const x = 12 + random() * 24 + (index % 2) * 132;
    ellipse(ctx, x, 126 + random() * 46, 3, 1.7, rgba('#d7b47b', 0.36));
  }
}

function drawCanopyBlob(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  light: string,
  base: string,
  shadow: string,
  lineWidth = 6
): void {
  drawOrganicBlob(ctx, cx + 4, cy + 7, rx * 1.01, ry * 1.01, seed, rgba('#3b342c', 0.2), '', 0, 13);
  const gradient = makeRadialGradient(ctx, cx - rx * 0.32, cy - ry * 0.4, rx * 0.08, Math.max(rx, ry) * 1.18, [
    [0, light],
    [0.42, base],
    [1, shadow]
  ]);
  drawOrganicBlob(ctx, cx, cy, rx, ry, seed, gradient, INK, lineWidth, 13);
  drawOrganicBlob(ctx, cx - rx * 0.24, cy - ry * 0.28, rx * 0.46, ry * 0.4, seed + 17, rgba(light, 0.36), '', 0, 10);
  drawOrganicBlob(ctx, cx + rx * 0.3, cy + ry * 0.35, rx * 0.46, ry * 0.38, seed + 31, rgba(shadow, 0.28), '', 0, 10);
  const random = mulberry32(seed * 71 + 13);
  for (let index = 0; index < 7; index += 1) {
    const angle = (index / 7) * TAU + random() * 0.55;
    const distance = 0.68 + random() * 0.22;
    const leafX = cx + Math.cos(angle) * rx * distance;
    const leafY = cy + Math.sin(angle) * ry * distance;
    const leafLength = Math.max(12, rx * (0.28 + random() * 0.16));
    const outward = Math.atan2(Math.sin(angle) * ry, Math.cos(angle) * rx);
    drawLeaf(ctx, leafX, leafY, leafLength, leafLength * 0.42, outward + (random() - 0.5) * 0.6, index % 2 === 0 ? rgba(light, 0.62) : rgba(shadow, 0.56), rgba(INK, 0.34), 1.8);
  }
  for (let index = 0; index < 5; index += 1) {
    const hx = cx - rx * 0.36 + random() * rx * 0.9;
    const hy = cy - ry * 0.44 + random() * ry * 0.62;
    ctx.save();
    setInk(ctx, 2.2, rgba('#f6f0bd', 0.38));
    ctx.beginPath();
    ctx.arc(hx, hy, 4 + random() * 6, -2.4, -0.55);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTrunk(ctx: Ctx, cx: number, topY: number, baseY: number, width: number, variant: number): void {
  const topHalf = width * 0.36;
  const baseHalf = width * 0.62;
  const trunkPath = (): void => {
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, topY);
    ctx.bezierCurveTo(cx - topHalf * 1.15, topY + 42, cx - baseHalf * 0.92, baseY - 42, cx - baseHalf, baseY - 8);
    ctx.quadraticCurveTo(cx - baseHalf - 18, baseY + 3, cx - baseHalf - 34, baseY + 9);
    ctx.quadraticCurveTo(cx - baseHalf - 5, baseY + 16, cx - baseHalf * 0.58, baseY + 8);
    ctx.quadraticCurveTo(cx, baseY + 18, cx + baseHalf * 0.58, baseY + 8);
    ctx.quadraticCurveTo(cx + baseHalf + 5, baseY + 16, cx + baseHalf + 32, baseY + 7);
    ctx.quadraticCurveTo(cx + baseHalf + 16, baseY, cx + baseHalf, baseY - 8);
    ctx.bezierCurveTo(cx + baseHalf * 0.92, baseY - 42, cx + topHalf * 1.15, topY + 42, cx + topHalf, topY);
    ctx.closePath();
  };
  ctx.save();
  trunkPath();
  ctx.fillStyle = makeLinearGradient(ctx, cx - baseHalf, 0, cx + baseHalf, 0, [
    [0, '#70482f'],
    [0.28, variant === 2 ? '#a87450' : '#9c6d47'],
    [0.66, variant === 3 ? '#8e6142' : '#7e5337'],
    [1, '#4e3426']
  ]);
  ctx.fill();
  setInk(ctx, 7, INK, 1);
  ctx.stroke();
  ctx.clip();
  const random = mulberry32(0x1440 + variant * 67);
  for (let index = 0; index < 19; index += 1) {
    const x = cx - baseHalf + random() * baseHalf * 2;
    const y = topY + 14 + random() * (baseY - topY - 12);
    const length = 18 + random() * 30;
    ctx.save();
    setInk(ctx, 2.4 + random() * 1.4, index % 3 === 0 ? '#d19a65' : '#4d3122', 0.38 + random() * 0.2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 5 + random() * 5, y + length * 0.45, x + (random() - 0.5) * 7, y + length);
    ctx.stroke();
    ctx.restore();
  }
  ellipse(ctx, cx + baseHalf * 0.18, topY + 70, 8, 13, rgba('#4d3022', 0.46), rgba('#3b2b22', 0.56), 2.2, -0.2);
  ellipse(ctx, cx - baseHalf * 0.28, topY + 66, 5, 4, rgba('#d6a473', 0.44));
  ctx.restore();
  ellipse(ctx, cx - baseHalf * 0.32, baseY - 10, 15, 22, rgba('#617b4d', 0.62), rgba('#475e3f', 0.7), 2.4, -0.3);
  ellipse(ctx, cx + baseHalf * 0.44, baseY - 4, 10, 15, rgba('#779060', 0.52), rgba('#475e3f', 0.6), 2.2, 0.35);
}

function drawTree(ctx: Ctx, width: number, height: number, variant: number): void {
  const cx = width / 2;
  drawSoftShadow(ctx, cx + 4, 266, 84, 17, 0.28);
  if (variant === 1) {
    fillPolygon(ctx, [[cx - 38, 250], [cx - 12, 235], [cx - 8, 259]], '#7a5237', INK, 5.5);
    fillPolygon(ctx, [[cx + 30, 250], [cx + 8, 236], [cx + 5, 259]], '#765038', INK, 5.5);
  }
  drawTrunk(ctx, cx, variant === 1 ? 148 : 160, 256, variant === 1 ? 54 : 48, variant);

  const palettes = [
    ['#c7e196', '#69a35f', '#3d6f4d'],
    ['#d3e29b', '#568f64', '#2e5b4b'],
    ['#e2edbd', '#7fb496', '#477767'],
    ['#c7df9a', '#508e7a', '#2b5f5a']
  ];
  const [light, base, shadow] = palettes[variant % palettes.length];
  const backSeed = 0x1510 + variant * 29;

  const backBlobs: Array<[number, number, number, number]> = variant === 1
    ? [
        [76, 118, 43, 39], [181, 117, 43, 40], [95, 77, 44, 41], [163, 76, 44, 41],
        [129, 50, 48, 40], [55, 153, 35, 30], [201, 152, 35, 30], [128, 101, 53, 46]
      ]
    : [
        [77, 131, 44, 40], [181, 129, 45, 41], [93, 85, 46, 42], [164, 84, 46, 42],
        [128, 57, 51, 42], [63, 107, 35, 36], [193, 106, 36, 36], [128, 107, 57, 47]
      ];
  backBlobs.forEach(([bx, by, rx, ry], index) => {
    drawCanopyBlob(ctx, bx, by, rx, ry, backSeed + index * 7, light, base, shadow, 6.5);
  });

  const frontBlobs: Array<[number, number, number, number]> = variant === 1
    ? [
        [91, 109, 34, 29], [165, 105, 33, 29], [128, 73, 37, 30], [126, 111, 36, 29],
        [68, 141, 27, 23], [187, 140, 27, 23]
      ]
    : [
        [91, 116, 36, 30], [164, 114, 35, 30], [127, 83, 39, 32], [128, 122, 37, 29],
        [75, 146, 26, 22], [182, 145, 26, 22]
      ];
  frontBlobs.forEach(([bx, by, rx, ry], index) => {
    drawCanopyBlob(ctx, bx, by, rx, ry, backSeed + 170 + index * 11, light, base, shadow, 5.5);
  });

  const random = mulberry32(0x1660 + variant * 101);
  for (let index = 0; index < 26; index += 1) {
    const angle = random() * TAU;
    const radius = 0.56 + random() * 0.42;
    const lx = cx + Math.cos(angle) * 99 * radius;
    const ly = 106 + Math.sin(angle) * 82 * radius;
    const outward = Math.atan2(Math.sin(angle) * 82, Math.cos(angle) * 99);
    const length = 13 + random() * 12;
    drawLeaf(
      ctx,
      lx,
      ly,
      length,
      length * 0.46,
      outward + (random() - 0.5) * 0.9,
      index % 3 === 0 ? rgba(light, 0.62) : index % 3 === 1 ? rgba(base, 0.68) : rgba(shadow, 0.55),
      rgba(INK, 0.4),
      1.9
    );
  }

  for (let index = 0; index < 11; index += 1) {
    const hx = cx - 62 + random() * 124;
    const hy = 42 + random() * 94;
    ctx.save();
    setInk(ctx, 2.6, rgba('#f8f3bd', 0.44));
    ctx.beginPath();
    ctx.arc(hx, hy, 5 + random() * 8, -2.4, -0.7);
    ctx.stroke();
    ctx.restore();
  }

  if (variant === 0) {
    const positions: Array<[number, number, number]> = [[72, 110, 10], [143, 64, 9], [178, 130, 10], [112, 144, 8], [162, 96, 7], [96, 82, 7], [192, 108, 6]];
    positions.forEach(([fx, fy, size], index) => {
      drawBlossom(ctx, fx, fy, size, index % 2 === 0 ? '#fff7df' : '#f3cc82', '#d89b4d', index * 0.4, true);
    });
  } else if (variant === 1) {
    const fruits: Array<[number, number]> = [[74, 118], [98, 152], [132, 70], [157, 112], [182, 132], [119, 112], [88, 86], [164, 82], [198, 102], [142, 148], [63, 146]];
    fruits.forEach(([fx, fy], index) => {
      ellipse(ctx, fx + 2, fy + 3, 8.5, 8.5, rgba('#3a3026', 0.22));
      ellipse(ctx, fx, fy, 8, 8, makeRadialGradient(ctx, fx - 2.5, fy - 3, 1, 10, [[0, '#ffe89c'], [0.48, '#efb54e'], [1, '#bd743b']]), '#593b28', 2.8);
      ellipse(ctx, fx - 2.4, fy - 2.8, 2.4, 1.9, rgba('#fff8d8', 0.76));
      drawBlossom(ctx, fx + 4, fy - 9, 3.6, '#fff2c4', '#d8a34b', index * 0.5, false);
    });
  } else if (variant === 2) {
    const petals = ['#f4a790', '#f8cfbd', '#e98683', '#fff1d7'];
    const blossoms: Array<[number, number, number]> = [
      [64, 127, 11], [85, 93, 10], [115, 68, 12], [146, 78, 10], [180, 115, 12], [194, 146, 9],
      [124, 118, 11], [97, 149, 10], [153, 141, 10], [178, 80, 8], [73, 153, 8], [136, 52, 8]
    ];
    blossoms.forEach(([fx, fy, size], index) => {
      drawBlossom(ctx, fx + 2, fy + 3, size + 1.5, rgba('#3c322b', 0.18), rgba('#3c322b', 0.18), index * 0.7);
      drawBlossom(ctx, fx, fy, size, petals[index % petals.length], '#f1c766', index * 0.7, true);
    });
    for (let index = 0; index < 13; index += 1) {
      const px = 52 + random() * 152;
      const py = 42 + random() * 131;
      ellipse(ctx, px, py, 4.2, 2.5, index % 2 === 0 ? rgba('#f9d5c6', 0.85) : rgba('#f4a790', 0.78), '', 0, random() * Math.PI);
    }
  } else {
    const berries: Array<[number, number, number]> = [[70, 111, 9], [94, 88, 8], [122, 66, 9], [151, 80, 8], [180, 117, 9], [165, 148, 8], [119, 127, 9], [82, 151, 8], [194, 143, 7], [143, 50, 7], [104, 145, 7]];
    berries.forEach(([fx, fy, size], index) => {
      ellipse(ctx, fx + 2, fy + 3, size + 1, size, rgba('#38322a', 0.24));
      ellipse(ctx, fx, fy, size, size * 0.92, makeRadialGradient(ctx, fx - 2.6, fy - 3, 1, size + 2, [[0, '#ffe6a0'], [0.42, '#e99c60'], [1, '#b5534b']]), '#54382b', 2.6);
      ellipse(ctx, fx - 2.2, fy - 2.8, 2.6, 2, rgba('#fff6d8', 0.8));
      if (index % 3 === 0) drawSparkle(ctx, fx + 7, fy - 8, 4.5, rgba('#fff2b2', 0.86));
    });
    drawSparkle(ctx, 205, 82, 6, rgba('#fff0a8', 0.88));
    drawSparkle(ctx, 48, 94, 4.5, rgba('#fff0a8', 0.72));
  }

  for (let index = 0; index < 7; index += 1) {
    const gx = cx - 55 + index * 18 + (random() - 0.5) * 8;
    const length = 11 + random() * 11;
    drawLeaf(ctx, gx, 266, length, length * 0.34, -Math.PI / 2 + (random() - 0.5) * 0.9, index % 2 === 0 ? '#70945c' : '#89ab6c', rgba('#3f5839', 0.65), 2.2);
  }
  if (variant === 1) {
    ellipse(ctx, cx + 39, 260, 8, 4.8, '#d7b38a', INK, 2.4);
    fillRoundedRect(ctx, cx + 36, 260, 6, 8, 2.5, '#f3e2c2', INK, 2);
  }
}

function drawFlowerProp(ctx: Ctx, width: number, height: number, variant: number): void {
  const cx = width / 2;
  drawSoftShadow(ctx, cx, 125, 43, 10, 0.22);
  const random = mulberry32(0x1800 + variant * 71);
  for (let index = 0; index < 15; index += 1) {
    const x = cx - 44 + random() * 88;
    const y = 116 + random() * 12;
    const length = 16 + random() * 21;
    drawWrappedBlade(ctx, width, height, x, y, length, -Math.PI / 2 + (random() - 0.5) * 1.25, (random() - 0.5) * 8, index % 2 === 0 ? '#6d955b' : '#8eaf6c', 4, 0.8);
  }
  const palettes = [
    ['#f18e72', '#f5b191', '#d96c5e', '#f6d16d'],
    ['#f4d174', '#fbe6a4', '#e7ad4f', '#c47d45'],
    ['#dca8ca', '#efc9df', '#bf84b6', '#f5da8b']
  ];
  const [petal, petalLight, petalDark, center] = palettes[variant % palettes.length];
  const stems: Array<{ x: number; y: number; bend: number; radius: number; color: string }> = [
    { x: 67, y: 71, bend: -10, radius: 23, color: petal },
    { x: 103, y: 72, bend: 12, radius: 20, color: variant === 2 ? petalLight : petalDark },
    { x: 85, y: 47, bend: 4, radius: 24, color: petalLight }
  ];
  stems.forEach((stem, index) => {
    ctx.save();
    setInk(ctx, 8, INK, 1);
    ctx.beginPath();
    ctx.moveTo(cx + (index - 1) * 8, 119);
    ctx.quadraticCurveTo(cx + stem.bend, 95, stem.x, stem.y + 10);
    ctx.stroke();
    setInk(ctx, 4.5, '#71945f', 1);
    ctx.beginPath();
    ctx.moveTo(cx + (index - 1) * 8, 119);
    ctx.quadraticCurveTo(cx + stem.bend, 95, stem.x, stem.y + 10);
    ctx.stroke();
    ctx.restore();
    drawLeaf(ctx, cx + stem.bend * 0.35, 101 - index * 3, 25, 10, index % 2 === 0 ? -2.45 : -0.7, index % 2 === 0 ? '#82a96a' : '#648f59', INK, 3);
    drawLeaf(ctx, stem.x - 18, stem.y + 16, 18, 7.4, index % 2 === 0 ? 2.6 : 0.55, rgba('#a4c47e', 0.9), INK, 2.6);
    drawBlossom(ctx, stem.x + 2, stem.y + 4, stem.radius + 2, rgba('#3b342c', 0.2), rgba('#3b342c', 0.2), index * 0.6);
    drawBlossom(ctx, stem.x, stem.y, stem.radius, stem.color, center, index * 0.6, true);
    ctx.save();
    setInk(ctx, 2.5, rgba('#fff8e8', 0.58));
    ctx.beginPath();
    ctx.arc(stem.x - stem.radius * 0.28, stem.y - stem.radius * 0.35, stem.radius * 0.48, -2.5, -1.05);
    ctx.stroke();
    ctx.restore();
  });
  const buds: Array<[number, number, number]> = [[48, 91, 8], [119, 94, 9], [90, 76, 7]];
  buds.forEach(([bx, by, radius], index) => {
    ctx.save();
    setInk(ctx, 5.5, INK, 1);
    ctx.beginPath();
    ctx.moveTo(cx + (index - 1) * 10, 120);
    ctx.quadraticCurveTo(bx - 3, 105, bx, by + 4);
    ctx.stroke();
    setInk(ctx, 3, '#75975f', 1);
    ctx.stroke();
    ctx.restore();
    ellipse(ctx, bx, by, radius, radius * 1.15, index % 2 === 0 ? petal : petalDark, INK, 3.2, index * 0.5 - 0.5);
    ellipse(ctx, bx - 2, by - 2.5, radius * 0.38, radius * 0.3, rgba('#fff5d7', 0.72), '', 0, -0.5);
    drawLeaf(ctx, bx - 6, by + 5, 12, 5, 0.6, '#7da269', INK, 2.2);
  });
  drawSparkle(ctx, 41, 52, 6, rgba('#fff3bb', 0.78));
  drawSparkle(ctx, 116, 43, 5, rgba('#fff9df', 0.72));
  drawSparkle(ctx, 118, 62, 3.8, rgba('#f6d887', 0.68));
}

function drawRockProp(ctx: Ctx, width: number, height: number, variant: number): void {
  const cx = width / 2;
  drawSoftShadow(ctx, cx + 2, 116, 62, 15, 0.26);
  const palettes = [
    ['#d3cbb7', '#a79f8c', '#7c7568'],
    ['#c9c7bd', '#99988e', '#6f7069'],
    ['#d7c5a5', '#ae9777', '#806d59']
  ];
  const [light, mid, dark] = palettes[variant % palettes.length];
  fillPolygon(ctx, [[101, 108], [114, 82], [139, 89], [145, 110], [127, 119]], makeLinearGradient(ctx, 100, 82, 145, 118, [[0, light], [0.5, mid], [1, dark]]), INK, 5.5);
  fillPolygon(ctx, [[108, 91], [116, 85], [136, 91], [126, 97]], rgba('#fff5da', 0.5), '', 0);
  fillPolygon(ctx, [[22, 111], [31, 96], [50, 99], [56, 112], [42, 120]], makeLinearGradient(ctx, 22, 96, 56, 120, [[0, mid], [1, dark]]), INK, 5);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(35, 113);
  ctx.lineTo(40, 50);
  ctx.quadraticCurveTo(48, 31, 66, 34);
  ctx.quadraticCurveTo(90, 34, 105, 47);
  ctx.lineTo(121, 72);
  ctx.quadraticCurveTo(132, 91, 117, 108);
  ctx.quadraticCurveTo(113, 120, 91, 121);
  ctx.lineTo(52, 122);
  ctx.quadraticCurveTo(37, 121, 35, 113);
  ctx.closePath();
  ctx.fillStyle = makeLinearGradient(ctx, 38, 38, 118, 121, [[0, light], [0.45, mid], [1, dark]]);
  ctx.fill();
  setInk(ctx, 6, INK, 1);
  ctx.stroke();
  ctx.clip();
  fillPolygon(ctx, [[43, 57], [61, 39], [78, 42], [69, 66], [49, 77]], rgba('#fff7e2', 0.46), '', 0);
  fillPolygon(ctx, [[74, 40], [101, 50], [94, 77], [69, 67]], rgba(light, 0.4), '', 0);
  fillPolygon(ctx, [[98, 79], [120, 77], [118, 106], [87, 121], [68, 103]], rgba(dark, 0.5), '', 0);
  fillPolygon(ctx, [[44, 81], [68, 69], [82, 83], [73, 108], [48, 115]], rgba(mid, 0.34), '', 0);
  const random = mulberry32(0x1900 + variant * 47);
  for (let index = 0; index < 5; index += 1) {
    const sx = 47 + random() * 60;
    const sy = 45 + random() * 48;
    drawWrappedPath(ctx, width, height, sx, sy, [[0, 0], [6, 7], [2, 15], [9, 21]], rgba('#5c5345', 0.62), 2.8, 0.72);
  }
  const moss = variant === 2 ? '#9ca05e' : '#809b65';
  drawOrganicBlob(ctx, 56, 52, 22, 9, 0x1910 + variant, moss, rgba('#4e633e', 0.8), 2.6, 11);
  drawOrganicBlob(ctx, 48, 49, 10, 4, 0x1920 + variant, rgba('#c0cc84', 0.74), '', 0, 9);
  drawOrganicBlob(ctx, 108, 95, 15, 7, 0x1930 + variant, rgba(moss, 0.86), rgba('#4e633e', 0.74), 2.2, 9);
  ctx.restore();
  ctx.save();
  setInk(ctx, 3, rgba('#f8efd5', 0.42));
  ctx.beginPath();
  ctx.moveTo(45, 57);
  ctx.quadraticCurveTo(57, 40, 74, 42);
  ctx.stroke();
  ctx.restore();
  if (variant === 0) {
    drawBlossom(ctx, 32, 102, 7, '#f5a58e', '#f3d37c', 0.3, true);
    drawLeaf(ctx, 26, 110, 13, 5, -1.9, '#80a36c', INK, 2.2);
  } else if (variant === 1) {
    drawBlossom(ctx, 134, 98, 6, '#f7d889', '#e2a45d', 0.5, true);
    drawSparkle(ctx, 61, 67, 5, rgba('#fff6d2', 0.7));
  } else {
    drawLeaf(ctx, 95, 54, 15, 6, -0.8, '#8eaa68', INK, 2.2);
    drawBlossom(ctx, 112, 109, 6.5, '#f2b6c9', '#f3d37c', 0.2, true);
  }
  drawBlossom(ctx, 126, 86, 4.4, variant === 1 ? '#f2d078' : '#f4e4c3', '#dca456', 0, true);
}

function drawHalo(ctx: Ctx, cx: number, cy: number, radius: number, color: string, strength: number): void {
  ellipse(ctx, cx, cy, radius, radius, makeRadialGradient(ctx, cx, cy, 0, radius, [
    [0, rgba(color, strength)],
    [0.38, rgba(color, strength * 0.58)],
    [0.72, rgba(color, strength * 0.2)],
    [1, rgba(color, 0)]
  ]));
}

function drawRuneGlyph(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha = 1,
  rotation = 0,
  variant = 0
): void {
  const stroke = (lineWidth: number, strokeColor: string, strokeAlpha: number): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    setInk(ctx, lineWidth, strokeColor, strokeAlpha);
    ctx.beginPath();
    if (variant % 4 === 0) {
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.72, 0);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * 0.72, 0);
      ctx.closePath();
      ctx.moveTo(0, -size * 0.58);
      ctx.lineTo(0, size * 0.58);
      ctx.moveTo(-size * 0.3, -size * 0.14);
      ctx.lineTo(0, -size * 0.42);
      ctx.lineTo(size * 0.3, -size * 0.14);
    } else if (variant % 4 === 1) {
      ctx.moveTo(-size * 0.68, -size * 0.72);
      ctx.lineTo(size * 0.5, -size * 0.72);
      ctx.lineTo(-size * 0.44, 0);
      ctx.lineTo(size * 0.68, 0);
      ctx.lineTo(-size * 0.5, size * 0.72);
      ctx.lineTo(size * 0.55, size * 0.72);
    } else if (variant % 4 === 2) {
      ctx.arc(0, 0, size * 0.68, -Math.PI * 0.68, Math.PI * 0.72);
      ctx.moveTo(0, -size * 0.84);
      ctx.lineTo(0, size * 0.36);
      ctx.moveTo(-size * 0.52, size * 0.24);
      ctx.lineTo(0, size * 0.84);
      ctx.lineTo(size * 0.52, size * 0.24);
    } else {
      ctx.moveTo(-size * 0.72, size * 0.55);
      ctx.lineTo(0, -size * 0.72);
      ctx.lineTo(size * 0.72, size * 0.55);
      ctx.moveTo(-size * 0.35, size * 0.08);
      ctx.lineTo(size * 0.35, size * 0.08);
      ctx.moveTo(0, -size * 0.25);
      ctx.lineTo(0, size * 0.72);
    }
    ctx.stroke();
    ctx.restore();
  };
  stroke(size * 0.52, color, alpha * 0.2);
  stroke(Math.max(2.4, size * 0.16), color, alpha);
}

function drawSignProp(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  drawSoftShadow(ctx, cx, 188, 48, 11, 0.24);
  fillPolygon(ctx, [[cx - 10, 104], [cx + 10, 104], [cx + 13, 188], [cx - 14, 188]], makeLinearGradient(ctx, cx - 14, 0, cx + 14, 0, [[0, '#b08052'], [0.42, '#885b3a'], [1, '#5f3e2d']]), INK, 6);
  ctx.save();
  setInk(ctx, 2.8, rgba('#5e3d2b', 0.64));
  for (let index = 0; index < 5; index += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - 6 + (index % 2) * 4, 112 + index * 14);
    ctx.quadraticCurveTo(cx + 2, 118 + index * 14, cx + 7, 128 + index * 14);
    ctx.stroke();
  }
  ctx.restore();
  drawLeaf(ctx, cx - 10, 184, 24, 9, -2.8, '#759b62', INK, 3);
  drawLeaf(ctx, cx + 9, 185, 22, 8, -0.35, '#8ab071', INK, 3);
  drawBlossom(ctx, cx - 20, 181, 8, '#f3b09a', '#f3d27c', 0.3, true);
  drawBlossom(ctx, cx + 23, 183, 6.5, '#f6dc8c', '#dc9d58', 0.7, true);

  fillRoundedRect(ctx, 20, 43, 136, 84, 15, rgba('#3d3027', 0.28), '', 0);
  fillRoundedRect(ctx, 17, 37, 140, 84, 15, makeLinearGradient(ctx, 20, 37, 140, 121, [
    [0, '#efd5a0'],
    [0.42, '#cfaa72'],
    [1, '#9c724b']
  ]), '#40332a', 7);
  ctx.save();
  roundedRectPath(ctx, 22, 42, 130, 74, 11);
  ctx.clip();
  drawMottles(ctx, width, height, 0x1a10, 14, ['#fff0c9', '#825e40', '#b88a59'], 18, 48, 0.18);
  drawLine(ctx, 20, 78, 156, 78, rgba('#6c4a33', 0.42), 3);
  drawLine(ctx, 20, 81, 156, 81, rgba('#f8deb0', 0.38), 2);
  ctx.restore();
  fillPolygon(ctx, [[17, 104], [34, 121], [17, 121]], '#6d6259', INK, 4);
  fillPolygon(ctx, [[157, 104], [140, 121], [157, 121]], '#6d6259', INK, 4);
  fillPolygon(ctx, [[17, 37], [34, 37], [17, 54]], '#7c6c5d', INK, 4);
  fillPolygon(ctx, [[157, 37], [140, 37], [157, 54]], '#7c6c5d', INK, 4);
  [[27, 47], [147, 47], [27, 111], [147, 111]].forEach(([rx, ry]) => {
    ellipse(ctx, rx, ry, 3.3, 3.3, '#e6c77e', INK, 1.8);
    ellipse(ctx, rx - 1, ry - 1, 1.1, 1.1, '#fff6cb');
  });
  ctx.save();
  setInk(ctx, 4.2, rgba('#61432f', 0.85));
  ctx.beginPath();
  ctx.moveTo(43, 59);
  ctx.quadraticCurveTo(78, 55, 128, 59);
  ctx.moveTo(43, 72);
  ctx.quadraticCurveTo(70, 70, 113, 73);
  ctx.moveTo(43, 86);
  ctx.quadraticCurveTo(67, 84, 98, 86);
  ctx.stroke();
  setInk(ctx, 1.8, rgba('#fff1c7', 0.72));
  ctx.beginPath();
  ctx.moveTo(43, 60.5);
  ctx.quadraticCurveTo(76, 57, 125, 60.5);
  ctx.stroke();
  ctx.restore();
  drawBlossom(ctx, 137, 95, 7.5, '#f1a28c', '#f4d37b', 0.5, true);
  fillRoundedRect(ctx, cx - 18, 184, 36, 8, 3.5, makeLinearGradient(ctx, 0, 184, 0, 192, [[0, '#c8ad7f'], [1, '#735a43']]), INK, 3);
}

function drawLampProp(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  drawHalo(ctx, cx, 68, 82, '#f3d176', 0.26);
  drawHalo(ctx, cx, 68, 45, '#ffe9a3', 0.3);
  drawSoftShadow(ctx, cx, 234, 35, 10, 0.25);
  fillRoundedRect(ctx, cx - 28, 222, 56, 15, 7, makeLinearGradient(ctx, 0, 222, 0, 237, [[0, '#8d806c'], [1, '#4b423a']]), '#342c27', 5.5);
  fillRoundedRect(ctx, cx - 20, 209, 40, 17, 6, makeLinearGradient(ctx, cx - 20, 0, cx + 20, 0, [[0, '#766b5e'], [0.45, '#b4a187'], [1, '#574e45']]), '#342c27', 5);
  fillPolygon(ctx, [[cx - 9, 212], [cx + 9, 212], [cx + 5, 105], [cx - 5, 105]], makeLinearGradient(ctx, cx - 9, 0, cx + 9, 0, [[0, '#5b5249'], [0.42, '#8f806d'], [1, '#3d3631']]), '#302a26', 5);
  drawLine(ctx, cx - 2, 204, cx - 1.5, 112, rgba('#e5d5b7', 0.46), 2.2);
  fillRoundedRect(ctx, cx - 12, 200, 24, 6, 3, '#c3a66b', '#3a312b', 3);
  fillRoundedRect(ctx, cx - 11, 106, 22, 7, 3, '#d6b76e', '#3a312b', 3);
  ctx.save();
  setInk(ctx, 7, '#342d28', 1);
  ctx.beginPath();
  ctx.moveTo(cx - 2, 115);
  ctx.bezierCurveTo(cx - 37, 108, cx - 38, 139, cx - 16, 132);
  ctx.bezierCurveTo(cx - 5, 128, cx - 9, 116, cx - 17, 120);
  ctx.moveTo(cx + 2, 115);
  ctx.bezierCurveTo(cx + 37, 108, cx + 38, 139, cx + 16, 132);
  ctx.bezierCurveTo(cx + 5, 128, cx + 9, 116, cx + 17, 120);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  setInk(ctx, 3, '#ba9d67', 0.9);
  ctx.beginPath();
  ctx.moveTo(cx - 2, 115);
  ctx.bezierCurveTo(cx - 37, 108, cx - 38, 139, cx - 16, 132);
  ctx.bezierCurveTo(cx - 5, 128, cx - 9, 116, cx - 17, 120);
  ctx.moveTo(cx + 2, 115);
  ctx.bezierCurveTo(cx + 37, 108, cx + 38, 139, cx + 16, 132);
  ctx.bezierCurveTo(cx + 5, 128, cx + 9, 116, cx + 17, 120);
  ctx.stroke();
  ctx.restore();
  fillPolygon(ctx, [[cx - 22, 48], [cx + 22, 48], [cx + 15, 32], [cx - 15, 32]], makeLinearGradient(ctx, cx - 22, 32, cx + 22, 48, [[0, '#c9a968'], [0.45, '#7c6b53'], [1, '#3f3831']]), '#302a26', 6);
  fillRoundedRect(ctx, cx - 24, 47, 48, 8, 4, '#b3935b', '#302a26', 4.5);
  fillRoundedRect(ctx, cx - 18, 57, 36, 32, 9, makeLinearGradient(ctx, cx - 18, 57, cx + 18, 89, [[0, '#fff1b4'], [0.5, '#f2cb68'], [1, '#dc9b52']]), '#332b26', 6);
  ellipse(ctx, cx - 5, 68, 7, 10, rgba('#fffbe0', 0.72), '', 0, -0.2);
  ellipse(ctx, cx + 8, 76, 4.5, 7, rgba('#ffe49a', 0.72), '', 0, 0.2);
  drawLine(ctx, cx, 57, cx, 89, rgba('#5e4931', 0.76), 3.4);
  drawLine(ctx, cx - 18, 73, cx + 18, 73, rgba('#5e4931', 0.72), 3);
  fillRoundedRect(ctx, cx - 23, 86, 46, 8, 4, makeLinearGradient(ctx, 0, 86, 0, 94, [[0, '#d0ae6c'], [1, '#69583f']]), '#302a26', 4.5);
  fillPolygon(ctx, [[cx - 9, 32], [cx + 9, 32], [cx + 4, 20], [cx - 4, 20]], '#b49258', '#302a26', 4.5);
  ellipse(ctx, cx, 18, 4.5, 4.5, '#f0cd77', '#302a26', 3);
  drawSparkle(ctx, cx + 27, 43, 5, rgba('#fff2b5', 0.86));
  drawSparkle(ctx, cx - 30, 88, 4.2, rgba('#f7d987', 0.76));
  drawSparkle(ctx, cx + 29, 114, 3.6, rgba('#fff5cb', 0.7));
}

function drawGrassTuft(
  ctx: Ctx,
  x: number,
  y: number,
  height: number,
  spread: number,
  colors: string[],
  seed: number,
  blades = 5
): void {
  const random = mulberry32(seed);
  for (let index = 0; index < blades; index += 1) {
    const t = blades === 1 ? 0.5 : index / (blades - 1);
    const offset = (t - 0.5) * spread;
    const length = height * (0.62 + random() * 0.46) * (1 - Math.abs(t - 0.5) * 0.4);
    const lean = offset * 0.9 + (random() - 0.5) * spread * 0.4;
    const tipX = x + offset + lean;
    const tipY = y - length;
    const midX = x + offset + lean * 0.35;
    const midY = y - length * 0.56;
    const color = colors[index % colors.length];
    ctx.save();
    setInk(ctx, Math.max(3, height * 0.14), rgba('#3f4f33', 0.42), 0.9);
    ctx.beginPath();
    ctx.moveTo(x + offset, y);
    ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.stroke();
    setInk(ctx, Math.max(1.8, height * 0.075), color, 1);
    ctx.beginPath();
    ctx.moveTo(x + offset, y);
    ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSoftGlow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, alpha: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ellipse(ctx, 0, 0, rx, rx, makeRadialGradient(ctx, 0, 0, 0, rx, [
    [0, rgba(color, alpha)],
    [0.4, rgba(color, alpha * 0.6)],
    [0.74, rgba(color, alpha * 0.22)],
    [1, rgba(color, 0)]
  ]));
  ctx.restore();
}

function drawCaveProp(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = 188;
  drawHalo(ctx, cx, 126, 102, '#5fc0b8', 0.2);
  drawSoftShadow(ctx, cx, baseY, 88, 18, 0.3);

  const moundPath = (): void => {
    ctx.beginPath();
    ctx.moveTo(18, 190);
    ctx.bezierCurveTo(16, 158, 30, 124, 50, 102);
    ctx.bezierCurveTo(62, 66, 88, 33, 120, 30);
    ctx.bezierCurveTo(152, 26, 178, 48, 190, 82);
    ctx.bezierCurveTo(204, 112, 211, 152, 204, 190);
    ctx.closePath();
  };

  ctx.save();
  moundPath();
  ctx.fillStyle = makeLinearGradient(ctx, 44, 34, 182, 188, [
    [0, '#dcc9a3'],
    [0.32, '#b6a07b'],
    [0.7, '#88745b'],
    [1, '#5c4f41']
  ]);
  ctx.fill();
  setInk(ctx, 7.5, INK);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  moundPath();
  ctx.clip();
  fillPolygon(ctx, [[64, 74], [116, 36], [150, 48], [122, 84], [82, 100]], rgba('#fff5d8', 0.34), '', 0);
  fillPolygon(ctx, [[150, 48], [186, 92], [191, 134], [158, 112], [128, 86]], rgba('#f2dcb4', 0.2), '', 0);
  fillPolygon(ctx, [[28, 164], [52, 108], [78, 124], [64, 180]], rgba('#4a3f34', 0.26), '', 0);
  fillPolygon(ctx, [[168, 118], [204, 158], [200, 190], [150, 190], [142, 152]], rgba('#493d32', 0.32), '', 0);
  const strata: Array<Array<[number, number]>> = [
    [[32, 146], [58, 132], [82, 136], [106, 122]],
    [[118, 44], [150, 58], [174, 56], [196, 80]],
    [[148, 158], [170, 142], [190, 148], [208, 140]],
    [[50, 174], [78, 160], [102, 166]],
    [[124, 176], [150, 168], [176, 176]]
  ];
  strata.forEach((points, index) => {
    drawWrappedPath(ctx, width, height, 0, 0, points, rgba(index % 2 === 0 ? '#4c3f33' : '#fff1cf', index % 2 === 0 ? 0.44 : 0.26), 3.2, 0.72);
  });
  drawWrappedPath(ctx, width, height, 0, 0, [[62, 58], [70, 72], [64, 86], [74, 98]], rgba('#4a3d31', 0.58), 3.4, 0.8);
  drawWrappedPath(ctx, width, height, 0, 0, [[170, 96], [162, 108], [168, 122], [158, 134]], rgba('#463a2f', 0.56), 3.2, 0.78);
  ctx.restore();

  ellipse(ctx, 110, 142, 66, 76, makeLinearGradient(ctx, 44, 66, 176, 206, [
    [0, '#c2ad87'],
    [0.45, '#948064'],
    [1, '#655645']
  ]), INK, 7.5);
  ellipse(ctx, 110, 146, 50, 63, makeLinearGradient(ctx, 70, 94, 150, 204, [
    [0, '#1e1b1a'],
    [0.5, '#2d2723'],
    [1, '#42392f']
  ]), INK, 6.5);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(110, 148, 46, 58, 0, 0, TAU);
  ctx.clip();
  drawSoftGlow(ctx, 112, 186, 62, 46, '#64bfb5', 0.52);
  ellipse(ctx, 130, 122, 42, 44, rgba('#0f0d0c', 0.52));
  fillPolygon(ctx, [[74, 96], [92, 100], [84, 126]], '#4f4438', rgba('#2a231e', 0.8), 2.4);
  fillPolygon(ctx, [[96, 92], [112, 98], [104, 121]], '#5b4e40', rgba('#2a231e', 0.8), 2.4);
  fillPolygon(ctx, [[122, 94], [142, 100], [133, 128]], '#4b4035', rgba('#2a231e', 0.8), 2.4);
  fillPolygon(ctx, [[76, 188], [88, 158], [98, 184]], makeLinearGradient(ctx, 76, 158, 98, 190, [[0, '#b8fff1'], [0.5, '#5cc2bb'], [1, '#2f7f84']]), '#274f55', 2.6);
  fillPolygon(ctx, [[88, 194], [98, 168], [108, 196]], makeLinearGradient(ctx, 88, 168, 108, 196, [[0, '#d4fff5'], [0.55, '#73d0c4'], [1, '#399196']]), '#274f55', 2.6);
  fillPolygon(ctx, [[128, 196], [138, 174], [148, 196]], makeLinearGradient(ctx, 128, 174, 148, 196, [[0, '#b3f3e8'], [1, '#39898d']]), '#274f55', 2.4);
  ellipse(ctx, 100, 143, 3.4, 4.4, rgba('#ffe68f', 0.95));
  ellipse(ctx, 121, 143, 3.4, 4.4, rgba('#ffe68f', 0.95));
  drawSparkle(ctx, 100, 141, 4.6, rgba('#fff3b5', 0.6));
  drawSparkle(ctx, 121, 141, 4.6, rgba('#fff3b5', 0.6));
  ctx.restore();
  drawSparkle(ctx, 86, 180, 5, rgba('#c4fff5', 0.78));
  drawSparkle(ctx, 136, 178, 4, rgba('#fff0b2', 0.72));

  const archStones: Array<{ pts: Array<[number, number]>; fill: string }> = [
    { pts: [[95, 61], [125, 61], [121, 82], [99, 82]], fill: '#d9c49c' },
    { pts: [[62, 80], [88, 62], [96, 78], [74, 96]], fill: '#c8b28b' },
    { pts: [[132, 62], [160, 84], [146, 99], [122, 78]], fill: '#a99474' },
    { pts: [[43, 108], [62, 90], [75, 109], [56, 132]], fill: '#bca883' },
    { pts: [[160, 94], [178, 116], [164, 136], [144, 112]], fill: '#988468' },
    { pts: [[36, 142], [52, 134], [60, 162], [44, 176]], fill: '#a08b6d' },
    { pts: [[164, 140], [182, 146], [174, 178], [156, 168]], fill: '#8b785f' }
  ];
  archStones.forEach(({ pts, fill }, index) => {
    fillPolygon(ctx, pts, makeLinearGradient(ctx, pts[0][0], pts[0][1], pts[2][0], pts[2][1], [[0, '#f2e1bc'], [0.45, fill], [1, '#786851']]), INK, 4.6);
    if (index === 0) {
      drawRuneGlyph(ctx, 110, 71, 7.5, '#6c5840', 0.84, 0, 1);
    }
  });
  drawSparkle(ctx, 110, 66, 4.2, rgba('#fff2bd', 0.68));

  drawOrganicBlob(ctx, 74, 56, 34, 13, 0x2101, makeLinearGradient(ctx, 42, 44, 106, 70, [[0, '#b5d07f'], [1, '#6b9156']]), rgba('#3d5336', 0.88), 3.4, 12);
  drawOrganicBlob(ctx, 72, 52, 16, 5, 0x2105, rgba('#d9e9a4', 0.68), '', 0, 9);
  drawOrganicBlob(ctx, 158, 66, 27, 10, 0x2102, makeLinearGradient(ctx, 134, 58, 184, 76, [[0, '#9cbd73'], [1, '#5f8450']]), rgba('#3d5336', 0.84), 3, 11);
  drawOrganicBlob(ctx, 40, 150, 17, 22, 0x2103, '#7fa165', rgba('#3d5336', 0.8), 2.8, 9);
  drawOrganicBlob(ctx, 190, 146, 15, 23, 0x2104, '#91b271', rgba('#3d5336', 0.8), 2.8, 9);
  drawWrappedPath(ctx, width, height, 0, 0, [[164, 74], [172, 92], [166, 110], [174, 128]], '#5f8352', 4.6, 1);
  [[170, 92, 1], [167, 111, -1], [173, 127, 1]].forEach(([vx, vy, dir]) => {
    drawLeaf(ctx, vx, vy, 15, 6, dir > 0 ? 0.5 : 2.5, '#8fb36c', INK, 2.2);
  });
  drawLeaf(ctx, 52, 118, 16, 6, 2.5, '#95b772', INK, 2.2);
  drawBlossom(ctx, 102, 45, 8, '#f4a48c', '#f4d17b', 0.3, true);
  drawBlossom(ctx, 118, 51, 5.6, '#fff4da', '#dfae5d', 0.6, true);
  drawBlossom(ctx, 58, 170, 6.4, '#f6d487', '#d69a51', 0.2, true);
  drawGrassTuft(ctx, 34, 190, 21, 16, ['#7ea561', '#a6c17e', '#5f8854'], 0x2110, 6);
  drawGrassTuft(ctx, 180, 190, 23, 17, ['#88ad69', '#b0ca84', '#638c56'], 0x2111, 6);
  drawGrassTuft(ctx, 150, 195, 16, 12, ['#7fa461', '#9cba76'], 0x2112, 5);
  ellipse(ctx, 46, 194, 9, 5.2, '#c9b592', INK, 3);
  ellipse(ctx, 168, 196, 11, 5.6, '#b9a582', INK, 3);
  ellipse(ctx, 128, 198, 7, 4.2, '#d4c19c', INK, 2.6);
}

function drawAltarProp(ctx: Ctx, width: number, height: number, state: 'locked' | 'unlocked' | 'claimed'): void {
  const cx = width / 2;
  const unlocked = state !== 'locked';
  const claimed = state === 'claimed';
  const energy = claimed ? '#f1ca62' : unlocked ? '#67c7c1' : '#8d8578';
  const energyLight = claimed ? '#fff1b0' : unlocked ? '#c5fff3' : '#b9b2a4';
  const runeColor = claimed ? '#ffe59a' : unlocked ? '#a4efe5' : '#696257';

  if (unlocked) {
    drawHalo(ctx, cx, 100, 104, energy, claimed ? 0.42 : 0.36);
    drawSoftGlow(ctx, cx, 74, 56, 64, energyLight, 0.3);
  } else {
    drawSoftGlow(ctx, cx, 120, 84, 66, '#7c8794', 0.16);
  }
  drawSoftShadow(ctx, cx, 204, 90, 18, 0.3);

  const drawMonolith = (side: -1 | 1): void => {
    const x = cx + side * 78;
    const topY = side < 0 ? 82 : 96;
    const pts: Array<[number, number]> = [
      [x - 18, 166], [x - 15, topY + 14], [x - 5, topY], [x + 9, topY + 6],
      [x + 17, topY + 26], [x + 19, 166]
    ];
    fillPolygon(ctx, pts, makeLinearGradient(ctx, x - 18, topY, x + 18, 166, [
      [0, unlocked ? '#cdbd9c' : '#9f9788'],
      [0.44, '#96846a'],
      [1, '#635646']
    ]), INK, 6);
    fillPolygon(ctx, [[x - 12, topY + 20], [x - 3, topY + 6], [x + 2, topY + 22], [x - 8, topY + 48]], rgba('#fff3d2', 0.36), '', 0);
    drawRuneGlyph(ctx, x, (topY + 150) / 2, 9, runeColor, unlocked ? 0.95 : 0.45, side * 0.06, side < 0 ? 0 : 2);
    drawOrganicBlob(ctx, x - side * 9, topY + 12, 17, 7, 0x2210 + (side < 0 ? 0 : 11), '#89aa68', rgba('#3e5437', 0.82), 2.6, 9);
    drawWrappedPath(ctx, width, height, 0, 0, [[x + side * 11, topY + 36], [x + side * 5, topY + 54], [x + side * 12, topY + 72]], '#5f8352', 3.8, 0.95);
    drawLeaf(ctx, x + side * 8, topY + 54, 13, 5.4, side < 0 ? 2.4 : 0.6, '#8fb36c', INK, 2);
  };
  drawMonolith(-1);
  drawMonolith(1);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, 160, 60, Math.PI * 1.08, Math.PI * 1.92);
  setInk(ctx, unlocked ? 5 : 4, rgba(energy, unlocked ? 0.85 : 0.32));
  ctx.stroke();
  ctx.restore();

  fillRoundedRect(ctx, cx - 94, 176, 188, 30, 12, makeLinearGradient(ctx, 0, 176, 0, 208, [[0, '#9b8970'], [0.5, '#7e6d58'], [1, '#544839']]), INK, 6.5);
  fillRoundedRect(ctx, cx - 78, 160, 156, 28, 11, makeLinearGradient(ctx, 0, 160, 0, 190, [[0, '#c3b08d'], [0.52, '#a28e70'], [1, '#75654f']]), INK, 6);
  fillRoundedRect(ctx, cx - 62, 146, 124, 26, 10, makeLinearGradient(ctx, 0, 146, 0, 174, [[0, '#e7d5af'], [0.5, '#c5b08a'], [1, '#948064']]), INK, 6);
  fillRoundedRect(ctx, cx - 54, 149, 108, 5, 2.5, rgba('#fff8e2', 0.5), '', 0);
  fillRoundedRect(ctx, cx - 70, 163, 140, 5, 2.5, rgba('#fff5d9', 0.38), '', 0);
  drawWrappedPath(ctx, width, height, 0, 0, [[cx - 88, 188], [cx - 74, 182], [cx - 66, 192], [cx - 54, 187]], rgba('#3e342a', 0.55), 3, 0.8);
  drawWrappedPath(ctx, width, height, 0, 0, [[cx + 44, 168], [cx + 56, 174], [cx + 50, 184], [cx + 64, 190]], rgba('#3e342a', 0.48), 2.8, 0.78);
  drawRuneGlyph(ctx, cx - 72, 174, 6, runeColor, unlocked ? 0.9 : 0.38, 0, 1);
  drawRuneGlyph(ctx, cx + 72, 174, 6, runeColor, unlocked ? 0.9 : 0.38, 0, 3);

  fillPolygon(ctx, [[cx - 34, 148], [cx - 26, 130], [cx + 26, 130], [cx + 34, 148]], makeLinearGradient(ctx, cx - 34, 130, cx + 34, 148, [[0, '#decba7'], [0.5, '#b8a482'], [1, '#857259']]), INK, 5.5);
  fillRoundedRect(ctx, cx - 22, 106, 44, 28, 6, makeLinearGradient(ctx, cx - 22, 106, cx + 22, 134, [[0, '#cdb993'], [0.5, '#a28f71'], [1, '#74634e']]), INK, 5.5);
  fillRoundedRect(ctx, cx - 31, 100, 62, 12, 5.5, makeLinearGradient(ctx, 0, 100, 0, 112, [[0, '#eddcb7'], [0.55, '#c2ae89'], [1, '#8b795e']]), INK, 5.5);
  fillRoundedRect(ctx, cx - 24, 102, 48, 3.4, 1.7, rgba('#fff7df', 0.62), '', 0);
  if (unlocked) {
    ellipse(ctx, cx, 108, 41, 9, rgba(energy, claimed ? 0.34 : 0.24));
    drawRuneGlyph(ctx, cx, 120, 7.5, runeColor, 0.95, 0, claimed ? 3 : 1);
  } else {
    drawRuneGlyph(ctx, cx, 120, 7.5, runeColor, 0.42, 0, 0);
  }

  const relicY = unlocked ? 64 : 72;
  if (unlocked) {
    ctx.save();
    ctx.strokeStyle = rgba(energyLight, claimed ? 0.68 : 0.56);
    ctx.lineWidth = 3.4;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, relicY, 45, 14, -0.16, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = rgba(energy, 0.72);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(cx, relicY, 38, 12, 0.38, 0, TAU);
    ctx.stroke();
    ctx.restore();
    const crystalPts: Array<[number, number]> = [
      [cx, relicY - 38], [cx + 22, relicY - 12], [cx + 14, relicY + 26], [cx, relicY + 36],
      [cx - 14, relicY + 26], [cx - 22, relicY - 12]
    ];
    fillPolygon(ctx, crystalPts, makeLinearGradient(ctx, cx - 22, relicY - 36, cx + 20, relicY + 34, claimed ? [
      [0, '#fff8cf'], [0.35, '#f7d36d'], [0.72, '#d99a3c'], [1, '#a8672f']
    ] : [
      [0, '#e8fffa'], [0.35, '#7fe0d2'], [0.72, '#3b9ea5'], [1, '#266d7d']
    ]), INK, 5.5);
    fillPolygon(ctx, [[cx, relicY - 38], [cx - 22, relicY - 12], [cx - 4, relicY - 2]], rgba('#ffffff', claimed ? 0.72 : 0.56), '', 0);
    fillPolygon(ctx, [[cx, relicY - 38], [cx + 22, relicY - 12], [cx, relicY - 4]], rgba(energyLight, 0.52), '', 0);
    fillPolygon(ctx, [[cx - 22, relicY - 12], [cx - 14, relicY + 26], [cx - 4, relicY - 2]], rgba('#193f48', 0.22), '', 0);
    fillPolygon(ctx, [[cx + 22, relicY - 12], [cx + 14, relicY + 26], [cx, relicY - 4]], rgba('#173a42', 0.3), '', 0);
    drawLine(ctx, cx, relicY - 30, cx, relicY + 26, rgba('#ffffff', 0.5), 2.6);
    drawSparkle(ctx, cx - 26, relicY - 26, 7, rgba(energyLight, 0.92));
    drawSparkle(ctx, cx + 29, relicY + 4, 5.4, rgba(energyLight, 0.82));
    drawSparkle(ctx, cx + 12, relicY - 46, 4.8, rgba('#fff7d5', 0.8));
    if (claimed) {
      drawBlossom(ctx, cx - 17, relicY + 12, 5.5, '#fff1c2', '#e1a847', 0.4, false);
      drawBlossom(ctx, cx + 18, relicY - 18, 5, '#ffe7a3', '#dc9c42', 0.9, false);
    }
  } else {
    ellipse(ctx, cx + 3, relicY + 6, 35, 35, rgba('#2e2b27', 0.26));
    ellipse(ctx, cx, relicY, 33, 33, makeRadialGradient(ctx, cx - 10, relicY - 11, 3, 44, [
      [0, '#b9b3a6'], [0.48, '#837e73'], [0.82, '#5c584f'], [1, '#44413b']
    ]), INK, 6);
    ellipse(ctx, cx, relicY, 25, 25, rgba('#3c3934', 0.4));
    ctx.save();
    setInk(ctx, 9, '#3f3b36', 0.92);
    ctx.beginPath();
    ctx.moveTo(cx - 22, relicY - 20);
    ctx.lineTo(cx + 22, relicY + 20);
    ctx.moveTo(cx + 22, relicY - 20);
    ctx.lineTo(cx - 22, relicY + 20);
    ctx.stroke();
    setInk(ctx, 3.2, '#aba393', 0.74);
    ctx.beginPath();
    ctx.moveTo(cx - 22, relicY - 22);
    ctx.lineTo(cx + 20, relicY + 18);
    ctx.moveTo(cx + 22, relicY - 22);
    ctx.lineTo(cx - 20, relicY + 18);
    ctx.stroke();
    ctx.restore();
    ellipse(ctx, cx, relicY, 8, 8, '#4a4640', '#2f2c28', 3);
    drawRuneGlyph(ctx, cx, relicY, 6.2, '#c2bbad', 0.4, 0.2, 2);
    drawWrappedPath(ctx, width, height, 0, 0, [[cx - 16, relicY - 26], [cx - 10, relicY - 12], [cx - 18, relicY + 2], [cx - 8, relicY + 14]], rgba('#2f2b27', 0.62), 3.2, 0.85);
    drawOrganicBlob(ctx, cx - 25, relicY + 18, 11, 7, 0x2220, '#809768', rgba('#3e5437', 0.78), 2.4, 9);
    drawLeaf(ctx, cx + 18, relicY + 18, 14, 5.6, 0.5, '#8ba66f', INK, 2.2);
    drawLeaf(ctx, cx - 24, relicY - 18, 12, 5, 2.7, '#7f9d68', INK, 2);
  }

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, 152, 48, 10.5, 0, 0, TAU);
  setInk(ctx, unlocked ? 3.6 : 2.8, rgba(energy, unlocked ? 0.86 : 0.42));
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, 152, 37, 7.5, 0, 0, TAU);
  setInk(ctx, 2.2, rgba(energyLight, unlocked ? 0.8 : 0.34));
  ctx.stroke();
  ctx.restore();
  drawSparkle(ctx, cx - 56, 146, 4.6, rgba(energyLight, unlocked ? 0.8 : 0.36));
  drawSparkle(ctx, cx + 59, 146, 4, rgba(energyLight, unlocked ? 0.74 : 0.32));

  drawGrassTuft(ctx, 38, 202, 22, 17, ['#7fa362', '#a6c17e', '#5f8854'], 0x2221, 6);
  drawGrassTuft(ctx, 204, 202, 20, 15, ['#88ad69', '#acc77f', '#638c56'], 0x2222, 6);
  drawBlossom(ctx, 28, 196, 7, claimed ? '#f4d179' : '#f1a38c', '#f1cc73', 0.3, true);
  drawBlossom(ctx, 214, 197, 6.4, claimed ? '#ffe49a' : '#d9a9c9', '#e8b866', 0.7, true);
  drawOrganicBlob(ctx, 54, 207, 20, 7, 0x2223, rgba('#7a6954', 0.86), rgba('#4b3f33', 0.7), 2.4, 9);
}

function drawWaygateProp(ctx: Ctx, width: number, height: number, unlocked: boolean): void {
  const cx = width / 2;
  const ringY = 104;
  const energy = unlocked ? '#61c7bd' : '#8c8171';
  const energyLight = unlocked ? '#fff0ad' : '#cfc5b2';
  const stoneLight = unlocked ? '#d9cbae' : '#b7aa95';
  const stoneMid = unlocked ? '#9c917b' : '#807665';
  const stoneDark = unlocked ? '#655d50' : '#514a41';

  drawHalo(ctx, cx, ringY, unlocked ? 92 : 68, unlocked ? '#62cfc4' : '#8a8174', unlocked ? 0.34 : 0.14);
  if (unlocked) drawHalo(ctx, cx, ringY, 47, '#f4d379', 0.3);
  drawSoftShadow(ctx, cx, 198, 74, 15, unlocked ? 0.29 : 0.25);

  ellipse(ctx, cx, 197, 74, 18, makeLinearGradient(ctx, 0, 179, 0, 215, [[0, '#d7c4a0'], [0.48, '#a89270'], [1, '#6e5c47']]), INK, 5.5);
  ellipse(ctx, cx, 190, 59, 13.5, makeLinearGradient(ctx, 0, 177, 0, 204, [[0, '#f0dfbd'], [0.5, '#c4ae88'], [1, '#877257']]), INK, 4.8);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, 190, 53, 9.5, 0, 0, TAU);
  setInk(ctx, unlocked ? 3 : 2, rgba(energy, unlocked ? 0.76 : 0.36));
  ctx.stroke();
  ctx.restore();
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * TAU + 0.25;
    ellipse(ctx, cx + Math.cos(angle) * 38, 190 + Math.sin(angle) * 7, 3.4, 1.8, rgba(unlocked ? '#f6dd91' : '#6f6557', unlocked ? 0.75 : 0.55));
  }

  const pillar = (x: number, side: number): void => {
    const top = 82;
    const bottom = 188;
    fillRoundedRect(ctx, x - 15, top, 30, bottom - top, 7, makeLinearGradient(ctx, x - 15, 0, x + 15, 0, [
      [0, stoneLight],
      [0.38, stoneMid],
      [1, stoneDark]
    ]), INK, 5.5);
    fillRoundedRect(ctx, x - 20, top - 12, 40, 15, 6, makeLinearGradient(ctx, 0, top - 12, 0, top + 3, [[0, '#eee0bf'], [0.55, stoneMid], [1, stoneDark]]), INK, 4.5);
    fillRoundedRect(ctx, x - 19, bottom - 13, 38, 15, 5, makeLinearGradient(ctx, 0, bottom - 13, 0, bottom + 2, [[0, stoneLight], [0.52, stoneMid], [1, '#4c443a']]), INK, 4.5);
    drawLine(ctx, x - 9, top + 12, x - 9, bottom - 18, rgba('#fff6da', 0.42), 2.2);
    drawLine(ctx, x + 9, top + 12, x + 9, bottom - 18, rgba('#3f3730', 0.36), 2.4);
    drawRuneGlyph(ctx, x, top + 30, 5.4, unlocked ? '#f6d57d' : '#d0c5ad', unlocked ? 0.95 : 0.36, 0, side);
    drawRuneGlyph(ctx, x, top + 58, 5.8, unlocked ? '#ffe8a1' : '#c8bda7', unlocked ? 0.92 : 0.3, 0, side + 2);
    drawLine(ctx, x - 13, top + 72, x + 13, top + 72, rgba(unlocked ? '#d8b65f' : '#5b5247', 0.84), 4.2);
    drawLine(ctx, x - 13, top + 69, x + 13, top + 69, rgba('#fff2c8', unlocked ? 0.45 : 0.18), 1.5);
  };
  pillar(38, 0);
  pillar(width - 38, 1);

  ellipse(ctx, cx + 3, ringY + 8, 53, 54, rgba('#292521', 0.26));
  ellipse(ctx, cx, ringY, 51, 53, makeLinearGradient(ctx, cx - 42, ringY - 42, cx + 44, ringY + 48, [
    [0, stoneLight],
    [0.42, stoneMid],
    [1, stoneDark]
  ]), INK, 6.5);
  ellipse(ctx, cx, ringY, 39, 41, makeRadialGradient(ctx, cx - 10, ringY - 14, 4, 46, unlocked ? [
    [0, '#f9ffe7'],
    [0.26, '#86e0d4'],
    [0.62, '#328b96'],
    [1, '#183b4b']
  ] : [
    [0, '#979084'],
    [0.42, '#615b52'],
    [0.78, '#403b35'],
    [1, '#292622']
  ]), INK, 5);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, ringY, 35, 37, 0, 0, TAU);
  ctx.clip();
  if (unlocked) {
    const spinRandom = mulberry32(0x4a110);
    for (let arm = 0; arm < 4; arm += 1) {
      ctx.save();
      ctx.translate(cx, ringY);
      ctx.rotate(arm * (TAU / 4) + 0.3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(13, -7, 23, -17, 31, -31);
      ctx.bezierCurveTo(13, -23, 4, -15, 0, 0);
      ctx.fillStyle = rgba(arm % 2 === 0 ? '#e7fff9' : '#f8dc8b', 0.56);
      ctx.fill();
      ctx.restore();
    }
    for (let index = 0; index < 10; index += 1) {
      const angle = spinRandom() * TAU;
      const dist = 9 + spinRandom() * 24;
      drawSparkle(ctx, cx + Math.cos(angle) * dist, ringY + Math.sin(angle) * dist * 1.05, 2.2 + spinRandom() * 2.6, rgba(index % 2 === 0 ? '#fff9d8' : '#9cf4e7', 0.8));
    }
    ellipse(ctx, cx, ringY, 13, 15, makeRadialGradient(ctx, cx - 4, ringY - 5, 1, 17, [[0, '#fffde7'], [0.5, '#ffe590'], [1, 'rgba(239,190,83,0.15)']]));
    drawSparkle(ctx, cx, ringY, 11, rgba('#fffbe2', 0.97));
  } else {
    ellipse(ctx, cx, ringY + 4, 27, 30, rgba('#1f1c19', 0.42));
    ctx.save();
    setInk(ctx, 6.2, '#4a443c', 0.88);
    ctx.beginPath();
    ctx.moveTo(cx - 22, ringY - 22);
    ctx.lineTo(cx + 22, ringY + 22);
    ctx.moveTo(cx + 22, ringY - 22);
    ctx.lineTo(cx - 22, ringY + 22);
    ctx.stroke();
    ctx.restore();
    drawRuneGlyph(ctx, cx, ringY, 10.5, '#b9ae99', 0.46, 0.2, 2);
    drawWrappedPath(ctx, width, height, 0, 0, [[cx - 24, ringY - 6], [cx - 12, ringY + 2], [cx - 17, ringY + 15], [cx - 6, ringY + 26]], rgba('#26221e', 0.7), 3.5, 0.9);
  }
  ctx.restore();

  const segments = 8;
  for (let index = 0; index < segments; index += 1) {
    const start = (index / segments) * TAU + 0.06;
    const end = ((index + 1) / segments) * TAU - 0.06;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, ringY, 45, start, end);
    setInk(ctx, 10.5, INK, 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, ringY, 45, start, end);
    setInk(ctx, unlocked ? 6.2 : 5.2, index % 2 === 0 ? stoneLight : stoneMid, 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, ringY, 48, start + 0.08, end - 0.08);
    setInk(ctx, 1.8, rgba('#fff6dc', unlocked ? 0.62 : 0.26), 0.9);
    ctx.stroke();
    ctx.restore();
    const angle = start + (end - start) / 2;
    const runeX = cx + Math.cos(angle) * 45;
    const runeY = ringY + Math.sin(angle) * 45;
    if (index % 2 === 0) {
      drawRuneGlyph(ctx, runeX, runeY, 4.8, unlocked ? '#ffec9f' : '#d3c7ae', unlocked ? 0.95 : 0.38, angle + Math.PI / 2, index);
    }
  }

  if (unlocked) {
    ctx.save();
    setInk(ctx, 4.2, rgba('#fff4b6', 0.72));
    ctx.beginPath();
    ctx.ellipse(cx, ringY, 59, 60, -0.2, -0.7, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, ringY, 62, 63, 0.35, 2.2, 3.75);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    setInk(ctx, 2.6, rgba('#7fe6dc', 0.8));
    ctx.beginPath();
    ctx.moveTo(cx - 28, 172);
    ctx.quadraticCurveTo(cx, 163, cx + 28, 172);
    ctx.stroke();
    ctx.restore();
    drawSparkle(ctx, 15, 150, 5.8, rgba('#fff0ac', 0.9));
    drawSparkle(ctx, width - 14, 141, 5, rgba('#bffcf2', 0.86));
    drawSparkle(ctx, cx + 61, ringY - 46, 5.5, rgba('#fff6c9', 0.9));
    ellipse(ctx, cx, ringY - 32, 6.2, 11, makeLinearGradient(ctx, cx - 6, 0, cx + 6, 0, [[0, '#fffce6'], [0.5, '#78dcd1'], [1, '#2f7e87']]), '#37666d', 2.4, 0.15);
  } else {
    ctx.save();
    setInk(ctx, 5, '#4e463d', 0.82);
    for (let index = 0; index < 5; index += 1) {
      const lx = 63 + index * 19;
      ctx.beginPath();
      ctx.ellipse(lx, 104 - index * 2, 9, 5, 0.55, 0, TAU);
      ctx.stroke();
    }
    setInk(ctx, 2.6, '#a09786', 0.7);
    for (let index = 0; index < 5; index += 1) {
      const lx = 63 + index * 19;
      ctx.beginPath();
      ctx.ellipse(lx, 104 - index * 2, 9, 5, 0.55, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    drawWrappedPath(ctx, width, height, 0, 0, [[cx + 12, ringY - 26], [cx + 4, ringY - 12], [cx + 16, ringY - 3], [cx + 9, ringY + 12]], rgba('#2f2b26', 0.6), 3, 0.84);
    drawGrassTuft(ctx, 50, 190, 17, 15, ['#7d9c67', '#9bb17b', '#647f54'], 0x4a120, 5);
    drawGrassTuft(ctx, width - 48, 191, 16, 14, ['#819f6a', '#a2b884', '#687f55'], 0x4a121, 5);
  }

  drawGrassTuft(ctx, 20, 204, 21, 17, ['#7da064', '#a4bd80', '#5e8453'], 0x4a130, 6);
  drawGrassTuft(ctx, width - 20, 204, 19, 16, ['#84a769', '#a8c084', '#638656'], 0x4a131, 6);
  drawBlossom(ctx, 32, 199, 7, unlocked ? '#f8d987' : '#e9b1a0', '#f4d17a', 0.3, true);
  drawBlossom(ctx, width - 32, 200, 6.4, unlocked ? '#c7f2e6' : '#d8b7cc', '#edc66e', 0.7, true);
}

function drawWildHint(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  drawSoftGlow(ctx, cx, 29, 30, 30, '#ffd878', 0.26);
  drawSoftShadow(ctx, cx, 51, 13, 4, 0.18);
  fillPolygon(ctx, [[cx - 9, 46], [cx, 58], [cx + 9, 46]], makeLinearGradient(ctx, cx - 9, 46, cx + 9, 58, [[0, '#fff2c0'], [1, '#d9a64a']]), INK, 3.2);
  ellipse(ctx, cx, 28, 22, 22, makeRadialGradient(ctx, cx - 6, 21, 2, 26, [[0, '#fff7d6'], [0.5, '#ffe094'], [1, '#d89b44']]), INK, 4.4);
  ellipse(ctx, cx, 27, 16.5, 16.5, rgba('#fff9e6', 0.58), rgba('#f0bb5b', 0.9), 2);
  fillRoundedRect(ctx, cx - 3.5, 16, 7, 15, 3.5, makeLinearGradient(ctx, 0, 16, 0, 31, [[0, '#e87a61'], [1, '#b84e42']]), INK, 2.4);
  ellipse(ctx, cx, 36.5, 4.1, 4.1, '#c85f4a', INK, 2.4);
  ellipse(ctx, cx - 1.2, 35.3, 1.2, 1.2, rgba('#fff8e8', 0.76));
  drawSparkle(ctx, 12, 17, 4.5, rgba('#fff5c8', 0.9));
  drawSparkle(ctx, width - 11, 25, 3.8, rgba('#fff9de', 0.86));
  drawSparkle(ctx, cx + 20, 10, 3.2, rgba('#f6d378', 0.84));
}

function drawRoofTileField(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  palette: [string, string, string, string],
  rows = 5,
  columns = 10
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.fillStyle = makeLinearGradient(ctx, x, y, x + width * 0.35, y + height, [
    [0, palette[0]],
    [0.48, palette[1]],
    [1, palette[2]]
  ]);
  ctx.fillRect(x, y, width, height);
  const rowHeight = height / rows;
  const columnWidth = width / columns;
  for (let row = 0; row <= rows; row += 1) {
    const rowY = y + row * rowHeight;
    ctx.save();
    setInk(ctx, Math.max(2, rowHeight * 0.075), rgba('#4d3328', 0.48), 0.9);
    ctx.beginPath();
    ctx.moveTo(x, rowY);
    ctx.quadraticCurveTo(x + width * 0.5, rowY + rowHeight * 0.14, x + width, rowY);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    setInk(ctx, Math.max(1.3, rowHeight * 0.04), rgba('#ffe2b5', 0.38), 0.8);
    ctx.beginPath();
    ctx.moveTo(x, rowY + 2.2);
    ctx.quadraticCurveTo(x + width * 0.5, rowY + rowHeight * 0.14 + 2.2, x + width, rowY + 2.2);
    ctx.stroke();
    ctx.restore();
  }
  for (let row = 0; row < rows; row += 1) {
    const offset = row % 2 === 0 ? 0 : columnWidth * 0.5;
    for (let column = -1; column <= columns; column += 1) {
      const tx = x + column * columnWidth + offset;
      const ty = y + row * rowHeight;
      ctx.save();
      setInk(ctx, Math.max(1.8, columnWidth * 0.055), rgba('#4b3026', 0.36), 0.85);
      ctx.beginPath();
      ctx.moveTo(tx, ty + rowHeight * 0.2);
      ctx.quadraticCurveTo(tx + columnWidth * 0.08, ty + rowHeight * 0.76, tx + columnWidth * 0.5, ty + rowHeight * 0.88);
      ctx.quadraticCurveTo(tx + columnWidth * 0.92, ty + rowHeight * 0.76, tx + columnWidth, ty + rowHeight * 0.2);
      ctx.stroke();
      ctx.restore();
      ellipse(ctx, tx + columnWidth * 0.34, ty + rowHeight * 0.38, columnWidth * 0.24, rowHeight * 0.1, rgba('#fff5d9', 0.2), '', 0, -0.12);
    }
  }
  ctx.fillStyle = makeLinearGradient(ctx, x, y, x, y + height, [
    [0, rgba('#fff6dd', 0.16)],
    [0.45, rgba('#ffffff', 0)],
    [1, rgba(palette[3], 0.28)]
  ]);
  ctx.fillRect(x, y, width, height);
  ctx.restore();
}

function drawWarmWindow(
  ctx: Ctx,
  cx: number,
  cy: number,
  width: number,
  height: number,
  options: { arch?: boolean; frame?: string; inner?: string; cross?: boolean; shutters?: string } = {}
): void {
  const frame = options.frame ?? '#704a34';
  const inner = options.inner ?? '#4b8d89';
  const arch = options.arch ?? false;
  const top = cy - height / 2;
  const left = cx - width / 2;
  const path = (expand = 0): void => {
    const l = left - expand;
    const t = top - expand;
    const w = width + expand * 2;
    const h = height + expand * 2;
    ctx.beginPath();
    if (arch) {
      ctx.moveTo(l, t + h);
      ctx.lineTo(l, t + w * 0.5);
      ctx.arc(cx, t + w * 0.5, w * 0.5, Math.PI, 0, false);
      ctx.lineTo(l + w, t + h);
      ctx.closePath();
    } else {
      roundedRectPath(ctx, l, t, w, h, Math.min(12, w * 0.16));
    }
  };
  if (options.shutters) {
    [left - width * 0.31, left + width * 1.06].forEach((sx) => {
      fillRoundedRect(ctx, sx, top + 3, width * 0.25, height - 6, 4, makeLinearGradient(ctx, 0, top, 0, top + height, [[0, options.shutters ?? inner], [1, '#365955']]), INK, Math.max(2.5, width * 0.05));
      for (let slat = 1; slat < 5; slat += 1) {
        drawLine(ctx, sx + 3, top + slat * (height - 6) / 5, sx + width * 0.25 - 3, top + slat * (height - 6) / 5, rgba('#e7d5ad', 0.38), Math.max(1.2, width * 0.025));
      }
      ellipse(ctx, sx + width * 0.125, top + height * 0.5, 2, 2, '#e9c574', INK, 1.2);
    });
  }
  ctx.save();
  ctx.shadowColor = 'rgba(244, 190, 92, 0.42)';
  ctx.shadowBlur = Math.max(6, width * 0.16);
  path(0);
  ctx.fillStyle = makeRadialGradient(ctx, cx - width * 0.22, cy - height * 0.16, 1, Math.max(width, height) * 0.72, [
    [0, '#fff8cf'],
    [0.42, '#f8dc90'],
    [0.8, '#dc9b55'],
    [1, '#9f663f']
  ]);
  ctx.fill();
  ctx.restore();
  ctx.save();
  path(0);
  ctx.clip();
  ctx.fillStyle = makeLinearGradient(ctx, left, top, left + width, top + height, [
    [0, rgba(inner, 0.44)],
    [0.45, rgba('#fff3c2', 0.08)],
    [1, rgba('#8a5a3c', 0.32)]
  ]);
  ctx.fillRect(left, top, width, height);
  for (let index = 0; index < 3; index += 1) {
    const px = left + width * (0.1 + index * 0.32);
    ellipse(ctx, px, top + height * 0.72, width * 0.18, height * 0.2, rgba(index % 2 === 0 ? '#557f69' : '#c97a59', 0.26));
  }
  fillPolygon(ctx, [[left + width * 0.12, top + height * 0.14], [left + width * 0.46, top + height * 0.14], [left + width * 0.2, top + height * 0.76], [left + width * 0.04, top + height * 0.64]], rgba('#fffbe8', 0.24), '', 0);
  if (options.shutters) {
    ctx.fillStyle = rgba(options.shutters, 0.54);
    ctx.fillRect(left, top, width * 0.16, height);
    ctx.fillRect(left + width * 0.84, top, width * 0.16, height);
  }
  ctx.restore();
  path(3);
  ctx.fillStyle = frame;
  ctx.fill();
  path(0);
  setInk(ctx, Math.max(4.4, width * 0.085), INK, 1);
  ctx.stroke();
  path(-3);
  setInk(ctx, Math.max(2.6, width * 0.055), frame, 1);
  ctx.stroke();
  if (options.cross !== false) {
    drawLine(ctx, cx, top + 5, cx, top + height - 5, rgba(frame, 0.95), Math.max(3, width * 0.06));
    drawLine(ctx, cx, top + height * 0.48, left + 5, top + height * 0.48, rgba(frame, 0.95), Math.max(3, width * 0.06));
    drawLine(ctx, cx + 2, top + 7, cx + 2, top + height - 7, rgba('#fff1c7', 0.28), 1.4);
  }
  ellipse(ctx, cx - width * 0.22, cy - height * 0.14, width * 0.13, height * 0.08, rgba('#ffffff', 0.46), '', 0, -0.6);
  fillRoundedRect(ctx, left - width * 0.15, top + height + 3, width * 1.3, Math.max(5, height * 0.08), 3, makeLinearGradient(ctx, 0, top + height, 0, top + height + 10, [[0, '#fff0cb'], [0.55, '#c2a57b'], [1, '#775c44']]), INK, 3);
}

function drawWindowPlanter(ctx: Ctx, cx: number, y: number, width: number, accent: string): void {
  fillRoundedRect(ctx, cx - width / 2, y, width, 12, 4, makeLinearGradient(ctx, 0, y, 0, y + 12, [[0, '#b98152'], [0.5, '#8c5d3b'], [1, '#5f3e2c']]), INK, 3.4);
  drawLine(ctx, cx - width / 2 + 5, y + 3, cx + width / 2 - 5, y + 3, rgba('#f4c68d', 0.56), 1.8);
  const random = mulberry32(Math.floor(cx * 31 + y * 17));
  for (let index = 0; index < 6; index += 1) {
    const px = cx - width * 0.43 + (index / 5) * width * 0.86;
    const py = y - 2 - random() * 4;
    drawLeaf(ctx, px - 4, py + 3, 11, 4.2, -2.3 + random() * 0.7, index % 2 === 0 ? '#729a63' : '#92b278', INK, 1.8);
    drawLeaf(ctx, px + 4, py + 3, 10, 3.8, -0.75 + random() * 0.8, index % 2 === 0 ? '#86aa6d' : '#638b59', INK, 1.8);
    drawBlossom(ctx, px, py - 3 + (index % 2) * 3, 4.2 + random() * 1.6, index % 2 === 0 ? accent : '#fff1cd', index % 3 === 0 ? '#e7b756' : '#f1c86b', random() * TAU, true);
  }
}

function drawBuildingDoor(
  ctx: Ctx,
  cx: number,
  bottom: number,
  width: number,
  height: number,
  palette: [string, string, string],
  options: { arched?: boolean; double?: boolean; glass?: boolean } = {}
): void {
  const top = bottom - height;
  const left = cx - width / 2;
  const shape = (expand: number): void => {
    const l = left - expand;
    const t = top - expand;
    const w = width + expand * 2;
    const h = height + expand;
    ctx.beginPath();
    if (options.arched !== false) {
      ctx.moveTo(l, bottom);
      ctx.lineTo(l, t + w * 0.48);
      ctx.quadraticCurveTo(cx, t - w * 0.02, l + w, t + w * 0.48);
      ctx.lineTo(l + w, bottom);
      ctx.closePath();
    } else {
      roundedRectPath(ctx, l, t, w, h, 9);
    }
  };
  shape(8);
  ctx.fillStyle = makeLinearGradient(ctx, left - 8, 0, left + width + 8, 0, [[0, '#f4e6c7'], [0.48, '#c7b18a'], [1, '#7a644d']]);
  ctx.fill();
  setInk(ctx, 6, INK, 1);
  ctx.stroke();
  shape(0);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = makeLinearGradient(ctx, left, top, left + width, bottom, [
    [0, palette[0]],
    [0.48, palette[1]],
    [1, palette[2]]
  ]);
  ctx.fillRect(left, top, width, height);
  const panelCount = options.glass ? 2 : 4;
  for (let index = 0; index < panelCount; index += 1) {
    const py = top + height * (0.12 + (index / panelCount) * 0.76);
    fillRoundedRect(ctx, left + width * 0.12, py, width * 0.76, height * 0.15, 4, options.glass
      ? makeLinearGradient(ctx, left, py, left + width, py + height * 0.15, [[0, '#fff6c7'], [0.55, '#efcc7c'], [1, '#ba8a52']])
      : rgba('#4b3026', 0.24), options.glass ? '#f4deb2' : rgba('#4b3026', 0.54), 2.2);
    if (!options.glass) {
      drawLine(ctx, left + width * 0.2, py + 4, left + width * 0.8, py + 4, rgba('#f5c98e', 0.34), 1.6);
    }
  }
  if (options.glass) {
    fillPolygon(ctx, [[left + 10, top + 20], [left + width * 0.42, top + 20], [left + width * 0.2, bottom - 16], [left + 10, bottom - 30]], rgba('#fffbe8', 0.3), '', 0);
  }
  ctx.restore();
  if (options.double !== false) {
    drawLine(ctx, cx, top + 12, cx, bottom, INK, 5);
    drawLine(ctx, cx + 2, top + 16, cx + 2, bottom - 2, rgba('#fff2cb', 0.28), 1.6);
  }
  shape(0);
  setInk(ctx, 5.2, INK, 1);
  ctx.stroke();
  const knobX = options.double !== false ? cx - width * 0.1 : cx + width * 0.27;
  ellipse(ctx, knobX, top + height * 0.62, 5.2, 5.2, makeRadialGradient(ctx, knobX - 2, top + height * 0.62 - 2, 0.5, 6, [[0, '#fff4b2'], [0.6, '#e7b757'], [1, '#946c33']]), INK, 2.4);
  if (options.double !== false) {
    ellipse(ctx, cx + width * 0.1, top + height * 0.62, 5.2, 5.2, makeRadialGradient(ctx, cx + width * 0.1 - 2, top + height * 0.62 - 2, 0.5, 6, [[0, '#fff4b2'], [0.6, '#e7b757'], [1, '#946c33']]), INK, 2.4);
  }
  fillRoundedRect(ctx, left - 12, bottom - 5, width + 24, 10, 4, makeLinearGradient(ctx, 0, bottom - 5, 0, bottom + 5, [[0, '#e8d5b0'], [1, '#77614b']]), INK, 3.2);
}

function drawStoneStairs(ctx: Ctx, cx: number, baseY: number, width: number, steps = 3): void {
  for (let index = steps - 1; index >= 0; index -= 1) {
    const w = width + index * 20;
    const y = baseY + (steps - 1 - index) * 7;
    fillRoundedRect(ctx, cx - w / 2, y, w, 11, 4, makeLinearGradient(ctx, 0, y, 0, y + 11, [
      [0, index === 0 ? '#f4e3bd' : '#e7d4ad'],
      [0.5, '#cbb68d'],
      [1, index === steps - 1 ? '#695847' : '#8a755c']
    ]), INK, 3.6);
    drawLine(ctx, cx - w / 2 + 8, y + 3, cx + w / 2 - 8, y + 3, rgba('#fff7dd', 0.58), 1.7);
  }
}

function drawBrickCourses(ctx: Ctx, x: number, y: number, width: number, height: number, color: string, alpha = 0.28, rows = 5, columns = 9): void {
  const rowHeight = height / rows;
  for (let row = 0; row <= rows; row += 1) {
    const py = y + row * rowHeight;
    drawLine(ctx, x, py, x + width, py, rgba(color, alpha), 2.2);
    const offset = row % 2 === 0 ? 0 : (width / columns) * 0.5;
    for (let column = 0; column <= columns; column += 1) {
      const px = x + column * (width / columns) + offset;
      if (px <= x || px >= x + width) continue;
      drawLine(ctx, px, py, px, py + rowHeight, rgba(color, alpha * 0.82), 2);
    }
  }
}

function drawIvyCluster(ctx: Ctx, x: number, y: number, size: number, seed: number): void {
  const random = mulberry32(seed);
  ctx.save();
  setInk(ctx, 4.5, rgba('#3f593a', 0.76));
  ctx.beginPath();
  ctx.moveTo(x, y + size * 1.8);
  ctx.bezierCurveTo(x - size * 0.25, y + size * 0.8, x + size * 0.2, y + size * 0.4, x - size * 0.05, y - size * 0.3);
  ctx.stroke();
  ctx.restore();
  for (let index = 0; index < 10; index += 1) {
    const lx = x + (random() - 0.5) * size * 1.1;
    const ly = y + size * 0.7 - index * (size * 0.2) + (random() - 0.5) * size * 0.22;
    drawLeaf(ctx, lx, ly, size * (0.34 + random() * 0.18), size * (0.16 + random() * 0.08), random() * TAU, index % 3 === 0 ? '#a6c17d' : index % 3 === 1 ? '#759c64' : '#5f8558', rgba('#354a34', 0.76), 2);
  }
  drawBlossom(ctx, x + size * 0.2, y + size * 0.3, size * 0.15, '#f4c7a2', '#e9b556', 0.4, true);
}

function drawBuildingShadow(ctx: Ctx, cx: number, baseY: number, width: number): void {
  drawSoftShadow(ctx, cx, baseY, width * 0.45, 22, 0.27);
  ellipse(ctx, cx, baseY + 2, width * 0.43, 11, rgba('#3d342c', 0.22));
}

function drawHouseBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  const baseY = 390;
  drawBuildingShadow(ctx, cx, baseY, 470);

  fillRoundedRect(ctx, 414, 92, 48, 132, 5, makeLinearGradient(ctx, 414, 0, 462, 0, [
    [0, '#b76b55'], [0.3, '#dc9176'], [0.72, '#a85e4b'], [1, '#764438']
  ]), INK, 6);
  for (let row = 0; row < 6; row += 1) {
    drawLine(ctx, 418, 105 + row * 18, 458, 105 + row * 18, rgba('#5d3a2e', 0.46), 2.4);
    drawLine(ctx, 421 + (row % 2) * 15, 105 + row * 18, 421 + (row % 2) * 15, 122 + row * 18, rgba('#ffe4ba', 0.28), 1.6);
  }
  fillRoundedRect(ctx, 405, 81, 66, 15, 5, makeLinearGradient(ctx, 0, 81, 0, 96, [[0, '#f2e0bc'], [0.55, '#b99c76'], [1, '#7a614a']]), INK, 5);
  ctx.save();
  setInk(ctx, 4.5, rgba('#fff7e6', 0.62));
  ctx.beginPath();
  ctx.moveTo(438, 72);
  ctx.bezierCurveTo(418, 54, 466, 43, 447, 27);
  ctx.bezierCurveTo(469, 38, 474, 58, 453, 73);
  ctx.stroke();
  ctx.restore();

  fillRoundedRect(ctx, 142, 203, 316, 185, 16, makeLinearGradient(ctx, 142, 200, 458, 388, [
    [0, '#fff4d8'],
    [0.5, '#f0dcae'],
    [1, '#d0b481']
  ]), INK, 7);
  ctx.save();
  roundedRectPath(ctx, 150, 211, 300, 168, 10);
  ctx.clip();
  drawMottles(ctx, width, height, 0x5101, 18, ['#fff9e8', '#d8bd8a', '#e9d3a2'], 34, 88, 0.16);
  drawBrickCourses(ctx, 146, 342, 308, 50, '#9c704e', 0.26, 3, 10);
  ctx.fillStyle = 'rgba(128, 91, 62, 0.14)';
  ctx.fillRect(142, 350, 316, 40);
  ctx.restore();

  fillRoundedRect(ctx, 138, 350, 324, 44, 8, makeLinearGradient(ctx, 0, 350, 0, 394, [[0, '#ceb78e'], [0.6, '#a18867'], [1, '#6d5a45']]), INK, 5.5);
  drawBrickCourses(ctx, 144, 354, 312, 36, '#5d4a38', 0.5, 3, 9);
  drawLine(ctx, 158, 356, 442, 356, rgba('#fff3d2', 0.5), 2.4);

  const beam = (x1: number, y1: number, x2: number, y2: number, thick = 12): void => {
    drawLine(ctx, x1, y1, x2, y2, INK, thick + 5);
    drawLine(ctx, x1, y1, x2, y2, '#825b3e', thick);
    drawLine(ctx, x1 - 1, y1 - 2, x2 - 1, y2 - 2, rgba('#d7a36e', 0.5), Math.max(1.8, thick * 0.22));
  };
  beam(158, 226, 158, 350, 10);
  beam(442, 226, 442, 350, 10);
  beam(150, 233, 450, 233, 11);
  beam(150, 351, 450, 351, 10);
  beam(256, 235, 256, 350, 8);
  beam(344, 235, 344, 350, 8);
  [[172, 245], [428, 245], [172, 342], [428, 342]].forEach(([x, y]) => {
    fillPolygon(ctx, [[x - 9, y - 8], [x + 9, y - 8], [x + 9, y + 8], [x - 9, y + 8]], '#9d704c', INK, 2.8);
    ellipse(ctx, x, y, 2.6, 2.6, '#e3bd74', INK, 1.4);
  });

  const roofShape = (): void => {
    ctx.beginPath();
    ctx.moveTo(105, 217);
    ctx.lineTo(276, 76);
    ctx.quadraticCurveTo(300, 57, 324, 76);
    ctx.lineTo(495, 217);
    ctx.quadraticCurveTo(479, 231, 451, 229);
    ctx.lineTo(149, 229);
    ctx.quadraticCurveTo(122, 230, 105, 217);
    ctx.closePath();
  };
  ctx.save();
  roofShape();
  ctx.fillStyle = '#7a4639';
  ctx.fill();
  setInk(ctx, 8, INK, 1);
  ctx.stroke();
  ctx.clip();
  fillPolygon(ctx, [[82, 223], [283, 68], [479, 207], [449, 250], [147, 248], [100, 238]], makeLinearGradient(ctx, 124, 94, 462, 240, [
    [0, '#ed9a7e'],
    [0.36, '#d6725d'],
    [0.73, '#b65448'],
    [1, '#843d38']
  ]), INK, 7);
  ctx.save();
  polygonPath(ctx, [[112, 220], [295, 76], [477, 215], [446, 233], [150, 232]]);
  ctx.clip();
  for (let row = 0; row < 6; row += 1) {
    const rowY = 79 + row * 29;
    const inset = row * 16;
    drawWrappedPath(ctx, width, height, 0, 0, [[114 + inset, rowY], [296, rowY + 8], [476 - inset, rowY]], rgba('#69352f', 0.58), 4.2, 0.9);
    drawWrappedPath(ctx, width, height, 0, 0, [[114 + inset, rowY - 3], [296, rowY + 5], [476 - inset, rowY - 3]], rgba('#ffe1ba', 0.36), 2, 0.82);
    const count = 5 + row;
    for (let column = 0; column < count; column += 1) {
      const t = (column + (row % 2) * 0.5) / count;
      const x = 102 + inset + t * (396 - inset * 2);
      drawWrappedPath(ctx, width, height, 0, 0, [[x, rowY + 2], [x - 3, rowY + 17], [x + 4, rowY + 29], [x + 15, rowY + 18]], rgba('#6c352f', 0.5), 3.2, 0.8);
      ellipse(ctx, x + 5, rowY + 11, 5.4, 2, rgba('#ffe0b7', 0.28), '', 0, 0.15);
    }
  }
  fillPolygon(ctx, [[106, 218], [286, 72], [302, 79], [127, 219]], rgba('#fff2d2', 0.26), '', 0);
  fillPolygon(ctx, [[331, 80], [484, 215], [468, 225], [316, 82]], rgba('#522d2c', 0.2), '', 0);
  ctx.restore();
  ctx.restore();
  drawLine(ctx, 285, 71, 306, 65, '#f6d38d', 9);
  drawLine(ctx, 286, 69, 306, 63, rgba('#fff9e6', 0.68), 3);
  fillPolygon(ctx, [[289, 59], [304, 50], [306, 67], [292, 71]], makeLinearGradient(ctx, 288, 50, 307, 71, [[0, '#fff2b0'], [1, '#d69e48']]), INK, 3.5);

  fillRoundedRect(ctx, 113, 215, 374, 17, 8, makeLinearGradient(ctx, 0, 215, 0, 232, [[0, '#f0b091'], [0.45, '#c76755'], [1, '#7c3e36']]), INK, 5.5);
  drawLine(ctx, 128, 220, 470, 220, rgba('#ffedc4', 0.6), 2.6);
  for (let index = 0; index < 13; index += 1) {
    ellipse(ctx, 140 + index * 26, 228, 10.5, 5, rgba('#7a3a35', 0.44));
  }

  drawWarmWindow(ctx, 300, 157, 58, 66, { arch: true, frame: '#79503a', inner: '#679996' });
  fillRoundedRect(ctx, 281, 195, 38, 8, 3, '#dcb77a', INK, 2.8);
  ellipse(ctx, 300, 192, 5, 5, '#f8d474', INK, 2);

  drawWarmWindow(ctx, 207, 294, 76, 86, { frame: '#6e4935', inner: '#5b8f8d', shutters: '#4c8886' });
  drawWindowPlanter(ctx, 207, 335, 86, '#e9876f');
  drawWarmWindow(ctx, 393, 294, 76, 86, { frame: '#6e4935', inner: '#5b8f8d', shutters: '#4c8886' });
  drawWindowPlanter(ctx, 393, 335, 86, '#f2c96d');

  drawBuildingDoor(ctx, 300, 385, 60, 112, ['#b67b4e', '#8f5d3c', '#68442f'], { arched: true, double: false });
  fillRoundedRect(ctx, 258, 250, 84, 17, 8, makeLinearGradient(ctx, 0, 250, 0, 267, [[0, '#f6c69f'], [0.5, '#d27e65'], [1, '#8e4b3d']]), INK, 4.5);
  drawLine(ctx, 270, 256, 330, 256, rgba('#fff5d8', 0.64), 2);
  for (let index = 0; index < 6; index += 1) {
    ellipse(ctx, 264 + index * 14.4, 268, 7.2, 4.8, index % 2 === 0 ? '#e9876b' : '#f1c373', INK, 1.8);
  }

  ellipse(ctx, 350, 282, 9, 12, rgba('#fff1b1', 0.28));
  fillRoundedRect(ctx, 344, 259, 12, 26, 4, makeLinearGradient(ctx, 0, 259, 0, 285, [[0, '#fff1aa'], [1, '#e09b52']]), INK, 2.8);
  ellipse(ctx, 350, 271, 6, 8, rgba('#fffce3', 0.85));
  fillRoundedRect(ctx, 340, 255, 20, 6, 3, '#7b573b', INK, 2.2);

  drawStoneStairs(ctx, 300, 389, 100, 3);

  drawIvyCluster(ctx, 164, 288, 25, 0x5102);
  drawIvyCluster(ctx, 438, 248, 22, 0x5103);
  drawIvyCluster(ctx, 420, 357, 18, 0x5104);
  drawGrassTuft(ctx, 106, 398, 26, 23, ['#7da263', '#a5be7d', '#5f8554'], 0x5105, 6);
  drawGrassTuft(ctx, 494, 398, 25, 22, ['#84a869', '#a9c181', '#648857'], 0x5106, 6);
  drawBlossom(ctx, 122, 391, 8, '#ef9b83', '#f3d17c', 0.2, true);
  drawBlossom(ctx, 480, 392, 7, '#f3cd77', '#e5a75b', 0.6, true);
  drawSparkle(ctx, 532, 88, 6, rgba('#fff5bf', 0.8));
  drawSparkle(ctx, 74, 168, 4.8, rgba('#fff8d8', 0.7));
}

function drawLabBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  drawBuildingShadow(ctx, cx, 390, 486);

  fillRoundedRect(ctx, 428, 104, 44, 122, 7, makeLinearGradient(ctx, 428, 0, 472, 0, [
    [0, '#93aba2'], [0.34, '#c1d1bd'], [0.72, '#718e88'], [1, '#4b6868']
  ]), INK, 6);
  fillRoundedRect(ctx, 419, 92, 62, 17, 6, makeLinearGradient(ctx, 0, 92, 0, 109, [[0, '#f1e3bd'], [0.55, '#b9a27c'], [1, '#78634f']]), INK, 5);
  ctx.save();
  setInk(ctx, 5, rgba('#e9f7ec', 0.56));
  ctx.beginPath();
  ctx.moveTo(452, 83);
  ctx.bezierCurveTo(430, 64, 478, 54, 458, 34);
  ctx.bezierCurveTo(482, 48, 486, 67, 465, 83);
  ctx.stroke();
  ctx.restore();

  fillRoundedRect(ctx, 132, 202, 336, 188, 17, makeLinearGradient(ctx, 132, 198, 460, 390, [
    [0, '#f7f2d9'], [0.44, '#dce6c8'], [0.78, '#b6d0c2'], [1, '#8fb5ad']
  ]), INK, 7);
  ctx.save();
  roundedRectPath(ctx, 140, 210, 320, 170, 11);
  ctx.clip();
  drawMottles(ctx, width, height, 0x6101, 18, ['#fff9e8', '#b6d0c0', '#d8e3c1'], 34, 88, 0.18);
  drawBrickCourses(ctx, 136, 334, 330, 54, '#547e78', 0.24, 3, 10);
  ctx.fillStyle = 'rgba(65, 112, 108, 0.12)';
  ctx.fillRect(132, 344, 336, 46);
  ctx.restore();
  fillRoundedRect(ctx, 128, 348, 344, 43, 9, makeLinearGradient(ctx, 0, 348, 0, 393, [[0, '#d6c8a1'], [0.58, '#a78f6c'], [1, '#665442']]), INK, 5.5);
  drawBrickCourses(ctx, 134, 353, 332, 34, '#4e4034', 0.48, 3, 10);
  drawLine(ctx, 148, 355, 452, 355, rgba('#fff4d4', 0.54), 2.4);
  [[158, 218], [442, 218], [158, 344], [442, 344]].forEach(([x, y]) => {
    fillPolygon(ctx, [[x - 10, y - 8], [x + 10, y - 8], [x + 10, y + 8], [x - 10, y + 8]], '#8baaa0', INK, 3);
    ellipse(ctx, x, y, 3, 3, '#f3d387', INK, 1.5);
  });

  const dome = (): void => {
    ctx.beginPath();
    ctx.moveTo(94, 222);
    ctx.bezierCurveTo(112, 146, 204, 60, 300, 54);
    ctx.bezierCurveTo(398, 60, 490, 146, 508, 222);
    ctx.quadraticCurveTo(506, 238, 486, 238);
    ctx.lineTo(114, 238);
    ctx.quadraticCurveTo(94, 238, 94, 222);
    ctx.closePath();
  };
  ctx.save();
  dome();
  ctx.fillStyle = '#285d6a';
  ctx.fill();
  setInk(ctx, 8, INK, 1);
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = makeLinearGradient(ctx, 110, 80, 496, 240, [
    [0, '#8ec9c1'], [0.28, '#61adb1'], [0.62, '#3e8c98'], [1, '#25606f']
  ]);
  ctx.fillRect(84, 42, 432, 204);
  for (let index = -4; index <= 4; index += 1) {
    const sx = 300 + index * 46;
    ctx.beginPath();
    ctx.moveTo(300, 52);
    ctx.quadraticCurveTo(300 + index * 32, 128, sx, 244);
    ctx.strokeStyle = rgba('#183f4d', 0.42);
    ctx.lineWidth = 5.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(303, 54);
    ctx.quadraticCurveTo(303 + index * 32, 128, sx + 4, 244);
    ctx.strokeStyle = rgba('#d8f0e2', 0.28);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  for (let row = 0; row < 4; row += 1) {
    const ry = 92 + row * 35;
    drawWrappedPath(ctx, width, height, 0, 0, [[100, ry + 12], [300, ry - 3], [500, ry + 12]], rgba('#1e5360', 0.28), 3.8, 0.9);
    drawWrappedPath(ctx, width, height, 0, 0, [[100, ry + 8], [300, ry - 7], [500, ry + 8]], rgba('#e8faf2', 0.2), 1.8, 0.86);
  }
  fillPolygon(ctx, [[188, 114], [274, 62], [284, 73], [202, 162], [164, 196]], rgba('#e7f8ee', 0.2), '', 0);
  fillPolygon(ctx, [[332, 64], [420, 144], [396, 158], [316, 78]], rgba('#17404e', 0.16), '', 0);
  ctx.restore();

  fillRoundedRect(ctx, 110, 216, 380, 23, 10, makeLinearGradient(ctx, 0, 216, 0, 239, [
    [0, '#f4e3b6'], [0.35, '#d7b779'], [0.78, '#a77e50'], [1, '#6b4e39']
  ]), INK, 6);
  drawLine(ctx, 128, 222, 472, 222, rgba('#fff5d3', 0.66), 3);
  for (let index = 0; index < 17; index += 1) {
    ellipse(ctx, 130 + index * 21.2, 230, 4.2, 4.2, makeRadialGradient(ctx, 128 + index * 21.2, 228, 0.5, 5, [[0, '#fff4bd'], [1, '#c28e45']]), INK, 1.5);
  }

  drawWarmWindow(ctx, 300, 186, 118, 146, { arch: true, frame: '#3c6f78', inner: '#73b9b7', cross: true });
  drawLine(ctx, 300, 122, 300, 256, rgba('#f9e3a8', 0.72), 4.5);
  drawLine(ctx, 246, 196, 354, 196, rgba('#f9e3a8', 0.72), 4.5);
  for (let index = 0; index < 4; index += 1) {
    ellipse(ctx, 272 + index * 18, 226 - (index % 2) * 12, 6, 5, rgba('#e8fbf2', 0.46));
  }

  drawWarmWindow(ctx, 188, 288, 74, 80, { frame: '#466e6e', inner: '#64a9a8', cross: true });
  drawWindowPlanter(ctx, 188, 331, 84, '#f3c96e');
  drawWarmWindow(ctx, 412, 288, 74, 80, { frame: '#466e6e', inner: '#64a9a8', cross: true });
  drawWindowPlanter(ctx, 412, 331, 84, '#ef9b84');

  drawBuildingDoor(ctx, 300, 388, 84, 112, ['#347c86', '#255d6b', '#183f50'], { arched: false, double: true, glass: true });
  fillRoundedRect(ctx, 232, 239, 136, 42, 10, makeLinearGradient(ctx, 0, 239, 0, 281, [
    [0, '#fff4d0'], [0.55, '#ecd596'], [1, '#b9975b']
  ]), INK, 4.5);
  drawLine(ctx, 244, 245, 356, 245, rgba('#fffbe6', 0.68), 2);
  const flask = (fx: number, fy: number): void => {
    ctx.beginPath();
    ctx.moveTo(fx - 6, fy - 13);
    ctx.lineTo(fx + 6, fy - 13);
    ctx.lineTo(fx + 5, fy - 5);
    ctx.lineTo(fx + 14, fy + 8);
    ctx.quadraticCurveTo(fx + 16, fy + 14, fx + 8, fy + 14);
    ctx.lineTo(fx - 8, fy + 14);
    ctx.quadraticCurveTo(fx - 16, fy + 14, fx - 14, fy + 8);
    ctx.lineTo(fx - 5, fy - 5);
    ctx.closePath();
    ctx.fillStyle = '#4f9ca0';
    ctx.fill();
    setInk(ctx, 3, INK, 1);
    ctx.stroke();
    ellipse(ctx, fx, fy + 6, 7.5, 4.5, rgba('#d4f3df', 0.66));
    ellipse(ctx, fx - 4, fy - 3, 2.1, 2.1, '#fff8df');
    ellipse(ctx, fx + 5, fy - 5, 1.8, 1.8, '#fff8df');
  };
  flask(272, 263);
  drawLine(ctx, 294, 254, 352, 254, rgba('#85653d', 0.58), 2.6);
  drawLine(ctx, 294, 263, 340, 263, rgba('#85653d', 0.4), 2);
  ellipse(ctx, 362, 261, 4, 4, '#d5a649', INK, 1.5);

  drawStoneStairs(ctx, 300, 391, 116, 3);
  fillRoundedRect(ctx, 286, 37, 28, 23, 7, makeLinearGradient(ctx, 0, 37, 0, 60, [[0, '#fff0ac'], [0.5, '#d9a94f'], [1, '#8b6538']]), INK, 3.5);
  drawLine(ctx, 300, 37, 300, 22, '#e7c36f', 4.2);
  ellipse(ctx, 300, 21, 5.5, 5.5, '#f8dd8c', INK, 2.2);
  drawLine(ctx, 300, 34, 314, 29, '#e7c36f', 3.4);
  drawLine(ctx, 300, 34, 288, 28, '#e7c36f', 3.4);
  drawIvyCluster(ctx, 154, 322, 22, 0x6121);
  drawIvyCluster(ctx, 444, 280, 20, 0x6122);
  drawGrassTuft(ctx, 102, 398, 27, 23, ['#7da263', '#a5be7d', '#5f8554'], 0x6123, 6);
  drawGrassTuft(ctx, 496, 398, 26, 22, ['#84a869', '#a9c181', '#648857'], 0x6124, 6);
  drawBlossom(ctx, 116, 391, 8, '#f4d078', '#e7b854', 0.2, true);
  drawBlossom(ctx, 486, 392, 7, '#ef9b83', '#f3d17c', 0.6, true);
  drawSparkle(ctx, 70, 151, 5.2, rgba('#fff6c4', 0.82));
  drawSparkle(ctx, 534, 116, 5.6, rgba('#fff6c4', 0.8));
}

function drawCenterBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  drawBuildingShadow(ctx, cx, 390, 480);

  fillRoundedRect(ctx, 150, 110, 42, 116, 6, makeLinearGradient(ctx, 150, 0, 192, 0, [
    [0, '#f3d1a1'], [0.34, '#e7ad83'], [0.7, '#bd7661'], [1, '#864c43']
  ]), INK, 5.5);
  fillRoundedRect(ctx, 141, 99, 60, 16, 5, makeLinearGradient(ctx, 0, 99, 0, 115, [[0, '#fff0ca'], [0.55, '#c4a57c'], [1, '#7c634e']]), INK, 4.5);
  ctx.save();
  setInk(ctx, 4.6, rgba('#fff7e3', 0.62));
  ctx.beginPath();
  ctx.moveTo(170, 90);
  ctx.bezierCurveTo(146, 72, 195, 61, 175, 40);
  ctx.stroke();
  ctx.restore();

  fillRoundedRect(ctx, 138, 208, 324, 182, 17, makeLinearGradient(ctx, 138, 204, 462, 390, [
    [0, '#fff6dd'], [0.46, '#f4dfbd'], [0.79, '#e2be94'], [1, '#c49672']
  ]), INK, 7);
  ctx.save();
  roundedRectPath(ctx, 146, 216, 308, 164, 11);
  ctx.clip();
  drawMottles(ctx, width, height, 0x6201, 18, ['#fff9e7', '#e5b995', '#f2d5ab'], 32, 84, 0.18);
  drawBrickCourses(ctx, 140, 344, 320, 46, '#8f5e4d', 0.22, 3, 9);
  ctx.fillStyle = 'rgba(142, 78, 65, 0.11)';
  ctx.fillRect(138, 350, 324, 40);
  ctx.restore();
  fillRoundedRect(ctx, 130, 352, 340, 39, 8, makeLinearGradient(ctx, 0, 352, 0, 391, [[0, '#d9c198'], [0.58, '#ab8d6c'], [1, '#6d5846']]), INK, 5.5);
  drawBrickCourses(ctx, 136, 357, 328, 30, '#574337', 0.46, 3, 10);
  drawLine(ctx, 148, 358, 452, 358, rgba('#fff4d4', 0.54), 2.4);

  const roof = (): void => {
    ctx.beginPath();
    ctx.moveTo(94, 226);
    ctx.bezierCurveTo(116, 178, 212, 74, 300, 66);
    ctx.bezierCurveTo(390, 74, 484, 178, 506, 226);
    ctx.quadraticCurveTo(508, 240, 488, 242);
    ctx.lineTo(112, 242);
    ctx.quadraticCurveTo(92, 240, 94, 226);
    ctx.closePath();
  };
  ctx.save();
  roof();
  ctx.fillStyle = '#a75146';
  ctx.fill();
  setInk(ctx, 8, INK, 1);
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = makeLinearGradient(ctx, 110, 74, 496, 248, [
    [0, '#f5b093'], [0.34, '#e1846c'], [0.7, '#c25f51'], [1, '#8d3f3c']
  ]);
  ctx.fillRect(82, 54, 436, 200);
  for (let row = 0; row < 5; row += 1) {
    const rowY = 90 + row * 34;
    drawWrappedPath(ctx, width, height, 0, 0, [[90, rowY + 2], [300, rowY + 12], [510, rowY + 2]], rgba('#7a342f', 0.52), 4, 0.9);
    drawWrappedPath(ctx, width, height, 0, 0, [[90, rowY - 2], [300, rowY + 8], [510, rowY - 2]], rgba('#ffe3bd', 0.34), 1.8, 0.84);
    const count = 7 + row;
    for (let column = 0; column < count; column += 1) {
      const t = (column + (row % 2) * 0.5) / count;
      const sx = 110 + t * 380;
      const sy = rowY + 5 + (1 - Math.abs(t - 0.5) * 2) * 7;
      drawWrappedPath(ctx, width, height, 0, 0, [[sx - 14, sy], [sx - 10, sy + 18], [sx, sy + 24], [sx + 10, sy + 18], [sx + 14, sy]], rgba('#7b3633', 0.46), 3.2, 0.86);
      ellipse(ctx, sx - 2, sy + 8, 5.6, 2.1, rgba('#ffe6c6', 0.25), '', 0, 0.1);
    }
  }
  fillPolygon(ctx, [[114, 226], [286, 78], [300, 70], [132, 224]], rgba('#fff3d4', 0.3), '', 0);
  fillPolygon(ctx, [[350, 82], [494, 224], [472, 233], [330, 90]], rgba('#732f30', 0.18), '', 0);
  ctx.restore();

  fillRoundedRect(ctx, 98, 222, 404, 21, 9, makeLinearGradient(ctx, 0, 222, 0, 243, [
    [0, '#fff0c8'], [0.32, '#efc891'], [0.74, '#c68662'], [1, '#8b5041']
  ]), INK, 5.5);
  drawLine(ctx, 116, 228, 484, 228, rgba('#fffbe8', 0.62), 2.6);
  for (let index = 0; index < 14; index += 1) {
    fillRoundedRect(ctx, 132 + index * 26, 232, 16, 10, 5, index % 2 === 0 ? '#f6d49a' : '#c36b59', INK, 2.2);
  }

  const emblemY = 150;
  ellipse(ctx, cx, emblemY, 47, 47, makeRadialGradient(ctx, cx - 10, emblemY - 12, 2, 48, [[0, '#fff9da'], [0.62, '#f3d797'], [1, '#b7814e']]), INK, 7.5);
  ellipse(ctx, cx, emblemY, 37, 37, '#75aaa5', INK, 4.5);
  ellipse(ctx, cx, emblemY, 32, 32, makeRadialGradient(ctx, cx - 8, emblemY - 9, 1, 34, [[0, '#d8efdf'], [1, '#5d9995']]), INK, 2.8);
  fillRoundedRect(ctx, cx - 8, emblemY - 22, 16, 44, 5, makeLinearGradient(ctx, cx - 8, 0, cx + 8, 0, [[0, '#ffc1a1'], [0.42, '#dd5e52'], [1, '#a13a3c']]), INK, 3.6);
  fillRoundedRect(ctx, cx - 22, emblemY - 8, 44, 16, 5, makeLinearGradient(ctx, 0, emblemY - 8, 0, emblemY + 8, [[0, '#ffc1a1'], [0.42, '#dd5e52'], [1, '#a13a3c']]), INK, 3.6);
  fillRoundedRect(ctx, cx - 3.5, emblemY - 18, 5, 14, 2, rgba('#fff5e3', 0.5), '', 0);
  fillRoundedRect(ctx, cx - 18, emblemY - 4.5, 13, 4.5, 2, rgba('#fff5e3', 0.42), '', 0);
  drawSparkle(ctx, cx + 31, emblemY - 31, 6.4, rgba('#fff9cf', 0.94));
  drawSparkle(ctx, cx - 43, emblemY + 20, 4.2, rgba('#fff9cf', 0.8));

  drawWarmWindow(ctx, 188, 292, 72, 78, { arch: true, frame: '#75513f', inner: '#5b9894', cross: true });
  drawWindowPlanter(ctx, 188, 335, 84, '#ed9a82');
  drawWarmWindow(ctx, 412, 292, 72, 78, { arch: true, frame: '#75513f', inner: '#5b9894', cross: true });
  drawWindowPlanter(ctx, 412, 335, 84, '#f3c96e');

  drawBuildingDoor(ctx, 300, 388, 94, 124, ['#c16b58', '#9a4c45', '#6e3435'], { arched: true, double: true, glass: true });
  fillRoundedRect(ctx, 252, 239, 96, 20, 8, makeLinearGradient(ctx, 0, 239, 0, 259, [[0, '#fff5d0'], [0.55, '#e8ce8d'], [1, '#b08b50']]), INK, 4);
  fillRoundedRect(ctx, 286, 243, 28, 12, 4, '#cf5e55', INK, 2.4);
  fillRoundedRect(ctx, 294, 241, 12, 16, 3, '#fff0c6', INK, 1.8);
  [238, 362].forEach((lx) => {
    ellipse(ctx, lx, 279, 23, 23, makeRadialGradient(ctx, lx, 279, 2, 24, [[0, 'rgba(255,225,145,0.56)'], [1, 'rgba(255,211,126,0)']]));
    fillRoundedRect(ctx, lx - 6, 270, 12, 25, 5, makeLinearGradient(ctx, lx - 6, 0, lx + 6, 0, [[0, '#fff4bb'], [0.5, '#e7b45f'], [1, '#9a6a39']]), INK, 2.8);
    ellipse(ctx, lx, 273, 6, 8, rgba('#fffce4', 0.82));
  });

  drawStoneStairs(ctx, 300, 391, 122, 3);
  drawIvyCluster(ctx, 152, 312, 23, 0x6221);
  drawIvyCluster(ctx, 445, 256, 20, 0x6222);
  drawGrassTuft(ctx, 102, 398, 27, 23, ['#7da263', '#a5be7d', '#5f8554'], 0x6223, 6);
  drawGrassTuft(ctx, 496, 398, 26, 22, ['#84a869', '#a9c181', '#648857'], 0x6224, 6);
  drawBlossom(ctx, 116, 391, 8, '#f1c36d', '#e5a95c', 0.2, true);
  drawBlossom(ctx, 486, 392, 7, '#f3a38b', '#f3d17c', 0.6, true);
  drawSparkle(ctx, 66, 150, 5, rgba('#fff7c9', 0.84));
  drawSparkle(ctx, 540, 128, 5.2, rgba('#fff7c9', 0.8));
}

function drawMartBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  drawBuildingShadow(ctx, cx, 390, 474);

  fillRoundedRect(ctx, 138, 218, 324, 172, 14, makeLinearGradient(ctx, 138, 210, 462, 390, [
    [0, '#fff5dc'], [0.42, '#e5e7cc'], [0.76, '#bfd9cd'], [1, '#91bbb8']
  ]), INK, 7);
  ctx.save();
  roundedRectPath(ctx, 146, 226, 308, 156, 9);
  ctx.clip();
  drawMottles(ctx, width, height, 0x6301, 20, ['#fff9e9', '#a9c8c1', '#d5dfc7'], 28, 76, 0.18);
  drawBrickCourses(ctx, 142, 346, 316, 44, '#3f747b', 0.22, 3, 10);
  ctx.restore();
  fillRoundedRect(ctx, 130, 354, 340, 37, 8, makeLinearGradient(ctx, 0, 354, 0, 391, [[0, '#d9c59b'], [0.55, '#a9916e'], [1, '#665443']]), INK, 5.5);
  drawBrickCourses(ctx, 136, 358, 328, 28, '#4f4236', 0.46, 3, 10);
  drawLine(ctx, 148, 359, 452, 359, rgba('#fff3cf', 0.52), 2.2);

  const roof = (): void => {
    ctx.beginPath();
    ctx.moveTo(112, 224);
    ctx.quadraticCurveTo(104, 210, 128, 198);
    ctx.lineTo(160, 118);
    ctx.quadraticCurveTo(166, 98, 190, 98);
    ctx.lineTo(410, 98);
    ctx.quadraticCurveTo(434, 98, 440, 118);
    ctx.lineTo(472, 198);
    ctx.quadraticCurveTo(496, 210, 488, 224);
    ctx.closePath();
  };
  ctx.save();
  roof();
  ctx.fillStyle = '#2d6973';
  ctx.fill();
  setInk(ctx, 8, INK, 1);
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = makeLinearGradient(ctx, 110, 94, 494, 238, [
    [0, '#8bc8c2'], [0.3, '#57a0a6'], [0.68, '#357c89'], [1, '#245765']
  ]);
  ctx.fillRect(98, 84, 406, 152);
  for (let row = 0; row < 4; row += 1) {
    const ry = 112 + row * 28;
    drawWrappedPath(ctx, width, height, 0, 0, [[110, ry + 8], [300, ry], [492, ry + 8]], rgba('#194a58', 0.42), 3.8, 0.9);
    drawWrappedPath(ctx, width, height, 0, 0, [[110, ry + 4], [300, ry - 4], [492, ry + 4]], rgba('#d9f2e8', 0.25), 1.8, 0.84);
    for (let column = 0; column < 10; column += 1) {
      const sx = 134 + column * 35 + (row % 2) * 15;
      drawLine(ctx, sx, ry + 3, sx + 12, ry + 18, rgba('#184654', 0.34), 2.6);
      drawLine(ctx, sx + 2, ry + 3, sx + 14, ry + 17, rgba('#ddf5ea', 0.2), 1.4);
    }
  }
  fillPolygon(ctx, [[126, 208], [170, 106], [206, 102], [160, 210]], rgba('#fff8df', 0.28), '', 0);
  fillPolygon(ctx, [[378, 102], [436, 118], [476, 206], [432, 212]], rgba('#123d4c', 0.18), '', 0);
  ctx.restore();

  fillRoundedRect(ctx, 112, 218, 376, 20, 9, makeLinearGradient(ctx, 0, 218, 0, 238, [
    [0, '#fff0c6'], [0.34, '#e8c384'], [0.76, '#b18054'], [1, '#75513b']
  ]), INK, 5.5);
  drawLine(ctx, 128, 224, 472, 224, rgba('#fffbe8', 0.64), 2.4);

  ctx.save();
  ctx.shadowColor = 'rgba(255, 213, 119, 0.27)';
  ctx.shadowBlur = 18;
  fillRoundedRect(ctx, 216, 129, 168, 66, 9, makeLinearGradient(ctx, 216, 129, 384, 195, [
    [0, '#fff4b9'], [0.5, '#f3d584'], [1, '#bc8e55']
  ]), INK, 4.5);
  ctx.restore();
  drawLine(ctx, 226, 137, 374, 137, rgba('#fffbe6', 0.72), 2.2);
  ctx.save();
  roundedRectPath(ctx, 222, 135, 156, 54, 5);
  ctx.clip();
  fillPolygon(ctx, [[236, 188], [260, 148], [286, 188]], rgba('#4b9ea6', 0.45), '', 0);
  fillPolygon(ctx, [[326, 188], [354, 146], [376, 188]], rgba('#5b8e7d', 0.42), '', 0);
  ellipse(ctx, 302, 148, 13, 13, rgba('#fff1ac', 0.8));
  ctx.restore();
  drawLine(ctx, 224, 176, 376, 176, rgba('#76583e', 0.34), 2);
  fillRoundedRect(ctx, 291, 174, 18, 18, 4, '#df9b5a', INK, 2.5);
  ctx.beginPath();
  ctx.arc(300, 176, 8, Math.PI, 0, false);
  setInk(ctx, 3, '#6d4b36', 1);
  ctx.stroke();
  ellipse(ctx, 300, 184, 5, 5, '#f7d578', INK, 1.4);

  fillRoundedRect(ctx, 136, 329, 304, 23, 7, makeLinearGradient(ctx, 0, 329, 0, 352, [[0, '#176d7b'], [0.45, '#2f9199'], [1, '#155664']]), INK, 4.8);
  for (let index = 0; index < 15; index += 1) {
    const ax = 142 + index * 20;
    fillRoundedRect(ctx, ax, 333, 17, 20, 5, index % 2 === 0 ? '#fff0c7' : '#5eb0b0', INK, 2.1);
    ellipse(ctx, ax + 8.5, 334, 9, 7, index % 2 === 0 ? '#fff0c7' : '#5eb0b0', INK, 2.1);
  }
  drawLine(ctx, 146, 335, 430, 335, rgba('#fff8df', 0.44), 1.8);

  drawWarmWindow(ctx, 190, 298, 92, 76, { arch: false, frame: '#426c6e', inner: '#5b9e9e', cross: true });
  drawLine(ctx, 154, 332, 226, 332, rgba('#7d5a3b', 0.68), 4);
  [164, 188, 212].forEach((px, index) => {
    ellipse(ctx, px, 326, 8, 8, index === 0 ? '#ee8c68' : index === 1 ? '#f4cc66' : '#8fb877', INK, 2.1);
    ellipse(ctx, px - 2, 323, 2.6, 2.2, rgba('#fff8df', 0.7));
  });
  drawWarmWindow(ctx, 410, 298, 92, 76, { arch: false, frame: '#426c6e', inner: '#5b9e9e', cross: true });
  drawLine(ctx, 374, 332, 446, 332, rgba('#7d5a3b', 0.68), 4);
  [384, 408, 432].forEach((px, index) => {
    ellipse(ctx, px, 326, 8, 8, index === 0 ? '#f2c35e' : index === 1 ? '#ea957c' : '#7faf7f', INK, 2.1);
    ellipse(ctx, px - 2, 323, 2.6, 2.2, rgba('#fff8df', 0.7));
  });

  drawBuildingDoor(ctx, 300, 388, 72, 110, ['#4f999e', '#34757e', '#23545e'], { arched: false, double: true, glass: true });
  fillRoundedRect(ctx, 267, 239, 66, 19, 7, makeLinearGradient(ctx, 0, 239, 0, 258, [[0, '#fff4c8'], [0.55, '#e6c888'], [1, '#ad874f']]), INK, 3.8);
  ellipse(ctx, 300, 249, 5.2, 5.2, '#e2aa51', INK, 1.6);
  drawLine(ctx, 277, 249, 290, 249, rgba('#734f38', 0.55), 2.2);
  drawLine(ctx, 310, 249, 323, 249, rgba('#734f38', 0.55), 2.2);

  drawStoneStairs(ctx, 300, 391, 112, 3);
  [[238, 380], [362, 380]].forEach(([bx, by]) => {
    fillRoundedRect(ctx, bx - 24, by - 18, 42, 28, 5, makeLinearGradient(ctx, 0, by - 18, 0, by + 10, [[0, '#dba36b'], [0.55, '#ad7248'], [1, '#744c37']]), INK, 3.4);
    drawLine(ctx, bx - 18, by - 10, bx + 12, by - 10, rgba('#ffe0b5', 0.54), 2);
    drawLine(ctx, bx - 18, by - 3, bx + 12, by - 3, rgba('#5c3e2f', 0.5), 2);
  });
  drawGrassTuft(ctx, 102, 398, 26, 23, ['#7da263', '#a5be7d', '#5f8554'], 0x6323, 6);
  drawGrassTuft(ctx, 496, 398, 25, 22, ['#84a869', '#a9c181', '#648857'], 0x6324, 6);
  drawBlossom(ctx, 113, 391, 7.5, '#f3cf79', '#e5a75b', 0.2, true);
  drawBlossom(ctx, 488, 391, 7, '#f1a189', '#f3d17c', 0.6, true);
  drawSparkle(ctx, 74, 173, 5, rgba('#fff6c7', 0.82));
  drawSparkle(ctx, 532, 154, 5.2, rgba('#fff6c7', 0.8));
  fillRoundedRect(ctx, 401, 58, 22, 44, 4, makeLinearGradient(ctx, 401, 0, 423, 0, [[0, '#6f9d98'], [0.5, '#c3d8b6'], [1, '#567b79']]), INK, 4.2);
  fillRoundedRect(ctx, 394, 49, 36, 13, 4, '#d9b776', INK, 3.6);
  drawLine(ctx, 412, 47, 412, 30, '#d5a649', 3.8);
  ellipse(ctx, 412, 28, 5, 5, '#f7d77f', INK, 2);
}

function drawGymBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  drawBuildingShadow(ctx, cx, 390, 490);

  const merlons = (x: number, y: number, count: number, widthEach: number, heightEach: number, color: string, top: string): void => {
    for (let index = 0; index < count; index += 1) {
      const mx = x + index * widthEach;
      fillRoundedRect(ctx, mx, y, widthEach * 0.58, heightEach, 3, makeLinearGradient(ctx, 0, y, 0, y + heightEach, [[0, top], [0.55, color], [1, '#6f6254']]), INK, 4.5);
      drawLine(ctx, mx + 5, y + 6, mx + widthEach * 0.58 - 5, y + 6, rgba('#fff2cf', 0.48), 2);
    }
  };
  const blockWall = (x: number, y: number, w: number, h: number, seed: number, light: string, mid: string, dark: string): void => {
    fillRoundedRect(ctx, x, y, w, h, 8, makeLinearGradient(ctx, x, y, x + w, y + h, [[0, light], [0.52, mid], [1, dark]]), INK, 6.5);
    ctx.save();
    roundedRectPath(ctx, x + 6, y + 6, w - 12, h - 12, 4);
    ctx.clip();
    drawMottles(ctx, width, height, seed, 15, [light, mid, dark], 18, 46, 0.2);
    drawBrickCourses(ctx, x + 3, y + 12, w - 6, h - 18, '#4d4034', 0.38, Math.max(3, Math.round(h / 28)), Math.max(4, Math.round(w / 38)));
    drawLine(ctx, x + 9, y + 11, x + w - 9, y + 11, rgba('#fff5d8', 0.44), 2);
    ctx.restore();
  };

  blockWall(96, 222, 408, 168, 0x6401, '#d6c59f', '#b29d79', '#7f6c56');
  blockWall(92, 188, 76, 58, 0x6402, '#cbb995', '#a68f6d', '#766351');
  blockWall(432, 188, 76, 58, 0x6403, '#cbb995', '#a68f6d', '#766351');
  merlons(92, 166, 4, 25, 26, '#a89370', '#e0cca2');
  merlons(432, 166, 4, 25, 26, '#a89370', '#e0cca2');
  fillRoundedRect(ctx, 84, 216, 92, 17, 6, makeLinearGradient(ctx, 0, 216, 0, 233, [[0, '#e5d0a4'], [0.55, '#ae936c'], [1, '#74604c']]), INK, 4.5);
  fillRoundedRect(ctx, 424, 216, 92, 17, 6, makeLinearGradient(ctx, 0, 216, 0, 233, [[0, '#e5d0a4'], [0.55, '#ae936c'], [1, '#74604c']]), INK, 4.5);

  blockWall(206, 132, 188, 106, 0x6404, '#d9c8a1', '#b59d75', '#816c55');
  merlons(206, 108, 6, 33, 30, '#ad9874', '#e4d1a6');
  fillRoundedRect(ctx, 196, 158, 208, 17, 6, makeLinearGradient(ctx, 0, 158, 0, 175, [[0, '#ead7ac'], [0.55, '#b59b71'], [1, '#7a654e']]), INK, 4.5);

  ellipse(ctx, cx, 186, 43, 43, makeRadialGradient(ctx, cx - 10, 176, 2, 44, [[0, '#9c9d91'], [0.58, '#676c67'], [1, '#353a3d']]), INK, 7);
  ellipse(ctx, cx, 186, 33, 33, makeLinearGradient(ctx, cx - 24, 158, cx + 24, 214, [[0, '#f3d794'], [0.48, '#c89d55'], [1, '#7f5b37']]), INK, 4.2);
  ellipse(ctx, cx, 186, 27, 27, makeRadialGradient(ctx, cx - 7, 179, 1, 28, [[0, '#6e787b'], [1, '#39444b']]), INK, 2.8);
  fillPolygon(ctx, [[cx - 17, 199], [cx - 7, 180], [cx, 190], [cx + 7, 174], [cx + 18, 199]], makeLinearGradient(ctx, cx, 172, cx, 201, [[0, '#e9d9b1'], [1, '#8a8d81']]), INK, 2.6);
  drawLine(ctx, cx - 4, 185, cx + 4, 181, rgba('#fff8df', 0.62), 2);
  drawSparkle(ctx, cx + 30, 158, 5, rgba('#fff3bd', 0.8));

  fillRoundedRect(ctx, 106, 274, 48, 86, 7, makeLinearGradient(ctx, 106, 274, 154, 360, [[0, '#dcc690'], [1, '#9c835f']]), INK, 4.5);
  fillRoundedRect(ctx, 446, 274, 48, 86, 7, makeLinearGradient(ctx, 446, 274, 494, 360, [[0, '#dcc690'], [1, '#9c835f']]), INK, 4.5);
  [[124, 296], [464, 296]].forEach(([wx, wy]) => {
    fillRoundedRect(ctx, wx - 8, wy - 18, 16, 38, 6, '#3b4246', INK, 3.2);
    drawLine(ctx, wx, wy - 14, wx, wy + 16, rgba('#f6d990', 0.54), 2.4);
  });
  ellipse(ctx, 130, 327, 28, 28, makeRadialGradient(ctx, 130, 327, 2, 29, [[0, 'rgba(255,215,125,0.46)'], [1, 'rgba(255,206,111,0)']]));
  ellipse(ctx, 470, 327, 28, 28, makeRadialGradient(ctx, 470, 327, 2, 29, [[0, 'rgba(255,215,125,0.46)'], [1, 'rgba(255,206,111,0)']]));
  [[130, 327], [470, 327]].forEach(([lx, ly]) => {
    fillRoundedRect(ctx, lx - 5, ly - 4, 10, 24, 4, makeLinearGradient(ctx, lx - 5, 0, lx + 5, 0, [[0, '#fff1aa'], [0.5, '#e8aa50'], [1, '#9b6531']]), INK, 2.6);
    ellipse(ctx, lx, ly - 7, 8, 11, makeRadialGradient(ctx, lx - 2, ly - 10, 0.5, 11, [[0, '#fffde3'], [0.55, '#f7cd6c'], [1, '#c77932']]), INK, 2.6);
    fillPolygon(ctx, [[lx - 12, ly - 2], [lx + 12, ly - 2], [lx + 7, ly + 6], [lx - 7, ly + 6]], '#7f5c3b', INK, 2.4);
  });

  drawBuildingDoor(ctx, 300, 388, 116, 142, ['#b47a4e', '#865a3c', '#54372b'], { arched: true, double: true, glass: false });
  [318, 352].forEach((by) => {
    drawLine(ctx, 244, by, 356, by, INK, 12);
    drawLine(ctx, 244, by, 356, by, '#c1a273', 7);
    drawLine(ctx, 248, by - 1, 352, by - 1, rgba('#fff4cd', 0.44), 2);
    [252, 348].forEach((sx) => ellipse(ctx, sx, by, 3.6, 3.6, '#f6d88d', INK, 1.6));
  });
  ellipse(ctx, 300, 336, 10, 10, makeRadialGradient(ctx, 297, 333, 1, 11, [[0, '#fff3b4'], [0.6, '#d5a64e'], [1, '#855d31']]), INK, 2.8);
  fillRoundedRect(ctx, 256, 245, 88, 25, 7, makeLinearGradient(ctx, 0, 245, 0, 270, [[0, '#f3d998'], [0.5, '#cba25d'], [1, '#80603e']]), INK, 4);
  [[272, 257], [300, 257], [328, 257]].forEach(([sx, sy], index) => {
    fillPolygon(ctx, [[sx - 6, sy + 5], [sx, sy - 6], [sx + 6, sy + 5]], index === 1 ? '#676d6b' : '#8b7659', INK, 1.8);
  });

  drawStoneStairs(ctx, 300, 391, 154, 4);
  drawGrassTuft(ctx, 70, 398, 24, 22, ['#7da263', '#a5be7d', '#5f8554'], 0x6423, 5);
  drawGrassTuft(ctx, 524, 398, 23, 22, ['#84a869', '#a9c181', '#648857'], 0x6424, 5);
  drawSparkle(ctx, 54, 160, 4.6, rgba('#fff4c0', 0.74));
  drawSparkle(ctx, 550, 168, 5, rgba('#fff4c0', 0.76));
  drawIvyCluster(ctx, 480, 353, 17, 0x6425);
}

function drawMuseumBuilding(ctx: Ctx, width: number, height: number): void {
  const cx = width / 2;
  drawBuildingShadow(ctx, cx, 390, 490);

  fillRoundedRect(ctx, 150, 214, 300, 176, 8, makeLinearGradient(ctx, 150, 210, 450, 390, [
    [0, '#faf0d7'], [0.46, '#e8d7b4'], [0.82, '#c8b18a'], [1, '#a58b69']
  ]), INK, 7);
  ctx.save();
  roundedRectPath(ctx, 158, 222, 284, 160, 4);
  ctx.clip();
  drawMottles(ctx, width, height, 0x6501, 17, ['#fff9e7', '#c2ae88', '#ecd9b3'], 26, 72, 0.17);
  drawBrickCourses(ctx, 152, 340, 296, 52, '#7b654d', 0.22, 4, 9);
  ctx.fillStyle = 'rgba(103, 79, 55, 0.1)';
  ctx.fillRect(150, 344, 300, 46);
  ctx.restore();
  fillRoundedRect(ctx, 138, 352, 324, 41, 8, makeLinearGradient(ctx, 0, 352, 0, 393, [[0, '#e2d0aa'], [0.52, '#b59a73'], [1, '#6d5946']]), INK, 5.5);
  drawBrickCourses(ctx, 144, 357, 312, 31, '#514132', 0.44, 3, 10);
  drawLine(ctx, 156, 358, 444, 358, rgba('#fff5d5', 0.56), 2.4);

  const pediment = (): void => {
    ctx.beginPath();
    ctx.moveTo(94, 226);
    ctx.lineTo(292, 82);
    ctx.quadraticCurveTo(300, 76, 308, 82);
    ctx.lineTo(506, 226);
    ctx.closePath();
  };
  ctx.save();
  pediment();
  ctx.fillStyle = '#bda47a';
  ctx.fill();
  setInk(ctx, 8, INK, 1);
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = makeLinearGradient(ctx, 130, 86, 474, 236, [
    [0, '#fff9e7'], [0.35, '#f3e4c4'], [0.72, '#dcc59b'], [1, '#ae916a']
  ]);
  ctx.fillRect(84, 66, 436, 176);
  fillPolygon(ctx, [[126, 222], [300, 96], [474, 222]], rgba('#a08561', 0.18), '', 0);
  fillPolygon(ctx, [[146, 212], [300, 108], [454, 212]], rgba('#fff9e7', 0.72), rgba('#957957', 0.58), 3.8);
  ctx.restore();
  drawLine(ctx, 96, 226, 504, 226, INK, 13);
  drawLine(ctx, 96, 224, 504, 224, '#e6cf9f', 7);
  drawLine(ctx, 106, 221, 494, 221, rgba('#fffbe9', 0.68), 2.2);
  for (let index = 0; index < 11; index += 1) {
    const ax = 124 + index * 35.2;
    const ay = 218 - Math.min(index, 10 - index) * 11.4;
    ellipse(ctx, ax, ay, 6.4, 6.4, makeRadialGradient(ctx, ax - 2, ay - 2, 0.5, 7, [[0, '#fff8cf'], [0.6, '#d9b96f'], [1, '#966f3e']]), INK, 2.2);
  }

  ellipse(ctx, 300, 166, 34, 34, makeRadialGradient(ctx, 290, 156, 2, 35, [[0, '#fff6be'], [0.46, '#e6c06c'], [1, '#986b39']]), INK, 5.5);
  ellipse(ctx, 300, 166, 25, 25, makeRadialGradient(ctx, 293, 159, 1, 26, [[0, '#5f9799'], [1, '#2f6574']]), INK, 3.2);
  ctx.save();
  setInk(ctx, 4, '#f7e3a2', 0.96);
  ctx.beginPath();
  ctx.arc(300, 166, 15, 0.4, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(300, 166, 9, 3.2, Math.PI * 2.05);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, 300, 166, 3.4, 3.4, '#fff3be');
  drawSparkle(ctx, 335, 138, 5, rgba('#fff5c0', 0.86));

  const column = (x: number): void => {
    fillRoundedRect(ctx, x - 15, 232, 30, 17, 5, makeLinearGradient(ctx, 0, 232, 0, 249, [[0, '#fff5d7'], [0.55, '#d8c095'], [1, '#967d5c']]), INK, 3.8);
    fillRoundedRect(ctx, x - 11, 246, 22, 115, 3, makeLinearGradient(ctx, x - 11, 0, x + 11, 0, [
      [0, '#fff9e5'], [0.28, '#f3e3bd'], [0.68, '#cfb587'], [1, '#927958']
    ]), INK, 3.8);
    [-5.4, 0, 5.4].forEach((offset) => {
      drawLine(ctx, x + offset, 253, x + offset, 355, rgba('#8e7556', 0.44), 1.8);
      drawLine(ctx, x + offset - 1.6, 253, x + offset - 1.6, 355, rgba('#fff8df', 0.35), 1.1);
    });
    drawLine(ctx, x - 8, 252, x - 8, 355, rgba('#fff8df', 0.58), 1.8);
    fillRoundedRect(ctx, x - 17, 355, 34, 12, 4, makeLinearGradient(ctx, 0, 355, 0, 367, [[0, '#f3e2bb'], [0.55, '#cbb186'], [1, '#8d7252']]), INK, 3.4);
  };
  [166, 210, 390, 434].forEach(column);

  drawWarmWindow(ctx, 300, 292, 82, 126, { arch: true, frame: '#624c3e', inner: '#477c83', cross: true });
  drawBuildingDoor(ctx, 300, 388, 88, 118, ['#376f7c', '#295663', '#1b3744'], { arched: true, double: true, glass: true });
  fillRoundedRect(ctx, 260, 237, 80, 21, 7, makeLinearGradient(ctx, 0, 237, 0, 258, [[0, '#fff2bf'], [0.5, '#dcb76c'], [1, '#8f683d']]), INK, 3.8);
  drawLine(ctx, 272, 248, 328, 248, rgba('#6e4f35', 0.58), 2.6);
  ellipse(ctx, 300, 248, 5.4, 5.4, '#fff0b2', INK, 1.6);

  fillRoundedRect(ctx, 120, 304, 25, 78, 6, makeLinearGradient(ctx, 120, 304, 145, 382, [[0, '#d9c49a'], [1, '#9a8160']]), INK, 4);
  fillRoundedRect(ctx, 455, 304, 25, 78, 6, makeLinearGradient(ctx, 455, 304, 480, 382, [[0, '#d9c49a'], [1, '#9a8160']]), INK, 4);
  drawLine(ctx, 134, 317, 134, 372, rgba('#fff2c8', 0.68), 4.2);
  drawLine(ctx, 466, 317, 466, 372, rgba('#fff2c8', 0.68), 4.2);
  [128, 466].forEach((bx) => {
    fillRoundedRect(ctx, bx - 15, 371, 30, 19, 5, '#e5d1a7', INK, 3.2);
    drawLine(ctx, bx - 10, 377, bx + 10, 377, rgba('#916f48', 0.58), 2.2);
    fillRoundedRect(ctx, bx - 12, 295, 24, 15, 4, makeLinearGradient(ctx, 0, 295, 0, 310, [[0, '#fff3c8'], [0.55, '#d3b57d'], [1, '#94734d']]), INK, 3.2);
  });

  drawStoneStairs(ctx, 300, 391, 162, 4);
  fillRoundedRect(ctx, 284, 59, 32, 27, 8, makeLinearGradient(ctx, 0, 59, 0, 86, [[0, '#fff0ac'], [0.48, '#d6aa50'], [1, '#8e6638']]), INK, 3.6);
  fillPolygon(ctx, [[291, 59], [300, 41], [309, 59]], makeLinearGradient(ctx, 291, 41, 309, 59, [[0, '#fff3b1'], [1, '#c69143']]), INK, 3.4);
  ellipse(ctx, 300, 51, 4, 4, '#fff6c6', INK, 1.4);

  drawIvyCluster(ctx, 482, 340, 18, 0x6521);
  drawGrassTuft(ctx, 86, 398, 26, 23, ['#7da263', '#a5be7d', '#5f8554'], 0x6522, 6);
  drawGrassTuft(ctx, 512, 398, 25, 22, ['#84a869', '#a9c181', '#648857'], 0x6523, 6);
  drawBlossom(ctx, 98, 391, 8, '#f1c36d', '#e5a95c', 0.2, true);
  drawBlossom(ctx, 502, 392, 7, '#f3a38b', '#f3d17c', 0.6, true);
  drawSparkle(ctx, 64, 191, 5, rgba('#fff7c9', 0.8));
  drawSparkle(ctx, 538, 192, 5, rgba('#fff7c9', 0.8));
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
  const ctx = texture.context;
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
  WORLD_ART.grass.forEach((key, index) => tile(key, (ctx, width, height) => drawGrassTile(ctx, width, height, index)));
  WORLD_ART.tallGrass.forEach((key, index) => tile(key, (ctx, width, height) => drawTallGrassTile(ctx, width, height, index)));
  WORLD_ART.meadow.forEach((key, index) => tile(key, (ctx, width, height) => drawMeadowTile(ctx, width, height, index)));
  WORLD_ART.water.forEach((key, index) => tile(key, (ctx, width, height) => drawWaterTile(ctx, width, height, index)));
  WORLD_ART.path.forEach((key, index) => tile(key, (ctx, width, height) => drawPathTile(ctx, width, height, index)));
  WORLD_ART.stone.forEach((key, index) => tile(key, (ctx, width, height) => drawStoneTile(ctx, width, height, index)));
  WORLD_ART.plaza.forEach((key, index) => tile(key, (ctx, width, height) => drawPlazaTile(ctx, width, height, index)));
  WORLD_ART.caveFloor.forEach((key, index) => tile(key, (ctx, width, height) => drawCaveFloorTile(ctx, width, height, index)));
  WORLD_ART.caveWall.forEach((key, index) => tile(key, (ctx, width, height) => drawCaveWallTile(ctx, width, height, index)));
  WORLD_ART.indoor.floors.forEach((key, index) => tile(key, (ctx, width, height) => drawIndoorFloorTile(ctx, width, height, index)));
  tile(WORLD_ART.indoor.wall, (ctx, width, height) => drawIndoorWallTile(ctx, width, height));
  tile(WORLD_ART.indoor.door, (ctx, width, height) => drawIndoorDoorTile(ctx, width, height));

  WORLD_ART.trees.forEach((key, index) => registerWorldArtTexture(scene, key, 260, 300, (ctx, width, height) => drawTree(ctx, width, height, index)));
  WORLD_ART.flowers.forEach((key, index) => registerWorldArtTexture(scene, key, 160, 148, (ctx, width, height) => drawFlowerProp(ctx, width, height, index)));
  WORLD_ART.rocks.forEach((key, index) => registerWorldArtTexture(scene, key, 192, 148, (ctx, width, height) => drawRockProp(ctx, width, height, index)));
  registerWorldArtTexture(scene, WORLD_ART.props.sign, 180, 200, drawSignProp);
  registerWorldArtTexture(scene, WORLD_ART.props.lamp, 160, 256, drawLampProp);
  registerWorldArtTexture(scene, WORLD_ART.props.cave, 220, 210, drawCaveProp);
  registerWorldArtTexture(scene, WORLD_ART.props.altar.locked, 240, 224, (ctx, width, height) => drawAltarProp(ctx, width, height, 'locked'));
  registerWorldArtTexture(scene, WORLD_ART.props.altar.unlocked, 240, 224, (ctx, width, height) => drawAltarProp(ctx, width, height, 'unlocked'));
  registerWorldArtTexture(scene, WORLD_ART.props.altar.claimed, 240, 224, (ctx, width, height) => drawAltarProp(ctx, width, height, 'claimed'));
  registerWorldArtTexture(scene, WORLD_ART.props.waygate.locked, 200, 220, (ctx, width, height) => drawWaygateProp(ctx, width, height, false));
  registerWorldArtTexture(scene, WORLD_ART.props.waygate.unlocked, 200, 220, (ctx, width, height) => drawWaygateProp(ctx, width, height, true));
  registerWorldArtTexture(scene, WORLD_ART.wildHint, 64, 64, drawWildHint);

  registerWorldArtTexture(scene, WORLD_ART.buildings.house, 600, 430, drawHouseBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.lab, 600, 430, drawLabBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.center, 600, 430, drawCenterBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.mart, 600, 430, drawMartBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.gym, 600, 430, drawGymBuilding);
  registerWorldArtTexture(scene, WORLD_ART.buildings.museum, 600, 430, drawMuseumBuilding);
}
