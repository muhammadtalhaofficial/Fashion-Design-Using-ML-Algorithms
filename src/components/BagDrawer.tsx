import { useState } from 'react';
import { Check, Minus, Plus, Trash2, X } from 'lucide-react';
import type { GarmentItem, GarmentSize } from '../data/catalog';
import { StudioImage } from './GarmentFallback';

export interface BagLineItem {
  garment: GarmentItem;
  size: GarmentSize;
  quantity: number;
}

interface BagDrawerProps {
  isOpen: boolean;
  items: BagLineItem[];
  onClose: () => void;
  onUpdateQty: (garmentId: string, size: GarmentSize, delta: number) => void;
  onRemoveItem: (garmentId: string, size: GarmentSize) => void;
  onClearBag: () => void;
}

export function BagDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearBag,
}: BagDrawerProps) {
  const [orderConfirmed, setOrderConfirmed] = useState(false);

  if (!isOpen) {
    return null;
  }

  const subtotal = items.reduce(
    (sum, entry) => sum + entry.garment.priceEur * entry.quantity,
    0,
  );
  const freeShippingThreshold = 400;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  const handleCheckout = () => {
    setOrderConfirmed(true);
    onClearBag();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col justify-between border-l border-zinc-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-950">
              Shopping Bag
            </h2>
            <p className="font-mono text-xs text-zinc-500 mt-0.5 tabular-nums">
              {items.reduce((acc, i) => acc + i.quantity, 0)} Items
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setOrderConfirmed(false);
              onClose();
            }}
            aria-label="Close bag"
            className="w-9 h-9 flex items-center justify-center border border-zinc-200 text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {orderConfirmed ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-11 h-11 mx-auto bg-zinc-950 text-white rounded-full flex items-center justify-center">
                <Check className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-zinc-950">
                Order #1042 Confirmed
              </h3>
              <p className="text-sm text-zinc-600 max-w-xs mx-auto leading-relaxed">
                Preparing shipment from our Nordic dispatch studio. Your dispatch notice is ready.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOrderConfirmed(false);
                  onClose();
                }}
                className="mt-4 px-5 py-2.5 text-xs font-mono font-medium bg-zinc-950 text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-display text-base font-semibold text-zinc-900">
                Your bag is empty
              </p>
              <p className="text-sm text-zinc-500">
                Select a size in the Studio Split view to add outerwear to your bag.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {items.map((entry) => (
                <li
                  key={`${entry.garment.id}-${entry.size}`}
                  className="py-4 flex gap-4"
                >
                  <div className="w-20 h-24 bg-[#F5F6F7] border border-zinc-200 shrink-0 overflow-hidden">
                    <StudioImage
                      src={entry.garment.modelImage}
                      alt={entry.garment.name}
                      title={entry.garment.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-semibold text-zinc-950 truncate">
                          {entry.garment.name}
                        </p>
                        <p className="font-mono text-xs text-zinc-500 mt-0.5">
                          {entry.garment.colorName} · Size {entry.size}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-medium text-zinc-950 tabular-nums shrink-0">
                        €{entry.garment.priceEur * entry.quantity}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-zinc-300">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(entry.garment.id, entry.size, -1)
                          }
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(entry.garment.id, entry.size, 1)
                          }
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onRemoveItem(entry.garment.id, entry.size)
                        }
                        aria-label={`Remove ${entry.garment.name}`}
                        className="text-zinc-400 hover:text-zinc-950 transition-colors cursor-pointer p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {!orderConfirmed && items.length > 0 && (
          <div className="px-6 py-5 border-t border-zinc-200 bg-zinc-50 space-y-4">
            <p className="font-mono text-xs text-zinc-600 tabular-nums">
              {remainingForFreeShipping === 0
                ? 'Complimentary express courier shipping unlocked.'
                : `Add €${remainingForFreeShipping} more for complimentary express shipping.`}
            </p>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-700">Subtotal</span>
              <span className="font-mono text-base font-semibold text-zinc-950 tabular-nums">
                €{subtotal}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3 bg-zinc-950 text-white font-mono text-xs font-medium tracking-wide hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              COMPLETE ORDER · €{subtotal}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
