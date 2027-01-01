/** External model/search execution is unavailable on the public MCP transport.
 * Discovery remains possible; browser-local accessibility tools are unaffected. */
export const MCP_EXTERNAL_TOOL_NAMES=[
 'engelsizforum_live_disability_news','engelsizforum_web_search','engelsizforum_fact_checker_ai',
] as const;
export function isExternalMcpTool(name:string){return MCP_EXTERNAL_TOOL_NAMES.some(tool=>tool===name);}
