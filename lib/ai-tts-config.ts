/** External read-aloud is opt-in; UI receives only a boolean. */
export function isExternalTtsEnabled(){
 return process.env.VERCEL_ENV!=='preview'&&process.env.ENGELSIZ_AI_TTS_ENABLED==='true'&&Boolean(process.env.YETERLY_ENGELSIZFORUM_API_KEY?.trim());
}
