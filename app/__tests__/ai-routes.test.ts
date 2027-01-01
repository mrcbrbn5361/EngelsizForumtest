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

describe('/api/copilot', () => {
  it('answers 8 questions a minute from one address, then refuses with 429', async () => {
    const { POST } = await import('@/app/api/copilot/route');
    for (let i = 0; i < 8; i++) expect((await POST(post('/api/copilot', { message: 'soru' }, '10.0.0.1') as any)).status).toBe(200);
    const res = await POST(post('/api/copilot', { message: 'soru' }, '10.0.0.1') as any);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/Çok fazla istek/);
    expect(generate).toHaveBeenCalledTimes(8);
    expect((await POST(post('/api/copilot', { message: 'soru' }, '10.0.0.2') as any)).status).toBe(200);
  });

  it('rejects very long messages and trims the history', async () => {
    const { POST } = await import('@/app/api/copilot/route');
    expect((await POST(post('/api/copilot', { message: 'x'.repeat(2001) }, '10.0.1.1') as any)).status).toBe(400);
    const history = Array.from({ length: 30 }, (_, i) => ({ role: 'user', text: `m${i}` }));
    await POST(post('/api/copilot', { message: 'soru', history }, '10.0.1.2') as any);
    const contents = (generate.mock.calls.at(-1) as any)[0].contents;
    expect(contents).toHaveLength(11); // last 10 turns + the question
  });
});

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
