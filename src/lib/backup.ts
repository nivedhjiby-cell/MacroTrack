import { round } from './nutrition';
import {
  DEFAULT_GOALS,
  MEAL_SLOTS,
  type AppData,
  type FoodEntry,
  type Goals,
  type Macros,
  type MealSlot,
  type SavedMeal,
  type SavedMealItem,
} from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? round(parsed) : fallback;
}

function toStringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.slice(0, 300) : fallback;
}

function toMealSlot(value: unknown): MealSlot {
  return typeof value === 'string' && MEAL_SLOTS.includes(value as MealSlot) ? (value as MealSlot) : 'snacks';
}

function toMacros(value: Record<string, unknown>): Macros {
  return {
    calories: toNumber(value.calories ?? value.kcal),
    protein: toNumber(value.protein ?? value.proteins),
    carbs: toNumber(value.carbs ?? value.carbohydrates),
    fat: toNumber(value.fat ?? value.fats),
  };
}

function toGoals(value: unknown): Goals {
  if (!isRecord(value)) return { ...DEFAULT_GOALS };
  return { ...DEFAULT_GOALS, ...toMacros(value) };
}

function toEntry(value: unknown): FoodEntry | null {
  if (!isRecord(value)) return null;
  const name = toStringValue(value.name ?? value.productName);
  if (!name) return null;
  const source = value.source;
  return {
    id: toStringValue(value.id) || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(value.date)) ? String(value.date) : '',
    meal: toMealSlot(value.meal),
    name,
    grams: typeof value.grams === 'number' && Number.isFinite(value.grams) ? value.grams : null,
    source: source === 'barcode' || source === 'usda' || source === 'manual' || source === 'saved' ? source : 'manual',
    createdAt: toNumber(value.createdAt, Date.now()),
    ...toMacros(value),
  };
}

function toSavedMealItem(value: unknown): SavedMealItem | null {
  if (!isRecord(value)) return null;
  const name = toStringValue(value.name);
  if (!name) return null;
  return {
    name,
    grams: typeof value.grams === 'number' && Number.isFinite(value.grams) ? value.grams : null,
    ...toMacros(value),
  };
}

function toSavedMeal(value: unknown): SavedMeal | null {
  if (!isRecord(value)) return null;
  const name = toStringValue(value.name);
  if (!name) return null;
  const rawItems = Array.isArray(value.items) ? value.items : [];
  const items = rawItems.map(toSavedMealItem).filter((item): item is SavedMealItem => item !== null);
  if (!items.length) return null;
  return {
    id: toStringValue(value.id) || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name,
    items,
    createdAt: toNumber(value.createdAt, Date.now()),
  };
}

/** Validate and normalise an imported JSON backup. Throws a human-readable error. */
export function parseBackup(text: string): AppData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (!isRecord(raw)) throw new Error('The backup must be a JSON object.');

  const rawEntries = raw.entries ?? raw.foodLog;
  const rawMeals = raw.savedMeals ?? raw.presets;
  if (!Array.isArray(rawEntries) && !Array.isArray(rawMeals)) {
    throw new Error('No food entries or saved meals were found in this file.');
  }

  const entries = (Array.isArray(rawEntries) ? rawEntries : [])
    .map(toEntry)
    .filter((entry): entry is FoodEntry => entry !== null && entry.date !== '');
  const savedMeals = (Array.isArray(rawMeals) ? rawMeals : [])
    .map(toSavedMeal)
    .filter((meal): meal is SavedMeal => meal !== null);

  return {
    version: 1,
    goals: toGoals(raw.goals),
    entries,
    savedMeals,
  };
}

/** Merge by id: incoming entries win on conflict, current goals are kept. */
export function mergeBackup(current: AppData, incoming: AppData): AppData {
  const entries = new Map(current.entries.map((entry) => [entry.id, entry]));
  for (const entry of incoming.entries) entries.set(entry.id, entry);

  const meals = new Map(current.savedMeals.map((meal) => [meal.id, meal]));
  for (const meal of incoming.savedMeals) meals.set(meal.id, meal);

  return {
    version: 1,
    goals: { ...current.goals },
    entries: [...entries.values()].sort((a, b) => b.createdAt - a.createdAt),
    savedMeals: [...meals.values()].sort((a, b) => b.createdAt - a.createdAt),
  };
}

export function downloadBackup(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `macrotrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
