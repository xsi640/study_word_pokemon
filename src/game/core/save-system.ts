export const SAVE_KEY = 'word-pokemon-save-v1';
export const SAVE_BACKUP_KEY = `${SAVE_KEY}-backup`;
export const SAVE_VERSION = 3;

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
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

const isRecord = (value: unknown): value is SaveRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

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
  2: (record) => ({ ...record, version: 3 })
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

export function loadSavedState<T>(
  normalize: (record: SaveRecord) => T | null,
  storage: SaveStorage | null = getSaveStorage()
): LoadedSave<T> {
  if (!storage) return { state: null, source: 'none', recovered: false, reason: 'storage-unavailable' };

  const keys: Array<'primary' | 'backup'> = ['primary', 'backup'];
  let reason = 'no-save';
  for (const source of keys) {
    const key = source === 'primary' ? SAVE_KEY : SAVE_BACKUP_KEY;
    const record = readRecord(storage, key);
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

export function hasSavedState(storage: SaveStorage | null = getSaveStorage()): boolean {
  if (!storage) return false;
  for (const key of [SAVE_KEY, SAVE_BACKUP_KEY]) {
    const record = readRecord(storage, key);
    if (!record || record.started !== true) continue;
    if (migrateSaveRecord(record)) return true;
  }
  return false;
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
