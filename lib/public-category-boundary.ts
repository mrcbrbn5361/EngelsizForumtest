type Category = {id?: unknown; parent_id?: unknown; is_private?: unknown};

/** Explicit public flag required for every category in the ancestry. Unknown,
 * malformed, missing, duplicate, private and cyclic chains are excluded. */
export function publicCategoryIds(rows: readonly Category[]): Set<string> {
  const byId = new Map<string, Category>();
  const duplicate = new Set<string>();
  for (const row of rows) {
    if (typeof row.id !== 'string' || !row.id) continue;
    if (byId.has(row.id)) duplicate.add(row.id);
    byId.set(row.id, row);
  }
  const eligible = new Set<string>();
  for (const id of byId.keys()) {
    const seen = new Set<string>();
    let current: unknown = id;
    while (typeof current === 'string' && current && !seen.has(current) && !duplicate.has(current)) {
      const row = byId.get(current);
      if (!row || row.is_private !== false) break;
      seen.add(current);
      if (row.parent_id === null) {
        eligible.add(id);
        break;
      }
      current = row.parent_id;
    }
  }
  return eligible;
}

type Topic = {category_id?: unknown; community_id?: unknown; category?: unknown};
export function filterPublicMastodonTopics<T extends Topic>(rows: readonly T[], eligible: ReadonlySet<string>): T[] {
  return rows.filter(row => {
    const relation = Array.isArray(row.category) && row.category.length === 1 ? row.category[0] : row.category;
    if (typeof row.category_id !== 'string' || !eligible.has(row.category_id) || row.community_id !== null ||
      !relation || typeof relation !== 'object' || Array.isArray(relation)) return false;
    const category = relation as Category;
    return category.id === row.category_id && category.is_private === false;
  });
}
