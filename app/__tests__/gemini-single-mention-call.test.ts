import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
const stub=vi.hoisted(()=>({generate:vi.fn()}));
vi.mock('@google/genai',()=>({GoogleGenAI:class {models={generateContent:stub.generate};}}));
beforeEach(()=>{vi.resetModules();vi.resetAllMocks();vi.stubEnv('GEMINI_API_KEY','synthetic-key-only');});
afterEach(()=>vi.unstubAllEnvs());
describe('opted-in mention existing provider single call',()=>{
 test('success uses existing primary model once',async()=>{
  stub.generate.mockResolvedValue({text:'Synthetic'});
  const {generateContentOnce}=await import('@/lib/gemini');
  const contents=[{role:'user',parts:[{text:'synthetic'}]}];
  expect(await generateContentOnce({contents})).toEqual({text:'Synthetic'});
  expect(stub.generate).toHaveBeenCalledExactlyOnceWith({model:'gemini-2.5-flash',contents,config:undefined});
 });
 test('quota/network failure never triggers retries or fallback models',async()=>{
  stub.generate.mockRejectedValue(Error('synthetic 429 quota'));
  const {generateContentOnce}=await import('@/lib/gemini');
  await expect(generateContentOnce({contents:[]})).rejects.toThrow('synthetic 429');
  expect(stub.generate).toHaveBeenCalledTimes(1);
 });
});
