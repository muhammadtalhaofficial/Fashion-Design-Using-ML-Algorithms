import { useEffect, useState } from 'react';
import { PackagePlus, Trash2, ExternalLink, Check } from 'lucide-react';
import { CATEGORIES, type Category } from '../data/products';
import {
  addCustomProduct,
  getRawCustomProducts,
  removeCustomProduct,
  type RawCustomProduct,
} from '../lib/customProducts';
import { Link } from '../lib/router';
import { usd } from '../lib/format';

const FAMILIES: RawCustomProduct['colorFamily'][] = ['neutral', 'warm', 'cool', 'dark', 'bright'];
const GENDERS: RawCustomProduct['gender'][] = ['Women', 'Men', 'Unisex'];

const EMPTY = {
  name: '',
  category: 'Shirts' as Category,
  gender: 'Unisex' as RawCustomProduct['gender'],
  priceUsd: 120,
  tagline: '',
  description: '',
  colorName: 'White',
  colorSwatch: '#f3f1ea',
  colorFamily: 'neutral' as RawCustomProduct['colorFamily'],
};

export function AdminProducts() {
  const [form, setForm] = useState({ ...EMPTY });
  const [items, setItems] = useState<RawCustomProduct[]>([]);
  const [added, setAdded] = useState<string | null>(null);

  useEffect(() => setItems(getRawCustomProducts()), []);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const canSubmit = form.name.trim().length > 1 && form.priceUsd > 0 && form.tagline.trim().length > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const rec = addCustomProduct({ ...form, name: form.name.trim(), tagline: form.tagline.trim() });
    setItems(getRawCustomProducts());
    setAdded(rec.id);
    setForm({ ...EMPTY });
    setTimeout(() => setAdded(null), 4000);
  };

  const remove = (id: string) => {
    removeCustomProduct(id);
    setItems(getRawCustomProducts());
  };

  return (
    <div className="rise mx-auto max-w-[1100px]">
      <div>
        <h1 className="display text-4xl text-[#1a1714] sm:text-5xl">Products</h1>
        <p className="mt-1 text-sm text-stone-500">
          Add a garment and choose its category — it appears on the storefront and in the shop filters
          straight away. Stored on this device for the MVP (no server database).
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Add form */}
        <form onSubmit={submit} className="border bg-white p-6 hairline">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#1a1714]">
            <PackagePlus className="h-4 w-4 text-[#6c9a7f]" /> New product
          </p>

          <div className="mt-5 space-y-4">
            <Field label="Name">
              <input
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Linen Camp Shirt"
                className="w-full border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Category">
                <select
                  value={form.category}
                  onChange={(e) => set('category', e.target.value as Category)}
                  className="w-full border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Audience">
                <select
                  value={form.gender}
                  onChange={(e) => set('gender', e.target.value as RawCustomProduct['gender'])}
                  className="w-full border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
                >
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Price (USD)">
                <input
                  type="number"
                  min={1}
                  value={form.priceUsd}
                  onChange={(e) => set('priceUsd', Number(e.target.value))}
                  className="w-full border bg-white px-3 py-2 text-sm tabular-nums hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
                />
              </Field>
              <Field label="Colour family">
                <select
                  value={form.colorFamily}
                  onChange={(e) => set('colorFamily', e.target.value as RawCustomProduct['colorFamily'])}
                  className="w-full border bg-white px-3 py-2 text-sm capitalize hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
                >
                  {FAMILIES.map((f) => (
                    <option key={f} value={f} className="capitalize">{f}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Tagline">
              <input
                value={form.tagline}
                onChange={(e) => set('tagline', e.target.value)}
                placeholder="e.g. Relaxed natural-linen shirt"
                className="w-full border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
              />
            </Field>

            <Field label="Description (optional)">
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                rows={2}
                className="w-full resize-none border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
              />
            </Field>

            <div className="grid grid-cols-[1fr_auto] items-end gap-4">
              <Field label="Colour name">
                <input
                  value={form.colorName}
                  onChange={(e) => set('colorName', e.target.value)}
                  className="w-full border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
                />
              </Field>
              <div>
                <label className="eyebrow mb-2 block text-stone-500">Swatch</label>
                <input
                  type="color"
                  aria-label="Colour swatch"
                  value={form.colorSwatch}
                  onChange={(e) => set('colorSwatch', e.target.value)}
                  className="h-10 w-16 cursor-pointer border bg-white hairline"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="mt-6 flex w-full items-center justify-center gap-2 bg-[#1a1714] py-3 text-sm font-medium uppercase tracking-[0.12em] text-[#f4f1ea] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {added ? (<><Check className="h-4 w-4" /> Added — live on the site</>) : (<><PackagePlus className="h-4 w-4" /> Add to catalogue</>)}
          </button>
        </form>

        {/* Live preview + list */}
        <div>
          <p className="text-sm font-semibold text-[#1a1714]">Preview</p>
          <div className="mt-3 border bg-white p-5 hairline">
            <div
              className="relative flex aspect-[4/5] max-h-64 items-center justify-center overflow-hidden rounded-sm"
              style={{ background: `linear-gradient(145deg,#efeae0,#e4ddce 55%,${form.colorSwatch} 150%)` }}
            >
              <div className="text-center">
                <p className="eyebrow text-stone-500">{form.category}</p>
                <p className="display text-2xl text-[#1a1714]">{form.name || 'Product name'}</p>
                <span className="mt-2 inline-block h-4 w-4 rounded-full ring-1 ring-black/10" style={{ backgroundColor: form.colorSwatch }} />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm text-stone-500">{form.tagline || 'Tagline'}</span>
              <span className="text-sm tabular-nums text-[#1a1714]">{usd(form.priceUsd || 0)}</span>
            </div>
          </div>

          <p className="mt-6 text-sm font-semibold text-[#1a1714]">
            Added products ({items.length})
          </p>
          <div className="mt-3 space-y-2">
            {items.length === 0 && (
              <p className="text-sm text-stone-500">None yet — add one and it shows on the main site.</p>
            )}
            {items.map((p) => (
              <div key={p.id} className="flex items-center gap-3 border bg-white p-3 hairline">
                <span className="h-9 w-9 shrink-0 rounded-sm ring-1 ring-black/10" style={{ backgroundColor: p.colorSwatch }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#1a1714]">{p.name}</p>
                  <p className="text-xs text-stone-500">{p.category} · {usd(p.priceUsd)}</p>
                </div>
                <Link
                  to={`/product/${p.id}`}
                  aria-label={`View ${p.name} on the storefront`}
                  className="flex items-center gap-1 text-xs text-[#6c9a7f] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View
                </Link>
                <button
                  type="button"
                  onClick={() => remove(p.id)}
                  aria-label={`Remove ${p.name}`}
                  className="flex h-8 w-8 items-center justify-center text-stone-400 hover:text-[#a4524a]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="eyebrow mb-2 block text-stone-500">{label}</label>
      {children}
    </div>
  );
}
