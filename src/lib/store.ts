import { get, set } from 'idb-keyval';
import { DEFAULT_GOALS, type AppData } from './types';

const KEY = 'macrotrack:data:v1';

export function emptyData(): AppData {
  return {
    version: 1,
    goals: { ...DEFAULT_GOALS },
    entries: [],
    savedMeals: [],
  };
}

/** IndexedDB works offline and survives iOS Safari's storage eviction far better than localStorage. */
export async function loadData(): Promise<AppData> {
  try {
    const raw = await get<Partial<AppData>>(KEY);
    if (!raw || typeof raw !== 'object') return emptyData();
    return {
      version: 1,
      goals: { ...DEFAULT_GOALS, ...(raw.goals ?? {}) },
      entries: Array.isArray(raw.entries) ? raw.entries : [],
      savedMeals: Array.isArray(raw.savedMeals) ? raw.savedMeals : [],
    };
  } catch {
    return emptyData();
  }
}

export async function saveData(data: AppData): Promise<void> {
  await set(KEY, data);
}
