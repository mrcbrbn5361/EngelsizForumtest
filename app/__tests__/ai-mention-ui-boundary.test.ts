import {readFileSync} from 'node:fs';
import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import {getMentionConfig} from '@/lib/ai-mention-config';
const detail=readFileSync('app/discussions/[id]/DiscussionDetailClient.tsx','utf8');
const page=readFileSync('app/discussions/[id]/page.tsx','utf8');
beforeEach(()=>{vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('ENGELSIZ_AI_MENTION_ENABLED','true');vi.stubEnv('ENGELSIZ_AI_BOT_PROFILE_ID','00000000-0000-4000-8000-000000000002');vi.stubEnv('GEMINI_API_KEY','synthetic');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic');});
afterEach(()=>vi.unstubAllEnvs());
describe('AI mention config and consent client contract',()=>{
 test('configuration requires explicit enable, provider and service key, preprovisioned UUID and non-preview',()=>{
  expect(getMentionConfig()).toEqual({botId:'00000000-0000-4000-8000-000000000002'});
  vi.stubEnv('VERCEL_ENV','preview');expect(getMentionConfig()).toBeNull();
  vi.stubEnv('VERCEL_ENV','production');vi.stubEnv('ENGELSIZ_AI_MENTION_ENABLED','false');expect(getMentionConfig()).toBeNull();
 });
 test('server passes availability boolean only; browser defaults disabled and asks affirmative consent before request',()=>{
  expect(page).toContain('aiMentionEnabled={Boolean(getMentionConfig())}');
  expect(detail).toContain('aiMentionEnabled=false');
  const disabled=detail.indexOf('if(!aiMentionEnabled||topic.is_locked)');
  const consent=detail.indexOf('if(!window.confirm(',disabled);
  const call=detail.indexOf("fetch('/api/ai/mention'",consent);
  expect(disabled).toBeGreaterThan(0);expect(consent).toBeGreaterThan(disabled);expect(call).toBeGreaterThan(consent);
  expect(detail).toContain('eventId:data.id');expect(detail).toContain('expectedUserId:owner');expect(detail).toContain('consent:true');
  expect(detail).not.toContain('userPrompt: currentReplyText');
 });
});
