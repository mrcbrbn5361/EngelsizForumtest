/** Server-side feature gate; expose only the availability boolean. */
export function isAltTextEnabled(){
 return process.env.VERCEL_ENV!=='preview'&&process.env.ENGELSIZ_AI_ALT_TEXT_ENABLED==='true'&&Boolean(process.env.GEMINI_API_KEY?.trim());
}
