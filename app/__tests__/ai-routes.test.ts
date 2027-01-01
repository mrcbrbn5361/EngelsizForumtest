import { beforeEach, describe, expect, it, vi } from 'vitest';

const generate = vi.fn(async () => ({ text: 'yanıt' }));
vi.mock('@/lib/gemini', () => ({ generateContentWithRetry: generate }));
vi.mock('@/lib/yeterly', () => ({ summarizeWithYeterly: vi.fn(async () => ({ summary: 'özet' })) }));

let currentUser: { id: string } | null = null;
vi.mock('@/lib/supabase/server', () => ({ getServerUser: vi.fn(async () => currentUser) }));

process.env.GEMINI_API_KEY = 'test';

const post = (path: string, body: unknown, ip: string) =>
  new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });

beforeEach(() => { generate.mockClear(); currentUser = null; });

// Copilot consent, actor, configuration and rate tests are in copilot-safety-boundary.test.ts.

// The mention route's explicit consent, actor/resource, bot, rate and persistence
// contracts are exercised in ai-mention-safety-boundary.test.ts.

describe('/api/generate-alt-text', () => {
  it('refuses guests and oversized images', async () => {
    const { POST } = await import('@/app/api/generate-alt-text/route');
    expect((await POST(post('/api/generate-alt-text', { imageBase64: 'aGk=' }, '10.0.3.1') as any)).status).toBe(401);
    currentUser = { id: 'u4' };
    expect((await POST(post('/api/generate-alt-text', { imageBase64: 'a'.repeat(7_000_001) }, '10.0.3.1') as any)).status).toBe(413);
    expect((await POST(post('/api/generate-alt-text', { imageBase64: 'aGk=', mimeType: 'image/png' }, '10.0.3.1') as any)).status).toBe(200);
  });
});

describe('/api/summarize', () => {
  it('limits summaries to 10 a minute per address', async () => {
    const { POST } = await import('@/app/api/summarize/route');
    for (let i = 0; i < 10; i++) expect((await POST(post('/api/summarize', { content: 'metin' }, '10.0.4.1') as any)).status).toBe(200);
    expect((await POST(post('/api/summarize', { content: 'metin' }, '10.0.4.1') as any)).status).toBe(429);
  });
});
