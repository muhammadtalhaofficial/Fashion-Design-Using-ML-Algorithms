import { ArrowLeft, Plus } from 'lucide-react';
import { GARMENTS, type GarmentItem } from '../data/catalog';
import { StudioImage } from './GarmentFallback';

interface LookbookStripProps {
  selectedGarmentId: string;
  onInspectGarment: (garment: GarmentItem) => void;
  onQuickAdd: (garment: GarmentItem) => void;
  onBackToSplit: () => void;
}

export function LookbookStrip({
  selectedGarmentId,
  onInspectGarment,
  onQuickAdd,
  onBackToSplit,
}: LookbookStripProps) {
  return (
    <section
      id="studio"
      aria-label="Horizontal Lookbook Comparison Strip"
      className="border-b border-zinc-200 bg-[#F5F6F7]"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Top Strip Control Bar */}
        <div className="bg-white border-b border-zinc-200 px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 font-mono text-xs text-zinc-600">
            <span className="text-zinc-950 font-medium">AW26 Lookbook Strip</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">04 Curated Silhouettes</span>
          </div>

          <button
            type="button"
            onClick={onBackToSplit}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-mono font-medium text-zinc-900 bg-white border border-zinc-300 hover:border-zinc-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Split Studio</span>
          </button>
        </div>

        {/* 4-Column Hairline-Divided Lookbook Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
          {GARMENTS.map((garment) => {
            const isSelected = garment.id === selectedGarmentId;
            return (
              <article
                key={garment.id}
                className={`group flex flex-col justify-between bg-[#F5F6F7] transition-colors ${
                  isSelected ? 'bg-white' : 'hover:bg-white'
                }`}
              >
                {/* Top Index & Price Header (Matching video 00:04-00:07 layout) */}
                <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {garment.indexLabel}
                    </p>
                    <h2 className="font-display text-sm font-bold text-zinc-950 mt-0.5">
                      {garment.name}
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-medium text-zinc-900 tabular-nums">
                    €{garment.priceEur}
                  </span>
                </div>

                {/* Portrait Image */}
                <button
                  type="button"
                  onClick={() => onInspectGarment(garment)}
                  className="relative aspect-[3/4] w-full overflow-hidden cursor-pointer text-left"
                  aria-label={`Inspect ${garment.name} in Studio Split`}
                >
                  <StudioImage
                    src={garment.modelImage}
                    alt={`${garment.name} full studio lookbook portrait`}
                    title={garment.name}
                    subtitle={`${garment.colorName} · €${garment.priceEur}`}
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>

                {/* Bottom Action Footer */}
                <div className="px-5 py-4 border-t border-zinc-200 flex items-center justify-between gap-3 bg-white">
                  <button
                    type="button"
                    onClick={() => onInspectGarment(garment)}
                    className="text-xs font-medium text-zinc-700 hover:text-zinc-950 underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Inspect Packshot
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAdd(garment)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium bg-zinc-950 text-white hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Add M</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
