import type { Collection } from "../types/collection.type";

/** Each collection followed by its sub-collections, alphabetical at each
 * level and with their depth, so the list reads like the tree. */
export function collectionsInTreeOrder(all: Collection[]) {
  const byParent = new Map<string | null, Collection[]>();
  const ids = new Set(all.map((c) => c.id));
  for (const c of all) {
    // A parent that isn't in the list puts the child at the top level.
    const key = c.parentId && ids.has(c.parentId) ? c.parentId : null;
    byParent.set(key, [...(byParent.get(key) ?? []), c]);
  }
  const out: { collection: Collection; depth: number }[] = [];
  const seen = new Set<string>();
  const walk = (parentId: string | null, depth: number) => {
    const kids = [...(byParent.get(parentId) ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const c of kids) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      out.push({ collection: c, depth });
      walk(c.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}
