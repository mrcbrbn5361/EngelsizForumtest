/** Summary provider is opt-in; UI receives only the boolean. */
export function isExternalSummaryEnabled(){
 return process.env.VERCEL_ENV!=='preview'&&process.env.ENGELSIZ_AI_SUMMARY_ENABLED==='true'&&Boolean(process.env.YETERLY_ENGELSIZFORUM_API_KEY?.trim());
}
