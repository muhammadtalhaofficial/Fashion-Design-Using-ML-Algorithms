import { useState } from 'react';
import { Download, Eye, X } from 'lucide-react';
import {
  GARMENTS,
  STUDIO_ASSETS,
  type GarmentItem,
  type StudioAsset,
} from '../data/catalog';
import { StudioImage } from './GarmentFallback';

type AssetFilter = 'all' | 'Editorial Look' | 'Packshot';

interface AssetGalleryProps {
  onSelectGarment: (garment: GarmentItem) => void;
}

export function AssetGallery({ onSelectGarment }: AssetGalleryProps) {
  const [filter, setFilter] = useState<AssetFilter>('all');
  const [lightboxAsset, setLightboxAsset] = useState<StudioAsset | null>(null);

  const visibleAssets =
    filter === 'all'
      ? STUDIO_ASSETS
      : STUDIO_ASSETS.filter((asset) => asset.category === filter);

  return (
    <section
      id="asset-kit"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
    >
      {/* Section Header & Segmented Filter */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-zinc-200">
        <div className="max-w-xl">
          <p className="font-mono text-xs text-zinc-500">
            Studio Photography &amp; Packshot Kit · 06 High-Resolution Plates
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 mt-2 text-balance">
            Generated studio images ready for lookbook and product detail pages
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Filter studio assets"
          className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-md self-start md:self-auto"
        >
          {(['all', 'Editorial Look', 'Packshot'] as const).map((tab) => {
            const active = filter === tab;
            const label = tab === 'all' ? 'All Assets' : `${tab}s`;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Uniform Product & Editorial Asset Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 pt-10">
        {visibleAssets.map((asset) => {
          const linkedGarment = GARMENTS.find((g) => g.id === asset.garmentId);
          return (
            <article
              key={asset.id}
              className="group flex flex-col border border-zinc-200 bg-white transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div
                className={`relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-200 ${
                  asset.category === 'Packshot' ? 'bg-white' : 'bg-[#F5F6F7]'
                }`}
              >
                <StudioImage
                  src={asset.src}
                  alt={asset.title}
                  title={asset.title}
                  subtitle={asset.aspectLabel}
                  onClick={() => setLightboxAsset(asset)}
                  className={`w-full h-full cursor-pointer transition-transform duration-300 group-hover:scale-[1.02] ${
                    asset.category === 'Packshot'
                      ? 'object-contain p-4'
                      : 'object-cover object-top'
                  }`}
                />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <span>{asset.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{asset.aspectLabel}</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-zinc-950 mt-1.5">
                    {asset.title}
                  </h3>
                  <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">
                    {asset.caption}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setLightboxAsset(asset)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </button>
                    {linkedGarment && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectGarment(linkedGarment);
                          document
                            .getElementById('studio')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="text-xs font-medium text-zinc-500 hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Load in Studio
                      </button>
                    )}
                  </div>

                  <a
                    href={asset.src}
                    download={asset.fileName}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium border border-zinc-300 text-zinc-900 hover:border-zinc-950 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>JPG</span>
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Technical Specification Matrix Section */}
      <div id="specifications" className="mt-20 pt-12 border-t border-zinc-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-mono text-xs text-zinc-500">
              Garment Engineering Matrix
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-950 mt-1">
              Hydrostatic &amp; Shell Specifications
            </h2>
          </div>
          <p className="text-xs text-zinc-500">
            Select any row to load the garment in the interactive split studio.
          </p>
        </div>

        <div className="overflow-x-auto border border-zinc-200">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 font-mono text-xs text-zinc-600">
                <th className="py-3.5 px-4 font-medium">Index</th>
                <th className="py-3.5 px-4 font-medium">Garment</th>
                <th className="py-3.5 px-4 font-medium">Construction</th>
                <th className="py-3.5 px-4 font-medium">Waterproof</th>
                <th className="py-3.5 px-4 font-medium">Breathability</th>
                <th className="py-3.5 px-4 font-medium">Weight</th>
                <th className="py-3.5 px-4 font-medium text-right">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 bg-white">
              {GARMENTS.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => {
                    onSelectGarment(item);
                    document
                      .getElementById('studio')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="hover:bg-zinc-50 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-4 font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                    {item.indexLabel}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-zinc-950 whitespace-nowrap">
                    {item.name}
                  </td>
                  <td className="py-3.5 px-4 text-zinc-600 whitespace-nowrap">
                    {item.silhouette} · {item.membrane}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-zinc-900 tabular-nums whitespace-nowrap">
                    {item.hydrostaticRating}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
                    {item.breathability}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
                    {item.weightGrams} g
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs font-medium text-zinc-950 text-right tabular-nums whitespace-nowrap">
                    €{item.priceEur}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full-Resolution Asset Lightbox Modal */}
      {lightboxAsset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxAsset.title}
          className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxAsset(null)}
        >
          <div
            className="bg-white max-w-3xl w-full border border-zinc-200 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-zinc-500">
                  {lightboxAsset.category} · {lightboxAsset.aspectLabel}
                </p>
                <h3 className="font-display text-base font-bold text-zinc-950">
                  {lightboxAsset.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxAsset.src}
                  download={lightboxAsset.fileName}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono font-medium bg-zinc-950 text-white hover:bg-zinc-800 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download JPG</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxAsset(null)}
                  aria-label="Close preview"
                  className="w-9 h-9 flex items-center justify-center border border-zinc-200 text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-[#F5F6F7] flex items-center justify-center max-h-[75vh] overflow-hidden p-4">
              <StudioImage
                src={lightboxAsset.src}
                alt={lightboxAsset.title}
                title={lightboxAsset.title}
                className="max-h-[68vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
