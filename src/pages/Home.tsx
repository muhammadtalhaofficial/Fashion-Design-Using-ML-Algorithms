import { useState } from 'react';
import { ArrowRight, Palette, Ruler, Sparkles } from 'lucide-react';
import heroImage from '../assets/images/stone_anorak_model_1796152969672.jpg';
import editorialImage from '../assets/images/graphite_parka_model_1796152971487.jpg';
import { FEATURED, getAllCategories, getAllProducts, productsByCategory, type Category } from '../data/products';
import { Link } from '../lib/router';
import { ProductCard } from '../components/ProductCard';
import { ServiceStrip } from '../components/ServiceStrip';

export function Home() {
  const [category, setCategory] = useState<Category | 'All'>('All');
  const all = getAllProducts();
  const categories = getAllCategories();
  const newArrivals = all.filter((p) => p.isNew).slice(0, 8);
  const list = productsByCategory(category).slice(0, 8);
  const grid = list.length > 0 ? list : FEATURED.slice(0, 8);

  return (
    <div className="rise">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#2a2622]">
        <img
          src={heroImage}
          alt="SELLA Spring / Summer 2024"
          className="absolute inset-0 h-full w-full object-cover object-[70%_30%] opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a1714]/75 via-[#1a1714]/30 to-transparent" />
        <div className="relative mx-auto flex min-h-[56vh] max-w-[1440px] items-center px-4 py-16 sm:px-6 lg:px-10">
          <div className="max-w-xl text-[#f4f1ea]">
            <p className="eyebrow text-[#d8cfc0]">Spring / Summer 2024</p>
            <h1 className="display mt-4 text-5xl leading-[0.98] sm:text-6xl lg:text-7xl">
              Timeless Design.
              <br />
              Modern Essence.
            </h1>
            <p className="mt-6 max-w-sm text-base leading-relaxed text-stone-200">
              Discover effortless pieces crafted for a life well-lived — with AI fit, styling and
              virtual try-on built in.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/shop/women"
                className="bg-[#f4f1ea] px-7 py-3.5 text-sm font-medium uppercase tracking-[0.12em] text-[#1a1714] transition-opacity hover:opacity-90"
              >
                Shop Women
              </Link>
              <Link
                to="/shop/men"
                className="border border-[#f4f1ea]/70 px-7 py-3.5 text-sm font-medium uppercase tracking-[0.12em] text-[#f4f1ea] transition-colors hover:bg-[#f4f1ea] hover:text-[#1a1714]"
              >
                Shop Men
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* New Arrivals — shows every freshly added piece on the landing page */}
      {newArrivals.length > 0 && (
        <section className="bg-[#f4f1ea]">
          <div className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 lg:px-10">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-6 hairline">
              <div>
                <p className="eyebrow text-[#6c9a7f]">Just added</p>
                <h2 className="display mt-2 text-3xl text-[#1a1714] sm:text-4xl">New Arrivals</h2>
              </div>
              <Link
                to="/shop/all"
                className="inline-flex items-center gap-1 border-b border-[#1a1714] pb-1 text-sm font-medium text-[#1a1714]"
              >
                View all {all.length} pieces <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4">
              {newArrivals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Shop by Category */}
      <section className="bg-[#f4f1ea]">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[200px_1fr]">
            <aside>
              <h2 className="display text-2xl text-[#1a1714]">Shop by Category</h2>
              <ul className="mt-6 space-y-2.5">
                {categories.map((c) => (
                  <li key={c}>
                    <button
                      type="button"
                      onClick={() => setCategory(c)}
                      className={`text-sm transition-colors ${
                        category === c
                          ? 'font-semibold text-[#1a1714]'
                          : 'text-stone-400 hover:text-[#1a1714]'
                      }`}
                    >
                      {c}
                    </button>
                  </li>
                ))}
              </ul>
              <Link
                to="/shop/new"
                className="mt-8 inline-flex items-center gap-1 border-b border-[#1a1714] pb-1 text-sm font-medium text-[#1a1714]"
              >
                View All
              </Link>
            </aside>

            <div className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
              {grid.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* AI layer band */}
      <section className="bg-[#efeae0]">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div className="relative aspect-[5/4] overflow-hidden bg-[#2a2622] lg:order-2">
              <img
                src={editorialImage}
                alt="SELLA editorial"
                className="h-full w-full object-cover object-[60%_20%]"
              />
            </div>
            <div className="lg:order-1">
              <p className="eyebrow text-[#6c9a7f]">Intelligence, quietly built in</p>
              <h2 className="display mt-3 text-4xl text-[#1a1714] sm:text-5xl">
                The fitting room, reimagined.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-600">
                Every SELLA piece is backed by a traditional-ML engine — size & fit, colour and
                outfit matching, and demand intelligence — so the store only ever recommends what
                truly fits and is genuinely in stock.
              </p>

              <div className="mt-8 space-y-3">
                <AiLink
                  to="/try-virtually"
                  icon={<Sparkles className="h-4 w-4" />}
                  title="Try Virtually"
                  sub="See a piece on you before you buy"
                />
                <AiLink
                  to="/shop/new"
                  icon={<Ruler className="h-4 w-4" />}
                  title="AI Size Advisor"
                  sub="Your measurements → the right size"
                />
                <AiLink
                  to="/product/stone-anorak"
                  icon={<Palette className="h-4 w-4" />}
                  title="Colour & Outfit Match"
                  sub="AI-paired pieces, filtered to what's in stock"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <ServiceStrip />
    </div>
  );
}

function AiLink({
  to,
  icon,
  title,
  sub,
}: {
  to: string;
  icon: React.ReactNode;
  title: string;
  sub: string;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-4 border bg-white px-5 py-4 transition-colors hover:border-[#1a1714] hairline"
    >
      <span className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center bg-[#1a1714] text-[#f4f1ea]">
          {icon}
        </span>
        <span>
          <span className="block text-sm font-semibold text-[#1a1714]">{title}</span>
          <span className="block text-xs text-stone-500">{sub}</span>
        </span>
      </span>
      <ArrowRight className="h-4 w-4 text-stone-400 transition-transform group-hover:translate-x-1 group-hover:text-[#1a1714]" />
    </Link>
  );
}
