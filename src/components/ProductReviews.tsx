import { useEffect, useMemo, useState } from 'react';
import { BrainCircuit, Star } from 'lucide-react';
import type { Product } from '../data/products';
import { predictSentiment } from '../api/sella';
import { addReview, getReviews, REVIEWS_EVENT, type Review, type Sentiment } from '../lib/reviews';

const SENT_META: Record<Sentiment, { label: string; color: string; soft: string }> = {
  positive: { label: 'Positive', color: '#43765a', soft: '#e4efe7' },
  neutral: { label: 'Neutral', color: '#8a7f6c', soft: '#efeae0' },
  negative: { label: 'Negative', color: '#a4524a', soft: '#f3e3e1' },
};

export function ProductReviews({ product }: { product: Product }) {
  const [reviews, setReviews] = useState<Review[]>(() => getReviews(product.id));
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [author, setAuthor] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const refresh = () => setReviews(getReviews(product.id));
    refresh();
    window.addEventListener(REVIEWS_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(REVIEWS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [product.id]);

  const avg = useMemo(() => {
    if (reviews.length === 0) return product.rating;
    return reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  }, [reviews, product.rating]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    // Classify the review live with the trained Naive-Bayes sentiment model.
    const pred = await predictSentiment(body);
    addReview({
      productId: product.id,
      author: author.trim() || 'Anonymous',
      rating,
      text: body,
      sentiment: pred?.label,
    });
    setText('');
    setAuthor('');
    setRating(5);
    setBusy(false);
  };

  return (
    <section className="mt-16 border-t pt-12 hairline">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-[#6c9a7f]">Customer reviews</p>
          <h2 className="display mt-2 text-3xl text-[#1a1714] sm:text-4xl">What shoppers say</h2>
        </div>
        <div className="flex items-center gap-2 text-sm text-stone-500">
          <Stars value={Math.round(avg)} />
          <span className="tabular-nums text-[#1a1714]">{avg.toFixed(1)}</span>
          <span>· {reviews.length || product.reviewCount} reviews</span>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.2fr]">
        {/* Write a review */}
        <form onSubmit={submit} className="h-fit border bg-[#efeae0] p-5 hairline">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#1a1714]">
            <BrainCircuit className="h-4 w-4 text-[#6c9a7f]" /> Write a review
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Your review is scored live by the trained Naive-Bayes sentiment model.
          </p>

          <div className="mt-4 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onMouseEnter={() => setHover(n)}
                onClick={() => setRating(n)}
                className="p-0.5"
              >
                <Star
                  className={`h-6 w-6 ${
                    n <= (hover || rating) ? 'fill-[#1a1714] text-[#1a1714]' : 'text-stone-300'
                  }`}
                />
              </button>
            ))}
          </div>

          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your name (optional)"
            className="mt-4 w-full border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
          />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder={`How did ${product.name} fit and feel?`}
            className="mt-3 w-full resize-none border bg-white px-3 py-2 text-sm hairline focus:outline-none focus:ring-1 focus:ring-[#1a1714]"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="mt-3 w-full bg-[#1a1714] py-3 text-xs font-medium uppercase tracking-[0.12em] text-[#f4f1ea] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Scoring sentiment…' : 'Post review'}
          </button>
        </form>

        {/* Review list */}
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="flex h-full min-h-[8rem] items-center justify-center rounded-sm border border-dashed bg-white p-6 text-center text-sm text-stone-500 hairline">
              No reviews yet — be the first, and watch the model label your sentiment.
            </div>
          ) : (
            reviews.map((r) => {
              const meta = r.sentiment ? SENT_META[r.sentiment] : null;
              return (
                <article key={r.id} className="border bg-white p-4 hairline">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Stars value={r.rating} />
                      <span className="text-sm font-medium text-[#1a1714]">{r.author}</span>
                    </div>
                    {meta && (
                      <span
                        className="flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-[0.62rem] font-medium uppercase tracking-wider"
                        style={{ backgroundColor: meta.soft, color: meta.color }}
                        title="Predicted by the trained Naive-Bayes sentiment model"
                      >
                        <BrainCircuit className="h-3 w-3" /> {meta.label}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{r.text}</p>
                  <p className="mt-2 text-[0.66rem] text-stone-400">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${i < value ? 'fill-[#1a1714] text-[#1a1714]' : 'text-stone-300'}`}
        />
      ))}
    </span>
  );
}
