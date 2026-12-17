import {
  DEFAULT_TEXTBOOK_SELECTION,
  getSelectedWordIds,
  normalizeTextbookSelection
} from '../data/textbooks';

export const SAVE_KEY = 'word-pokemon-save-v1';
export const SAVE_BACKUP_KEY = `${SAVE_KEY}-backup`;
export const PLAYERS_KEY = 'word-pokemon-players-v1';
export const PLAYERS_BACKUP_KEY = `${PLAYERS_KEY}-backup`;
export const PLAYER_SAVE_KEY_PREFIX = `${SAVE_KEY}:player:`;
export const SAVE_VERSION = 4;
export const PLAYER_INDEX_VERSION = 1;

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

export interface SaveRecord {
  [key: string]: unknown;
}

export interface LoadedSave<T> {
  state: T | null;
  source: 'primary' | 'backup' | 'none';
  recovered: boolean;
  reason?: string;
}

export interface PlayerProfileSummary {
  id: string;
  name: string;
  savedAt: number;
  currentMap: string;
  playerCharacter: string;
  badges: number;
  partyCount: number;
  learnedCount: number;
}

export interface PlayerIndex {
  version: number;
  activeId: string | null;
  players: PlayerProfileSummary[];
}

export interface LoadedPlayerIndex {
  index: PlayerIndex;
  source: 'primary' | 'backup' | 'none';
  recovered: boolean;
  reason?: string;
}

const isRecord = (value: unknown): value is SaveRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isFiniteNonNegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

export function getSaveStorage(): SaveStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function readRecord(storage: SaveStorage, key: string): SaveRecord | null {
  const raw = storage.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

type Migration = (record: SaveRecord) => SaveRecord;

// Each migration upgrades exactly one version. Keep them small and append-only so
// old local saves can always be replayed through the full chain.
const MIGRATIONS: Record<number, Migration> = {
  1: (record) => ({ ...record, version: 2 }),
  2: (record) => ({ ...record, version: 3 }),
  3: (record) => {
    const selection = normalizeTextbookSelection({
      selectedTextbookIds: Array.isArray(record.selectedTextbookIds)
        ? record.selectedTextbookIds.filter((id): id is string => typeof id === 'string')
        : DEFAULT_TEXTBOOK_SELECTION.selectedTextbookIds,
      mainTextbookId: typeof record.mainTextbookId === 'string'
        ? record.mainTextbookId
        : DEFAULT_TEXTBOOK_SELECTION.mainTextbookId
    });
    return {
      ...record,
      selectedTextbookIds: selection.selectedTextbookIds,
      mainTextbookId: selection.mainTextbookId,
      version: 4
    };
  }
};

export function migrateSaveRecord(
  record: SaveRecord
): { record: SaveRecord; fromVersion: number; migrated: boolean } | null {
  const version = record.version;
  if (typeof version !== 'number' || !Number.isInteger(version)) return null;
  if (version < 1 || version > SAVE_VERSION) return null;

  let current = record;
  let cursor = version;
  while (cursor < SAVE_VERSION) {
    const migration = MIGRATIONS[cursor];
    if (!migration) return null;
    current = migration(current);
    cursor += 1;
  }

  return { record: current, fromVersion: version, migrated: version !== SAVE_VERSION };
}

function loadFromKeys<T>(
  storage: SaveStorage,
  keys: [string, string],
  normalize: (record: SaveRecord) => T | null
): LoadedSave<T> {
  const sources: Array<'primary' | 'backup'> = ['primary', 'backup'];
  let reason = 'no-save';
  for (const source of sources) {
    const record = readRecord(storage, source === 'primary' ? keys[0] : keys[1]);
    if (!record) continue;
    const migrated = migrateSaveRecord(record);
    if (!migrated) {
      reason = `${source}-unsupported-version`;
      continue;
    }
    const state = normalize(migrated.record);
    if (state) {
      return { state, source, recovered: source === 'backup', reason: migrated.migrated ? 'migrated' : undefined };
    }
    reason = `${source}-invalid-state`;
  }
  return { state: null, source: 'none', recovered: false, reason };
}

export function loadSavedState<T>(
  normalize: (record: SaveRecord) => T | null,
  storage: SaveStorage | null = getSaveStorage()
): LoadedSave<T> {
  if (!storage) return { state: null, source: 'none', recovered: false, reason: 'storage-unavailable' };
  return loadFromKeys(storage, [SAVE_KEY, SAVE_BACKUP_KEY], normalize);
}

function hasStoredState(storage: SaveStorage, keys: [string, string]): boolean {
  for (const key of keys) {
    const record = readRecord(storage, key);
    if (!record || record.started !== true) continue;
    if (migrateSaveRecord(record)) return true;
  }
  return false;
}

export function hasLegacySavedState(storage: SaveStorage | null = getSaveStorage()): boolean {
  if (!storage) return false;
  return hasStoredState(storage, [SAVE_KEY, SAVE_BACKUP_KEY]);
}

function isValidPlayerId(id: string): boolean {
  return /^[A-Za-z0-9_-]{1,80}$/.test(id);
}

export function playerSaveKey(id: string): string {
  return `${PLAYER_SAVE_KEY_PREFIX}${id}`;
}

export function playerBackupKey(id: string): string {
  return `${playerSaveKey(id)}-backup`;
}

export function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `player-${crypto.randomUUID()}`;
  }
  return `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function hasPlayerSavedState(
  id: string,
  storage: SaveStorage | null = getSaveStorage()
): boolean {
  if (!storage || !isValidPlayerId(id)) return false;
  return hasStoredState(storage, [playerSaveKey(id), playerBackupKey(id)]);
}

export function loadPlayerSave<T>(
  id: string,
  normalize: (record: SaveRecord) => T | null,
  storage: SaveStorage | null = getSaveStorage()
): LoadedSave<T> {
  if (!storage) return { state: null, source: 'none', recovered: false, reason: 'storage-unavailable' };
  if (!isValidPlayerId(id)) return { state: null, source: 'none', recovered: false, reason: 'invalid-player-id' };
  return loadFromKeys(storage, [playerSaveKey(id), playerBackupKey(id)], normalize);
}

function parsePlayerSummary(value: unknown): PlayerProfileSummary | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !isValidPlayerId(value.id)) return null;
  if (typeof value.name !== 'string' || !value.name.trim()) return null;
  return {
    id: value.id,
    name: value.name.trim(),
    savedAt: isFiniteNonNegative(value.savedAt) ? value.savedAt : 0,
    currentMap: typeof value.currentMap === 'string' && value.currentMap ? value.currentMap : 'pallet',
    playerCharacter: typeof value.playerCharacter === 'string' && value.playerCharacter
      ? value.playerCharacter
      : 'red',
    badges: isFiniteNonNegative(value.badges) ? Math.round(value.badges) : 0,
    partyCount: isFiniteNonNegative(value.partyCount) ? Math.round(value.partyCount) : 0,
    learnedCount: isFiniteNonNegative(value.learnedCount) ? Math.round(value.learnedCount) : 0
  };
}

function parsePlayerIndex(record: SaveRecord): PlayerIndex | null {
  if (record.version !== PLAYER_INDEX_VERSION || !Array.isArray(record.players)) return null;
  const seen = new Set<string>();
  const players: PlayerProfileSummary[] = [];
  for (const entry of record.players) {
    const player = parsePlayerSummary(entry);
    if (!player || seen.has(player.id)) continue;
    seen.add(player.id);
    players.push(player);
  }
  const activeId = typeof record.activeId === 'string' && seen.has(record.activeId)
    ? record.activeId
    : null;
  return { version: PLAYER_INDEX_VERSION, activeId, players };
}

function emptyPlayerIndex(): PlayerIndex {
  return { version: PLAYER_INDEX_VERSION, activeId: null, players: [] };
}

export function readPlayerIndex(storage: SaveStorage | null = getSaveStorage()): LoadedPlayerIndex {
  if (!storage) {
    return { index: emptyPlayerIndex(), source: 'none', recovered: false, reason: 'storage-unavailable' };
  }
  const sources: Array<'primary' | 'backup'> = ['primary', 'backup'];
  let reason = 'no-player-index';
  for (const source of sources) {
    const record = readRecord(storage, source === 'primary' ? PLAYERS_KEY : PLAYERS_BACKUP_KEY);
    if (!record) continue;
    const index = parsePlayerIndex(record);
    if (index) {
      return { index, source, recovered: source === 'backup', reason: source === 'backup' ? 'primary-unavailable' : undefined };
    }
    reason = `${source}-invalid-player-index`;
  }
  return { index: emptyPlayerIndex(), source: 'none', recovered: false, reason };
}

export function writePlayerIndex(
  index: PlayerIndex,
  storage: SaveStorage | null = getSaveStorage()
): boolean {
  if (!storage) return false;
  try {
    const normalized: PlayerIndex = {
      version: PLAYER_INDEX_VERSION,
      activeId: index.activeId,
      players: index.players
        .map(parsePlayerSummary)
        .filter((player): player is PlayerProfileSummary => Boolean(player))
    };
    const previousRaw = storage.getItem(PLAYERS_KEY);
    const previous = readRecord(storage, PLAYERS_KEY);
    if (previousRaw && previous && parsePlayerIndex(previous)) {
      storage.setItem(PLAYERS_BACKUP_KEY, previousRaw);
    }
    storage.setItem(PLAYERS_KEY, JSON.stringify(normalized));
    return true;
  } catch (error) {
    console.warn('保存玩家索引失败', error);
    return false;
  }
}

export function playerSummaryFromState(id: string, value: unknown): PlayerProfileSummary {
  const record = isRecord(value) ? value : {};
  let learnedCount = 0;
  const selection = normalizeTextbookSelection({
    selectedTextbookIds: Array.isArray(record.selectedTextbookIds)
      ? record.selectedTextbookIds.filter((entry): entry is string => typeof entry === 'string')
      : undefined,
    mainTextbookId: typeof record.mainTextbookId === 'string' ? record.mainTextbookId : undefined
  });
  const selectedWordIds = new Set(getSelectedWordIds(selection));
  if (isRecord(record.wordProgress)) {
    for (const [wordId, progress] of Object.entries(record.wordProgress)) {
      if (selectedWordIds.has(wordId) && isRecord(progress) && typeof progress.mastery === 'number' && progress.mastery > 0) {
        learnedCount += 1;
      }
    }
  }
  return {
    id,
    name: typeof record.playerName === 'string' && record.playerName.trim()
      ? record.playerName.trim()
      : '未命名训练家',
    savedAt: isFiniteNonNegative(record.savedAt) ? record.savedAt : Date.now(),
    currentMap: typeof record.currentMap === 'string' && record.currentMap ? record.currentMap : 'pallet',
    playerCharacter: typeof record.playerCharacter === 'string' && record.playerCharacter
      ? record.playerCharacter
      : 'red',
    badges: Array.isArray(record.badges) ? record.badges.length : 0,
    partyCount: Array.isArray(record.party) ? record.party.length : 0,
    learnedCount
  };
}

export function writePlayerSave<T>(
  id: string,
  value: T,
  storage: SaveStorage | null = getSaveStorage()
): boolean {
  if (!storage || !isValidPlayerId(id)) return false;
  try {
    const primaryKey = playerSaveKey(id);
    const backupKey = playerBackupKey(id);
    const previousRaw = storage.getItem(primaryKey);
    const previousRecord = readRecord(storage, primaryKey);
    if (previousRaw && previousRecord && migrateSaveRecord(previousRecord)) {
      storage.setItem(backupKey, previousRaw);
    }
    storage.setItem(primaryKey, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn('玩家存档失败', error);
    return false;
  }
}

export function savePlayerState<T>(
  id: string,
  value: T,
  makeActive = true,
  storage: SaveStorage | null = getSaveStorage()
): boolean {
  if (!writePlayerSave(id, value, storage)) return false;
  const current = readPlayerIndex(storage).index;
  const summary = playerSummaryFromState(id, value);
  const players = current.players.filter((player) => player.id !== id);
  players.push(summary);
  return writePlayerIndex({
    version: PLAYER_INDEX_VERSION,
    activeId: makeActive ? id : current.activeId ?? id,
    players
  }, storage);
}

export function setActivePlayer(id: string, storage: SaveStorage | null = getSaveStorage()): boolean {
  if (!storage || !isValidPlayerId(id)) return false;
  const loaded = readPlayerIndex(storage);
  if (!loaded.index.players.some((player) => player.id === id)) return false;
  if (loaded.source === 'primary' && loaded.index.activeId === id) return true;
  return writePlayerIndex({ ...loaded.index, activeId: id }, storage);
}

export function getActiveSaveKey(storage: SaveStorage | null = getSaveStorage()): string {
  const { index } = readPlayerIndex(storage);
  return index.activeId ? playerSaveKey(index.activeId) : SAVE_KEY;
}

export function findPlayerIdsInStorage(storage: SaveStorage | null = getSaveStorage()): string[] {
  if (
    !storage ||
    typeof storage.length !== 'number' ||
    typeof storage.key !== 'function'
  ) {
    return [];
  }
  const ids = new Set<string>();
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (!key || !key.startsWith(PLAYER_SAVE_KEY_PREFIX)) continue;
      const suffix = key.slice(PLAYER_SAVE_KEY_PREFIX.length);
      const id = suffix.endsWith('-backup') ? suffix.slice(0, -7) : suffix;
      if (isValidPlayerId(id)) ids.add(id);
    }
  } catch {
    return [];
  }
  return [...ids];
}

export function hasSavedState(storage: SaveStorage | null = getSaveStorage()): boolean {
  if (!storage) return false;
  const index = readPlayerIndex(storage).index;
  if (index.players.length > 0) {
    return index.players.some((player) => hasPlayerSavedState(player.id, storage));
  }
  return hasLegacySavedState(storage);
}

export function writeSavedState<T>(value: T, storage: SaveStorage | null = getSaveStorage()): boolean {
  if (!storage) return false;
  try {
    const previous = storage.getItem(SAVE_KEY);
    if (previous) {
      const previousRecord = readRecord(storage, SAVE_KEY);
      if (previousRecord && migrateSaveRecord(previousRecord)) {
        storage.setItem(SAVE_BACKUP_KEY, previous);
      }
    }
    storage.setItem(SAVE_KEY, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn('存档失败', error);
    return false;
  }
}

export function clearSaveHistory(storage: SaveStorage | null = getSaveStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(SAVE_KEY);
    storage.removeItem(SAVE_BACKUP_KEY);
  } catch (error) {
    console.warn('清空旧存档失败', error);
  }
}
