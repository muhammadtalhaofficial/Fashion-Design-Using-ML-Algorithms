// Client-side product reviews (MVP: no server DB). Each review is tagged with
// the sentiment label predicted live by the trained Naive-Bayes model, so the
// admin sentiment analytics has a path to real store feedback.

export type Sentiment = 'negative' | 'neutral' | 'positive';

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number; // 1..5
  text: string;
  sentiment?: Sentiment; // predicted by /api/ai/sentiment-predict
  createdAt: number;
}

const KEY = 'sella.reviews.v1';
export const REVIEWS_EVENT = 'sella:reviews-changed';

function readAll(): Review[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? (list as Review[]) : [];
  } catch {
    return [];
  }
}

function writeAll(list: Review[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(REVIEWS_EVENT));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

/** Reviews for one product, newest first. */
export function getReviews(productId: string): Review[] {
  return readAll()
    .filter((r) => r.productId === productId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function addReview(input: Omit<Review, 'id' | 'createdAt'>): Review {
  const review: Review = {
    ...input,
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };
  writeAll([review, ...readAll()]);
  return review;
}
