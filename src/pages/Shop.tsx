import { useEffect, useMemo, useState } from 'react';
import { getAllCategories, getAllProducts, type Category, type Product } from '../data/products';
import { CATALOG_EVENT } from '../lib/customProducts';
import { Link, useRouter } from '../lib/router';
import { ProductCard } from '../components/ProductCard';

type Filter = { kind: 'all' } | { kind: 'new' } | { kind: 'gender'; value: 'Women' | 'Men' } | { kind: 'category'; value: Category };

function parseFilter(raw: string | undefined): Filter {
  if (!raw) return { kind: 'all' };
  const v = raw.toLowerCase();
  if (v === 'new' || v === 'all') return v === 'new' ? { kind: 'new' } : { kind: 'all' };
  if (v === 'women') return { kind: 'gender', value: 'Women' };
  if (v === 'men') return { kind: 'gender', value: 'Men' };
  const cat = getAllCategories().find((c) => c.toLowerCase() === v);
  if (cat) return { kind: 'category', value: cat };
  return { kind: 'all' };
}

function applyFilter(products: Product[], filter: Filter, category: Category | 'All'): Product[] {
  let list = products;
  if (filter.kind === 'new') list = list.filter((p) => p.isNew).concat(list.filter((p) => !p.isNew));
  if (filter.kind === 'gender') list = list.filter((p) => p.gender === filter.value || p.gender === 'Unisex');
  if (filter.kind === 'category') list = list.filter((p) => p.category === filter.value);
  if (category !== 'All') list = list.filter((p) => p.category === category);
  return list;
}

function titleFor(filter: Filter): string {
  switch (filter.kind) {
    case 'new':
      return 'New In';
    case 'gender':
      return filter.value;
    case 'category':
      return filter.value;
    default:
      return 'All Pieces';
  }
}

export function Shop() {
  const { path } = useRouter();
  const raw = path.split('/')[2];
  const filter = useMemo(() => parseFilter(raw), [raw]);
  const [category, setCategory] = useState<Category | 'All'>('All');

  // Merged catalogue (static + admin-added), refreshed when a product is added.
  const [catalog, setCatalog] = useState<Product[]>(() => getAllProducts());
  useEffect(() => {
    const refresh = () => setCatalog(getAllProducts());
    refresh();
    window.addEventListener(CATALOG_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(CATALOG_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const categories = useMemo(() => getAllCategories(), [catalog]);
  const list = useMemo(() => applyFilter(catalog, filter, category), [catalog, filter, category]);

  return (
    <div className="rise mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
      <nav className="flex items-center gap-2 text-xs text-stone-400">
        <Link to="/" className="hover:text-[#1a1714]">Home</Link>
        <span>/</span>
        <span className="text-[#1a1714]">{titleFor(filter)}</span>
      </nav>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-b pb-6 hairline">
        <h1 className="display text-4xl text-[#1a1714] sm:text-5xl">{titleFor(filter)}</h1>
        <p className="text-sm text-stone-500">
          {list.length} {list.length === 1 ? 'piece' : 'pieces'}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[200px_1fr]">
        <aside>
          <p className="eyebrow text-stone-500">Category</p>
          <ul className="mt-4 space-y-2.5">
            <li>
              <button
                type="button"
                onClick={() => setCategory('All')}
                className={`text-sm transition-colors ${
                  category === 'All' ? 'font-semibold text-[#1a1714]' : 'text-stone-400 hover:text-[#1a1714]'
                }`}
              >
                All
              </button>
            </li>
            {categories.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`text-sm transition-colors ${
                    category === c ? 'font-semibold text-[#1a1714]' : 'text-stone-400 hover:text-[#1a1714]'
                  }`}
                >
                  {c}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {list.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-3">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center py-20 text-sm text-stone-500">
            No pieces match this filter yet.
          </div>
        )}
      </div>
    </div>
  );
}
