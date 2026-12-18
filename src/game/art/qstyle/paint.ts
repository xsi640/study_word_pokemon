export type C = CanvasRenderingContext2D;
export type Fill = string | CanvasGradient;
export type Trace = () => void;

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

export const toRgb = (hex: string): Rgb => {
  const normalized = hex.replace('#', '');
  const full = normalized.length === 3
    ? normalized.split('').map((char) => char + char).join('')
    : normalized;
  const value = Number.parseInt(full, 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
};

export const toHex = (r: number, g: number, b: number): string => {
  const channel = (value: number): string => Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
};

export const mix = (from: string, to: string, amount: number): string => {
  const a = toRgb(from);
  const b = toRgb(to);
  const t = clamp(amount, 0, 1);
  return toHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
};

export const light = (hex: string, amount = 0.3): string => mix(hex, '#fff9ee', amount);
export const dark = (hex: string, amount = 0.3): string => mix(hex, '#35252b', amount);
export const warm = (hex: string, amount = 0.25): string => mix(hex, '#f6b98a', amount);

export const alpha = (hex: string, value: number): string => {
  const { r, g, b } = toRgb(hex);
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${clamp(value, 0, 1).toFixed(3)})`;
};

export const rgbShift = (hex: string, delta: number): string => {
  const { r, g, b } = toRgb(hex);
  return toHex(r + delta, g + delta, b + delta);
};

const rgbToHsl = (r: number, g: number, b: number): [number, number, number] => {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
};

const hslToRgb = (h: number, s: number, l: number): [number, number, number] => {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hue < 60) [rp, gp, bp] = [c, x, 0];
  else if (hue < 120) [rp, gp, bp] = [x, c, 0];
  else if (hue < 180) [rp, gp, bp] = [0, c, x];
  else if (hue < 240) [rp, gp, bp] = [0, x, c];
  else if (hue < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return [(rp + m) * 255, (gp + m) * 255, (bp + m) * 255];
};

export const adjustHsl = (hex: string, satDelta: number, lightDelta: number): string => {
  const { r, g, b } = toRgb(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const [nr, ng, nb] = hslToRgb(h, clamp(s + satDelta, 0, 1), clamp(l + lightDelta, 0, 1));
  return toHex(nr, ng, nb);
};

export const linear = (ctx: C, x0: number, y0: number, x1: number, y1: number, stops: Array<[number, string]>): CanvasGradient => {
  const fill = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) fill.addColorStop(offset, color);
  return fill;
};

export const radial = (ctx: C, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, stops: Array<[number, string]>): CanvasGradient => {
  const fill = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [offset, color] of stops) fill.addColorStop(offset, color);
  return fill;
};

export const trace = (ctx: C, draw: Trace): void => {
  ctx.beginPath();
  draw();
};

export const fill = (ctx: C, draw: Trace, style: Fill): void => {
  trace(ctx, draw);
  ctx.fillStyle = style;
  ctx.fill();
};

export const stroke = (ctx: C, draw: Trace, color: string, width: number): void => {
  trace(ctx, draw);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
};

export const paint = (ctx: C, draw: Trace, style: Fill, outline?: string, width = 0): void => {
  trace(ctx, draw);
  ctx.fillStyle = style;
  ctx.fill();
  if (outline && width > 0) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
};

export const clipped = (ctx: C, draw: Trace, inner: () => void): void => {
  ctx.save();
  ctx.beginPath();
  draw();
  ctx.clip();
  inner();
  ctx.restore();
};

export const ellipse = (ctx: C, x: number, y: number, rx: number, ry: number, rotation = 0): void => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(rx, 0.01), Math.max(ry, 0.01), rotation, 0, Math.PI * 2);
};

export const roundedRect = (ctx: C, x: number, y: number, width: number, height: number, radius: number): void => {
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
};

export const capsulePath = (ctx: C, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number): void => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  ctx.beginPath();
  ctx.moveTo(x0 + nx * r0, y0 + ny * r0);
  ctx.lineTo(x1 + nx * r1, y1 + ny * r1);
  ctx.arc(x1, y1, r1, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.lineTo(x0 - nx * r0, y0 - ny * r0);
  ctx.arc(x0, y0, r0, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();
};

export const starPath = (ctx: C, x: number, y: number, outer: number, inner: number, points = 4, rotation = -Math.PI / 2): void => {
  ctx.beginPath();
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = rotation + (index * Math.PI) / points;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
};

export const sparkle = (ctx: C, x: number, y: number, size: number, color: string, opacity = 0.85): void => {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  starPath(ctx, x, y, size, size * 0.24, 4);
  ctx.fill();
  ctx.restore();
};
