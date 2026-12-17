import Phaser from 'phaser';
import { MAPS, DUNGEON_MAP_IDS } from '../data/maps';
import { SPECIES, TYPE_COLORS } from '../data/species';
import { chapterForMap, WORLDS, worldForMap, wordSourceForMap, wordSourceForModules } from '../data/chapters';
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
  girl: 'trainer_misty',
  mom: 'trainer_mom-johto'
};
const CENTER_MAPS = new Set<MapId>(['centerPallet', 'centerViridian', 'centerPewter']);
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
  { id: 'centerPewter', label: '尼比宝可梦中心', kind: 'center', x: 13, y: 13 }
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
  private waygateGraphics: Phaser.GameObjects.Graphics[] = [];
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

    this.cameras.main.setBackgroundColor('#20324b');
    this.drawTerrain();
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

    this.cameras.main.fadeIn(220, 17, 21, 43);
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
    if (this.map.isIndoor) {
      const g = this.add.graphics().setDepth(0);
      for (let y = 0; y < this.map.height; y += 1) {
        for (let x = 0; x < this.map.width; x += 1) {
          this.drawTile(g, x, y, this.tileAt(x, y));
        }
      }
      return;
    }
    this.drawTileImages();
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
    const band = 6;
    const line = 1;
    const edges = [
      { open: !isWater(x, y - 1), side: 'top' },
      { open: !isWater(x, y + 1), side: 'bottom' },
      { open: !isWater(x - 1, y), side: 'left' },
      { open: !isWater(x + 1, y), side: 'right' }
    ] as const;

    edges.forEach(({ open, side }) => {
      if (!open) return;
      g.fillStyle(0x9fe3ff, 1);
      if (side === 'top') g.fillRect(px - half, py - half, TILE, band);
      else if (side === 'bottom') g.fillRect(px - half, py + half - band, TILE, band);
      else if (side === 'left') g.fillRect(px - half, py - half, band, TILE);
      else g.fillRect(px + half - band, py - half, band, TILE);

      g.fillStyle(0x6fc2e8, 1);
      if (side === 'top') g.fillRect(px - half, py - half + band - 2, TILE, 2);
      else if (side === 'bottom') g.fillRect(px - half, py + half - band, TILE, 2);
      else if (side === 'left') g.fillRect(px - half + band - 2, py - half, 2, TILE);
      else g.fillRect(px + half - band, py - half, 2, TILE);

      g.fillStyle(0x2b6dab, 1);
      if (side === 'top') g.fillRect(px - half, py - half + band, TILE, line);
      else if (side === 'bottom') g.fillRect(px - half, py + half - band - line, TILE, line);
      else if (side === 'left') g.fillRect(px - half + band, py - half, line, TILE);
      else g.fillRect(px + half - band - line, py - half, line, TILE);
    });
  }

  private drawTileImages(): void {
    const shore = this.add.graphics().setDepth(1);
    const shades = this.add.graphics().setDepth(3);
    const grassKeys = ['world_grass', 'world_grass_b', 'world_grass_c', 'world_grass_d'];
    const waterKeys = ['world_water', 'world_water_b', 'world_water_c', 'world_water_d'];
    const pathKeys = ['world_path', 'world_path_b'];
    const treeKeys = ['world_tree', 'world_tree_c'];

    for (let y = 0; y < this.map.height; y += 1) {
      for (let x = 0; x < this.map.width; x += 1) {
        const tile = this.tileAt(x, y);
        const px = x * TILE + TILE / 2;
        const py = y * TILE + TILE / 2;
        const hash = this.tileHash(x, y);
        // Caves and water tile can't be mirrored: their wave patterns would form a seam,
        // so pick by a slow round-robin instead of a hash.
        const cycle = (x + y * 2) % 4;
        let key = this.pickTile(x, y, grassKeys);
        let depth = 0;

        if (CAVE_MAP_IDS.has(this.map.id)) {
          key = tile === 'R' || tile === '#' ? 'world_cave_wall' : 'world_cave_floor';
        } else if (tile === 'w') {
          key = waterKeys[cycle % waterKeys.length];
        } else if (tile === 'T' || tile === '#') {
          key = this.pickTile(x, y, treeKeys);
          depth = py + 20;
        } else if (tile === 'p' || tile === 'D') {
          key = this.pickTile(x, y, pathKeys);
        }

        const image = this.add.image(px, py, key).setScale(TILE / 16).setDepth(depth).setOrigin(0.5);
        if (tile !== 'T' && tile !== '#' && tile !== 'w') {
          image.setFlipX((hash & 1) === 1);
          image.setFlipY((hash & 2) === 2);
        }

        if (tile === 'w') {
          this.drawWaterEdge(shore, x, y, px, py);
        } else if (tile === 'G' && !CAVE_MAP_IDS.has(this.map.id)) {
          this.createGrassTilePatch(x, y, px, py, hash);
        } else if ((tile === 'T' || tile === '#') && !this.isTreeAt(x, y + 1)) {
          shades.fillStyle(0x12301c, 0.16);
          shades.fillEllipse(px, py + TILE * 0.38, TILE * 0.9, 14);
        }

        if (tile === 'f' && (x * 7 + y * 11) % 3 === 0) {
          const flower = this.add.image(px, py, 'world_flower').setScale(TILE / 16).setDepth(2).setOrigin(0.5);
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
    const shades = [0x2f7429, 0x389030, 0x4ca44e, 0x70c8a0];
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

      graphics.lineStyle(blade.width + 1, 0x246624, 0.26);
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
      g.fillStyle(tile === 'D' ? 0xcfbc95 : 0xf0dfbd, 1);
      g.fillRect(px, py, TILE, TILE);
      g.lineStyle(1, 0xcfb98f, 0.55);
      g.strokeRect(px, py, TILE, TILE);
      if (tile === 'W') {
        g.fillStyle(0x4b4057, 1);
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle(0x5e516b, 1);
        g.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
        g.lineStyle(2, 0x2b2433, 1);
        g.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
      }
      if (tile === 'D') {
        g.fillStyle(0x7c5236, 1);
        g.fillRect(px + 7, py + 2, TILE - 14, TILE - 2);
        g.lineStyle(3, 0x3a251d, 1);
        g.strokeRect(px + 7, py + 2, TILE - 14, TILE - 2);
        g.fillStyle(0xe2b94e, 1);
        g.fillCircle(px + TILE - 15, py + 25, 3);
      }
      return;
    }

    if (CAVE_MAP_IDS.has(this.map.id)) {
      g.fillStyle(tile === 'R' ? 0x403a4d : 0x6d635f, 1);
      g.fillRect(px, py, TILE, TILE);
      if (tile === 'R') {
        g.fillStyle(0x2f2a38, 1);
        g.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
        g.lineStyle(3, 0x171522, 1);
        g.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        g.lineStyle(2, 0x5d5362, 0.8);
        g.lineBetween(px + 10, py + 12, px + 31, py + 39);
      } else {
        g.fillStyle(seed % 3 === 0 ? 0x625956 : 0x6d635f, 1);
        g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
        g.fillStyle(0x8c7d6e, 0.5);
        g.fillCircle(px + 13 + seed, py + 14, 2);
        g.fillCircle(px + 33, py + 31 - seed, 2);
      }
      return;
    }

    if (tile === 'w') {
      g.fillStyle(0x3f8fd4, 1);
      g.fillRect(px, py, TILE, TILE);
      g.lineStyle(3, 0x2b6dad, 0.8);
      g.beginPath();
      g.arc(px + 12, py + 16, 9, 0.2, Math.PI - 0.2, false);
      g.strokePath();
      g.beginPath();
      g.arc(px + 34, py + 35, 9, Math.PI + 0.2, Math.PI * 2 - 0.2, false);
      g.strokePath();
      return;
    }

    if (tile === 'T') {
      g.fillStyle(0x6fbf62, 1);
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle(0x6c4a2f, 1);
      g.fillRect(px + 20, py + 29, 8, 16);
      g.lineStyle(3, 0x171522, 1);
      g.strokeRect(px + 20, py + 29, 8, 16);
      g.fillStyle(0x2f7d4c, 1);
      g.fillCircle(px + 24, py + 21, 21);
      g.lineStyle(4, 0x171522, 1);
      g.strokeCircle(px + 24, py + 21, 21);
      g.fillStyle(0x51a85f, 1);
      g.fillCircle(px + 18, py + 16, 9);
      g.fillCircle(px + 31, py + 17, 8);
      return;
    }

    if (tile === 'B' || tile === 'D') {
      g.fillStyle(0x89c96f, 1);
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
      g.fillStyle(0x7fc96b, 1);
      g.fillRect(px, py, TILE, TILE);
      const flowerColors = [0xef6b6b, 0xf4d34e, 0xffffff, 0xc78ae8];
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
      g.fillStyle(0x4f9a55, 1);
      g.fillRect(px, py, TILE, TILE);
      g.lineStyle(3, 0x2c6d3e, 1);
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

    g.fillStyle(0x7fc96b, 1);
    g.fillRect(px, py, TILE, TILE);
    g.lineStyle(2, 0x68b45c, 0.45);
    g.lineBetween(px + 8, py + 38, px + 14, py + 30);
    g.lineBetween(px + 35, py + 36, px + 39, py + 27);
  }

  private drawBuildings(): void {
    const buildingKeys: Record<string, string> = {
      house: 'building_house_red',
      lab: 'building_lab',
      center: 'building_center',
      mart: 'building_mart',
      gym: 'building_gym_pewter',
      museum: 'building_museum'
    };
    const accentByStyle: Record<string, number> = {
      house: 0xde5149,
      lab: 0x4e97b7,
      center: 0xde5149,
      mart: 0x4a80ba,
      gym: 0xb7a27c,
      museum: 0xc9a052
    };
    this.map.buildings.forEach((building) => {
      const px = building.x * TILE;
      const py = building.y * TILE;
      const w = building.w * TILE;
      const h = building.h * TILE;
      const key = buildingKeys[building.style] ?? 'building_house_red';
      const source = this.textures.get(key).getSourceImage() as HTMLImageElement;
      const scale = Math.max(1, Math.floor((w - 14) / source.width));
      const centerX = px + w / 2;
      const bottom = py + h - 6;
      const accent = accentByStyle[building.style] ?? accentByStyle.house;

      const base = this.add.graphics().setDepth(4 + building.y);
      base.fillStyle(0xffe5a3, 0.1);
      base.fillEllipse(centerX, bottom - 10, w * 0.94, 34);
      base.fillStyle(0x102b1c, 0.2);
      base.fillEllipse(centerX, bottom + 2, w * 0.86, 18);
      base.fillStyle(0xcbb894, 1);
      base.fillRect(px + w * 0.08, bottom - 5, w * 0.84, 9);
      base.fillStyle(0xf1dfbb, 0.92);
      base.fillRect(px + w * 0.08 + 2, bottom - 5, w * 0.84 - 4, 3);
      base.lineStyle(2, 0x342b37, 0.72);
      base.strokeRect(px + w * 0.08, bottom - 5, w * 0.84, 9);

      const stepWidth = Math.max(58, Math.min(110, w * 0.26));
      base.fillStyle(0xd4c099, 1);
      base.fillRect(centerX - stepWidth / 2 - 9, bottom + 10, stepWidth + 18, 7);
      base.lineStyle(2, 0x342b37, 0.78);
      base.strokeRect(centerX - stepWidth / 2 - 9, bottom + 10, stepWidth + 18, 7);
      base.fillStyle(0xe9d6b0, 1);
      base.fillRect(centerX - stepWidth / 2, bottom + 3, stepWidth, 7);
      base.fillStyle(0xf8ebcd, 0.9);
      base.fillRect(centerX - stepWidth / 2 + 3, bottom + 3, stepWidth - 6, 2);
      base.lineStyle(2, 0x342b37, 0.86);
      base.strokeRect(centerX - stepWidth / 2, bottom + 3, stepWidth, 7);

      if (building.style !== 'gym' && building.style !== 'museum') {
        const planterWidth = Math.max(28, Math.min(54, w * 0.16));
        [centerX - stepWidth / 2 - planterWidth - 12, centerX + stepWidth / 2 + 12].forEach((planterX) => {
          base.fillStyle(0x95633d, 1);
          base.fillRect(planterX, bottom + 2, planterWidth, 8);
          base.fillStyle(0xc78e5c, 0.9);
          base.fillRect(planterX + 2, bottom + 2, planterWidth - 4, 2);
          base.lineStyle(2, 0x342b37, 0.78);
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

      const image = this.add.image(centerX, bottom, key).setOrigin(0.5, 1);
      image.setScale(scale);
      image.setDepth(5 + building.y);

      const spriteTop = bottom - source.height * scale;
      const plate = this.add.text(0, 0, building.label, {
        fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
        fontSize: '13px',
        color: '#fff7df',
        stroke: '#171522',
        strokeThickness: 4,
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
      const g = this.add.graphics().setDepth(py / 10);
      if (prop.kind === 'sign') {
        g.fillStyle(0x14301c, 0.18);
        g.fillEllipse(px, py + 17, 30, 9);
        g.fillStyle(0x7f5738, 1);
        g.fillRect(px - 3, py - 1, 6, 19);
        g.fillStyle(0xb68454, 0.9);
        g.fillRect(px - 2, py, 2, 16);
        g.fillStyle(0x4a3224, 0.9);
        g.fillRect(px - 9, py + 15, 18, 4);
        g.fillStyle(0x5e4026, 0.75);
        g.fillRect(px - 12, py - 13, 30, 20);
        g.fillStyle(0xd9bd87, 1);
        g.fillRect(px - 17, py - 20, 34, 24);
        g.fillStyle(0xefd8a7, 0.85);
        g.fillRect(px - 14, py - 18, 28, 4);
        g.lineStyle(3, 0x171522, 1);
        g.strokeRect(px - 17, py - 20, 34, 24);
        g.lineStyle(2, 0x6c4a2f, 1);
        g.lineBetween(px - 9, py - 12, px + 9, py - 12);
        g.lineBetween(px - 9, py - 6, px + 5, py - 6);
        g.fillStyle(0x5e4026, 0.9);
        g.fillCircle(px - 12, py - 16, 1.4);
        g.fillCircle(px + 12, py - 16, 1.4);
      } else if (prop.kind === 'flower') {
        const variant = (prop.x * 7 + prop.y * 13) % 3;
        const petal = variant === 0 ? 0xef6b6b : variant === 1 ? 0xf4d34e : 0xf2a0c4;
        g.fillStyle(0x1a3a21, 0.16);
        g.fillEllipse(px, py + 9, 38, 11);
        g.lineStyle(2, 0x3f7a45, 0.95);
        g.lineBetween(px - 3, py + 8, px - 8, py - 2);
        g.lineBetween(px + 5, py + 8, px + 9, py + 1);
        g.fillStyle(0x5c9a51, 0.95);
        g.fillEllipse(px - 10, py + 4, 9, 5);
        g.fillEllipse(px + 11, py + 5, 8, 5);
        g.fillStyle(petal, 1);
        g.fillCircle(px - 8, py - 4, 4);
        g.fillCircle(px - 3, py - 8, 4);
        g.fillCircle(px - 12, py - 8, 3.5);
        g.fillStyle(0xf7dc66, 1);
        g.fillCircle(px - 8, py - 6, 2.2);
        g.fillStyle(0xfff7e5, 1);
        g.fillCircle(px + 8, py + 1, 3.6);
        g.fillStyle(0xf3a8c3, 0.95);
        g.fillCircle(px + 5, py - 2, 2.5);
        g.fillCircle(px + 11, py - 2, 2.5);
      } else if (prop.kind === 'rock') {
        g.fillStyle(0x18341f, 0.2);
        g.fillEllipse(px, py + 14, 34, 10);
        g.fillStyle(0x9b9487, 1);
        g.beginPath();
        g.moveTo(px - 14, py + 12);
        g.lineTo(px - 10, py - 8);
        g.lineTo(px + 8, py - 13);
        g.lineTo(px + 15, py + 4);
        g.lineTo(px + 8, py + 13);
        g.closePath();
        g.fillPath();
        g.fillStyle(0xc7c1b2, 0.88);
        g.beginPath();
        g.moveTo(px - 10, py - 7);
        g.lineTo(px + 7, py - 12);
        g.lineTo(px + 2, py - 2);
        g.lineTo(px - 8, py + 1);
        g.closePath();
        g.fillPath();
        g.fillStyle(0x6d746b, 0.5);
        g.beginPath();
        g.moveTo(px + 8, py - 2);
        g.lineTo(px + 15, py + 4);
        g.lineTo(px + 8, py + 13);
        g.lineTo(px + 2, py + 5);
        g.closePath();
        g.fillPath();
        g.fillStyle(0x72a65b, 0.9);
        g.fillCircle(px - 9, py + 10, 4);
        g.fillCircle(px - 4, py + 12, 3.2);
        g.fillCircle(px - 13, py + 7, 2.4);
        g.lineStyle(3, 0x171522, 1);
        g.beginPath();
        g.moveTo(px - 14, py + 12);
        g.lineTo(px - 10, py - 8);
        g.lineTo(px + 8, py - 13);
        g.lineTo(px + 15, py + 4);
        g.lineTo(px + 8, py + 13);
        g.closePath();
        g.strokePath();
      } else if (prop.kind === 'lamp') {
        g.fillStyle(0xffdf85, 0.11);
        g.fillCircle(px, py - 17, 34);
        g.fillStyle(0x18341f, 0.2);
        g.fillEllipse(px, py + 16, 28, 8);
        g.fillStyle(0x403328, 1);
        g.fillRect(px - 8, py + 13, 16, 5);
        g.fillStyle(0x6a553e, 1);
        g.fillRect(px - 3, py - 16, 6, 31);
        g.fillStyle(0xa38763, 0.75);
        g.fillRect(px - 2, py - 13, 2, 27);
        g.fillStyle(0x403328, 1);
        g.fillRect(px - 10, py - 20, 20, 5);
        g.fillStyle(0xf2d46b, 1);
        g.fillCircle(px, py - 22, 8);
        g.fillStyle(0xfff3b8, 0.95);
        g.fillCircle(px - 2, py - 24, 4.5);
        g.fillStyle(0x403328, 1);
        g.beginPath();
        g.moveTo(px - 11, py - 28);
        g.lineTo(px + 11, py - 28);
        g.lineTo(px + 7, py - 34);
        g.lineTo(px - 7, py - 34);
        g.closePath();
        g.fillPath();
        g.lineStyle(3, 0x171522, 1);
        g.strokeCircle(px, py - 22, 8);
      } else if (prop.kind === 'cave') {
        g.fillStyle(0x0f1627, 0.3);
        g.fillEllipse(px, py + 25, 72, 20);
        g.fillStyle(0x625a70, 1);
        g.fillCircle(px, py - 10, 31);
        g.fillStyle(0x50485a, 1);
        g.fillCircle(px, py - 8, 28);
        g.fillStyle(0x817693, 0.62);
        g.fillCircle(px - 11, py - 17, 9);
        g.fillCircle(px + 17, py - 7, 6);
        g.lineStyle(4, 0x171522, 1);
        g.strokeCircle(px, py - 10, 31);
        g.fillStyle(0x171522, 1);
        g.fillEllipse(px, py + 3, 30, 38);
        g.fillStyle(0x2b2433, 1);
        g.fillEllipse(px, py + 6, 20, 28);
        g.fillStyle(0x5e7f96, 0.44);
        g.fillEllipse(px - 5, py - 2, 6, 13);
        g.fillStyle(0x8fcfe4, 0.35);
        g.fillCircle(px - 7, py - 12, 2.2);
        g.fillCircle(px + 8, py - 7, 1.5);
      } else if (prop.kind === 'altar') {
        const unlocked =
          (!prop.requireFlag || hasFlag(prop.requireFlag)) &&
          (!prop.requireFlags || prop.requireFlags.every((flag) => hasFlag(flag)));
        const claimed = Boolean(prop.setFlag && hasFlag(prop.setFlag));
        g.fillStyle(0x0f1627, 0.28);
        g.fillEllipse(px, py + 21, 66, 18);
        g.fillStyle(0x4b4258, 1);
        g.fillRect(px - 25, py + 4, 50, 14);
        g.fillStyle(0x6d635f, 1);
        g.fillRect(px - 21, py - 3, 42, 12);
        g.fillStyle(0x8c7d6e, 0.7);
        g.fillRect(px - 18, py - 1, 36, 3);
        g.lineStyle(3, 0x171522, 1);
        g.strokeRect(px - 25, py - 3, 50, 21);
        g.fillStyle(0x403a4d, 1);
        g.fillRect(px - 16, py + 8, 6, 5);
        g.fillRect(px + 10, py + 8, 6, 5);
        if (unlocked) {
          g.fillStyle(claimed ? 0xe2b94e : 0x8fcfe4, 0.2);
          g.fillCircle(px, py - 13, 25);
          g.lineStyle(3, claimed ? 0xe2b94e : 0x8fcfe4, 0.95);
          g.strokeCircle(px, py - 13, 15);
          g.lineStyle(2, claimed ? 0xfff3b8 : 0xc4b5fd, 0.9);
          g.strokeCircle(px, py - 13, 9);
        } else {
          g.fillStyle(0x2f2a38, 0.75);
          g.fillCircle(px, py - 13, 18);
          g.lineStyle(3, 0x5b5874, 1);
          g.strokeCircle(px, py - 13, 17);
          g.lineBetween(px - 17, py - 21, px + 17, py - 5);
          g.lineBetween(px + 17, py - 21, px - 17, py - 5);
          g.lineStyle(2, 0x8b95aa, 0.7);
          g.strokeCircle(px, py - 13, 8);
        }
        g.fillStyle(claimed ? 0xe2b94e : unlocked ? 0xc4b5fd : 0x3d465b, 1);
        g.fillCircle(px, py - 14, 6);
        g.fillStyle(0xf0fdff, unlocked ? 0.85 : 0.25);
        g.fillCircle(px - 2, py - 16, 2);
      }
    });
  }

  private clearWaygateGraphics(): void {
    this.waygateGraphics.forEach((graphics) => graphics.destroy());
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
    const g = this.add.graphics().setDepth(py / 10);
    this.waygateGraphics.push(g);

    if (unlocked) {
      g.fillStyle(0x8b5cf6, 0.2);
      g.fillCircle(px, py - 8, 34);
      g.fillStyle(0x67e8f9, 0.18);
      g.fillCircle(px, py - 8, 23);
    } else {
      g.fillStyle(0x0f1627, 0.16);
      g.fillCircle(px, py - 6, 26);
    }

    g.fillStyle(0x171522, 0.24);
    g.fillEllipse(px, py + 17, 42, 13);
    g.fillStyle(0x39364d, 1);
    g.fillEllipse(px, py + 13, 36, 13);
    g.fillStyle(0x5b5874, 1);
    g.fillRect(px - 15, py - 2, 30, 15);
    g.fillStyle(unlocked ? 0x7c5ce6 : 0x504f63, 1);
    g.fillRect(px - 12, py - 5, 24, 5);
    g.fillStyle(0x2c2a3e, 1);
    g.fillEllipse(px, py + 13, 22, 8);
    g.lineStyle(3, 0x171522, 1);
    g.strokeRect(px - 15, py - 5, 30, 19);
    g.strokeEllipse(px, py + 13, 36, 13);

    g.fillStyle(0x262338, 1);
    g.fillRect(px - 5, py - 24, 10, 20);
    g.lineStyle(2, 0x171522, 1);
    g.strokeRect(px - 5, py - 24, 10, 20);

    if (unlocked) {
      g.fillStyle(0x67e8f9, 0.28);
      g.fillCircle(px, py - 31, 17);
      g.lineStyle(4, 0x67e8f9, 1);
      g.strokeCircle(px, py - 31, 12);
      g.lineStyle(2, 0xc4b5fd, 1);
      g.strokeCircle(px, py - 31, 7);
      g.fillStyle(0xa78bfa, 1);
      g.fillCircle(px, py - 31, 5);
      g.fillStyle(0xf0fdff, 0.95);
      g.fillCircle(px - 2, py - 33, 2);
      g.fillStyle(0x99f6e4, 0.9);
      g.fillCircle(px + 12, py - 17, 2.2);
      g.fillCircle(px - 13, py - 12, 1.8);
      g.fillCircle(px + 10, py - 43, 1.5);
    } else {
      g.fillStyle(0x8b95aa, 0.55);
      g.fillCircle(px, py - 31, 9);
      g.fillStyle(0x3d465b, 1);
      g.fillCircle(px, py - 31, 6);
      g.lineStyle(2, 0x171522, 1);
      g.strokeCircle(px, py - 31, 9);
      g.fillStyle(0x687389, 0.65);
      g.fillRect(px - 8, py + 1, 16, 2);
      g.fillRect(px - 10, py + 6, 20, 2);
    }
  }

  private createNpcs(): void {
    this.map.npcs.forEach((npc) => {
      const px = npc.x * TILE + TILE / 2;
      const py = npc.y * TILE + TILE / 2;
      const sheet = NPC_SHEET[npc.sprite] ?? 'npc_youngster';
      if (npc.sprite === 'sign') return;
      const sprite = this.add.sprite(px, py, sheet, 0);
      sprite.setOrigin(0.5, 0.9);
      sprite.setScale(3);
      sprite.setDepth(py);
      const shadow = this.add.ellipse(px, py + 14, 32, 11, 0x171522, 0.16).setDepth(py - 1);
      sprite.setData('shadow', shadow);
      this.npcSprites.set(npc.id, sprite);
      const isDone = npc.setFlag ? hasFlag(npc.setFlag) : false;
      const label = this.add.text(0, 0, isDone ? npc.name : `${npc.name}${npc.action === 'trainer' || npc.action === 'rocket' || npc.action === 'brock' || npc.action === 'boss' ? ' !' : ''}`, {
        fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
        fontSize: '11px',
        color: '#171522',
        backgroundColor: 'rgba(255, 244, 218, 0.82)',
        padding: { x: 4, y: 2 },
        stroke: '#fff4da',
        strokeThickness: 1
      }).setOrigin(0.5).setScrollFactor(0).setDepth(2000);
      label.setAlpha(0.92);
      this.npcLabels.push({
        text: label,
        worldX: px,
        aboveY: py - 68,
        belowY: py + 38,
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
    const shadow = this.add.ellipse(px, py + 14, 26, 9, 0x171522, 0.2).setDepth(py - 1);
    const label = this.add.text(0, 0, `Lv.${spawn.level} ${species.name}`, {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '11px',
      color: '#173f27',
      backgroundColor: 'rgba(255, 244, 218, 0.88)',
      padding: { x: 4, y: 2 },
      stroke: '#fff4da',
      strokeThickness: 1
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
    this.playerShadow = this.add.ellipse(px, py + 15, 34, 12, 0x171522, 0.18).setDepth(py - 1);
    this.player = this.add.sprite(px, py, this.heroSheet, 0).setOrigin(0.5, 0.9);
    this.player.setScale(3);
    this.player.setDepth(py);
    this.playHeroFacing();
  }

  private playHeroFacing(moving = false): void {
    const usable = this.heroSheet !== 'npc_misty';
    if (usable) {
      const anim = `${this.heroSheet}_${this.facing === 'right' ? 'left' : this.facing}`;
      if (this.anims.exists(anim)) {
        if (moving) this.player.play(anim, true);
        else {
          this.player.anims.stop();
          const frame = this.facing === 'down' ? 0 : this.facing === 'up' ? 1 : 2;
          this.player.setFrame(frame);
        }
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
        y: targetY + 15,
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
    const colors = [0x389030, 0x4ca44e, 0x70c8a0];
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
    print.lineStyle(3, 0x2f7429, 0.58);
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
    if (npc.action === 'brock') {
      if (state.badges.includes('灰色徽章')) return false;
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
      const centerMap = centerByMap[state.currentMap];
      if (centerMap) {
        state.lastCenter = { map: centerMap, x: 13, y: 13 };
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
      if (state.badges.includes('灰色徽章')) {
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
    const isGym = npc.action === 'brock';
    const isBoss = npc.action === 'boss';
    const chapter = chapterForMap(state.currentMap);
    const wordSource = npc.wordModules && npc.wordModules.length > 0
      ? wordSourceForModules(npc.wordModules, chapter?.grade ?? 3, chapter?.term ?? '上', textbookSelection())
      : wordSourceForMap(state.currentMap, textbookSelection());
    const flagsOnWin = npc.setFlag ? [npc.setFlag] : [];
    if (isGym) {
      flagsOnWin.push('brockDefeated');
    }
    const snapshot: BattleSnapshot = {
      id: `trainer-${npc.id}-${Date.now()}`,
      mode: isBoss ? 'boss' : isGym ? 'gym' : isRocket ? 'rocket' : 'trainer',
      title: `${npc.trainerTitle ?? '训练家'} · ${npc.name}`,
      trainerName: npc.name,
      trainerSprite: TRAINER_SPRITE[npc.sprite] ?? (isGym ? 'trainer_brock' : isRocket ? 'trainer_rocketgrunt' : 'trainer_youngster'),
      enemyTeam,
      enemyIndex: 0,
      playerIndex: getFirstHealthyIndex(),
      turn: 0,
      sourceMap: state.currentMap,
      flagsOnWin,
      rewardCoins: isBoss ? 1000 : isGym ? 300 : isRocket ? 120 : 80,
      badge: isGym ? '灰色徽章' : undefined,
      wordPool: wordSource.wordIds,
      bookLabel: wordSource.bookLabel,
      moduleLabel: wordSource.moduleLabel,
      unitTitles: wordSource.unitTitles,
      log: []
    };
    state.activeBattle = snapshot;
    audio.playSfx('encounterTrainer');
    saveNow();
    this.cameras.main.fadeOut(180, 17, 21, 43);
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
    this.cameras.main.fadeOut(220, 17, 21, 43);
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
    this.cameras.main.fadeOut(220, 17, 21, 43);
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
    this.cameras.main.fadeOut(170, 17, 21, 43);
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
