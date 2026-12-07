import { EMPTY_MACROS, type Macros } from './types';

export function round(value: number, digits = 1): number {
  const factor = 10 ** digits;
  return Math.round((Number.isFinite(value) ? value : 0) * factor) / factor;
}

/** Scale a per-100g nutrition panel to an arbitrary gram weight. */
export function forGrams(per100: Macros, grams: number): Macros {
  const factor = grams / 100;
  return {
    calories: round(per100.calories * factor),
    protein: round(per100.protein * factor),
    carbs: round(per100.carbs * factor),
    fat: round(per100.fat * factor),
  };
}

export function multiply(macros: Macros, factor: number): Macros {
  return {
    calories: round(macros.calories * factor),
    protein: round(macros.protein * factor),
    carbs: round(macros.carbs * factor),
    fat: round(macros.fat * factor),
  };
}

export function sum(entries: Macros[]): Macros {
  return entries.reduce<Macros>(
    (acc, item) => ({
      calories: acc.calories + (Number.isFinite(item.calories) ? item.calories : 0),
      protein: acc.protein + (Number.isFinite(item.protein) ? item.protein : 0),
      carbs: acc.carbs + (Number.isFinite(item.carbs) ? item.carbs : 0),
      fat: acc.fat + (Number.isFinite(item.fat) ? item.fat : 0),
    }),
    { ...EMPTY_MACROS },
  );
}

export function pct(value: number, goal: number): number {
  if (!Number.isFinite(goal) || goal <= 0) return 0;
  return Math.max(0, Math.min(100, (value / goal) * 100));
}

export function remaining(value: number, goal: number): number {
  return round(goal - value);
}

/** Accepts comma or dot decimals and strips stray units before parsing. */
export function parseNumber(input: string): number | null {
  const cleaned = input.replace(/,/g, '.').replace(/[^\d.-]/g, '').trim();
  if (!cleaned) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}
