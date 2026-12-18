import type { ChibiLook, ChibiPose, ChibiView } from '../chibi-art';
import { adjustHsl, alpha, dark, light, mix, warm } from './paint';

export type QStyleId = 'letsgo' | 'crystal' | 'cafe' | 'sticker';
export type QOutlineMode = 'warm' | 'deep' | 'colored' | 'bold';
export type QShadingMode = 'gloss' | 'cel' | 'flat' | 'vivid';
export type QEyeStyle = 'toy' | 'anime' | 'bean' | 'star';
export type QHairStyle = 'smooth' | 'anime' | 'soft' | 'bold';
export type QPaletteMode = 'vivid' | 'natural' | 'pastel' | 'punch';

export interface QStyleProfile {
  id: QStyleId;
  code: 'A' | 'B' | 'C' | 'D';
  name: string;
  englishName: string;
  tagline: string;
  description: string;
  traits: string[];
  accent: string;
  paper: string;
  headRx: number;
  headRy: number;
  headY: number;
  eyeX: number;
  eyeY: number;
  eyeW: number;
  eyeH: number;
  noseY: number;
  mouthY: number;
  blushX: number;
  blushY: number;
  shoulderHalf: number;
  waistHalf: number;
  hemHalf: number;
  torsoTopY: number;
  waistY: number;
  hemY: number;
  legGap: number;
  legW: number;
  shoeW: number;
  shoeH: number;
  armW: number;
  handR: number;
  armOuter: number;
  lineWidth: number;
  outline: QOutlineMode;
  shading: QShadingMode;
  eyes: QEyeStyle;
  hair: QHairStyle;
  paletteMode: QPaletteMode;
  stickerBorder: boolean;
  portraitScale: number;
}

export interface QGeometry {
  headRx: number;
  headRy: number;
  headY: number;
  eyeX: number;
  eyeY: number;
  eyeW: number;
  eyeH: number;
  noseY: number;
  mouthY: number;
  blushX: number;
  blushY: number;
  shoulderHalf: number;
  waistHalf: number;
  hemHalf: number;
  torsoTopY: number;
  waistY: number;
  hemY: number;
  legGap: number;
  legW: number;
  shoeW: number;
  shoeH: number;
  armW: number;
  handR: number;
  armOuter: number;
}

export interface QPalette {
  hair: string;
  hairLight: string;
  hairShade: string;
  skin: string;
  skinLight: string;
  skinShade: string;
  eye: string;
  eyeLight: string;
  eyeDark: string;
  outfit: string;
  outfitLight: string;
  outfitShade: string;
  trim: string;
  trimShade: string;
  bottom: string;
  bottomShade: string;
  shoes: string;
  shoesLight: string;
  shoesShade: string;
  sole: string;
  accent: string;
  accentDark: string;
  bag: string;
  bagLight: string;
  bagShade: string;
  white: string;
  ink: string;
  blush: string;
  mouth: string;
  mouthInner: string;
  tongue: string;
}

export interface QStyleRenderer {
  profile: QStyleProfile;
  drawSprite: (ctx: CanvasRenderingContext2D, look: ChibiLook, view: ChibiView, pose: ChibiPose) => void;
  drawPortrait: (ctx: CanvasRenderingContext2D, look: ChibiLook) => void;
}

export const Q_STYLE_PROFILES: Record<QStyleId, QStyleProfile> = {
  letsgo: {
    id: 'letsgo',
    code: 'A',
    name: 'Let’s Go 手办',
    englishName: 'Glossy Figure',
    tagline: '立体手办质感 · 圆润大眼 · 糖果高光',
    description: '参考《宝可梦 Let’s Go》的手办化 Q 版：头大身圆、四肢短软，像精装软胶玩偶。大面积柔和渐变、亮面高光、糖果色大眼睛与圆润笑口，整体最萌、最立体。',
    traits: ['头身比约 1 : 1', '亮面渐变 + 大高光', '圆润大眼 + 腮红', '软胶手办质感'],
    accent: '#e8745a',
    paper: '#fbf0dc',
    headRx: 37.4,
    headRy: 34.6,
    headY: -112.8,
    eyeX: 14.6,
    eyeY: -104.8,
    eyeW: 8.9,
    eyeH: 11.7,
    noseY: -97.2,
    mouthY: -91.8,
    blushX: 24.8,
    blushY: -96.6,
    shoulderHalf: 20.6,
    waistHalf: 18.4,
    hemHalf: 22.6,
    torsoTopY: -75.6,
    waistY: -55.4,
    hemY: -39.2,
    legGap: 10,
    legW: 10.4,
    shoeW: 14.8,
    shoeH: 9.4,
    armW: 9,
    handR: 6,
    armOuter: 27.4,
    lineWidth: 2.35,
    outline: 'warm',
    shading: 'gloss',
    eyes: 'toy',
    hair: 'smooth',
    paletteMode: 'vivid',
    stickerBorder: false,
    portraitScale: 4.5
  },
  crystal: {
    id: 'crystal',
    code: 'B',
    name: '晶灿动画',
    englishName: 'Crystal Anime',
    tagline: '动画赛璐璐 · 清澈大眼 · 利落发束',
    description: '参考《晶灿钻石／明亮珍珠》与宝可梦动画的 Q 版比例：干净的深棕线稿、两段式赛璐璐阴影、清澈渐层虹膜和利落的刘海发束。角色辨识度最高，最接近正统宝可梦动画宣传图。',
    traits: ['头身比约 1 : 1.1', '赛璐璐双色阴影', '渐层虹膜 + 睫毛', '利落发束与衣褶'],
    accent: '#3f7fb8',
    paper: '#f3f4ec',
    headRx: 35.2,
    headRy: 33.2,
    headY: -114,
    eyeX: 14.2,
    eyeY: -107.2,
    eyeW: 8.3,
    eyeH: 10.8,
    noseY: -99.2,
    mouthY: -94,
    blushX: 23.5,
    blushY: -99,
    shoulderHalf: 19.4,
    waistHalf: 17.2,
    hemHalf: 21.4,
    torsoTopY: -77,
    waistY: -56,
    hemY: -40.4,
    legGap: 9.4,
    legW: 9.2,
    shoeW: 13.6,
    shoeH: 8.8,
    armW: 8.2,
    handR: 5.3,
    armOuter: 25.4,
    lineWidth: 2.15,
    outline: 'deep',
    shading: 'cel',
    eyes: 'anime',
    hair: 'anime',
    paletteMode: 'natural',
    stickerBorder: false,
    portraitScale: 4.65
  },
  cafe: {
    id: 'cafe',
    code: 'C',
    name: '咖啡馆棉花糖',
    englishName: 'Cafe Marshmallow',
    tagline: '扁平淡彩 · 豆豆眼 · 粗彩描边',
    description: '参考《Pokémon Café ReMix》《Pokémon Sleep》的绘本质感 Q 版：大头圆脸、豆豆眼、软腮红和粗圆彩色描边，配色像马卡龙一样柔和。造型最简洁治愈，在小尺寸地图上也最清晰。',
    traits: ['头身比约 1 : 0.95', '豆豆眼 + 圆腮红', '粗圆彩色描边', '马卡龙淡彩'],
    accent: '#d98b6c',
    paper: '#fdf1e2',
    headRx: 39.2,
    headRy: 36.2,
    headY: -111.8,
    eyeX: 15.4,
    eyeY: -103.6,
    eyeW: 6.4,
    eyeH: 8.4,
    noseY: -96.2,
    mouthY: -91,
    blushX: 26,
    blushY: -95.4,
    shoulderHalf: 17.8,
    waistHalf: 16.2,
    hemHalf: 19.4,
    torsoTopY: -74.6,
    waistY: -55.4,
    hemY: -39.4,
    legGap: 9.4,
    legW: 10.8,
    shoeW: 14.8,
    shoeH: 9.2,
    armW: 8.8,
    handR: 5.4,
    armOuter: 25.4,
    lineWidth: 3,
    outline: 'colored',
    shading: 'flat',
    eyes: 'bean',
    hair: 'soft',
    paletteMode: 'pastel',
    stickerBorder: false,
    portraitScale: 4.35
  },
  sticker: {
    id: 'sticker',
    code: 'D',
    name: '口袋贴纸',
    englishName: 'Pocket Sticker',
    tagline: '高饱和潮酷 · 星芒眼 · 双线贴纸',
    description: '参考《宝可梦大师 EX》《TCG Pocket》的潮酷 Q 版：高饱和撞色、粗深描边、星芒眼神与带模切白边的立牌式立绘，动感与张力最强，适合做卡片和战斗立绘。',
    traits: ['头身比约 1 : 1.05', '粗描边 + 白色模切边', '星芒高光 + 撞色', '卡片／立牌表现力'],
    accent: '#7b56c7',
    paper: '#f1ecfa',
    headRx: 36.4,
    headRy: 33.8,
    headY: -113.6,
    eyeX: 14.6,
    eyeY: -105.2,
    eyeW: 8.7,
    eyeH: 11.4,
    noseY: -98,
    mouthY: -92.8,
    blushX: 24.4,
    blushY: -97.4,
    shoulderHalf: 21,
    waistHalf: 18.4,
    hemHalf: 22.4,
    torsoTopY: -76,
    waistY: -55.4,
    hemY: -39.4,
    legGap: 10,
    legW: 9.8,
    shoeW: 14.2,
    shoeH: 9.4,
    armW: 8.6,
    handR: 5.6,
    armOuter: 27.2,
    lineWidth: 2.75,
    outline: 'bold',
    shading: 'vivid',
    eyes: 'star',
    hair: 'bold',
    paletteMode: 'punch',
    stickerBorder: true,
    portraitScale: 4.5
  }
};

export const Q_STYLE_LIST: QStyleProfile[] = [
  Q_STYLE_PROFILES.letsgo,
  Q_STYLE_PROFILES.crystal,
  Q_STYLE_PROFILES.cafe,
  Q_STYLE_PROFILES.sticker
];

export const resolveQGeometry = (look: ChibiLook, profile: QStyleProfile): QGeometry => {
  const headFactor = look.build === 'adult' ? 0.92 : 1;
  const broad = look.build === 'broad';
  const chinY = profile.headY + profile.headRy;
  const headRy = profile.headRy * headFactor;
  const headRx = profile.headRx * headFactor;
  const headY = chinY - headRy;
  const scaleFaceY = (value: number): number => headY + (value - profile.headY) * headFactor;
  return {
    headRx,
    headRy,
    headY,
    eyeX: profile.eyeX * headFactor,
    eyeY: scaleFaceY(profile.eyeY),
    eyeW: profile.eyeW * headFactor,
    eyeH: profile.eyeH * headFactor,
    noseY: scaleFaceY(profile.noseY),
    mouthY: scaleFaceY(profile.mouthY),
    blushX: profile.blushX * headFactor,
    blushY: scaleFaceY(profile.blushY),
    shoulderHalf: profile.shoulderHalf + (broad ? 2.6 : 0),
    waistHalf: profile.waistHalf + (broad ? 2.2 : 0),
    hemHalf: profile.hemHalf + (broad ? 1.8 : 0),
    torsoTopY: profile.torsoTopY,
    waistY: profile.waistY,
    hemY: profile.hemY,
    legGap: profile.legGap + (broad ? 0.8 : 0),
    legW: profile.legW + (broad ? 0.6 : 0),
    shoeW: profile.shoeW + (broad ? 0.8 : 0),
    shoeH: profile.shoeH,
    armW: profile.armW + (broad ? 0.7 : 0),
    handR: profile.handR + (broad ? 0.3 : 0),
    armOuter: profile.armOuter + (broad ? 2.2 : 0)
  };
};

const tuneColor = (hex: string, profile: QStyleProfile, isSkin = false): string => {
  switch (profile.paletteMode) {
    case 'vivid':
      return adjustHsl(hex, 0.08, 0.025);
    case 'natural':
      return hex;
    case 'pastel':
      return isSkin
        ? mix(adjustHsl(hex, -0.04, 0.03), '#ffe8d2', 0.1)
        : mix(adjustHsl(hex, -0.1, 0.035), '#fff3e3', 0.22);
    case 'punch':
      return adjustHsl(hex, 0.16, -0.01);
    default:
      return hex;
  }
};

export const makeQPalette = (look: ChibiLook, profile: QStyleProfile): QPalette => {
  const hair = tuneColor(look.hair, profile);
  const skin = tuneColor(look.skin, profile, true);
  const eye = tuneColor(look.eye, profile);
  const outfit = tuneColor(look.outfitColor, profile);
  const trim = tuneColor(look.trimColor, profile);
  const bottom = tuneColor(look.bottomColor, profile);
  const shoes = tuneColor(look.shoes, profile);
  const accent = tuneColor(look.accent, profile);
  const bag = tuneColor(look.bagColor ?? look.accent, profile);
  const shadingLift = profile.shading === 'flat' ? 0.12 : 0.09;
  const shadingDrop = profile.shading === 'flat' ? 0.12 : profile.shading === 'vivid' ? 0.26 : 0.2;
  return {
    hair,
    hairLight: light(hair, profile.shading === 'vivid' ? 0.36 : 0.3),
    hairShade: dark(hair, shadingDrop),
    skin,
    skinLight: light(skin, 0.18),
    skinShade: mix(dark(skin, 0.14 + shadingLift), warm(skin, 0.4), 0.36),
    eye,
    eyeLight: light(eye, 0.42),
    eyeDark: dark(eye, 0.46),
    outfit,
    outfitLight: light(outfit, 0.23),
    outfitShade: dark(outfit, shadingDrop),
    trim,
    trimShade: mix(dark(trim, 0.16), '#b9a58a', 0.2),
    bottom,
    bottomShade: dark(bottom, 0.2),
    shoes,
    shoesLight: light(shoes, 0.32),
    shoesShade: dark(shoes, 0.24),
    sole: profile.paletteMode === 'pastel' ? mix(trim, '#ffffff', 0.45) : mix(light(trim, 0.15), '#ffffff', 0.25),
    accent,
    accentDark: dark(accent, 0.22),
    bag,
    bagLight: light(bag, 0.24),
    bagShade: dark(bag, 0.22),
    white: profile.paletteMode === 'pastel' ? '#fffaf1' : '#fffdf6',
    ink: profile.outline === 'warm' ? '#4a342e' : profile.outline === 'colored' ? '#4c3535' : profile.outline === 'deep' ? '#382b2d' : '#2c2230',
    blush: profile.paletteMode === 'pastel' ? '#ff9c93' : '#ff877c',
    mouth: '#7b3a3c',
    mouthInner: '#a4474b',
    tongue: '#f28f8e'
  };
};

export const lineFor = (base: string, palette: QPalette, profile: QStyleProfile): string => {
  switch (profile.outline) {
    case 'colored':
      return mix(dark(base, 0.5), '#4a3234', 0.32);
    case 'warm':
      return mix(dark(base, 0.62), '#4a342f', 0.38);
    case 'deep':
      return mix(dark(base, 0.56), '#382b2d', 0.55);
    case 'bold':
      return mix(dark(base, 0.72), palette.ink, 0.55);
    default:
      return palette.ink;
  }
};

export const bodyLine = (palette: QPalette): string => palette.ink;

export const faceLine = (palette: QPalette, profile: QStyleProfile): string => {
  if (profile.outline === 'colored') return mix(dark(palette.skin, 0.5), '#6b4038', 0.32);
  return palette.ink;
};

export const softShadow = (color: string, strength = 0.22): string => alpha(dark(color, 0.42), strength);
