import Phaser from 'phaser';
import { MAPS } from '../data/maps';
import { SPECIES, TYPE_COLORS } from '../data/species';
import { ALL_WORDS } from '../data/vocabulary';
import { makeQuestion } from '../core/quiz-engine';
import {
  addToParty,
  allFainted,
  getFirstHealthyIndex,
  goToCenter,
  hasFlag,
  makePokemon,
  markSeen,
  recordAnswer,
  saveNow,
  setFlag,
  state
} from '../core/game-state';
import { ui } from '../ui/ui-manager';
import type {
  BattleSnapshot,
  EncounterTableEntry,
  MapId,
  NpcDefinition,
  PlayerCharacter,
  PortalDefinition,
  WorldMapDefinition
} from '../types';

const TILE = 48;
const BLOCKED = new Set(['T', 'w', 'B', 'W', 'R', '#', 'S']);
const COLLIDE_PROPS = new Set(['sign', 'rock', 'cave']);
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

const weightedPick = (entries: EncounterTableEntry[]) => {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * total;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) return entry;
  }
  return entries[entries.length - 1];
};

export class WorldScene extends Phaser.Scene {
  private map!: WorldMapDefinition;
  private player!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private npcSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private moving = false;
  private transitioning = false;
  private facing: 'up' | 'down' | 'left' | 'right' = 'down';
  private lastMoveAt = 0;
  private grassSteps = 0;
  private encounterLock = false;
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

  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.moving = false;
    this.transitioning = false;
    this.facing = state.facing;
    this.heroSheet = HERO_SHEET[state.playerCharacter] ?? HERO_SHEET.red;
    this.encounterLock = false;
    this.npcSprites.clear();
    this.map = MAPS[state.currentMap];
    if (!this.map) {
      state.currentMap = 'pallet';
      state.playerX = 13;
      state.playerY = 12;
      this.map = MAPS.pallet;
    }

    state.playerX = Phaser.Math.Clamp(state.playerX, 1, this.map.width - 2);
    state.playerY = Phaser.Math.Clamp(state.playerY, 1, this.map.height - 2);
    this.ensureSafeSpawn();

    this.cameras.main.setBackgroundColor('#20324b');
    this.drawTerrain();
    this.drawBuildings();
    this.drawProps();
    this.createNpcs();
    this.createPlayer();
    this.setupCamera();
    this.setupInput();

    ui.showHUD();
    this.refreshHud();
    ui.showWorldControls({
      onMove: (dx, dy) => this.tryMove(dx, dy),
      onInteract: () => this.interact(),
      onDex: () => ui.showDex(),
      onParty: () => ui.showParty(),
      onBag: () => ui.showBag()
    });

    this.cameras.main.fadeIn(220, 17, 21, 43);
    this.time.delayedCall(180, () => {
      if (state.pendingToast) {
        ui.showToast(state.pendingToast, 'good');
        state.pendingToast = null;
        saveNow();
      }
    });
    this.time.delayedCall(320, () => {
      if (state.flags.endingPending && !ui.isModalOpen) {
        ui.showEnding(() => undefined);
      }
    });
    saveNow();
  }

  private refreshHud(): void {
    ui.updateHUD(this.map.name, this.map.subtitle);
    ui.bindHUD({
      onMove: (dx, dy) => this.tryMove(dx, dy),
      onInteract: () => this.interact(),
      onDex: () => ui.showDex(),
      onParty: () => ui.showParty(),
      onBag: () => ui.showBag()
    });
  }

  private setupCamera(): void {
    const worldWidth = this.map.width * TILE;
    const worldHeight = this.map.height * TILE;
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.18, 0.18, 0, 24);
    this.cameras.main.setDeadzone(180, 90);
  }

  private setupInput(): void {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.on('keydown-E', () => this.interact());
    this.input.keyboard!.on('keydown-SPACE', () => this.interact());
    this.input.keyboard!.on('keydown-TAB', (event: KeyboardEvent) => {
      event.preventDefault();
      ui.showDex();
    });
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

  private isWalkable(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return false;
    if (BLOCKED.has(this.tileAt(x, y))) return false;
    if (this.npcAt(x, y)) return false;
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
    const tallgrassKeys = ['world_tallgrass', 'world_tallgrass_b', 'world_tallgrass_c', 'world_tallgrass_d'];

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

        if (this.map.id === 'cave') {
          key = tile === 'R' || tile === '#' ? 'world_cave_wall' : 'world_cave_floor';
        } else if (tile === 'w') {
          key = waterKeys[cycle % waterKeys.length];
        } else if (tile === 'T' || tile === '#') {
          key = this.pickTile(x, y, treeKeys);
          depth = py + 20;
        } else if (tile === 'G') {
          key = this.pickTile(x, y, tallgrassKeys);
          depth = py + 4;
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

    if (this.map.id === 'cave') {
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
    this.map.buildings.forEach((building) => {
      const px = building.x * TILE;
      const py = building.y * TILE;
      const w = building.w * TILE;
      const h = building.h * TILE;
      const key = buildingKeys[building.style] ?? 'building_house_red';
      const image = this.add.image(px + w / 2, py + h - 6, key).setOrigin(0.5, 1);
      const source = this.textures.get(key).getSourceImage() as HTMLImageElement;
      const scale = Math.max(1, Math.floor((w - 14) / source.width));
      image.setScale(scale);
      image.setDepth(5 + building.y);

      const shadow = this.add.graphics().setDepth(4 + building.y);
      shadow.fillStyle(0x12301c, 0.18);
      shadow.fillEllipse(px + w / 2, py + h - 8, w * 0.86, 20);

      const spriteTop = py + h - 6 - source.height * scale;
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

  private drawProps(): void {
    this.map.props.forEach((prop) => {
      const px = prop.x * TILE + TILE / 2;
      const py = prop.y * TILE + TILE / 2;
      const g = this.add.graphics().setDepth(py / 10);
      if (prop.kind === 'sign') {
        g.fillStyle(0x7f5738, 1);
        g.fillRect(px - 2, py, 4, 18);
        g.fillStyle(0xd9bd87, 1);
        g.fillRect(px - 17, py - 20, 34, 24);
        g.lineStyle(3, 0x171522, 1);
        g.strokeRect(px - 17, py - 20, 34, 24);
        g.lineStyle(2, 0x6c4a2f, 1);
        g.lineBetween(px - 9, py - 12, px + 9, py - 12);
        g.lineBetween(px - 9, py - 6, px + 5, py - 6);
      } else if (prop.kind === 'flower') {
        g.fillStyle(0xef6b6b, 1);
        g.fillCircle(px - 7, py, 4);
        g.fillStyle(0xf4d34e, 1);
        g.fillCircle(px + 7, py + 4, 4);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(px, py - 6, 3);
      } else if (prop.kind === 'rock') {
        g.fillStyle(0x9b9487, 1);
        g.beginPath();
        g.moveTo(px - 14, py + 12);
        g.lineTo(px - 10, py - 8);
        g.lineTo(px + 8, py - 13);
        g.lineTo(px + 15, py + 4);
        g.lineTo(px + 8, py + 13);
        g.closePath();
        g.fillPath();
        g.lineStyle(3, 0x171522, 1);
        g.strokePath();
      } else if (prop.kind === 'lamp') {
        g.fillStyle(0x5f4a35, 1);
        g.fillRect(px - 3, py - 16, 6, 32);
        g.fillStyle(0xf2d46b, 1);
        g.fillCircle(px, py - 22, 8);
        g.lineStyle(3, 0x171522, 1);
        g.strokeCircle(px, py - 22, 8);
      } else if (prop.kind === 'cave') {
        g.fillStyle(0x50485a, 1);
        g.fillCircle(px, py - 8, 28);
        g.lineStyle(4, 0x171522, 1);
        g.strokeCircle(px, py - 8, 28);
        g.fillStyle(0x171522, 1);
        g.fillEllipse(px, py + 3, 30, 38);
        g.fillStyle(0x2b2433, 1);
        g.fillEllipse(px, py + 6, 20, 28);
      }
    });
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
      const label = this.add.text(px, py - 68, isDone ? npc.name : `${npc.name}${npc.action === 'trainer' || npc.action === 'rocket' || npc.action === 'brock' ? ' !' : ''}`, {
        fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
        fontSize: '11px',
        color: '#171522',
        backgroundColor: 'rgba(255, 244, 218, 0.82)',
        padding: { x: 4, y: 2 },
        stroke: '#fff4da',
        strokeThickness: 1
      }).setOrigin(0.5).setDepth(py + 1);
      label.setAlpha(0.92);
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

  private movePlayerToTile(x: number, y: number, duration = 128): Promise<void> {
    return new Promise((resolve) => {
      const targetX = x * TILE + TILE / 2;
      const targetY = y * TILE + TILE / 2;
      this.tweens.add({
        targets: this.playerShadow,
        x: targetX,
        y: targetY + 15,
        duration,
        ease: 'Sine.out',
        onUpdate: () => this.playerShadow.setDepth(this.playerShadow.y - 1)
      });
      this.tweens.add({
        targets: this.player,
        x: targetX,
        y: targetY,
        duration,
        ease: 'Sine.out',
        onUpdate: () => this.player.setDepth(this.player.y),
        onComplete: () => resolve()
      });
    });
  }

  update(time: number): void {
    this.updateBuildingPlates();
    if (this.transitioning || this.moving || ui.isDialogueOpen || ui.isModalOpen || ui.isQuestionOpen) return;
    if (time - this.lastMoveAt < 145) return;
    let dx = 0;
    let dy = 0;
    if (this.cursors.left.isDown || this.wasd.A.isDown) dx = -1;
    else if (this.cursors.right.isDown || this.wasd.D.isDown) dx = 1;
    else if (this.cursors.up.isDown || this.wasd.W.isDown) dy = -1;
    else if (this.cursors.down.isDown || this.wasd.S.isDown) dy = 1;
    if (dx !== 0 || dy !== 0) {
      this.lastMoveAt = time;
      void this.tryMove(dx, dy);
    }
  }

  private async tryMove(dx: number, dy: number): Promise<void> {
    if (this.transitioning || this.moving || ui.isDialogueOpen || ui.isModalOpen || ui.isQuestionOpen) return;
    this.moving = true;
    this.facing = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';
    state.facing = this.facing;
    if (dx < 0) this.player.setFlipX(true);
    if (dx > 0) this.player.setFlipX(false);
    this.playHeroFacing(true);

    const targetX = state.playerX + dx;
    const targetY = state.playerY + dy;
    const portal = this.portalAt(targetX, targetY);

    if (!this.isWalkable(targetX, targetY)) {
      this.moving = false;
      this.playHeroFacing(false);
      return;
    }
    if (portal?.requireFlag && !hasFlag(portal.requireFlag)) {
      this.moving = false;
      this.playHeroFacing(false);
      await ui.showDialogue([portal.blockedMessage ?? '这条路现在过不去。']);
      return;
    }

    state.playerX = targetX;
    state.playerY = targetY;
    await this.movePlayerToTile(targetX, targetY);
    this.playHeroFacing(false);
    state.totalSteps += 1;
    state.trailProgress += 1;
    saveNow();

    if (portal) {
      this.moving = false;
      this.transitioning = true;
      this.goToMap(portal);
      return;
    }

    const tile = this.tileAt(targetX, targetY);
    const wasGrass = tile === 'G';
    if (wasGrass) {
      this.grassSteps += 1;
      this.rustleGrass(targetX, targetY);
    }

    this.moving = false;
    this.refreshHud();

    if (state.trailProgress >= 15) {
      state.trailProgress = 0;
      saveNow();
      this.refreshHud();
      await this.showTrailChallenge();
      return;
    }

    if (
      wasGrass &&
      this.grassSteps >= 3 &&
      !this.encounterLock &&
      Math.random() < this.map.encounterChance
    ) {
      await this.startWildEncounter();
    }
  }

  private rustleGrass(x: number, y: number): void {
    const px = x * TILE + TILE / 2;
    const py = y * TILE + TILE / 2;
    const rustle = this.add.graphics().setDepth(py + 2);
    rustle.lineStyle(3, 0x173f27, 1);
    rustle.lineBetween(px - 15, py + 8, px - 9, py - 2);
    rustle.lineBetween(px + 10, py + 8, px + 15, py - 2);
    rustle.lineBetween(px - 2, py + 9, px + 3, py - 4);
    this.tweens.add({ targets: rustle, alpha: 0, y: py - 10, duration: 300, onComplete: () => rustle.destroy() });
  }

  private async showTrailChallenge(): Promise<void> {
    const pool = this.map.wordPool.length > 0 ? this.map.wordPool : ALL_WORDS.map((word) => word.id);
    const question = makeQuestion(pool, Math.random() < 0.5 ? 'meaning' : 'context');
    ui.showToast('单词足迹满了！回答一道复习题', 'normal');
    const correct = await ui.askQuestion(question, { label: '单词足迹', progress: '奖励挑战' });
    recordAnswer(question.word.id, correct);
    if (correct) {
      state.coins += 15;
      saveNow();
      this.refreshHud();
      ui.showToast('答对！获得 15 金币，单词掌握度提升', 'good');
    } else {
      ui.showToast(`记住 ${question.word.word} = ${question.word.meaning}`, 'warn');
    }
  }

  private async interact(): Promise<void> {
    if (this.transitioning || this.moving || ui.isDialogueOpen || ui.isModalOpen || ui.isQuestionOpen) return;
    const facingOffsets: Record<string, [number, number]> = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0]
    };
    const [dx, dy] = facingOffsets[state.facing] ?? [0, 1];
    let npc = this.npcAt(state.playerX + dx, state.playerY + dy);
    if (!npc) {
      npc =
        this.npcAt(state.playerX - 1, state.playerY) ??
        this.npcAt(state.playerX + 1, state.playerY) ??
        this.npcAt(state.playerX, state.playerY - 1) ??
        this.npcAt(state.playerX, state.playerY + 1);
    }
    const prop = this.propAt(state.playerX + dx, state.playerY + dy);
    if (npc) {
      this.focusedNpc = npc;
      await this.interactWithNpc(npc);
      return;
    }
    if (prop?.text) {
      await ui.showDialogue([prop.text]);
      return;
    }
    ui.showToast('这里没有可以调查的东西');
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
            '大木博士：在草丛里遇到宝可梦时，选择招式和答题吧。',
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
      ui.showNurse(() => {
        this.refreshHud();
        ui.showToast('队伍恢复满 HP！', 'good');
      });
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
      if (!hasFlag('gymTrainer1Defeated') || !hasFlag('gymTrainer2Defeated')) {
        await ui.showDialogue([
          '小刚：先战胜我的两位学徒吧。',
          '小刚：他们就在道馆两侧。'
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

    await ui.showDialogue(npc.dialogue, npc.name);
  }

  private openShop(): void {
    ui.showShop((kind) => {
      const price = kind === 'pokeball' ? 100 : 40;
      if (state.coins < price) {
        ui.showToast('金币不够，再赢几场战斗吧', 'warn');
        return;
      }
      state.coins -= price;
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
    const flagsOnWin = npc.setFlag ? [npc.setFlag] : [];
    if (isGym) {
      flagsOnWin.push('brockDefeated');
    }
    const snapshot: BattleSnapshot = {
      id: `trainer-${npc.id}-${Date.now()}`,
      mode: isGym ? 'gym' : isRocket ? 'rocket' : 'trainer',
      title: `${npc.trainerTitle ?? '训练家'} · ${npc.name}`,
      trainerName: npc.name,
      trainerSprite: TRAINER_SPRITE[npc.sprite] ?? (isGym ? 'trainer_brock' : isRocket ? 'trainer_rocketgrunt' : 'trainer_youngster'),
      enemyTeam,
      enemyIndex: 0,
      playerIndex: getFirstHealthyIndex(),
      turn: 0,
      sourceMap: state.currentMap,
      flagsOnWin,
      rewardCoins: isGym ? 300 : isRocket ? 120 : 80,
      badge: isGym ? '灰色徽章' : undefined,
      log: []
    };
    state.activeBattle = snapshot;
    saveNow();
    this.cameras.main.fadeOut(180, 17, 21, 43);
    this.time.delayedCall(190, () => this.scene.start('BattleScene'));
  }

  private async startWildEncounter(): Promise<void> {
    if (!this.ensureBattleReady()) return;
    const available = this.map.encounters.filter((entry) => !entry.requireFlag || hasFlag(entry.requireFlag));
    if (available.length === 0) return;
    this.transitioning = true;
    this.moving = false;
    this.encounterLock = true;
    this.grassSteps = 0;
    const entry = weightedPick(available);
    const level = Phaser.Math.Between(entry.minLevel, entry.maxLevel);
    const enemy = makePokemon(entry.speciesId, level);
    markSeen(entry.speciesId);
    const snapshot: BattleSnapshot = {
      id: `wild-${entry.speciesId}-${Date.now()}`,
      mode: 'wild',
      title: `野生的 ${SPECIES[entry.speciesId].name} 出现了！`,
      enemyTeam: [enemy],
      enemyIndex: 0,
      playerIndex: getFirstHealthyIndex(),
      turn: 0,
      sourceMap: state.currentMap,
      flagsOnWin: [],
      rewardCoins: 10,
      catchableSpeciesId: entry.speciesId,
      log: []
    };
    state.activeBattle = snapshot;
    saveNow();
    this.cameras.main.flash(120, 255, 255, 255);
    this.cameras.main.fadeOut(220, 17, 21, 43);
    this.time.delayedCall(230, () => this.scene.start('BattleScene'));
  }

  private goToMap(portal: PortalDefinition): void {
    this.transitioning = true;
    this.moving = false;
    state.currentMap = portal.targetMap;
    state.playerX = portal.targetX;
    state.playerY = portal.targetY;
    saveNow();
    ui.hideWorldControls();
    this.cameras.main.fadeOut(170, 17, 21, 43);
    this.time.delayedCall(180, () => this.scene.restart());
  }
}
