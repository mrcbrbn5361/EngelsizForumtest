import { normalizeTurkish } from '@/lib/search-dictionary';
import type { Topic } from '@/types/database';

export type TopicTitle = Pick<Topic, 'id' | 'title' | 'category_id'>;

const commonWords = new Set([
  'alinir', 'almak', 'bilgi', 'bir', 'bunu', 'daha', 'engelli', 'engelliler', 'hakkinda',
  'icin', 'ile', 'ilgili', 'istiyorum', 'kim', 'nasil', 'neden', 'nedir', 'nelerdir',
  'nerede', 'soru', 'var', 'yardim', 'yapilir', 'yapmak',
  'and', 'are', 'can', 'for', 'get', 'how', 'the', 'what', 'when', 'where', 'why', 'with', 'you',
]);

function titleWords(title: string) {
  const normalized = normalizeTurkish(title.normalize('NFC').toLocaleLowerCase('tr-TR'));
  const words = normalized.match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(words.filter(word => word.length >= 3 && /\p{L}/u.test(word) && !commonWords.has(word)));
}

/** Count shared words once. A stable sort keeps the original recency order for ties. */
export function rankRelatedTopics(current: TopicTitle, candidates: TopicTitle[]): TopicTitle[] {
  const words = titleWords(current.title);
  if (!current.category_id || !words.size) return [];

  const seen = new Set([current.id]);
  const matches = [];
  for (const topic of candidates) {
    if (topic.category_id !== current.category_id || !topic.id || seen.has(topic.id) || !topic.title) continue;
    const shared = [...titleWords(topic.title)].filter(word => words.has(word)).length;
    if (!shared) continue;
    matches.push({ topic, shared });
    seen.add(topic.id);
  }
  return matches.sort((a, b) => b.shared - a.shared).slice(0, 3).map(match => match.topic);
}
