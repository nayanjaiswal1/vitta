import { EntityManager, IsNull } from 'typeorm';
import { Category } from '../../database/entities/category.entity';
import { CategoryKind } from '../../database/entities/enums';
import { normalizeName } from '../transactions/line-items';

/** The AI names a category as a path ("Food & Dining > Restaurants"); at most this many levels. */
const MAX_DEPTH = 3;

type Row = Pick<Category, 'id' | 'name' | 'userId' | 'parentId'>;

export function parseCategoryPath(raw?: string | null): string[] {
  return (raw ?? '')
    .split('>')
    .map((s) => s.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, MAX_DEPTH);
}

function usable(manager: EntityManager, userId: string): Promise<Row[]> {
  return manager.getRepository(Category).find({
    where: [
      { userId, isArchived: false },
      { userId: IsNull(), isArchived: false },
    ],
    select: { id: true, name: true, userId: true, parentId: true },
  });
}

/** The existing category a path means: same name, preferring a matching parent, then the user's own. */
function matchPath(rows: Row[], segments: string[]): Row | undefined {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const leaf = normalizeName(segments[segments.length - 1]);
  const parent = segments.length > 1 ? normalizeName(segments[segments.length - 2]) : null;
  const rank = (r: Row) =>
    (parent && r.parentId && normalizeName(byId.get(r.parentId)?.name ?? '') === parent ? 2 : 0) +
    (r.userId ? 1 : 0);
  return rows.filter((r) => normalizeName(r.name) === leaf).sort((a, b) => rank(b) - rank(a))[0];
}

/** Path text → id of the user's (or a built-in) category it matches; paths with no match are absent. */
export async function resolveCategoryPaths(
  manager: EntityManager,
  userId: string,
  paths: (string | undefined)[],
): Promise<Map<string, string>> {
  const wanted = [...new Set(paths.filter((p): p is string => !!p))];
  const found = new Map<string, string>();
  if (!wanted.length) return found;
  const rows = await usable(manager, userId);
  for (const path of wanted) {
    const segments = parseCategoryPath(path);
    const hit = segments.length ? matchPath(rows, segments) : undefined;
    if (hit) found.set(path, hit.id);
  }
  return found;
}

/**
 * The category a path means, creating whatever is missing (parents first) so the AI's tree lands
 * in the user's category tree. An existing category is reused, never duplicated.
 */
export async function ensureCategoryPath(
  manager: EntityManager,
  userId: string,
  path: string,
  kind: CategoryKind,
): Promise<string | undefined> {
  const segments = parseCategoryPath(path);
  if (!segments.length) return undefined;
  const rows = await usable(manager, userId);
  const existing = matchPath(rows, segments);
  if (existing) return existing.id;

  const repo = manager.getRepository(Category);
  let parentId: string | null = null;
  for (let i = 0; i < segments.length; i++) {
    const name = segments[i];
    const key = normalizeName(name);
    let level: Row | undefined = rows.find(
      (r) => r.parentId === parentId && normalizeName(r.name) === key,
    );
    if (!level) {
      const saved: Category = await repo.save(
        repo.create({
          name,
          kind: i === segments.length - 1 ? kind : CategoryKind.BOTH,
          userId,
          parentId,
        }),
      );
      level = { id: saved.id, name, userId, parentId };
      rows.push(level);
    }
    parentId = level.id;
  }
  return parentId ?? undefined;
}
