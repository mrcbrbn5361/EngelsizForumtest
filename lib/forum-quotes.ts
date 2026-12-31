export type QuotePart =
  | string
  | { author: string; children: QuotePart[] | null }
  | { end: true };

const MAX_DEPTH = 4;

/**
 * Preserve stray tags as ordinary text. Beyond four levels, keep the bylines
 * and closing markers in the last block instead of shrinking its width.
 */
export function parseForumQuotes(text: string): QuotePart[] {
  const tags = Array.from(text.matchAll(/\[QUOTE="([^"\r\n]*)"\]|\[\/QUOTE\]/gi));
  const pending: number[] = [];
  const paired = new Set<number>();
  for (const tag of tags) {
    if (tag[1] !== undefined) {
      pending.push(tag.index);
    } else if (pending.length) {
      paired.add(pending.pop()!);
      paired.add(tag.index);
    }
  }

  const root: QuotePart[] = [];
  const levels = [root];
  let start = 0;
  for (const tag of tags) {
    if (!paired.has(tag.index)) continue;
    const current = levels[levels.length - 1];
    if (tag.index > start) current.push(text.slice(start, tag.index));
    if (tag[1] === undefined) {
      const last = current.at(-1);
      if (levels.length > MAX_DEPTH + 1 && !(typeof last === 'object' && 'end' in last)) {
        current.push({ end: true });
      }
      levels.pop();
    } else {
      const children: QuotePart[] | null = levels.length <= MAX_DEPTH ? [] : null;
      current.push({ author: tag[1], children });
      levels.push(children ?? current);
    }
    start = tag.index + tag[0].length;
  }
  if (start < text.length) root.push(text.slice(start));
  return root;
}

/** Keep quoted speech in reading order and substitute a label for voice attachments. */
export function quoteSpeech(
  text: string,
  by: (author: string) => string,
  voiceLabel: string,
  endLabel: string,
): string {
  const attachment = () => ' ' + voiceLabel + ' ';
  const readable = text
    .replace(/\[AUDIO\]data:[^\]]+\[\/AUDIO\]/gi, attachment)
    .replace(/<audio[^>]+src=["']data:audio\/[^"']+["'][^>]*>(?:<\/audio>)?/gi, attachment);
  const words: string[] = [];
  const markEnd = () => {
    if (words.at(-1) !== endLabel) words.push(endLabel);
  };
  function read(parts: QuotePart[]) {
    for (const part of parts) {
      if (typeof part === 'string') {
        if (part.trim()) words.push(part);
      } else if ('end' in part) {
        markEnd();
      } else {
        words.push(by(part.author));
        if (part.children) {
          read(part.children);
          markEnd();
        }
      }
    }
  }
  read(parseForumQuotes(readable));
  return words.join(' ').replace(/ {2,}/g, ' ').trim();
}
