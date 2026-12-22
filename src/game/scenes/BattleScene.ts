import Phaser from 'phaser';
import { DUNGEON_MAP_IDS } from '../data/maps';
import { SPECIES } from '../data/species';
import { wordSourceForMap } from '../data/chapters';
import { badgeById, isGymMapId } from '../data/chapter-mainline';
import { makeQuestion } from '../core/quiz-engine';
import {
  chooseEnemyMove,
  experienceForEnemyTeam,
  resolveCatchOutcome,
  resolveEnemyDamage,
  resolvePlayerDamage
} from '../core/battle-engine';
import { grantPartyExperience } from '../core/progression';
import { effectsReduced, flashCamera, punchCamera, shakeCamera } from '../core/effects';
import { audio, musicTrackForBattle } from '../core/audio-manager';
import {
  allFainted,
  getFirstHealthyIndex,
  goToCenter,
  hasFlag,
  makePokemon,
  markSeen,
  recordAnswer,
  requestSave,
  saveNow,
  setFlag,
  state
} from '../core/game-state';
import { ui } from '../ui/ui-manager';
import { playMoveEffect } from './battle-effects';
import { ensureBattleArenaTexture, type BattleArenaTheme } from '../art/battle-art';
import {
  TYPE_COLORS,
  addTrail,
  debris,
  dustPuff,
  groundShockwave,
  impactBurst,
  resolveMoveEffect,
  ring,
  slashArc,
  sparkBurst,
  speedLines
} from './battle-effects/core';
import type { BattleSnapshot, CatchProgress, MoveDefinition, PokemonInstance } from '../types';

const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const CATCH_QUIZ_KINDS = ['meaning', 'listen', 'spelling', 'meaning', 'listen', 'spelling'] as const;
const PLAYER_DAMAGE_SCALE = 0.42;
const ENEMY_DAMAGE_SCALE = 0.45;
const spriteScale = 0.65;
const SLASH_EFFECTS = new Set([
  'tackle',
  'scratch',
  'quick',
  'wing',
  'leaf',
  'bite',
  'bug-bite',
  'hyper-fang',
  'punch',
  'shell',
  'fire-fang'
]);

type ArenaTheme = BattleArenaTheme;

const THEME_DUST: Record<ArenaTheme, number> = {
  route: 0xf1dfb8,
  forest: 0xa8c985,
  cave: 0xd9b885,
  gym: 0xe4cda5,
  lab: 0xd9e9df
};

type ArenaPalette = {
  sky: number;
  skyBand: number;
  horizon: number;
  ground: number;
  groundDark: number;
  accent: number;
  line: number;
  glow: number;
};

const ARENA_PALETTES: Record<ArenaTheme, ArenaPalette> = {
  route: {
    sky: 0x82c6c4,
    skyBand: 0xcfece3,
    horizon: 0x6c9f83,
    ground: 0x97bd6d,
    groundDark: 0x668d50,
    accent: 0xeed18a,
    line: 0x3b533f,
    glow: 0xfff3c4
  },
  forest: {
    sky: 0x6fa78e,
    skyBand: 0x9fc99e,
    horizon: 0x4a8066,
    ground: 0x6f9f56,
    groundDark: 0x477247,
    accent: 0xe5cf82,
    line: 0x2f4938,
    glow: 0xeef5b4
  },
  cave: {
    sky: 0x5a4438,
    skyBand: 0x765840,
    horizon: 0x8b6849,
    ground: 0x9b7654,
    groundDark: 0x6d503c,
    accent: 0xe3b969,
    line: 0x3d2b21,
    glow: 0xffd88a
  },
  gym: {
    sky: 0xc9ad84,
    skyBand: 0xdcc39a,
    horizon: 0xbb9165,
    ground: 0xc9a578,
    groundDark: 0x93704d,
    accent: 0xe9c05b,
    line: 0x5a4231,
    glow: 0xffe9ac
  },
  lab: {
    sky: 0xdfe7d8,
    skyBand: 0xf7efd8,
    horizon: 0xb7c7b0,
    ground: 0xc9c9a7,
    groundDark: 0x98a48a,
    accent: 0x56a5a0,
    line: 0x4a5b4b,
    glow: 0xeef7d4
  }
};

const arenaThemeFor = (source: BattleSnapshot['sourceMap']): ArenaTheme => {
  if (DUNGEON_MAP_IDS.includes(source)) return 'cave';
  if (source === 'gym' || isGymMapId(source)) return 'gym';
  if (source === 'lab') return 'lab';
  if (source === 'forest' || source === 'forest-deep' || source === 'forest-north') return 'forest';
  return 'route';
};

const arenaLabelFor = (source: BattleSnapshot['sourceMap'], theme: ArenaTheme): string => {
  const labels: Partial<Record<BattleSnapshot['sourceMap'], string>> = {
    pallet: 'PALLET TOWN',
    route1: 'ROUTE 1',
    'route1-meadow': 'ROUTE 1 · MEADOW',
    'route1-grove': 'ROUTE 1 · GROVE',
    'route1-hill': 'ROUTE 1 · HILL',
    'route1-north': 'ROUTE 1 · NORTH',
    viridian: 'VIRIDIAN CITY',
    route2: 'ROUTE 2',
    'route2-grove': 'ROUTE 2 · GROVE',
    forest: 'VIRIDIAN FOREST',
    'forest-deep': 'FOREST · DEEP',
    'forest-north': 'FOREST · NORTH',
    cave: 'MT. MOON',
    'cave-depths-1': 'MT. MOON · DEPTHS 1',
    'cave-depths-2': 'MT. MOON · DEPTHS 2',
    'cave-core': 'MT. MOON · CORE',
    'pallet-cavern': 'PALLET CAVERN',
    'viridian-cavern': 'VIRIDIAN CAVERN',
    'pewter-mine': 'PEWTER MINE',
    'world-cerulean-dungeon': 'CERULEAN DUNGEON',
    'world-vermilion-dungeon': 'VERMILION DUNGEON',
    'world-celadon-dungeon': 'CELADON DUNGEON',
    'world-fuchsia-dungeon': 'FUCHSIA DUNGEON',
    'world-cinnabar-dungeon': 'CINNABAR DUNGEON',
    'world-indigo-dungeon': 'INDIGO DUNGEON',
    'world-champion-dungeon': 'CHAMPION DUNGEON',
    pewter: 'PEWTER CITY',
    gym: 'PEWTER GYM',
    lab: 'PALLET LAB'
  };
  if (labels[source]) return labels[source]!;
  if (theme === 'gym') return 'GYM ARENA';
  if (theme === 'forest') return 'FOREST CLEARING';
  if (theme === 'cave') return 'CAVE ARENA';
  if (theme === 'lab') return 'RESEARCH LAB';
  return 'ROUTE ARENA';
};

export class BattleScene extends Phaser.Scene {
  private snapshot!: BattleSnapshot;
  private player!: PokemonInstance;
  private enemy!: PokemonInstance;
  private playerSprite!: Phaser.GameObjects.Sprite;
  private enemySprite!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private enemyShadow!: Phaser.GameObjects.Ellipse;
  private playerAura!: Phaser.GameObjects.Ellipse;
  private enemyAura!: Phaser.GameObjects.Ellipse;
  private enemyIdleTween?: Phaser.Tweens.Tween;
  private playerIdleTween?: Phaser.Tweens.Tween;
  private trainerImage?: Phaser.GameObjects.Image;
  private busy = false;
  private ended = false;

  constructor() {
    super('BattleScene');
  }

  create(): void {
    this.busy = true;
    this.ended = false;
    if (!state.activeBattle) {
      this.scene.start('WorldScene');
      return;
    }
    this.snapshot = state.activeBattle;
    this.player = state.party[this.snapshot.playerIndex] ?? state.party[getFirstHealthyIndex()];
    if (!this.player || state.party.length === 0) {
      state.activeBattle = null;
      goToCenter();
      saveNow();
      this.scene.start('WorldScene');
      return;
    }
    if (this.player.hp <= 0) {
      const next = this.getFirstHealthyIndexFrom(0);
      if (next < 0) {
        this.finishLose('队伍已经没有力气了');
        return;
      }
      this.snapshot.playerIndex = next;
      this.player = state.party[next];
    }
    this.enemy = this.snapshot.enemyTeam[this.snapshot.enemyIndex];
    audio.syncFromSettings();
    audio.setAmbience(null);
    const catchProgress = this.snapshot.catch;
    audio.play(catchProgress && this.isCatchRecoverable(catchProgress) ? 'catch' : musicTrackForBattle(this.snapshot.mode));

    this.drawArena();
    this.createSprites();
    ui.showBattle({
      title: this.snapshot.title,
      player: this.player,
      enemy: this.enemy,
      mode: this.snapshot.mode,
      enemyIndex: this.snapshot.enemyIndex,
      enemyTotal: this.snapshot.enemyTeam.length,
      playerIndex: this.snapshot.playerIndex,
      playerTotal: state.party.length,
      bookLabel: this.snapshot.bookLabel,
      moduleLabel: this.snapshot.moduleLabel,
      unitTitles: this.snapshot.unitTitles
    });
    this.animateEntrance();
    this.cameras.main.fadeIn(240, 244, 232, 200);
    this.resumeBattle();
  }

  private resumeBattle(): void {
    if (this.ended) return;
    if (this.snapshot.catch) {
      if (this.isCatchRecoverable(this.snapshot.catch)) {
        void this.runCatchFlow();
        return;
      }
      this.resetCatchProgress();
    }
    if (this.enemy.hp <= 0) {
      void this.handleEnemyFaint();
      return;
    }
    if (this.player.hp <= 0) {
      void this.handlePlayerFaint();
      return;
    }
    this.beginPlayerTurn();
  }

  private getFirstHealthyIndexFrom(start: number): number {
    for (let i = start; i < state.party.length; i += 1) {
      if (state.party[i].hp > 0) return i;
    }
    return -1;
  }

  private drawArena(): void {
    const { width, height } = this.scale;
    const theme = arenaThemeFor(this.snapshot.sourceMap);
    const palette = ARENA_PALETTES[theme];
    this.cameras.main.setBackgroundColor(`#${palette.sky.toString(16).padStart(6, '0')}`);
    const key = ensureBattleArenaTexture(this.textures, theme);
    this.add.image(width / 2, height / 2, key).setDisplaySize(width, height).setDepth(0);
    this.drawArenaPlaque(width, theme, palette);
    this.spawnArenaDust(width, theme, effectsReduced());
  }

  private drawRouteBackdrop(g: Phaser.GameObjects.Graphics, width: number, height: number, palette: ArenaPalette): void {
    const horizon = height * 0.45;
    g.fillStyle(0xfff3b8, 0.18);
    g.fillCircle(1040, 108, 120);
    g.fillStyle(0xffec9f, 0.36);
    g.fillCircle(1040, 108, 70);
    g.fillStyle(0xfff6ce, 0.9);
    g.fillCircle(1040, 108, 40);

    const cloud = (x: number, y: number, scale: number, alpha: number): void => {
      g.fillStyle(0xfff8e8, alpha);
      g.fillEllipse(x, y, 150 * scale, 42 * scale);
      g.fillEllipse(x - 42 * scale, y + 6 * scale, 90 * scale, 34 * scale);
      g.fillEllipse(x + 46 * scale, y + 8 * scale, 104 * scale, 32 * scale);
      g.fillEllipse(x + 8 * scale, y - 18 * scale, 82 * scale, 38 * scale);
    };
    cloud(320, 112, 0.9, 0.5);
    cloud(680, 82, 0.68, 0.42);
    cloud(1130, 156, 0.58, 0.34);

    g.fillStyle(palette.horizon, 0.56);
    g.beginPath();
    g.moveTo(0, horizon);
    g.lineTo(0, 282);
    g.lineTo(120, 230);
    g.lineTo(260, 274);
    g.lineTo(420, 214);
    g.lineTo(565, 268);
    g.lineTo(720, 226);
    g.lineTo(865, 272);
    g.lineTo(1035, 212);
    g.lineTo(1180, 260);
    g.lineTo(width, 232);
    g.lineTo(width, horizon);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x719f80, 0.8);
    g.beginPath();
    g.moveTo(0, horizon);
    g.lineTo(0, 304);
    g.lineTo(170, 268);
    g.lineTo(330, 302);
    g.lineTo(512, 258);
    g.lineTo(690, 300);
    g.lineTo(884, 262);
    g.lineTo(1080, 300);
    g.lineTo(width, 270);
    g.lineTo(width, horizon);
    g.closePath();
    g.fillPath();

    g.lineStyle(3, 0xfff8e8, 0.28);
    g.beginPath();
    g.moveTo(0, horizon - 2);
    g.lineTo(width, horizon - 10);
    g.strokePath();

    const tree = (x: number, y: number, scale: number): void => {
      g.fillStyle(0x5b4632, 0.95);
      g.fillRect(x - 7 * scale, y - 38 * scale, 14 * scale, 42 * scale);
      g.fillStyle(0x537f59, 0.96);
      g.fillCircle(x, y - 66 * scale, 34 * scale);
      g.fillCircle(x - 26 * scale, y - 46 * scale, 26 * scale);
      g.fillCircle(x + 26 * scale, y - 48 * scale, 28 * scale);
      g.fillStyle(0x78a56c, 0.85);
      g.fillCircle(x - 8 * scale, y - 76 * scale, 17 * scale);
    };
    tree(104, 332, 0.95);
    tree(1210, 340, 1.08);
    tree(156, 342, 0.62);

    g.fillStyle(0xf5e6c8, 0.88);
    for (let i = 0; i < 5; i += 1) {
      const x = 842 + i * 48;
      g.fillRect(x, 300, 8, 34);
      g.fillRect(x, 310, 48, 6);
      g.fillRect(x, 324, 48, 6);
    }

    g.fillStyle(palette.ground, 1);
    g.fillRect(0, horizon, width, height - horizon);
    g.fillStyle(palette.accent, 0.75);
    g.beginPath();
    g.moveTo(width * 0.355, height);
    g.lineTo(width * 0.545, horizon + 6);
    g.lineTo(width * 0.625, horizon + 6);
    g.lineTo(width * 0.735, height);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xfff2d5, 0.28);
    g.beginPath();
    g.moveTo(width * 0.41, height);
    g.lineTo(width * 0.56, horizon + 10);
    g.lineTo(width * 0.6, horizon + 10);
    g.lineTo(width * 0.66, height);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xfff8e8, 0.32);
    for (let i = 0; i < 7; i += 1) {
      const t = i / 7;
      g.fillEllipse(width * 0.58 + t * 28, height - 42 - t * 300, 58 - i * 4, 14 - i * 1.2);
    }
    g.fillStyle(palette.groundDark, 0.58);
    for (let i = 0; i < 24; i += 1) {
      const x = 24 + ((i * 137 + 53) % (width - 48));
      const y = horizon + 28 + ((i * 71 + 17) % 220);
      g.fillTriangle(x, y, x - 8, y + 16, x + 2, y + 22);
      g.fillTriangle(x + 6, y + 2, x + 14, y + 20, x - 2, y + 22);
    }
    g.lineStyle(3, palette.line, 0.14);
    for (let i = 0; i < 6; i += 1) {
      const y = horizon + 46 + i * 45;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(width, y - 12);
      g.strokePath();
    }
  }

  private drawForestBackdrop(g: Phaser.GameObjects.Graphics, width: number, height: number, palette: ArenaPalette): void {
    const horizon = height * 0.45;
    g.fillStyle(0x4e7b62, 0.92);
    for (let i = 0; i < 9; i += 1) {
      const x = i * 168 - 30;
      g.fillCircle(x, 44 + (i % 3) * 18, 118);
      g.fillCircle(x + 74, 76 + ((i + 1) % 3) * 16, 86);
    }
    g.fillStyle(0x638e6c, 0.86);
    for (let i = 0; i < 8; i += 1) {
      g.fillCircle(60 + i * 176, 110 + (i % 2) * 24, 84);
    }
    g.fillStyle(0xdce7ac, 0.16);
    g.fillRect(0, 170, width, 120);

    const trunk = (x: number, w: number, top: number, tone: number): void => {
      g.fillStyle(0x6c4a31, 0.96);
      g.fillRect(x - w / 2, top, w, horizon - top + 14);
      g.fillStyle(0x916943, 0.85);
      g.fillRect(x - w / 2 + 6, top, w * 0.28, horizon - top + 14);
      g.fillStyle(tone, 0.88);
      g.fillCircle(x - w * 0.5, top - 10, w * 1.35);
      g.fillCircle(x + w * 0.55, top + 4, w * 1.2);
      g.fillCircle(x, top - w * 0.9, w * 1.55);
    };
    trunk(90, 44, 132, 0x55815a);
    trunk(242, 30, 184, 0x69956a);
    trunk(1060, 30, 180, 0x69956a);
    trunk(1204, 48, 120, 0x527f5a);

    g.fillStyle(0x48715b, 0.95);
    g.fillEllipse(0, horizon + 2, 360, 130);
    g.fillEllipse(width, horizon + 2, 380, 136);
    g.fillStyle(0x6f9c66, 0.95);
    g.fillEllipse(186, horizon + 6, 250, 104);
    g.fillEllipse(1096, horizon + 8, 280, 110);

    g.fillStyle(palette.glow, 0.12);
    g.beginPath();
    g.moveTo(180, 0);
    g.lineTo(330, 0);
    g.lineTo(690, height * 0.7);
    g.lineTo(520, height * 0.7);
    g.closePath();
    g.fillPath();
    g.beginPath();
    g.moveTo(760, 0);
    g.lineTo(870, 0);
    g.lineTo(1180, height * 0.68);
    g.lineTo(1020, height * 0.68);
    g.closePath();
    g.fillPath();

    g.fillStyle(palette.ground, 1);
    g.fillRect(0, horizon, width, height - horizon);
    g.fillStyle(0x5d8b4d, 0.5);
    g.fillEllipse(640, 450, 780, 220);
    g.fillStyle(palette.groundDark, 0.5);
    g.fillEllipse(420, 560, 540, 180);
    g.fillEllipse(960, 590, 600, 190);
    g.fillStyle(0x405d3d, 0.22);
    for (let i = 0; i < 34; i += 1) {
      const x = 18 + ((i * 149 + 31) % (width - 36));
      const y = horizon + 26 + ((i * 83 + 29) % 260);
      g.fillEllipse(x, y, 26 + (i % 4) * 8, 9 + (i % 3) * 3);
    }
    g.fillStyle(palette.accent, 0.5);
    for (let i = 0; i < 20; i += 1) {
      const x = 40 + ((i * 173 + 77) % (width - 80));
      const y = horizon + 40 + ((i * 97 + 13) % 230);
      g.fillCircle(x, y, 4 + (i % 3));
    }
  }

  private drawCaveBackdrop(g: Phaser.GameObjects.Graphics, width: number, height: number, palette: ArenaPalette): void {
    const horizon = height * 0.46;
    g.fillStyle(0x4a382e, 0.95);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(width * 0.24, 0);
    g.lineTo(width * 0.16, 120);
    g.lineTo(width * 0.2, 236);
    g.lineTo(width * 0.1, 338);
    g.lineTo(0, 372);
    g.closePath();
    g.fillPath();
    g.beginPath();
    g.moveTo(width, 0);
    g.lineTo(width * 0.76, 0);
    g.lineTo(width * 0.84, 132);
    g.lineTo(width * 0.79, 248);
    g.lineTo(width * 0.9, 336);
    g.lineTo(width, 370);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x684d39, 0.96);
    for (let i = 0; i < 11; i += 1) {
      const x = 24 + i * 122;
      const depth = 58 + ((i * 67 + 31) % 108);
      g.fillTriangle(x - 26, 0, x + 26, 0, x + (i % 2 === 0 ? 8 : -8), depth);
    }
    g.fillStyle(0x7b5a41, 0.95);
    for (let i = 0; i < 10; i += 1) {
      const x = 50 + i * 130;
      const peak = 44 + ((i * 53 + 19) % 80);
      g.fillTriangle(x - 24, horizon + 4, x + 28, horizon + 4, x + 4, horizon - peak);
    }
    g.lineStyle(3, 0xa78059, 0.38);
    for (let i = 0; i < 8; i += 1) {
      const x = 50 + i * 160;
      g.beginPath();
      g.moveTo(x, 40);
      g.lineTo(x + 22, 120 + (i % 3) * 26);
      g.lineTo(x - 8, 200 + (i % 2) * 30);
      g.strokePath();
    }

    const crystal = (x: number, y: number, scale: number, color: number): void => {
      g.fillStyle(color, 0.16);
      g.fillCircle(x, y, 48 * scale);
      g.fillStyle(color, 0.82);
      g.fillTriangle(x, y - 42 * scale, x - 18 * scale, y + 18 * scale, x + 16 * scale, y + 18 * scale);
      g.fillStyle(0xffffff, 0.45);
      g.fillTriangle(x - 2 * scale, y - 28 * scale, x - 10 * scale, y + 4 * scale, x + 2 * scale, y + 4 * scale);
      g.fillTriangle(x + 28 * scale, y - 18 * scale, x + 14 * scale, y + 20 * scale, x + 38 * scale, y + 20 * scale);
      g.fillTriangle(x - 30 * scale, y - 10 * scale, x - 44 * scale, y + 20 * scale, x - 18 * scale, y + 20 * scale);
    };
    crystal(130, 300, 1.05, 0xe7ba67);
    crystal(1146, 288, 0.95, 0x6ab7b5);
    crystal(672, 322, 0.6, 0xe7ba67);

    g.fillStyle(palette.ground, 1);
    g.fillRect(0, horizon, width, height - horizon);
    g.fillStyle(0xae8560, 0.55);
    g.fillRect(0, horizon, width, 38);
    g.fillStyle(0x5b4334, 0.52);
    g.beginPath();
    g.moveTo(0, height * 0.68);
    g.lineTo(width * 0.34, height * 0.62);
    g.lineTo(width * 0.6, height * 0.68);
    g.lineTo(width, height * 0.6);
    g.lineTo(width, height);
    g.lineTo(0, height);
    g.closePath();
    g.fillPath();
    g.fillStyle(0x5ea6a2, 0.26);
    g.fillEllipse(640, 442, 320, 86);
    g.lineStyle(4, palette.glow, 0.28);
    g.strokeEllipse(640, 442, 320, 86);
    g.lineStyle(3, palette.glow, 0.22);
    for (let i = 0; i < 7; i += 1) {
      const x = 90 + ((i * 181 + 43) % (width - 180));
      g.beginPath();
      g.moveTo(x, horizon + 54);
      g.lineTo(x + 48, horizon + 76);
      g.lineTo(x + 20, horizon + 108);
      g.lineTo(x + 72, horizon + 126);
      g.strokePath();
    }
    g.fillStyle(0x785b43, 0.86);
    for (let i = 0; i < 9; i += 1) {
      const x = 36 + ((i * 157 + 23) % (width - 72));
      const y = horizon + 50 + ((i * 47 + 11) % 150);
      g.fillEllipse(x, y, 34 + (i % 3) * 12, 14 + (i % 2) * 6);
    }
  }

  private drawGymBackdrop(g: Phaser.GameObjects.Graphics, width: number, height: number, palette: ArenaPalette): void {
    const horizon = height * 0.44;
    g.fillStyle(0xb99d7b, 1);
    g.fillRect(0, 0, width, horizon);
    g.fillStyle(0xd1b792, 0.85);
    for (let i = 0; i < 6; i += 1) {
      g.fillRect(0, 40 + i * 54, width, 26);
    }
    g.lineStyle(3, 0x7a614a, 0.42);
    for (let x = 80; x < width; x += 160) {
      g.lineBetween(x, 0, x, horizon);
    }
    g.fillStyle(0x8d6b4c, 1);
    g.fillRect(0, horizon - 26, width, 26);
    g.fillStyle(palette.accent, 0.65);
    g.fillRect(0, horizon - 6, width, 6);

    for (const x of [250, 640, 1030]) {
      g.fillStyle(palette.glow, 0.1);
      g.beginPath();
      g.moveTo(x - 40, 0);
      g.lineTo(x + 40, 0);
      g.lineTo(x + 180, horizon);
      g.lineTo(x - 180, horizon);
      g.closePath();
      g.fillPath();
      g.fillStyle(0xfff1bd, 0.75);
      g.fillEllipse(x, 22, 108, 18);
    }

    const banner = (x: number, color: number): void => {
      g.fillStyle(0x4b3e2e, 0.36);
      g.fillRect(x - 32, 20, 68, 122);
      g.fillStyle(color, 0.95);
      g.fillRect(x - 36, 20, 68, 112);
      g.fillTriangle(x - 36, 132, x - 2, 154, x + 32, 132);
      g.fillStyle(0xf7e6b5, 0.95);
      g.fillRect(x - 36, 104, 68, 8);
      g.fillStyle(0xfff3cf, 0.9);
      g.fillTriangle(x - 2, 38, x + 18, 68, x - 2, 98);
      g.fillTriangle(x - 2, 38, x - 22, 68, x - 2, 98);
    };
    banner(420, 0xc7524e);
    banner(860, 0x4b8c9e);

    for (let side = 0; side < 2; side += 1) {
      const baseX = side === 0 ? 0 : width - 250;
      for (let row = 0; row < 3; row += 1) {
        const y = 210 + row * 42;
        g.fillStyle(0x8d7258, 0.92);
        g.fillRect(baseX, y, 250, 26);
        g.fillStyle(palette.accent, 0.3);
        g.fillRect(baseX, y, 250, 5);
      }
    }

    g.fillStyle(0x7a5e46, 0.85);
    g.fillCircle(640, 250, 116);
    g.lineStyle(8, palette.accent, 0.7);
    g.strokeCircle(640, 250, 116);
    g.lineStyle(4, 0xf7e6b5, 0.55);
    g.strokeCircle(640, 250, 88);
    g.fillStyle(palette.accent, 0.75);
    g.fillTriangle(640, 170, 742, 250, 640, 330);
    g.fillTriangle(640, 170, 538, 250, 640, 330);
    g.fillStyle(0xa4835e, 0.9);
    g.fillCircle(640, 250, 42);

    g.fillStyle(palette.ground, 1);
    g.fillRect(0, horizon, width, height - horizon);
    g.fillStyle(0xd6b987, 0.55);
    g.fillRect(0, horizon, width, 56);
    g.lineStyle(2, palette.line, 0.16);
    for (let i = -8; i <= 8; i += 1) {
      g.lineBetween(640 + i * 96, horizon, 640 + i * 240, height);
    }
    for (let i = 1; i < 6; i += 1) {
      const t = i / 6;
      const y = horizon + t * (height - horizon);
      g.lineBetween(0, y, width, y);
    }
    g.fillStyle(0x6d5a42, 0.3);
    g.fillEllipse(640, 430, 860, 230);
    g.lineStyle(8, palette.accent, 0.45);
    g.strokeEllipse(640, 430, 800, 210);
    g.lineStyle(3, 0xffffff, 0.22);
    g.strokeEllipse(640, 430, 670, 172);
  }

  private drawLabBackdrop(g: Phaser.GameObjects.Graphics, width: number, height: number, palette: ArenaPalette): void {
    const horizon = height * 0.46;
    g.fillStyle(0xeee6cf, 1);
    g.fillRect(0, 0, width, horizon);
    g.lineStyle(2, 0xbcb399, 0.55);
    for (let x = 0; x <= width; x += 160) g.lineBetween(x, 0, x, horizon);
    for (let y = 42; y < horizon; y += 82) g.lineBetween(0, y, width, y);

    for (const x of [220, 640, 1060]) {
      g.fillStyle(0xffffff, 0.65);
      g.fillRoundedRect(x - 108, 16, 216, 16, 8);
      g.fillStyle(palette.glow, 0.55);
      g.fillEllipse(x, 38, 190, 24);
    }
    g.fillStyle(0xa99573, 0.9);
    g.fillRect(0, horizon - 22, width, 22);
    g.fillStyle(0x7d6548, 0.7);
    g.fillRect(0, horizon - 5, width, 5);

    const monitor = (x: number, y: number, w: number, h: number, tone: number): void => {
      g.fillStyle(0x5f5545, 0.96);
      g.fillRoundedRect(x, y, w, h, 8);
      g.fillStyle(tone, 0.95);
      g.fillRoundedRect(x + 8, y + 8, w - 16, h - 16, 4);
      g.lineStyle(3, 0x4a4034, 0.55);
      g.lineBetween(x + 18, y + h * 0.62, x + w * 0.36, y + h * 0.4);
      g.lineBetween(x + w * 0.36, y + h * 0.4, x + w * 0.58, y + h * 0.56);
      g.lineBetween(x + w * 0.58, y + h * 0.56, x + w - 18, y + h * 0.3);
      g.fillStyle(0x5f5545, 0.95);
      g.fillRect(x + w * 0.42, y + h, w * 0.16, 22);
    };
    monitor(118, 168, 168, 104, 0x94d4ce);
    monitor(998, 158, 174, 110, 0xb4d69a);

    g.fillStyle(0xbda982, 0.95);
    g.fillRoundedRect(72, 292, 252, 20, 6);
    g.fillRoundedRect(964, 286, 252, 22, 6);
    for (let i = 0; i < 5; i += 1) {
      g.fillStyle(0xfbf5e3, 0.9);
      g.fillRect(94 + i * 42, 256 + (i % 2) * 8, 26, 38);
      g.fillRect(990 + i * 42, 250 + ((i + 1) % 2) * 8, 24, 38);
      g.fillStyle(0x5b9da0, 0.85);
      g.fillRect(102 + i * 42, 268 + (i % 2) * 8, 10, 12);
    }

    g.fillStyle(0x8d8370, 0.85);
    g.fillCircle(640, 250, 108);
    g.fillStyle(0xf7f2e0, 0.95);
    g.fillCircle(640, 250, 86);
    g.lineStyle(5, palette.accent, 0.85);
    g.strokeCircle(640, 250, 86);
    g.lineStyle(4, 0x7d7361, 0.55);
    g.strokeEllipse(640, 250, 118, 46);
    g.strokeEllipse(640, 250, 46, 118);
    g.fillStyle(palette.accent, 0.78);
    g.fillCircle(640, 250, 20);
    g.lineStyle(3, 0x7d7361, 0.45);
    for (let i = 0; i < 4; i += 1) {
      const angle = (Math.PI * 2 * i) / 4 + Math.PI / 4;
      g.strokeEllipse(640 + Math.cos(angle) * 58, 250 + Math.sin(angle) * 58, 26, 26);
    }

    g.fillStyle(palette.ground, 1);
    g.fillRect(0, horizon, width, height - horizon);
    for (let row = 0; row < 6; row += 1) {
      const y = horizon + row * 44;
      for (let col = -1; col < 10; col += 1) {
        if ((row + col) % 2 === 0) {
          g.fillStyle(0xffffff, 0.16);
          g.fillRect(col * 160 + row * 10, y, 160, 44);
        }
      }
    }
    g.lineStyle(2, palette.line, 0.12);
    for (let i = -8; i <= 8; i += 1) {
      g.lineBetween(640 + i * 80, horizon, 640 + i * 180, height);
    }
    g.fillStyle(palette.accent, 0.2);
    g.fillEllipse(640, 452, 300, 96);
    g.lineStyle(4, palette.accent, 0.45);
    g.strokeEllipse(640, 452, 300, 96);
  }

  private drawArenaFloor(g: Phaser.GameObjects.Graphics, width: number, height: number, theme: ArenaTheme): void {
    const horizon = height * (theme === 'cave' || theme === 'lab' ? 0.46 : theme === 'gym' ? 0.44 : 0.45);
    g.fillStyle(0x4b3e2e, 0.14);
    g.beginPath();
    g.moveTo(0, horizon);
    g.lineTo(width, horizon - 10);
    g.lineTo(width, horizon + 20);
    g.lineTo(0, horizon + 34);
    g.closePath();
    g.fillPath();
    g.lineStyle(3, 0xffffff, 0.16);
    g.beginPath();
    g.moveTo(0, horizon + 2);
    g.lineTo(width, horizon - 8);
    g.strokePath();
  }

  private drawArenaPlaque(width: number, theme: ArenaTheme, palette: ArenaPalette): void {
    const label = arenaLabelFor(this.snapshot.sourceMap, theme);
    const plaqueY = 82;
    const centerX = width / 2;
    const plate = this.add.graphics().setDepth(3);
    plate.fillStyle(0x241c16, 0.34);
    plate.fillRoundedRect(centerX - 200, plaqueY - 15, 400, 46, 23);
    plate.fillStyle(0x3a281d, 0.98);
    plate.fillRoundedRect(centerX - 196, plaqueY - 23, 392, 46, 23);
    plate.lineStyle(2, 0x5d402b, 1);
    plate.strokeRoundedRect(centerX - 194, plaqueY - 21, 388, 42, 21);
    plate.fillStyle(0x93643c, 1);
    plate.fillRoundedRect(centerX - 190, plaqueY - 20, 380, 39, 19.5);
    plate.fillStyle(0xb98452, 0.46);
    plate.fillRoundedRect(centerX - 184, plaqueY - 18, 368, 12, 6);
    plate.fillStyle(0x4e3322, 0.58);
    plate.fillRoundedRect(centerX - 178, plaqueY + 11, 356, 3.5, 1.75);
    plate.fillStyle(0xfff6df, 0.96);
    plate.fillRoundedRect(centerX - 172, plaqueY - 17, 344, 32, 16);
    plate.lineStyle(1.5, 0xf0dcb6, 0.76);
    plate.strokeRoundedRect(centerX - 168, plaqueY - 14, 336, 26, 13);
    plate.lineStyle(1, 0x8a6240, 0.46);
    plate.strokeRoundedRect(centerX - 172, plaqueY - 17, 344, 32, 16);
    plate.fillStyle(palette.accent, 0.94);
    plate.fillCircle(centerX - 138, plaqueY - 1, 5.5);
    plate.fillCircle(centerX + 138, plaqueY - 1, 5.5);
    plate.fillStyle(0xfff7de, 0.7);
    plate.fillCircle(centerX - 139, plaqueY - 2.4, 1.9);
    plate.fillCircle(centerX + 137, plaqueY - 2.4, 1.9);
    plate.fillStyle(0x4b3324, 1);
    plate.fillCircle(centerX - 181, plaqueY - 1, 3.4);
    plate.fillCircle(centerX + 181, plaqueY - 1, 3.4);
    plate.fillStyle(0xe9c783, 0.92);
    plate.fillCircle(centerX - 181, plaqueY - 1.4, 1.75);
    plate.fillCircle(centerX + 181, plaqueY - 1.4, 1.75);
    plate.fillStyle(palette.accent, 0.9);
    plate.fillTriangle(centerX - 120, plaqueY - 1, centerX - 113, plaqueY - 5.5, centerX - 113, plaqueY + 3.5);
    plate.fillTriangle(centerX + 120, plaqueY - 1, centerX + 113, plaqueY - 5.5, centerX + 113, plaqueY + 3.5);
    plate.lineStyle(1, 0x6e4b30, 0.52);
    plate.lineBetween(centerX - 104, plaqueY + 8, centerX - 42, plaqueY + 8);
    plate.lineBetween(centerX + 42, plaqueY + 8, centerX + 104, plaqueY + 8);
    this.add.text(centerX, plaqueY - 1, label, {
      fontFamily: '"STKaiti", "KaiTi", "Kaiti SC", "FangSong", Georgia, serif',
      fontSize: '16.5px',
      fontStyle: 'bold',
      color: '#2f241c',
      stroke: '#fff8e9',
      strokeThickness: 2.4
    }).setOrigin(0.5).setDepth(4).setAlpha(0.92);
  }

  private spawnArenaDust(width: number, theme: ArenaTheme, reduced: boolean): void {
    const color = THEME_DUST[theme];
    for (let i = 0; i < 18; i += 1) {
      const x = 36 + ((i * 197 + 71) % Math.max(120, width - 72));
      const y = 96 + ((i * 97 + 43) % 400);
      const dot = this.add.circle(x, y, 2.2 + (i % 3) * 1.3, color, 0.34).setDepth(2);
      if (!reduced) {
        this.tweens.add({
          targets: dot,
          y: y - 22 - (i % 4) * 7,
          alpha: { from: 0.12, to: 0.48 },
          duration: 2200 + (i % 5) * 380,
          delay: (i % 7) * 160,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut'
        });
      }
    }
  }

  private createAura(x: number, y: number, speciesId: string): Phaser.GameObjects.Ellipse {
    const color = TYPE_COLORS[SPECIES[speciesId].types[0]];
    return this.add.ellipse(x, y, 206, 64, color, 0.2).setStrokeStyle(4, color, 0.48).setDepth(5);
  }

  private startIdleTween(sprite: Phaser.GameObjects.Sprite, amount: number, duration: number): Phaser.Tweens.Tween | undefined {
    if (effectsReduced()) return undefined;
    const baseY = sprite.y;
    return this.tweens.add({
      targets: sprite,
      y: baseY - amount,
      duration,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
  }

  private stopIdleTween(tween?: Phaser.Tweens.Tween): void {
    if (tween && (tween.isPlaying() || tween.isPaused())) tween.stop();
  }

  private setIdlePaused(paused: boolean): void {
    for (const tween of [this.enemyIdleTween, this.playerIdleTween]) {
      if (!tween) continue;
      if (paused && tween.isPlaying()) tween.pause();
      else if (!paused && tween.isPaused()) tween.resume();
    }
  }

  private createSprites(): void {
    this.stopIdleTween(this.enemyIdleTween);
    this.stopIdleTween(this.playerIdleTween);
    this.enemyIdleTween = undefined;
    this.playerIdleTween = undefined;
    this.enemyShadow = this.add.ellipse(944, 370, 210, 44, 0x4b3e2e, 0.18).setDepth(4);
    this.playerShadow = this.add.ellipse(330, 560, 210, 44, 0x4b3e2e, 0.18).setDepth(4);
    this.enemyAura = this.createAura(944, 356, this.enemy.speciesId);
    this.playerAura = this.createAura(330, 544, this.player.speciesId);
    this.enemySprite = this.add.sprite(944, 220, this.enemy.speciesId).setScale(spriteScale).setDepth(10);
    this.playerSprite = this.add.sprite(330, 410, this.player.speciesId).setScale(spriteScale).setDepth(11).setFlipX(true);
    if (this.snapshot.trainerSprite && this.textures.exists(this.snapshot.trainerSprite)) {
      this.trainerImage = this.add.image(1168, 350, this.snapshot.trainerSprite)
        .setOrigin(0.5, 1)
        .setDisplaySize(200, 250)
        .setDepth(9)
        .setAlpha(0.98);
    }
    this.enemyIdleTween = this.startIdleTween(this.enemySprite, 7, 1300);
    this.playerIdleTween = this.startIdleTween(this.playerSprite, 5, 1100);
  }

  private animateEntrance(): void {
    const theme = arenaThemeFor(this.snapshot.sourceMap);
    const dust = THEME_DUST[theme];
    const enemyX = this.enemySprite.x;
    const playerX = this.playerSprite.x;
    const enemyColor = TYPE_COLORS[SPECIES[this.enemy.speciesId].types[0]];
    const playerColor = TYPE_COLORS[SPECIES[this.player.speciesId].types[0]];
    this.enemySprite.setX(enemyX + 340).setAlpha(0);
    this.playerSprite.setX(playerX - 380).setAlpha(0);
    this.enemyShadow.setAlpha(0);
    this.playerShadow.setAlpha(0);
    this.enemyAura.setAlpha(0);
    this.playerAura.setAlpha(0);
    speedLines(this, enemyX + 420, this.enemySprite.y, enemyX, this.enemySprite.y, enemyColor, 11, 150, 360);
    speedLines(this, playerX - 440, this.playerSprite.y, playerX, this.playerSprite.y, playerColor, 11, 150, 360);
    this.tweens.add({ targets: [this.enemyShadow, this.enemyAura], alpha: 1, duration: 260, delay: 120 });
    this.tweens.add({ targets: [this.playerShadow, this.playerAura], alpha: 1, duration: 260, delay: 230 });
    this.tweens.add({
      targets: this.enemySprite,
      x: enemyX,
      alpha: 1,
      duration: 420,
      ease: 'Back.out',
      onComplete: () => {
        if (this.ended) return;
        dustPuff(this, enemyX, 352, dust, -1, 7);
        ring(this, enemyX, 346, enemyColor, 38, 420, 2.8);
      }
    });
    this.tweens.add({
      targets: this.playerSprite,
      x: playerX,
      alpha: 1,
      duration: 420,
      delay: 130,
      ease: 'Back.out',
      onComplete: () => {
        if (this.ended) return;
        dustPuff(this, playerX, 542, dust, 1, 7);
        ring(this, playerX, 536, playerColor, 40, 420, 2.8);
        punchCamera(this, 0.018, 180);
        shakeCamera(this, 120, 0.004);
      }
    });
    flashCamera(this, 160, 255, 255, 255);
  }

  private beginPlayerTurn(): void {
    if (this.ended) return;
    if (!this.player || this.player.hp <= 0) {
      void this.handlePlayerFaint();
      return;
    }
    this.busy = false;
    ui.showBattleCommand();
    ui.updateBattleCards(
      this.player,
      this.enemy,
      this.snapshot.enemyIndex,
      this.snapshot.enemyTeam.length,
      this.snapshot.playerIndex,
      state.party.length
    );
    ui.updateBattleHP(this.player, this.enemy);
    const wildBattle = this.snapshot.mode === 'wild';
    ui.showBattleMessage(wildBattle
      ? '野生的宝可梦不能对战，只能投出精灵球收服。'
      : this.snapshot.mode === 'boss'
        ? '副本 Boss 战：使用你的队伍，击败守关者。'
        : '训练家对战：你的队伍已经出战，击败对方全部宝可梦才能获胜。');
    ui.showMoves(this.player, {
      onMove: (move) => void this.useMove(move),
      onCatch: () => void this.tryCatch(),
      onBag: () => void this.usePotion(),
      onRun: () => void this.tryRun()
    }, { catchable: wildBattle, pokeballs: state.inventory.pokeballs });
  }

  private wordPool(): string[] {
    if (this.snapshot.wordPool && this.snapshot.wordPool.length > 0) return this.snapshot.wordPool;
    return wordSourceForMap(this.snapshot.sourceMap, {
      selectedTextbookIds: state.selectedTextbookIds,
      mainTextbookId: state.mainTextbookId
    }).wordIds;
  }

  private async useMove(move: MoveDefinition): Promise<void> {
    if (this.busy || this.ended) return;
    if (this.snapshot.mode === 'wild') {
      ui.showBattleMessage('野生的宝可梦不能对战，只能投出精灵球收服。');
      return;
    }
    if (this.wordPool().length === 0) {
      ui.showBattleMessage('这一阶段没有可用单词 · No vocabulary available for this stage.');
      return;
    }
    this.busy = true;
    ui.hideBattleCommand();
    const question = makeQuestion(this.wordPool(), move.quiz);
    const correct = await ui.askQuestion(question, {
      label: `${move.name} · 答题出招`,
      progress: `回合 ${this.snapshot.turn + 1}`,
      mode: 'battle'
    });
    if (this.ended) return;
    this.snapshot.turn += 1;
    recordAnswer(question.word.id, correct);
    this.snapshot.log.push(`${correct ? '✓' : '×'} ${question.word.word}`);
    requestSave();

    if (correct) {
      this.playerSprite.setTint(0xfff2a6);
      this.time.delayedCall(160, () => this.playerSprite.clearTint());
      await this.playPlayerAttack(move);
    } else {
      ui.showBattleMessage('招式落空！对手趁机反击。');
      this.floatText(722, 300, 'MISS', '#f0d66d');
      if (!effectsReduced()) {
        speedLines(this, 722, 300, 722, 240, TYPE_COLORS[move.type], 5, 78, 220);
        dustPuff(this, 722, 332, THEME_DUST[arenaThemeFor(this.snapshot.sourceMap)], 1, 4);
      }
      this.tweens.add({ targets: this.enemySprite, x: this.enemySprite.x + 22, duration: 90, yoyo: true, repeat: 1 });
      await delay(650);
    }

    if (this.enemy.hp <= 0) {
      const battleContinues = await this.handleEnemyFaint();
      if (battleContinues) this.beginPlayerTurn();
      return;
    }

    const playerAlive = await this.enemyTurn();
    if (playerAlive && !this.ended) this.beginPlayerTurn();
  }

  private async playPlayerAttack(move: MoveDefinition): Promise<void> {
    ui.showBattleMessage(`${SPECIES[this.player.speciesId].name} 使用了 ${move.name}！`);
    audio.playSfx('attack');
    await playMoveEffect(this, move, this.playerSprite, this.enemySprite, true);
    const effect = resolveMoveEffect(move);
    const color = TYPE_COLORS[move.type];
    const themeDust = THEME_DUST[arenaThemeFor(this.snapshot.sourceMap)];
    const impactX = this.enemySprite.x;
    const impactY = this.enemySprite.y;
    const outcome = resolvePlayerDamage(this.player, this.enemy, move, Math.random, PLAYER_DAMAGE_SCALE);
    if (outcome.multiplier === 0) {
      this.floatText(impactX + 40, impactY - 145, '没有效果', '#c9d6e2');
      ui.updateBattleHP(this.player, this.enemy);
      requestSave();
      await delay(700);
      return;
    }

    audio.playSfx('hit');
    shakeCamera(this, outcome.crit ? 190 : 150, outcome.crit ? 0.012 : 0.008);
    punchCamera(this, outcome.crit ? 0.052 : 0.034, outcome.crit ? 280 : 220);
    impactBurst(this, impactX, impactY, color, outcome.crit ? 94 : 70);
    if (!effectsReduced()) {
      debris(this, impactX, impactY, color, outcome.crit ? 14 : 9, outcome.crit ? 124 : 88);
      dustPuff(this, impactX, 352, themeDust, -1, outcome.crit ? 9 : 6);
      groundShockwave(this, impactX, 352, color, outcome.crit ? 240 : 184, 440);
      speedLines(this, this.playerSprite.x, this.playerSprite.y, impactX, impactY, color, outcome.crit ? 12 : 9, 130, 240);
      if (SLASH_EFFECTS.has(effect)) slashArc(this, impactX, impactY, color, outcome.crit ? 98 : 82, -28);
      if (outcome.crit) {
        ring(this, impactX, impactY, 0xfff4a8, 34, 420, 3.2);
        ring(this, impactX, impactY, 0xffffff, 20, 320, 2.4);
      }
    }
    if (outcome.crit) flashCamera(this, 120, 255, 244, 184);
    ui.pulseBattleCard('enemy');
    this.tweens.add({
      targets: this.enemySprite,
      x: impactX + (outcome.crit ? 30 : 22),
      angle: outcome.crit ? 9 : 7,
      duration: outcome.crit ? 55 : 60,
      yoyo: true,
      repeat: outcome.crit ? 3 : 2,
      onComplete: () => this.enemySprite.setAngle(0)
    });
    this.enemySprite.setTint(0xffffff);
    this.time.delayedCall(90, () => this.enemySprite.clearTint());

    this.enemy.hp = Math.max(0, this.enemy.hp - outcome.damage);
    this.floatText(impactX + 60, impactY - 90, `-${outcome.damage}`, '#f05d45', outcome.crit);
    if (outcome.crit) {
      this.floatText(impactX + 44, impactY - 190, '会心一击!', '#ffd84a');
    }
    if (outcome.multiplier > 1) {
      this.floatText(impactX + 40, impactY - 145, '效果拔群!', '#f4c84a');
      audio.playSfx('superEffective');
    } else if (outcome.multiplier < 1) {
      this.floatText(impactX + 40, impactY - 145, '效果不佳…', '#c9d6e2');
    }
    ui.updateBattleHP(this.player, this.enemy);
    requestSave();
    await delay(760);
  }

  private async enemyTurn(): Promise<boolean> {
    if (this.enemy.hp <= 0 || this.ended) return true;
    const move = chooseEnemyMove(
      this.enemy,
      this.player,
      this.snapshot.mode,
      this.snapshot.enemyLastMoveId
    );
    this.snapshot.enemyLastMoveId = move.id;
    ui.showBattleMessage(`${SPECIES[this.enemy.speciesId].name} 使用了 ${move.name}！`);
    await delay(350);
    audio.playSfx('attack');
    await playMoveEffect(this, move, this.enemySprite, this.playerSprite, false);
    const effect = resolveMoveEffect(move);
    const color = TYPE_COLORS[move.type];
    const themeDust = THEME_DUST[arenaThemeFor(this.snapshot.sourceMap)];
    const impactX = this.playerSprite.x;
    const impactY = this.playerSprite.y;
    const outcome = resolveEnemyDamage(this.enemy, this.player, move, Math.random, ENEMY_DAMAGE_SCALE);
    if (outcome.multiplier === 0) {
      this.floatText(impactX + 20, impactY - 170, '没有效果', '#c9d6e2');
      ui.updateBattleHP(this.player, this.enemy);
      requestSave();
      await delay(700);
      return true;
    }

    audio.playSfx('hit');
    shakeCamera(this, 140, 0.008);
    punchCamera(this, 0.03, 200);
    impactBurst(this, impactX, impactY, color, 68);
    if (!effectsReduced()) {
      debris(this, impactX, impactY, color, 9, 86);
      dustPuff(this, impactX, 542, themeDust, 1, 6);
      groundShockwave(this, impactX, 542, color, 184, 430);
      speedLines(this, this.enemySprite.x, this.enemySprite.y, impactX, impactY, color, 9, 126, 240);
      if (SLASH_EFFECTS.has(effect)) slashArc(this, impactX, impactY, color, 82, 28);
    }
    ui.pulseBattleCard('player');
    this.tweens.add({ targets: this.playerSprite, x: impactX + 22, angle: -7, duration: 55, yoyo: true, repeat: 2, onComplete: () => this.playerSprite.setAngle(0) });
    this.playerSprite.setTint(0xffb2b2);
    this.time.delayedCall(90, () => this.playerSprite.clearTint());

    this.player.hp = Math.max(0, this.player.hp - outcome.damage);
    this.floatText(impactX + 30, impactY - 120, `-${outcome.damage}`, '#ef4b4b');
    if (outcome.multiplier > 1) {
      this.floatText(impactX + 20, impactY - 170, '效果拔群!', '#f4c84a');
      audio.playSfx('superEffective');
    } else if (outcome.multiplier < 1) {
      this.floatText(impactX + 20, impactY - 170, '效果不佳…', '#c9d6e2');
    }
    ui.updateBattleHP(this.player, this.enemy);
    requestSave();
    await delay(760);
    if (this.player.hp <= 0) return this.handlePlayerFaint();
    return true;
  }

  private async handleEnemyFaint(): Promise<boolean> {
    ui.showBattleMessage(`${SPECIES[this.enemy.speciesId].name} 倒下了！`);
    audio.playSfx('faint');
    this.stopIdleTween(this.enemyIdleTween);
    this.enemyIdleTween = undefined;
    const themeDust = THEME_DUST[arenaThemeFor(this.snapshot.sourceMap)];
    const faintX = this.enemySprite.x;
    const faintY = this.enemySprite.y;
    if (!effectsReduced()) {
      debris(this, faintX, faintY, 0xf5f0e2, 12, 112);
      dustPuff(this, faintX, 352, themeDust, 0, 8);
      ring(this, faintX, faintY, 0xe9e4f5, 34, 460, 2.8);
    }
    flashCamera(this, 130, 255, 255, 255);
    this.tweens.add({
      targets: [this.enemySprite, this.enemyShadow],
      alpha: 0,
      y: this.enemySprite.y - 80,
      duration: 480,
      ease: 'Quad.in'
    });
    this.tweens.add({ targets: this.enemyAura, alpha: 0, duration: 420, ease: 'Quad.in' });
    await delay(600);
    if (this.snapshot.enemyIndex < this.snapshot.enemyTeam.length - 1) {
      this.snapshot.enemyIndex += 1;
      this.enemy = this.snapshot.enemyTeam[this.snapshot.enemyIndex];
      const nextSpecies = SPECIES[this.enemy.speciesId];
      const nextColor = TYPE_COLORS[nextSpecies.types[0]];
      this.enemySprite.destroy();
      this.enemyShadow.destroy();
      this.enemyAura.destroy();
      this.enemyShadow = this.add.ellipse(944, 370, 210, 44, 0x4b3e2e, 0.18).setDepth(4).setAlpha(0);
      this.enemyAura = this.createAura(944, 356, this.enemy.speciesId).setAlpha(0);
      this.enemySprite = this.add.sprite(944, 310, this.enemy.speciesId).setScale(spriteScale).setDepth(10).setAlpha(0);
      speedLines(this, 1300, 310, 944, 220, nextColor, 10, 130, 320);
      this.tweens.add({ targets: [this.enemyShadow, this.enemyAura], alpha: 1, duration: 280, delay: 80 });
      this.tweens.add({
        targets: this.enemySprite,
        y: 220,
        alpha: 1,
        duration: 380,
        ease: 'Back.out',
        onComplete: () => {
          if (this.ended) return;
          dustPuff(this, 944, 352, themeDust, -1, 7);
          ring(this, 944, 346, nextColor, 38, 400, 2.8);
          punchCamera(this, 0.02, 190);
          this.enemyIdleTween = this.startIdleTween(this.enemySprite, 7, 1300);
        }
      });
      ui.showBattleBanner('对手派出宝可梦', nextSpecies.name);
      ui.pulseBattleCard('enemy', 'switch');
      ui.updateBattleCards(
        this.player,
        this.enemy,
        this.snapshot.enemyIndex,
        this.snapshot.enemyTeam.length,
        this.snapshot.playerIndex,
        state.party.length
      );
      saveNow();
      await delay(900);
      return true;
    }
    if (this.snapshot.mode === 'wild') {
      this.finishWin(
        '无法收服',
        `${SPECIES[this.enemy.speciesId].name} 逃走了。普通攻击无法收服它；请先购买精灵球，并在战斗中选择“球 收服”。`,
        false
      );
      return false;
    }

    this.finishWin();
    return false;
  }

  private async handlePlayerFaint(): Promise<boolean> {
    ui.showBattleMessage(`${SPECIES[this.player.speciesId].name} 倒下了！`);
    audio.playSfx('faint');
    this.stopIdleTween(this.playerIdleTween);
    this.playerIdleTween = undefined;
    const themeDust = THEME_DUST[arenaThemeFor(this.snapshot.sourceMap)];
    const faintX = this.playerSprite.x;
    const faintY = this.playerSprite.y;
    if (!effectsReduced()) {
      debris(this, faintX, faintY, 0xf5f0e2, 12, 112);
      dustPuff(this, faintX, 542, themeDust, 0, 8);
      ring(this, faintX, faintY, 0xe9e4f5, 34, 460, 2.8);
    }
    flashCamera(this, 130, 255, 255, 255);
    this.tweens.add({ targets: [this.playerSprite, this.playerShadow], alpha: 0, y: this.playerSprite.y + 70, duration: 480, ease: 'Quad.in' });
    this.tweens.add({ targets: this.playerAura, alpha: 0, duration: 420, ease: 'Quad.in' });
    await delay(560);
    const next = this.getFirstHealthyIndexFrom(0);
    if (next < 0) {
      this.finishLose('所有宝可梦都倒下了');
      return false;
    }
    this.snapshot.playerIndex = next;
    this.player = state.party[next];
    const nextSpecies = SPECIES[this.player.speciesId];
    const nextColor = TYPE_COLORS[nextSpecies.types[0]];
    this.playerSprite.destroy();
    this.playerShadow.destroy();
    this.playerAura.destroy();
    this.playerShadow = this.add.ellipse(330, 560, 210, 44, 0x4b3e2e, 0.18).setDepth(4).setAlpha(0);
    this.playerAura = this.createAura(330, 544, this.player.speciesId).setAlpha(0);
    this.playerSprite = this.add.sprite(330, 480, this.player.speciesId).setScale(spriteScale).setDepth(11).setFlipX(true).setAlpha(0);
    speedLines(this, 0, 480, 330, 410, nextColor, 10, 130, 320);
    this.tweens.add({ targets: [this.playerShadow, this.playerAura], alpha: 1, duration: 280, delay: 80 });
    this.tweens.add({
      targets: this.playerSprite,
      y: 410,
      alpha: 1,
      duration: 380,
      ease: 'Back.out',
      onComplete: () => {
        if (this.ended) return;
        dustPuff(this, 330, 542, themeDust, 1, 7);
        ring(this, 330, 536, nextColor, 38, 400, 2.8);
        this.playerIdleTween = this.startIdleTween(this.playerSprite, 5, 1100);
      }
    });
    ui.showBattleBanner('派出下一位伙伴', nextSpecies.name);
    ui.pulseBattleCard('player', 'switch');
    ui.updateBattleCards(
      this.player,
      this.enemy,
      this.snapshot.enemyIndex,
      this.snapshot.enemyTeam.length,
      this.snapshot.playerIndex,
      state.party.length
    );
    saveNow();
    await delay(900);
    return true;
  }

  private async tryCatch(): Promise<void> {
    if (this.busy || this.ended) return;
    if (this.snapshot.mode !== 'wild') {
      ui.showBattleMessage('只有野生宝可梦可以收服；训练家对战中必须使用自己的队伍。');
      return;
    }
    if (this.wordPool().length === 0) {
      ui.showBattleMessage('这一阶段没有可用单词，无法进行收服检定 · No vocabulary available for this stage.');
      return;
    }
    if (this.snapshot.catch) return;
    if (state.inventory.pokeballs <= 0) {
      ui.showToast('没有精灵球了，去友好商店买一些吧', 'warn');
      return;
    }
    this.busy = true;
    ui.hideBattleCommand();
    state.inventory.pokeballs -= 1;
    audio.playSfx('catchThrow');
    this.snapshot.catch = {
      active: true,
      totalQuestions: CATCH_QUIZ_KINDS.length,
      nextQuestionIndex: 0,
      correctCount: 0
    };
    audio.play('catch');
    saveNow();
    ui.showBattleMessage(`投出精灵球！收服检定：连续回答 6 道单词题。`);
    await this.runCatchFlow();
  }

  private isCatchRecoverable(progress: CatchProgress): boolean {
    const total = CATCH_QUIZ_KINDS.length;
    return this.snapshot.mode === 'wild'
      && Boolean(this.snapshot.catchableSpeciesId)
      && this.enemy.hp > 0
      && this.player.hp > 0
      && progress.active === true
      && Number.isInteger(progress.totalQuestions)
      && progress.totalQuestions === total
      && Number.isInteger(progress.nextQuestionIndex)
      && progress.nextQuestionIndex >= 0
      && progress.nextQuestionIndex <= total
      && Number.isInteger(progress.correctCount)
      && progress.correctCount >= 0
      && progress.correctCount <= progress.nextQuestionIndex
      && (progress.chance === undefined || (Number.isFinite(progress.chance) && progress.chance >= 0 && progress.chance <= 1))
      && (progress.outcome === undefined || (progress.nextQuestionIndex === total && (progress.outcome === 'caught' || progress.outcome === 'escaped')));
  }

  private resetCatchProgress(): void {
    if (!this.snapshot.catch) return;
    state.inventory.pokeballs += 1;
    state.pendingToast = '收服进度无法恢复，精灵球已退回';
    delete this.snapshot.catch;
    this.playBattleBaseMusic();
    saveNow();
  }

  private playBattleBaseMusic(): void {
    audio.play(musicTrackForBattle(this.snapshot.mode));
  }

  private async runCatchFlow(): Promise<void> {
    const progress = this.snapshot.catch;
    if (!progress || this.ended) return;
    if (!this.isCatchRecoverable(progress)) {
      this.resetCatchProgress();
      this.beginPlayerTurn();
      return;
    }

    this.busy = true;
    ui.hideBattleCommand();
    audio.play('catch');
    while (progress.nextQuestionIndex < progress.totalQuestions) {
      const index = progress.nextQuestionIndex;
      const question = makeQuestion(this.wordPool(), CATCH_QUIZ_KINDS[index]);
      const correct = await ui.askQuestion(question, {
        label: `收服检定 ${index + 1}/${progress.totalQuestions}`,
        progress: `${SPECIES[this.enemy.speciesId].name} 的单词`,
        mode: 'catch'
      });
      if (this.ended) return;
      if (correct) progress.correctCount += 1;
      progress.nextQuestionIndex = index + 1;
      recordAnswer(question.word.id, correct);
      requestSave();
    }

    if (progress.outcome === undefined) {
      const outcome = resolveCatchOutcome(
        progress.correctCount,
        progress.totalQuestions,
        this.enemy.hp / this.enemy.maxHp
      );
      progress.chance = outcome.chance;
      progress.outcome = outcome.caught ? 'caught' : 'escaped';
      saveNow();
    }

    if (progress.outcome === 'caught') {
      ui.showBattleMessage(`收服检定完成：${progress.correctCount}/${progress.totalQuestions}。精灵球开始晃动……`);
      await this.playCatchAnimation(true);
      if (this.ended) return;
      this.finishCatchSuccess();
      return;
    }

    ui.showBattleMessage(`收服检定完成：${progress.correctCount}/${progress.totalQuestions}。精灵球打开了！`);
    await this.playCatchAnimation(false);
    if (this.ended) return;
    delete this.snapshot.catch;
    this.playBattleBaseMusic();
    saveNow();
    this.enemySprite.setPosition(944, 220).setAlpha(0).setScale(spriteScale * 0.3).setAngle(0);
    this.enemyAura.setScale(1).setAlpha(0);
    this.tweens.add({ targets: this.enemyAura, alpha: 1, duration: 300 });
    this.tweens.add({
      targets: this.enemySprite,
      alpha: 1,
      scale: spriteScale,
      duration: 300,
      ease: 'Back.out',
      onComplete: () => {
        if (this.ended) return;
        ring(this, 944, 340, TYPE_COLORS[SPECIES[this.enemy.speciesId].types[0]], 34, 380, 2.4);
        this.setIdlePaused(false);
      }
    });
    ui.showBattleMessage('精灵球打开了！宝可梦逃了出来，再投一个球重新答题。');
    await delay(600);
    if (!this.ended) this.beginPlayerTurn();
  }

  private finishCatchSuccess(): void {
    if (this.ended) return;
    const speciesId = this.enemy.speciesId;
    if (!state.seenSpecies.includes(speciesId)) state.seenSpecies.push(speciesId);
    if (!state.caughtSpecies.includes(speciesId)) state.caughtSpecies.push(speciesId);
    const alreadyOwned = [...state.party, ...state.pc].some((pokemon) => pokemon.uid === this.enemy.uid);
    let result: 'party' | 'pc' = state.party.length < 6 ? 'party' : 'pc';
    if (!alreadyOwned) {
      if (result === 'party') state.party.push(this.enemy);
      else state.pc.push(this.enemy);
    }
    this.snapshot.rewardCoins = 30;
    const text = result === 'party'
      ? `${SPECIES[speciesId].name} 加入了队伍！获得 30 金币。`
      : `${SPECIES[speciesId].name} 被传送到了电脑。获得 30 金币。`;
    this.finishWin('收服成功！', text, true);
  }

  private async playCatchAnimation(caught: boolean): Promise<void> {
    this.setIdlePaused(true);
    const startX = this.playerSprite.x + 46;
    const startY = this.playerSprite.y - 56;
    const hitX = this.enemySprite.x;
    const hitY = this.enemySprite.y - 12;
    const landX = 944;
    const landY = 332;
    const shadow = this.add.ellipse(startX, 516, 34, 12, 0x4b3e2e, 0.18).setDepth(19);
    const ball = this.add.container(startX, startY).setDepth(20);
    const shell = this.add.graphics();
    shell.fillStyle(0xf8f3e6, 1);
    shell.beginPath();
    shell.arc(0, 0, 17, 0, Math.PI, false);
    shell.closePath();
    shell.fillPath();
    shell.fillStyle(0xd56a55, 1);
    shell.beginPath();
    shell.arc(0, 0, 17, Math.PI, Math.PI * 2, false);
    shell.closePath();
    shell.fillPath();
    shell.fillStyle(0xff8a7a, 0.72);
    shell.fillEllipse(-7, -9, 10, 5);
    shell.fillStyle(0x3b342c, 1);
    shell.fillRect(-17, -3.5, 34, 7);
    shell.lineStyle(3, 0x3b342c, 1);
    shell.strokeCircle(0, 0, 17);
    shell.fillStyle(0x3b342c, 1);
    shell.fillCircle(0, 0, 7);
    shell.fillStyle(0xf8f3e6, 1);
    shell.fillCircle(0, 0, 4.2);
    shell.fillStyle(0xffffff, 0.9);
    shell.fillCircle(-1.3, -1.3, 1.5);
    ball.add(shell);
    const flight = { t: 0, trail: 0 };
    this.tweens.add({
      targets: flight,
      t: 1,
      duration: 440,
      ease: 'Quad.out',
      onUpdate: () => {
        const t = flight.t;
        ball.x = Phaser.Math.Linear(startX, hitX, t);
        ball.y = Phaser.Math.Linear(startY, hitY, t) - Math.sin(Math.PI * t) * 150;
        ball.angle = t * 540;
        shadow.x = ball.x;
        shadow.y = Phaser.Math.Linear(516, 350, t);
        if (t - flight.trail > 0.14) {
          flight.trail = t;
          addTrail(this, ball.x, ball.y, 0xffe7a6, 4);
        }
      },
      onComplete: () => {
        if (this.ended) return;
        ring(this, hitX, hitY, 0xfff1b2, 28, 360, 2.6);
        sparkBurst(this, hitX, hitY, 0xfff1b2, 16, 8);
        this.tweens.add({
          targets: [this.enemySprite, this.enemyAura],
          alpha: 0,
          scaleX: 0.18,
          scaleY: 0.18,
          duration: 230,
          ease: 'Quad.in',
          onComplete: () => {
            if (!this.ended) this.enemySprite.setAlpha(0);
          }
        });
        this.tweens.add({
          targets: ball,
          x: landX,
          y: landY,
          angle: 720,
          duration: 190,
          ease: 'Bounce.out',
          onComplete: () => {
            if (this.ended) return;
            shadow.setPosition(landX, 344).setScale(1, 1);
            dustPuff(this, landX, 342, 0xe6d6b8, 0, 6);
            ring(this, landX, 338, 0xfff1b2, 26, 360, 2.4);
          }
        });
      }
    });
    await delay(700);
    for (let i = 0; i < 3; i += 1) {
      audio.playSfx('catchShake');
      ring(this, landX, landY, i === 2 ? 0xffd84a : 0xfff1b2, 24, 280, 2.2);
      this.tweens.add({
        targets: ball,
        angle: ball.angle + (i % 2 === 0 ? 22 : -22),
        duration: 90,
        yoyo: true,
        ease: 'Sine.inOut'
      });
      await delay(190);
    }
    if (caught) {
      audio.playSfx('catchSuccess');
      flashCamera(this, 180, 255, 241, 150);
      ring(this, landX, landY, 0xffd84a, 34, 520, 3.2);
      ring(this, landX, landY, 0xffffff, 20, 420, 2.6);
      for (let i = 0; i < 6; i += 1) {
        const star = this.add.text(landX + Phaser.Math.Between(-82, 82), landY + Phaser.Math.Between(-86, -24), '★', {
          fontFamily: '"STKaiti", "KaiTi", "Kaiti SC", Georgia, serif',
          fontSize: `${18 + (i % 3) * 5}px`,
          color: i % 2 === 0 ? '#f7d74a' : '#fff6cc',
          stroke: '#3b342c',
          strokeThickness: 4
        }).setDepth(22);
        this.tweens.add({
          targets: star,
          y: star.y - 48,
          alpha: 0,
          scale: 1.25,
          duration: 700,
          delay: i * 70,
          onComplete: () => star.destroy()
        });
      }
      this.tweens.add({ targets: ball, y: landY - 14, duration: 160, yoyo: true, ease: 'Quad.out' });
      await delay(600);
      shadow.destroy();
      return;
    }
    audio.playSfx('catchFail');
    ring(this, landX, landY, 0xffffff, 22, 300, 2.6);
    impactBurst(this, landX, landY, 0xffb56b, 50);
    this.tweens.add({
      targets: [ball, shadow],
      alpha: 0,
      duration: 160,
      onComplete: () => {
        ball.destroy();
        shadow.destroy();
      }
    });
  }

  private async usePotion(): Promise<void> {
    if (this.busy || this.ended) return;
    if (state.inventory.potions <= 0) {
      ui.showToast('没有伤药了', 'warn');
      return;
    }
    if (this.player.hp >= this.player.maxHp) {
      ui.showToast('HP 已经是满的', 'warn');
      return;
    }
    this.busy = true;
    ui.hideBattleCommand();
    state.inventory.potions -= 1;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
    audio.playSfx('heal');
    saveNow();
    ui.showBattleMessage(`使用伤药，恢复了 25 点 HP！`);
    ring(this, this.playerSprite.x, this.playerSprite.y - 24, 0x6fd36e, 38, 460, 2.4);
    ring(this, this.playerSprite.x, this.playerSprite.y - 24, 0xd6ffd2, 22, 360, 2);
    for (let i = 0; i < 4; i += 1) {
      const plus = this.add.text(
        this.playerSprite.x + Phaser.Math.Between(-56, 56),
        this.playerSprite.y - Phaser.Math.Between(20, 74),
        '+',
        { fontFamily: '"STKaiti", "KaiTi", "Kaiti SC", Georgia, serif', fontSize: '22px', color: '#a6d77d', stroke: '#3b342c', strokeThickness: 4 }
      ).setOrigin(0.5).setDepth(30);
      this.tweens.add({ targets: plus, y: plus.y - 46, alpha: 0, duration: 560, delay: i * 70, onComplete: () => plus.destroy() });
    }
    ui.pulseBattleCard('player', 'heal');
    this.floatText(this.playerSprite.x, this.playerSprite.y - 120, '+25', '#66c96b');
    ui.updateBattleHP(this.player, this.enemy);
    await delay(700);
    if (this.snapshot.mode === 'wild') {
      if (!this.ended) this.beginPlayerTurn();
      return;
    }
    const alive = await this.enemyTurn();
    if (alive && !this.ended) this.beginPlayerTurn();
  }

  private async tryRun(): Promise<void> {
    if (this.busy || this.ended) return;
    if (this.snapshot.mode !== 'wild') {
      ui.showBattleMessage('训练家对战中不能逃跑，必须用你的队伍战斗到底。');
      return;
    }
    this.busy = true;
    ui.hideBattleCommand();
    ui.showBattleMessage('正在逃跑……');
    await delay(500);
    if (Math.random() < 0.68) {
      this.finishRun();
      return;
    }
    ui.showBattleMessage('没跑掉！对手挡住了退路。');
    await delay(500);
    if (!this.ended) this.beginPlayerTurn();
  }

  private floatText(x: number, y: number, text: string, color: string, big = false): void {
    const label = this.add.text(x, y, text, {
      fontFamily: '"STKaiti", "KaiTi", "Kaiti SC", Georgia, serif',
      fontSize: big ? '46px' : '34px',
      color,
      stroke: '#3b342c',
      strokeThickness: 6
    }).setOrigin(0.5).setDepth(30).setAngle(Phaser.Math.Between(-7, 7));
    this.tweens.add({ targets: label, y: y - 58, alpha: 0, scale: 1.2, duration: 750, ease: 'Quad.out', onComplete: () => label.destroy() });
  }

  private finishWin(title = '战斗胜利！', detail = '', caught = false): void {
    if (this.ended) return;
    this.ended = true;
    this.busy = true;
    audio.playSfx('victory');
    const badge = this.snapshot.badge ?? null;
    const firstBadge = Boolean(badge && !state.badges.includes(badge));
    const finalClear = this.snapshot.finalBattle === true && !hasFlag('gameCleared');
    const defeatedCount = caught ? 1 : this.snapshot.enemyIndex + 1;
    const xpTotal = experienceForEnemyTeam(this.snapshot.enemyTeam, defeatedCount, this.snapshot.mode);
    const growth = grantPartyExperience(state.party, this.snapshot.playerIndex, xpTotal);
    const activeGrowth = growth[this.snapshot.playerIndex];
    state.coins += this.snapshot.rewardCoins;
    this.snapshot.flagsOnWin.forEach((flag) => setFlag(flag));
    if (caught) {
      this.snapshot.catchOnlyFlags?.forEach((flag) => setFlag(flag));
    }
    if (firstBadge && badge) {
      state.badges.push(badge);
    }
    if (finalClear) {
      setFlag('gameCleared');
    }
    if (firstBadge || finalClear) {
      setFlag('endingPending');
    }
    if (activeGrowth?.levelsGained) audio.playSfx('levelUp');
    const levelText = activeGrowth?.levelsGained
      ? ` ${SPECIES[this.player.speciesId].name} 升到了 Lv.${this.player.level}！`
      : '';
    const moveText = activeGrowth?.learnedMoves.length
      ? ` 学会了 ${activeGrowth.learnedMoves.map((move) => move.name).join('、')}！`
      : '';
    const xpText = `获得 ${xpTotal} 经验。${levelText}${moveText}`;
    const rewardText = `${detail || `${SPECIES[this.enemy.speciesId].name} 倒下了！获得 ${this.snapshot.rewardCoins} 金币。`} ${xpText}`;
    const titleText = title === '战斗胜利！'
      ? this.snapshot.mode === 'boss'
        ? this.snapshot.finalBattle
          ? '关都冠军诞生！'
          : '副本 Boss 击破！'
        : this.snapshot.mode === 'gym'
          ? '道馆挑战胜利！'
          : this.snapshot.mode === 'rocket'
            ? '击退火箭队！'
            : '战斗胜利！'
      : title;
    state.pendingToast = finalClear
      ? '你击败了最终守关者，关都冒险圆满落幕！'
      : badge
        ? `获得 ${badgeById(badge)?.name ?? badge}！新的冒险区域已记录。`
      : this.snapshot.mode === 'boss'
        ? '守关者已击破，核心祭坛解除封印！'
        : this.snapshot.mode === 'rocket'
          ? '火箭队逃走了，道路畅通了！'
          : `获得 ${this.snapshot.rewardCoins} 金币与 ${xpTotal} 经验`;
    state.activeBattle = null;
    saveNow();
    ui.updateBattleHP(this.player, this.enemy);
    ui.showBattleResult(true, titleText, rewardText, () => {
      if (firstBadge || finalClear) {
        ui.showEnding(() => {
          ui.hideBattle();
          this.scene.start('WorldScene');
        });
      } else {
        ui.hideBattle();
        this.scene.start('WorldScene');
      }
    });
  }

  private finishRun(): void {
    if (this.ended) return;
    this.ended = true;
    this.busy = true;
    state.activeBattle = null;
    audio.playSfx('run');
    state.pendingToast = '成功逃走，单词经验保留';
    saveNow();
    ui.showBattleResult(false, '成功逃跑', '你带着已经学到的单词离开了战斗。', () => {
      ui.hideBattle();
      this.scene.start('WorldScene');
    });
  }

  private finishLose(reason: string): void {
    if (this.ended) return;
    this.ended = true;
    this.busy = true;
    state.activeBattle = null;
    goToCenter();
    state.pendingToast = '宝可梦恢复了精神，从宝可梦中心重新出发';
    saveNow();
    audio.playSfx('defeat');
    ui.showBattleResult(false, '暂时撤退', `${reason}。乔伊小姐帮你治疗了队伍，单词练习不会丢失。`, () => {
      ui.hideBattle();
      this.scene.start('WorldScene');
    });
  }
}
