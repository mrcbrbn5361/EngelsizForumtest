import { beforeEach, describe, expect, it, vi } from 'vitest';

const generate = vi.fn(async () => ({ text: 'yanıt' }));
vi.mock('@/lib/gemini', () => ({ generateContentWithRetry: generate }));
vi.mock('@/lib/yeterly', () => ({ summarizeWithYeterly: vi.fn(async () => ({ summary: 'özet' })) }));

let currentUser: { id: string } | null = null;
vi.mock('@/lib/supabase/server', () => ({ getServerUser: vi.fn(async () => currentUser) }));

const inserted: unknown[] = [];
const updatedPasswords: string[] = [];
vi.mock('@/lib/supabase-server', () => ({
  getSupabaseServer: () => ({
    auth: {
      admin: {
        listUsers: async () => ({ data: { users: [{ id: 'bot-id', email: 'engelsizai@engelsizforum.internal' }] } }),
        updateUserById: async (_id: string, attrs: { password: string }) => { updatedPasswords.push(attrs.password); return {}; },
        createUser: async () => ({ data: { user: { id: 'bot-id' } } }),
      },
    },
    from: (table: string) => {
      const chain: any = {
        select: () => chain, eq: () => chain, update: () => chain, upsert: async () => ({}),
        insert: (rows: unknown[]) => { if (table === 'comments') inserted.push(...rows); return chain; },
        maybeSingle: async () => ({
          data: table === 'topics' ? { title: 'Gerçek başlık', content: 'Gerçek içerik', comments_count: 0, author_id: 'bot-id' }
              : table === 'comments' ? { id: 'c1' } : null,
          error: null,
        }),
      };
      return chain;
    },
  }),
}));

process.env.GEMINI_API_KEY = 'test';

const post = (path: string, body: unknown, ip: string) =>
  new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });

beforeEach(() => { generate.mockClear(); inserted.length = 0; currentUser = null; });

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

describe('/api/ai/mention', () => {
  it('refuses guests without calling the model or writing a comment', async () => {
    const { POST } = await import('@/app/api/ai/mention/route');
    const res = await POST(post('/api/ai/mention', { topicId: 't1', userPrompt: '@EngelsizAI merhaba' }, '10.0.2.1') as any);
    expect(res.status).toBe(401);
    expect(generate).not.toHaveBeenCalled();
    expect(inserted).toHaveLength(0);
  });

  it('uses the topic from the database, not the title sent by the client', async () => {
    currentUser = { id: 'u1' };
    const { POST } = await import('@/app/api/ai/mention/route');
    const res = await POST(post('/api/ai/mention', { topicId: 't1', topicTitle: 'SAHTE', userPrompt: '@EngelsizAI merhaba' }, '10.0.2.2') as any);
    expect(res.status).toBe(200);
    const prompt = JSON.stringify((generate.mock.calls.at(-1) as any)[0]);
    expect(prompt).toContain('Gerçek başlık');
    expect(prompt).not.toContain('SAHTE');
  });

  it('replaces the bot password with a random one, never the old hard-coded value', async () => {
    expect(updatedPasswords.length).toBeGreaterThan(0);
    expect(updatedPasswords[0]).not.toBe('SecureBotPassword12345!');
    expect(updatedPasswords[0].length).toBeGreaterThanOrEqual(40);
  });

  it('writes no comment when the model fails', async () => {
    currentUser = { id: 'u2' };
    generate.mockRejectedValueOnce(new Error('quota exceeded: secret details'));
    const { POST } = await import('@/app/api/ai/mention/route');
    const res = await POST(post('/api/ai/mention', { topicId: 't1', userPrompt: '@EngelsizAI' }, '10.0.2.3') as any);
    expect(res.status).toBe(503);
    expect(inserted).toHaveLength(0);
    expect(JSON.stringify(await res.json())).not.toContain('secret');
  });

  it('allows 3 mentions a minute per member', async () => {
    currentUser = { id: 'u3' };
    const { POST } = await import('@/app/api/ai/mention/route');
    for (let i = 0; i < 3; i++) expect((await POST(post('/api/ai/mention', { topicId: 't1', userPrompt: 'x' }, '10.0.2.4') as any)).status).toBe(200);
    expect((await POST(post('/api/ai/mention', { topicId: 't1', userPrompt: 'x' }, '10.0.2.5') as any)).status).toBe(429);
  });
});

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
