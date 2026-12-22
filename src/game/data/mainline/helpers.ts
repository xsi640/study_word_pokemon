import type {
  BuildingDefinition,
  NpcDefinition,
  PortalDefinition
} from '../../types';

export const MAP_WIDTH = 26;
export const MAP_HEIGHT = 16;

export type Grid = string[][];

export const makeGrid = (fill: string): Grid =>
  Array.from({ length: MAP_HEIGHT }, () => Array.from({ length: MAP_WIDTH }, () => fill));

export const fillRect = (
  grid: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: string
): void => {
  for (let yy = y; yy < y + h; yy += 1) {
    for (let xx = x; xx < x + w; xx += 1) {
      if (grid[yy] && grid[yy][xx] !== undefined) grid[yy][xx] = tile;
    }
  }
};

export const treeBorder = (grid: Grid): void => {
  fillRect(grid, 0, 0, MAP_WIDTH, 1, 'T');
  fillRect(grid, 0, MAP_HEIGHT - 1, MAP_WIDTH, 1, 'T');
  fillRect(grid, 0, 0, 1, MAP_HEIGHT, 'T');
  fillRect(grid, MAP_WIDTH - 1, 0, 1, MAP_HEIGHT, 'T');
};

export const baseTown = (): Grid => {
  const grid = makeGrid('g');
  treeBorder(grid);
  return grid;
};

export const indoorBase = (floor = 'i'): Grid => {
  const grid = makeGrid(floor);
  treeBorder(grid);
  fillRect(grid, 0, 0, MAP_WIDTH, MAP_HEIGHT, 'W');
  fillRect(grid, 1, 1, MAP_WIDTH - 2, MAP_HEIGHT - 2, floor);
  return grid;
};

export const caveBase = (): Grid => {
  const grid = makeGrid('R');
  treeBorder(grid);
  return grid;
};

export const building = (
  grid: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  style: BuildingDefinition['style'],
  doorX: number,
  doorY: number
): BuildingDefinition => {
  fillRect(grid, x, y, w, h, 'B');
  grid[doorY][doorX] = 'D';
  return { x, y, w, h, label, style, doorX, doorY };
};

export const portal = (
  x: number,
  y: number,
  targetMap: PortalDefinition['targetMap'],
  targetX: number,
  targetY: number,
  requireFlag?: string,
  blockedMessage?: string,
  requireFlags?: string[]
): PortalDefinition => ({ x, y, targetMap, targetX, targetY, requireFlag, blockedMessage, requireFlags });

export const npc = (
  id: string,
  name: string,
  sprite: string,
  x: number,
  y: number,
  dialogue: string[],
  extra: Partial<NpcDefinition> = {}
): NpcDefinition => ({ id, name, sprite, x, y, dialogue, ...extra });
