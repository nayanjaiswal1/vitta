/** Finds which known brand (a bank, a merchant…) a piece of free text names. */

export interface BrandEntry {
  slug: string;
  /** The canonical name. */
  name: string;
  /** Lower-case phrases matched as whole words; the name itself is included automatically. */
  aliases: string[];
}

/** "UPI/SWIGGY/1234@ybl" → " upi swiggy 1234 ybl " — padded so phrases match whole words. */
const normalize = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;

/**
 * Longest phrase wins, so "Central Bank of India" isn't taken for "Bank of India", nor
 * "Uber Eats" for "Uber". Results are cached per normalised text.
 */
export function createBrandMatcher<T extends BrandEntry>(entries: readonly T[]) {
  const phrases = entries
    .flatMap((entry) =>
      [entry.name, ...entry.aliases].map((phrase) => ({ phrase: normalize(phrase), entry })),
    )
    .sort((a, b) => b.phrase.length - a.phrase.length);
  // ponytail: unbounded cache; texts are short and repeat a lot — add an LRU if memory shows it.
  const cache = new Map<string, T | null>();

  return (text: string | null | undefined): T | null => {
    if (!text?.trim()) return null;
    const key = normalize(text);
    if (!cache.has(key)) {
      cache.set(key, phrases.find(({ phrase }) => key.includes(phrase))?.entry ?? null);
    }
    return cache.get(key)!;
  };
}
