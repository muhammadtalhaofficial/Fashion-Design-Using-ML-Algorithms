import { useMemo, useState } from 'react';
import { BrainCircuit, Check, Palette, Ruler, Sparkles, TrendingUp } from 'lucide-react';
import { GARMENTS } from '../data/catalog';

type ColorMode = 'contrast' | 'matching' | 'best';

export function MVPFeatures() {
  const [selectedId, setSelectedId] = useState(GARMENTS[2].id);
  const [colorMode, setColorMode] = useState<ColorMode>('best');
  const [size, setSize] = useState('M');
  const garment = useMemo(
    () => GARMENTS.find((item) => item.id === selectedId) ?? GARMENTS[2],
    [selectedId],
  );

  const colorCopy = {
    contrast: `Contrast pick for ${garment.colorName}: choose a lighter or complementary tone available in the catalog.`,
    matching: `Matching pick for ${garment.colorName}: stay within a coordinated tonal family.`,
    best: `Best AI match for ${garment.colorName}: rank compatible colors, then keep only items currently available in the store.`,
  }[colorMode];

  return (
    <section id="ai-mvp" className="border-b border-zinc-200 bg-zinc-50">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="max-w-3xl">
          <p className="font-mono text-xs text-zinc-500">AI LAYER · ML-FIRST MVP</p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-950 mt-2">
            Fashion recommendations, sizing and prediction — without the VTO dependency.
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed mt-4">
            This one-page experience is the presentation layer for the university MVP.
            Real predictions will be served by the evaluated ML models documented in
            <span className="font-mono text-zinc-900"> /ml</span> and exposed through the FastAPI boundary.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-10">
          <article className="bg-white border border-zinc-200 p-6">
            <div className="w-9 h-9 bg-zinc-950 text-white flex items-center justify-center">
              <Ruler className="w-4 h-4" />
            </div>
            <p className="font-mono text-[11px] text-zinc-500 mt-6">01 · SIZE & FIT</p>
            <h3 className="font-display text-xl font-bold mt-1">AI Size Advisor</h3>
            <p className="text-sm text-zinc-600 mt-2 leading-relaxed">
              Measurements, product size charts and fit feedback feed the selected
              classification model. The final result is a recommendation, not a fit guarantee.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {['S', 'M', 'L', 'XL'].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSize(value)}
                  className={`w-9 h-9 border text-xs font-mono ${size === value ? 'bg-zinc-950 text-white border-zinc-950' : 'border-zinc-300 hover:border-zinc-950'}`}
                >
                  {value}
                </button>
              ))}
              <span className="ml-auto font-mono text-[11px] text-zinc-500">demo input</span>
            </div>
            <div className="mt-4 p-3 bg-zinc-50 border border-zinc-200">
              <p className="text-xs text-zinc-500">Current UI selection</p>
              <p className="font-mono text-sm font-medium mt-1">Size {size}</p>
            </div>
          </article>

          <article className="bg-white border border-zinc-200 p-6">
            <div className="w-9 h-9 bg-zinc-950 text-white flex items-center justify-center">
              <Palette className="w-4 h-4" />
            </div>
            <p className="font-mono text-[11px] text-zinc-500 mt-6">02 · COLOR MATCH</p>
            <h3 className="font-display text-xl font-bold mt-1">Choose Your Match</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {([
                ['contrast', 'Contrast'],
                ['matching', 'Matching'],
                ['best', 'Best AI Match'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setColorMode(value)}
                  className={`px-3 py-2 text-xs font-mono border ${colorMode === value ? 'bg-zinc-950 text-white border-zinc-950' : 'border-zinc-300 hover:border-zinc-950'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed mt-4">{colorCopy}</p>
            <div className="mt-5 flex items-center gap-2">
              <span className="w-7 h-7 rounded-full border border-zinc-300" style={{ backgroundColor: garment.colorSwatch }} />
              <span className="font-mono text-xs">{garment.colorName}</span>
              <span className="text-zinc-400">→</span>
              <span className="font-mono text-xs">inventory filtered</span>
            </div>
          </article>

          <article className="bg-white border border-zinc-200 p-6">
            <div className="w-9 h-9 bg-zinc-950 text-white flex items-center justify-center">
              <BrainCircuit className="w-4 h-4" />
            </div>
            <p className="font-mono text-[11px] text-zinc-500 mt-6">03 · ML ENGINE</p>
            <h3 className="font-display text-xl font-bold mt-1">Eight Required Techniques</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-4 text-xs font-mono text-zinc-600">
              {['Logistic Regression', 'Linear Regression', 'SVM', 'Gradient Descent', 'KNN', 'Decision Tree', 'Random Forest', 'Boosting'].map((name) => (
                <span key={name} className="flex items-center gap-1.5">
                  <Check className="w-3 h-3 text-zinc-950" /> {name}
                </span>
              ))}
            </div>
          </article>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          <article className="bg-zinc-950 text-white p-6 sm:p-8">
            <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
              <Sparkles className="w-3.5 h-3.5" />
              RECOMMENDATION ENGINE
            </div>
            <h3 className="font-display text-2xl font-bold mt-3">Only recommend what the shop can actually sell.</h3>
            <p className="text-sm text-zinc-300 leading-relaxed mt-3 max-w-xl">
              Similarity and preference signals can rank products, but the final result
              must be intersected with current inventory, selected color and size availability.
            </p>
          </article>

          <article className="bg-white border border-zinc-200 p-6 sm:p-8">
            <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500">
              <TrendingUp className="w-3.5 h-3.5" />
              FORECASTING
            </div>
            <h3 className="font-display text-2xl font-bold mt-3 text-zinc-950">Demand and purchase signals become measurable.</h3>
            <p className="text-sm text-zinc-600 leading-relaxed mt-3 max-w-xl">
              Linear Regression and Boosting can support numerical demand forecasting
              when timestamped sales data is available; Logistic Regression can estimate
              purchase likelihood when defensible labels exist.
            </p>
          </article>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 text-[11px] font-mono text-zinc-500">
          <span className="px-2 py-1 border border-zinc-300 bg-white">DATASET → PREPROCESSING → TRAINING → EVALUATION → API</span>
          <span className="px-2 py-1 border border-zinc-300 bg-white">VTO = PHASE 2</span>
        </div>
      </div>
    </section>
  );
}
