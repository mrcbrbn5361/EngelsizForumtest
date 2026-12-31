import { describe, expect, it } from 'vitest';
import { rankRelatedTopics } from '@/lib/related-topics';

const topic = (id: string, title: string, category_id = 'vergi') => ({ id, title, category_id });
const current = topic('current', 'ÖTV İNDİRİMİ için araç nasıl alınır?');

describe('rankRelatedTopics', () => {
  it('matches Turkish dotted I, decomposed accents and ASCII spellings without changing display text', () => {
    const exact = topic('a', 'otv indirimi ve arac alımı');
    const partial = topic('b', 'O\u0308TV muafiyeti');
    expect(rankRelatedTopics(current, [partial, exact])).toEqual([exact, partial]);
  });

  it('skips the open topic and other categories even if titles match', () => {
    expect(rankRelatedTopics(current, [current, topic('x', current.title, 'baska')])).toEqual([]);
  });

  it('does not match on filler, year, punctuation or part of another word', () => {
    const post = topic('x', '2026 Engelli rapor için nasıl başvurulur?');
    expect(rankRelatedTopics(post, [
      topic('1', 'Engelli aylığı nasıl hesaplanır?'),
      topic('2', 'RAPORTÖR için başvuru 2026'),
      topic('3', '   '),
    ])).toEqual([]);
  });

  it.each([
    ['ÖTV indirimi nasıl alınır?', 'Engelli raporu nasıl alınır?'],
    ['Erken emeklilik şartları nelerdir?', 'Evde bakım başvuru belgeleri nelerdir?'],
    ['How can I get a wheelchair?', 'How can I get a tax exemption?'],
  ])('ignores shared question wording in "%s"', (title, unrelated) => {
    expect(rankRelatedTopics(topic('a', title), [topic('b', unrelated)])).toEqual([]);
  });

  it('ignores repeated words for scoring and preserves newest-first order for ties', () => {
    const first = topic('1', 'ÖTV araç limiti');
    const second = topic('2', 'Araç alımı');
    const third = topic('3', 'ÖTV ÖTV ÖTV');
    const fourth = topic('4', 'ÖTV istisnası');
    expect(rankRelatedTopics(current, [second, third, fourth, first])).toEqual([first, second, third]);
  });

  it('does not show unrelated results or duplicate links to fill the list', () => {
    const other = topic('b', 'ÖTV istisnası');
    expect(rankRelatedTopics(current, [other, other, topic('c', 'Emeklilik')])).toEqual([other]);
    expect(rankRelatedTopics(current, [])).toEqual([]);
  });

  it('handles empty and generic titles in both languages', () => {
    expect(rankRelatedTopics(topic('x', ''), [current])).toEqual([]);
    expect(rankRelatedTopics(topic('x', 'How do I apply for the discount?'), [
      topic('b', 'How to pay for the fare?'),
    ])).toEqual([]);
  });
});
