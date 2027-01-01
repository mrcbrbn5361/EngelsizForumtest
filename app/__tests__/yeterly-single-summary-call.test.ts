import {describe,it,expect,vi,beforeEach,afterEach} from 'vitest';
import {summarizeWithYeterlyOnce} from '@/lib/yeterly';
const fetchMock=vi.fn();
beforeEach(()=>{vi.resetAllMocks();vi.stubEnv('YETERLY_ENGELSIZFORUM_API_BASE','https://synthetic.example.invalid');vi.stubEnv('YETERLY_ENGELSIZFORUM_API_KEY','synthetic');vi.stubGlobal('fetch',fetchMock);});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
describe('one existing summary endpoint, mocked fetch only',()=>{
 it('exactly one request, no redirect and correct text/language',async()=>{
  fetchMock.mockResolvedValue(new Response(JSON.stringify({summary:'Synthetic result',model:'mock'})));
  expect(await summarizeWithYeterlyOnce({text:'Own text',language:'en'})).toEqual({summary:'Synthetic result',model:'mock'});
  expect(fetchMock).toHaveBeenCalledTimes(1);expect(fetchMock).toHaveBeenCalledWith('https://synthetic.example.invalid/v1/projects/engelsizforum/summarize',expect.objectContaining({redirect:'error',cache:'no-store',body:JSON.stringify({text:'Own text',language:'en',style:'short'})}));
 });
 it('provider failure no retries',async()=>{fetchMock.mockResolvedValue(new Response('failure',{status:503}));await expect(summarizeWithYeterlyOnce({text:'Own text'})).rejects.toThrow();expect(fetchMock).toHaveBeenCalledTimes(1);});
 it('rejects unsafe base URL without fetch',async()=>{vi.stubEnv('YETERLY_ENGELSIZFORUM_API_BASE','http://synthetic.example.invalid');await expect(summarizeWithYeterlyOnce({text:'Own text'})).rejects.toThrow();expect(fetchMock).not.toHaveBeenCalled();});
});
