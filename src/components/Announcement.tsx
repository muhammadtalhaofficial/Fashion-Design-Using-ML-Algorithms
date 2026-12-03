import { ChevronDown } from 'lucide-react';

export function Announcement() {
  return (
    <div className="bg-[#1a1714] text-[#f4f1ea]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-2 text-[0.72rem] sm:px-6 lg:px-10">
        <span className="hidden sm:block text-stone-400">AI fit · styling · virtual try-on</span>
        <span className="mx-auto font-medium tracking-wide sm:mx-0">
          Complimentary shipping on all orders over $250
        </span>
        <button
          type="button"
          className="hidden items-center gap-1 text-stone-300 hover:text-white sm:flex"
        >
          Ship to: United States <ChevronDown className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
