import { expandSearchQuery } from './search-dictionary';

/** Bounded text filters. Remove PostgREST grammar and SQL LIKE wildcards from
 * user/dictionary input; only our column/operator delimiters enter the query. */
const safeTerm = (value: string) =>
  value.normalize('NFC').replace(/[^\p{L}\p{N}\p{M}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

export function forumSearchTerms(input: string): string[] {
  const original = safeTerm(input.slice(0, 160));
  if (!original) return [];
  const terms = [original, ...original.split(' ').filter(term => term.length > 1), ...expandSearchQuery(original)];
  return [...new Set(terms.map(safeTerm).filter(Boolean))].slice(0, 8);
}

export function buildTopicSearchFilter(terms: string[]): string {
  return terms.map(safeTerm).filter(Boolean).slice(0, 8)
    .flatMap(term => [`title.ilike.%${term}%`, `content.ilike.%${term}%`]).join(',');
}

export const isCategoryId = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export const isCategorySlug = (value: string) => /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,100}$/u.test(value);

export function uniqueById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  return [...new Map([...existing,...incoming].map(row => [row.id,row])).values()];
}
