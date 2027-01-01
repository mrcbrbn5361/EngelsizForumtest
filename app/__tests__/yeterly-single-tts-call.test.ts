import {describe,it,expect,vi,beforeEach,afterEach} from 'vitest';
import {generateTTSWithYeterlyOnce} from '@/lib/yeterly';
const fetchMock=vi.fn(),mp3=Buffer.from([0x49,0x44,0x33,0x03,0x00,0x00,0x00,0x00,0x00,0x00,0xff,0xfb,0x90,0x00]);
beforeEach(()=>{vi.resetAllMocks();vi.stubEnv('YETERLY_ENGELSIZFORUM_API_BASE','https://synthetic.example.invalid');vi.stubEnv('YETERLY_ENGELSIZFORUM_API_KEY','synthetic');vi.stubGlobal('fetch',fetchMock);});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
describe('single existing TTS endpoint mocked fetch',()=>{
 it('binary bounded MP3, exact endpoint, no redirects',async()=>{
  fetchMock.mockResolvedValue(new Response(new Uint8Array(mp3),{headers:{'content-type':'audio/mpeg'}}));
  expect(await generateTTSWithYeterlyOnce({text:'Own text',language:'en-US'})).toEqual({audio_base64:mp3.toString('base64'),format:'mp3'});
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith('https://synthetic.example.invalid/v1/projects/engelsizforum/tts',expect.objectContaining({redirect:'error',cache:'no-store',body:JSON.stringify({text:'Own text',language:'en-US',format:'mp3'})}));
 });
 it('JSON bounded base64 accepted, no audio URL returned',async()=>{
  fetchMock.mockResolvedValue(new Response(JSON.stringify({audio_base64:mp3.toString('base64'),format:'mp3',audio_url:'https://invalid.example/private'}),{headers:{'content-type':'application/json'}}));expect(await generateTTSWithYeterlyOnce({text:'Own'})).toEqual({audio_base64:mp3.toString('base64'),format:'mp3'});
 });
 it('URL-only response refused without follow-up fetch',async()=>{
  fetchMock.mockResolvedValue(new Response(JSON.stringify({audio_url:'https://invalid.example/private'}),{headers:{'content-type':'application/json'}}));await expect(generateTTSWithYeterlyOnce({text:'Own'})).rejects.toThrow();expect(fetchMock).toHaveBeenCalledTimes(1);
 });
 it('provider failure no retries',async()=>{fetchMock.mockResolvedValue(new Response('failure',{status:503}));await expect(generateTTSWithYeterlyOnce({text:'Own'})).rejects.toThrow();expect(fetchMock).toHaveBeenCalledTimes(1);});
 it('large body rejected without another request',async()=>{fetchMock.mockResolvedValue(new Response(new Uint8Array(2*1024*1024+1),{headers:{'content-type':'audio/mpeg'}}));await expect(generateTTSWithYeterlyOnce({text:'Own'})).rejects.toThrow();expect(fetchMock).toHaveBeenCalledTimes(1);});
 it('unsafe configured URL refused without fetch',async()=>{vi.stubEnv('YETERLY_ENGELSIZFORUM_API_BASE','http://synthetic.example.invalid');await expect(generateTTSWithYeterlyOnce({text:'Own'})).rejects.toThrow();expect(fetchMock).not.toHaveBeenCalled();});
});
