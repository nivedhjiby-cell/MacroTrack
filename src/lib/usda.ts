import { round } from './nutrition';
import type { Macros } from './types';

const API_KEY = import.meta.env.VITE_USDA_API_KEY?.trim() || 'DEMO_KEY';
const ENDPOINT = 'https://api.nal.usda.gov/fdc/v1/foods/search';

export interface UsdaFood {
  id: number;
  name: string;
  dataType: string;
  brand: string;
  per100: Macros;
}

interface RawNutrient {
  nutrientId?: number;
  nutrientName?: string;
  value?: number;
}

interface RawFood {
  fdcId?: number;
  description?: string;
  dataType?: string;
  brandOwner?: string;
  foodNutrients?: RawNutrient[];
}

const IDS: Record<keyof Macros, number[]> = {
  calories: [1008],
  protein: [1003],
  carbs: [1005],
  fat: [1004],
};

const NAMES: Record<keyof Macros, string[]> = {
  calories: ['energy', 'energy (attribute)'],
  protein: ['protein'],
  carbs: ['carbohydrate, by difference', 'carbohydrate'],
  fat: ['total lipid (fat)', 'fat'],
};

function valueFor(nutrients: RawNutrient[], key: keyof Macros): number {
  for (const id of IDS[key]) {
    const found = nutrients.find((nutrient) => nutrient.nutrientId === id && typeof nutrient.value === 'number');
    if (found?.value !== undefined) return found.value;
  }
  const nameMatch = nutrients.find((nutrient) => {
    const name = nutrient.nutrientName?.toLowerCase().trim() ?? '';
    return NAMES[key].some((candidate) => name === candidate) && typeof nutrient.value === 'number';
  });
  return typeof nameMatch?.value === 'number' ? nameMatch.value : 0;
}

function toFood(raw: RawFood): UsdaFood | null {
  if (typeof raw.fdcId !== 'number' || !raw.description) return null;
  const nutrients = Array.isArray(raw.foodNutrients) ? raw.foodNutrients : [];
  return {
    id: raw.fdcId,
    name: raw.description.trim(),
    dataType: raw.dataType ?? '',
    brand: raw.brandOwner ?? '',
    per100: {
      calories: round(valueFor(nutrients, 'calories')),
      protein: round(valueFor(nutrients, 'protein')),
      carbs: round(valueFor(nutrients, 'carbs')),
      fat: round(valueFor(nutrients, 'fat')),
    },
  };
}

async function searchType(query: string, dataType: string, signal?: AbortSignal): Promise<UsdaFood[]> {
  const params = new URLSearchParams({
    api_key: API_KEY,
    query,
    dataType,
    pageSize: '25',
  });
  const response = await fetch(`${ENDPOINT}?${params.toString()}`, { signal });
  if (!response.ok) {
    let detail = '';
    try {
      const body: unknown = await response.json();
      if (typeof body === 'object' && body !== null) {
        const error = (body as { error?: { message?: string }; message?: string }).error;
        detail = error?.message ?? (body as { message?: string }).message ?? '';
      }
    } catch {
      // Ignore parse errors and use the status code below.
    }
    throw new Error(detail ? `USDA request failed: ${detail}` : `USDA request failed (${response.status}).`);
  }
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null) return [];
  const foods = (body as { foods?: unknown }).foods;
  if (!Array.isArray(foods)) return [];
  return foods
    .filter((item): item is RawFood => typeof item === 'object' && item !== null)
    .map(toFood)
    .filter((item): item is UsdaFood => item !== null);
}

/** Foundation and SR Legacy are queried separately so whole foods always rank first. */
export async function searchFoods(query: string, signal?: AbortSignal): Promise<UsdaFood[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const [foundation, legacy] = await Promise.allSettled([
    searchType(trimmed, 'Foundation', signal),
    searchType(trimmed, 'SR Legacy', signal),
  ]);

  const errors: Error[] = [];
  for (const result of [foundation, legacy]) {
    if (result.status === 'rejected') {
      const reason: unknown = result.reason;
      if (reason instanceof DOMException && reason.name === 'AbortError') throw reason;
      errors.push(reason instanceof Error ? reason : new Error('USDA search failed.'));
    }
  }
  if (errors.length === 2) throw errors[0];

  const seen = new Set<number>();
  const results: UsdaFood[] = [];
  for (const group of [foundation, legacy]) {
    if (group.status !== 'fulfilled') continue;
    for (const food of group.value) {
      if (seen.has(food.id)) continue;
      seen.add(food.id);
      results.push(food);
    }
  }
  return results.slice(0, 40);
}

export function usdaKeyInfo(): string {
  return API_KEY;
}
