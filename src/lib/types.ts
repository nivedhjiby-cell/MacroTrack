export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type EntrySource = 'barcode' | 'usda' | 'manual' | 'saved';

export interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodEntry extends Macros {
  id: string;
  date: string;
  meal: MealSlot;
  name: string;
  grams: number | null;
  source: EntrySource;
  createdAt: number;
}

export interface Goals extends Macros {}

export interface SavedMealItem extends Macros {
  name: string;
  grams: number | null;
}

export interface SavedMeal {
  id: string;
  name: string;
  items: SavedMealItem[];
  createdAt: number;
}

export interface AppData {
  version: 1;
  goals: Goals;
  entries: FoodEntry[];
  savedMeals: SavedMeal[];
}

export const MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

export const MEAL_LABELS: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snacks: 'Snacks',
};

export const DEFAULT_GOALS: Goals = {
  calories: 2000,
  protein: 150,
  carbs: 220,
  fat: 65,
};

export const EMPTY_MACROS: Macros = { calories: 0, protein: 0, carbs: 0, fat: 0 };

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
