/** Only the server availability boolean is passed to the client. */
export function isCopilotEnabled(){
 return process.env.VERCEL_ENV!=='preview'&&process.env.ENGELSIZ_AI_COPILOT_ENABLED==='true'&&Boolean(process.env.GEMINI_API_KEY?.trim());
}
