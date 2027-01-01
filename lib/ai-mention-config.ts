/** Server-only configuration boundary. Never pass credentials or bot identity
 * to the browser; the discussion page only receives a boolean availability. */
export function getMentionConfig(){
 const botId=process.env.ENGELSIZ_AI_BOT_PROFILE_ID;
 if(process.env.VERCEL_ENV==='preview'||process.env.ENGELSIZ_AI_MENTION_ENABLED!=='true'||
   !process.env.GEMINI_API_KEY?.trim()||!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()||
   typeof botId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(botId))return null;
 return {botId:botId.toLowerCase()};
}
