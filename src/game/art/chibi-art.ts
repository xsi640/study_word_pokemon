type C = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;

export type ChibiView = 'front' | 'back' | 'side';
export type ChibiPose = 'idle' | 'stepA' | 'stepB';
type HairStyle = 'short' | 'spiky' | 'bob' | 'ponytail' | 'bun' | 'swept';
type HatStyle = 'none' | 'cap' | 'bandana' | 'beanie' | 'straw' | 'nurseCap';
type OutfitStyle = 'jacket' | 'vest' | 'labcoat' | 'cardigan' | 'tee' | 'overalls' | 'uniform' | 'dress' | 'sweater';
type LowerStyle = 'pants' | 'shorts' | 'skirt' | 'dress';
type BagStyle = 'none' | 'backpack' | 'satchel';
type Expression = 'smile' | 'grin' | 'calm' | 'stern' | 'narrow';
type Emblem = 'none' | 'star' | 'leaf' | 'chevron' | 'rocket';
type Prop = 'none' | 'clipboard' | 'net' | 'cup' | 'pencil' | 'flower';
type PortraitArms = 'standard' | 'wave' | 'hip' | 'pocket' | 'crossed' | 'clipboard' | 'net' | 'cup' | 'clasp';
type Build = 'kid' | 'adult' | 'broad';

export interface ChibiLook {
  hairStyle: HairStyle;
  hair: string;
  hat: HatStyle;
  hatColor?: string;
  hatBand?: string;
  emblem?: Emblem;
  skin: string;
  eye: string;
  outfit: OutfitStyle;
  outfitColor: string;
  trimColor: string;
  lower: LowerStyle;
  bottomColor: string;
  shoes: string;
  accent: string;
  bag: BagStyle;
  bagColor?: string;
  expression: Expression;
  build?: Build;
  sideLocks?: boolean;
  freckles?: boolean;
  apron?: boolean;
  scarf?: boolean;
  glasses?: boolean;
  mustache?: boolean;
  prop?: Prop;
  portraitArms?: PortraitArms;
}

const INK = '#4a3530';
const WARM_WHITE = '#fff9ec';

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const rgb = (hex: string): readonly [number, number, number] => {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const mix = (from: string, to: string, amount: number): string => {
  const a = rgb(from);
  const b = rgb(to);
  const channel = (index: number): string => Math.round(a[index] + (b[index] - a[index]) * clamp(amount, 0, 1)).toString(16).padStart(2, '0');
  return `#${channel(0)}${channel(1)}${channel(2)}`;
};

const alpha = (hex: string, value: number): string => {
  const [red, green, blue] = rgb(hex);
  return `rgba(${red}, ${green}, ${blue}, ${clamp(value, 0, 1)})`;
};

const light = (hex: string, amount = 0.34): string => mix(hex, WARM_WHITE, amount);
const dark = (hex: string, amount = 0.3): string => mix(hex, '#34272d', amount);

const path = (ctx: C, trace: () => void): void => {
  ctx.beginPath();
  trace();
};

const paint = (ctx: C, trace: () => void, fill: Fill, outline = INK, width = 2.15): void => {
  path(ctx, trace);
  ctx.fillStyle = fill;
  ctx.fill();
  if (width > 0) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
};

const gradient = (ctx: C, x0: number, y0: number, x1: number, y1: number, color: string): CanvasGradient => {
  const fill = ctx.createLinearGradient(x0, y0, x1, y1);
  fill.addColorStop(0, light(color, 0.34));
  fill.addColorStop(0.52, color);
  fill.addColorStop(1, dark(color, 0.22));
  return fill;
};

const ellipse = (ctx: C, x: number, y: number, rx: number, ry: number, rotation = 0): void => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
};

const roundedRect = (ctx: C, x: number, y: number, width: number, height: number, radius: number): void => {
  const r = Math.min(radius, width / 2, height / 2);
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

const capsule = (ctx: C, trace: () => void, width: number, fill: Fill, outline = INK, outlineWidth = 2.1): void => {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  path(ctx, trace);
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + outlineWidth * 2;
  ctx.stroke();
  path(ctx, trace);
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
};

const sparkle = (ctx: C, x: number, y: number, size: number, color: string, opacity = 0.9): void => {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  path(ctx, () => {
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * 0.18, y - size * 0.18, x + size, y);
    ctx.quadraticCurveTo(x + size * 0.18, y + size * 0.18, x, y + size);
    ctx.quadraticCurveTo(x - size * 0.18, y + size * 0.18, x - size, y);
    ctx.quadraticCurveTo(x - size * 0.18, y - size * 0.18, x, y - size);
    ctx.closePath();
  });
  ctx.fill();
  ctx.restore();
};

export const CHIBI_LOOKS = {
  red: {
    hairStyle: 'short', hair: '#4b3934', hat: 'cap', hatColor: '#df5f53', hatBand: '#f8ecd2', emblem: 'star',
    skin: '#f8cba3', eye: '#735244', outfit: 'jacket', outfitColor: '#3f73a4', trimColor: '#fbf0da',
    lower: 'pants', bottomColor: '#56647d', shoes: '#7e5543', accent: '#d75c4e', bag: 'backpack', bagColor: '#cc5b4b',
    expression: 'grin', freckles: true, portraitArms: 'wave'
  },
  may: {
    hairStyle: 'short', hair: '#82543a', hat: 'bandana', hatColor: '#e27455', hatBand: '#f9ebcb',
    skin: '#fad1ae', eye: '#468692', outfit: 'vest', outfitColor: '#3f998c', trimColor: '#fdf2de',
    lower: 'shorts', bottomColor: '#ca9c67', shoes: '#7e503e', accent: '#e06e52', bag: 'satchel', bagColor: '#ce7559',
    expression: 'grin', sideLocks: true, freckles: true, portraitArms: 'hip'
  },
  brendan: {
    hairStyle: 'short', hair: '#4d3932', hat: 'beanie', hatColor: '#f7eddb', hatBand: '#d35b4c',
    skin: '#f8cea8', eye: '#66866d', outfit: 'jacket', outfitColor: '#558064', trimColor: '#f7eedb',
    lower: 'pants', bottomColor: '#566074', shoes: '#51443f', accent: '#d35b4c', bag: 'backpack', bagColor: '#ca624f',
    expression: 'smile', sideLocks: true, portraitArms: 'pocket'
  },
  misty: {
    hairStyle: 'ponytail', hair: '#de724b', hat: 'none', skin: '#fad1af', eye: '#428b99',
    outfit: 'vest', outfitColor: '#eab958', trimColor: '#fcf2e0', lower: 'shorts', bottomColor: '#4d89b0',
    shoes: '#cf604d', accent: '#3c96a2', bag: 'none', expression: 'grin', sideLocks: true, portraitArms: 'hip'
  },
  brock: {
    hairStyle: 'spiky', hair: '#52382e', hat: 'none', skin: '#d99c71', eye: '#624837',
    outfit: 'vest', outfitColor: '#bf6846', trimColor: '#7b956f', lower: 'pants', bottomColor: '#546477',
    shoes: '#5f473b', accent: '#e2b86b', bag: 'none', expression: 'narrow', build: 'broad', portraitArms: 'crossed'
  },
  mom: {
    hairStyle: 'bun', hair: '#7f5742', hat: 'none', skin: '#f8ceac', eye: '#73503f',
    outfit: 'cardigan', outfitColor: '#cf7869', trimColor: '#fff2dd', lower: 'skirt', bottomColor: '#7b967d',
    shoes: '#805944', accent: '#f5e8cd', bag: 'none', expression: 'smile', apron: true, prop: 'cup', build: 'adult',
    portraitArms: 'cup'
  },
  oak: {
    hairStyle: 'swept', hair: '#b2adb1', hat: 'none', skin: '#f4cba8', eye: '#63746a',
    outfit: 'labcoat', outfitColor: '#f4efe2', trimColor: '#7b966f', lower: 'pants', bottomColor: '#705e55',
    shoes: '#55443b', accent: '#93604b', bag: 'none', expression: 'calm', glasses: true, prop: 'clipboard', build: 'adult',
    portraitArms: 'clipboard'
  },
  blue: {
    hairStyle: 'spiky', hair: '#704c38', hat: 'none', skin: '#f8cfa9', eye: '#765640',
    outfit: 'jacket', outfitColor: '#766396', trimColor: '#33364c', lower: 'pants', bottomColor: '#494e5e',
    shoes: '#b65244', accent: '#d85e49', bag: 'none', expression: 'stern', scarf: true, portraitArms: 'pocket'
  },
  youngster: {
    hairStyle: 'short', hair: '#8a5f3d', hat: 'cap', hatColor: '#518f7a', hatBand: '#f5e9c3', emblem: 'leaf',
    skin: '#fad3ae', eye: '#77563d', outfit: 'tee', outfitColor: '#588fb2', trimColor: '#f8eac6',
    lower: 'shorts', bottomColor: '#cca66f', shoes: '#bc5749', accent: '#5d906f', bag: 'none', expression: 'grin',
    freckles: true, portraitArms: 'hip'
  },
  bugcatcher: {
    hairStyle: 'short', hair: '#4a392f', hat: 'straw', hatColor: '#e8d28e', hatBand: '#d46b53',
    skin: '#f8cda8', eye: '#684b39', outfit: 'overalls', outfitColor: '#7e7058', trimColor: '#f5e7b9',
    lower: 'pants', bottomColor: '#7c6d54', shoes: '#634b3c', accent: '#d46b53', bag: 'none', expression: 'smile',
    freckles: true, prop: 'net', portraitArms: 'net'
  },
  rocket: {
    hairStyle: 'short', hair: '#373640', hat: 'cap', hatColor: '#393743', hatBand: '#bd4d53', emblem: 'rocket',
    skin: '#eac4a1', eye: '#665354', outfit: 'uniform', outfitColor: '#414052', trimColor: '#7d384b',
    lower: 'pants', bottomColor: '#484c5f', shoes: '#302f39', accent: '#c34f56', bag: 'none', expression: 'stern',
    build: 'adult', portraitArms: 'crossed'
  },
  nurse: {
    hairStyle: 'bob', hair: '#ee97a4', hat: 'nurseCap', hatColor: '#fff9ef', hatBand: '#df8190',
    skin: '#fbd6b8', eye: '#54929c', outfit: 'dress', outfitColor: '#f8f3e9', trimColor: '#fffaf0',
    lower: 'dress', bottomColor: '#f2eadd', shoes: '#d37d88', accent: '#df8190', bag: 'none', expression: 'smile',
    build: 'adult', portraitArms: 'clasp'
  },
  clerk: {
    hairStyle: 'short', hair: '#503e39', hat: 'none', skin: '#f7d0b0', eye: '#695647',
    outfit: 'cardigan', outfitColor: '#eee3cc', trimColor: '#f8edd8', lower: 'pants', bottomColor: '#706053',
    shoes: '#5d463b', accent: '#468981', bag: 'none', expression: 'smile', apron: true, prop: 'pencil', build: 'adult'
  },
  girl: {
    hairStyle: 'bob', hair: '#a86043', hat: 'none', skin: '#fbd5b2', eye: '#7b553e',
    outfit: 'cardigan', outfitColor: '#eabf6a', trimColor: '#fff2de', lower: 'skirt', bottomColor: '#cb7b66',
    shoes: '#7c5241', accent: '#c86e5c', bag: 'satchel', bagColor: '#c86e5c', expression: 'smile', prop: 'flower',
    portraitArms: 'hip'
  },
  man: {
    hairStyle: 'short', hair: '#715c4d', hat: 'none', skin: '#f3caa6', eye: '#685545',
    outfit: 'sweater', outfitColor: '#709f88', trimColor: '#fcf1de', lower: 'pants', bottomColor: '#8b6d54',
    shoes: '#5e473a', accent: '#d4a45f', bag: 'satchel', bagColor: '#9c7554', expression: 'calm', mustache: true,
    scarf: true, build: 'adult', portraitArms: 'standard'
  }
} satisfies Record<string, ChibiLook>;

export type ChibiLookKey = keyof typeof CHIBI_LOOKS;

const LOOK_ALIASES: Record<string, ChibiLookKey> = {
  rocketgrunt: 'rocket',
  'mom-johto': 'mom'
};

export function resolveChibiLook(key: string): ChibiLook {
  const normalized = key.replace(/^(hero_|npc_|trainer_)/, '');
  const resolved = (LOOK_ALIASES[normalized] ?? normalized) as ChibiLookKey;
  return CHIBI_LOOKS[resolved] ?? CHIBI_LOOKS.red;
}

const drawEmblem = (ctx: C, emblem: Emblem, x: number, y: number, size: number, color: string, detail = INK): void => {
  if (emblem === 'none') return;
  ctx.save();
  ctx.translate(x, y);
  if (emblem === 'star') {
    path(ctx, () => {
      for (let index = 0; index < 10; index += 1) {
        const angle = -Math.PI / 2 + (Math.PI * index) / 5;
        const radius = index % 2 === 0 ? size : size * 0.48;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    });
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = detail;
    ctx.lineWidth = size * 0.18;
    ctx.stroke();
  } else if (emblem === 'leaf') {
    path(ctx, () => {
      ctx.moveTo(-size * 0.8, size * 0.58);
      ctx.quadraticCurveTo(-size * 0.95, -size * 0.48, size * 0.86, -size * 0.62);
      ctx.quadraticCurveTo(size * 0.52, size * 0.62, -size * 0.8, size * 0.58);
      ctx.closePath();
    });
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = detail;
    ctx.lineWidth = size * 0.17;
    ctx.stroke();
    path(ctx, () => {
      ctx.moveTo(-size * 0.62, size * 0.42);
      ctx.lineTo(size * 0.48, -size * 0.34);
    });
    ctx.strokeStyle = detail;
    ctx.lineWidth = size * 0.14;
    ctx.stroke();
  } else if (emblem === 'chevron') {
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.28;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-size * 0.65, -size * 0.45);
      ctx.lineTo(0, size * 0.1);
      ctx.lineTo(size * 0.65, -size * 0.45);
    });
    ctx.stroke();
  } else {
    ellipse(ctx, 0, 0, size, size);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = detail;
    ctx.lineWidth = size * 0.2;
    ctx.stroke();
    ctx.strokeStyle = WARM_WHITE;
    ctx.lineWidth = size * 0.2;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-size * 0.28, size * 0.46);
      ctx.lineTo(-size * 0.28, -size * 0.45);
      ctx.quadraticCurveTo(size * 0.48, -size * 0.45, size * 0.48, -size * 0.08);
      ctx.quadraticCurveTo(size * 0.48, size * 0.26, -size * 0.2, size * 0.2);
      ctx.moveTo(size * 0.06, size * 0.04);
      ctx.lineTo(size * 0.5, size * 0.48);
    });
    ctx.stroke();
  }
  ctx.restore();
};

const drawHairBack = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  const fill = gradient(ctx, -32, -42, 34, 36, look.hair);
  if (look.hairStyle === 'bob') {
    paint(ctx, () => {
      ctx.moveTo(0, -40);
      ctx.bezierCurveTo(27, -41, 43, -23, 42, 2);
      ctx.bezierCurveTo(42, 23, 30, 35, 11, 36);
      ctx.quadraticCurveTo(0, 38, -11, 36);
      ctx.bezierCurveTo(-30, 35, -42, 23, -42, 2);
      ctx.bezierCurveTo(-43, -23, -27, -41, 0, -40);
      ctx.closePath();
    }, fill);
  } else {
    paint(ctx, () => {
      ctx.moveTo(0, -39);
      ctx.bezierCurveTo(25, -39, 39, -24, 39, -2);
      ctx.quadraticCurveTo(38, 11, 27, 16);
      ctx.quadraticCurveTo(10, 19, 0, 17);
      ctx.quadraticCurveTo(-10, 19, -27, 16);
      ctx.quadraticCurveTo(-38, 11, -39, -2);
      ctx.bezierCurveTo(-39, -24, -25, -39, 0, -39);
      ctx.closePath();
    }, fill);
  }
  if (look.hairStyle === 'spiky') {
    const spikes: readonly [number, number, number, number, number, number][] = [
      [-30, -24, -44, -36, -29, -34],
      [-12, -34, -16, -49, 0, -37],
      [13, -34, 23, -49, 24, -31],
      [29, -20, 45, -28, 35, -12],
      [-34, -8, -45, -3, -36, 6],
      [35, -5, 45, 2, 36, 10]
    ];
    for (const [x0, y0, x1, y1, x2, y2] of spikes) {
      paint(ctx, () => {
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x1, y1 - 5, x2, y2);
        ctx.quadraticCurveTo((x0 + x2) / 2 + 4, (y0 + y2) / 2, x0, y0);
        ctx.closePath();
      }, fill);
    }
  }
  if (look.hairStyle === 'ponytail') {
    const tail = view === 'back'
      ? () => {
          ctx.moveTo(-8, -22);
          ctx.bezierCurveTo(13, -25, 20, -7, 14, 15);
          ctx.bezierCurveTo(11, 31, 2, 40, -1, 36);
          ctx.bezierCurveTo(-12, 28, -18, 10, -12, -4);
          ctx.closePath();
        }
      : () => {
          ctx.moveTo(24, -21);
          ctx.bezierCurveTo(38, -30, 53, -17, 49, 0);
          ctx.bezierCurveTo(46, 17, 35, 29, 25, 27);
          ctx.bezierCurveTo(16, 24, 20, 10, 25, 0);
          ctx.bezierCurveTo(17, -8, 16, -16, 24, -21);
          ctx.closePath();
        };
    paint(ctx, tail, fill);
  }
  if (look.hairStyle === 'bun') {
    const bunX = view === 'front' ? 8 : 0;
    paint(ctx, () => ellipse(ctx, bunX, -37, 14.5, 13.5, -0.12), fill);
    ctx.save();
    ctx.strokeStyle = alpha(light(look.hair, 0.55), 0.75);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.arc(bunX, -37, 7.2, -2.55, -0.7);
      ctx.stroke();
    });
    ctx.restore();
  }
  if (look.hairStyle !== 'bob' && look.hairStyle !== 'bun') {
    ctx.save();
    ctx.strokeStyle = alpha(light(look.hair, 0.58), 0.72);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-24, -27);
      ctx.quadraticCurveTo(-8, -36, 9, -34);
    });
    ctx.stroke();
    ctx.restore();
  }
};

const traceFringe = (ctx: C, style: HairStyle): void => {
  if (style === 'spiky') {
    ctx.moveTo(-37, -7);
    ctx.quadraticCurveTo(-39, -20, -32, -29);
    ctx.lineTo(-39, -37);
    ctx.lineTo(-23, -35);
    ctx.lineTo(-22, -47);
    ctx.lineTo(-8, -38);
    ctx.lineTo(0, -50);
    ctx.lineTo(9, -38);
    ctx.lineTo(23, -47);
    ctx.lineTo(24, -34);
    ctx.lineTo(40, -36);
    ctx.lineTo(32, -27);
    ctx.quadraticCurveTo(40, -18, 37, -7);
    ctx.quadraticCurveTo(33, -12, 29, -18);
    ctx.quadraticCurveTo(25, -8, 19, -8);
    ctx.quadraticCurveTo(16, -17, 9, -18);
    ctx.quadraticCurveTo(6, -10, 0, -8);
    ctx.quadraticCurveTo(-4, -17, -11, -18);
    ctx.quadraticCurveTo(-16, -9, -22, -8);
    ctx.quadraticCurveTo(-27, -16, -31, -18);
    ctx.quadraticCurveTo(-33, -11, -37, -7);
    ctx.closePath();
    return;
  }
  if (style === 'bun') {
    ctx.moveTo(0, -39);
    ctx.bezierCurveTo(-23, -40, -39, -24, -38, -4);
    ctx.quadraticCurveTo(-34, -17, -19, -19);
    ctx.quadraticCurveTo(-8, -17, 0, -25);
    ctx.quadraticCurveTo(8, -17, 19, -19);
    ctx.quadraticCurveTo(34, -17, 38, -4);
    ctx.bezierCurveTo(39, -24, 23, -40, 0, -39);
    ctx.closePath();
    return;
  }
  if (style === 'swept') {
    ctx.moveTo(-38, -5);
    ctx.bezierCurveTo(-42, -30, -20, -44, 2, -40);
    ctx.bezierCurveTo(22, -37, 40, -24, 38, -4);
    ctx.quadraticCurveTo(31, -11, 24, -17);
    ctx.bezierCurveTo(14, -9, -4, -10, -13, -20);
    ctx.quadraticCurveTo(-20, -11, -28, -9);
    ctx.quadraticCurveTo(-32, -12, -38, -5);
    ctx.closePath();
    return;
  }
  if (style === 'ponytail') {
    ctx.moveTo(-37, -6);
    ctx.quadraticCurveTo(-41, -23, -29, -34);
    ctx.quadraticCurveTo(-7, -44, 23, -35);
    ctx.quadraticCurveTo(39, -26, 37, -6);
    ctx.quadraticCurveTo(31, -12, 24, -17);
    ctx.bezierCurveTo(11, -8, -6, -10, -18, -21);
    ctx.quadraticCurveTo(-22, -12, -29, -10);
    ctx.quadraticCurveTo(-33, -11, -37, -6);
    ctx.closePath();
    return;
  }
  ctx.moveTo(-37, -6);
  ctx.quadraticCurveTo(-40, -25, -25, -34);
  ctx.quadraticCurveTo(-10, -41, 2, -38);
  ctx.quadraticCurveTo(22, -40, 34, -25);
  ctx.quadraticCurveTo(40, -16, 37, -6);
  ctx.quadraticCurveTo(32, -11, 29, -18);
  ctx.quadraticCurveTo(25, -8, 20, -8);
  ctx.quadraticCurveTo(17, -16, 10, -18);
  ctx.quadraticCurveTo(6, -10, 0, -8);
  ctx.quadraticCurveTo(-4, -15, -11, -18);
  ctx.quadraticCurveTo(-16, -9, -22, -8);
  ctx.quadraticCurveTo(-27, -16, -31, -18);
  ctx.quadraticCurveTo(-33, -11, -37, -6);
  ctx.closePath();
};

const drawHairFront = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  const fill = gradient(ctx, -28, -45, 30, 10, look.hair);
  paint(ctx, () => traceFringe(ctx, look.hairStyle), fill);
  if (look.hairStyle === 'bob' || look.sideLocks) {
    for (const side of [-1, 1] as const) {
      const length = look.hairStyle === 'bob' ? 28 : 19;
      paint(ctx, () => {
        ctx.moveTo(side * 31, -13);
        ctx.quadraticCurveTo(side * 40, -1, side * 37, length);
        ctx.quadraticCurveTo(side * 33, length + 5, side * 28, length - 4);
        ctx.quadraticCurveTo(side * 31, 7, side * 26, -5);
        ctx.closePath();
      }, fill);
    }
  }
  ctx.save();
  ctx.strokeStyle = alpha(light(look.hair, 0.62), 0.78);
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  path(ctx, () => {
    if (look.hairStyle === 'spiky') {
      ctx.moveTo(-19, -34);
      ctx.quadraticCurveTo(-10, -40, -3, -38);
    } else if (look.hairStyle === 'swept') {
      ctx.moveTo(-24, -29);
      ctx.quadraticCurveTo(-5, -37, 17, -27);
    } else if (look.hairStyle === 'bun') {
      ctx.moveTo(-21, -27);
      ctx.quadraticCurveTo(-11, -34, -3, -36);
    } else {
      ctx.moveTo(-23, -26);
      ctx.quadraticCurveTo(-10, -34, 6, -31);
    }
  });
  ctx.stroke();
  if (look.hairStyle === 'ponytail' || look.hairStyle === 'short') {
    ctx.strokeStyle = alpha(dark(look.hair, 0.18), 0.52);
    ctx.lineWidth = 1.4;
    path(ctx, () => {
      ctx.moveTo(-2, -38);
      ctx.quadraticCurveTo(7, -27, 9, -19);
      ctx.moveTo(-14, -37);
      ctx.quadraticCurveTo(-18, -28, -20, -18);
    });
    ctx.stroke();
  }
  ctx.restore();
};

const drawHat = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  if (look.hat === 'none') return;
  const color = look.hatColor ?? look.accent;
  const band = look.hatBand ?? WARM_WHITE;
  const fill = gradient(ctx, -28, -50, 30, 0, color);
  const sideShift = view === 'side' ? -4 : 0;

  if (look.hat === 'cap') {
    paint(ctx, () => {
      ctx.moveTo(-35 + sideShift, -14);
      ctx.bezierCurveTo(-36 + sideShift, -34, -19 + sideShift, -49, sideShift, -49);
      ctx.bezierCurveTo(20 + sideShift, -49, 37 + sideShift, -34, 35 + sideShift, -14);
      ctx.quadraticCurveTo(sideShift, -9, -35 + sideShift, -14);
      ctx.closePath();
    }, fill);
    ctx.save();
    ctx.strokeStyle = alpha(light(color, 0.66), 0.68);
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-21 + sideShift, -35);
      ctx.quadraticCurveTo(-4 + sideShift, -44, 16 + sideShift, -37);
    });
    ctx.stroke();
    ctx.strokeStyle = alpha(dark(color, 0.35), 0.48);
    ctx.lineWidth = 1.35;
    path(ctx, () => {
      ctx.moveTo(sideShift, -47);
      ctx.quadraticCurveTo(sideShift - 4, -31, sideShift - 2, -15);
      ctx.moveTo(-20 + sideShift, -23);
      ctx.quadraticCurveTo(sideShift - 3, -17, 18 + sideShift, -22);
    });
    ctx.stroke();
    ctx.restore();
    if (view === 'front') {
      paint(ctx, () => {
        ctx.moveTo(-35, -16);
        ctx.bezierCurveTo(-24, -5, 24, -5, 35, -16);
        ctx.quadraticCurveTo(24, -23, 0, -23);
        ctx.quadraticCurveTo(-24, -23, -35, -16);
        ctx.closePath();
      }, gradient(ctx, -32, -23, 32, -5, dark(color, 0.14)));
      ctx.save();
      ctx.strokeStyle = alpha(light(band, 0.2), 0.62);
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      path(ctx, () => {
        ctx.moveTo(-23, -17);
        ctx.quadraticCurveTo(0, -11, 23, -17);
      });
      ctx.stroke();
      ctx.restore();
    } else if (view === 'back') {
      paint(ctx, () => {
        ctx.moveTo(-15, -16);
        ctx.quadraticCurveTo(0, -4, 15, -16);
        ctx.quadraticCurveTo(0, -11, -15, -16);
        ctx.closePath();
      }, alpha('#3a2c2e', 0.42), INK, 1.7);
      paint(ctx, () => roundedRect(ctx, -10, -12, 20, 5.2, 2.6), band, INK, 1.6);
    } else {
      paint(ctx, () => {
        ctx.moveTo(-34, -17);
        ctx.bezierCurveTo(-51, -17, -52, -7, -35, -7);
        ctx.lineTo(14, -10);
        ctx.quadraticCurveTo(22, -17, 14, -21);
        ctx.closePath();
      }, gradient(ctx, -45, -22, 16, -7, dark(color, 0.06)));
      ctx.save();
      ctx.strokeStyle = alpha(light(band, 0.2), 0.58);
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      path(ctx, () => {
        ctx.moveTo(-36, -12);
        ctx.quadraticCurveTo(-18, -15, 4, -14);
      });
      ctx.stroke();
      ctx.restore();
    }
    const emblemColor = look.emblem === 'rocket' ? look.accent : light(band, 0.38);
    drawEmblem(ctx, look.emblem ?? 'none', view === 'side' ? -9 : 0, -31, 7.6, emblemColor, look.emblem === 'rocket' ? '#fff4df' : dark(color, 0.35));
  } else if (look.hat === 'bandana') {
    paint(ctx, () => {
      ctx.moveTo(-38, -10);
      ctx.bezierCurveTo(-39, -31, -21, -43, 0, -43);
      ctx.bezierCurveTo(22, -43, 39, -31, 38, -10);
      ctx.quadraticCurveTo(20, -17, 0, -16);
      ctx.quadraticCurveTo(-20, -17, -38, -10);
      ctx.closePath();
    }, fill);
    ctx.save();
    ctx.fillStyle = alpha(band, 0.88);
    for (const [dotX, dotY, radius] of [[-24, -25, 1.8], [-9, -33, 2.2], [8, -31, 1.7], [23, -23, 2.0]] as const) {
      ellipse(ctx, dotX + sideShift * 0.35, dotY, radius, radius);
      ctx.fill();
    }
    ctx.strokeStyle = alpha(light(color, 0.62), 0.72);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-25, -31);
      ctx.quadraticCurveTo(-6, -39, 15, -34);
    });
    ctx.stroke();
    ctx.restore();
    const knotX = view === 'back' ? 0 : 31 + sideShift * 0.2;
    const knotY = view === 'back' ? -15 : -19;
    paint(ctx, () => ellipse(ctx, knotX, knotY, 6.2, 5.8), gradient(ctx, knotX - 5, knotY - 5, knotX + 5, knotY + 5, dark(color, 0.04)), INK, 1.8);
    paint(ctx, () => {
      ctx.moveTo(knotX, knotY);
      ctx.quadraticCurveTo(knotX + 11, knotY + 1, knotX + 15, knotY + 16);
      ctx.quadraticCurveTo(knotX + 6, knotY + 12, knotX - 1, knotY + 4);
      ctx.closePath();
    }, fill, INK, 1.8);
    paint(ctx, () => {
      ctx.moveTo(knotX - 1, knotY + 2);
      ctx.quadraticCurveTo(knotX + 1, knotY + 14, knotX + 5, knotY + 22);
      ctx.quadraticCurveTo(knotX - 3, knotY + 17, knotX - 6, knotY + 5);
      ctx.closePath();
    }, fill, INK, 1.8);
  } else if (look.hat === 'beanie') {
    paint(ctx, () => {
      ctx.moveTo(-37, -15);
      ctx.bezierCurveTo(-39, -36, -21, -49, 0, -49);
      ctx.bezierCurveTo(22, -49, 39, -36, 37, -15);
      ctx.quadraticCurveTo(0, -6, -37, -15);
      ctx.closePath();
    }, fill);
    ctx.save();
    ctx.strokeStyle = alpha(dark(color, 0.25), 0.4);
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    for (const ribX of [-21, -9, 4, 17] as const) {
      path(ctx, () => {
        ctx.moveTo(ribX + sideShift * 0.2, -41);
        ctx.quadraticCurveTo(ribX - 2 + sideShift * 0.5, -29, ribX + sideShift * 0.5, -19);
      });
      ctx.stroke();
    }
    ctx.restore();
    paint(ctx, () => {
      ctx.moveTo(-38, -21);
      ctx.quadraticCurveTo(0, -11, 38, -21);
      ctx.lineTo(37, -12);
      ctx.quadraticCurveTo(0, -3, -37, -12);
      ctx.closePath();
    }, gradient(ctx, -32, -20, 32, -5, band), INK, 2);
    ctx.save();
    ctx.strokeStyle = alpha(WARM_WHITE, 0.42);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-28, -16);
      ctx.quadraticCurveTo(0, -8, 28, -16);
    });
    ctx.stroke();
    ctx.restore();
  } else if (look.hat === 'straw') {
    paint(ctx, () => ellipse(ctx, sideShift, -14, 47, 11.5, -0.03), gradient(ctx, -42, -25, 43, -4, light(color, 0.12)));
    ctx.save();
    ctx.strokeStyle = alpha(dark(color, 0.34), 0.55);
    ctx.lineWidth = 1.5;
    path(ctx, () => ellipse(ctx, sideShift, -14, 35, 6.4, -0.03));
    ctx.stroke();
    ctx.strokeStyle = alpha(light(color, 0.75), 0.68);
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (const grain of [-29, -14, 3, 19, 33] as const) {
      path(ctx, () => {
        ctx.moveTo(grain + sideShift, -12);
        ctx.lineTo(grain + 3 + sideShift, -16);
      });
      ctx.stroke();
    }
    ctx.restore();
    paint(ctx, () => {
      ctx.moveTo(-25 + sideShift, -16);
      ctx.bezierCurveTo(-26 + sideShift, -34, -13 + sideShift, -46, sideShift, -46);
      ctx.bezierCurveTo(14 + sideShift, -46, 27 + sideShift, -34, 25 + sideShift, -16);
      ctx.quadraticCurveTo(sideShift, -11, -25 + sideShift, -16);
      ctx.closePath();
    }, fill);
    paint(ctx, () => {
      ctx.moveTo(-25 + sideShift, -22);
      ctx.quadraticCurveTo(sideShift, -16, 25 + sideShift, -22);
      ctx.lineTo(24 + sideShift, -16);
      ctx.quadraticCurveTo(sideShift, -10, -24 + sideShift, -16);
      ctx.closePath();
    }, gradient(ctx, -22, -22, 23, -10, band), INK, 1.8);
    ctx.save();
    ctx.strokeStyle = alpha(light(color, 0.68), 0.65);
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-15 + sideShift, -36);
      ctx.quadraticCurveTo(-4 + sideShift, -42, 8 + sideShift, -38);
    });
    ctx.stroke();
    ctx.restore();
  } else if (look.hat === 'nurseCap') {
    ctx.save();
    ctx.translate(sideShift * 0.4, 0);
    ctx.rotate(-0.06);
    paint(ctx, () => {
      ctx.moveTo(-23, -31);
      ctx.quadraticCurveTo(-21, -46, -1, -47);
      ctx.quadraticCurveTo(18, -47, 24, -33);
      ctx.quadraticCurveTo(2, -27, -23, -31);
      ctx.closePath();
    }, gradient(ctx, -19, -46, 20, -28, color));
    paint(ctx, () => {
      ctx.moveTo(-23, -32);
      ctx.quadraticCurveTo(1, -27, 24, -34);
      ctx.lineTo(22, -28);
      ctx.quadraticCurveTo(1, -21, -21, -26);
      ctx.closePath();
    }, band, INK, 1.7);
    ctx.fillStyle = look.accent;
    roundedRect(ctx, -1.9, -43.4, 3.8, 11, 1.5);
    ctx.fill();
    roundedRect(ctx, -5.4, -39.8, 10.8, 3.8, 1.5);
    ctx.fill();
    ctx.strokeStyle = alpha(WARM_WHITE, 0.82);
    ctx.lineWidth = 1.2;
    path(ctx, () => {
      ctx.moveTo(-13, -39);
      ctx.quadraticCurveTo(-5, -44, 6, -42);
    });
    ctx.stroke();
    ctx.restore();
  }
};

const drawOpenEye = (ctx: C, x: number, y: number, rx: number, ry: number, color: string, outer: -1 | 1): void => {
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = INK;
  ctx.fill();
  const iris = ctx.createLinearGradient(x, y - ry, x, y + ry);
  iris.addColorStop(0, dark(color, 0.46));
  iris.addColorStop(0.52, color);
  iris.addColorStop(1, light(color, 0.34));
  ellipse(ctx, x, y + ry * 0.08, rx * 0.78, ry * 0.84);
  ctx.fillStyle = iris;
  ctx.fill();
  ellipse(ctx, x, y + ry * 0.13, rx * 0.4, ry * 0.56);
  ctx.fillStyle = mix(dark(color, 0.35), '#261b24', 0.52);
  ctx.fill();
  ellipse(ctx, x - rx * 0.3, y - ry * 0.3, rx * 0.34, ry * 0.3, -0.22);
  ctx.fillStyle = '#fffdf5';
  ctx.fill();
  ellipse(ctx, x + rx * 0.3, y + ry * 0.32, rx * 0.16, ry * 0.16);
  ctx.fillStyle = alpha(WARM_WHITE, 0.9);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  path(ctx, () => {
    ctx.moveTo(x + outer * rx * 0.88, y - ry * 0.36);
    ctx.lineTo(x + outer * (rx + 2.2), y - ry * 0.64);
  });
  ctx.stroke();
  ctx.restore();
};

const drawFace = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  const skinFill = gradient(ctx, -29, -34, 31, 37, look.skin);
  const side = view === 'side';

  if (side) {
    paint(ctx, () => ellipse(ctx, 30, 3, 6.4, 9.4, 0.08), skinFill, INK, 1.9);
    ctx.save();
    ctx.strokeStyle = alpha(look.skin, 0.75);
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(31, -1);
      ctx.quadraticCurveTo(27, 3, 31, 7);
    });
    ctx.stroke();
    ctx.restore();
  }

  paint(ctx, () => {
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(21, -36, 37, -23, 38, -3);
    ctx.bezierCurveTo(39, 12, 32, 25, 20, 32);
    ctx.bezierCurveTo(13, 37, 5, 38, 0, 38);
    ctx.bezierCurveTo(-5, 38, -13, 37, -20, 32);
    ctx.bezierCurveTo(-32, 25, -39, 12, -38, -3);
    ctx.bezierCurveTo(-37, -23, -21, -36, 0, -36);
    ctx.closePath();
  }, skinFill, INK, 2.2);

  ctx.save();
  ctx.fillStyle = alpha(light(look.skin, 0.55), 0.46);
  ellipse(ctx, -18, -18, 13, 9, -0.45);
  ctx.fill();
  ctx.restore();

  const narrow = look.expression === 'narrow';
  const eyes: readonly [number, number, number, number, -1 | 1][] = side
    ? [[-18, 3, 6.4, 8.8, -1], [1.5, 3.6, 4.1, 6.8, 1]]
    : [[-16.5, 3, 6.7, 9.3, -1], [16.5, 3, 6.7, 9.3, 1]];

  if (narrow) {
    for (const [eyeX, eyeY, eyeRx] of eyes) {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      path(ctx, () => {
        ctx.moveTo(eyeX - eyeRx, eyeY + 2);
        ctx.quadraticCurveTo(eyeX, eyeY - 6, eyeX + eyeRx, eyeY + 2);
      });
      ctx.stroke();
      ctx.restore();
    }
  } else {
    const eyeRy = look.expression === 'calm' ? 8.2 : look.expression === 'stern' ? 8.6 : 9.3;
    for (const [eyeX, eyeY, eyeRx, defaultRy, outer] of eyes) {
      drawOpenEye(ctx, eyeX, eyeY, side && outer === 1 ? eyeRx * 0.86 : eyeRx, side && outer === 1 ? defaultRy * 0.86 : eyeRy, look.eye, outer);
    }
  }

  ctx.save();
  ctx.strokeStyle = dark(look.hair, 0.2);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  if (look.expression === 'stern') {
    path(ctx, () => {
      if (side) {
        ctx.moveTo(-24, -8);
        ctx.lineTo(-12, -4.8);
        ctx.moveTo(-4, -5.5);
        ctx.lineTo(6, -8);
      } else {
        ctx.moveTo(-24, -8.2);
        ctx.lineTo(-11, -4.8);
        ctx.moveTo(24, -8.2);
        ctx.lineTo(11, -4.8);
      }
    });
  } else if (look.expression === 'narrow') {
    path(ctx, () => {
      if (side) {
        ctx.moveTo(-24, -8);
        ctx.quadraticCurveTo(-18, -11, -11, -8);
        ctx.moveTo(-4, -8);
        ctx.quadraticCurveTo(1, -10, 6, -8);
      } else {
        ctx.moveTo(-24, -8);
        ctx.quadraticCurveTo(-17, -11, -11, -8);
        ctx.moveTo(24, -8);
        ctx.quadraticCurveTo(17, -11, 11, -8);
      }
    });
  } else {
    path(ctx, () => {
      if (side) {
        ctx.moveTo(-24, -8);
        ctx.quadraticCurveTo(-18, -10, -12, -8);
        ctx.moveTo(-4, -8);
        ctx.quadraticCurveTo(1, -9.5, 6, -8);
      } else {
        ctx.moveTo(-23, -8);
        ctx.quadraticCurveTo(-17, -10.5, -11, -8);
        ctx.moveTo(23, -8);
        ctx.quadraticCurveTo(17, -10.5, 11, -8);
      }
    });
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = alpha('#f28f8f', 0.42);
  if (side) {
    ellipse(ctx, -27, 13, 7.4, 4.2);
    ctx.fill();
  } else {
    ellipse(ctx, -25.5, 13, 7.6, 4.3);
    ctx.fill();
    ellipse(ctx, 25.5, 13, 7.6, 4.3);
    ctx.fill();
  }
  ctx.restore();

  if (look.freckles) {
    ctx.save();
    ctx.fillStyle = alpha(dark(look.skin, 0.24), 0.68);
    const freckleSets = side ? [[-26, 9], [-29, 14]] : [[-25, 9], [-28, 14], [25, 9], [28, 14]];
    for (const [dotX, dotY] of freckleSets) {
      ellipse(ctx, dotX, dotY, 1.15, 1.15);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = alpha(dark(look.skin, 0.36), 0.75);
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  path(ctx, () => {
    const noseX = side ? -36 : 0;
    ctx.moveTo(noseX, 9);
    ctx.quadraticCurveTo(noseX - 2.2, 12, noseX + 0.5, 12.6);
  });
  ctx.stroke();
  ctx.restore();

  if (look.mustache) {
    ctx.save();
    ctx.strokeStyle = dark(look.hair, 0.14);
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    path(ctx, () => {
      const center = side ? -10 : 0;
      ctx.moveTo(center, 15.5);
      ctx.quadraticCurveTo(center - 4.5, 12.6, center - 8, 15.2);
      ctx.moveTo(center, 15.5);
      ctx.quadraticCurveTo(center + 4.5, 12.6, center + 8, 15.2);
    });
    ctx.stroke();
    ctx.restore();
  }

  const mouthX = side ? -10 : 0;
  if (look.expression === 'grin') {
    paint(ctx, () => {
      ctx.moveTo(mouthX - 5.8, 17.5);
      ctx.quadraticCurveTo(mouthX, 16, mouthX + 5.8, 17.5);
      ctx.quadraticCurveTo(mouthX + 4.3, 25.5, mouthX, 25.5);
      ctx.quadraticCurveTo(mouthX - 4.3, 25.5, mouthX - 5.8, 17.5);
      ctx.closePath();
    }, '#8f4249', INK, 1.65);
    ctx.save();
    ctx.fillStyle = '#f19296';
    ellipse(ctx, mouthX, 23.2, 2.7, 1.7);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.strokeStyle = '#7c4541';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    path(ctx, () => {
      if (look.expression === 'smile') {
        ctx.moveTo(mouthX - 4.4, 19);
        ctx.quadraticCurveTo(mouthX, 23, mouthX + 4.4, 19);
      } else if (look.expression === 'stern') {
        ctx.moveTo(mouthX - 4.2, 21);
        ctx.quadraticCurveTo(mouthX, 19.2, mouthX + 4.2, 21);
      } else if (look.expression === 'narrow') {
        ctx.moveTo(mouthX - 4.5, 20);
        ctx.quadraticCurveTo(mouthX + 1.5, 23, mouthX + 5, 19);
      } else {
        ctx.moveTo(mouthX - 4, 19.6);
        ctx.quadraticCurveTo(mouthX, 22, mouthX + 4, 19.6);
      }
    });
    ctx.stroke();
    ctx.restore();
  }

  if (look.glasses) {
    ctx.save();
    ctx.fillStyle = alpha(WARM_WHITE, 0.16);
    ctx.strokeStyle = '#625047';
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    if (side) {
      roundedRect(ctx, -27, -5, 19, 17, 8);
      ctx.fill();
      ctx.stroke();
      path(ctx, () => {
        ctx.moveTo(-8, 2);
        ctx.quadraticCurveTo(8, -1, 31, 1);
      });
      ctx.stroke();
    } else {
      roundedRect(ctx, -26.5, -5.2, 20, 17, 8.2);
      ctx.fill();
      ctx.stroke();
      roundedRect(ctx, 6.5, -5.2, 20, 17, 8.2);
      ctx.fill();
      ctx.stroke();
      path(ctx, () => {
        ctx.moveTo(-6.5, 1.2);
        ctx.quadraticCurveTo(0, -1.2, 6.5, 1.2);
      });
      ctx.stroke();
    }
    ctx.restore();
  }
};

const drawFlower = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  const x = view === 'side' ? 27 : -27;
  const y = view === 'back' ? -23 : -20;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.22);
  for (let index = 0; index < 5; index += 1) {
    const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2;
    paint(ctx, () => ellipse(ctx, Math.cos(angle) * 6.1, Math.sin(angle) * 6.1, 4.6, 3.6, angle), gradient(ctx, -7, -7, 7, 7, '#fff8e9'), INK, 1.45);
  }
  paint(ctx, () => ellipse(ctx, 0, 0, 3.4, 3.4), look.accent, INK, 1.35);
  ctx.fillStyle = alpha(WARM_WHITE, 0.7);
  ellipse(ctx, -1, -1, 1.05, 1.05);
  ctx.fill();
  ctx.restore();
};

const drawPencil = (ctx: C, view: ChibiView): void => {
  ctx.save();
  ctx.translate(view === 'side' ? 29 : 31, -8);
  ctx.rotate(0.52);
  paint(ctx, () => roundedRect(ctx, -2.5, -14, 5, 19, 1.8), gradient(ctx, -3, -14, 3, 5, '#e8b74d'), INK, 1.55);
  paint(ctx, () => {
    ctx.moveTo(-2.5, -14);
    ctx.lineTo(0, -20);
    ctx.lineTo(2.5, -14);
    ctx.closePath();
  }, '#f4d8a2', INK, 1.45);
  paint(ctx, () => roundedRect(ctx, -2.5, 4, 5, 3.8, 1.5), '#df8b86', INK, 1.35);
  ctx.restore();
};

const drawHead = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  const headX = view === 'side' ? 2 : 0;
  const headY = -103;
  ctx.save();
  ctx.translate(headX, headY);

  if (view === 'back') {
    const skinFill = gradient(ctx, -35, -8, 35, 12, look.skin);
    for (const side of [-1, 1] as const) {
      paint(ctx, () => ellipse(ctx, side * 37, 3, 6.2, 9.2, side * 0.08), skinFill, INK, 1.85);
    }
    drawHairBack(ctx, look, view);
  } else {
    drawHairBack(ctx, look, view);
    const skinFill = gradient(ctx, -35, -8, 35, 12, look.skin);
    if (view === 'front') {
      for (const side of [-1, 1] as const) {
        paint(ctx, () => ellipse(ctx, side * 38.2, 3, 6.2, 9.4, side * 0.08), skinFill, INK, 1.85);
        ctx.save();
        ctx.strokeStyle = alpha(dark(look.skin, 0.25), 0.5);
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        path(ctx, () => {
          ctx.moveTo(side * 38.5, -1);
          ctx.quadraticCurveTo(side * 35, 3, side * 38.5, 7);
        });
        ctx.stroke();
        ctx.restore();
      }
    }
    drawFace(ctx, look, view);
    drawHairFront(ctx, look, view);
  }

  drawHat(ctx, look, view);
  if (look.prop === 'flower') drawFlower(ctx, look, view);
  if (look.prop === 'pencil') drawPencil(ctx, view);
  ctx.restore();
};

const drawSingleLeg = (ctx: C, look: ChibiLook, x: number, lift: number, far = false): void => {
  const footY = -4.4 - lift;
  const skinFill = gradient(ctx, x - 7, -23, x + 10, footY + 5, far ? dark(look.skin, 0.08) : look.skin);
  const pantsFill = gradient(ctx, x - 7, -27, x + 9, footY, far ? dark(look.bottomColor, 0.12) : look.bottomColor);
  if (look.lower === 'pants') {
    capsule(ctx, () => {
      ctx.moveTo(x, -27);
      ctx.lineTo(x, footY - 2);
    }, 11.5, pantsFill, INK, 1.9);
  } else if (look.lower === 'shorts') {
    capsule(ctx, () => {
      ctx.moveTo(x, -27);
      ctx.lineTo(x, -14.5 - lift);
    }, 11.7, pantsFill, INK, 1.9);
    capsule(ctx, () => {
      ctx.moveTo(x, -16 - lift);
      ctx.lineTo(x, footY - 2.5);
    }, 9.2, skinFill, INK, 1.8);
    ctx.save();
    ctx.strokeStyle = dark(look.bottomColor, 0.3);
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(x - 5.2, -14.8 - lift);
      ctx.lineTo(x + 5.2, -14.8 - lift);
    });
    ctx.stroke();
    ctx.restore();
  } else {
    capsule(ctx, () => {
      ctx.moveTo(x, -24);
      ctx.lineTo(x, footY - 2.5);
    }, 9.6, skinFill, INK, 1.8);
  }
  const shoeFill = gradient(ctx, x - 10, footY - 7, x + 11, footY + 7, far ? dark(look.shoes, 0.13) : look.shoes);
  paint(ctx, () => ellipse(ctx, x, footY, 11.2, 7.2, 0.02), shoeFill, INK, 2.0);
  ctx.save();
  ctx.strokeStyle = alpha(dark(look.shoes, 0.38), 0.66);
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  path(ctx, () => {
    ctx.moveTo(x - 7.6, footY + 3.5);
    ctx.quadraticCurveTo(x, footY + 5.8, x + 7.6, footY + 3.5);
  });
  ctx.stroke();
  ctx.fillStyle = alpha(light(look.shoes, 0.55), 0.42);
  ellipse(ctx, x - 3.2, footY - 2.4, 3.8, 1.9, -0.2);
  ctx.fill();
  ctx.restore();
};

const drawLegs = (ctx: C, look: ChibiLook, view: ChibiView, motion: -1 | 0 | 1): void => {
  if (view === 'side') {
    const nearX = motion === 1 ? -11 : motion === -1 ? 2 : -5;
    const farX = motion === 1 ? 7 : motion === -1 ? -8 : 5;
    const nearLift = motion === -1 ? 3.8 : 0;
    const farLift = motion === 1 ? 3.8 : 0;
    drawSingleLeg(ctx, look, farX + 1.6, farLift, true);
    drawSingleLeg(ctx, look, nearX - 1.6, nearLift, false);
    return;
  }
  const leftLift = motion === -1 ? 3.8 : 0;
  const rightLift = motion === 1 ? 3.8 : 0;
  drawSingleLeg(ctx, look, -11.8, leftLift);
  drawSingleLeg(ctx, look, 11.8, rightLift);
};

const drawSkirt = (ctx: C, look: ChibiLook): void => {
  if (look.lower !== 'skirt') return;
  const fill = gradient(ctx, -24, -34, 25, -16, look.bottomColor);
  paint(ctx, () => {
    ctx.moveTo(-17, -34);
    ctx.quadraticCurveTo(-22, -24, -25, -18);
    ctx.quadraticCurveTo(0, -14, 25, -18);
    ctx.quadraticCurveTo(22, -24, 17, -34);
    ctx.closePath();
  }, fill);
  ctx.save();
  ctx.strokeStyle = alpha(light(look.bottomColor, 0.48), 0.72);
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  path(ctx, () => {
    ctx.moveTo(-15, -18.2);
    ctx.quadraticCurveTo(0, -15.4, 15, -18.2);
    ctx.moveTo(-6, -29);
    ctx.quadraticCurveTo(-10, -23, -11, -18);
    ctx.moveTo(6, -29);
    ctx.quadraticCurveTo(10, -23, 11, -18);
  });
  ctx.stroke();
  ctx.restore();
};

const traceTorso = (ctx: C, half: number, hemHalf: number, hemY: number): void => {
  ctx.moveTo(-16, -68);
  ctx.quadraticCurveTo(-half, -66, -half + 0.5, -55);
  ctx.lineTo(-half + 1, -31);
  ctx.lineTo(-hemHalf, hemY + 5);
  ctx.quadraticCurveTo(-hemHalf, hemY, -hemHalf + 6, hemY);
  ctx.lineTo(hemHalf - 6, hemY);
  ctx.quadraticCurveTo(hemHalf, hemY, hemHalf, hemY + 5);
  ctx.lineTo(half - 1, -31);
  ctx.lineTo(half - 0.5, -55);
  ctx.quadraticCurveTo(half, -66, 16, -68);
  ctx.closePath();
};

const drawTorso = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  const broad = look.build === 'broad';
  const half = broad ? 25 : look.build === 'adult' ? 23 : 22;
  const hemHalf = look.outfit === 'dress' ? half + 4 : look.outfit === 'labcoat' ? half + 1 : half - 0.5;
  const hemY = look.outfit === 'dress' ? -16 : look.outfit === 'labcoat' ? -19 : -23;
  const overalls = look.outfit === 'overalls';
  const baseColor = overalls ? look.trimColor : look.outfitColor;
  const baseFill = gradient(ctx, -half, -63, half + 5, hemY, baseColor);

  paint(ctx, () => traceTorso(ctx, half, hemHalf, hemY), baseFill);
  ctx.save();
  path(ctx, () => traceTorso(ctx, half, hemHalf, hemY));
  ctx.clip();
  ctx.fillStyle = alpha(light(baseColor, 0.62), 0.26);
  ellipse(ctx, -half * 0.35, -49, 8, 18, -0.22);
  ctx.fill();
  ctx.fillStyle = alpha(dark(baseColor, 0.35), 0.18);
  ellipse(ctx, half * 0.72, -34, 9, 22, -0.12);
  ctx.fill();
  ctx.restore();

  if (view === 'back') {
    if (overalls) {
      ctx.save();
      ctx.strokeStyle = look.outfitColor;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      path(ctx, () => {
        ctx.moveTo(-12, -64);
        ctx.lineTo(12, -35);
        ctx.moveTo(12, -64);
        ctx.lineTo(-12, -35);
      });
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      path(ctx, () => {
        ctx.moveTo(-14.5, -65);
        ctx.lineTo(9.5, -35);
        ctx.moveTo(14.5, -65);
        ctx.lineTo(-9.5, -35);
      });
      ctx.stroke();
      ctx.restore();
      paint(ctx, () => roundedRect(ctx, -18, -36, 36, 8, 3), gradient(ctx, -18, -36, 18, -28, look.outfitColor), INK, 1.7);
    } else if (look.outfit === 'uniform') {
      paint(ctx, () => roundedRect(ctx, -half + 2, -34, half * 2 - 4, 6, 2), dark(look.outfitColor, 0.26), INK, 1.55);
    } else {
      ctx.save();
      ctx.strokeStyle = alpha(dark(look.outfitColor, 0.33), 0.55);
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      path(ctx, () => {
        ctx.moveTo(-half + 5, -57);
        ctx.quadraticCurveTo(0, -53, half - 5, -57);
        ctx.moveTo(0, -55);
        ctx.lineTo(0, hemY + 2);
      });
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  const frontX = view === 'side' ? -4 : 0;
  if (look.outfit === 'tee') {
    paint(ctx, () => {
      ctx.moveTo(frontX - 9, -68);
      ctx.quadraticCurveTo(frontX, -60, frontX + 9, -68);
      ctx.quadraticCurveTo(frontX, -63, frontX - 9, -68);
      ctx.closePath();
    }, look.trimColor, INK, 1.65);
    ctx.save();
    ctx.strokeStyle = alpha(light(look.outfitColor, 0.52), 0.6);
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(frontX - half + 5, -45);
      ctx.quadraticCurveTo(frontX, -42, frontX + half - 5, -45);
      ctx.moveTo(-hemHalf + 6, hemY - 3);
      ctx.quadraticCurveTo(0, hemY, hemHalf - 6, hemY - 3);
    });
    ctx.stroke();
    ctx.restore();
  } else if (look.outfit === 'jacket') {
    paint(ctx, () => {
      ctx.moveTo(frontX - 8, -67);
      ctx.lineTo(frontX + 8, -67);
      ctx.quadraticCurveTo(frontX + 7, -50, frontX + 2, -44);
      ctx.lineTo(frontX + 3, hemY + 1);
      ctx.lineTo(frontX - 3, hemY + 1);
      ctx.lineTo(frontX - 2, -44);
      ctx.quadraticCurveTo(frontX - 7, -50, frontX - 8, -67);
      ctx.closePath();
    }, gradient(ctx, frontX - 7, -64, frontX + 7, hemY, look.trimColor), INK, 1.7);
    for (const side of [-1, 1] as const) {
      paint(ctx, () => {
        const edge = frontX + side * 19;
        ctx.moveTo(edge, -66);
        ctx.lineTo(frontX + side * 7, -64);
        ctx.lineTo(frontX + side * 4, -50);
        ctx.lineTo(frontX + side * 12, -49);
        ctx.closePath();
      }, gradient(ctx, -20, -66, 20, -48, dark(look.outfitColor, 0.08)), INK, 1.65);
    }
    ctx.save();
    ctx.strokeStyle = alpha(light(look.outfitColor, 0.48), 0.62);
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(frontX + 1.3, -48);
      ctx.lineTo(frontX + 1.3, hemY + 1);
      ctx.moveTo(frontX - half + 5, -34);
      ctx.quadraticCurveTo(frontX - half + 8, -29, frontX - half + 12, -29);
      ctx.moveTo(frontX + half - 5, -34);
      ctx.quadraticCurveTo(frontX + half - 8, -29, frontX + half - 12, -29);
    });
    ctx.stroke();
    ctx.restore();
  } else if (look.outfit === 'vest') {
    paint(ctx, () => {
      ctx.moveTo(frontX - 11, -67);
      ctx.quadraticCurveTo(frontX, -50, frontX + 11, -67);
      ctx.lineTo(frontX + 9, -57);
      ctx.quadraticCurveTo(frontX, -43, frontX - 9, -57);
      ctx.closePath();
    }, gradient(ctx, frontX - 9, -65, frontX + 9, -45, look.trimColor), INK, 1.7);
    for (const buttonY of [-34, -26] as const) {
      paint(ctx, () => ellipse(ctx, frontX, buttonY, 2.2, 2.2), light(look.accent, 0.34), INK, 1.15);
    }
  } else if (look.outfit === 'cardigan') {
    paint(ctx, () => roundedRect(ctx, frontX - 8.5, -64, 17, -hemY - 6, 5), gradient(ctx, frontX - 8, -62, frontX + 8, hemY, look.trimColor), INK, 1.65);
    for (const buttonY of [-51, -41, -31] as const) {
      paint(ctx, () => ellipse(ctx, frontX + 7.5, buttonY, 2.1, 2.1), look.accent, INK, 1.15);
    }
    ctx.save();
    ctx.strokeStyle = alpha(light(look.outfitColor, 0.56), 0.62);
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(frontX - half + 5, -48);
      ctx.quadraticCurveTo(frontX - half + 9, -42, frontX - half + 13, -42);
      ctx.moveTo(frontX + half - 5, -48);
      ctx.quadraticCurveTo(frontX + half - 9, -42, frontX + half - 13, -42);
    });
    ctx.stroke();
    ctx.restore();
  } else if (look.outfit === 'labcoat') {
    paint(ctx, () => {
      ctx.moveTo(frontX - 10, -67);
      ctx.lineTo(frontX + 10, -67);
      ctx.lineTo(frontX + 6, -37);
      ctx.lineTo(frontX - 6, -37);
      ctx.closePath();
    }, gradient(ctx, frontX - 9, -64, frontX + 9, -37, look.trimColor), INK, 1.75);
    for (const side of [-1, 1] as const) {
      paint(ctx, () => {
        ctx.moveTo(frontX + side * 17, -66);
        ctx.lineTo(frontX + side * 7, -64);
        ctx.lineTo(frontX + side * 5, -48);
        ctx.lineTo(frontX + side * 13, -47);
        ctx.quadraticCurveTo(frontX + side * 12, -58, frontX + side * 17, -66);
        ctx.closePath();
      }, gradient(ctx, -20, -66, 20, -46, look.outfitColor), INK, 1.65);
    }
    ctx.save();
    ctx.strokeStyle = alpha(dark(look.outfitColor, 0.28), 0.6);
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(frontX, -37);
      ctx.lineTo(frontX, hemY + 1);
      ctx.moveTo(frontX - 16, -40);
      ctx.lineTo(frontX - 8, -43);
      ctx.lineTo(frontX - 8, -33);
      ctx.lineTo(frontX - 16, -30);
      ctx.stroke();
    });
    ctx.stroke();
    ctx.restore();
    for (const buttonY of [-32, -24] as const) {
      paint(ctx, () => ellipse(ctx, frontX, buttonY, 2.1, 2.1), look.accent, INK, 1.15);
    }
  } else if (look.outfit === 'uniform') {
    paint(ctx, () => roundedRect(ctx, -half + 2, -35, half * 2 - 4, 6, 2), dark(look.outfitColor, 0.25), INK, 1.6);
    paint(ctx, () => roundedRect(ctx, frontX - 2.1, -34.4, 4.2, 4.8, 1.2), look.accent, INK, 1.1);
    ctx.save();
    ctx.strokeStyle = alpha(light(look.outfitColor, 0.45), 0.6);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(frontX, -63);
      ctx.lineTo(frontX, -35);
      ctx.moveTo(frontX - 9, -66);
      ctx.lineTo(frontX, -54);
      ctx.lineTo(frontX + 9, -66);
    });
    ctx.stroke();
    ctx.restore();
    drawEmblem(ctx, 'rocket', frontX - 10, -50, 7.2, look.accent, INK);
  } else if (look.outfit === 'overalls') {
    const bibFill = gradient(ctx, frontX - 12, -55, frontX + 12, -27, look.outfitColor);
    paint(ctx, () => {
      ctx.moveTo(frontX - 12, -56);
      ctx.lineTo(frontX + 12, -56);
      ctx.lineTo(frontX + 13, -30);
      ctx.quadraticCurveTo(frontX, -26, frontX - 13, -30);
      ctx.closePath();
    }, bibFill, INK, 1.8);
    for (const side of [-1, 1] as const) {
      capsule(ctx, () => {
        ctx.moveTo(frontX + side * 11, -56);
        ctx.lineTo(frontX + side * 11, -66);
      }, 5.2, gradient(ctx, -16, -67, 16, -54, look.outfitColor), INK, 1.55);
      paint(ctx, () => ellipse(ctx, frontX + side * 11, -55, 2.2, 2.2), light(look.accent, 0.32), INK, 1.1);
    }
    paint(ctx, () => roundedRect(ctx, frontX - 7.5, -48, 15, 12, 3.5), alpha(light(look.outfitColor, 0.22), 0.72), INK, 1.4);
    ctx.save();
    ctx.strokeStyle = alpha(light(look.outfitColor, 0.58), 0.65);
    ctx.lineWidth = 1.35;
    ctx.setLineDash([2.4, 2.2]);
    path(ctx, () => {
      ctx.moveTo(frontX - 5.5, -44);
      ctx.lineTo(frontX + 5.5, -44);
    });
    ctx.stroke();
    ctx.restore();
  } else if (look.outfit === 'sweater') {
    paint(ctx, () => roundedRect(ctx, frontX - 11, -67, 22, 7, 3.2), dark(look.outfitColor, 0.12), INK, 1.7);
    ctx.save();
    ctx.strokeStyle = alpha(light(look.outfitColor, 0.58), 0.68);
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(frontX - half + 5, hemY - 4);
      ctx.quadraticCurveTo(frontX, hemY - 1, frontX + half - 5, hemY - 4);
      ctx.moveTo(frontX - 5, -58);
      ctx.quadraticCurveTo(frontX - 8, -43, frontX - 5, -28);
      ctx.moveTo(frontX + 5, -58);
      ctx.quadraticCurveTo(frontX + 8, -43, frontX + 5, -28);
    });
    ctx.stroke();
    ctx.restore();
  } else if (look.outfit === 'dress') {
    paint(ctx, () => {
      ctx.moveTo(frontX - 9, -67);
      ctx.quadraticCurveTo(frontX, -56, frontX + 9, -67);
      ctx.lineTo(frontX + 6, -58);
      ctx.quadraticCurveTo(frontX, -51, frontX - 6, -58);
      ctx.closePath();
    }, look.accent, INK, 1.65);
    paint(ctx, () => roundedRect(ctx, frontX - 12, -42, 24, 8, 3), look.accent, INK, 1.55);
    paint(ctx, () => ellipse(ctx, frontX, -38, 4.2, 4.2), light(look.accent, 0.54), INK, 1.3);
    ctx.save();
    ctx.strokeStyle = alpha(light(look.outfitColor, 0.5), 0.68);
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(frontX - 15, -20);
      ctx.quadraticCurveTo(frontX, -17, frontX + 15, -20);
    });
    ctx.stroke();
    ctx.restore();
  }
};

interface ArmOptions {
  far?: boolean;
  hand?: boolean;
  palm?: boolean;
  rotation?: number;
}

const sleeveColorFor = (look: ChibiLook): string => {
  if (look.outfit === 'vest' || look.outfit === 'overalls') return look.trimColor;
  return look.outfitColor;
};

const drawHand = (
  ctx: C,
  look: ChibiLook,
  x: number,
  y: number,
  far = false,
  palm = false,
  rotation = 0
): void => {
  const skin = far ? dark(look.skin, 0.1) : look.skin;
  const fill = gradient(ctx, x - 7, y - 8, x + 7, y + 8, skin);
  paint(ctx, () => ellipse(ctx, x, y, palm ? 6.2 : 6.5, palm ? 7.4 : 6.0, rotation), fill, INK, 1.85);
  ctx.save();
  ctx.fillStyle = alpha(WARM_WHITE, 0.34);
  ellipse(ctx, x - 2.1, y - 2.3, 2.1, 1.45, -0.35);
  ctx.fill();
  if (palm) {
    ctx.strokeStyle = alpha(dark(look.skin, 0.34), 0.58);
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(x - 2.2, y + 1.2);
      ctx.quadraticCurveTo(x, y - 0.4, x + 2.2, y + 1.2);
    });
    ctx.stroke();
  }
  ctx.restore();
};

const drawArm = (
  ctx: C,
  look: ChibiLook,
  shoulder: readonly [number, number],
  elbow: readonly [number, number],
  wrist: readonly [number, number],
  options: ArmOptions = {}
): void => {
  const [sx, sy] = shoulder;
  const [ex, ey] = elbow;
  const [wx, wy] = wrist;
  const far = options.far ?? false;
  const shortSleeve = look.outfit === 'tee';
  const sleeveBase = far ? dark(sleeveColorFor(look), 0.13) : sleeveColorFor(look);
  const skinBase = far ? dark(look.skin, 0.1) : look.skin;
  const sleeveFill = gradient(ctx, sx - 12, sy - 8, wx + 12, wy + 12, sleeveBase);
  if (shortSleeve) {
    capsule(ctx, () => {
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + ex) / 2 + 1.8, (sy + ey) / 2, ex, ey);
    }, 8.8, sleeveFill, INK, 1.85);
    capsule(ctx, () => {
      ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo((ex + wx) / 2 + 1.2, (ey + wy) / 2, wx, wy);
    }, 7.7, gradient(ctx, ex - 8, ey - 8, wx + 8, wy + 8, skinBase), INK, 1.75);
  } else {
    capsule(ctx, () => {
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + ex) / 2 + 1.5, (sy + ey) / 2, ex, ey);
      ctx.quadraticCurveTo((ex + wx) / 2 + 1.2, (ey + wy) / 2, wx, wy);
    }, 8.6, sleeveFill, INK, 1.9);
    if (look.outfit === 'dress' || look.outfit === 'cardigan') {
      const cuffFill = look.outfit === 'dress' ? look.accent : look.trimColor;
      capsule(ctx, () => {
        ctx.moveTo(wx - 0.8, wy - 0.8);
        ctx.lineTo(wx, wy);
      }, 8.9, cuffFill, INK, 1.55);
    }
  }
  if (options.hand !== false) {
    drawHand(ctx, look, wx, wy, far, options.palm, options.rotation ?? 0);
  }
};

const drawBackpack = (ctx: C, look: ChibiLook, view: ChibiView, overTorso: boolean): void => {
  if (look.bag !== 'backpack') return;
  const base = look.bagColor ?? look.accent;
  if (view === 'back' && overTorso) {
    const x = -1.5;
    const bodyFill = gradient(ctx, x - 23, -68, x + 23, -25, base);
    paint(ctx, () => roundedRect(ctx, x - 23, -66, 46, 40, 13), bodyFill, INK, 2.05);
    paint(ctx, () => {
      ctx.moveTo(x - 21, -56);
      ctx.quadraticCurveTo(x, -61, x + 21, -56);
      ctx.lineTo(x + 20, -48);
      ctx.quadraticCurveTo(x, -52, x - 20, -48);
      ctx.closePath();
    }, gradient(ctx, x - 20, -58, x + 20, -46, light(base, 0.14)), INK, 1.7);
    paint(ctx, () => roundedRect(ctx, x - 12, -43, 24, 12, 4), gradient(ctx, x - 12, -43, x + 12, -31, dark(base, 0.08)), INK, 1.65);
    ctx.save();
    ctx.strokeStyle = alpha(light(base, 0.52), 0.68);
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(x - 8, -39.5);
      ctx.lineTo(x + 8, -39.5);
      ctx.moveTo(x - 8, -35.5);
      ctx.lineTo(x + 4, -35.5);
    });
    ctx.stroke();
    ctx.restore();
    drawEmblem(ctx, look.emblem && look.emblem !== 'none' ? look.emblem : 'star', x, -58, 5.4, look.trimColor, INK);
    paint(ctx, () => roundedRect(ctx, x - 16, -70, 5.5, 12, 2.5), dark(base, 0.16), INK, 1.6);
    paint(ctx, () => roundedRect(ctx, x + 10.5, -70, 5.5, 12, 2.5), dark(base, 0.16), INK, 1.6);
    return;
  }
  if (!overTorso) {
    const x = view === 'side' ? 22 : 0;
    const y = view === 'side' ? -50 : -51;
    const width = view === 'side' ? 24 : 52;
    paint(ctx, () => roundedRect(ctx, x - width / 2, y - 17, width, 36, 12), gradient(ctx, x - width / 2, y - 17, x + width / 2, y + 19, base), INK, 1.95);
    if (view === 'front') {
      paint(ctx, () => roundedRect(ctx, -20, -66, 40, 8, 4), dark(base, 0.08), INK, 1.55);
    }
    return;
  }
  const strapFill = gradient(ctx, -22, -64, 22, -29, dark(base, 0.04));
  if (view === 'side') {
    capsule(ctx, () => {
      ctx.moveTo(-5, -64);
      ctx.quadraticCurveTo(-9, -49, -5, -33);
    }, 5.1, strapFill, INK, 1.55);
  } else {
    capsule(ctx, () => {
      ctx.moveTo(-14, -64);
      ctx.quadraticCurveTo(-17, -48, -15, -31);
    }, 5.1, strapFill, INK, 1.55);
    capsule(ctx, () => {
      ctx.moveTo(14, -64);
      ctx.quadraticCurveTo(17, -48, 15, -31);
    }, 5.1, strapFill, INK, 1.55);
  }
};

const drawSatchel = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  if (look.bag !== 'satchel') return;
  const base = look.bagColor ?? look.accent;
  const strapX = view === 'side' ? 5 : -15;
  const hipX = view === 'side' ? 23 : 26;
  const strapFill = gradient(ctx, -18, -64, 28, -28, dark(base, 0.02));
  capsule(ctx, () => {
    ctx.moveTo(strapX, -64);
    ctx.quadraticCurveTo(view === 'side' ? 14 : 1, -48, hipX - 5, -33);
  }, 4.8, strapFill, INK, 1.55);
  ctx.save();
  ctx.translate(hipX, -28.5);
  ctx.rotate(view === 'side' ? 0.08 : 0.03);
  paint(ctx, () => roundedRect(ctx, -10.5, -10.5, 21, 22, 6.5), gradient(ctx, -11, -11, 11, 12, base), INK, 1.95);
  paint(ctx, () => {
    ctx.moveTo(-9.1, -3.2);
    ctx.quadraticCurveTo(-3, 1.4, 4.5, -0.8);
    ctx.quadraticCurveTo(8.4, -2.1, 9.2, -5.2);
    ctx.lineTo(9.2, -8.4);
    ctx.quadraticCurveTo(0, -11.4, -9.1, -8.4);
    ctx.closePath();
  }, gradient(ctx, -9, -10, 9, 1, light(base, 0.16)), INK, 1.55);
  paint(ctx, () => ellipse(ctx, 0.6, -1.3, 2.35, 2.35), light(look.accent, 0.44), INK, 1.2);
  ctx.fillStyle = alpha(WARM_WHITE, 0.38);
  ellipse(ctx, -4.8, -6.4, 2.7, 1.25, -0.25);
  ctx.fill();
  ctx.restore();
};

const drawApron = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  if (!look.apron || view === 'back') return;
  const frontX = view === 'side' ? -6 : 0;
  const width = view === 'side' ? 21 : 30;
  ctx.save();
  ctx.strokeStyle = alpha(look.trimColor, 0.72);
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  path(ctx, () => {
    ctx.moveTo(frontX - width * 0.32, -61);
    ctx.lineTo(frontX - width * 0.38, -39);
    ctx.moveTo(frontX + width * 0.32, -61);
    ctx.lineTo(frontX + width * 0.38, -39);
  });
  ctx.stroke();
  ctx.restore();
  const apronFill = gradient(ctx, frontX - width / 2, -43, frontX + width / 2, -16, look.trimColor);
  paint(ctx, () => {
    ctx.moveTo(frontX - width * 0.38, -42);
    ctx.quadraticCurveTo(frontX - width * 0.53, -31, frontX - width * 0.56, -20);
    ctx.quadraticCurveTo(frontX, -15.5, frontX + width * 0.56, -20);
    ctx.quadraticCurveTo(frontX + width * 0.53, -31, frontX + width * 0.38, -42);
    ctx.closePath();
  }, apronFill, INK, 1.75);
  paint(ctx, () => roundedRect(ctx, frontX - 7.5, -34, 15, 10, 3.5), alpha(look.accent, 0.16), alpha(look.accent, 0.76), 1.25);
  ctx.save();
  ctx.strokeStyle = alpha(look.accent, 0.74);
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  path(ctx, () => {
    ctx.moveTo(frontX - width * 0.45, -21.2);
    ctx.quadraticCurveTo(frontX, -18.1, frontX + width * 0.45, -21.2);
  });
  ctx.stroke();
  ctx.restore();
  paint(ctx, () => {
    ctx.moveTo(frontX - 4.4, -28.4);
    ctx.lineTo(frontX, -24.8);
    ctx.lineTo(frontX + 4.4, -28.4);
  }, 'transparent', look.accent, 1.75);
};

const drawScarf = (ctx: C, look: ChibiLook, view: ChibiView): void => {
  if (!look.scarf) return;
  const fill = gradient(ctx, -20, -68, 20, -40, look.accent);
  const tailX = view === 'side' ? 14 : view === 'back' ? -12 : -11;
  const swing = view === 'side' ? 15 : -11;
  paint(ctx, () => {
    ctx.moveTo(tailX - 5.4, -63);
    ctx.quadraticCurveTo(tailX + swing * 0.55, -57, tailX + swing, -46);
    ctx.lineTo(tailX + swing - 7.2, -43.5);
    ctx.quadraticCurveTo(tailX + swing * 0.45 - 3, -53, tailX - 9, -60.2);
    ctx.closePath();
  }, fill, INK, 1.75);
  paint(ctx, () => {
    ctx.moveTo(tailX - 2.5, -63);
    ctx.quadraticCurveTo(tailX + swing * 0.32 + 1, -56, tailX + swing * 0.62 + 2.5, -43);
    ctx.lineTo(tailX + swing * 0.62 - 3, -42.5);
    ctx.quadraticCurveTo(tailX + swing * 0.3 - 3.5, -54, tailX - 6.1, -60.4);
    ctx.closePath();
  }, gradient(ctx, tailX - 8, -62, tailX + swing + 6, -42, light(look.accent, 0.14)), INK, 1.65);
  const band = look.accent;
  paint(ctx, () => roundedRect(ctx, -20, -69, 40, 10.5, 5.2), gradient(ctx, -20, -69, 20, -58, band), INK, 1.9);
  ctx.save();
  ctx.strokeStyle = alpha(WARM_WHITE, 0.34);
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  path(ctx, () => {
    ctx.moveTo(-15, -65.6);
    ctx.quadraticCurveTo(-2, -62.6, 14, -65.5);
  });
  ctx.stroke();
  ctx.restore();
};

const drawClipboard = (
  ctx: C,
  look: ChibiLook,
  x: number,
  y: number,
  scale = 1,
  rotation = -0.08
): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  paint(ctx, () => roundedRect(ctx, -15, -19, 30, 38, 4), gradient(ctx, -15, -19, 15, 19, '#bd8755'), INK, 1.9);
  paint(ctx, () => roundedRect(ctx, -11.5, -13.5, 23, 27, 1.8), gradient(ctx, -11, -13, 11, 13, WARM_WHITE), INK, 1.3);
  paint(ctx, () => roundedRect(ctx, -7.2, -22.2, 14.4, 7.2, 2.6), gradient(ctx, -7, -22, 7, -15, '#decfae'), INK, 1.6);
  paint(ctx, () => ellipse(ctx, 0, -18.8, 2.2, 1.55), '#8d765e', INK, 1.05);
  ctx.save();
  ctx.strokeStyle = alpha('#806d5e', 0.55);
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  path(ctx, () => {
    ctx.moveTo(-7.5, -9.4);
    ctx.lineTo(6.8, -9.4);
    ctx.moveTo(-7.5, -4.8);
    ctx.lineTo(3.2, -4.8);
    ctx.moveTo(-7.5, 4.4);
    ctx.lineTo(2.4, 4.4);
    ctx.moveTo(-7.5, 8.2);
    ctx.lineTo(0.2, 8.2);
  });
  ctx.stroke();
  ctx.strokeStyle = look.accent;
  ctx.lineWidth = 1.75;
  path(ctx, () => {
    ctx.moveTo(-7, 0.2);
    ctx.lineTo(-4, 3);
    ctx.lineTo(1.6, -2.1);
  });
  ctx.stroke();
  ctx.restore();
  drawEmblem(ctx, look.emblem && look.emblem !== 'none' ? look.emblem : 'star', 7.4, 8, 3.1, look.accent, INK);
  ctx.restore();
};

const drawCup = (
  ctx: C,
  look: ChibiLook,
  x: number,
  y: number,
  scale = 1,
  rotation = 0,
  steam = true
): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(6.2, 0.3, 5.1, -Math.PI * 0.56, Math.PI * 0.56);
  ctx.stroke();
  ctx.strokeStyle = light(look.accent, 0.42);
  ctx.lineWidth = 3.3;
  ctx.stroke();
  ctx.restore();
  paint(ctx, () => {
    ctx.moveTo(-7.3, -8);
    ctx.lineTo(6.6, -8);
    ctx.quadraticCurveTo(6.9, 4.4, 4.6, 7.2);
    ctx.quadraticCurveTo(0, 9.2, -4.6, 7.2);
    ctx.quadraticCurveTo(-7, 4.2, -7.3, -8);
    ctx.closePath();
  }, gradient(ctx, -7, -8, 7, 8, WARM_WHITE), INK, 1.85);
  paint(ctx, () => ellipse(ctx, -0.3, -7.7, 7.1, 2.65), '#8b5b48', INK, 1.55);
  ctx.save();
  ctx.fillStyle = '#a56e55';
  ellipse(ctx, -0.3, -7.5, 5.1, 1.45);
  ctx.fill();
  ctx.fillStyle = alpha(WARM_WHITE, 0.34);
  ellipse(ctx, -2.8, -0.8, 1.8, 4.6, -0.15);
  ctx.fill();
  ctx.restore();
  paint(ctx, () => roundedRect(ctx, -7, -1.2, 13.5, 4.1, 1.8), look.accent, INK, 1.1);
  paint(ctx, () => ellipse(ctx, -0.3, 3, 1.7, 1.55), light(look.accent, 0.62), INK, 0.9);
  if (steam) {
    ctx.save();
    ctx.strokeStyle = alpha(WARM_WHITE, 0.72);
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-3.2, -12.2);
      ctx.bezierCurveTo(-5.8, -15.4, -0.7, -16.2, -3.1, -20);
      ctx.moveTo(2.7, -12.6);
      ctx.bezierCurveTo(0.6, -15.6, 5.1, -17, 2.8, -20.6);
    });
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
};

interface NetSpec {
  handX: number;
  handY: number;
  hoopX: number;
  hoopY: number;
  rx: number;
  ry: number;
  rotation?: number;
  handleWidth?: number;
}

const drawNet = (ctx: C, look: ChibiLook, spec: NetSpec): void => {
  const rotation = spec.rotation ?? -0.12;
  const handleWidth = spec.handleWidth ?? 4.1;
  const rimZ = Math.sin(rotation) * spec.ry;
  const rimY = Math.cos(rotation) * spec.ry;
  const bottomX = spec.hoopX - rimZ;
  const bottomY = spec.hoopY + rimY;
  const woodFill = gradient(ctx, spec.handX - 4, spec.handY, bottomX + 4, bottomY, '#bd8958');
  capsule(ctx, () => {
    ctx.moveTo(spec.handX, spec.handY + 3.4);
    ctx.lineTo(bottomX, bottomY - 0.8);
  }, handleWidth, woodFill, INK, 1.65);
  const bagFill = ctx.createRadialGradient(spec.hoopX - spec.rx * 0.2, spec.hoopY - spec.ry * 0.25, 2, spec.hoopX, spec.hoopY, Math.max(spec.rx, spec.ry));
  bagFill.addColorStop(0, alpha(WARM_WHITE, 0.55));
  bagFill.addColorStop(0.65, alpha(light(look.accent, 0.48), 0.3));
  bagFill.addColorStop(1, alpha(look.accent, 0.14));
  paint(ctx, () => ellipse(ctx, spec.hoopX, spec.hoopY, spec.rx, spec.ry, rotation), bagFill, INK, 1.65);
  ctx.save();
  ellipse(ctx, spec.hoopX, spec.hoopY, spec.rx, spec.ry, rotation);
  ctx.clip();
  ctx.strokeStyle = alpha(WARM_WHITE, 0.68);
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  const meshCount = spec.rx > 15 ? 5 : 3;
  for (let index = 1; index <= meshCount; index += 1) {
    const u = (index / (meshCount + 1)) * 2 - 1;
    const curve = Math.cos(u * Math.PI * 0.5) * spec.rx;
    path(ctx, () => {
      ctx.moveTo(spec.hoopX + u * spec.rx, spec.hoopY - spec.ry);
      ctx.quadraticCurveTo(spec.hoopX + u * curve - u * 1.2, spec.hoopY, spec.hoopX + u * spec.rx, spec.hoopY + spec.ry);
    });
    ctx.stroke();
  }
  path(ctx, () => {
    ctx.moveTo(spec.hoopX - spec.rx, spec.hoopY);
    ctx.quadraticCurveTo(spec.hoopX, spec.hoopY - spec.ry * 0.24, spec.hoopX + spec.rx, spec.hoopY);
    ctx.moveTo(spec.hoopX - spec.rx, spec.hoopY + spec.ry * 0.08);
    ctx.quadraticCurveTo(spec.hoopX, spec.hoopY + spec.ry * 0.3, spec.hoopX + spec.rx, spec.hoopY + spec.ry * 0.08);
  });
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, spec.hoopX, spec.hoopY, spec.rx, spec.ry, rotation);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.6;
  ctx.stroke();
  ellipse(ctx, spec.hoopX, spec.hoopY, spec.rx, spec.ry, rotation);
  ctx.strokeStyle = look.accent;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = alpha(WARM_WHITE, 0.7);
  ctx.lineWidth = 1.35;
  ctx.lineCap = 'round';
  path(ctx, () => {
    ctx.moveTo(spec.hoopX - spec.rx * 0.72, spec.hoopY - spec.ry * 0.46);
    ctx.quadraticCurveTo(spec.hoopX - spec.rx * 0.38, spec.hoopY - spec.ry * 0.78, spec.hoopX + spec.rx * 0.08, spec.hoopY - spec.ry * 0.86);
  });
  ctx.stroke();
  ctx.restore();
};

const drawPortraitArms = (ctx: C, look: ChibiLook): void => {
  const pose = look.portraitArms ?? 'standard';
  const relaxedLeft: [readonly [number, number], readonly [number, number], readonly [number, number]] = [
    [-21, -59], [-30, -47], [-27, -34]
  ];
  const relaxedRight: [readonly [number, number], readonly [number, number], readonly [number, number]] = [
    [21, -59], [30, -47], [27, -34]
  ];

  if (pose === 'net') {
    drawNet(ctx, look, {
      handX: 48, handY: -41, hoopX: 61, hoopY: -125,
      rx: 19, ry: 16, rotation: -0.15, handleWidth: 4.3
    });
    drawArm(ctx, look, relaxedLeft[0], relaxedLeft[1], relaxedLeft[2]);
    drawArm(ctx, look, [21, -59], [38, -53], [48, -42], { rotation: 0.35 });
    return;
  }

  if (pose === 'clipboard') {
    drawArm(ctx, look, [-21, -59], [-33, -48], [-24, -39], { hand: false });
    drawArm(ctx, look, [21, -59], [28, -48], [8, -39], { hand: false });
    drawClipboard(ctx, look, -9.5, -43, 1, -0.07);
    drawHand(ctx, look, -23.2, -39, false, false, -0.12);
    drawHand(ctx, look, 6.2, -39.4, false, false, 0.15);
    return;
  }

  if (pose === 'cup') {
    drawArm(ctx, look, relaxedLeft[0], relaxedLeft[1], relaxedLeft[2]);
    drawArm(ctx, look, [21, -59], [35, -49], [27, -40], { hand: false });
    drawCup(ctx, look, 27.5, -45.5, 1.14, 0.03);
    drawHand(ctx, look, 24.6, -39.4, false, false, 0.22);
    return;
  }

  if (pose === 'crossed') {
    drawArm(ctx, look, [21, -59], [24, -47], [-5, -46.5], { rotation: -0.05 });
    drawArm(ctx, look, [-21, -59], [-24, -43], [5, -43.2], { rotation: 0.08 });
    return;
  }

  if (pose === 'wave') {
    drawArm(ctx, look, relaxedLeft[0], relaxedLeft[1], relaxedLeft[2]);
    drawArm(ctx, look, [21, -59], [35, -55], [41, -74], {
      palm: true, rotation: 0.18
    });
    return;
  }

  if (pose === 'hip') {
    drawArm(ctx, look, [-21, -59], [-34, -48], [-25, -35], { rotation: -0.25 });
    drawArm(ctx, look, [21, -59], [34, -48], [25, -35], { rotation: 0.25 });
    return;
  }

  if (pose === 'pocket') {
    drawArm(ctx, look, [-21, -59], [-29, -47], [-24, -34], { rotation: 0.12 });
    drawArm(ctx, look, [21, -59], [29, -47], [24, -34], { rotation: -0.12 });
    ctx.save();
    ctx.strokeStyle = alpha(dark(look.bottomColor, 0.28), 0.68);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    path(ctx, () => {
      ctx.moveTo(-27, -31);
      ctx.quadraticCurveTo(-23, -28.5, -18.5, -30);
      ctx.moveTo(27, -31);
      ctx.quadraticCurveTo(23, -28.5, 18.5, -30);
    });
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (pose === 'clasp') {
    drawArm(ctx, look, [-21, -59], [-27, -47], [-4.5, -36.5], { hand: false });
    drawArm(ctx, look, [21, -59], [27, -47], [4.5, -36.5], { hand: false });
    drawHand(ctx, look, -3.2, -36.2, false, false, -0.2);
    drawHand(ctx, look, 3.2, -36.2, false, false, 0.2);
    return;
  }

  drawArm(ctx, look, relaxedLeft[0], relaxedLeft[1], relaxedLeft[2]);
  drawArm(ctx, look, relaxedRight[0], relaxedRight[1], relaxedRight[2]);
};

const drawMapArms = (ctx: C, look: ChibiLook, view: ChibiView, motion: -1 | 0 | 1): void => {
  const swing = motion * 2.4;
  if (view === 'side') {
    const stride = motion * 4.2;
    const farShoulder: readonly [number, number] = [7, -58];
    const farElbow: readonly [number, number] = [3 + stride * 0.28, -46];
    const farWrist: readonly [number, number] = [10 - stride * 0.58, -34];
    const nearShoulder: readonly [number, number] = [-4, -58];
    const nearElbow: readonly [number, number] = [-15 + stride * 0.12, -46];
    const nearWrist: readonly [number, number] = [-21 + stride, -33.5];

    if (look.prop === 'net') {
      drawNet(ctx, look, {
        handX: -28, handY: -36, hoopX: -46.5, hoopY: -108,
        rx: 10.5, ry: 13, rotation: 0.13, handleWidth: 3.4
      });
      drawArm(ctx, look, farShoulder, farElbow, farWrist, { far: true });
      drawArm(ctx, look, [-4, -58], [-20, -47], [-28, -36]);
      return;
    }
    if (look.prop === 'clipboard') {
      drawArm(ctx, look, farShoulder, farElbow, farWrist, { far: true });
      drawArm(ctx, look, [-4, -58], [-22, -47], [-25, -36], { hand: false });
      drawClipboard(ctx, look, -30.5, -40, 0.54, 0.07);
      drawHand(ctx, look, -17.5, -37, false, false, 0.1);
      return;
    }
    if (look.prop === 'cup') {
      drawArm(ctx, look, farShoulder, farElbow, farWrist, { far: true });
      drawArm(ctx, look, [-4, -58], [-21, -47], [-28, -37], { hand: false });
      drawCup(ctx, look, -29.2, -42, 0.72, -0.02, false);
      drawHand(ctx, look, -27, -36.5, false, false, -0.22);
      return;
    }

    drawArm(ctx, look, farShoulder, farElbow, farWrist, { far: true });
    drawArm(ctx, look, nearShoulder, nearElbow, nearWrist);
    return;
  }

  const leftElbow: readonly [number, number] = [-29, -46 + swing * 0.3];
  const leftWrist: readonly [number, number] = [-30, -33 + swing];
  const rightElbow: readonly [number, number] = [29, -46 - swing * 0.3];
  const rightWrist: readonly [number, number] = [30, -33 - swing];

  if (look.prop === 'net') {
    drawNet(ctx, look, {
      handX: 29, handY: -36, hoopX: 46.5, hoopY: -108,
      rx: 10.5, ry: 13, rotation: -0.14, handleWidth: 3.4
    });
    drawArm(ctx, look, [-21, -58], leftElbow, leftWrist);
    drawArm(ctx, look, [21, -58], [32, -47], [29, -36]);
    return;
  }
  if (look.prop === 'clipboard') {
    drawArm(ctx, look, [-21, -58], leftElbow, [-24, -36], { hand: false });
    drawArm(ctx, look, [21, -58], rightElbow, rightWrist);
    drawClipboard(ctx, look, -27.5, -40, 0.54, -0.09);
    drawHand(ctx, look, -17.5, -37, false, false, -0.14);
    return;
  }
  if (look.prop === 'cup') {
    drawArm(ctx, look, [-21, -58], leftElbow, leftWrist);
    drawArm(ctx, look, [21, -58], [32, -46], [28, -36], { hand: false });
    drawCup(ctx, look, 29.2, -41, 0.72, 0.02, false);
    drawHand(ctx, look, 27, -36.5, false, false, 0.22);
    return;
  }

  drawArm(ctx, look, [-21, -58], leftElbow, leftWrist);
  drawArm(ctx, look, [21, -58], rightElbow, rightWrist);
};

const drawChibiBase = (ctx: C, look: ChibiLook, view: ChibiView, motion: -1 | 0 | 1): void => {
  drawBackpack(ctx, look, view, false);
  drawLegs(ctx, look, view, motion);
  drawSkirt(ctx, look);
  drawTorso(ctx, look, view);
  drawApron(ctx, look, view);
  drawBackpack(ctx, look, view, true);
  drawSatchel(ctx, look, view);
  drawScarf(ctx, look, view);
};

export function drawChibiSprite(ctx: C, look: ChibiLook, view: ChibiView, pose: ChibiPose): void {
  const motion: -1 | 0 | 1 = pose === 'stepA' ? 1 : pose === 'stepB' ? -1 : 0;
  const bounce = pose === 'stepA' ? -1.5 : pose === 'stepB' ? -1.0 : 0;
  const lean = view === 'side'
    ? pose === 'stepA' ? 0.018 : pose === 'stepB' ? -0.012 : 0
    : motion * 0.008;
  ctx.save();
  ctx.translate(0, bounce);
  if (lean !== 0) ctx.rotate(lean);
  drawChibiBase(ctx, look, view, motion);
  drawMapArms(ctx, look, view, motion);
  drawHead(ctx, look, view);
  ctx.restore();
}

export function drawChibiPortrait(ctx: C, look: ChibiLook): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const glow = ctx.createRadialGradient(320, 385, 44, 320, 385, 312);
  glow.addColorStop(0, alpha(light(look.accent, 0.62), 0.26));
  glow.addColorStop(0.46, alpha(light(look.accent, 0.5), 0.14));
  glow.addColorStop(0.78, alpha(look.accent, 0.045));
  glow.addColorStop(1, alpha(look.accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 640, 800);

  sparkle(ctx, 128, 226, 14, light(look.accent, 0.72), 0.58);
  sparkle(ctx, 514, 206, 10, '#fff1c2', 0.78);
  sparkle(ctx, 94, 468, 8, '#fff7df', 0.72);
  sparkle(ctx, 552, 436, 13, light(look.accent, 0.62), 0.52);
  sparkle(ctx, 500, 602, 7, '#fff5d6', 0.72);
  sparkle(ctx, 142, 596, 6, look.accent, 0.58);
  ctx.save();
  ctx.fillStyle = alpha('#fff6df', 0.72);
  for (const [dotX, dotY, radius] of [[170, 312, 3.2], [472, 318, 2.8], [108, 382, 2.4], [535, 524, 3.1], [166, 504, 2.6]] as const) {
    ellipse(ctx, dotX, dotY, radius, radius);
    ctx.fill();
  }
  ctx.restore();

  const netPose = look.portraitArms === 'net';
  const centerX = netPose ? 298 : 320;
  ctx.save();
  ctx.translate(netPose ? 310 : 320, 706);
  ctx.scale(1, 0.2);
  const shadow = ctx.createRadialGradient(0, 0, 12, 0, 0, 158);
  shadow.addColorStop(0, alpha('#4a3530', 0.22));
  shadow.addColorStop(0.52, alpha('#4a3530', 0.12));
  shadow.addColorStop(1, alpha('#4a3530', 0));
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, 158, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(centerX, 700);
  ctx.scale(3.6, 3.6);
  drawChibiBase(ctx, look, 'front', 0);
  drawPortraitArms(ctx, look);
  drawHead(ctx, look, 'front');
  ctx.restore();
  ctx.restore();
}
