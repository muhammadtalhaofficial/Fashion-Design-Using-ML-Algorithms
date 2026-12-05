// Client-side custom products (MVP: no server DB).
//
// The admin "Products" page writes garments here; the catalogue merges them so
// they appear across the storefront immediately. Persisted in localStorage and
// broadcast via a window event so open tabs re-read on change.

import type { Category, ColorOption } from '../data/products';

const KEY = 'sella.customProducts.v1';
export const CATALOG_EVENT = 'sella:catalog-changed';

/** The minimal fields the admin form captures; the catalogue hydrates the rest. */
export interface RawCustomProduct {
  id: string;
  name: string;
  category: Category;
  gender: 'Women' | 'Men' | 'Unisex';
  priceUsd: number;
  tagline: string;
  description: string;
  colorName: string;
  colorSwatch: string;
  colorFamily: ColorOption['family'];
  /** Optional uploaded product image(s), stored as (resized) data URLs. */
  image?: string;
  images?: string[];
  createdAt: number;
}

export function getRawCustomProducts(): RawCustomProduct[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? (list as RawCustomProduct[]) : [];
  } catch {
    return [];
  }
}

function write(list: RawCustomProduct[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(CATALOG_EVENT));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

/** Slugify a name into a unique product id. */
function makeId(name: string, existing: Set<string>): string {
  const base = `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` || 'custom-item';
  let id = base;
  let n = 2;
  while (existing.has(id)) id = `${base}-${n++}`;
  return id;
}

export function addCustomProduct(
  input: Omit<RawCustomProduct, 'id' | 'createdAt'>,
): RawCustomProduct {
  const list = getRawCustomProducts();
  const id = makeId(input.name, new Set(list.map((p) => p.id)));
  const record: RawCustomProduct = { ...input, id, createdAt: Date.now() };
  write([record, ...list]);
  return record;
}

export function removeCustomProduct(id: string): void {
  write(getRawCustomProducts().filter((p) => p.id !== id));
}

export function updateCustomProduct(
  id: string,
  patch: Partial<Omit<RawCustomProduct, 'id' | 'createdAt'>>,
): void {
  write(getRawCustomProducts().map((p) => (p.id === id ? { ...p, ...patch } : p)));
}
