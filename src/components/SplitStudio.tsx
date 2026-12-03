import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import {
  GARMENTS,
  GARMENT_SIZES,
  type GarmentItem,
  type GarmentSize,
} from '../data/catalog';
import { StudioImage } from './GarmentFallback';

interface SplitStudioProps {
  selectedGarment: GarmentItem;
  selectedSize: GarmentSize;
  onSelectGarment: (garment: GarmentItem) => void;
  onSelectSize: (size: GarmentSize) => void;
  onAddToBag: (garment: GarmentItem, size: GarmentSize) => void;
  onOpenStripView: () => void;
}

export function SplitStudio({
  selectedGarment,
  selectedSize,
  onSelectGarment,
  onSelectSize,
  onAddToBag,
  onOpenStripView,
}: SplitStudioProps) {
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(
    selectedGarment.hotspots[0]?.id ?? null,
  );
  const [justAdded, setJustAdded] = useState(false);

  const currentIdx = GARMENTS.findIndex((g) => g.id === selectedGarment.id);
  const prevGarment = GARMENTS[(currentIdx - 1 + GARMENTS.length) % GARMENTS.length];
  const nextGarment = GARMENTS[(currentIdx + 1) % GARMENTS.length];

  const activeHotspot =
    selectedGarment.hotspots.find((h) => h.id === activeHotspotId) ??
    selectedGarment.hotspots[0];

  const handleSelectGarment = (garment: GarmentItem) => {
    onSelectGarment(garment);
    setActiveHotspotId(garment.hotspots[0]?.id ?? null);
  };

  const handleAdd = () => {
    onAddToBag(selectedGarment, selectedSize);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const displayPackshotSrc =
    selectedGarment.packshotImage ?? selectedGarment.modelImage;
  const isCroppedModelPackshot = !selectedGarment.packshotImage;

  return (
    <section
      id="studio"
      aria-label="Interactive Product Studio and Lookbook"
      className="relative border-b border-zinc-200 bg-white"
    >
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-stretch min-h-[680px] lg:min-h-[760px]">
        {/* Left Pane: Product Studio Inspector */}
        <div className="relative bg-white px-6 py-6 sm:px-10 sm:py-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-zinc-200 overflow-hidden">
          {/* Top Technical Metadata */}
          <div className="flex items-start justify-between gap-4 z-10">
            <div>
              <p className="font-mono text-xs tracking-wide text-zinc-900 tabular-nums">
                27.3193° N · 114.1854° E
              </p>
              <p className="font-mono text-[11px] text-zinc-500 mt-1 tabular-nums">
                {selectedGarment.indexLabel} · {selectedGarment.silhouette}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {GARMENTS.map((garment) => {
                const isSelected = garment.id === selectedGarment.id;
                return (
                  <button
                    key={garment.id}
                    type="button"
                    onClick={() => handleSelectGarment(garment)}
                    title={`${garment.name} (${garment.colorName})`}
                    aria-label={`Select ${garment.name}`}
                    className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                      isSelected
                        ? 'border-zinc-950 scale-110 ring-2 ring-zinc-950/20'
                        : 'border-zinc-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: garment.colorSwatch }}
                  />
                );
              })}
            </div>
          </div>

          {/* Center Packshot Stack with Peeking Neighbor Silhouettes & Hotspots */}
          <div className="relative my-6 flex items-center justify-center min-h-[390px] sm:min-h-[440px]">
            {/* Vertical Hydrostatic Column Label (Matching video's "10 000 MM" left rail) */}
            <div className="hidden sm:flex flex-col items-start gap-1 absolute left-0 top-1/2 -translate-y-1/2 z-10">
              <span className="font-mono text-[11px] tracking-wider text-zinc-500 uppercase">
                Waterproof
              </span>
              <span className="font-mono text-xs font-medium text-zinc-900 tabular-nums">
                {selectedGarment.hydrostaticRating}
              </span>
            </div>

            {/* Subtle Peeking Previous Garment Above */}
            <button
              type="button"
              onClick={() => handleSelectGarment(prevGarment)}
              aria-label={`Switch to previous garment: ${prevGarment.name}`}
              className="hidden sm:block absolute -top-14 right-8 w-28 h-24 opacity-45 hover:opacity-85 transition-opacity -rotate-12 cursor-pointer overflow-hidden"
            >
              <StudioImage
                src={prevGarment.packshotImage ?? prevGarment.modelImage}
                alt={prevGarment.name}
                title={prevGarment.name}
                className={`w-full h-full object-contain ${
                  !prevGarment.packshotImage ? 'object-top scale-125' : ''
                }`}
              />
            </button>

            {/* Primary Centered Garment Packshot */}
            <div className="relative w-full max-w-[360px] aspect-square mx-auto flex items-center justify-center">
              <div
                className={`w-full h-full overflow-hidden flex items-center justify-center ${
                  isCroppedModelPackshot ? 'bg-[#F5F6F7]' : 'bg-white'
                }`}
              >
                <StudioImage
                  src={displayPackshotSrc}
                  alt={`${selectedGarment.name} studio packshot`}
                  title={selectedGarment.name}
                  subtitle={selectedGarment.hydrostaticRating}
                  className={`w-full h-full transition-opacity duration-200 ${
                    isCroppedModelPackshot
                      ? 'object-cover scale-[1.65]'
                      : 'object-contain'
                  }`}
                  // Keep torso centered when displaying cropped model study
                />
              </div>

              {/* Interactive Technical Hotspots */}
              {selectedGarment.hotspots.map((spot) => {
                const isActive = activeHotspot?.id === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveHotspotId(spot.id)}
                    aria-label={spot.title}
                    style={{
                      left: `${spot.xPercent}%`,
                      top: `${spot.yPercent}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center transition-transform duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-zinc-950 text-white scale-110 shadow-md'
                        : 'bg-white/90 text-zinc-900 border border-zinc-300 shadow-sm hover:scale-110'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isActive ? 'bg-white' : 'bg-zinc-900'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Subtle Peeking Next Garment Below */}
            <button
              type="button"
              onClick={() => handleSelectGarment(nextGarment)}
              aria-label={`Switch to next garment: ${nextGarment.name}`}
              className="hidden sm:block absolute -bottom-12 left-10 w-28 h-24 opacity-45 hover:opacity-85 transition-opacity rotate-12 cursor-pointer overflow-hidden"
            >
              <StudioImage
                src={nextGarment.packshotImage ?? nextGarment.modelImage}
                alt={nextGarment.name}
                title={nextGarment.name}
                className={`w-full h-full object-contain ${
                  !nextGarment.packshotImage ? 'object-top scale-125' : ''
                }`}
              />
            </button>
          </div>

          {/* Active Hotspot Callout Strip */}
          {activeHotspot && (
            <div className="mb-5 py-2.5 border-t border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="font-display font-semibold text-zinc-900 whitespace-nowrap">
                {activeHotspot.title}
              </span>
              <span className="text-zinc-600">{activeHotspot.detail}</span>
            </div>
          )}

          {/* Bottom Controls: Unboxed Spec Metadata + Size Circles + Add to Bag */}
          <div className="flex flex-col gap-4 z-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-600">
                <span>{selectedGarment.silhouette}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedGarment.membrane}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedGarment.pocketFeature}</span>
              </div>

              <a
                href={displayPackshotSrc}
                download={`${selectedGarment.id}-studio.jpg`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save image</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div
                role="radiogroup"
                aria-label="Select garment size"
                className="flex items-center gap-2"
              >
                {GARMENT_SIZES.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onSelectSize(size)}
                      className={`w-10 h-10 rounded-full font-mono text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-zinc-950 text-white border border-zinc-950'
                          : 'bg-white text-zinc-800 border border-zinc-300 hover:border-zinc-950'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-zinc-950 text-white text-xs font-mono font-medium tracking-wide hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {justAdded
                    ? 'ADDED TO BAG'
                    : `ADD ${selectedSize} · €${selectedGarment.priceEur}`}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Center Interactive Divider Controls (Matching video's < | > split trigger) */}
        <div className="hidden lg:flex items-center gap-1 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 bg-white border border-zinc-200 shadow-sm px-1.5 py-1.5">
          <button
            type="button"
            onClick={() => handleSelectGarment(prevGarment)}
            aria-label="Previous look"
            className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenStripView}
            title="Expand Horizontal Lookbook Strip"
            className="px-2.5 h-8 text-[11px] font-mono font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            STRIP
          </button>
          <button
            type="button"
            onClick={() => handleSelectGarment(nextGarment)}
            aria-label="Next look"
            className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Pane: Editorial Model Portrait */}
        <div className="relative bg-[#F5F6F7] flex flex-col justify-between min-h-[540px] lg:min-h-[760px] overflow-hidden">
          <div className="relative flex-1 w-full h-full">
            <StudioImage
              src={selectedGarment.modelImage}
              alt={`${selectedGarment.name} editorial lookbook portrait`}
              title={selectedGarment.name}
              subtitle={`${selectedGarment.colorName} · €${selectedGarment.priceEur}`}
              className="w-full h-full object-cover object-top lg:absolute lg:inset-0"
            />
          </div>

          {/* Bottom Editorial Caption Overlay with Measured Scrim */}
          <div className="relative z-10 px-6 py-6 sm:px-10 sm:py-8 bg-gradient-to-t from-white/95 via-white/80 to-transparent flex items-end justify-between gap-6">
            <div>
              <p className="font-mono text-xs text-zinc-600 tabular-nums">
                {selectedGarment.indexLabel}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 mt-1">
                {selectedGarment.name}
              </h1>
              <p className="font-mono text-xs text-zinc-600 mt-1 tabular-nums">
                {selectedGarment.colorName} · €{selectedGarment.priceEur}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenStripView}
                className="px-4 py-2 text-xs font-mono font-medium text-zinc-900 bg-white border border-zinc-300 hover:border-zinc-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Compare Looks
              </button>
              <a
                href={selectedGarment.modelImage}
                download={`${selectedGarment.id}-editorial.jpg`}
                aria-label={`Download ${selectedGarment.name} editorial portrait`}
                className="w-9 h-9 flex items-center justify-center bg-white border border-zinc-300 text-zinc-800 hover:border-zinc-950 transition-colors shrink-0"
              >
                <Download className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
