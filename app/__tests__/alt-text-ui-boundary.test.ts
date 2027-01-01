import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const ui=readFileSync('components/forum/topic-editor.tsx','utf8');
describe('manual alt text and separate optional image processing',()=>{
 it('manual field accessible with unique label and no AI opt-in by default',()=>{
  expect(ui).toContain('htmlFor={altId}');expect(ui).toContain('id={altId}');expect(ui).toContain('[aiConsent,setAiConsent]=useState(false)');expect(ui).toContain('checked={aiConsent}');
  expect(ui).toContain('I own this image or have permission to share it. I agree to send it to Gemini');
 });
 it('manual path does not read or transmit image to AI',()=>{
  const block=ui.slice(ui.indexOf('const useAi='),ui.indexOf("const {data:verified"));
  expect(block).toContain('aiAvailable&&aiConsent&&file.size<=5*1024*1024');
  expect(block.indexOf('if(useAi)')).toBeLessThan(block.indexOf('readAsDataURL'));
  expect(block).toContain('expectedUserId:user.id,consent:true');
  expect(block).toContain("if(!alt){toast.error");expect(ui).toContain('if(!mounted.current||authError||verified.user?.id!==user.id)');
 });
 it('preview and disabled configuration preserve accessible editor while guarding upload',()=>{expect(ui).toContain('!authLoading&&!readOnly&&!disabled&&!uploading');expect(ui).toContain('if(!actorId||readOnly||authLoading)return');expect(ui).toContain('VoiceInput');expect(ui).toContain('BionicMarkdown');});
});
