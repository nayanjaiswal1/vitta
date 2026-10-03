/** Readable URL values for the account/category filters: stored slugs instead of ids. */
export type Sluggable = { id: string; slug?: string | null };

/** URL key holding the slugs, by the id key that pickers and links write. */
export const SLUG_KEY: Record<string, string> = {
  accountIds: 'account',
  accountId: 'account',
  categoryId: 'category',
};

/** "id1,id2" → "food,rent"; an item with no slug, or one shared by another, keeps its id. */
export function idsToSlugs(ids: string, items: Sluggable[]): string {
  return ids
    .split(',')
    .filter(Boolean)
    .map((id) => {
      const slug = items.find((x) => x.id === id)?.slug;
      return slug && items.filter((x) => x.slug === slug).length === 1 ? slug : id;
    })
    .join(',');
}

/** "food,rent" → "id1,id2"; ids pass through, unknown values (item deleted) are dropped. */
export function slugsToIds(values: string, items: Sluggable[]): string {
  return values
    .split(',')
    .filter(Boolean)
    .flatMap((v) => items.filter((x) => x.id === v || x.slug === v).map((x) => x.id))
    .join(',');
}
