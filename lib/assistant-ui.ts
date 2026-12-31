/** Request the global assistant even if the lazy client bundle is still starting. */
export function openEngelsizAI(){
 if(typeof window==='undefined')return;
 document.documentElement.dataset.engelsizAiRequested='true';
 window.dispatchEvent(new Event('engelsiz:open-ai'));
}
