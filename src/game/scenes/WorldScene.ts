import Phaser from 'phaser';
import { MAPS, DUNGEON_MAP_IDS } from '../data/maps';
import { SPECIES, TYPE_COLORS } from '../data/species';
import { chapterForMap, WORLDS, worldForMap, wordSourceForMap, wordSourceForModules } from '../data/chapters';
import { CHAPTER_MAINLINES, LEGACY_BADGE_ALIASES, mainlineByMapId } from '../data/chapter-mainline';
import { makeQuestion } from '../core/quiz-engine';
import { InputActions, type InputAction } from '../core/input-actions';
import { flashCamera } from '../core/effects';
import { audio, musicTrackForMap } from '../core/audio-manager';
import {
  allFainted,
  getFirstHealthyIndex,
  goToCenter,
  hasFlag,
  makePokemon,
  markMapVisited,
  markSeen,
  recordAnswer,
  requestSave,
  saveNow,
  setFlag,
  state,
  WORLD_TELEPORT_FLAG
} from '../core/game-state';
import { ui, type MapTravelDestination, type WorldTravelDestination } from '../ui/ui-manager';
import { WorldAtmosphere } from './world-atmosphere';
import { ensureWorldArtTextures, WORLD_ART } from '../art/world-art';
import { ensureGroundTexture } from '../art/ground-art';
import { CHARACTER_BASELINE_Y, CHARACTER_FRAME_HEIGHT } from '../art/character-art';
import type {
  BattleSnapshot,
  EncounterTableEntry,
  MapId,
  NpcDefinition,
  PlayerCharacter,
  PortalDefinition,
  PropDefinition,
  WorldMapDefinition
} from '../types';

const TILE = 48;
const WALK_STEP_MS = 150;
const CHARACTER_SCALE = 0.55;
const CHARACTER_ORIGIN_Y = CHARACTER_BASELINE_Y / CHARACTER_FRAME_HEIGHT;
const CHARACTER_SHADOW_OFFSET_Y = 4;
const BLOCKED = new Set(['T', 'w', 'B', 'W', 'R', '#', 'S']);
const COLLIDE_PROPS = new Set(['sign', 'rock', 'cave', 'waygate', 'altar']);
const CAVE_MAP_IDS = new Set<MapId>(DUNGEON_MAP_IDS);
const HERO_SHEET: Record<PlayerCharacter, string> = {
  red: 'hero_red',
  misty: 'npc_misty',
  may: 'hero_may',
  brendan: 'hero_brendan'
};
const NPC_SHEET: Record<string, string> = {
  mom: 'npc_mom',
  man: 'npc_youngster',
  misty: 'npc_misty',
  oak: 'npc_oak',
  blue: 'npc_blue',
  youngster: 'npc_youngster',
  bugcatcher: 'npc_bugcatcher',
  nurse: 'npc_nurse',
  shopkeeper: 'npc_clerk',
  rocket: 'npc_rocket',
  girl: 'npc_girl',
  brock: 'npc_brock',
  sign: 'sign'
};
const TRAINER_SPRITE: Record<string, string> = {
  blue: 'trainer_blue',
  youngster: 'trainer_youngster',
  bugcatcher: 'trainer_bugcatcher',
  rocket: 'trainer_rocketgrunt',
  brock: 'trainer_brock',
  nurse: 'trainer_nurse',
  girl: 'trainer_may',
  misty: 'trainer_misty',
  man: 'trainer_man',
  mom: 'trainer_mom-johto'
};
const CENTER_MAPS = new Set<MapId>([
  'centerPallet',
  'centerViridian',
  'centerPewter',
  ...CHAPTER_MAINLINES.map((mainline) => mainline.centerMapId)
]);
const MAP_TRAVEL_POINTS: Array<{
  id: MapId;
  label: string;
  kind: MapTravelDestination['kind'];
  x: number;
  y: number;
}> = [
  { id: 'pallet', label: '真新镇', kind: 'town', x: 13, y: 12 },
  { id: 'centerPallet', label: '真新宝可梦中心', kind: 'center', x: 13, y: 13 },
  { id: 'viridian', label: '常磐市', kind: 'town', x: 13, y: 10 },
  { id: 'centerViridian', label: '常磐宝可梦中心', kind: 'center', x: 13, y: 13 },
  { id: 'pewter', label: '尼比市', kind: 'town', x: 13, y: 7 },
  { id: 'centerPewter', label: '尼比宝可梦中心', kind: 'center', x: 13, y: 13 },
  ...CHAPTER_MAINLINES.flatMap((mainline) => [
    { id: mainline.cityMapId, label: mainline.cityName, kind: 'town' as const, x: 13, y: 12 },
    { id: mainline.centerMapId, label: `${mainline.cityName}宝可梦中心`, kind: 'center' as const, x: 13, y: 13 }
  ])
];

export interface WildSpawn {
  id: string;
  x: number;
  y: number;
  entry: EncounterTableEntry;
  level: number;
  sprite?: Phaser.GameObjects.Sprite;
  label?: Phaser.GameObjects.Text;
  shadow?: Phaser.GameObjects.Ellipse;
}

interface GrassBlade {
  front: boolean;
  x: number;
  y: number;
  height: number;
  width: number;
  lean: number;
  shade: number;
  sway: number;
}

interface GrassTileVisual {
  x: number;
  y: number;
  px: number;
  py: number;
  back: Phaser.GameObjects.Graphics;
  front: Phaser.GameObjects.Graphics;
  blades: GrassBlade[];
  bendX: number;
  bendY: number;
  impactUntil: number;
  phase: number;
  lastDrawnAt: number;
}

export class WorldScene extends Phaser.Scene {
  private map!: WorldMapDefinition;
  private player!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private npcSprites = new Map<string, Phaser.GameObjects.Sprite>();
  wildSpawns: WildSpawn[] = [];
  private inputActions: InputActions | null = null;
  private moving = false;
  private transitioning = false;
  private facing: 'up' | 'down' | 'left' | 'right' = 'down';
  private focusedNpc: NpcDefinition | null = null;
  private mapNameEl: Phaser.GameObjects.Text | null = null;
  private heroSheet = 'hero_red';
  private buildingPlates: Array<{
    text: Phaser.GameObjects.Text;
    worldX: number;
    aboveY: number;
    belowY: number;
    span: number;
  }> = [];
  private npcLabels: Array<{
    text: Phaser.GameObjects.Text;
    worldX: number;
    aboveY: number;
    belowY: number;
    span: number;
  }> = [];
  private grassTiles: GrassTileVisual[] = [];
  private grassTileByKey = new Map<string, GrassTileVisual>();
  private challengersEngaged = new Set<string>();
  private challengePending = false;
  private challengeWatcher: Phaser.Time.TimerEvent | null = null;
  private waygateGraphics: Phaser.GameObjects.Image[] = [];
  private atmosphere: WorldAtmosphere | null = null;

  constructor() {
    super('WorldScene');
  }

  create(): void {
    const pendingToast = state.pendingToast;
    state.pendingToast = null;
    ui.clearToasts();
    audio.syncFromSettings();
    this.moving = false;
    this.transitioning = false;
    this.facing = state.facing;
    this.heroSheet = HERO_SHEET[state.playerCharacter] ?? HERO_SHEET.red;
    this.wildSpawns.length = 0;
    this.npcSprites.clear();
    this.buildingPlates.length = 0;
    this.npcLabels.length = 0;
    this.grassTiles.length = 0;
    this.grassTileByKey.clear();
    this.challengersEngaged.clear();
    this.challengePending = false;
    this.challengeWatcher?.remove(false);
    this.challengeWatcher = null;
    this.waygateGraphics.length = 0;
    this.map = MAPS[state.currentMap];
    if (!this.map) {
      state.currentMap = 'pallet';
      state.playerX = 13;
      state.playerY = 12;
      this.map = MAPS.pallet;
    }
    markMapVisited(state.currentMap);
    audio.play(musicTrackForMap(state.currentMap));
    audio.setAmbience(state.currentMap);

    state.playerX = Phaser.Math.Clamp(state.playerX, 1, this.map.width - 2);
    state.playerY = Phaser.Math.Clamp(state.playerY, 1, this.map.height - 2);
    this.ensureSafeSpawn();

    this.cameras.main.setBackgroundColor('#78b6ae');
    ensureWorldArtTextures(this);
    this.drawTerrain();
    this.drawScenery();
    this.drawBuildings();
    this.drawProps();
    this.createNpcs();
    this.createWildSpawns();
    this.createPlayer();
    this.setupCamera();
    this.setupInput();
    this.atmosphere?.destroy();
    this.atmosphere = new WorldAtmosphere(this);
    this.atmosphere.create(state.currentMap);

    ui.showHUD();
    this.refreshHud();
    ui.bindHUD(this.controlHandlers());
    ui.showWorldControls(this.controlHandlers());
    ui.showAreaBanner(state.currentMap, this.map.name, this.map.subtitle);

    this.cameras.main.fadeIn(220, 244, 232, 200);
    if (pendingToast) {
      ui.showToast(pendingToast, 'good');
    }
    this.time.delayedCall(320, () => {
      if (state.flags.endingPending && !ui.isModalOpen) {
        ui.showEnding(() => undefined);
      }
    });
    this.challengeWatcher = this.time.addEvent({
      delay: 600,
      loop: true,
      callback: () => {
        void this.maybeTriggerTrainerChallenge();
      }
    });
    saveNow();
  }

  private refreshHud(): void {
    ui.updateHUD(this.map.name, this.map.subtitle);
  }

  private setupCamera(): void {
    const worldWidth = this.map.width * TILE;
    const worldHeight = this.map.height * TILE;
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.18, 0.18, 0, 24);
    this.cameras.main.setDeadzone(180, 90);
  }

  private setupInput(): void {
    this.inputActions?.destroy();
    this.inputActions = new InputActions(this, {
      move_up: () => { void this.tryMove(0, -1); },
      move_down: () => { void this.tryMove(0, 1); },
      move_left: () => { void this.tryMove(-1, 0); },
      move_right: () => { void this.tryMove(1, 0); },
      interact: () => { void this.interact(); },
      dex: () => this.openMenu(() => ui.showDex()),
      pokedex: () => this.openMenu(() => ui.showPokemonDex()),
      party: () => this.openMenu(() => ui.showParty()),
      bag: () => this.openMenu(() => ui.showBag()),
      map: () => this.openMenu(() => ui.showMap({
        destinations: this.mapTravelDestinations(),
        onTravel: (mapId) => { this.travelTo(mapId); },
        worlds: this.worldTravelDestinations(),
        worldTeleportUnlocked: hasFlag(WORLD_TELEPORT_FLAG),
        onTravelWorld: (worldId) => { this.travelToWorld(worldId); }
      })),
      settings: () => this.openMenu(() => ui.showSettings()),
      cancel: () => { ui.dismissTopModal(); }
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.inputActions?.destroy();
      this.inputActions = null;
      this.challengeWatcher?.remove(false);
      this.challengeWatcher = null;
      this.atmosphere?.destroy();
      this.atmosphere = null;
      this.buildingPlates.length = 0;
      this.npcLabels.length = 0;
      this.grassTiles.length = 0;
      this.grassTileByKey.clear();
      this.clearWaygateGraphics();
    });
  }

  private controlHandlers(): { onAction: (action: InputAction) => void } {
    return { onAction: (action) => this.inputActions?.trigger(action) };
  }

  private openMenu(open: () => void): void {
    if (this.transitioning || this.moving || ui.isAnyOverlayOpen) return;
    open();
  }

  private heldDirection(): { dx: number; dy: number } | null {
    if (this.inputActions?.isDown('move_left')) return { dx: -1, dy: 0 };
    if (this.inputActions?.isDown('move_right')) return { dx: 1, dy: 0 };
    if (this.inputActions?.isDown('move_up')) return { dx: 0, dy: -1 };
    if (this.inputActions?.isDown('move_down')) return { dx: 0, dy: 1 };
    return null;
  }

  private continueWalkingIfHeld(): void {
    const direction = this.heldDirection();
    if (!direction) {
      this.playHeroFacing(false);
      return;
    }
    void this.tryMove(direction.dx, direction.dy);
  }

  private tileAt(x: number, y: number): string {
    return this.map.terrain[y]?.[x] ?? 'T';
  }

  private npcAt(x: number, y: number): NpcDefinition | undefined {
    return this.map.npcs.find((npc) => npc.x === x && npc.y === y);
  }

  private propAt(x: number, y: number) {
    return this.map.props.find((prop) => prop.x === x && prop.y === y);
  }

  private portalAt(x: number, y: number): PortalDefinition | undefined {
    return this.map.portals.find((portal) => portal.x === x && portal.y === y);
  }

  private wildSpawnAt(x: number, y: number): WildSpawn | undefined {
    return this.wildSpawns.find((spawn) => spawn.x === x && spawn.y === y);
  }

  private isWalkable(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return false;
    if (BLOCKED.has(this.tileAt(x, y))) return false;
    if (this.npcAt(x, y)) return false;
    if (this.wildSpawnAt(x, y)) return false;
    const prop = this.propAt(x, y);
    if (prop && COLLIDE_PROPS.has(prop.kind)) return false;
    return true;
  }

  private ensureSafeSpawn(): void {
    if (this.isWalkable(state.playerX, state.playerY) && !this.portalAt(state.playerX, state.playerY)) return;

    const queue: Array<{ x: number; y: number }> = [{ x: state.playerX, y: state.playerY }];
    const seen = new Set<string>([`${state.playerX},${state.playerY}`]);
    const offsets = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0]
    ] as const;

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (this.isWalkable(current.x, current.y) && !this.portalAt(current.x, current.y)) {
        state.playerX = current.x;
        state.playerY = current.y;
        return;
      }

      offsets.forEach(([dx, dy]) => {
        const x = current.x + dx;
        const y = current.y + dy;
        const key = `${x},${y}`;
        if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height || seen.has(key)) return;
        seen.add(key);
        queue.push({ x, y });
      });
    }
  }

  private drawTerrain(): void {
    const key = ensureGroundTexture(this, this.map, TILE);
    this.add.image(0, 0, key)
      .setOrigin(0)
      .setDisplaySize(this.map.width * TILE, this.map.height * TILE)
      .setDepth(0);
  }

  private tileHash(x: number, y: number, salt = 0): number {
    let h = Math.imul(x + 0x9e37, 0x85ebca6b) ^ Math.imul(y + 0x7f4a, 0xc2b2ae35) ^ salt;
    h = Math.imul(h ^ (h >>> 15), 0x2545f491);
    return (h ^ (h >>> 13)) >>> 0;
  }

  private pickTile(x: number, y: number, keys: string[], salt = 0): string {
    const usable = keys.filter((key) => this.textures.exists(key));
    if (usable.length === 0) return keys[0];
    return usable[this.tileHash(x, y, salt) % usable.length];
  }

  private isTreeAt(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return false;
    const tile = this.tileAt(x, y);
    return tile === 'T' || tile === '#';
  }

  private drawWaterEdge(g: Phaser.GameObjects.Graphics, x: number, y: number, px: number, py: number): void {
    const isWater = (tx: number, ty: number): boolean => {
      if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return false;
      return this.tileAt(tx, ty) === 'w';
    };
    const half = TILE / 2;
    const phase = ((x * 7 + y * 13) % 7) * 0.37;
    const edges = [
      { open: !isWater(x, y - 1), side: 'top' },
      { open: !isWater(x, y + 1), side: 'bottom' },
      { open: !isWater(x - 1, y), side: 'left' },
      { open: !isWater(x + 1, y), side: 'right' }
    ] as const;
    const alongAt = (index: number, total: number): number => -half - 1 + (index / (total - 1)) * (TILE + 2);
    const pointAt = (side: 'top' | 'bottom' | 'left' | 'right', along: number, inset: number): { x: number; y: number } => {
      if (side === 'top') return { x: px + along, y: py - half + inset };
      if (side === 'bottom') return { x: px + along, y: py + half - inset };
      if (side === 'left') return { x: px - half + inset, y: py + along };
      return { x: px + half - inset, y: py + along };
    };

    edges.forEach(({ open, side }) => {
      if (!open) return;
      const shoreOuter = Array.from({ length: 11 }, (_, index) => pointAt(side, alongAt(index, 11), -1.8));
      const wetInner = Array.from({ length: 11 }, (_, index) => {
        const along = alongAt(index, 11);
        return pointAt(side, along, 1.4 + Math.sin((along / TILE) * Math.PI * 2 + phase) * 0.7);
      }).reverse();
      g.fillStyle(0xf4e3bd, 0.66);
      g.fillPoints([...shoreOuter, ...wetInner], true);

      const shallowOuter = Array.from({ length: 11 }, (_, index) => {
        const along = alongAt(index, 11);
        return pointAt(side, along, 0.5 + Math.sin((along / TILE) * Math.PI * 2 + phase) * 0.8);
      });
      const shallowInner = Array.from({ length: 11 }, (_, index) => {
        const along = alongAt(index, 11);
        return pointAt(side, along, 12.5 + Math.sin((along / TILE) * Math.PI * 2 + phase + 0.9) * 2.7);
      }).reverse();
      g.fillStyle(0xbfe1d5, 0.9);
      g.fillPoints([...shallowOuter, ...shallowInner], true);

      const midOuter = Array.from({ length: 11 }, (_, index) => {
        const along = alongAt(index, 11);
        return pointAt(side, along, 2.6 + Math.sin((along / TILE) * Math.PI * 2 + phase + 0.5) * 0.9);
      });
      const midInner = Array.from({ length: 11 }, (_, index) => {
        const along = alongAt(index, 11);
        return pointAt(side, along, 7.4 + Math.sin((along / TILE) * Math.PI * 2 + phase + 1.6) * 1.7);
      }).reverse();
      g.fillStyle(0x9fd3ca, 0.56);
      g.fillPoints([...midOuter, ...midInner], true);

      const ripple = Array.from({ length: 13 }, (_, index) => {
        const along = alongAt(index, 13);
        return pointAt(side, along, 14.5 + Math.sin((along / TILE) * Math.PI * 2 + phase + 2.2) * 2.1);
      });
      g.lineStyle(2.4, 0x4c8f93, 0.48);
      g.strokePoints(ripple, false);
      const glimmer = Array.from({ length: 9 }, (_, index) => {
        const along = alongAt(index + 1, 11);
        return pointAt(side, along, 9.4 + Math.sin((along / TILE) * Math.PI * 2 + phase + 1.2) * 1.2);
      });
      g.lineStyle(1.6, 0xfff9e8, 0.38);
      g.strokePoints(glimmer, false);

      [2, 6].forEach((start) => {
        const foam = Array.from({ length: 3 }, (_, offset) => {
          const along = alongAt(start + offset, 11);
          return pointAt(side, along, 4.8 + Math.sin((along / TILE) * Math.PI * 2 + phase + offset) * 0.8);
        });
        g.lineStyle(2.2, 0xfff9e8, 0.62);
        g.strokePoints(foam, false);
      });
    });
  }

  private drawScenery(): void {
    if (this.map.isIndoor || CAVE_MAP_IDS.has(this.map.id)) return;
    const shades = this.add.graphics().setDepth(3);
    for (let y = 0; y < this.map.height; y += 1) {
      for (let x = 0; x < this.map.width; x += 1) {
        const tile = this.tileAt(x, y);
        const px = x * TILE + TILE / 2;
        const py = y * TILE + TILE / 2;
        const hash = this.tileHash(x, y);

        if (tile === 'T' || tile === '#') {
          const treeKey = WORLD_ART.trees[this.tileHash(x, y, 23) % WORLD_ART.trees.length];
          this.add.image(px, py + 5, treeKey)
            .setOrigin(0.5, 0.86)
            .setDisplaySize(88, 102)
            .setDepth(py + 20);
          if (!this.isTreeAt(x, y + 1)) {
            shades.fillStyle(0x5a4a36, 0.2);
            shades.fillEllipse(px, py + TILE * 0.38, TILE * 0.98, 15);
          }
        }

        if (tile === 'G') {
          this.createGrassTilePatch(x, y, px, py, hash);
        }

        if (tile === 'f' && (x * 7 + y * 11) % 5 === 0) {
          const offsetX = ((hash >> 4) % 11) - 5;
          const offsetY = ((hash >> 8) % 9) - 4;
          const flower = this.add.image(px + offsetX, py + 8 + offsetY, WORLD_ART.flowers[hash % WORLD_ART.flowers.length])
            .setDisplaySize(32, 30)
            .setDepth(2)
            .setOrigin(0.5, 0.88);
          flower.setFlipX((hash & 4) === 4);
        }
      }
    }
  }

  private createGrassTilePatch(x: number, y: number, px: number, py: number, hash: number): void {
    let seed = (hash ^ 0x9e3779b9) >>> 0;
    const random = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const blades: GrassBlade[] = [];
    for (let index = 0; index < 14; index += 1) {
      const front = index >= 7;
      blades.push({
        front,
        x: -23 + random() * 46,
        y: front ? -2 + random() * 23 : -19 + random() * 25,
        height: 12 + random() * 16,
        width: 2 + Math.floor(random() * 2),
        lean: -4 + random() * 8,
        shade: Math.floor(random() * 4),
        sway: random() * Math.PI * 2
      });
    }
    const tile: GrassTileVisual = {
      x,
      y,
      px,
      py,
      back: this.add.graphics().setDepth(py - 2),
      front: this.add.graphics().setDepth(py + 12),
      blades,
      bendX: 0,
      bendY: 0,
      impactUntil: 0,
      phase: random() * Math.PI * 2,
      lastDrawnAt: -1000
    };
    this.grassTiles.push(tile);
    this.grassTileByKey.set(`${x},${y}`, tile);
    this.drawGrassTile(tile, this.time.now);
  }

  private drawGrassTile(tile: GrassTileVisual, time: number): void {
    const shades = [0x69977a, 0x7ca684, 0x91b48d, 0xb8ce9f];
    const impact = Phaser.Math.Clamp((tile.impactUntil - time) / 420, 0, 1);
    const playerInTile = state.playerX === tile.x && state.playerY === tile.y;
    tile.back.clear();
    tile.front.clear();

    tile.blades.forEach((blade) => {
      const graphics = blade.front ? tile.front : tile.back;
      const ease = Math.pow(impact, 1.5) * (0.55 + blade.height / 42);
      const idle = Math.sin(time * 0.0022 + tile.phase + blade.sway) * (playerInTile ? 1.4 : 0.55);
      const bendX = tile.bendX * ease + idle;
      const bendY = tile.bendY * ease;
      const baseX = tile.px + blade.x;
      const baseY = tile.py + blade.y;
      const midX = baseX + blade.lean * 0.45 + bendX * 0.38;
      const midY = baseY - blade.height * 0.56 + bendY * 0.35;
      const tipX = baseX + blade.lean + bendX;
      const tipY = baseY - blade.height + bendY;
      const color = shades[blade.shade];

      graphics.lineStyle(blade.width + 1, 0x51705a, 0.1);
      graphics.beginPath();
      graphics.moveTo(baseX, baseY);
      graphics.lineTo(midX, midY);
      graphics.lineTo(tipX, tipY);
      graphics.strokePath();
      graphics.lineStyle(blade.width, color, 1);
      graphics.beginPath();
      graphics.moveTo(baseX, baseY);
      graphics.lineTo(midX, midY);
      graphics.lineTo(tipX, tipY);
      graphics.strokePath();
    });
    tile.lastDrawnAt = time;
  }

  private drawTile(g: Phaser.GameObjects.Graphics, x: number, y: number, tile: string): void {
    const px = x * TILE;
    const py = y * TILE;
    const seed = (x * 37 + y * 71) % 11;

    if (this.map.isIndoor) {
      g.fillStyle(tile === 'D' ? 0xd9c49b : 0xf7ecd1, 1);
      g.fillRect(px, py, TILE, TILE);
      g.lineStyle(1, 0xdcc8a1, 0.65);
      g.strokeRect(px, py, TILE, TILE);
      if (tile === 'W') {
        g.fillStyle(0x8d765d, 1);
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle(0xb79c78, 1);
        g.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
        g.lineStyle(2, 0x5d4938, 1);
        g.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
      }
      if (tile === 'D') {
        g.fillStyle(0xa46d43, 1);
        g.fillRect(px + 7, py + 2, TILE - 14, TILE - 2);
        g.lineStyle(3, 0x5d402d, 1);
        g.strokeRect(px + 7, py + 2, TILE - 14, TILE - 2);
        g.fillStyle(0xd5a649, 1);
        g.fillCircle(px + TILE - 15, py + 25, 3);
      }
      return;
    }

    if (CAVE_MAP_IDS.has(this.map.id)) {
      g.fillStyle(tile === 'R' ? 0x765f4d : 0xa38c70, 1);
      g.fillRect(px, py, TILE, TILE);
      if (tile === 'R') {
        g.fillStyle(0x5a4638, 1);
        g.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
        g.lineStyle(3, 0x49392e, 1);
        g.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        g.lineStyle(2, 0x9a7d61, 0.8);
        g.lineBetween(px + 10, py + 12, px + 31, py + 39);
      } else {
        g.fillStyle(seed % 3 === 0 ? 0x947b62 : 0xa38c70, 1);
        g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
        g.fillStyle(0xd1b996, 0.5);
        g.fillCircle(px + 13 + seed, py + 14, 2);
        g.fillCircle(px + 33, py + 31 - seed, 2);
      }
      return;
    }

    if (tile === 'w') {
      g.fillStyle(0x72b3b3, 1);
      g.fillRect(px, py, TILE, TILE);
      g.lineStyle(3, 0x4c8f93, 0.76);
      g.beginPath();
      g.arc(px + 12, py + 16, 9, 0.2, Math.PI - 0.2, false);
      g.strokePath();
      g.beginPath();
      g.arc(px + 34, py + 35, 9, Math.PI + 0.2, Math.PI * 2 - 0.2, false);
      g.strokePath();
      return;
    }

    if (tile === 'T') {
      g.fillStyle(0x90b575, 1);
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle(0x8f6845, 1);
      g.fillRect(px + 20, py + 29, 8, 16);
      g.lineStyle(3, 0x5a4533, 1);
      g.strokeRect(px + 20, py + 29, 8, 16);
      g.fillStyle(0x629158, 1);
      g.fillCircle(px + 24, py + 21, 21);
      g.lineStyle(4, 0x516b43, 1);
      g.strokeCircle(px + 24, py + 21, 21);
      g.fillStyle(0x87ad6a, 1);
      g.fillCircle(px + 18, py + 16, 9);
      g.fillCircle(px + 31, py + 17, 8);
      return;
    }

    if (tile === 'B' || tile === 'D') {
      g.fillStyle(0xa9c388, 1);
      g.fillRect(px, py, TILE, TILE);
      return;
    }

    if (tile === 'p') {
      g.fillStyle(0xe6cd98, 1);
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle(0xd4b57b, 1);
      g.fillRect(px, py, TILE, 2);
      g.fillRect(px, py, 2, TILE);
      g.fillStyle(0xc3a36b, 0.55);
      g.fillCircle(px + 10 + seed, py + 18, 2);
      g.fillCircle(px + 36, py + 34 - seed, 2);
      return;
    }

    if (tile === 'f') {
      g.fillStyle(0xa5bf82, 1);
      g.fillRect(px, py, TILE, TILE);
      const flowerColors = [0xd97a66, 0xe3bd68, 0xfff5df, 0xc399b0];
      for (let i = 0; i < 3; i += 1) {
        const fx = px + 9 + ((seed + i * 13) % 30);
        const fy = py + 10 + ((seed + i * 17) % 28);
        g.fillStyle(flowerColors[(seed + i) % flowerColors.length], 1);
        g.fillCircle(fx, fy, 3.6);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(fx, fy, 1.2);
      }
      return;
    }

    if (tile === 'G') {
      g.fillStyle(0x6f9a5d, 1);
      g.fillRect(px, py, TILE, TILE);
      g.lineStyle(3, 0x4f7447, 1);
      for (let i = 0; i < 4; i += 1) {
        const bx = px + 7 + i * 10 + (seed % 3);
        g.beginPath();
        g.moveTo(bx, py + 43);
        g.lineTo(bx + 3, py + 23);
        g.lineTo(bx + 7, py + 43);
        g.strokePath();
      }
      return;
    }

    g.fillStyle(0xa5bf82, 1);
    g.fillRect(px, py, TILE, TILE);
    g.lineStyle(2, 0x7c9d68, 0.48);
    g.lineBetween(px + 8, py + 38, px + 14, py + 30);
    g.lineBetween(px + 35, py + 36, px + 39, py + 27);
  }

  private drawBuildings(): void {
    const buildingKeys: Record<string, string> = {
      house: WORLD_ART.buildings.house,
      lab: WORLD_ART.buildings.lab,
      center: WORLD_ART.buildings.center,
      mart: WORLD_ART.buildings.mart,
      gym: WORLD_ART.buildings.gym,
      museum: WORLD_ART.buildings.museum
    };
    const accentByStyle: Record<string, number> = {
      house: 0xc85f4a,
      lab: 0x4b9ea6,
      center: 0xc85f4a,
      mart: 0x5c8d98,
      gym: 0xbba77e,
      museum: 0xd5a649
    };
    this.map.buildings.forEach((building) => {
      const px = building.x * TILE;
      const py = building.y * TILE;
      const w = building.w * TILE;
      const h = building.h * TILE;
      const key = buildingKeys[building.style] ?? WORLD_ART.buildings.house;
      const centerX = px + w / 2;
      const bottom = py + h - 6;
      const scale = Math.min((w - 10) / 600, (h + 80) / 430);
      const displayWidth = 600 * scale;
      const displayHeight = 430 * scale;
      const accent = accentByStyle[building.style] ?? accentByStyle.house;

      const base = this.add.graphics().setDepth(4 + building.y);
      base.fillStyle(0xffe5a3, 0.1);
      base.fillEllipse(centerX, bottom - 10, w * 0.94, 34);
      base.fillStyle(0x72563d, 0.2);
      base.fillEllipse(centerX, bottom + 2, w * 0.86, 18);
      base.fillStyle(0xcbb894, 1);
      base.fillRect(px + w * 0.08, bottom - 5, w * 0.84, 9);
      base.fillStyle(0xf1dfbb, 0.92);
      base.fillRect(px + w * 0.08 + 2, bottom - 5, w * 0.84 - 4, 3);
      base.lineStyle(2, 0x5f4a38, 0.72);
      base.strokeRect(px + w * 0.08, bottom - 5, w * 0.84, 9);

      const stepWidth = Math.max(58, Math.min(110, w * 0.26));
      base.fillStyle(0xd4c099, 1);
      base.fillRect(centerX - stepWidth / 2 - 9, bottom + 10, stepWidth + 18, 7);
      base.lineStyle(2, 0x5f4a38, 0.78);
      base.strokeRect(centerX - stepWidth / 2 - 9, bottom + 10, stepWidth + 18, 7);
      base.fillStyle(0xe9d6b0, 1);
      base.fillRect(centerX - stepWidth / 2, bottom + 3, stepWidth, 7);
      base.fillStyle(0xf8ebcd, 0.9);
      base.fillRect(centerX - stepWidth / 2 + 3, bottom + 3, stepWidth - 6, 2);
      base.lineStyle(2, 0x5f4a38, 0.86);
      base.strokeRect(centerX - stepWidth / 2, bottom + 3, stepWidth, 7);

      if (building.style !== 'gym' && building.style !== 'museum') {
        const planterWidth = Math.max(28, Math.min(54, w * 0.16));
        [centerX - stepWidth / 2 - planterWidth - 12, centerX + stepWidth / 2 + 12].forEach((planterX) => {
          base.fillStyle(0x95633d, 1);
          base.fillRect(planterX, bottom + 2, planterWidth, 8);
          base.fillStyle(0xc78e5c, 0.9);
          base.fillRect(planterX + 2, bottom + 2, planterWidth - 4, 2);
          base.lineStyle(2, 0x5f4a38, 0.78);
          base.strokeRect(planterX, bottom + 2, planterWidth, 8);
          base.fillStyle(0x4d8746, 0.95);
          base.fillCircle(planterX + planterWidth * 0.24, bottom, 4);
          base.fillCircle(planterX + planterWidth * 0.74, bottom + 1, 4);
          base.fillStyle(accent, 0.95);
          base.fillCircle(planterX + planterWidth * 0.48, bottom - 4, 3.2);
          base.fillStyle(0xf5d25a, 1);
          base.fillCircle(planterX + planterWidth * 0.82, bottom - 3, 2.4);
        });
      }

      const image = this.add.image(centerX, bottom, key)
        .setOrigin(0.5, 1)
        .setDisplaySize(displayWidth, displayHeight)
        .setDepth(5 + building.y);

      const spriteTop = bottom - displayHeight;
      const plate = this.add.text(0, 0, building.label, {
        fontFamily: 'STKaiti, KaiTi, "Microsoft YaHei", serif',
        fontSize: '13px',
        color: '#3b342c',
        backgroundColor: 'rgba(255, 248, 232, 0.94)',
        padding: { x: 6, y: 3 },
        stroke: '#fff8e8',
        strokeThickness: 2,
        align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(2000);
      plate.setWordWrapWidth(w - 18);
      this.buildingPlates.push({
        text: plate,
        worldX: px + w / 2,
        aboveY: spriteTop - 12,
        belowY: spriteTop + 20,
        span: w / 2 + 24
      });
    });
  }

  private updateBuildingPlates(): void {
    const cam = this.cameras.main;
    const top = 78;
    const bottom = cam.height - 96;
    this.buildingPlates.forEach(({ text, worldX, aboveY, belowY, span }) => {
      const screenX = worldX - cam.scrollX;
      const aboveScreenY = aboveY - cam.scrollY;
      const belowScreenY = belowY - cam.scrollY;
      const anchorY = aboveScreenY >= top ? aboveScreenY : belowScreenY;
      const visible = screenX > -span - 80 && screenX < cam.width + span + 80 && anchorY > -160 && anchorY < cam.height + 160;
      text.setVisible(visible);
      if (!visible) return;
      text.setPosition(
        Phaser.Math.Clamp(screenX, 70, cam.width - 70),
        Phaser.Math.Clamp(anchorY, top, bottom)
      );
    });
  }

  private updateNpcLabels(): void {
    const cam = this.cameras.main;
    const top = 84;
    const bottom = cam.height - 96;
    this.npcLabels.forEach(({ text, worldX, aboveY, belowY, span }) => {
      const screenX = worldX - cam.scrollX;
      const aboveScreenY = aboveY - cam.scrollY;
      const belowScreenY = belowY - cam.scrollY;
      const anchorY = aboveScreenY >= top ? aboveScreenY : belowScreenY;
      const visible = screenX > -span - 80 && screenX < cam.width + span + 80 && anchorY > -160 && anchorY < cam.height + 160;
      text.setVisible(visible);
      if (!visible) return;
      text.setPosition(
        Phaser.Math.Clamp(screenX, 50, cam.width - 50),
        Phaser.Math.Clamp(anchorY, top, bottom)
      );
    });
  }

  private drawProps(): void {
    this.clearWaygateGraphics();
    this.map.props.forEach((prop) => {
      const px = prop.x * TILE + TILE / 2;
      const py = prop.y * TILE + TILE / 2;
      if (prop.kind === 'waygate') {
        this.drawWaygate(px, py);
        return;
      }
      if (prop.kind === 'sign') {
        this.add.image(px, py + 24, WORLD_ART.props.sign)
          .setOrigin(0.5, 1)
          .setDisplaySize(46, 51)
          .setDepth(py + 2);
      } else if (prop.kind === 'flower') {
        const variant = (prop.x * 7 + prop.y * 13) % WORLD_ART.flowers.length;
        this.add.image(px, py + 24, WORLD_ART.flowers[variant])
          .setOrigin(0.5, 1)
          .setDisplaySize(54, 50)
          .setDepth(py + 2);
      } else if (prop.kind === 'rock') {
        const variant = (prop.x * 5 + prop.y * 11) % WORLD_ART.rocks.length;
        this.add.image(px, py + 24, WORLD_ART.rocks[variant])
          .setOrigin(0.5, 1)
          .setDisplaySize(60, 46)
          .setDepth(py + 2);
      } else if (prop.kind === 'lamp') {
        this.add.image(px, py + 24, WORLD_ART.props.lamp)
          .setOrigin(0.5, 1)
          .setDisplaySize(40, 64)
          .setDepth(py + 2);
      } else if (prop.kind === 'cave') {
        this.add.image(px, py + 32, WORLD_ART.props.cave)
          .setOrigin(0.5, 1)
          .setDisplaySize(98, 94)
          .setDepth(py + 2);
      } else if (prop.kind === 'altar') {
        const unlocked =
          (!prop.requireFlag || hasFlag(prop.requireFlag)) &&
          (!prop.requireFlags || prop.requireFlags.every((flag) => hasFlag(flag)));
        const claimed = Boolean(prop.setFlag && hasFlag(prop.setFlag));
        const key = claimed
          ? WORLD_ART.props.altar.claimed
          : unlocked
            ? WORLD_ART.props.altar.unlocked
            : WORLD_ART.props.altar.locked;
        this.add.image(px, py + 34, key)
          .setOrigin(0.5, 1)
          .setDisplaySize(118, 110)
          .setDepth(py + 2);
      }
    });
  }

  private clearWaygateGraphics(): void {
    this.waygateGraphics.forEach((image) => image.destroy());
    this.waygateGraphics.length = 0;
  }

  private refreshWaygates(): void {
    this.clearWaygateGraphics();
    this.map.props.forEach((prop) => {
      if (prop.kind !== 'waygate') return;
      this.drawWaygate(prop.x * TILE + TILE / 2, prop.y * TILE + TILE / 2);
    });
  }

  private drawWaygate(px: number, py: number): void {
    const unlocked = hasFlag(WORLD_TELEPORT_FLAG);
    const key = unlocked ? WORLD_ART.props.waygate.unlocked : WORLD_ART.props.waygate.locked;
    const image = this.add.image(px, py + 32, key)
      .setOrigin(0.5, 1)
      .setDisplaySize(110, 121)
      .setDepth(py + 2);
    this.waygateGraphics.push(image);
  }
  private createNpcs(): void {
    this.map.npcs.forEach((npc) => {
      const px = npc.x * TILE + TILE / 2;
      const py = npc.y * TILE + TILE / 2;
      const sheet = NPC_SHEET[npc.sprite] ?? 'npc_youngster';
      if (npc.sprite === 'sign') return;
      const sprite = this.add.sprite(px, py, sheet, 0);
      sprite.setOrigin(0.5, CHARACTER_ORIGIN_Y);
      sprite.setScale(CHARACTER_SCALE);
      sprite.setDepth(py);
      const shadow = this.add.ellipse(px, py + CHARACTER_SHADOW_OFFSET_Y, 40, 13, 0x5a4a36, 0.23).setDepth(py - 1);
      sprite.setData('shadow', shadow);
      this.npcSprites.set(npc.id, sprite);
      const isDone = npc.setFlag ? hasFlag(npc.setFlag) : false;
      const label = this.add.text(0, 0, isDone ? npc.name : `${npc.name}${npc.action === 'trainer' || npc.action === 'rocket' || npc.action === 'brock' || npc.action === 'boss' ? ' !' : ''}`, {
        fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
        fontSize: '11px',
        color: '#3b342c',
        backgroundColor: 'rgba(255, 248, 232, 0.9)',
        padding: { x: 4, y: 2 },
        stroke: '#fff8e8',
        strokeThickness: 2
      }).setOrigin(0.5).setScrollFactor(0).setDepth(2000);
      label.setAlpha(0.92);
      this.npcLabels.push({
        text: label,
        worldX: px,
        aboveY: py - sprite.displayHeight * CHARACTER_ORIGIN_Y - 8,
        belowY: py + 32,
        span: Math.max(48, label.width / 2 + 16)
      });
      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', () => {
        if (this.transitioning) return;
        const distance = Math.abs(state.playerX - npc.x) + Math.abs(state.playerY - npc.y);
        if (distance <= 1) {
          this.focusedNpc = npc;
          this.interactWithNpc(npc);
        } else {
          ui.showToast('走近一点再互动');
        }
      });
    });
  }

  private createWildSpawns(): void {
    this.wildSpawns.length = 0;
    if (this.map.encounters.length === 0) return;
    const available = this.map.encounters.filter((entry) => !entry.requireFlag || hasFlag(entry.requireFlag));
    if (available.length === 0) return;

    const candidates: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < this.map.height; y += 1) {
      for (let x = 0; x < this.map.width; x += 1) {
        const tile = this.tileAt(x, y);
        if (tile !== 'G' && tile !== 'c') continue;
        if (!this.isWalkable(x, y) || this.portalAt(x, y)) continue;
        if (x === state.playerX && y === state.playerY) continue;
        candidates.push({ x, y });
      }
    }
    candidates.sort((a, b) => {
      const hashA = this.tileHash(a.x, a.y, 0x51);
      const hashB = this.tileHash(b.x, b.y, 0x51);
      return hashA - hashB || a.y - b.y || a.x - b.x;
    });

    const limit = 2 + (this.tileHash(this.map.width, this.map.height, 0x9e37) % 2);
    const selected: Array<{ x: number; y: number }> = [];
    for (const minDistance of [3, 2]) {
      for (const candidate of candidates) {
        if (selected.length >= limit) break;
        if (selected.some((other) => Math.abs(other.x - candidate.x) + Math.abs(other.y - candidate.y) < minDistance)) continue;
        const id = `wild-${this.map.id}-${candidate.x}-${candidate.y}`;
        if (hasFlag(id)) continue;
        const entry = this.pickWildEntry(available, candidate.x, candidate.y);
        const levelSpan = Math.max(0, entry.maxLevel - entry.minLevel);
        const level = entry.minLevel + (levelSpan > 0 ? this.tileHash(candidate.x, candidate.y, 0x93) % (levelSpan + 1) : 0);
        const spawn: WildSpawn = { id, x: candidate.x, y: candidate.y, entry, level };
        this.createWildSprite(spawn);
        selected.push(candidate);
        this.wildSpawns.push(spawn);
      }
    }
  }

  private pickWildEntry(entries: EncounterTableEntry[], x: number, y: number): EncounterTableEntry {
    const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
    if (total <= 0) return entries[0];
    let roll = this.tileHash(x, y, 0x7f4a) % total;
    for (const entry of entries) {
      roll -= Math.max(0, entry.weight);
      if (roll < 0) return entry;
    }
    return entries[entries.length - 1];
  }

  private createWildSprite(spawn: WildSpawn): void {
    const px = spawn.x * TILE + TILE / 2;
    const py = spawn.y * TILE + TILE / 2;
    const species = SPECIES[spawn.entry.speciesId];
    const shadow = this.add.ellipse(px, py + 14, 32, 10, 0x5a4a36, 0.24).setDepth(py - 1);
    const label = this.add.text(0, 0, `Lv.${spawn.level} ${species.name}`, {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '11px',
      color: '#3d6650',
      backgroundColor: 'rgba(255, 248, 232, 0.92)',
      padding: { x: 4, y: 2 },
      stroke: '#fff8e8',
      strokeThickness: 2
    }).setOrigin(0.5).setScrollFactor(0).setDepth(2001);
    label.setAlpha(0.95);
    this.npcLabels.push({
      text: label,
      worldX: px,
      aboveY: py - 46,
      belowY: py + 36,
      span: Math.max(58, label.width / 2 + 18)
    });

    const sprite = this.add.sprite(px, py, spawn.entry.speciesId, 0)
      .setOrigin(0.5, 0.9)
      .setScale(0.11)
      .setDepth(py);
    sprite.setInteractive({ useHandCursor: true });
    this.tweens.add({
      targets: sprite,
      y: py - 4,
      duration: 700 + (this.tileHash(spawn.x, spawn.y, 0x2b) % 400),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
    sprite.on('pointerdown', () => {
      if (this.transitioning || this.moving || ui.isDialogueOpen || ui.isModalOpen || ui.isQuestionOpen) return;
      const distance = Math.abs(state.playerX - spawn.x) + Math.abs(state.playerY - spawn.y);
      if (distance <= 1) void this.startWildEncounter(spawn);
      else ui.showToast('走近一点再互动');
    });
    spawn.sprite = sprite;
    spawn.label = label;
    spawn.shadow = shadow;
  }

  private createPlayer(): void {
    const px = state.playerX * TILE + TILE / 2;
    const py = state.playerY * TILE + TILE / 2;
    this.playerShadow = this.add.ellipse(px, py + CHARACTER_SHADOW_OFFSET_Y, 40, 13, 0x5a4a36, 0.24).setDepth(py - 1);
    this.player = this.add.sprite(px, py, this.heroSheet, 0).setOrigin(0.5, CHARACTER_ORIGIN_Y);
    this.player.setScale(CHARACTER_SCALE);
    this.player.setDepth(py);
    this.playHeroFacing();
  }

  private playHeroFacing(moving = false): void {
    const anim = `${this.heroSheet}_${this.facing === 'right' ? 'left' : this.facing}`;
    if (this.anims.exists(anim)) {
      if (moving) this.player.play(anim, true);
      else {
        this.player.anims.stop();
        const frame = this.facing === 'down' ? 0 : this.facing === 'up' ? 1 : 2;
        this.player.setFrame(frame);
      }
    } else {
      const frame = this.facing === 'down' ? 0 : this.facing === 'up' ? 1 : 2;
      this.player.setFrame(frame);
    }
    this.player.setFlipX(this.facing === 'right');
  }

  private movePlayerToTile(x: number, y: number, duration = WALK_STEP_MS): Promise<void> {
    return new Promise((resolve) => {
      const targetX = x * TILE + TILE / 2;
      const targetY = y * TILE + TILE / 2;
      this.tweens.add({
        targets: this.playerShadow,
        x: targetX,
        y: targetY + CHARACTER_SHADOW_OFFSET_Y,
        duration,
        ease: 'Linear',
        onUpdate: () => this.playerShadow.setDepth(this.playerShadow.y - 1)
      });
      this.tweens.add({
        targets: this.player,
        x: targetX,
        y: targetY,
        duration,
        ease: 'Linear',
        onUpdate: () => this.player.setDepth(this.player.y),
        onComplete: () => resolve()
      });
    });
  }

  update(time: number): void {
    this.atmosphere?.update(time);
    this.updateGrassVisuals(time);
    this.updateBuildingPlates();
    this.updateNpcLabels();
    this.updateWorldInteractLabel();
    if (this.transitioning || this.moving || ui.isDialogueOpen || ui.isModalOpen || ui.isQuestionOpen) return;
    const direction = this.heldDirection();
    if (direction) void this.tryMove(direction.dx, direction.dy);
  }

  private async tryMove(dx: number, dy: number): Promise<void> {
    if (this.transitioning || this.moving || ui.isDialogueOpen || ui.isModalOpen || ui.isQuestionOpen) return;
    this.moving = true;
    this.facing = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';
    state.facing = this.facing;
    if (dx < 0) this.player.setFlipX(true);
    if (dx > 0) this.player.setFlipX(false);

    const targetX = state.playerX + dx;
    const targetY = state.playerY + dy;
    const portal = this.portalAt(targetX, targetY);

    if (!this.isWalkable(targetX, targetY)) {
      this.moving = false;
      this.playHeroFacing(false);
      audio.playSfx('bump');
      return;
    }
    if (
      (portal?.requireFlag && !hasFlag(portal.requireFlag)) ||
      portal?.requireFlags?.some((flag) => !hasFlag(flag))
    ) {
      this.moving = false;
      this.playHeroFacing(false);
      audio.playSfx('warning');
      await ui.showDialogue([portal.blockedMessage ?? '这条路现在过不去。']);
      return;
    }

    this.playHeroFacing(true);
    state.playerX = targetX;
    state.playerY = targetY;
    await this.movePlayerToTile(targetX, targetY);
    state.totalSteps += 1;
    const tile = this.tileAt(targetX, targetY);
    const wasGrass = tile === 'G';
    audio.playSfx('step');
    if (wasGrass) {
      state.trailProgress += 1;
      audio.playSfx('grass');
    }
    requestSave();

    if (portal) {
      this.moving = false;
      this.playHeroFacing(false);
      this.goToMap(portal);
      return;
    }

    if (wasGrass) {
      this.rustleGrass(targetX, targetY, dx, dy);
      this.pressGrassStep(targetX, targetY, dx, dy);
    }

    this.moving = false;
    this.refreshHud();

    if (await this.maybeTriggerTrainerChallenge()) return;

    if (wasGrass && state.trailProgress >= 12) {
      this.playHeroFacing(false);
      state.trailProgress = 0;
      saveNow();
      this.refreshHud();
      await this.showTrailChallenge();
      return;
    }
    this.continueWalkingIfHeld();
  }

  private updateGrassVisuals(time: number): void {
    if (!this.map || this.grassTiles.length === 0) return;
    for (const tile of this.grassTiles) {
      const distance = Math.abs(tile.x - state.playerX) + Math.abs(tile.y - state.playerY);
      const active = time < tile.impactUntil;
      const near = distance <= 2;
      const interval = active ? 38 : near ? 68 : 220;
      if (time - tile.lastDrawnAt < interval) continue;
      if (!active) {
        tile.bendX = 0;
        tile.bendY = 0;
      }
      this.drawGrassTile(tile, time);
    }
  }

  private rustleGrass(x: number, y: number, dx: number, dy: number): void {
    const tile = this.grassTileByKey.get(`${x},${y}`);
    if (!tile) return;
    tile.bendX = dx * 7;
    tile.bendY = dy * 4;
    tile.impactUntil = this.time.now + 420;
    this.drawGrassTile(tile, this.time.now);
    this.spawnGrassCuttings(x, y, dx, dy);
  }

  private spawnGrassCuttings(x: number, y: number, dx: number, dy: number): void {
    const px = x * TILE + TILE / 2;
    const py = y * TILE + TILE / 2;
    const colors = [0x6f9853, 0x83a962, 0xa5c28b];
    const count = Phaser.Math.Between(3, 5);
    for (let index = 0; index < count; index += 1) {
      const size = Phaser.Math.Between(2, 4);
      const shard = this.add.rectangle(
        px + Phaser.Math.Between(-16, 16),
        py + Phaser.Math.Between(2, 15),
        size,
        Phaser.Math.Between(4, 8),
        Phaser.Utils.Array.GetRandom(colors)
      ).setDepth(py + 26).setAngle(Phaser.Math.Between(-35, 35));
      this.tweens.add({
        targets: shard,
        x: shard.x - dx * Phaser.Math.Between(8, 22) + Phaser.Math.Between(-8, 8),
        y: shard.y - Phaser.Math.Between(10, 24) + dy * 4,
        angle: shard.angle + Phaser.Math.Between(-90, 90),
        alpha: 0,
        scale: 0.55,
        duration: Phaser.Math.Between(260, 390),
        ease: 'Cubic.out',
        onComplete: () => shard.destroy()
      });
    }
  }

  private pressGrassStep(x: number, y: number, dx: number, dy: number): void {
    const px = x * TILE + TILE / 2;
    const py = y * TILE + TILE / 2;
    const print = this.add.graphics().setDepth(py - 2);
    print.lineStyle(3, 0x5c8a48, 0.55);
    if (dx !== 0) {
      print.lineBetween(px - dx * 13, py - 5, px - dx * 4, py - 8);
      print.lineBetween(px - dx * 13, py + 7, px - dx * 4, py + 5);
    } else {
      print.lineBetween(px - 7, py - dy * 12, px - 10, py - dy * 4);
      print.lineBetween(px + 7, py - dy * 12, px + 9, py - dy * 4);
    }
    this.tweens.add({
      targets: print,
      alpha: 0,
      delay: 160,
      duration: 720,
      onComplete: () => print.destroy()
    });
  }

  private async showTrailChallenge(): Promise<void> {
    const pool = wordSourceForMap(state.currentMap, textbookSelection()).wordIds;
    if (pool.length === 0) {
      ui.showToast('这一带暂时没有可复习的单词 · No vocabulary for this stage', 'warn');
      return;
    }
    const question = makeQuestion(pool, Math.random() < 0.5 ? 'meaning' : 'context');
    ui.showToast('草丛足迹满了！回答一道复习题', 'normal');
    const correct = await ui.askQuestion(question, { label: '单词足迹', progress: '奖励挑战', mode: 'trail' });
    recordAnswer(question.word.id, correct);
    if (correct) {
      const rewardIndex = Math.floor((state.totalSteps - 1) / 12) % 3;
      let rewardText = '15 金币';
      if (rewardIndex === 0) {
        state.coins += 15;
      } else if (rewardIndex === 1) {
        state.inventory.potions += 1;
        rewardText = '1 瓶伤药';
      } else {
        state.inventory.pokeballs += 1;
        rewardText = '1 个精灵球';
      }
      saveNow();
      this.refreshHud();
      ui.showToast(`答对！获得 ${rewardText}，单词掌握度提升`, 'good');
    } else {
      ui.showToast(`记住 ${question.word.word} = ${question.word.meaning}`, 'warn');
    }
  }

  private wildSpawnNearby(): WildSpawn | undefined {
    const facingOffsets: Record<string, [number, number]> = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0]
    };
    const [facingX, facingY] = facingOffsets[state.facing] ?? [0, 1];
    return this.wildSpawnAt(state.playerX + facingX, state.playerY + facingY) ??
      this.wildSpawnAt(state.playerX - 1, state.playerY) ??
      this.wildSpawnAt(state.playerX + 1, state.playerY) ??
      this.wildSpawnAt(state.playerX, state.playerY - 1) ??
      this.wildSpawnAt(state.playerX, state.playerY + 1);
  }

  private nearbyNpc(): NpcDefinition | undefined {
    const facingOffsets: Record<string, [number, number]> = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0]
    };
    const [facingX, facingY] = facingOffsets[state.facing] ?? [0, 1];
    return this.npcAt(state.playerX + facingX, state.playerY + facingY) ??
      this.npcAt(state.playerX - 1, state.playerY) ??
      this.npcAt(state.playerX + 1, state.playerY) ??
      this.npcAt(state.playerX, state.playerY - 1) ??
      this.npcAt(state.playerX, state.playerY + 1);
  }

  private updateWorldInteractLabel(): void {
    const facingProp = this.facingProp();
    const propPriority = facingProp?.kind === 'altar' || facingProp?.kind === 'waygate';
    ui.setWorldInteractMode(this.nearbyNpc() ? 'talk' : !propPriority && this.wildSpawnNearby() ? 'interact' : 'inspect');
  }

  private isEligibleChallenger(npc: NpcDefinition): boolean {
    if (npc.action !== 'trainer' && npc.action !== 'rocket' && npc.action !== 'brock') return false;
    if (!npc.enemyTeam || npc.enemyTeam.length === 0) return false;
    if (state.party.length === 0 || allFainted()) return false;
    if (this.challengersEngaged.has(npc.id)) return false;
    if (npc.setFlag && hasFlag(npc.setFlag)) return false;
    if (npc.requireFlag && !hasFlag(npc.requireFlag)) return false;
    if (npc.requireFlags?.some((flag) => !hasFlag(flag))) return false;
    if (npc.action === 'brock') {
      if (state.badges.includes('boulder') || state.badges.includes('灰色徽章')) return false;
      if (
        !hasFlag('caveTabletRead') ||
        !hasFlag('gymTrainer1Defeated') ||
        !hasFlag('gymTrainer2Defeated') ||
        !hasFlag('gymTrainer3Defeated')
      ) {
        return false;
      }
    }
    return true;
  }

  private trainerCanSpotPlayer(npc: NpcDefinition): boolean {
    const dx = npc.x - state.playerX;
    const dy = npc.y - state.playerY;
    const distance = Math.abs(dx) + Math.abs(dy);
    if (distance === 0) return false;
    if (dx !== 0 && dy !== 0) return distance <= 2;
    if (distance > 4) return false;

    const stepX = Math.sign(dx);
    const stepY = Math.sign(dy);
    for (let step = 1; step < distance; step += 1) {
      const x = state.playerX + stepX * step;
      const y = state.playerY + stepY * step;
      if (BLOCKED.has(this.tileAt(x, y)) || this.npcAt(x, y)) return false;
      const prop = this.propAt(x, y);
      if (prop && COLLIDE_PROPS.has(prop.kind)) return false;
    }
    return true;
  }

  private findChallenger(): NpcDefinition | undefined {
    let nearest: NpcDefinition | undefined;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const npc of this.map.npcs) {
      if (!this.isEligibleChallenger(npc) || !this.trainerCanSpotPlayer(npc)) continue;
      const distance = Math.abs(npc.x - state.playerX) + Math.abs(npc.y - state.playerY);
      if (distance < nearestDistance) {
        nearest = npc;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  private async maybeTriggerTrainerChallenge(): Promise<boolean> {
    if (
      this.challengePending ||
      this.transitioning ||
      this.moving ||
      ui.isAnyOverlayOpen
    ) {
      return false;
    }
    const challenger = this.findChallenger();
    if (!challenger) return false;

    this.challengePending = true;
    this.challengersEngaged.add(challenger.id);
    this.moving = true;
    this.playHeroFacing(false);
    try {
      const intro = challenger.action === 'rocket'
        ? '火箭队拦住了去路，这场对战无法回避！'
        : `${challenger.name} 主动发起了单词对战！`;
      await ui.showDialogue([intro, ...challenger.dialogue], challenger.name);
      await this.startTrainerBattle(challenger);
    } finally {
      this.challengePending = false;
    }
    return true;
  }

  private async interact(): Promise<void> {
    if (this.transitioning || this.moving || ui.isDialogueOpen || ui.isModalOpen || ui.isQuestionOpen) return;
    const npc = this.nearbyNpc();
    if (npc) {
      this.focusedNpc = npc;
      await this.interactWithNpc(npc);
      return;
    }
    const prop = this.facingProp();
    if (prop?.kind === 'altar') {
      await this.interactWithAltar(prop);
      return;
    }
    const wild = this.wildSpawnNearby();
    if (wild) {
      await this.startWildEncounter(wild);
      return;
    }
    if (prop?.kind === 'waygate') {
      if (!hasFlag(WORLD_TELEPORT_FLAG)) {
        setFlag(WORLD_TELEPORT_FLAG);
        saveNow();
        audio.playSfx('confirm');
        this.refreshWaygates();
        ui.showToast('星界装置已启动！按 M 打开地图前往其他世界', 'good');
      } else {
        ui.showToast('星界传送已启动，按 M 打开地图前往其他世界', 'good');
      }
      return;
    }
    if (prop?.text) {
      const blocked =
        (prop.requireFlag && !hasFlag(prop.requireFlag)) ||
        prop.requireFlags?.some((flag) => !hasFlag(flag));
      if (blocked) {
        await ui.showDialogue([prop.blockedMessage ?? '现在还不能调查这里。']);
        return;
      }
      await ui.showDialogue([prop.text]);
      if (prop.setFlag && !hasFlag(prop.setFlag)) {
        setFlag(prop.setFlag);
        ui.showToast('单词石板的内容已经记录到图鉴！', 'good');
      }
      return;
    }
    ui.showToast('这里没有可以调查的东西');
  }

  private facingProp(): PropDefinition | undefined {
    const facingOffsets: Record<string, [number, number]> = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0]
    };
    const [dx, dy] = facingOffsets[state.facing] ?? [0, 1];
    return this.propAt(state.playerX + dx, state.playerY + dy);
  }

  private async interactWithAltar(prop: PropDefinition): Promise<void> {
    const blocked =
      (prop.requireFlag && !hasFlag(prop.requireFlag)) ||
      prop.requireFlags?.some((flag) => !hasFlag(flag));
    if (blocked) {
      await ui.showDialogue([prop.blockedMessage ?? '祭坛被封印笼罩。']);
      return;
    }
    if (prop.setFlag && hasFlag(prop.setFlag)) {
      await ui.showDialogue([prop.caughtText ?? '祭坛已经安静下来。']);
      return;
    }
    if (!prop.staticSpeciesId || !prop.staticLevel) {
      await ui.showDialogue([prop.text ?? '祭坛上空空如也。']);
      return;
    }
    await ui.showDialogue([prop.text ?? '远古祭坛上出现了强大的宝可梦！']);
    await this.startStaticWildEncounter(prop);
  }

  private async interactWithNpc(npc: NpcDefinition): Promise<void> {
    if (this.transitioning || this.moving || ui.isDialogueOpen || ui.isModalOpen || ui.isQuestionOpen) return;
    const done = npc.setFlag ? hasFlag(npc.setFlag) : false;
    const gated =
      (npc.requireFlag && !hasFlag(npc.requireFlag)) ||
      npc.requireFlags?.some((flag) => !hasFlag(flag));
    if (!done && gated && npc.action !== 'leader') {
      await ui.showDialogue(
        npc.blockedDialogue ?? [`${npc.name}：现在还不能开始这里的挑战，先完成前面的剧情吧。`],
        npc.name
      );
      return;
    }

    if (npc.action === 'oak') {
      if (!state.starterId) {
        await ui.showDialogue(npc.dialogue, npc.name);
        ui.showStarterChoice((speciesId) => {
          const starter = makePokemon(speciesId, 6);
          starter.hp = starter.maxHp;
          state.starterId = speciesId;
          state.party.push(starter);
          state.seenSpecies.push(speciesId);
          state.caughtSpecies.push(speciesId);
          setFlag('hasStarter');
          saveNow();
          this.refreshHud();
          ui.showToast(`你选择了 ${SPECIES[speciesId].name}！`, 'good');
          void ui.showDialogue([
            `大木博士：${SPECIES[speciesId].name} 是你的第一个单词伙伴！`,
            '大木博士：靠近草丛里显眼的野生宝可梦，按 E 或点击互动。',
            '大木博士：想收服它们，需要先买精灵球，并在战斗中选择“球 收服”。',
            '大木博士：别忘了，答错的单词会进入图鉴的重点复习。'
          ]);
        });
      } else {
        await ui.showDialogue([
          '大木博士：你的图鉴记录着每一个答对和答错的单词。',
          '大木博士：按 Tab 或点右上角“图鉴”可以随时复习。'
        ], npc.name);
      }
      return;
    }

    if (npc.action === 'nurse') {
      await ui.showDialogue(npc.dialogue, npc.name);
      const centerByMap: Record<string, MapId> = {
        pallet: 'centerPallet',
        centerPallet: 'centerPallet',
        viridian: 'centerViridian',
        centerViridian: 'centerViridian',
        pewter: 'centerPewter',
        centerPewter: 'centerPewter'
      };
      const mainline = mainlineByMapId(state.currentMap);
      const centerMap = mainline?.centerMapId ?? centerByMap[state.currentMap];
      if (centerMap) {
        state.lastCenter = { map: centerMap, x: 13, y: 13 };
        saveNow();
      } else if (mainline) {
        state.lastCenter = { map: state.currentMap, x: npc.x, y: npc.y + 1 };
        saveNow();
      }
      ui.showNurse(
        () => {
          this.refreshHud();
          ui.showToast('队伍恢复满 HP！', 'good');
        },
        () => {
          this.refreshHud();
        }
      );
      return;
    }

    if (npc.action === 'shop') {
      await ui.showDialogue(npc.dialogue, npc.name);
      this.openShop();
      return;
    }

    if (npc.action === 'brock') {
      if (state.badges.includes('boulder') || state.badges.includes('灰色徽章')) {
        await ui.showDialogue([
          '小刚：你的单词力量已经像岩石一样坚固。',
          '小刚：去月见山洞窟看看吧，那里还有新的挑战。'
        ], npc.name);
        return;
      }
      if (!hasFlag('caveTabletRead')) {
        await ui.showDialogue([
          '小刚：你还没有读懂月见山的单词石板。',
          '小刚：先去洞窟调查石板，再回来挑战我。'
        ], npc.name);
        return;
      }
      if (
        !hasFlag('gymTrainer1Defeated') ||
        !hasFlag('gymTrainer2Defeated') ||
        !hasFlag('gymTrainer3Defeated')
      ) {
        await ui.showDialogue([
          '小刚：先战胜我的三位学徒吧。',
          '小刚：一位在左侧，一位在右侧，还有一位在中央检查单词耐力。'
        ], npc.name);
        return;
      }
      await ui.showDialogue(npc.dialogue, npc.name);
      await this.startTrainerBattle(npc);
      return;
    }

    if (npc.action === 'leader') {
      if (done) {
        const lines = npc.postDefeatDialogue ?? [`${npc.name}：你的单词力量已经得到道馆认可！`];
        await ui.showDialogue(lines, npc.name);
        return;
      }
      const ownedBadgeIds = state.badges.map((owned) => LEGACY_BADGE_ALIASES[owned] ?? owned);
      const badgesOk = (npc.requiredBadges ?? []).every((badge) => ownedBadgeIds.includes(badge));
      const flagsOk = (npc.requireFlags ?? []).every((flag) => hasFlag(flag));
      if (!badgesOk || !flagsOk) {
        await ui.showDialogue(npc.blockedDialogue ?? [`${npc.name}：先完成这里的前置挑战，再来挑战我吧。`], npc.name);
        return;
      }
      await ui.showDialogue(npc.dialogue, npc.name);
      await this.startTrainerBattle(npc);
      return;
    }

    if (npc.action === 'rocket') {
      if (done) {
        await ui.showDialogue(['火箭队小兵：可恶，我记住你们了！'], npc.name);
        return;
      }
      await ui.showDialogue(npc.dialogue, npc.name);
      await this.startTrainerBattle(npc);
      return;
    }

    if (npc.action === 'trainer') {
      if (done) {
        await ui.showDialogue(['训练家：你的单词实力真强，下次再战！'], npc.name);
        return;
      }
      await ui.showDialogue(npc.dialogue, npc.name);
      await this.startTrainerBattle(npc);
      return;
    }

    if (npc.action === 'boss') {
      if (done) {
        const lines = npc.postDefeatDialogue ?? [
          `${npc.name}：祭坛的封印已经解除……去面对它吧。`
        ];
        await ui.showDialogue(lines, npc.name);
        return;
      }
      await ui.showDialogue(npc.dialogue, npc.name);
      await this.startTrainerBattle(npc);
      return;
    }

    await ui.showDialogue(npc.dialogue, npc.name);
  }

  private openShop(): void {
    ui.showShop((kind) => {
      const price = kind === 'pokeball' ? 100 : 40;
      if (state.coins < price) {
        audio.playSfx('warning');
        ui.showToast('金币不够，再赢几场战斗吧', 'warn');
        return;
      }
      state.coins -= price;
      audio.playSfx('purchase');
      if (kind === 'pokeball') state.inventory.pokeballs += 1;
      else state.inventory.potions += 1;
      saveNow();
      this.refreshHud();
      ui.showToast(kind === 'pokeball' ? '购买了 1 个精灵球' : '购买了 1 瓶伤药', 'good');
      this.openShop();
    });
  }

  private ensureBattleReady(): boolean {
    if (state.party.length === 0 || allFainted()) {
      this.transitioning = true;
      goToCenter();
      saveNow();
      ui.showToast('宝可梦需要休息，已回到宝可梦中心', 'warn');
      this.scene.restart();
      return false;
    }
    return true;
  }

  private async startTrainerBattle(npc: NpcDefinition): Promise<void> {
    if (!this.ensureBattleReady()) return;
    if (!npc.enemyTeam || npc.enemyTeam.length === 0) return;
    this.transitioning = true;
    this.moving = false;
    const enemyTeam = npc.enemyTeam.map((entry) => makePokemon(entry.speciesId, entry.level));
    enemyTeam.forEach((pokemon) => markSeen(pokemon.speciesId));
    const isRocket = npc.action === 'rocket';
    const isGym = npc.action === 'brock' || npc.action === 'leader';
    const isBoss = npc.action === 'boss';
    const chapter = chapterForMap(state.currentMap);
    const wordSource = npc.wordModules && npc.wordModules.length > 0
      ? wordSourceForModules(npc.wordModules, chapter?.grade ?? 3, chapter?.term ?? '上', textbookSelection())
      : wordSourceForMap(state.currentMap, textbookSelection());
    const flagsOnWin = npc.setFlag ? [npc.setFlag] : [];
    if (isGym && npc.action === 'brock') {
      flagsOnWin.push('brockDefeated');
    }
    const badgeId = isGym
      ? (npc.action === 'brock' ? 'boulder' : npc.badgeId ?? 'boulder')
      : undefined;
    const snapshot: BattleSnapshot = {
      id: `trainer-${npc.id}-${Date.now()}`,
      mode: isBoss ? 'boss' : isGym ? 'gym' : isRocket ? 'rocket' : 'trainer',
      title: `${npc.trainerTitle ?? (isGym ? '道馆馆主' : isBoss ? '守关 Boss' : '训练家')} · ${npc.name}`,
      trainerName: npc.name,
      trainerSprite: TRAINER_SPRITE[npc.sprite] ?? (isGym ? 'trainer_brock' : isRocket ? 'trainer_rocketgrunt' : 'trainer_youngster'),
      enemyTeam,
      enemyIndex: 0,
      playerIndex: getFirstHealthyIndex(),
      turn: 0,
      sourceMap: state.currentMap,
      flagsOnWin,
      rewardCoins: npc.rewardCoins ?? (isBoss ? 1000 : isGym ? 300 : isRocket ? 120 : 80),
      badge: badgeId,
      finalBattle: npc.finalBattle === true ? true : undefined,
      wordPool: wordSource.wordIds,
      bookLabel: wordSource.bookLabel,
      moduleLabel: wordSource.moduleLabel,
      unitTitles: wordSource.unitTitles,
      log: []
    };
    state.activeBattle = snapshot;
    audio.playSfx('encounterTrainer');
    saveNow();
    this.cameras.main.fadeOut(180, 244, 232, 200);
    this.time.delayedCall(190, () => this.scene.start('BattleScene'));
  }

  private async startWildEncounter(spawn: WildSpawn): Promise<void> {
    if (!this.ensureBattleReady()) return;
    this.transitioning = true;
    this.moving = false;
    const enemy = makePokemon(spawn.entry.speciesId, spawn.level);
    markSeen(spawn.entry.speciesId);
    const wordSource = wordSourceForMap(state.currentMap, textbookSelection());
    const snapshot: BattleSnapshot = {
      id: spawn.id,
      mode: 'wild',
      title: `野生的 ${SPECIES[spawn.entry.speciesId].name} 出现了！`,
      enemyTeam: [enemy],
      enemyIndex: 0,
      playerIndex: getFirstHealthyIndex(),
      turn: 0,
      sourceMap: state.currentMap,
      flagsOnWin: [spawn.id],
      rewardCoins: 10,
      catchableSpeciesId: spawn.entry.speciesId,
      wordPool: wordSource.wordIds,
      bookLabel: wordSource.bookLabel,
      moduleLabel: wordSource.moduleLabel,
      unitTitles: wordSource.unitTitles,
      log: []
    };
    state.activeBattle = snapshot;
    audio.playSfx('encounterWild');
    saveNow();
    flashCamera(this, 120, 255, 255, 255);
    this.cameras.main.fadeOut(220, 244, 232, 200);
    this.time.delayedCall(230, () => this.scene.start('BattleScene'));
  }

  private async startStaticWildEncounter(prop: PropDefinition): Promise<void> {
    if (!this.ensureBattleReady()) return;
    if (!prop.staticSpeciesId || !prop.staticLevel) return;
    const speciesId = prop.staticSpeciesId;
    const level = prop.staticLevel;
    this.transitioning = true;
    this.moving = false;
    const enemy = makePokemon(speciesId, level);
    markSeen(speciesId);
    const wordSource = wordSourceForMap(state.currentMap, textbookSelection());
    const snapshot: BattleSnapshot = {
      id: `static-${speciesId}-${Date.now()}`,
      mode: 'wild',
      title: prop.text ?? `远古祭坛上的 ${SPECIES[speciesId].name} 出现了！`,
      enemyTeam: [enemy],
      enemyIndex: 0,
      playerIndex: getFirstHealthyIndex(),
      turn: 0,
      sourceMap: state.currentMap,
      flagsOnWin: [],
      catchOnlyFlags: prop.setFlag ? [prop.setFlag] : undefined,
      rewardCoins: 30,
      catchableSpeciesId: speciesId,
      wordPool: wordSource.wordIds,
      bookLabel: wordSource.bookLabel,
      moduleLabel: wordSource.moduleLabel,
      unitTitles: wordSource.unitTitles,
      log: []
    };
    state.activeBattle = snapshot;
    audio.playSfx('encounterWild');
    saveNow();
    flashCamera(this, 120, 255, 255, 255);
    this.cameras.main.fadeOut(220, 244, 232, 200);
    this.time.delayedCall(230, () => this.scene.start('BattleScene'));
  }

  private mapTravelDestinations(): MapTravelDestination[] {
    const visited = new Set(state.visitedMaps);
    return MAP_TRAVEL_POINTS.map((point) => ({
      id: point.id,
      label: point.label,
      kind: point.kind,
      unlocked: visited.has(point.id),
      current: state.currentMap === point.id
    }));
  }

  private worldTravelDestinations(): WorldTravelDestination[] {
    const currentWorldId = worldForMap(state.currentMap)?.id;
    return WORLDS.map((world) => ({
      id: world.id,
      name: world.name,
      subtitle: world.subtitle,
      bookLabel: world.bookLabel,
      current: currentWorldId === world.id,
      status: world.status
    }));
  }

  private travelToWorld(worldId: string): void {
    if (this.transitioning || this.moving) return;
    if (!hasFlag(WORLD_TELEPORT_FLAG)) {
      audio.playSfx('warning');
      ui.showToast('世界传送尚未解锁，请先在真新镇启动星界装置', 'warn');
      return;
    }
    const world = WORLDS.find((entry) => entry.id === worldId);
    if (!world || !MAPS[world.entryMap]) {
      audio.playSfx('warning');
      ui.showToast('未找到可前往的世界', 'warn');
      return;
    }
    if (worldForMap(state.currentMap)?.id === world.id) return;
    this.transitionToMap(world.entryMap, world.entryX, world.entryY);
  }

  private transitionToMap(targetMap: MapId, targetX: number, targetY: number): void {
    const target = MAPS[targetMap];
    if (!target) return;
    this.transitioning = true;
    this.moving = false;
    ui.clearToasts();
    state.currentMap = targetMap;
    state.playerX = Phaser.Math.Clamp(targetX, 1, target.width - 2);
    state.playerY = Phaser.Math.Clamp(targetY, 1, target.height - 2);
    markMapVisited(targetMap);
    if (CENTER_MAPS.has(targetMap)) {
      state.lastCenter = { map: targetMap, x: state.playerX, y: state.playerY };
    }
    audio.play(musicTrackForMap(targetMap));
    audio.setAmbience(targetMap);
    saveNow();
    ui.hideWorldControls();
    this.cameras.main.fadeOut(170, 244, 232, 200);
    this.time.delayedCall(180, () => this.scene.restart());
  }

  private travelTo(mapId: MapId): void {
    if (this.transitioning || this.moving) return;
    const point = MAP_TRAVEL_POINTS.find((entry) => entry.id === mapId);
    if (!point || !state.visitedMaps.includes(mapId)) {
      audio.playSfx('warning');
      ui.showToast('尚未到访该地点，抵达后解锁', 'warn');
      return;
    }
    if (state.currentMap === mapId) return;
    this.transitionToMap(mapId, point.x, point.y);
  }

  private goToMap(portal: PortalDefinition): void {
    this.transitionToMap(portal.targetMap, portal.targetX, portal.targetY);
  }
}

const textbookSelection = (): { selectedTextbookIds: string[]; mainTextbookId: string } => ({
  selectedTextbookIds: state.selectedTextbookIds,
  mainTextbookId: state.mainTextbookId
});
