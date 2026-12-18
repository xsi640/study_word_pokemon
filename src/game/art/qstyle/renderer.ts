import type { ChibiLook, ChibiPose, ChibiView } from '../chibi-art';
import {
  alpha,
  capsulePath,
  clipped,
  dark,
  ellipse,
  fill,
  light,
  linear,
  mix,
  paint,
  radial,
  roundedRect,
  sparkle,
  starPath,
  stroke,
  trace,
  type C,
  type Fill
} from './paint';
import {
  faceLine,
  lineFor,
  makeQPalette,
  Q_STYLE_PROFILES,
  Q_STYLE_LIST,
  resolveQGeometry,
  type QGeometry,
  type QPalette,
  type QStyleId,
  type QStyleProfile,
  type QStyleRenderer
} from './styles';

type Motion = -1 | 0 | 1;
type ArmMode = NonNullable<ChibiLook['portraitArms']>;

interface Brush {
  ctx: C;
  look: ChibiLook;
  p: QStyleProfile;
  g: QGeometry;
  pal: QPalette;
  view: ChibiView;
  motion: Motion;
  silhouette?: boolean;
}

interface PartOptions {
  fill?: Fill;
  outline?: string;
  width?: number;
  x0?: number;
  y0?: number;
  x1?: number;
  y1?: number;
}

const shadowInk = (s: Brush, color: string, strength = 0.24): string => alpha(dark(color, 0.45), strength);

const tune = (s: Brush, color: string): string => {
  if (s.p.paletteMode === 'pastel') return mix(color, '#fff3e3', 0.2);
  if (s.p.paletteMode === 'vivid') return light(color, 0.035);
  if (s.p.paletteMode === 'punch') return mix(color, '#fff4ec', 0.04);
  return color;
};

const surface = (s: Brush, color: string, x0 = -30, y0 = -64, x1 = 28, y1 = 4): Fill => {
  const { ctx, p } = s;
  switch (p.shading) {
    case 'gloss':
      return linear(ctx, x0, y0, x1, y1, [
        [0, light(color, 0.46)],
        [0.28, light(color, 0.18)],
        [0.64, color],
        [1, dark(color, 0.22)]
      ]);
    case 'cel':
      return linear(ctx, x0, y0, x1, y1, [
        [0, light(color, 0.16)],
        [0.56, light(color, 0.04)],
        [0.57, color],
        [0.74, mix(color, dark(color, 0.22), 0.42)],
        [0.75, dark(color, 0.12)],
        [1, dark(color, 0.2)]
      ]);
    case 'flat':
      return color;
    case 'vivid':
      return linear(ctx, x0, y0, x1, y1, [
        [0, light(color, 0.4)],
        [0.24, light(color, 0.08)],
        [0.7, color],
        [1, dark(color, 0.14)]
      ]);
    default:
      return color;
  }
};

const drawHairBackCover = (s: Brush): void => {
  const { ctx, look, g, pal, p, view } = s;
  const hx = view === 'side' ? 3 : 0;
  const hy = g.headY;
  const rx = g.headRx;
  const ry = g.headRy;
  const color = pal.hair;
  ctx.save();
  ctx.translate(hx, 0);
  const draw = () => {
    if (look.hairStyle === 'bob') {
      ctx.moveTo(0, hy - ry - 3);
      ctx.bezierCurveTo(rx * 0.7, hy - ry - 4, rx + 6, hy - ry * 0.42, rx + 6, hy + ry * 0.12);
      ctx.bezierCurveTo(rx + 7, hy + ry * 0.72, rx * 0.62, hy + ry + 8, rx * 0.28, hy + ry + 10);
      ctx.quadraticCurveTo(0, hy + ry + 13, -rx * 0.28, hy + ry + 10);
      ctx.bezierCurveTo(-rx * 0.62, hy + ry + 8, -rx - 7, hy + ry * 0.72, -rx - 6, hy + ry * 0.12);
      ctx.bezierCurveTo(-rx - 6, hy - ry * 0.42, -rx * 0.7, hy - ry - 4, 0, hy - ry - 3);
      ctx.closePath();
      return;
    }
    ctx.moveTo(0, hy - ry - 2);
    ctx.bezierCurveTo(rx * 0.64, hy - ry - 2, rx + 3, hy - ry * 0.52, rx + 1, hy - ry * 0.06);
    ctx.bezierCurveTo(rx + 1, hy + ry * 0.54, rx * 0.58, hy + ry * 0.78, rx * 0.24, hy + ry * 0.82);
    ctx.quadraticCurveTo(0, hy + ry * 0.88, -rx * 0.24, hy + ry * 0.82);
    ctx.bezierCurveTo(-rx * 0.58, hy + ry * 0.78, -rx - 1, hy + ry * 0.54, -rx - 1, hy - ry * 0.06);
    ctx.bezierCurveTo(-rx - 3, hy - ry * 0.52, -rx * 0.64, hy - ry - 2, 0, hy - ry - 2);
    ctx.closePath();
  };
  part(s, draw, color, { fill: surface(s, color, -rx, hy - ry - 3, rx + 3, hy + ry + 8) });
  celBand(s, draw, color, 1);
  hairShine(s, draw, -rx * 0.4, hy - ry * 0.52, rx * 0.42, ry * 0.3);

  if (look.hairStyle === 'spiky') {
    const spikes: ReadonlyArray<readonly [number, number, number, number]> = [
      [-rx + 5, hy - ry * 0.5, -rx - 10, hy - ry * 0.68],
      [-rx * 0.55, hy - ry - 2, -rx * 0.72, hy - ry - 14],
      [0, hy - ry - 2, 1, hy - ry - 16],
      [rx * 0.58, hy - ry - 1, rx * 0.78, hy - ry - 13],
      [rx - 4, hy - ry * 0.47, rx + 11, hy - ry * 0.58],
      [-rx + 1, hy + 1, -rx - 9, hy + ry * 0.12],
      [rx - 1, hy + 1, rx + 9, hy + ry * 0.14]
    ];
    for (const [bx, by, tx, ty] of spikes) {
      part(s, () => {
        const dir = Math.sign(tx - bx) || 1;
        ctx.moveTo(bx - dir * 3, by - 7);
        ctx.quadraticCurveTo((bx + tx) * 0.5, by - 11, tx, ty);
        ctx.quadraticCurveTo((bx + tx) * 0.52, by + 2, bx + dir * 4, by + 8);
        ctx.closePath();
      }, color);
    }
  }
  if (look.hairStyle === 'swept') {
    ink(s, alpha(pal.hairShade, 0.58), Math.max(1, p.lineWidth * 0.55), () => {
      ctx.moveTo(-rx * 0.25, hy - ry * 0.72);
      ctx.quadraticCurveTo(rx * 0.34, hy - ry * 0.5, rx * 0.46, hy + ry * 0.28);
      ctx.moveTo(-rx * 0.64, hy - ry * 0.16);
      ctx.quadraticCurveTo(-rx * 0.28, hy + ry * 0.22, -rx * 0.34, hy + ry * 0.58);
    });
  }
  ctx.restore();
};

const traceSideFringe = (s: Brush): void => {
  const { ctx, look, p } = s;
  const hx = 3;
  const { headY: hy, headRx: rx, headRy: ry } = s.g;
  const sharp = p.hair === 'bold' ? 1.35 : p.hair === 'soft' ? 0.56 : 1;
  ctx.moveTo(hx - rx * 0.9, hy + ry * 0.25);
  ctx.bezierCurveTo(hx - rx - 4, hy - ry * 0.5, hx - rx * 0.45, hy - ry - 4, hx + rx * 0.15, hy - ry - 3);
  ctx.bezierCurveTo(hx + rx * 0.72, hy - ry - 3, hx + rx + 2, hy - ry * 0.45, hx + rx - 2, hy - ry * 0.06);
  ctx.quadraticCurveTo(hx + rx * 0.82, hy - ry * (0.24 - sharp * 0.02), hx + rx * 0.66, hy - ry * (0.06 + sharp * 0.05));
  ctx.quadraticCurveTo(hx + rx * 0.52, hy - ry * 0.24, hx + rx * 0.36, hy - ry * (0.04 + sharp * 0.05));
  ctx.quadraticCurveTo(hx + rx * 0.27, hy - ry * 0.21, hx + rx * 0.2, hy - ry * 0.08);
  ctx.quadraticCurveTo(hx + rx * 0.05, hy - ry * 0.25, hx - rx * 0.1, hy - ry * 0.31);
  ctx.quadraticCurveTo(hx - rx * 0.37, hy - ry * 0.2, hx - rx * 0.32, hy - ry * 0.04);
  if (look.hairStyle === 'bob') {
    ctx.quadraticCurveTo(hx - rx * 0.42, hy + ry * 0.48, hx - rx * 0.64, hy + ry * 0.64);
    ctx.quadraticCurveTo(hx - rx * 0.92, hy + ry * 0.56, hx - rx * 0.9, hy + ry * 0.25);
  } else if (look.hairStyle === 'ponytail' || look.sideLocks) {
    ctx.quadraticCurveTo(hx - rx * 0.44, hy + ry * 0.42, hx - rx * 0.7, hy + ry * 0.53);
    ctx.quadraticCurveTo(hx - rx * 0.88, hy + ry * 0.44, hx - rx * 0.9, hy + ry * 0.25);
  } else {
    ctx.lineTo(hx - rx * 0.86, hy + ry * 0.23);
  }
  ctx.closePath();
};

const traceFrontFringe = (s: Brush): void => {
  const { ctx, look, p } = s;
  const { headY: hy, headRx: rx, headRy: ry } = s.g;
  if (look.hairStyle === 'spiky') {
    const tip = p.hair === 'bold' ? 1.25 : p.hair === 'soft' ? 0.62 : 1;
    ctx.moveTo(-rx + 1, hy - 4);
    ctx.lineTo(-rx - 4 * tip, hy - ry * 0.5);
    ctx.lineTo(-rx * 0.82, hy - ry * 0.78);
    ctx.lineTo(-rx * 0.92, hy - ry - 7 * tip);
    ctx.lineTo(-rx * 0.55, hy - ry - 4);
    ctx.lineTo(-rx * 0.44, hy - ry - 11 * tip);
    ctx.lineTo(-rx * 0.12, hy - ry - 5);
    ctx.lineTo(0, hy - ry - 12 * tip);
    ctx.lineTo(rx * 0.16, hy - ry - 5);
    ctx.lineTo(rx * 0.5, hy - ry - 11 * tip);
    ctx.lineTo(rx * 0.58, hy - ry - 3);
    ctx.lineTo(rx * 0.94, hy - ry - 6 * tip);
    ctx.lineTo(rx * 0.84, hy - ry * 0.77);
    ctx.lineTo(rx + 4 * tip, hy - ry * 0.48);
    ctx.lineTo(rx - 1, hy - 4);
    ctx.quadraticCurveTo(rx * 0.78, hy - ry * 0.3, rx * 0.58, hy - ry * 0.07);
    ctx.quadraticCurveTo(rx * 0.46, hy - ry * 0.28, rx * 0.3, hy - ry * 0.02);
    ctx.quadraticCurveTo(rx * 0.18, hy - ry * 0.28, rx * 0.02, hy - ry * 0.01);
    ctx.quadraticCurveTo(-rx * 0.14, hy - ry * 0.28, -rx * 0.3, hy - ry * 0.02);
    ctx.quadraticCurveTo(-rx * 0.46, hy - ry * 0.27, -rx * 0.62, hy - ry * 0.06);
    ctx.quadraticCurveTo(-rx * 0.82, hy - ry * 0.26, -rx + 1, hy - 4);
    ctx.closePath();
    return;
  }
  if (look.hairStyle === 'bob') {
    ctx.moveTo(-rx + 1, hy - 2);
    ctx.bezierCurveTo(-rx - 2, hy - ry * 0.8, -rx * 0.5, hy - ry - 4, 0, hy - ry - 3);
    ctx.bezierCurveTo(rx * 0.5, hy - ry - 4, rx + 2, hy - ry * 0.8, rx - 1, hy - 2);
    ctx.quadraticCurveTo(rx * 0.9, hy - ry * 0.2, rx * 0.62, hy - ry * 0.02);
    ctx.quadraticCurveTo(rx * 0.48, hy - ry * 0.32, rx * 0.22, hy - ry * 0.24);
    ctx.quadraticCurveTo(rx * 0.1, hy - ry * 0.27, 0, hy - ry * 0.21);
    ctx.quadraticCurveTo(-rx * 0.1, hy - ry * 0.27, -rx * 0.22, hy - ry * 0.24);
    ctx.quadraticCurveTo(-rx * 0.48, hy - ry * 0.32, -rx * 0.62, hy - ry * 0.02);
    ctx.quadraticCurveTo(-rx * 0.9, hy - ry * 0.2, -rx + 1, hy - 2);
    ctx.closePath();
    return;
  }
  if (look.hairStyle === 'bun') {
    ctx.moveTo(-rx + 1, hy - 3);
    ctx.bezierCurveTo(-rx - 2, hy - ry * 0.72, -rx * 0.6, hy - ry - 4, -rx * 0.08, hy - ry - 4);
    ctx.quadraticCurveTo(0, hy - ry + 2, rx * 0.1, hy - ry - 4);
    ctx.bezierCurveTo(rx * 0.6, hy - ry - 4, rx + 2, hy - ry * 0.72, rx - 1, hy - 3);
    ctx.quadraticCurveTo(rx * 0.74, hy - ry * 0.28, rx * 0.46, hy - ry * 0.16);
    ctx.quadraticCurveTo(rx * 0.26, hy - ry * 0.02, 0, hy - ry * 0.27);
    ctx.quadraticCurveTo(-rx * 0.26, hy - ry * 0.02, -rx * 0.46, hy - ry * 0.16);
    ctx.quadraticCurveTo(-rx * 0.74, hy - ry * 0.28, -rx + 1, hy - 3);
    ctx.closePath();
    return;
  }
  if (look.hairStyle === 'swept') {
    ctx.moveTo(-rx + 2, hy - 2);
    ctx.bezierCurveTo(-rx - 2, hy - ry * 0.82, -rx * 0.4, hy - ry - 5, rx * 0.14, hy - ry - 3);
    ctx.bezierCurveTo(rx * 0.66, hy - ry - 3, rx + 3, hy - ry * 0.6, rx - 1, hy + 1);
    ctx.quadraticCurveTo(rx * 0.78, hy - ry * 0.28, rx * 0.52, hy - ry * 0.07);
    ctx.quadraticCurveTo(rx * 0.28, hy - ry * 0.28, rx * 0.02, hy - ry * 0.04);
    ctx.quadraticCurveTo(-rx * 0.22, hy - ry * 0.16, -rx * 0.42, hy - ry * 0.11);
    ctx.quadraticCurveTo(-rx * 0.68, hy - ry * 0.1, -rx + 2, hy - 2);
    ctx.closePath();
    return;
  }
  if (look.hairStyle === 'ponytail') {
    ctx.moveTo(-rx + 2, hy - 3);
    ctx.bezierCurveTo(-rx - 1, hy - ry * 0.8, -rx * 0.45, hy - ry - 5, 0, hy - ry - 4);
    ctx.bezierCurveTo(rx * 0.66, hy - ry - 5, rx + 1, hy - ry * 0.55, rx - 1, hy + 1);
    ctx.quadraticCurveTo(rx * 0.76, hy - ry * 0.25, rx * 0.5, hy - ry * 0.1);
    ctx.quadraticCurveTo(rx * 0.3, hy - ry * 0.02, rx * 0.12, hy - ry * 0.19);
    ctx.quadraticCurveTo(-rx * 0.1, hy - ry * 0.05, -rx * 0.28, hy - ry * 0.16);
    ctx.quadraticCurveTo(-rx * 0.55, hy - ry * 0.03, -rx + 2, hy - 3);
    ctx.closePath();
    return;
  }
  ctx.moveTo(-rx + 1, hy - 5);
  ctx.bezierCurveTo(-rx - 1, hy - ry * 0.72, -rx * 0.56, hy - ry - 4, 0, hy - ry - 3);
  ctx.bezierCurveTo(rx * 0.58, hy - ry - 3, rx + 1, hy - ry * 0.7, rx - 1, hy - 5);
  ctx.quadraticCurveTo(rx * 0.86, hy - ry * 0.27, rx * 0.62, hy - ry * 0.08);
  ctx.quadraticCurveTo(rx * 0.48, hy - ry * 0.29, rx * 0.28, hy - ry * 0.04);
  ctx.quadraticCurveTo(rx * 0.14, hy - ry * 0.28, 0, hy - ry * 0.05);
  ctx.quadraticCurveTo(-rx * 0.14, hy - ry * 0.28, -rx * 0.28, hy - ry * 0.04);
  ctx.quadraticCurveTo(-rx * 0.48, hy - ry * 0.29, -rx * 0.62, hy - ry * 0.08);
  ctx.quadraticCurveTo(-rx * 0.86, hy - ry * 0.27, -rx + 1, hy - 5);
  ctx.closePath();
};

const finishHair = (s: Brush, draw: () => void, bounds: readonly [number, number, number, number], flip = 1): void => {
  const { ctx, pal, p } = s;
  const [x0, y0, x1, y1] = bounds;
  part(s, draw, pal.hair, { fill: surface(s, pal.hair, x0, y0, x1, y1) });
  celBand(s, draw, pal.hair, flip >= 0 ? 1 : -1);
  if (p.hair === 'bold' && !s.silhouette) {
    clipTo(s, draw, () => {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = tune(s, s.look.accent);
      ctx.beginPath();
      ctx.moveTo(x0 - 4, y0 + (y1 - y0) * 0.58);
      ctx.quadraticCurveTo((x0 + x1) * 0.42, y0 + (y1 - y0) * 0.22, x1 + 4, y0 + (y1 - y0) * 0.09);
      ctx.lineTo(x1 + 4, y0 - 8);
      ctx.lineTo(x0 - 4, y0 - 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }
  const width = x1 - x0;
  hairShine(s, draw, x0 + width * 0.34, y0 + (y1 - y0) * 0.25, width * 0.27, Math.max(5, (y1 - y0) * 0.11), flip);
  if (p.hair === 'anime') {
    ink(s, alpha(pal.hairShade, 0.54), Math.max(0.9, p.lineWidth * 0.46), () => {
      ctx.moveTo(x0 + width * 0.55, y0 + (y1 - y0) * 0.25);
      ctx.quadraticCurveTo(x0 + width * 0.66, y0 + (y1 - y0) * 0.52, x0 + width * 0.58, y0 + (y1 - y0) * 0.76);
      ctx.moveTo(x0 + width * 0.23, y0 + (y1 - y0) * 0.29);
      ctx.quadraticCurveTo(x0 + width * 0.18, y0 + (y1 - y0) * 0.54, x0 + width * 0.24, y0 + (y1 - y0) * 0.72);
    });
  }
};

const drawHairFront = (s: Brush): void => {
  const { ctx, look, g, pal, p, view } = s;
  const hx = view === 'side' ? 3 : 0;
  const { headY: hy, headRx: rx, headRy: ry } = g;
  const draw = () => {
    if (view === 'side') {
      traceSideFringe(s);
      return;
    }
    traceFrontFringe(s);
  };
  finishHair(s, draw, [hx - rx - 3, hy - ry - 5, hx + rx + 3, hy + ry * 0.8], view === 'side' ? 1 : -1);

  const drawLock = (side: -1 | 1): void => {
    if (look.hairStyle !== 'bob' && !look.sideLocks) return;
    const bob = look.hairStyle === 'bob';
    const length = bob ? ry * 1.08 : ry * 0.52;
    const lock = () => {
      ctx.moveTo(hx + side * rx * 0.9, hy - ry * 0.28);
      ctx.bezierCurveTo(hx + side * (rx + 4), hy - ry * 0.02, hx + side * (rx + 4), hy + length * 0.55, hx + side * rx * 0.88, hy + length);
      ctx.quadraticCurveTo(hx + side * rx * 0.7, hy + length + 4, hx + side * rx * 0.68, hy + length - 4);
      ctx.bezierCurveTo(hx + side * rx * 0.8, hy + length * 0.54, hx + side * rx * 0.77, hy + ry * 0.14, hx + side * rx * 0.72, hy - ry * 0.12);
      ctx.closePath();
    };
    finishHair(s, lock, [hx - rx - 3, hy - ry * 0.3, hx + rx + 3, hy + length + 5], side);
  };
  drawLock(-1);
  if (view !== 'side') drawLock(1);
  if (p.hair === 'anime' && view !== 'side') {
    ink(s, alpha(pal.hairShade, 0.58), Math.max(0.9, p.lineWidth * 0.48), () => {
      ctx.moveTo(-rx * 0.72, hy - ry * 0.6);
      ctx.quadraticCurveTo(-rx * 0.42, hy - ry * 0.77, -rx * 0.2, hy - ry * 0.64);
      ctx.moveTo(rx * 0.12, hy - ry * 0.73);
      ctx.quadraticCurveTo(rx * 0.42, hy - ry * 0.7, rx * 0.68, hy - ry * 0.48);
    });
  }
};

const drawHat = (s: Brush): void => {
  const { ctx, look, g, pal, p, view } = s;
  if (look.hat === 'none') return;
  const hx = view === 'side' ? 3 : 0;
  const { headY: hy, headRx: rx, headRy: ry } = g;
  const color = tune(s, look.hatColor ?? look.accent);
  const band = tune(s, look.hatBand ?? pal.white);
  const shift = view === 'side' ? -2 : 0;

  if (look.hat === 'cap') {
    const crown = () => {
      ctx.moveTo(hx - rx + 1 + shift, hy - ry * 0.36);
      ctx.bezierCurveTo(hx - rx + shift, hy - ry - 8, hx - rx * 0.45 + shift, hy - ry - 13, hx + shift, hy - ry - 13);
      ctx.bezierCurveTo(hx + rx * 0.5 + shift, hy - ry - 13, hx + rx + shift, hy - ry - 7, hx + rx - 1 + shift, hy - ry * 0.36);
      ctx.quadraticCurveTo(hx + shift, hy - ry * 0.1, hx - rx + 1 + shift, hy - ry * 0.36);
      ctx.closePath();
    };
    part(s, crown, color, { fill: surface(s, color, hx - rx, hy - ry - 12, hx + rx, hy - ry * 0.2) });
    celBand(s, crown, color, view === 'side' ? -1 : 1);
    glossBlob(s, crown, hx - rx * 0.42 + shift, hy - ry * 0.82, rx * 0.44, 8, '#fffdf6', 0.64, -0.15);
    ink(s, alpha(pal.hairShade, 0.32), Math.max(0.9, p.lineWidth * 0.48), () => {
      ctx.moveTo(hx + shift, hy - ry - 11);
      ctx.quadraticCurveTo(hx - 3 + shift, hy - ry * 0.62, hx + shift, hy - ry * 0.36);
      ctx.moveTo(hx - rx * 0.42 + shift, hy - ry * 0.63);
      ctx.quadraticCurveTo(hx - rx * 0.16 + shift, hy - ry * 0.55, hx + rx * 0.06 + shift, hy - ry * 0.64);
    });

    if (view === 'back') {
      const opening = () => ellipse(ctx, hx + shift, hy - ry * 0.34, rx * 0.52, ry * 0.16, 0);
      part(s, opening, dark(color, 0.14), {
        fill: alpha(dark(pal.hair, 0.42), 0.84),
        width: 0.78
      });
      const strap = () => roundedRect(ctx, hx - rx * 0.44, hy - ry * 0.42, rx * 0.88, 5.2, 2.6);
      part(s, strap, band, { width: 0.68 });
      part(s, () => roundedRect(ctx, hx - 4.2, hy - ry * 0.4, 8.4, 5.2, 2), color, { width: 0.55 });
      return;
    }

    const visor = () => {
      if (view === 'side') {
        ctx.moveTo(hx + rx * 0.15, hy - ry * 0.38);
        ctx.quadraticCurveTo(hx + rx + 8, hy - ry * 0.42, hx + rx + 18, hy - ry * 0.24);
        ctx.quadraticCurveTo(hx + rx + 12, hy - ry * 0.08, hx + rx * 0.22, hy - ry * 0.2);
        ctx.closePath();
      } else {
        ctx.moveTo(hx - rx + 2, hy - ry * 0.38);
        ctx.quadraticCurveTo(hx, hy - ry * 0.19, hx + rx - 2, hy - ry * 0.38);
        ctx.quadraticCurveTo(hx + rx + 5, hy - ry * 0.25, hx + rx - 2, hy - ry * 0.14);
        ctx.quadraticCurveTo(hx, hy - ry * 0.03, hx - rx + 2, hy - ry * 0.14);
        ctx.quadraticCurveTo(hx - rx - 5, hy - ry * 0.26, hx - rx + 2, hy - ry * 0.38);
        ctx.closePath();
      }
    };
    part(s, visor, dark(color, 0.13), { fill: surface(s, dark(color, 0.1), hx - rx - 4, hy - ry * 0.38, hx + rx + 10, hy - ry * 0.1) });
    glossBlob(s, visor, hx - rx * 0.18, hy - ry * 0.27, rx * 0.44, 3.4, '#fffdf6', 0.54, 0.04);
    if (look.emblem && look.emblem !== 'none') {
      drawEmblem(s, look.emblem, hx + shift + (view === 'side' ? rx * 0.36 : 0), hy - ry * 0.62, 6.7, band, lineFor(band, pal, p));
    }
    return;
  }

  if (look.hat === 'bandana') {
    const cloth = () => {
      ctx.moveTo(hx - rx + 1, hy - ry * 0.28);
      ctx.bezierCurveTo(hx - rx, hy - ry * 0.78, hx - rx * 0.5, hy - ry - 8, hx + shift, hy - ry - 8);
      ctx.bezierCurveTo(hx + rx * 0.52, hy - ry - 8, hx + rx + 2, hy - ry * 0.76, hx + rx - 1, hy - ry * 0.28);
      ctx.quadraticCurveTo(hx + rx * 0.45, hy - ry * 0.02, hx + shift, hy - ry * 0.08);
      ctx.quadraticCurveTo(hx - rx * 0.48, hy - ry * 0.02, hx - rx + 1, hy - ry * 0.28);
      ctx.closePath();
    };
    part(s, cloth, color, { fill: surface(s, color, hx - rx, hy - ry - 8, hx + rx, hy - ry * 0.15) });
    celBand(s, cloth, color, 1);
    glossBlob(s, cloth, hx - rx * 0.38, hy - ry * 0.67, rx * 0.38, 6, '#fffdf6', 0.52, -0.2);
    if (!s.silhouette) {
      ctx.save();
      clipTo(s, cloth, () => {
        ctx.fillStyle = alpha(band, 0.64);
        for (const [px, py] of [[-24, -1], [-11, 3], [4, -2], [17, 4], [27, -2], [-2, -7], [20, -8]] as const) {
          ellipse(ctx, hx + px, hy - ry * 0.48 + py, 2.1, 2.1);
          ctx.fill();
        }
      });
      ctx.restore();
    }
    const knotX = view === 'back' ? hx : view === 'side' ? hx - rx + 2 : hx + rx - 3;
    const knotY = hy - ry * 0.36;
    part(s, () => ellipse(ctx, knotX, knotY, 6.2, 5.6, 0.2), band, { width: 0.8 });
    if (view === 'back') {
      for (const side of [-1, 1] as const) {
        part(s, () => {
          ctx.moveTo(knotX, knotY + 2);
          ctx.quadraticCurveTo(knotX + side * 7, knotY + 8, knotX + side * 11, knotY + 17);
          ctx.lineTo(knotX + side * 2, knotY + 14);
          ctx.closePath();
        }, color, { width: 0.8 });
      }
    } else {
      const tailDir = view === 'side' ? -1 : 1;
      part(s, () => {
        ctx.moveTo(knotX, knotY + 2);
        ctx.quadraticCurveTo(knotX + tailDir * 7, knotY + 8, knotX + tailDir * 10, knotY + 17);
        ctx.lineTo(knotX + tailDir * 2, knotY + 14);
        ctx.closePath();
      }, color, { width: 0.8 });
    }
    return;
  }

  if (look.hat === 'beanie') {
    const hatBody = () => {
      ctx.moveTo(hx - rx - 1 + shift, hy - ry * 0.44);
      ctx.bezierCurveTo(hx - rx + shift, hy - ry - 8, hx - rx * 0.48 + shift, hy - ry - 14, hx + shift, hy - ry - 14);
      ctx.bezierCurveTo(hx + rx * 0.48 + shift, hy - ry - 14, hx + rx + shift, hy - ry - 8, hx + rx + 1 + shift, hy - ry * 0.44);
      ctx.quadraticCurveTo(hx + shift, hy - ry * 0.24, hx - rx - 1 + shift, hy - ry * 0.44);
      ctx.closePath();
    };
    part(s, hatBody, color, { fill: surface(s, color, hx - rx, hy - ry - 13, hx + rx, hy - ry * 0.28) });
    celBand(s, hatBody, color, 1);
    glossBlob(s, hatBody, hx - rx * 0.4 + shift, hy - ry * 0.78, rx * 0.4, 8, '#fffdf6', 0.6, -0.2);
    ink(s, alpha(pal.hairShade, 0.34), Math.max(0.9, p.lineWidth * 0.46), () => {
      ctx.moveTo(hx - rx * 0.44 + shift, hy - ry * 0.64);
      ctx.quadraticCurveTo(hx - rx * 0.2 + shift, hy - ry - 7, hx + shift, hy - ry - 7);
      ctx.moveTo(hx + shift, hy - ry - 7);
      ctx.quadraticCurveTo(hx + rx * 0.3 + shift, hy - ry - 5, hx + rx * 0.5 + shift, hy - ry * 0.57);
    });
    const cuff = () => {
      if (view === 'side') {
        ctx.moveTo(hx - rx + 2, hy - ry * 0.5);
        ctx.quadraticCurveTo(hx, hy - ry * 0.4, hx + rx - 2, hy - ry * 0.48);
        ctx.lineTo(hx + rx - 2, hy - ry * 0.24);
        ctx.quadraticCurveTo(hx, hy - ry * 0.16, hx - rx + 2, hy - ry * 0.25);
        ctx.closePath();
      } else {
        roundedRect(ctx, hx - rx - 2, hy - ry * 0.48, rx * 2 + 4, ry * 0.28, 7.5);
      }
    };
    part(s, cuff, band, { width: 0.9 });
    ink(s, alpha(dark(band, 0.3), 0.48), Math.max(0.8, p.lineWidth * 0.42), () => {
      for (const x of [-0.6, -0.2, 0.2, 0.6]) {
        ctx.moveTo(hx + rx * x + shift, hy - ry * 0.43);
        ctx.lineTo(hx + rx * x + shift, hy - ry * 0.24);
      }
    });
    return;
  }

  if (look.hat === 'straw') {
    const brim = () => ellipse(ctx, hx + (view === 'side' ? 3 : 0), hy - ry * 0.34, rx + 15, 8.4, view === 'side' ? 0.04 : 0);
    part(s, brim, color, { fill: surface(s, color, hx - rx - 12, hy - ry * 0.54, hx + rx + 15, hy - ry * 0.12) });
    glossBlob(s, brim, hx - rx * 0.3, hy - ry * 0.43, rx * 0.68, 3.5, '#fffdf6', 0.58, -0.02);
    ink(s, alpha(dark(color, 0.3), 0.5), Math.max(0.75, p.lineWidth * 0.4), () => {
      for (const offset of [-0.58, -0.26, 0.08, 0.42]) {
        ctx.moveTo(hx + offset * rx - 8, hy - ry * 0.35);
        ctx.quadraticCurveTo(hx + offset * rx, hy - ry * 0.41, hx + offset * rx + 10, hy - ry * 0.33);
      }
    });
    const crown = () => {
      ctx.moveTo(hx - rx * 0.68, hy - ry * 0.38);
      ctx.bezierCurveTo(hx - rx * 0.64, hy - ry * 0.85, hx - rx * 0.3, hy - ry - 10, hx, hy - ry - 10);
      ctx.bezierCurveTo(hx + rx * 0.3, hy - ry - 10, hx + rx * 0.64, hy - ry * 0.85, hx + rx * 0.68, hy - ry * 0.38);
      ctx.quadraticCurveTo(hx, hy - ry * 0.25, hx - rx * 0.68, hy - ry * 0.38);
      ctx.closePath();
    };
    part(s, crown, color, { fill: surface(s, color, hx - rx, hy - ry - 10, hx + rx, hy - ry * 0.3) });
    const ribbon = () => {
      ctx.moveTo(hx - rx * 0.67, hy - ry * 0.55);
      ctx.quadraticCurveTo(hx, hy - ry * 0.43, hx + rx * 0.67, hy - ry * 0.55);
      ctx.lineTo(hx + rx * 0.64, hy - ry * 0.37);
      ctx.quadraticCurveTo(hx, hy - ry * 0.25, hx - rx * 0.64, hy - ry * 0.37);
      ctx.closePath();
    };
    part(s, ribbon, band, { width: 0.76 });
    glossBlob(s, crown, hx - rx * 0.27, hy - ry * 0.78, rx * 0.32, 5.5, '#fffdf6', 0.62, -0.2);
    return;
  }

  if (look.hat === 'nurseCap') {
    ctx.save();
    ctx.translate(hx, hy - ry * 0.74);
    ctx.rotate(-0.07);
    const cap = () => {
      ctx.moveTo(-22, -8);
      ctx.quadraticCurveTo(-20, -25, 0, -27);
      ctx.quadraticCurveTo(20, -27, 25, -11);
      ctx.quadraticCurveTo(2, -4, -22, -8);
      ctx.closePath();
    };
    part(s, cap, color, { width: 0.86, fill: surface(s, color, -22, -27, 22, -4) });
    part(s, () => {
      ctx.moveTo(-20, -8);
      ctx.quadraticCurveTo(1, -3, 23, -11);
      ctx.lineTo(21, -4);
      ctx.quadraticCurveTo(1, 4, -18, -1);
      ctx.closePath();
    }, band, { width: 0.72 });
    if (!s.silhouette) {
      ctx.fillStyle = tune(s, look.accent);
      roundedRect(ctx, -1.8, -21, 3.6, 11, 1.5);
      ctx.fill();
      roundedRect(ctx, -5.4, -17.4, 10.8, 3.6, 1.5);
      ctx.fill();
    }
    glossBlob(s, cap, -8, -18, 8, 3, '#ffffff', 0.72, -0.1);
    ctx.restore();
  }
};

const part = (s: Brush, draw: () => void, color: string, options: PartOptions = {}): void => {
  const outline = options.outline ?? lineFor(color, s.pal, s.p);
  const width = (options.width ?? 1) * s.p.lineWidth;
  if (s.silhouette) {
    paint(s.ctx, draw, s.pal.white, s.pal.white, width * 2.2);
    return;
  }
  const style = options.fill ?? surface(s, color, options.x0, options.y0, options.x1, options.y1);
  paint(s.ctx, draw, style, outline, width);
};

const ink = (s: Brush, color: string, width: number, draw: () => void): void => {
  if (s.silhouette) return;
  stroke(s.ctx, draw, color, width);
};

const clipTo = (s: Brush, draw: () => void, inner: () => void): void => {
  clipped(s.ctx, draw, inner);
};

const glossBlob = (
  s: Brush,
  draw: () => void,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color = '#fffdf6',
  opacity = 0.68,
  rotation = -0.42
): void => {
  if (s.p.shading === 'flat' || s.silhouette) return;
  clipTo(s, draw, () => {
    const { ctx } = s;
    const strong = s.p.shading === 'gloss' || s.p.shading === 'vivid';
    const gradient = radial(ctx, x - rx * 0.25, y - ry * 0.25, 0, x, y, Math.max(rx, ry), [
      [0, alpha(color, opacity * (strong ? 1 : 0.72))],
      [0.52, alpha(color, opacity * (strong ? 0.52 : 0.24))],
      [1, alpha(color, 0)]
    ]);
    ellipse(ctx, x, y, rx, ry, rotation);
    ctx.fillStyle = gradient;
    ctx.fill();
  });
};

const celBand = (s: Brush, draw: () => void, color: string, side = 1): void => {
  if (s.p.shading !== 'cel' || s.silhouette) return;
  clipTo(s, draw, () => {
    const { ctx } = s;
    ctx.fillStyle = alpha(dark(color, 0.34), 0.56);
    ctx.beginPath();
    ctx.moveTo(side * 46, -170);
    ctx.quadraticCurveTo(side * 20, -118, side * 30, -78);
    ctx.quadraticCurveTo(side * 38, -48, side * 18, 12);
    ctx.lineTo(side * 70, 12);
    ctx.closePath();
    ctx.fill();
  });
};

const traceStar = (ctx: C, x: number, y: number, outer: number, inner: number, points = 5, rotation = -Math.PI / 2): void => {
  starPath(ctx, x, y, outer, inner, points, rotation);
};

const drawEmblem = (
  s: Brush,
  emblem: NonNullable<ChibiLook['emblem']>,
  x: number,
  y: number,
  size: number,
  color: string,
  detail = lineFor(color, s.pal, s.p),
  flat = false
): void => {
  if (emblem === 'none' || s.silhouette) return;
  const { ctx } = s;
  ctx.save();
  ctx.translate(x, y);
  const lineWidth = size * (flat ? 0.17 : 0.14);
  if (emblem === 'star') {
    traceStar(ctx, 0, 0, size, size * 0.46, 5);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = detail;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  } else if (emblem === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(-size * 0.85, size * 0.55);
    ctx.bezierCurveTo(-size * 0.95, -size * 0.25, -size * 0.1, -size * 0.9, size * 0.86, -size * 0.72);
    ctx.bezierCurveTo(size * 0.9, size * 0.02, size * 0.22, size * 0.76, -size * 0.85, size * 0.55);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = detail;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ink(s, alpha('#fffdf6', 0.76), Math.max(0.7, lineWidth * 0.56), () => {
      ctx.moveTo(-size * 0.58, size * 0.34);
      ctx.quadraticCurveTo(-size * 0.04, -size * 0.02, size * 0.55, -size * 0.45);
    });
  } else if (emblem === 'chevron') {
    ink(s, detail, lineWidth * 1.25, () => {
      ctx.moveTo(-size * 0.72, -size * 0.1);
      ctx.lineTo(0, -size * 0.76);
      ctx.lineTo(size * 0.72, -size * 0.1);
      ctx.moveTo(-size * 0.72, size * 0.58);
      ctx.lineTo(0, -size * 0.08);
      ctx.lineTo(size * 0.72, size * 0.58);
    });
    ink(s, color, lineWidth * 0.72, () => {
      ctx.moveTo(-size * 0.65, -size * 0.12);
      ctx.lineTo(0, -size * 0.68);
      ctx.lineTo(size * 0.65, -size * 0.12);
    });
  } else if (emblem === 'rocket') {
    ink(s, color, lineWidth * 1.35, () => {
      ctx.moveTo(-size * 0.48, size * 0.72);
      ctx.lineTo(-size * 0.48, -size * 0.7);
      ctx.lineTo(size * 0.24, -size * 0.7);
      ctx.quadraticCurveTo(size * 0.74, -size * 0.62, size * 0.62, -size * 0.2);
      ctx.quadraticCurveTo(size * 0.5, size * 0.14, size * 0.05, size * 0.14);
      ctx.lineTo(-size * 0.42, size * 0.14);
      ctx.moveTo(size * 0.06, size * 0.14);
      ctx.lineTo(size * 0.64, size * 0.74);
    });
  }
  ctx.restore();
};

const hairShine = (s: Brush, draw: () => void, x: number, y: number, rx: number, ry: number, flip = 1): void => {
  const { ctx, pal, p } = s;
  if (p.shading === 'flat') {
    ink(s, alpha(light(pal.hair, 0.62), 0.66), Math.max(1.1, p.lineWidth * 0.68), () => {
      ctx.moveTo(x - rx, y + ry * 0.2);
      ctx.quadraticCurveTo(x, y - ry, x + rx * 0.9, y);
    });
    return;
  }
  glossBlob(s, draw, x, y, rx, ry, pal.hairLight, p.shading === 'vivid' ? 0.9 : 0.74, -0.38 * flip);
  if (p.hair === 'anime' || p.hair === 'bold') {
    glossBlob(s, draw, x + rx * 0.66, y + ry * 0.58, rx * 0.22, ry * 0.26, '#fffdf6', 0.76, 0.5);
  }
};

const drawHairRear = (s: Brush): void => {
  const { ctx, look, g, pal, view, p } = s;
  const hx = view === 'side' ? 3 : 0;
  const hy = g.headY;
  const rx = g.headRx;
  const ry = g.headRy;
  const color = pal.hair;

  if (look.hairStyle === 'ponytail') {
    const tail = () => {
      if (view === 'back') {
        ctx.moveTo(-3, hy - 10);
        ctx.bezierCurveTo(13, hy - 5, 18, hy + 14, 12, hy + 32);
        ctx.bezierCurveTo(10, hy + 45, 2, hy + 52, -3, hy + 47);
        ctx.bezierCurveTo(-15, hy + 34, -16, hy + 12, -10, hy - 2);
        ctx.closePath();
      } else if (view === 'side') {
        ctx.moveTo(hx - rx + 7, hy - 13);
        ctx.bezierCurveTo(hx - rx - 10, hy - 17, hx - rx - 22, hy - 1, hx - rx - 17, hy + 18);
        ctx.bezierCurveTo(hx - rx - 14, hy + 34, hx - rx - 3, hy + 43, hx - rx + 3, hy + 36);
        ctx.bezierCurveTo(hx - rx + 4, hy + 23, hx - rx + 2, hy + 8, hx - rx + 12, hy - 1);
        ctx.closePath();
      } else {
        ctx.moveTo(hx + rx - 5, hy - 12);
        ctx.bezierCurveTo(hx + rx + 11, hy - 13, hx + rx + 22, hy + 3, hx + rx + 16, hy + 21);
        ctx.bezierCurveTo(hx + rx + 13, hy + 36, hx + rx + 3, hy + 44, hx + rx - 3, hy + 36);
        ctx.bezierCurveTo(hx + rx - 1, hy + 23, hx + rx + 1, hy + 7, hx + rx - 13, hy + 2);
        ctx.closePath();
      }
    };
    part(s, tail, color, { fill: surface(s, color, hx - rx - 8, hy - 12, hx + rx + 18, hy + 42) });
    celBand(s, tail, color, view === 'side' ? -1 : 1);
    hairShine(s, tail, hx - rx + 1, hy + 12, 8, 10, view === 'side' ? 1 : -1);
    const tieX = view === 'side' ? hx - rx + 5 : view === 'back' ? 0 : hx + rx - 4;
    const tieY = hy - 3;
    part(s, () => roundedRect(ctx, tieX - 5.2, tieY - 2, 10.4, 6.8, 3.2), tune(s, look.accent), {
      width: 0.72,
      outline: lineFor(look.accent, pal, p)
    });
  }

  if (look.hairStyle === 'bun') {
    const bunX = view === 'back' ? 1 : view === 'side' ? -7 : 8;
    const bunY = hy - ry - 1;
    const bun = () => ellipse(ctx, bunX, bunY, 14.2, 12.8, -0.12);
    part(s, bun, color, { fill: surface(s, color, bunX - 13, bunY - 12, bunX + 14, bunY + 12) });
    celBand(s, bun, color, -1);
    hairShine(s, bun, bunX - 4, bunY - 3, 7, 5.2);
    ink(s, alpha(pal.hairShade, 0.66), Math.max(1, p.lineWidth * 0.56), () => {
      ctx.moveTo(bunX - 7, bunY + 1);
      ctx.quadraticCurveTo(bunX, bunY + 7, bunX + 8, bunY + 2);
      ctx.moveTo(bunX + 1, bunY - 8);
      ctx.quadraticCurveTo(bunX + 5, bunY, bunX + 3, bunY + 7);
    });
    part(s, () => roundedRect(ctx, bunX - 10, bunY + 7, 20, 5.2, 2.5), tune(s, look.accent), { width: 0.62 });
  }

};

const drawEars = (s: Brush): void => {
  const { ctx, g, pal, view } = s;
  const { headY: hy, headRx: rx, headRy: ry } = g;
  const hx = view === 'side' ? 3 : 0;
  const earRx = Math.max(5.2, rx * 0.165);
  const earRy = Math.max(7.8, ry * 0.265);
  const specs: ReadonlyArray<readonly [number, number]> = view === 'side'
    ? [[hx - rx * 0.8, -0.08]]
    : [[-rx - 0.6, -0.08], [rx + 0.6, 0.08]];

  for (const [x, rotation] of specs) {
    const y = hy + ry * 0.12;
    part(s, () => ellipse(ctx, x, y, earRx, earRy, rotation), pal.skin, {
      fill: surface(s, pal.skin, x - earRx, y - earRy, x + earRx, y + earRy),
      width: 0.90
    });
    if (!s.silhouette) {
      ink(s, alpha(dark(pal.skin, 0.28), 0.55), Math.max(1.0, s.p.lineWidth * 0.56), () => {
        ctx.moveTo(x - Math.sign(x || 1) * earRx * 0.16, y - earRy * 0.48);
        ctx.quadraticCurveTo(x + Math.sign(x || 1) * earRx * 0.42, y, x - Math.sign(x || 1) * earRx * 0.02, y + earRy * 0.48);
      });
    }
  }
};

const traceFace = (s: Brush, hx: number): void => {
  const { ctx, g, view } = s;
  const { headY: hy, headRx: rx, headRy: ry } = g;
  if (view === 'side') {
    ctx.moveTo(hx - rx * 0.86, hy - ry * 0.82);
    ctx.bezierCurveTo(hx - rx * 0.28, hy - ry * 1.03, hx + rx * 0.52, hy - ry * 1.02, hx + rx * 0.88, hy - ry * 0.62);
    ctx.bezierCurveTo(hx + rx * 1.01, hy - ry * 0.28, hx + rx * 1.03, hy + ry * 0.05, hx + rx * 0.95, hy + ry * 0.31);
    ctx.bezierCurveTo(hx + rx * 0.84, hy + ry * 0.76, hx + rx * 0.34, hy + ry * 1.01, hx - rx * 0.14, hy + ry * 0.96);
    ctx.bezierCurveTo(hx - rx * 0.65, hy + ry * 0.89, hx - rx * 0.96, hy + ry * 0.42, hx - rx * 0.94, hy - ry * 0.12);
    ctx.quadraticCurveTo(hx - rx * 0.93, hy - ry * 0.57, hx - rx * 0.86, hy - ry * 0.82);
    ctx.closePath();
    return;
  }
  ctx.moveTo(0, hy - ry);
  ctx.bezierCurveTo(rx * 0.57, hy - ry, rx * 0.98, hy - ry * 0.57, rx, hy - ry * 0.02);
  ctx.bezierCurveTo(rx, hy + ry * 0.44, rx * 0.63, hy + ry * 0.93, 0, hy + ry);
  ctx.bezierCurveTo(-rx * 0.63, hy + ry * 0.93, -rx, hy + ry * 0.44, -rx, hy - ry * 0.02);
  ctx.bezierCurveTo(-rx * 0.98, hy - ry * 0.57, -rx * 0.57, hy - ry, 0, hy - ry);
  ctx.closePath();
};

const eyeGradient = (s: Brush, cx: number, cy: number, ry: number): CanvasGradient => {
  const { ctx, pal, p } = s;
  return linear(ctx, cx, cy - ry, cx, cy + ry, [
    [0, mix(pal.eyeDark, '#261c27', p.eyes === 'star' ? 0.45 : 0.3)],
    [0.42, p.eyes === 'toy' ? light(pal.eye, 0.06) : pal.eye],
    [0.76, p.eyes === 'anime' ? pal.eyeLight : light(pal.eye, 0.25)],
    [1, p.eyes === 'toy' || p.eyes === 'star' ? light(pal.eyeLight, 0.18) : pal.eye]
  ]);
};

const drawOpenEye = (
  s: Brush,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  outer: -1 | 1
): void => {
  const { ctx, pal, p, look } = s;
  const lw = Math.max(1.2, p.lineWidth * 0.72);
  const top = cy - ry;
  const bottom = cy + ry;
  const iris = eyeGradient(s, cx, cy, ry);
  const pupilColor = mix(pal.eyeDark, '#1f1823', 0.62);

  if (p.eyes === 'bean') {
    part(s, () => ellipse(ctx, cx, cy + ry * 0.04, rx * 0.66, ry * 0.68), pal.ink, {
      fill: pal.ink,
      outline: pal.ink,
      width: 0.5
    });
    if (!s.silhouette) {
      ellipse(ctx, cx - rx * 0.2, cy - ry * 0.2, rx * 0.19, ry * 0.17, -0.28);
      ctx.fillStyle = alpha(pal.white, 0.94);
      ctx.fill();
      ellipse(ctx, cx + rx * 0.1, cy + ry * 0.28, rx * 0.38, ry * 0.18);
      ctx.fillStyle = alpha(pal.eye, 0.48);
      ctx.fill();
    }
    return;
  }

  ctx.save();
  if (p.eyes === 'anime') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(outer * 0.045);
    ellipse(ctx, 0, 0, rx * 0.92, ry * 0.92);
    ctx.fillStyle = pal.ink;
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = lw * 0.8;
    ctx.stroke();
    ellipse(ctx, 0, ry * 0.07, rx * 0.78, ry * 0.83);
    ctx.fillStyle = iris;
    ctx.fill();
    ellipse(ctx, outer * rx * 0.04, ry * 0.16, rx * 0.39, ry * 0.56);
    ctx.fillStyle = pupilColor;
    ctx.fill();
    ellipse(ctx, -rx * 0.08, ry * 0.56, rx * 0.5, ry * 0.23);
    ctx.fillStyle = alpha(pal.eyeLight, 0.62);
    ctx.fill();
    ellipse(ctx, -rx * 0.3, -ry * 0.3, rx * 0.31, ry * 0.3, -0.25);
    ctx.fillStyle = pal.white;
    ctx.fill();
    ellipse(ctx, rx * 0.32, ry * 0.3, rx * 0.16, ry * 0.18, 0.2);
    ctx.fillStyle = alpha(pal.white, 0.92);
    ctx.fill();
    ctx.restore();

    ink(s, pal.ink, Math.max(1.6, rx * 0.28), () => {
      ctx.moveTo(cx - rx * 0.98, cy - ry * 0.34);
      ctx.quadraticCurveTo(cx, cy - ry * 1.04, cx + rx * 0.94, cy - ry * 0.38);
      ctx.moveTo(cx + outer * rx * 0.72, cy - ry * 0.62);
      ctx.lineTo(cx + outer * (rx + 2.4), cy - ry * 0.86);
    });
    ctx.restore();
    return;
  }

  const outlineWidth = p.eyes === 'star' ? Math.max(1.7, lw * 1.1) : lw;
  ellipse(ctx, cx, cy, rx * (p.eyes === 'toy' ? 1 : 0.96), ry);
  ctx.fillStyle = pal.ink;
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = outlineWidth * 0.7;
  ctx.stroke();

  ctx.save();
  ellipse(ctx, cx, cy, rx * 0.91, ry * 0.92);
  ctx.clip();
  ellipse(ctx, cx, cy + ry * 0.08, rx * (p.eyes === 'toy' ? 0.82 : 0.78), ry * 0.84);
  ctx.fillStyle = iris;
  ctx.fill();
  ellipse(ctx, cx + outer * rx * 0.02, cy + ry * 0.13, rx * 0.39, ry * 0.55);
  ctx.fillStyle = pupilColor;
  ctx.fill();
  ellipse(ctx, cx - rx * 0.06, cy + ry * 0.58, rx * 0.53, ry * 0.24);
  ctx.fillStyle = alpha(pal.eyeLight, p.eyes === 'star' ? 0.78 : 0.58);
  ctx.fill();
  ctx.restore();

  if (p.eyes === 'star') {
    traceStar(ctx, cx - rx * 0.22, cy - ry * 0.24, rx * 0.66, rx * 0.21, 4, -Math.PI / 2);
    ctx.fillStyle = pal.white;
    ctx.fill();
    ellipse(ctx, cx + rx * 0.36, cy + ry * 0.28, rx * 0.19, ry * 0.17, 0.2);
    ctx.fillStyle = alpha(pal.white, 0.96);
    ctx.fill();
    ink(s, pal.ink, Math.max(1.4, rx * 0.24), () => {
      ctx.moveTo(cx + outer * rx * 0.66, cy - ry * 0.72);
      ctx.lineTo(cx + outer * (rx + 3.1), cy - ry * 0.98);
      ctx.moveTo(cx + outer * rx * 0.48, cy - ry * 0.86);
      ctx.lineTo(cx + outer * (rx + 1.2), cy - ry * 1.14);
    });
  } else {
    ellipse(ctx, cx - rx * 0.29, cy - ry * 0.3, rx * 0.38, ry * 0.34, -0.25);
    ctx.fillStyle = pal.white;
    ctx.fill();
    ellipse(ctx, cx + rx * 0.33, cy + ry * 0.3, rx * 0.17, ry * 0.18, 0.15);
    ctx.fillStyle = alpha(pal.white, 0.94);
    ctx.fill();
    ellipse(ctx, cx - rx * 0.49, cy - ry * 0.55, rx * 0.12, ry * 0.11);
    ctx.fillStyle = alpha(pal.white, 0.72);
    ctx.fill();
  }

  ink(s, alpha(pal.ink, 0.82), Math.max(1.2, lw * 0.7), () => {
    ctx.moveTo(cx + outer * rx * 0.78, cy - ry * 0.61);
    ctx.quadraticCurveTo(cx + outer * (rx + 2.8), cy - ry * 0.8, cx + outer * (rx + 1.2), cy - ry * 0.97);
  });
  ctx.restore();

  if (look.expression === 'calm' || look.expression === 'stern') {
    const lidDrop = look.expression === 'calm' ? 0.34 : 0.26;
    ink(s, pal.ink, Math.max(1.25, lw * 0.86), () => {
      ctx.moveTo(cx - rx * 0.82, top + ry * lidDrop + (look.expression === 'stern' ? -outer * ry * 0.08 : 0));
      ctx.quadraticCurveTo(cx, top + ry * (lidDrop + 0.04), cx + rx * 0.82, top + ry * lidDrop + (look.expression === 'stern' ? outer * ry * 0.08 : 0));
    });
  }
};

const drawEyes = (s: Brush, hx: number): void => {
  const { ctx, g, look, pal, p, view } = s;
  const lw = Math.max(1.25, p.lineWidth * 0.72);
  const expression = look.expression;
  const heightScale = expression === 'calm' ? 0.86 : expression === 'stern' ? 0.90 : expression === 'grin' ? 1.04 : 1;
  const specs: Array<readonly [number, number, number, number, -1 | 1]> = view === 'side'
    ? [
        [hx - g.eyeX * 0.14, g.eyeY - 1.1, g.eyeW * 0.62, g.eyeH * 0.72, -1],
        [hx + g.eyeX * 1.06, g.eyeY + 0.5, g.eyeW * 0.92, g.eyeH, 1]
      ]
    : [
        [-g.eyeX, g.eyeY, g.eyeW, g.eyeH, -1],
        [g.eyeX, g.eyeY, g.eyeW, g.eyeH, 1]
      ];

  for (const [cx, cy, rx, ry, outer] of specs) {
    if (expression === 'narrow') {
      if (view === 'side' && outer === -1) continue;
      ink(s, pal.ink, Math.max(1.8, lw * 1.25), () => {
        ctx.moveTo(cx - rx * 0.82, cy + ry * 0.08);
        ctx.quadraticCurveTo(cx, cy - ry * 0.38, cx + rx * 0.86, cy + ry * 0.02);
        ctx.moveTo(cx + outer * rx * 0.58, cy - ry * 0.1);
        ctx.lineTo(cx + outer * (rx + 1.6), cy - ry * 0.38);
      });
      continue;
    }
    drawOpenEye(s, cx, cy, rx, ry * heightScale, outer);
  }
};

const drawBrows = (s: Brush, hx: number): void => {
  const { ctx, g, look, pal, p, view } = s;
  if (look.expression === 'grin' && p.eyes === 'bean') return;
  const color = alpha(dark(pal.hair, 0.18), 0.86);
  const width = Math.max(1.25, p.lineWidth * 0.68);
  const browY = g.eyeY - g.eyeH * 1.48;
  const raise = look.expression === 'grin' ? -1.8 : look.expression === 'smile' ? -0.7 : 0;
  const stern = look.expression === 'stern';
  const specX = view === 'side' ? hx + g.eyeX * 1.04 : 0;

  ink(s, color, width, () => {
    if (view === 'side') {
      const x0 = specX - g.eyeW * 0.95;
      const x1 = specX + g.eyeW * 0.92;
      ctx.moveTo(x0, browY + raise + (stern ? -1.6 : 0.5));
      ctx.quadraticCurveTo((x0 + x1) * 0.5, browY - 1.6 + raise, x1, browY + raise + (stern ? 1.9 : 0.2));
      return;
    }
    for (const side of [-1, 1] as const) {
      const cx = side * g.eyeX;
      if (stern) {
        ctx.moveTo(cx + side * g.eyeW * 1.02, browY - 1.5);
        ctx.quadraticCurveTo(cx + side * g.eyeW * 0.2, browY - 0.8, cx - side * g.eyeW * 0.76, browY + 2.3);
      } else {
        ctx.moveTo(cx - g.eyeW * 0.9, browY + raise + 0.7);
        ctx.quadraticCurveTo(cx, browY - 1.7 + raise, cx + g.eyeW * 0.9, browY + raise + 0.4);
      }
    }
  });
};

const drawFaceFeatures = (s: Brush, hx: number): void => {
  const { ctx, g, look, pal, p, view } = s;
  const lw = Math.max(1.3, p.lineWidth * 0.72);
  const side = view === 'side';
  drawEyes(s, hx);
  drawBrows(s, hx);

  const cheekPositions: ReadonlyArray<readonly [number, number]> = side
    ? [[hx + g.blushX * 0.9, g.blushY]]
    : [[-g.blushX, g.blushY], [g.blushX, g.blushY]];
  const blushRx = g.headRx * (p.shading === 'flat' ? 0.185 : 0.16);
  const blushRy = g.headRy * (p.shading === 'flat' ? 0.105 : 0.082);
  ctx.save();
  ctx.fillStyle = alpha(pal.blush, p.shading === 'flat' ? 0.48 : 0.34);
  for (const [x, y] of cheekPositions) {
    ellipse(ctx, x, y, blushRx, blushRy, -0.08);
    ctx.fill();
  }
  ctx.restore();
  if (p.shading === 'flat' || p.eyes === 'star') {
    ink(s, alpha(pal.blush, 0.68), Math.max(0.85, lw * 0.42), () => {
      for (const [x, y] of cheekPositions) {
        ctx.moveTo(x - blushRx * 0.52, y + blushRy * 0.16);
        ctx.lineTo(x - blushRx * 0.3, y - blushRy * 0.28);
        ctx.moveTo(x + blushRx * 0.1, y + blushRy * 0.18);
        ctx.lineTo(x + blushRx * 0.32, y - blushRy * 0.26);
      }
    });
  }

  if (look.freckles) {
    ctx.save();
    ctx.fillStyle = alpha(dark(pal.skin, 0.28), 0.68);
    const freckleSets = side
      ? [[hx + g.blushX * 0.96, g.blushY - 3.3], [hx + g.blushX * 1.08, g.blushY + 0.8]]
      : [[-g.blushX * 0.86, g.blushY - 3.1], [-g.blushX * 1.04, g.blushY + 0.7], [g.blushX * 0.86, g.blushY - 3.1], [g.blushX * 1.04, g.blushY + 0.7]];
    for (const [x, y] of freckleSets) {
      ellipse(ctx, x, y, 1.05, 1.05);
      ctx.fill();
    }
    ctx.restore();
  }

  const noseX = side ? hx + g.headRx * 0.82 : 0;
  ink(s, alpha(dark(pal.skin, 0.38), 0.72), Math.max(1.1, lw * 0.66), () => {
    ctx.moveTo(noseX - 0.5, g.noseY - 0.8);
    ctx.quadraticCurveTo(noseX - 2.0, g.noseY + 0.8, noseX + 0.2, g.noseY + 1.4);
  });

  const mouthX = side ? hx + 9.4 : 0;
  const mouthW = side ? 0.86 : 1;
  if (look.expression === 'grin') {
    paint(ctx, () => {
      ctx.moveTo(mouthX - 5.8 * mouthW, g.mouthY - 0.6);
      ctx.quadraticCurveTo(mouthX, g.mouthY - 2.1, mouthX + 5.8 * mouthW, g.mouthY - 0.6);
      ctx.quadraticCurveTo(mouthX + 4.3 * mouthW, g.mouthY + 6.5, mouthX, g.mouthY + 6.4);
      ctx.quadraticCurveTo(mouthX - 4.3 * mouthW, g.mouthY + 6.5, mouthX - 5.8 * mouthW, g.mouthY - 0.6);
      ctx.closePath();
    }, pal.mouthInner, faceLine(pal, p), Math.max(1.3, p.lineWidth * 0.7));
    ellipse(ctx, mouthX, g.mouthY + 4.2, 2.7, 1.55);
    ctx.fillStyle = pal.tongue;
    ctx.fill();
    ink(s, alpha(pal.white, 0.84), Math.max(0.9, lw * 0.52), () => {
      ctx.moveTo(mouthX - 4.1 * mouthW, g.mouthY + 0.2);
      ctx.quadraticCurveTo(mouthX, g.mouthY + 1.1, mouthX + 4.1 * mouthW, g.mouthY + 0.2);
    });
  } else {
    const expression = look.expression;
    ink(s, pal.mouth, Math.max(1.35, lw * 0.88), () => {
      if (expression === 'smile') {
        ctx.moveTo(mouthX - 4.4 * mouthW, g.mouthY - 0.5);
        ctx.quadraticCurveTo(mouthX, g.mouthY + 3.7, mouthX + 4.4 * mouthW, g.mouthY - 0.5);
      } else if (expression === 'stern') {
        ctx.moveTo(mouthX - 4.1 * mouthW, g.mouthY + 1.2);
        ctx.quadraticCurveTo(mouthX, g.mouthY - 0.5, mouthX + 4.1 * mouthW, g.mouthY + 1.2);
      } else if (expression === 'narrow') {
        ctx.moveTo(mouthX - 4.5 * mouthW, g.mouthY + 0.4);
        ctx.quadraticCurveTo(mouthX + 0.8, g.mouthY + 3.2, mouthX + 4.9 * mouthW, g.mouthY - 0.8);
      } else {
        ctx.moveTo(mouthX - 3.7 * mouthW, g.mouthY + 0.2);
        ctx.quadraticCurveTo(mouthX, g.mouthY + 2.3, mouthX + 3.7 * mouthW, g.mouthY + 0.2);
      }
    });
  }

  if (look.mustache) {
    ink(s, dark(pal.hair, 0.12), Math.max(2.8, p.lineWidth * 1.55), () => {
      ctx.moveTo(mouthX, g.mouthY - 3.5);
      ctx.quadraticCurveTo(mouthX - 4.8, g.mouthY - 6.2, mouthX - 8.2, g.mouthY - 3.4);
      ctx.moveTo(mouthX, g.mouthY - 3.5);
      ctx.quadraticCurveTo(mouthX + 4.8, g.mouthY - 6.2, mouthX + 8.2, g.mouthY - 3.4);
    });
  }

  if (look.glasses) {
    const frame = mix(dark(pal.hair, 0.12), '#625047', 0.48);
    const frameW = g.eyeW * 2.65;
    const frameH = g.eyeH * 1.9;
    const frameY = g.eyeY - frameH * 0.54;
    const drawLens = (x: number): void => {
      roundedRect(ctx, x, frameY, frameW, frameH, frameH * 0.44);
      ctx.fillStyle = alpha(pal.white, 0.14);
      ctx.fill();
      ctx.strokeStyle = frame;
      ctx.lineWidth = Math.max(1.65, p.lineWidth * 0.9);
      ctx.stroke();
    };
    ctx.save();
    if (side) {
      drawLens(hx + g.eyeX * 1.04 - frameW * 0.5);
      ink(s, frame, Math.max(1.5, p.lineWidth * 0.8), () => {
        ctx.moveTo(hx + g.eyeX - frameW * 0.5, g.eyeY - 1);
        ctx.quadraticCurveTo(hx - g.headRx * 0.38, g.eyeY - 3, hx - g.headRx * 0.78, g.eyeY - 0.5);
      });
    } else {
      drawLens(-g.eyeX - frameW * 0.5);
      drawLens(g.eyeX - frameW * 0.5);
      ink(s, frame, Math.max(1.45, p.lineWidth * 0.8), () => {
        ctx.moveTo(-frameW * 0.08, g.eyeY - 1.1);
        ctx.quadraticCurveTo(0, g.eyeY - 3.1, frameW * 0.08, g.eyeY - 1.1);
      });
    }
    ctx.restore();
  }
};

const drawFace = (s: Brush): void => {
  if (s.view === 'back') return;
  const { ctx, g, pal, view, look, p } = s;
  const hx = view === 'side' ? 3 : 0;
  part(s, () => traceFace(s, hx), pal.skin, {
    fill: surface(s, pal.skin, hx - g.headRx, g.headY - g.headRy, hx + g.headRx, g.headY + g.headRy)
  });
  if (s.silhouette) return;

  clipTo(s, () => traceFace(s, hx), () => {
    ctx.save();
    ctx.fillStyle = alpha(pal.skinLight, p.shading === 'flat' ? 0 : 0.42);
    if (p.shading !== 'flat') {
      ellipse(ctx, hx - g.headRx * 0.48, g.headY - g.headRy * 0.44, g.headRx * 0.42, g.headRy * 0.25, -0.46);
      ctx.fill();
    }
    ctx.fillStyle = alpha(pal.skinShade, p.shading === 'flat' ? 0.06 : 0.22);
    ellipse(ctx, hx + g.headRx * 0.62, g.headY + g.headRy * 0.48, g.headRx * 0.42, g.headRy * 0.54, -0.22);
    ctx.fill();
    if (p.shading === 'cel' || p.shading === 'vivid') {
      ctx.fillStyle = alpha(pal.skinShade, 0.24);
      ctx.beginPath();
      ctx.moveTo(hx - g.headRx, g.headY - g.headRy * 0.28);
      ctx.quadraticCurveTo(hx - g.headRx * 0.52, g.headY - g.headRy * 0.12, hx - g.headRx * 0.12, g.headY - g.headRy * 0.24);
      ctx.lineTo(hx - g.headRx * 0.2, g.headY - g.headRy);
      ctx.lineTo(hx - g.headRx, g.headY - g.headRy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });

  if (view === 'side') {
    ink(s, alpha(dark(pal.skin, 0.3), 0.48), Math.max(1.0, p.lineWidth * 0.58), () => {
      ctx.moveTo(hx + g.headRx * 0.92, g.headY + g.headRy * 0.15);
      ctx.quadraticCurveTo(hx + g.headRx * 0.98, g.headY + g.headRy * 0.51, hx + g.headRx * 0.7, g.headY + g.headRy * 0.76);
    });
  }
  drawFaceFeatures(s, hx);
};

const drawFlower = (s: Brush): void => {
  const { ctx, g, look, pal, p, view } = s;
  if (look.prop !== 'flower') return;
  const x = view === 'side' ? g.headRx * 0.66 : -g.headRx * 0.72;
  const y = g.headY - g.headRy * 0.57 - (view === 'back' ? 2 : 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.22);
  for (let index = 0; index < 5; index += 1) {
    const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2;
    part(s, () => ellipse(ctx, Math.cos(angle) * 6.1, Math.sin(angle) * 6.1, 4.7, 3.7, angle), pal.white, {
      fill: surface(s, pal.white, -7, -7, 7, 7),
      width: 0.72,
      outline: lineFor(pal.white, pal, p)
    });
  }
  part(s, () => ellipse(ctx, 0, 0, 3.5, 3.5), tune(s, look.accent), { width: 0.68 });
  if (!s.silhouette) {
    ellipse(ctx, -1.0, -1.0, 1.05, 1.05);
    ctx.fillStyle = alpha(pal.white, 0.76);
    ctx.fill();
  }
  ctx.restore();
};

const drawPencil = (s: Brush): void => {
  const { ctx, g, look, pal, p, view } = s;
  if (look.prop !== 'pencil') return;
  const x = view === 'side' ? g.headRx + 4.8 : g.headRx + 7.5;
  const y = g.headY - g.headRy * 0.53;
  const body = mix('#e8b74d', pal.accent, 0.1);
  const wood = mix('#f4d8a2', pal.white, 0.18);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.52);
  part(s, () => roundedRect(ctx, -2.6, -14, 5.2, 19, 1.9), body, { width: 0.78 });
  part(s, () => {
    ctx.moveTo(-2.6, -14);
    ctx.lineTo(0, -20);
    ctx.lineTo(2.6, -14);
    ctx.closePath();
  }, wood, { width: 0.72 });
  part(s, () => roundedRect(ctx, -2.6, 4, 5.2, 3.8, 1.5), tune(s, look.accent), { width: 0.66 });
  if (!s.silhouette) {
    ink(s, alpha(pal.ink, 0.72), Math.max(1.0, p.lineWidth * 0.52), () => {
      ctx.moveTo(0, -18.5);
      ctx.lineTo(0, -15.2);
    });
  }
  ctx.restore();
};

const drawSingleLeg = (s: Brush, x: number, lift: number, far = false): void => {
  const { ctx, look, g, pal, p } = s;
  const skin = far ? mix(pal.skin, pal.skinShade, 0.24) : pal.skin;
  const pants = far ? mix(pal.bottom, pal.bottomShade, 0.22) : pal.bottom;
  const shoes = far ? mix(pal.shoes, pal.shoesShade, 0.22) : pal.shoes;
  const footY = -8.2 - lift;
  const legTop = g.hemY + 4.5;
  const legRadius = g.legW * 0.5;

  if (look.lower === 'pants') {
    const drawPants = () => capsulePath(ctx, x, legTop, x, footY - 1.2, legRadius, legRadius * 0.93);
    part(s, drawPants, pants, {
      fill: surface(s, pants, x - 9, legTop, x + 9, footY),
      width: 0.9
    });
    celBand(s, drawPants, pants, Math.sign(x || 1));
    glossBlob(s, drawPants, x - 2.3, (legTop + footY) * 0.5, 2.4, 10, '#fffdf6', 0.38, 0.05);
    ink(s, alpha(pal.bottomShade, 0.58), Math.max(1.2, p.lineWidth * 0.56), () => {
      ctx.moveTo(x - legRadius * 0.62, -23.5);
      ctx.quadraticCurveTo(x, -21.2, x + legRadius * 0.62, -23.5);
    });
  } else if (look.lower === 'shorts') {
    const shortEnd = g.hemY + 14.2;
    const drawShorts = () => capsulePath(ctx, x, legTop, x, shortEnd, legRadius * 1.04, legRadius * 1.08);
    part(s, drawShorts, pants, {
      fill: surface(s, pants, x - 9, legTop, x + 9, shortEnd + 4),
      width: 0.9
    });
    celBand(s, drawShorts, pants, Math.sign(x || 1));
    const drawSkin = () => capsulePath(ctx, x, shortEnd - 0.8, x, footY - 1.2, legRadius * 0.82, legRadius * 0.74);
    part(s, drawSkin, skin, {
      fill: surface(s, skin, x - 8, shortEnd, x + 8, footY),
      width: 0.86
    });
    glossBlob(s, drawSkin, x - 1.8, -17, 1.8, 7, '#fffdf6', 0.36, 0.06);
    ink(s, alpha(pal.bottomShade, 0.68), Math.max(1.2, p.lineWidth * 0.62), () => {
      ctx.moveTo(x - legRadius * 1.02, shortEnd - 0.8);
      ctx.quadraticCurveTo(x, shortEnd + 1.1, x + legRadius * 1.02, shortEnd - 0.8);
    });
  } else {
    const drawSkin = () => capsulePath(ctx, x, legTop, x, footY - 1.4, legRadius * 0.82, legRadius * 0.72);
    part(s, drawSkin, skin, {
      fill: surface(s, skin, x - 8, legTop, x + 8, footY),
      width: 0.86
    });
    glossBlob(s, drawSkin, x - 1.8, -17, 1.7, 8, '#fffdf6', 0.34, 0.06);
  }

  const shoeRx = g.shoeW * 0.5;
  const shoeRy = g.shoeH * 0.5;
  const drawShoe = () => ellipse(ctx, x, footY, shoeRx, shoeRy, 0.02);
  part(s, drawShoe, shoes, {
    fill: surface(s, shoes, x - shoeRx, footY - shoeRy, x + shoeRx, footY + shoeRy),
    width: 0.94
  });
  clipTo(s, drawShoe, () => {
    ctx.fillStyle = tune(s, pal.sole);
    ctx.beginPath();
    ctx.moveTo(x - shoeRx - 2, footY + shoeRy * 0.27);
    ctx.quadraticCurveTo(x, footY + shoeRy * 0.52, x + shoeRx + 2, footY + shoeRy * 0.27);
    ctx.lineTo(x + shoeRx + 2, footY + shoeRy + 3);
    ctx.lineTo(x - shoeRx - 2, footY + shoeRy + 3);
    ctx.closePath();
    ctx.fill();
  });
  ink(s, alpha(pal.shoesShade, 0.62), Math.max(1.15, p.lineWidth * 0.55), () => {
    ctx.moveTo(x - shoeRx * 0.72, footY + shoeRy * 0.27);
    ctx.quadraticCurveTo(x, footY + shoeRy * 0.48, x + shoeRx * 0.72, footY + shoeRy * 0.27);
  });
  glossBlob(s, drawShoe, x - shoeRx * 0.32, footY - shoeRy * 0.36, shoeRx * 0.37, shoeRy * 0.24, '#fffdf6', 0.58, -0.24);
};

const drawLegs = (s: Brush): void => {
  const { g, view, motion } = s;
  if (view === 'side') {
    const nearX = motion === 1 ? -g.legGap - 1.5 : motion === -1 ? 2 : -4.4;
    const farX = motion === 1 ? g.legGap * 0.72 : motion === -1 ? -g.legGap - 1 : 4.4;
    const nearLift = motion === -1 ? 2.4 : 0;
    const farLift = motion === 1 ? 2.4 : 0;
    drawSingleLeg(s, farX + 1.2, farLift, true);
    drawSingleLeg(s, nearX - 0.8, nearLift, false);
    return;
  }
  const x = g.legGap + g.legW * 0.25;
  drawSingleLeg(s, -x, motion === -1 ? 2.4 : 0);
  drawSingleLeg(s, x, motion === 1 ? 2.4 : 0);
};

const drawSkirt = (s: Brush): void => {
  const { ctx, look, g, pal, p } = s;
  if (look.lower !== 'skirt' && look.lower !== 'dress') return;
  const topY = g.waistY + 2;
  const bottomY = g.hemY + (look.lower === 'dress' ? 17 : 12);
  const topHalf = g.waistHalf + 1.4;
  const bottomHalf = g.hemHalf + (look.lower === 'dress' ? 5.4 : 4.2);
  const color = look.lower === 'dress' ? pal.outfit : pal.bottom;
  const draw = () => {
    ctx.moveTo(-topHalf, topY);
    ctx.quadraticCurveTo(-bottomHalf * 0.7, topY + (bottomY - topY) * 0.55, -bottomHalf, bottomY);
    ctx.quadraticCurveTo(0, bottomY + 4.6, bottomHalf, bottomY);
    ctx.quadraticCurveTo(bottomHalf * 0.7, topY + (bottomY - topY) * 0.55, topHalf, topY);
    ctx.closePath();
  };
  part(s, draw, color, {
    fill: surface(s, color, -bottomHalf, topY, bottomHalf, bottomY + 3),
    width: 0.94
  });
  celBand(s, draw, color, 1);
  glossBlob(s, draw, -bottomHalf * 0.36, (topY + bottomY) * 0.56, bottomHalf * 0.26, 8, '#fffdf6', 0.44, -0.25);
  ink(s, alpha(dark(color, 0.35), 0.54), Math.max(1.15, p.lineWidth * 0.54), () => {
    ctx.moveTo(-bottomHalf * 0.54, bottomY - 2.2);
    ctx.quadraticCurveTo(-bottomHalf * 0.2, bottomY - 6.2, topHalf * 0.06, topY + 9);
    ctx.moveTo(bottomHalf * 0.55, bottomY - 2.2);
    ctx.quadraticCurveTo(bottomHalf * 0.22, bottomY - 6.4, -topHalf * 0.06, topY + 9);
  });
  if (look.lower === 'skirt') {
    ink(s, alpha(light(color, 0.55), 0.7), Math.max(1.4, p.lineWidth * 0.7), () => {
      ctx.moveTo(-bottomHalf * 0.76, bottomY - 2.6);
      ctx.quadraticCurveTo(0, bottomY + 1.3, bottomHalf * 0.76, bottomY - 2.6);
    });
  }
};

const traceTorso = (s: Brush, options: { bottomY?: number; topInset?: number; hemHalf?: number } = {}): void => {
  const { ctx, g } = s;
  const topY = g.torsoTopY;
  const waistY = g.waistY;
  const bottomY = options.bottomY ?? g.hemY;
  const shoulder = g.shoulderHalf + (options.topInset ?? 0);
  const waist = g.waistHalf;
  const hem = options.hemHalf ?? g.hemHalf;
  ctx.moveTo(-shoulder * 0.62, topY);
  ctx.quadraticCurveTo(-shoulder, topY + 0.8, -shoulder, topY + 8.2);
  ctx.quadraticCurveTo(-waist - 1.4, waistY - 2, -waist, waistY + 2);
  ctx.quadraticCurveTo(-hem - 0.4, waistY + 9, -hem, bottomY - 7);
  ctx.quadraticCurveTo(-hem, bottomY, -hem + 7, bottomY);
  ctx.lineTo(hem - 7, bottomY);
  ctx.quadraticCurveTo(hem, bottomY, hem, bottomY - 7);
  ctx.quadraticCurveTo(hem + 0.4, waistY + 9, waist, waistY + 2);
  ctx.quadraticCurveTo(waist + 1.4, waistY - 2, shoulder, topY + 8.2);
  ctx.quadraticCurveTo(shoulder, topY + 0.8, shoulder * 0.62, topY);
  ctx.closePath();
};

const drawBackpackRear = (s: Brush): void => {
  const { ctx, look, g, pal } = s;
  if (look.bag !== 'backpack') return;
  const topY = g.torsoTopY - 1;
  const width = g.shoulderHalf * 1.92;
  const height = g.waistY - g.torsoTopY + 13;
  const draw = () => roundedRect(ctx, -width * 0.5, topY, width, height, 10);
  part(s, draw, pal.bag, {
    fill: surface(s, pal.bag, -width * 0.5, topY, width * 0.5, topY + height),
    width: 0.92
  });
  celBand(s, draw, pal.bag, 1);
  glossBlob(s, draw, -width * 0.23, topY + 11, width * 0.15, 5, '#fffdf6', 0.42, -0.25);
};

const drawTorso = (s: Brush): void => {
  const { ctx, look, g, pal, p, view } = s;
  const outfit = look.outfit;
  const baseColor = outfit === 'overalls' ? pal.trim : pal.outfit;
  const bottomY = outfit === 'dress' ? g.hemY + 5.5 : outfit === 'labcoat' ? g.hemY + 3.4 : g.hemY;
  const hemHalf = outfit === 'dress' ? g.hemHalf + 2.8 : outfit === 'labcoat' ? g.hemHalf + 1.4 : g.hemHalf;
  const draw = () => traceTorso(s, { bottomY, hemHalf });
  part(s, draw, baseColor, {
    fill: surface(s, baseColor, -hemHalf, g.torsoTopY, hemHalf, bottomY),
    width: 0.96
  });
  celBand(s, draw, baseColor, 1);
  glossBlob(s, draw, -g.shoulderHalf * 0.55, g.torsoTopY + 16, 5.6, 13, '#fffdf6', 0.46, -0.22);

  if (view === 'back') {
    if (outfit === 'overalls') {
      for (const side of [-1, 1] as const) {
        part(s, () => {
          ctx.moveTo(side * 11.2, g.torsoTopY + 2);
          ctx.lineTo(side * 7.8, g.waistY + 1);
          ctx.lineTo(side * 12.2, g.waistY + 1);
          ctx.lineTo(side * 15.2, g.torsoTopY + 2);
          ctx.closePath();
        }, pal.outfit, { width: 0.72 });
      }
      part(s, () => roundedRect(ctx, -g.hemHalf + 4.4, g.waistY + 3, g.hemHalf * 2 - 8.8, 5.4, 2.2), pal.outfit, { width: 0.66 });
    } else if (outfit === 'uniform') {
      part(s, () => roundedRect(ctx, -g.hemHalf + 2.5, g.waistY + 5, g.hemHalf * 2 - 5, 5.2, 2), dark(pal.outfit, 0.22), { width: 0.62 });
      ink(s, alpha(light(pal.outfit, 0.45), 0.54), Math.max(1, p.lineWidth * 0.46), () => {
        ctx.moveTo(0, g.torsoTopY + 5);
        ctx.lineTo(0, g.hemY - 1);
      });
    } else {
      ink(s, alpha(dark(pal.outfit, 0.34), 0.48), Math.max(1, p.lineWidth * 0.48), () => {
        ctx.moveTo(-g.shoulderHalf + 6, g.torsoTopY + 15);
        ctx.quadraticCurveTo(0, g.torsoTopY + 20, g.shoulderHalf - 6, g.torsoTopY + 15);
        ctx.moveTo(0, g.torsoTopY + 18);
        ctx.lineTo(0, bottomY - 3);
      });
      ink(s, alpha(light(baseColor, 0.58), 0.54), Math.max(1, p.lineWidth * 0.46), () => {
        ctx.moveTo(-hemHalf + 6, bottomY - 4.2);
        ctx.quadraticCurveTo(0, bottomY - 1.2, hemHalf - 6, bottomY - 4.2);
      });
    }
    return;
  }

  const fx = view === 'side' ? -4 : 0;
  const neckY = g.torsoTopY + 2.6;

  if (outfit === 'tee') {
    part(s, () => {
      ctx.moveTo(fx - 8.6, neckY);
      ctx.quadraticCurveTo(fx, neckY + 6.6, fx + 8.6, neckY);
      ctx.quadraticCurveTo(fx, neckY + 2.3, fx - 8.6, neckY);
      ctx.closePath();
    }, pal.trim, { width: 0.72 });
    ink(s, alpha(light(pal.outfit, 0.62), 0.62), Math.max(1.1, p.lineWidth * 0.5), () => {
      ctx.moveTo(fx - hemHalf + 5, g.waistY + 2.5);
      ctx.quadraticCurveTo(fx, g.waistY + 5.2, fx + hemHalf - 5, g.waistY + 2.5);
      ctx.moveTo(fx - hemHalf + 6, bottomY - 4);
      ctx.quadraticCurveTo(fx, bottomY - 1.3, fx + hemHalf - 6, bottomY - 4);
    });
  } else if (outfit === 'jacket') {
    part(s, () => {
      ctx.moveTo(fx - 7.8, neckY);
      ctx.lineTo(fx + 7.8, neckY);
      ctx.quadraticCurveTo(fx + 6.4, g.waistY + 7, fx + 2.2, g.waistY + 13);
      ctx.lineTo(fx + 2.8, bottomY - 1);
      ctx.lineTo(fx - 2.8, bottomY - 1);
      ctx.lineTo(fx - 2.2, g.waistY + 13);
      ctx.quadraticCurveTo(fx - 6.4, g.waistY + 7, fx - 7.8, neckY);
      ctx.closePath();
    }, pal.trim, { width: 0.74 });
    for (const side of [-1, 1] as const) {
      part(s, () => {
        ctx.moveTo(fx + side * (g.shoulderHalf - 1.6), neckY - 1);
        ctx.lineTo(fx + side * 7.3, neckY + 0.7);
        ctx.lineTo(fx + side * 4.6, g.waistY + 6);
        ctx.lineTo(fx + side * 11.8, g.waistY + 7);
        ctx.closePath();
      }, dark(pal.outfit, 0.1), { width: 0.68 });
    }
    part(s, () => ellipse(ctx, fx + 1.5, g.waistY + 2.2, 1.7, 1.7), light(pal.trim, 0.25), { width: 0.5 });
    ink(s, alpha(light(pal.outfit, 0.58), 0.62), Math.max(1, p.lineWidth * 0.46), () => {
      ctx.moveTo(fx + 1.2, g.waistY + 6);
      ctx.lineTo(fx + 1.2, bottomY - 2);
      ctx.moveTo(fx - hemHalf + 4.8, bottomY - 12);
      ctx.quadraticCurveTo(fx - hemHalf + 7.8, bottomY - 7, fx - hemHalf + 11.6, bottomY - 7.4);
      ctx.moveTo(fx + hemHalf - 4.8, bottomY - 12);
      ctx.quadraticCurveTo(fx + hemHalf - 7.8, bottomY - 7, fx + hemHalf - 11.6, bottomY - 7.4);
    });
  } else if (outfit === 'vest') {
    part(s, () => {
      ctx.moveTo(fx - 10.6, neckY);
      ctx.quadraticCurveTo(fx, g.waistY + 4, fx + 10.6, neckY);
      ctx.lineTo(fx + 8.8, g.torsoTopY + 17);
      ctx.quadraticCurveTo(fx, g.waistY + 10.5, fx - 8.8, g.torsoTopY + 17);
      ctx.closePath();
    }, pal.trim, { width: 0.72 });
    for (const by of [g.waistY + 1, g.waistY + 10] as const) {
      part(s, () => ellipse(ctx, fx, by, 2, 2), light(pal.accent, 0.36), { width: 0.5 });
    }
    ink(s, alpha(light(pal.outfit, 0.56), 0.58), Math.max(1, p.lineWidth * 0.46), () => {
      ctx.moveTo(fx, g.torsoTopY + 20);
      ctx.lineTo(fx, bottomY - 3);
    });
  } else if (outfit === 'cardigan') {
    part(s, () => roundedRect(ctx, fx - 7.4, neckY - 1, 14.8, bottomY - neckY + 2, 3.4), pal.trim, { width: 0.72 });
    for (const by of [g.waistY - 1, g.waistY + 9, g.waistY + 19] as const) {
      part(s, () => ellipse(ctx, fx + 6.1, by, 1.7, 1.7), pal.accent, { width: 0.46 });
    }
    ink(s, alpha(light(pal.outfit, 0.58), 0.62), Math.max(1, p.lineWidth * 0.46), () => {
      ctx.moveTo(fx - hemHalf + 4.8, g.waistY + 3);
      ctx.quadraticCurveTo(fx - hemHalf + 8, g.waistY + 8.5, fx - hemHalf + 12.4, g.waistY + 8.5);
      ctx.moveTo(fx + hemHalf - 4.8, g.waistY + 3);
      ctx.quadraticCurveTo(fx + hemHalf - 8, g.waistY + 8.5, fx + hemHalf - 12.4, g.waistY + 8.5);
    });
  } else if (outfit === 'labcoat') {
    part(s, () => {
      ctx.moveTo(fx - 9.2, neckY);
      ctx.lineTo(fx + 9.2, neckY);
      ctx.lineTo(fx + 5.8, g.waistY + 10);
      ctx.lineTo(fx - 5.8, g.waistY + 10);
      ctx.closePath();
    }, pal.trim, { width: 0.76 });
    for (const side of [-1, 1] as const) {
      part(s, () => {
        ctx.moveTo(fx + side * (g.shoulderHalf - 2), neckY - 1);
        ctx.lineTo(fx + side * 7.2, neckY + 0.8);
        ctx.lineTo(fx + side * 5.2, g.waistY + 6.8);
        ctx.lineTo(fx + side * 12.4, g.waistY + 7.7);
        ctx.quadraticCurveTo(fx + side * 12, g.torsoTopY + 12, fx + side * (g.shoulderHalf - 2), neckY - 1);
        ctx.closePath();
      }, pal.outfit, { width: 0.68 });
    }
    for (const by of [g.waistY + 9, g.waistY + 18] as const) {
      part(s, () => ellipse(ctx, fx, by, 1.75, 1.75), pal.accent, { width: 0.48 });
    }
    ink(s, alpha(dark(pal.outfit, 0.3), 0.54), Math.max(1, p.lineWidth * 0.46), () => {
      ctx.moveTo(fx, g.waistY + 11);
      ctx.lineTo(fx, bottomY - 1.5);
      ctx.moveTo(fx - 15.6, bottomY - 10.2);
      ctx.lineTo(fx - 7.8, bottomY - 7.8);
      ctx.lineTo(fx - 7.8, bottomY + 1.2);
      ctx.lineTo(fx - 15.6, bottomY + 3.5);
    });
  } else if (outfit === 'uniform') {
    part(s, () => roundedRect(ctx, -hemHalf + 2.5, g.waistY + 4, hemHalf * 2 - 5, 5.6, 2), dark(pal.outfit, 0.25), { width: 0.66 });
    part(s, () => roundedRect(ctx, fx - 2.2, g.waistY + 4.4, 4.4, 4.8, 1.2), pal.accent, { width: 0.48 });
    ink(s, alpha(light(pal.outfit, 0.48), 0.62), Math.max(1, p.lineWidth * 0.46), () => {
      ctx.moveTo(fx, neckY + 3.8);
      ctx.lineTo(fx, g.waistY + 4);
      ctx.moveTo(fx - 8.8, neckY);
      ctx.lineTo(fx, neckY + 11.2);
      ctx.lineTo(fx + 8.8, neckY);
    });
    drawEmblem(s, 'rocket', fx - 9.2, g.torsoTopY + 23, 6.4, pal.accent);
  } else if (outfit === 'overalls') {
    part(s, () => {
      ctx.moveTo(fx - 11.4, neckY + 10.8);
      ctx.lineTo(fx + 11.4, neckY + 10.8);
      ctx.lineTo(fx + 12.2, bottomY - 7.5);
      ctx.quadraticCurveTo(fx, bottomY - 3.8, fx - 12.2, bottomY - 7.5);
      ctx.closePath();
    }, pal.outfit, { width: 0.84 });
    for (const side of [-1, 1] as const) {
      part(s, () => capsulePath(ctx, fx + side * 10.2, neckY + 10.5, fx + side * 10.2, neckY - 0.8, 2.7, 2.7), pal.outfit, { width: 0.68 });
      part(s, () => ellipse(ctx, fx + side * 10.2, neckY + 10.4, 2.05, 2.05), light(pal.accent, 0.34), { width: 0.48 });
    }
    part(s, () => roundedRect(ctx, fx - 7, g.waistY + 2, 14, 11, 3.2), alpha(light(pal.outfit, 0.24), 0.66), { width: 0.62 });
    ink(s, alpha(light(pal.outfit, 0.62), 0.68), Math.max(1, p.lineWidth * 0.46), () => {
      ctx.moveTo(fx - 5.2, g.waistY + 7.4);
      ctx.setLineDash([2.2, 1.8]);
      ctx.lineTo(fx + 5.2, g.waistY + 7.4);
      ctx.setLineDash([]);
    });
  } else if (outfit === 'sweater') {
    part(s, () => roundedRect(ctx, fx - 10.4, neckY - 1.2, 20.8, 6.4, 3), dark(pal.outfit, 0.12), { width: 0.72 });
    ink(s, alpha(light(pal.outfit, 0.6), 0.64), Math.max(1.05, p.lineWidth * 0.5), () => {
      ctx.moveTo(fx - hemHalf + 5, bottomY - 4.5);
      ctx.quadraticCurveTo(fx, bottomY - 1.8, fx + hemHalf - 5, bottomY - 4.5);
      ctx.moveTo(fx - 5.2, g.torsoTopY + 15);
      ctx.quadraticCurveTo(fx - 7.8, g.waistY + 5, fx - 5.2, bottomY - 3.5);
      ctx.moveTo(fx + 5.2, g.torsoTopY + 15);
      ctx.quadraticCurveTo(fx + 7.8, g.waistY + 5, fx + 5.2, bottomY - 3.5);
    });
  } else if (outfit === 'dress') {
    part(s, () => {
      ctx.moveTo(fx - 9.2, neckY);
      ctx.quadraticCurveTo(fx, neckY + 8.4, fx + 9.2, neckY);
      ctx.lineTo(fx + 6.1, neckY + 7.8);
      ctx.quadraticCurveTo(fx, neckY + 12.6, fx - 6.1, neckY + 7.8);
      ctx.closePath();
    }, pal.accent, { width: 0.72 });
    part(s, () => roundedRect(ctx, fx - 11.4, g.waistY + 2.8, 22.8, 7.8, 3), pal.accent, { width: 0.7 });
    part(s, () => ellipse(ctx, fx, g.waistY + 7.3, 3.8, 3.8), light(pal.accent, 0.46), { width: 0.56 });
    ink(s, alpha(light(pal.outfit, 0.56), 0.64), Math.max(1, p.lineWidth * 0.48), () => {
      ctx.moveTo(fx - 14.5, bottomY - 2.6);
      ctx.quadraticCurveTo(fx, bottomY + 0.6, fx + 14.5, bottomY - 2.6);
      ctx.moveTo(fx - 5.4, neckY + 11.5);
      ctx.quadraticCurveTo(fx, neckY + 16, fx + 5.4, neckY + 11.5);
    });
  } else {
    ink(s, alpha(light(pal.outfit, 0.56), 0.6), Math.max(1, p.lineWidth * 0.48), () => {
      ctx.moveTo(fx - 9, neckY);
      ctx.quadraticCurveTo(fx, neckY + 4.6, fx + 9, neckY);
      ctx.moveTo(fx - hemHalf + 5, bottomY - 4.4);
      ctx.quadraticCurveTo(fx, bottomY - 1.7, fx + hemHalf - 5, bottomY - 4.4);
    });
  }
};

const drawBackpackBase = (s: Brush): void => {
  const { ctx, look, view } = s;
  if (look.bag !== 'backpack' || view === 'front') return;
  ctx.save();
  if (view === 'side') ctx.translate(11, 1.5);
  drawBackpackRear(s);
  ctx.restore();
};

const drawBackpackOver = (s: Brush): void => {
  const { ctx, look, g, pal, p, view } = s;
  if (look.bag !== 'backpack') return;
  const topY = g.torsoTopY - 1;
  const width = g.shoulderHalf * 1.82;
  const height = g.waistY - g.torsoTopY + 15;

  if (view === 'back') {
    const pack = () => roundedRect(ctx, -width * 0.5, topY - 1, width, height, 9.5);
    part(s, pack, pal.bag, {
      fill: surface(s, pal.bag, -width * 0.5, topY - 1, width * 0.5, topY + height),
      width: 0.96
    });
    celBand(s, pack, pal.bag, 1);
    part(s, () => {
      ctx.moveTo(-width * 0.47, topY + 9);
      ctx.quadraticCurveTo(0, topY + 13.2, width * 0.47, topY + 9);
      ctx.lineTo(width * 0.45, topY + 16.5);
      ctx.quadraticCurveTo(0, topY + 20.8, -width * 0.45, topY + 16.5);
      ctx.closePath();
    }, light(pal.bag, 0.13), { width: 0.74 });
    part(s, () => roundedRect(ctx, -11.5, g.waistY - 2, 23, 11.5, 3.5), dark(pal.bag, 0.08), { width: 0.72 });
    for (const side of [-1, 1] as const) {
      part(s, () => roundedRect(ctx, side * 13 - 2.8, topY - 4.4, 5.6, 11.5, 2.5), dark(pal.bag, 0.16), { width: 0.62 });
    }
    if (look.emblem && look.emblem !== 'none') {
      drawEmblem(s, look.emblem, 0, topY + 20.5, 5.8, pal.trim);
    }
    ink(s, alpha(light(pal.bag, 0.58), 0.62), Math.max(1, p.lineWidth * 0.46), () => {
      ctx.moveTo(-7.6, g.waistY + 4.8);
      ctx.lineTo(7.6, g.waistY + 4.8);
      ctx.moveTo(-7.6, g.waistY + 7.2);
      ctx.lineTo(4.2, g.waistY + 7.2);
    });
    glossBlob(s, pack, -width * 0.24, topY + 13, width * 0.14, 5.2, '#fffdf6', 0.48, -0.24);
    return;
  }

  if (view === 'side') {
    part(s, () => capsulePath(ctx, -3.5, g.torsoTopY + 2.5, -4.2, g.waistY + 4, 2.6, 2.6), pal.bag, { width: 0.66 });
    return;
  }

  for (const side of [-1, 1] as const) {
    part(s, () => capsulePath(ctx, side * (g.shoulderHalf * 0.62), g.torsoTopY + 2.6, side * (g.waistHalf * 0.68), g.waistY + 3.2, 2.55, 2.45), pal.bag, { width: 0.66 });
    part(s, () => ellipse(ctx, side * (g.waistHalf * 0.68), g.waistY + 2.9, 2, 1.85), light(pal.accent, 0.3), { width: 0.44 });
  }
};

const drawSatchel = (s: Brush): void => {
  const { ctx, look, g, pal, p, view } = s;
  if (look.bag !== 'satchel') return;
  const hipX = view === 'side' ? g.hemHalf + 1 : g.hemHalf + 2.2;
  const hipY = g.waistY + 12.5;
  const strapStartX = view === 'side' ? 2.5 : -g.shoulderHalf * 0.5;
  const strapMidX = view === 'side' ? 12 : 1;

  part(s, () => {
    ctx.moveTo(strapStartX - 2.9, g.torsoTopY + 2.2);
    ctx.quadraticCurveTo(strapMidX - 2.4, g.waistY - 5, hipX - 6, hipY - 6);
    ctx.lineTo(hipX - 3.4, hipY - 1.5);
    ctx.quadraticCurveTo(strapMidX + 2.4, g.waistY - 6.5, strapStartX + 2.9, g.torsoTopY + 2.2);
    ctx.closePath();
  }, pal.bag, { width: 0.7 });
  const pouch = () => roundedRect(ctx, hipX - 10.6, hipY - 10, 21.2, 21, 6);
  part(s, pouch, pal.bag, {
    fill: surface(s, pal.bag, hipX - 11, hipY - 11, hipX + 11, hipY + 11),
    width: 0.9
  });
  part(s, () => {
    ctx.moveTo(hipX - 9.2, hipY - 2.2);
    ctx.quadraticCurveTo(hipX - 2.8, hipY + 1.8, hipX + 4.8, hipY - 0.5);
    ctx.quadraticCurveTo(hipX + 8.4, hipY - 1.8, hipX + 9.2, hipY - 5.2);
    ctx.lineTo(hipX + 9.2, hipY - 8.4);
    ctx.quadraticCurveTo(hipX, hipY - 11, hipX - 9.2, hipY - 8.4);
    ctx.closePath();
  }, light(pal.bag, 0.17), { width: 0.68 });
  part(s, () => ellipse(ctx, hipX + 0.5, hipY - 0.4, 2.2, 2.2), light(pal.accent, 0.4), { width: 0.5 });
  glossBlob(s, pouch, hipX - 4.8, hipY - 5.6, 3.6, 2.6, '#fffdf6', 0.46, -0.25);
  ink(s, alpha(dark(pal.bag, 0.32), 0.46), Math.max(1, p.lineWidth * 0.46), () => {
    ctx.moveTo(hipX - 6.8, hipY + 6.2);
    ctx.quadraticCurveTo(hipX, hipY + 8.2, hipX + 6.8, hipY + 6.2);
  });
};

const drawApron = (s: Brush): void => {
  const { ctx, look, g, pal, p, view } = s;
  if (!look.apron || view === 'back') return;
  const fx = view === 'side' ? -5.5 : 0;
  const width = view === 'side' ? 22 : 30;
  const topY = g.waistY + 4.4;
  const bottomY = g.hemY + 13.2;
  for (const side of [-1, 1] as const) {
    if (view === 'side' && side === 1) continue;
    part(s, () => capsulePath(ctx, fx + side * width * 0.33, g.torsoTopY + 13, fx + side * width * 0.37, topY + 1, 1.55, 1.55), pal.trim, { width: 0.54 });
  }
  const panel = () => {
    ctx.moveTo(fx - width * 0.38, topY);
    ctx.quadraticCurveTo(fx - width * 0.53, (topY + bottomY) * 0.5, fx - width * 0.56, bottomY);
    ctx.quadraticCurveTo(fx, bottomY + 4, fx + width * 0.56, bottomY);
    ctx.quadraticCurveTo(fx + width * 0.53, (topY + bottomY) * 0.5, fx + width * 0.38, topY);
    ctx.closePath();
  };
  part(s, panel, pal.trim, {
    fill: surface(s, pal.trim, fx - width * 0.5, topY, fx + width * 0.5, bottomY + 3),
    width: 0.86
  });
  celBand(s, panel, pal.trim, 1);
  part(s, () => roundedRect(ctx, fx - 7.2, topY + 8, 14.4, 10, 3.4), alpha(pal.accent, 0.16), { outline: alpha(pal.accent, 0.7), width: 0.56 });
  ink(s, alpha(pal.accent, 0.68), Math.max(1.05, p.lineWidth * 0.48), () => {
    ctx.moveTo(fx - width * 0.45, bottomY - 2);
    ctx.quadraticCurveTo(fx, bottomY + 1, fx + width * 0.45, bottomY - 2);
  });
  glossBlob(s, panel, fx - width * 0.25, topY + 10, 4.5, 8, '#fffdf6', 0.4, -0.22);
};

const drawScarf = (s: Brush): void => {
  const { ctx, look, g, pal, view } = s;
  if (!look.scarf) return;
  const tailX = view === 'side' ? 11 : view === 'back' ? -8 : -10;
  const swing = view === 'side' ? 13 : -11;
  const neckY = g.torsoTopY + 5;
  part(s, () => {
    ctx.moveTo(tailX - 5.4, neckY);
    ctx.quadraticCurveTo(tailX + swing * 0.55, neckY + 6, tailX + swing, neckY + 17);
    ctx.lineTo(tailX + swing - 7.2, neckY + 19.5);
    ctx.quadraticCurveTo(tailX + swing * 0.45 - 3, neckY + 10, tailX - 9, neckY + 2.8);
    ctx.closePath();
  }, pal.accent, { width: 0.8 });
  part(s, () => {
    ctx.moveTo(tailX - 2.6, neckY);
    ctx.quadraticCurveTo(tailX + swing * 0.32 + 1, neckY + 7, tailX + swing * 0.62 + 2.5, neckY + 20);
    ctx.lineTo(tailX + swing * 0.62 - 3, neckY + 20.5);
    ctx.quadraticCurveTo(tailX + swing * 0.3 - 3.5, neckY + 9, tailX - 6.1, neckY + 2.5);
    ctx.closePath();
  }, light(pal.accent, 0.14), { width: 0.76 });
  part(s, () => roundedRect(ctx, -g.shoulderHalf * 0.88, neckY - 5, g.shoulderHalf * 1.76, 10.2, 5), pal.accent, { width: 0.86 });
  ink(s, alpha(pal.white, 0.4), Math.max(1.2, s.p.lineWidth * 0.56), () => {
    ctx.moveTo(-g.shoulderHalf * 0.68, neckY - 0.8);
    ctx.quadraticCurveTo(-2, neckY + 2.2, g.shoulderHalf * 0.64, neckY - 0.7);
  });
};

type QPoint = readonly [number, number];
type QArmChain = readonly [QPoint, QPoint, QPoint];

interface QArmOptions {
  far?: boolean;
  hand?: boolean;
  palm?: boolean;
  rotation?: number;
}

const drawLimbStroke = (s: Brush, draw: () => void, width: number, color: string): void => {
  const { ctx, pal, p } = s;
  if (s.silhouette) {
    stroke(ctx, draw, pal.white, width + p.lineWidth * 3.6);
    return;
  }
  stroke(ctx, draw, lineFor(color, pal, p), width + p.lineWidth * 1.72);
  trace(ctx, draw);
  ctx.strokeStyle = surface(s, color, -42, -78, 42, 4);
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
};

const sleeveColorFor = (s: Brush, far = false): string => {
  const { look, pal } = s;
  const base = look.outfit === 'vest' || look.outfit === 'overalls' ? pal.trim : pal.outfit;
  return far ? mix(base, dark(base, 0.34), 0.24) : base;
};

const drawHand = (
  s: Brush,
  x: number,
  y: number,
  far = false,
  palm = false,
  rotation = 0
): void => {
  const { ctx, pal } = s;
  const skin = far ? mix(pal.skin, pal.skinShade, 0.24) : pal.skin;
  const draw = () => ellipse(ctx, x, y, palm ? 6.15 : 6.35, palm ? 7.25 : 5.95, rotation);
  part(s, draw, skin, {
    fill: surface(s, skin, x - 7, y - 8, x + 7, y + 8),
    width: 0.88
  });
  glossBlob(s, draw, x - 2.1, y - 2.25, 2.15, 1.45, '#fffdf6', 0.52, -0.35);
  if (palm) {
    ink(s, alpha(pal.skinShade, 0.62), Math.max(0.95, s.p.lineWidth * 0.46), () => {
      ctx.moveTo(x - 2.1, y + 1.3);
      ctx.quadraticCurveTo(x, y - 0.3, x + 2.1, y + 1.3);
    });
  }
};

const drawArm = (s: Brush, chain: QArmChain, options: QArmOptions = {}): void => {
  const { ctx, look, g, pal } = s;
  const [shoulder, elbow, wrist] = chain;
  const [sx, sy] = shoulder;
  const [ex, ey] = elbow;
  const [wx, wy] = wrist;
  const far = options.far ?? false;
  const sleeve = sleeveColorFor(s, far);
  const sleeveWidth = g.armW * (far ? 0.86 : 0.96);
  const skin = far ? mix(pal.skin, pal.skinShade, 0.24) : pal.skin;
  const traceSleeve = (): void => {
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) * 0.5 + Math.sign(sx || 1) * 1.3, (sy + ey) * 0.5, ex, ey);
  };
  const traceForearm = (): void => {
    ctx.moveTo(ex, ey);
    ctx.quadraticCurveTo((ex + wx) * 0.5 + Math.sign(ex || 1) * 1.1, (ey + wy) * 0.5, wx, wy);
  };

  if (look.outfit === 'tee') {
    drawLimbStroke(s, traceSleeve, sleeveWidth, sleeve);
    drawLimbStroke(s, traceForearm, sleeveWidth * 0.84, skin);
  } else {
    drawLimbStroke(s, () => {
      traceSleeve();
      ctx.quadraticCurveTo((ex + wx) * 0.5 + Math.sign(ex || 1) * 1.1, (ey + wy) * 0.5, wx, wy);
    }, sleeveWidth, sleeve);
    if (look.outfit === 'dress' || look.outfit === 'cardigan' || look.outfit === 'sweater') {
      const cuff = look.outfit === 'dress' ? pal.accent : pal.trim;
      const dx = wx - ex;
      const dy = wy - ey;
      const length = Math.hypot(dx, dy) || 1;
      const cx = wx - (dx / length) * 3.9;
      const cy = wy - (dy / length) * 3.9;
      drawLimbStroke(s, () => {
        ctx.moveTo(cx, cy);
        ctx.lineTo(wx, wy);
      }, sleeveWidth * 1.02, cuff);
    }
  }

  if (options.hand !== false) {
    drawHand(s, wx, wy, far, options.palm, options.rotation ?? 0);
  }
};

const armAnchor = (s: Brush): { shoulderY: number; elbowY: number; wristY: number } => ({
  shoulderY: s.g.torsoTopY + 17.2,
  elbowY: s.g.waistY + 9,
  wristY: s.g.hemY + 4.2
});

const relaxedArm = (s: Brush, side: -1 | 1): QArmChain => {
  const { g } = s;
  const { shoulderY, elbowY, wristY } = armAnchor(s);
  return [
    [side * g.shoulderHalf * 0.88, shoulderY],
    [side * g.armOuter, elbowY],
    [side * g.armOuter * 0.9, wristY]
  ];
};

const drawNet = (s: Brush, spec: {
  handX: number;
  handY: number;
  hoopX: number;
  hoopY: number;
  rx: number;
  ry: number;
  rotation?: number;
  handleWidth?: number;
}): void => {
  const { ctx, pal, p } = s;
  const rotation = spec.rotation ?? -0.14;
  const handleWidth = spec.handleWidth ?? 3.8;
  const rimZ = Math.sin(rotation) * spec.ry;
  const rimY = Math.cos(rotation) * spec.ry;
  const bottomX = spec.hoopX - rimZ;
  const bottomY = spec.hoopY + rimY;

  drawLimbStroke(s, () => {
    ctx.moveTo(spec.handX, spec.handY + 2.6);
    ctx.lineTo(bottomX, bottomY - 1);
  }, handleWidth, '#bd8958');

  if (s.silhouette) {
    fill(ctx, () => ellipse(ctx, spec.hoopX, spec.hoopY, spec.rx, spec.ry, rotation), pal.white);
  } else {
    const bag = radial(
      ctx,
      spec.hoopX - spec.rx * 0.22,
      spec.hoopY - spec.ry * 0.28,
      1,
      spec.hoopX,
      spec.hoopY,
      Math.max(spec.rx, spec.ry),
      [
        [0, alpha(pal.white, 0.62)],
        [0.62, alpha(light(pal.accent, 0.46), 0.34)],
        [1, alpha(pal.accent, 0.16)]
      ]
    );
    fill(ctx, () => ellipse(ctx, spec.hoopX, spec.hoopY, spec.rx, spec.ry, rotation), bag);
    clipped(ctx, () => ellipse(ctx, spec.hoopX, spec.hoopY, spec.rx, spec.ry, rotation), () => {
      const mesh = alpha(pal.white, 0.72);
      stroke(ctx, () => {
        ctx.moveTo(spec.hoopX - spec.rx, spec.hoopY);
        ctx.quadraticCurveTo(spec.hoopX, spec.hoopY - spec.ry * 0.24, spec.hoopX + spec.rx, spec.hoopY);
        ctx.moveTo(spec.hoopX - spec.rx, spec.hoopY + spec.ry * 0.12);
        ctx.quadraticCurveTo(spec.hoopX, spec.hoopY + spec.ry * 0.34, spec.hoopX + spec.rx, spec.hoopY + spec.ry * 0.12);
      }, mesh, Math.max(1, p.lineWidth * 0.42));
      for (const u of [-0.55, 0, 0.55] as const) {
        stroke(ctx, () => {
          const curve = Math.cos(u * Math.PI * 0.5) * spec.rx;
          ctx.moveTo(spec.hoopX + u * spec.rx, spec.hoopY - spec.ry);
          ctx.quadraticCurveTo(spec.hoopX + u * curve, spec.hoopY, spec.hoopX + u * spec.rx, spec.hoopY + spec.ry);
        }, mesh, Math.max(0.95, p.lineWidth * 0.4));
      }
    });
  }

  const rim = (): void => {
    ctx.ellipse(spec.hoopX, spec.hoopY, spec.rx, spec.ry, rotation, 0, Math.PI * 2);
  };
  drawLimbStroke(s, rim, 2.9, pal.accent);
  if (!s.silhouette) {
    ink(s, alpha(pal.white, 0.76), Math.max(1.25, p.lineWidth * 0.56), () => {
      ctx.moveTo(spec.hoopX - spec.rx * 0.7, spec.hoopY - spec.ry * 0.48);
      ctx.quadraticCurveTo(spec.hoopX - spec.rx * 0.34, spec.hoopY - spec.ry * 0.78, spec.hoopX + spec.rx * 0.1, spec.hoopY - spec.ry * 0.84);
    });
  }
};

const drawClipboard = (s: Brush, x: number, y: number, scale = 0.9, rotation = -0.06): void => {
  const { ctx, look, pal, p } = s;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  part(s, () => roundedRect(ctx, -15, -19, 30, 38, 4), '#bd8755', { width: 0.94 });
  part(s, () => roundedRect(ctx, -11.5, -13.5, 23, 27, 1.8), pal.white, { width: 0.66 });
  part(s, () => roundedRect(ctx, -7.2, -22.2, 14.4, 7.2, 2.6), '#decfae', { width: 0.76 });
  part(s, () => ellipse(ctx, 0, -18.8, 2.2, 1.55), '#8d765e', { width: 0.52 });
  ink(s, alpha(pal.ink, 0.52), Math.max(1.05, p.lineWidth * 0.46), () => {
    ctx.moveTo(-7.5, -9.4);
    ctx.lineTo(6.8, -9.4);
    ctx.moveTo(-7.5, -4.8);
    ctx.lineTo(3.2, -4.8);
    ctx.moveTo(-7.5, 4.4);
    ctx.lineTo(2.4, 4.4);
    ctx.moveTo(-7.5, 8.2);
    ctx.lineTo(0.2, 8.2);
  });
  ink(s, pal.accent, Math.max(1.45, p.lineWidth * 0.7), () => {
    ctx.moveTo(-7, 0.2);
    ctx.lineTo(-4, 3);
    ctx.lineTo(1.6, -2.1);
  });
  if (look.emblem && look.emblem !== 'none') {
    drawEmblem(s, look.emblem, 7.4, 8, 3.1, pal.accent);
  }
  ctx.restore();
};

const drawCup = (
  s: Brush,
  x: number,
  y: number,
  scale = 1,
  rotation = 0,
  steam = true
): void => {
  const { ctx, pal } = s;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);

  drawLimbStroke(s, () => {
    ctx.arc(6.2, 0.3, 5.1, -Math.PI * 0.56, Math.PI * 0.56);
  }, 2.75, pal.accent);

  const body = () => {
    ctx.moveTo(-7.3, -8);
    ctx.lineTo(6.6, -8);
    ctx.quadraticCurveTo(6.9, 4.4, 4.6, 7.2);
    ctx.quadraticCurveTo(0, 9.2, -4.6, 7.2);
    ctx.quadraticCurveTo(-7, 4.2, -7.3, -8);
    ctx.closePath();
  };
  part(s, body, pal.white, {
    fill: surface(s, pal.white, -7, -8, 7, 9),
    width: 0.82
  });
  glossBlob(s, body, -2.8, 0.2, 1.8, 5, '#ffffff', 0.62, -0.14);
  part(s, () => ellipse(ctx, -0.3, -7.7, 7.1, 2.65), '#8b5b48', {
    fill: surface(s, '#8b5b48', -7, -10, 7, -5),
    width: 0.68,
    outline: lineFor('#8b5b48', pal, s.p)
  });
  if (!s.silhouette) {
    ctx.fillStyle = alpha('#a56e55', 0.95);
    ellipse(ctx, -0.3, -7.5, 5.1, 1.45);
    ctx.fill();
    ctx.fillStyle = alpha(pal.white, 0.38);
    ellipse(ctx, -2.8, -7.9, 2.1, 0.54, -0.05);
    ctx.fill();
  }
  part(s, () => roundedRect(ctx, -7, -1.2, 13.5, 4.1, 1.8), pal.accent, {
    fill: surface(s, pal.accent, -7, -1, 7, 3),
    width: 0.52
  });
  part(s, () => ellipse(ctx, -0.3, 3, 1.7, 1.55), light(pal.accent, 0.62), {
    width: 0.42
  });
  if (steam) {
    ink(s, alpha(pal.white, 0.76), Math.max(1.45, s.p.lineWidth * 0.66), () => {
      ctx.moveTo(-3.2, -12.2);
      ctx.bezierCurveTo(-5.8, -15.4, -0.7, -16.2, -3.1, -20);
      ctx.moveTo(2.7, -12.6);
      ctx.bezierCurveTo(0.6, -15.6, 5.1, -17, 2.8, -20.6);
    });
  }
  ctx.restore();
};

const drawPortraitArms = (s: Brush): void => {
  const { ctx, g, look, pal, p } = s;
  const pose: ArmMode = look.portraitArms ?? 'standard';
  const { shoulderY, elbowY, wristY } = armAnchor(s);
  const sh = g.shoulderHalf * 0.88;
  const outer = g.armOuter;
  const inner = g.waistHalf;
  const left = relaxedArm(s, -1);
  const right = relaxedArm(s, 1);

  if (pose === 'net') {
    const handX = outer * 1.72;
    const handY = wristY - 4.5;
    drawNet(s, {
      handX,
      handY,
      hoopX: handX + 13.5,
      hoopY: g.headY - 13,
      rx: 18.6,
      ry: 15.8,
      rotation: -0.15,
      handleWidth: 4.3
    });
    drawArm(s, left);
    drawArm(s, [
      [sh, shoulderY],
      [outer * 1.34, elbowY - 1.5],
      [handX, handY]
    ], { rotation: 0.35 });
    return;
  }

  if (pose === 'clipboard') {
    const boardY = g.hemY - 4.2;
    const leftHand: QPoint = [-inner * 1.26, g.hemY - 0.4];
    const rightHand: QPoint = [inner * 0.34, g.hemY - 0.6];
    drawArm(s, [
      [-sh, shoulderY],
      [-outer * 1.2, elbowY],
      leftHand
    ], { hand: false });
    drawArm(s, [
      [sh, shoulderY],
      [outer * 0.96, elbowY],
      rightHand
    ], { hand: false });
    drawClipboard(s, -inner * 0.42, boardY, 0.98, -0.07);
    drawHand(s, leftHand[0], leftHand[1], false, false, -0.12);
    drawHand(s, rightHand[0], rightHand[1], false, false, 0.15);
    return;
  }

  if (pose === 'cup') {
    const handX = outer * 0.92;
    const handY = g.hemY - 0.1;
    drawArm(s, left);
    drawArm(s, [
      [sh, shoulderY],
      [outer * 1.28, elbowY - 2],
      [handX, handY]
    ], { hand: false });
    drawCup(s, outer * 1.03, g.hemY - 6.3, 1.12, 0.03, true);
    drawHand(s, handX, handY, false, false, 0.22);
    return;
  }

  if (pose === 'crossed') {
    drawArm(s, [
      [sh, shoulderY],
      [outer * 0.88, elbowY - 1],
      [-inner * 0.28, g.waistY + 8.5]
    ], { rotation: -0.05 });
    drawArm(s, [
      [-sh, shoulderY],
      [-outer * 0.88, elbowY + 3.5],
      [inner * 0.28, g.waistY + 11.7]
    ], { rotation: 0.08 });
    return;
  }

  if (pose === 'wave') {
    drawArm(s, left);
    drawArm(s, [
      [sh, shoulderY],
      [outer * 1.26, shoulderY + 8],
      [outer * 1.47, shoulderY - 15]
    ], { palm: true, rotation: 0.18 });
    return;
  }

  if (pose === 'hip') {
    for (const side of [-1, 1] as const) {
      drawArm(s, [
        [side * sh, shoulderY],
        [side * outer * 1.24, elbowY],
        [side * inner * 1.32, wristY + 0.6]
      ], { rotation: side * 0.25 });
    }
    return;
  }

  if (pose === 'pocket') {
    for (const side of [-1, 1] as const) {
      drawArm(s, [
        [side * sh, shoulderY],
        [side * outer * 1.04, elbowY],
        [side * inner * 1.32, wristY + 1.2]
      ], { rotation: -side * 0.12 });
    }
    ink(s, alpha(dark(pal.bottom, 0.28), 0.68), Math.max(1.3, p.lineWidth * 0.56), () => {
      ctx.moveTo(-inner * 1.46, g.hemY + 7.4);
      ctx.quadraticCurveTo(-inner * 1.24, g.hemY + 9.6, -inner, g.hemY + 8.1);
      ctx.moveTo(inner * 1.46, g.hemY + 7.4);
      ctx.quadraticCurveTo(inner * 1.24, g.hemY + 9.6, inner, g.hemY + 8.1);
    });
    return;
  }

  if (pose === 'clasp') {
    const claspY = g.hemY - 0.8;
    const leftHand: QPoint = [-3.4, claspY];
    const rightHand: QPoint = [3.4, claspY];
    drawArm(s, [
      [-sh, shoulderY],
      [-outer * 0.94, elbowY],
      leftHand
    ], { hand: false });
    drawArm(s, [
      [sh, shoulderY],
      [outer * 0.94, elbowY],
      rightHand
    ], { hand: false });
    drawHand(s, leftHand[0], leftHand[1], false, false, -0.2);
    drawHand(s, rightHand[0], rightHand[1], false, false, 0.2);
    return;
  }

  drawArm(s, left);
  drawArm(s, right);
};

const drawMapArms = (s: Brush): void => {
  const { g, look, motion, view } = s;
  const { shoulderY, elbowY, wristY } = armAnchor(s);
  const swing = motion * 2.4;

  if (view === 'side') {
    const stride = motion * 4.2;
    const farShoulder: QPoint = [g.shoulderHalf * 0.34, shoulderY];
    const farElbow: QPoint = [g.armOuter * 0.14 + stride * 0.28, elbowY];
    const farWrist: QPoint = [g.armOuter * 0.36 - stride * 0.58, wristY + 0.8];
    const nearShoulder: QPoint = [-g.shoulderHalf * 0.18, shoulderY];
    const nearElbow: QPoint = [-g.armOuter * 0.56 + stride * 0.12, elbowY];
    const nearWrist: QPoint = [-g.armOuter * 0.76 + stride, wristY + 0.5];

    if (look.prop === 'net') {
      const handX = -g.armOuter * 1.02;
      const handY = wristY - 0.8;
      drawNet(s, {
        handX,
        handY,
        hoopX: handX - 18.5,
        hoopY: g.headY + 4.5,
        rx: 10.7,
        ry: 13.2,
        rotation: 0.13,
        handleWidth: 3.7
      });
      drawArm(s, [farShoulder, farElbow, farWrist], { far: true });
      drawArm(s, [nearShoulder, nearElbow, [handX, handY]]);
      return;
    }
    if (look.prop === 'clipboard') {
      const handX = -g.waistHalf * 0.96;
      const handY = wristY - 1;
      drawArm(s, [farShoulder, farElbow, farWrist], { far: true });
      drawArm(s, [
        nearShoulder,
        [-g.armOuter * 0.8, elbowY],
        [handX, handY]
      ], { hand: false });
      drawClipboard(s, -g.armOuter * 1.08, g.hemY - 1.4, 0.58, 0.07);
      drawHand(s, handX, handY, false, false, 0.1);
      return;
    }
    if (look.prop === 'cup') {
      const handX = -g.armOuter * 0.98;
      const handY = wristY - 1.2;
      drawArm(s, [farShoulder, farElbow, farWrist], { far: true });
      drawArm(s, [
        nearShoulder,
        [-g.armOuter * 0.76, elbowY],
        [handX, handY]
      ], { hand: false });
      drawCup(s, -g.armOuter * 1.06, g.hemY - 2.6, 0.76, -0.02, false);
      drawHand(s, handX, handY, false, false, -0.22);
      return;
    }

    drawArm(s, [farShoulder, farElbow, farWrist], { far: true });
    drawArm(s, [nearShoulder, nearElbow, nearWrist]);
    return;
  }

  const leftElbow: QPoint = [-g.armOuter * 1.04, elbowY + swing * 0.3];
  const leftWrist: QPoint = [-g.armOuter * 1.06, wristY + swing];
  const rightElbow: QPoint = [g.armOuter * 1.04, elbowY - swing * 0.3];
  const rightWrist: QPoint = [g.armOuter * 1.08, wristY - swing];
  const leftShoulder: QPoint = [-g.shoulderHalf * 0.88, shoulderY];
  const rightShoulder: QPoint = [g.shoulderHalf * 0.88, shoulderY];

  if (look.prop === 'net') {
    const handX = g.armOuter * 1.06;
    const handY = wristY - 1;
    drawNet(s, {
      handX,
      handY,
      hoopX: handX + 18.5,
      hoopY: g.headY + 4.5,
      rx: 10.7,
      ry: 13.2,
      rotation: -0.14,
      handleWidth: 3.7
    });
    drawArm(s, [leftShoulder, leftElbow, leftWrist]);
    drawArm(s, [rightShoulder, [g.armOuter * 1.16, elbowY - 1], [handX, handY]]);
    return;
  }
  if (look.prop === 'clipboard') {
    const handX = -g.waistHalf * 0.96;
    const handY = wristY - 1;
    drawArm(s, [
      leftShoulder,
      [-g.armOuter * 0.94, elbowY],
      [handX, handY]
    ], { hand: false });
    drawArm(s, [rightShoulder, rightElbow, rightWrist]);
    drawClipboard(s, -g.armOuter * 1.03, g.hemY - 1.4, 0.58, -0.09);
    drawHand(s, handX, handY, false, false, -0.14);
    return;
  }
  if (look.prop === 'cup') {
    const handX = g.armOuter * 0.98;
    const handY = wristY - 1.2;
    drawArm(s, [leftShoulder, leftElbow, leftWrist]);
    drawArm(s, [
      rightShoulder,
      [g.armOuter * 1.16, elbowY - 0.6],
      [handX, handY]
    ], { hand: false });
    drawCup(s, g.armOuter * 1.05, g.hemY - 2.6, 0.76, 0.02, false);
    drawHand(s, handX, handY, false, false, 0.22);
    return;
  }

  drawArm(s, [leftShoulder, leftElbow, leftWrist]);
  drawArm(s, [rightShoulder, rightElbow, rightWrist]);
};

const drawHead = (s: Brush): void => {
  drawHairRear(s);
  drawHairBackCover(s);
  drawEars(s);
  if (s.view !== 'back') {
    drawFace(s);
    drawHairFront(s);
  }
  drawHat(s);
  if (s.look.prop === 'flower') drawFlower(s);
  if (s.look.prop === 'pencil') drawPencil(s);
};

const drawFigure = (s: Brush, arms: () => void): void => {
  drawBackpackBase(s);
  drawLegs(s);
  drawSkirt(s);
  drawTorso(s);
  drawApron(s);
  drawBackpackOver(s);
  drawSatchel(s);
  drawScarf(s);
  arms();
  drawHead(s);
};

const Q_STICKER_BORDER: ReadonlyArray<QPoint> = [
  [-2.4, 0],
  [2.4, 0],
  [0, -2.4],
  [0, 2.4],
  [-1.7, -1.7],
  [1.7, -1.7],
  [-1.7, 1.7],
  [1.7, 1.7]
];

const drawFigureWithBorder = (s: Brush, arms: () => void): void => {
  if (!s.p.stickerBorder) {
    drawFigure(s, arms);
    return;
  }
  s.silhouette = true;
  for (const [offsetX, offsetY] of Q_STICKER_BORDER) {
    s.ctx.save();
    s.ctx.translate(offsetX, offsetY);
    drawFigure(s, arms);
    s.ctx.restore();
  }
  s.silhouette = false;
  drawFigure(s, arms);
};

const makeBrush = (
  ctx: C,
  look: ChibiLook,
  profile: QStyleProfile,
  view: ChibiView,
  motion: Motion
): Brush => ({
  ctx,
  look,
  p: profile,
  g: resolveQGeometry(look, profile),
  pal: makeQPalette(look, profile),
  view,
  motion
});

const paintQSprite = (
  ctx: C,
  look: ChibiLook,
  view: ChibiView,
  pose: ChibiPose,
  profile: QStyleProfile
): void => {
  const motion: Motion = pose === 'stepA' ? 1 : pose === 'stepB' ? -1 : 0;
  const bounce = pose === 'stepA' ? -1.5 : pose === 'stepB' ? -1 : 0;
  const lean = view === 'side'
    ? pose === 'stepA' ? 0.018 : pose === 'stepB' ? -0.012 : 0
    : motion * 0.008;
  const s = makeBrush(ctx, look, profile, view, motion);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.translate(0, bounce);
  if (lean !== 0) ctx.rotate(lean);
  drawFigureWithBorder(s, () => drawMapArms(s));
  ctx.restore();
};

const paintQPortrait = (
  ctx: C,
  look: ChibiLook,
  profile: QStyleProfile
): void => {
  const netPose = look.portraitArms === 'net';
  const s = makeBrush(ctx, look, profile, 'front', 0);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.translate(netPose ? 306 : 320, 730);
  const scale = profile.portraitScale * (netPose ? 0.82 : 1);
  ctx.scale(scale, scale);
  drawFigureWithBorder(s, () => drawPortraitArms(s));
  ctx.restore();
};

const makeQStyleRenderer = (profile: QStyleProfile): QStyleRenderer => ({
  profile,
  drawSprite: (ctx, look, view, pose) => paintQSprite(ctx, look, view, pose, profile),
  drawPortrait: (ctx, look) => paintQPortrait(ctx, look, profile)
});

export const Q_STYLE_RENDERERS: Record<QStyleId, QStyleRenderer> = {
  letsgo: makeQStyleRenderer(Q_STYLE_PROFILES.letsgo),
  crystal: makeQStyleRenderer(Q_STYLE_PROFILES.crystal),
  cafe: makeQStyleRenderer(Q_STYLE_PROFILES.cafe),
  sticker: makeQStyleRenderer(Q_STYLE_PROFILES.sticker)
};

export const createQStyleRenderer = (styleId: QStyleId): QStyleRenderer => Q_STYLE_RENDERERS[styleId];

export function drawQSprite(
  ctx: C,
  look: ChibiLook,
  view: ChibiView,
  pose: ChibiPose,
  styleId: QStyleId = 'letsgo'
): void {
  Q_STYLE_RENDERERS[styleId].drawSprite(ctx, look, view, pose);
}

export function drawQPortrait(
  ctx: C,
  look: ChibiLook,
  styleId: QStyleId = 'letsgo'
): void {
  Q_STYLE_RENDERERS[styleId].drawPortrait(ctx, look);
}
