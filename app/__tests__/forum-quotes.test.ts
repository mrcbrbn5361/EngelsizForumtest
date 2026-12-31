import { describe, expect, it } from 'vitest';
import { parseForumQuotes, quoteSpeech } from '@/lib/forum-quotes';

const quote = (name: string, body: string) => `[QUOTE="${name}"]${body}[/QUOTE]`;
const by = (name: string) => `${name} dedi ki:`;
const read = (text: string) => quoteSpeech(text, by, 'Sesli Mesaj', 'Alıntı sonu.');

describe('forum quotes', () => {
  it('keeps the outer reply and the unquoted follow-up in their own scopes', () => {
    const input = quote('Ece', 'önce' + quote('Ali', '**ilk**\nsatır') + 'sonra') + 'yanıt';
    expect(parseForumQuotes(input)).toEqual([
      { author: 'Ece', children: ['önce', { author: 'Ali', children: ['**ilk**\nsatır'] }, 'sonra'] },
      'yanıt',
    ]);
  });

  it('separates consecutive quotes, including an empty one', () => {
    expect(parseForumQuotes('üst' + quote('Ada', '') + quote('Özge', 'ses') + 'alt')).toEqual([
      'üst', { author: 'Ada', children: [] }, { author: 'Özge', children: ['ses'] }, 'alt',
    ]);
  });

  it('leaves unpaired tags as text without swallowing valid quotations', () => {
    expect(parseForumQuotes('a[/QUOTE]b[QUOTE="a"]c' + quote('b', 'd'))).toEqual([
      'a[/QUOTE]b[QUOTE="a"]c', { author: 'b', children: ['d'] },
    ]);
  });

  it('keeps text and names intact when markup looks like HTML', () => {
    expect(parseForumQuotes(quote('<i>', '<b>yazı</b>'))).toEqual([
      { author: '<i>', children: ['<b>yazı</b>'] },
    ]);
  });

  it('reads the author in the current language without speaking tags or embedded audio data', () => {
    const body = quote('Ada', quote('Ece', 'merhaba') + '[AUDIO]data:audio/webm;base64,AAAA[/AUDIO]') + 'yanıt';
    expect(read(body)).toBe('Ada dedi ki: Ece dedi ki: merhaba Alıntı sonu. Sesli Mesaj Alıntı sonu. yanıt');
    expect(quoteSpeech(quote('Ali', 'hello'), author => `${author} said:`, 'Voice Message', 'End quote.'))
      .toBe('Ali said: hello End quote.');
  });

  it('separates inline voice messages from the text on both sides', () => {
    const media = '[AUDIO]data:audio/webm;base64,AAAA[/AUDIO]<audio src="data:audio/mp4;base64,AAAA"></audio>';
    expect(read(quote('Ada', 'önce' + media + 'sonra')))
      .toBe('Ada dedi ki: önce Sesli Mesaj Sesli Mesaj sonra Alıntı sonu.');
  });

  it('marks the return to the previous speaker past the indentation limit', () => {
    const body = quote('D', 'önce' + quote('E', 'iç') + 'sonra');
    const input = quote('A', quote('B', quote('C', body))) + 'yanıt';
    expect(read(input)).toContain('D dedi ki: önce E dedi ki: iç Alıntı sonu. sonra Alıntı sonu.');
    expect(read(input)).toMatch(/Alıntı sonu\. yanıt$/);
  });

  it('bounds nesting without dropping the oldest author, content or closing text', () => {
    const count = 5000;
    const input = '[QUOTE="a"]'.repeat(count) + 'iç' + '[/QUOTE]'.repeat(count) + 'son';
    const parts = parseForumQuotes(input);
    let current = parts[0];
    let depth = 0;
    while (typeof current !== 'string' && 'children' in current && current.children) {
      depth++;
      current = current.children[0];
    }
    expect(depth).toBe(4);
    expect(read(input)).toBe('a dedi ki: '.repeat(count) + 'iç Alıntı sonu. son');
  });
});
