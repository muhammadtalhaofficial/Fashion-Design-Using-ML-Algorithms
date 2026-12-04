import { useState } from 'react';
import { Heart } from 'lucide-react';
import type { Product } from '../data/products';
import { Link } from '../lib/router';
import { usd } from '../lib/format';
import { ProductMedia } from './ProductMedia';

export function ProductCard({ product }: { product: Product }) {
  const [liked, setLiked] = useState(false);

  return (
    <div className="group flex flex-col">
      <Link
        to={`/product/${product.id}`}
        className="lift relative block aspect-[4/5] overflow-hidden rounded-sm bg-[#e8e1d5]"
      >
        <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
          <ProductMedia product={product} />
        </div>

        {product.isNew && (
          <span className="absolute left-3 top-3 bg-[#1a1714] px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.15em] text-[#f4f1ea]">
            New
          </span>
        )}

        <button
          type="button"
          aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={(e) => {
            e.preventDefault();
            setLiked((v) => !v);
          }}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#1a1714] opacity-0 backdrop-blur transition-opacity hover:bg-white group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-[#1a1714]' : ''}`} />
        </button>
      </Link>

      <div className="mt-3 flex items-start justify-between gap-2">
        <div>
          <Link
            to={`/product/${product.id}`}
            className="text-[0.92rem] font-medium text-[#1a1714] hover:underline"
          >
            {product.name}
          </Link>
          <p className="mt-0.5 text-[0.78rem] text-stone-500">{product.tagline}</p>
        </div>
        <span className="shrink-0 text-[0.9rem] text-[#1a1714] tabular-nums">
          {usd(product.priceUsd)}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        {product.colors.map((c) => (
          <span
            key={c.name}
            title={c.name}
            className="h-3.5 w-3.5 rounded-full ring-1 ring-black/15"
            style={{ backgroundColor: c.swatch }}
          />
        ))}
      </div>
    </div>
  );
}
