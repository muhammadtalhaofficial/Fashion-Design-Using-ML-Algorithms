import { useEffect, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, Sparkles, User, X } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { useCart } from '../lib/cart';
import { useWishlist } from '../lib/wishlist';

const NAV: { label: string; to: string; accent?: boolean }[] = [
  { label: 'New In', to: '/shop/new' },
  { label: 'Women', to: '/shop/women' },
  { label: 'Men', to: '/shop/men' },
  { label: 'Accessories', to: '/shop/accessories' },
  { label: 'Try Virtually', to: '/try-virtually', accent: true },
];

export function Header() {
  const { count, open } = useCart();
  const { count: wishCount } = useWishlist();
  const { path } = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-[#f4f1ea]/90 backdrop-blur transition-shadow hairline ${
        scrolled ? 'shadow-[0_1px_0_rgba(26,23,20,0.06)]' : ''
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-4 sm:px-6 lg:px-10">
        {/* Left: mobile menu toggle */}
        <button
          type="button"
          aria-label="Open menu"
          className="lg:hidden"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        {/* Logo */}
        <Link
          to="/"
          aria-label="SELLA home"
          className="display select-none text-2xl tracking-[0.35em] text-[#1a1714] sm:text-[1.7rem]"
        >
          SELLA
        </Link>

        {/* Center nav (desktop) */}
        <nav className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) => {
            const active = path === item.to || path.startsWith(item.to + '/');
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`group relative flex items-center gap-1 text-[0.78rem] font-medium uppercase tracking-[0.12em] transition-colors ${
                  item.accent
                    ? 'text-[#1a1714]'
                    : active
                      ? 'text-[#1a1714]'
                      : 'text-stone-500 hover:text-[#1a1714]'
                }`}
              >
                {item.accent && <Sparkles className="h-3.5 w-3.5 text-[#6c9a7f]" />}
                {item.label}
                <span
                  className={`absolute -bottom-1 left-0 h-px bg-[#1a1714] transition-all ${
                    active ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Right icons */}
        <div className="flex items-center gap-4 sm:gap-5">
          <Link to="/shop/all" aria-label="Search" className="hidden text-stone-600 hover:text-[#1a1714] sm:block">
            <Search className="h-[1.15rem] w-[1.15rem]" />
          </Link>
          <Link
            to="/wishlist"
            aria-label={`Wishlist, ${wishCount} items`}
            className="relative text-stone-600 hover:text-[#1a1714]"
          >
            <Heart className={`h-[1.15rem] w-[1.15rem] ${wishCount > 0 ? 'fill-[#1a1714] text-[#1a1714]' : ''}`} />
            {wishCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1a1714] px-1 text-[0.6rem] font-semibold text-[#f4f1ea] tabular-nums">
                {wishCount}
              </span>
            )}
          </Link>
          <button type="button" aria-label="Account" className="hidden text-stone-600 hover:text-[#1a1714] sm:block">
            <User className="h-[1.15rem] w-[1.15rem]" />
          </button>
          <button
            type="button"
            aria-label={`Bag, ${count} items`}
            onClick={open}
            className="relative text-[#1a1714]"
          >
            <ShoppingBag className="h-[1.2rem] w-[1.2rem]" />
            {count > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1a1714] px-1 text-[0.6rem] font-semibold text-[#f4f1ea] tabular-nums">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <nav className="border-t px-4 pb-4 pt-2 lg:hidden hairline">
          {NAV.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="flex items-center gap-2 border-b py-3 text-sm uppercase tracking-[0.12em] text-[#1a1714] last:border-b-0 hairline"
            >
              {item.accent && <Sparkles className="h-4 w-4 text-[#6c9a7f]" />}
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
