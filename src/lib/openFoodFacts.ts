import { forGrams, round } from './nutrition';
import type { Macros } from './types';

export interface ProductInfo {
  barcode: string;
  name: string;
  brand: string;
  quantity: string;
  servingLabel: string;
  servingGrams: number;
  per100: Macros;
  perServing: Macros;
  imageUrl: string;
}

type Nutriments = Record<string, unknown>;

function nutrientValue(nutriments: Nutriments, key: string, suffix: string): number {
  const keys = [`${key}_${suffix}`, key];
  for (const candidate of keys) {
    const value = nutriments[candidate];
    const parsed = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function energyValue(nutriments: Nutriments, suffix: string): number {
  const kcal = nutrientValue(nutriments, 'energy-kcal', suffix);
  if (kcal > 0) return kcal;
  const kj = nutrientValue(nutriments, 'energy-kj', suffix);
  return kj > 0 ? kj / 4.184 : 0;
}

function panel(nutriments: Nutriments, suffix: string): Macros {
  return {
    calories: round(energyValue(nutriments, suffix)),
    protein: round(nutrientValue(nutriments, 'proteins', suffix)),
    carbs: round(nutrientValue(nutriments, 'carbohydrates', suffix)),
    fat: round(nutrientValue(nutriments, 'fat', suffix)),
  };
}

function readServingGrams(product: Record<string, unknown>): number {
  const quantity = Number(product.serving_quantity);
  const unit = String(product.serving_quantity_unit ?? '').toLowerCase();
  if (Number.isFinite(quantity) && quantity > 0 && (!unit || unit.startsWith('g'))) return round(quantity);

  const label = String(product.serving_size ?? '');
  const match = label.match(/(\d+(?:[.,]\d+)?)\s*(?:g|grams?)\b/i);
  if (match) return round(Number(match[1].replace(',', '.')));
  return 100;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function lookupBarcode(barcode: string, signal?: AbortSignal): Promise<ProductInfo> {
  const clean = barcode.replace(/[^0-9]/g, '');
  if (!clean) throw new Error('Enter a numeric barcode first.');

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(clean)}.json?fields=product_name,product_name_generic,brands,quantity,serving_size,serving_quantity,serving_quantity_unit,nutriments,code,image_front_small_url,image_url`;

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Could not reach Open Food Facts. Check your connection and try again.');
  }
  if (!response.ok) throw new Error(`Open Food Facts returned an error (${response.status}).`);

  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null) throw new Error('Unexpected response from Open Food Facts.');
  const result = body as { status?: number; product?: Record<string, unknown> };
  const product = result.product;
  if (result.status !== 1 || !product) {
    throw new Error(`No product found for barcode ${clean}. You can still add it manually.`);
  }

  const nutriments = (product.nutriments && typeof product.nutriments === 'object' ? product.nutriments : {}) as Nutriments;
  const per100 = panel(nutriments, '100g');
  const servingGrams = readServingGrams(product);
  const servingPanel = panel(nutriments, 'serving');
  const perServing = servingPanel.calories > 0 || servingPanel.protein > 0 || servingPanel.carbs > 0 || servingPanel.fat > 0
    ? servingPanel
    : forGrams(per100, servingGrams);

  const name = readString(product.product_name) || readString(product.product_name_generic) || `Product ${clean}`;

  return {
    barcode: clean,
    name,
    brand: readString(product.brands),
    quantity: readString(product.quantity),
    servingLabel: readString(product.serving_size) || `${servingGrams} g`,
    servingGrams,
    per100,
    perServing,
    imageUrl: readString(product.image_front_small_url) || readString(product.image_url),
  };
}
