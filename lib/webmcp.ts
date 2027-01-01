/** Browser-local WebMCP tool registry. Native support is feature-detected; the
 * compatibility registry is explicitly separate and never claims native success.
 * The server MCP schema catalogue is reused rather than maintaining fake duplicate definitions.
 */
import {MCP_CONSOLE_SCHEMAS,type MCPParameter,type MCPToolSchema,makeMcpRequest,mcpResultText} from './mcp-console-schema';

export interface WebMCPToolDefinition{
 name:string;description:string;
 inputSchema:MCPToolSchema['inputSchema'];
 annotations?:{readOnlyHint?:boolean;untrustedContentHint?:boolean;consequentialHint?:boolean};
 execute:(args:Record<string,unknown>,context?:{signal?:AbortSignal})=>Promise<unknown>|unknown;
}
declare global{
 interface Document{modelContext?:{registerTool?:(tool:WebMCPToolDefinition)=>unknown;getRegisteredTools?:()=>WebMCPToolDefinition[];getTools?:()=>unknown;unregisterTool?:(name:string)=>unknown}}
 interface Navigator{modelContext?:{registerTool?:(tool:WebMCPToolDefinition)=>unknown;provideTool?:(tool:WebMCPToolDefinition)=>unknown;getTools?:()=>unknown}}
 interface Window{WebMCP?:{version:string;getRegisteredTools:()=>WebMCPToolDefinition[];registerTool:(tool:WebMCPToolDefinition)=>void}}
}
type Callbacks={allowRemote?:()=>boolean;authorizeRemote?:(name:string,args:Record<string,unknown>)=>Promise<boolean>|boolean;onSearch?:(query:string)=>void;onCategories?:()=>void;onToggleAccessibility?:(feature:AccessibilityFeature,enabled:boolean,signal?:AbortSignal)=>Promise<boolean>|boolean};
export const WEBMCP_LOCAL_TOOLS=['engelsizforum_balthazard_calc','engelsizforum_search','engelsizforum_get_categories','engelsizforum_accessibility_toggle'] as const;
export const isLocalWebMCPTool=(name:string)=>WEBMCP_LOCAL_TOOLS.some(n=>n===name);
export const WEBMCP_A11Y_FEATURES=['highContrast','dyslexicFont','bionicReading','reducedMotion','largeCursor','readingRuler'] as const;
export type AccessibilityFeature=typeof WEBMCP_A11Y_FEATURES[number];
const registry=new Map<string,WebMCPToolDefinition>(),nativeRegistered=new Set<string>();
let initialized=false,registered=false,nativeDocument=false,nativeNavigator=false,callbacks:Callbacks={};
let nativeFailures=0,nativePending=0;
const status=()=>({nativeDocument,nativeNavigator,polyfill:initialized,toolCount:registry.size,nativeRegistered:nativeRegistered.size,nativePending,nativeFailures});
export function getWebMCPContextStatus(){return status()}
function changed(){if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('webmcp:tools-updated',{detail:status()}))}
function problem(error:string){return{status:'error',error}}
function preview(){return typeof document!=='undefined'&&document.documentElement.dataset.preview==='true'}

export function validateBrowserToolArgs(schema:MCPToolSchema,args:unknown):Record<string,unknown>{
 if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Expected an object');
 const input=args as Record<string,unknown>,props=schema.inputSchema.properties||{},out:Record<string,unknown>={};
 for(const key of Object.keys(input))if(!Object.hasOwn(props,key))throw Error('Unexpected argument: '+key);
 for(const key of schema.inputSchema.required||[]){if(!Object.hasOwn(input,key)||input[key]===null||input[key]==='')throw Error('Required argument: '+key)}
 for(const [name,parameter] of Object.entries(props)){
  if(!Object.hasOwn(input,name))continue;
  const value=input[name],p=parameter as MCPParameter;
  if(p.type==='array'){
   if(!Array.isArray(value)||value.length>100||(p.items?.type==='number'&&!value.every(v=>typeof v==='number'&&Number.isFinite(v))))throw Error('Invalid array: '+name);
  }else if(typeof value!==p.type||(p.type==='number'&&!Number.isFinite(value)))throw Error('Invalid type: '+name);
  if(typeof value==='string'&&(value.length>20000||((schema.inputSchema.required||[]).includes(name)&&!value.trim())))throw Error('Invalid text: '+name);
  if(p.enum&&typeof value==='string'&&!p.enum.includes(value))throw Error('Invalid selection: '+name);
  out[name]=value;
 }
 return out;
}
export function calculateWebMCPBalthazard(rates:unknown){
 if(!Array.isArray(rates)||rates.length<1||rates.length>100||!rates.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100))return problem('Rates must be numbers from 0 to 100.');
 const sorted=[...rates].sort((a,b)=>b-a);let remaining=100,score=0;
 for(const rate of sorted){const added=remaining*rate/100;score+=added;remaining-=added}
 const balthazardScore=Math.round(score);return {status:'calculated',inputRates:sorted,balthazardScore,meets90PercentThreshold:balthazardScore>=90,notice:'This is a mathematical estimate, not a determination of legal eligibility.'};
}
async function invokeRemote(name:string,args:Record<string,unknown>,signal?:AbortSignal){
 if(preview())return {status:'unavailable',error:'Live tool calls are disabled in design preview.'};
 if(!callbacks.allowRemote?.())return {status:'unavailable',error:'Sign in to run live browser tool calls.'};
 if(signal?.aborted)return problem('Cancelled');
 if(!callbacks.authorizeRemote)return{status:'unavailable',error:'On-page confirmation is unavailable.'};
 if(JSON.stringify(args).length>1800)return{status:'unavailable',error:'Open the MCP console to review and submit a long request manually.'};
 try{
  if(!await callbacks.authorizeRemote(name,args))return{status:'cancelled',error:'The live request was not confirmed.'};
  if(signal?.aborted)return problem('Cancelled');
  if(!callbacks.allowRemote?.()||preview())return{status:'unavailable',error:'The signed-in account or preview state changed.'};
  const response=await fetch('/api/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(makeMcpRequest(name,args,Date.now())),signal});
  const body=await response.json();
  if(!response.ok)return problem(body?.error?.message||'MCP tool request failed');
  return {status:'response_received',output:mcpResultText(body),notice:'Server response; live accuracy and legal eligibility are not guaranteed.'};
 }catch(e){return problem(signal?.aborted?'Cancelled':'Could not execute MCP request')}
}
function browserTool(schema:MCPToolSchema):WebMCPToolDefinition{
 const name=schema.name,local=isLocalWebMCPTool(name),changing=name==='engelsizforum_accessibility_toggle';
 const description=name==='engelsizforum_accessibility_toggle'?'Request a change to a supported accessibility preference; live changes require on-page user confirmation.':name==='engelsizforum_search'?'Open forum search with a query. Does not claim that results were retrieved.':name==='engelsizforum_get_categories'?'Open the current community and forum category directory.':name==='engelsizforum_balthazard_calc'?'Calculate a combined percentage from supplied rates. Not an eligibility determination.':schema.description;
 const schemaCopy=changing?{...schema.inputSchema,properties:{...schema.inputSchema.properties,feature:{type:'string',description:'Accessibility preference',enum:[...WEBMCP_A11Y_FEATURES]}}}:schema.inputSchema;
 const effective={...schema,inputSchema:schemaCopy};
 return {name,description,inputSchema:schemaCopy,annotations:{readOnlyHint:name==='engelsizforum_balthazard_calc'||!local,untrustedContentHint:!local,...(changing?{consequentialHint:true}:{})},
 execute:async(args,context)=>{
  try{
   if(context?.signal?.aborted)return problem('Cancelled');
   const values=validateBrowserToolArgs(effective,args);
   if(name==='engelsizforum_balthazard_calc')return calculateWebMCPBalthazard(values.rates);
   if(name==='engelsizforum_search'){
    const query=String(values.query).trim();if(query.length>200)return problem('Search query is too long.');if(!callbacks.onSearch)return problem('Forum navigation is not ready.');
    callbacks.onSearch(query);return {status:'navigation_requested',path:'/search?q='+encodeURIComponent(query)};
   }
   if(name==='engelsizforum_get_categories'){
    if(!callbacks.onCategories)return problem('Forum navigation is not ready.');
    callbacks.onCategories();return {status:'navigation_requested',path:'/communities'};
   }
   if(changing){
    if(!callbacks.onToggleAccessibility)return problem('Accessibility settings are not ready.');
    const ok=await callbacks.onToggleAccessibility(values.feature as AccessibilityFeature,Boolean(values.enabled),context?.signal);return ok?{status:'preference_requested',feature:values.feature,enabled:values.enabled,scope:preview()?'device_preview':'user_confirmed'}:{status:'cancelled'};
   }
   return await invokeRemote(name,values,context?.signal);
  }catch(error){return problem(error instanceof Error?error.message:'Invalid tool input')}
 }};
}
function register(tool:WebMCPToolDefinition){
 if(registry.has(tool.name))return;
 registry.set(tool.name,tool);changed();
 if(!nativeDocument&&!nativeNavigator)return;
 try{
  nativePending++;changed();const result=nativeDocument?document.modelContext?.registerTool?.(tool):typeof navigator.modelContext?.registerTool==='function'?navigator.modelContext.registerTool(tool):navigator.modelContext?.provideTool?.(tool);
  Promise.resolve(result).then(value=>{if(value===false)nativeFailures++;else nativeRegistered.add(tool.name)}).catch(()=>{nativeFailures++}).finally(()=>{nativePending--;changed()});
 }catch{nativePending=Math.max(0,nativePending-1);nativeFailures++;changed()}
}
export function initWebMCPPolyfill(){
 if(typeof window==='undefined'||initialized)return;
 nativeDocument=typeof document.modelContext?.registerTool==='function';
 nativeNavigator=!nativeDocument&&(typeof navigator.modelContext?.registerTool==='function'||typeof navigator.modelContext?.provideTool==='function');
 // Do not synthesize native browser APIs. Older browsers have an explicit site registry.
 window.WebMCP={version:'compatibility-registry',getRegisteredTools:()=>Array.from(registry.values()),registerTool:tool=>register(tool)};
 initialized=true;
}
export function isWebMCPSupported(){if(typeof window==='undefined')return false;initWebMCPPolyfill();return nativeDocument||nativeNavigator}
export function registerEngelsizForumWebMCPTools(next?:Callbacks){
 if(typeof window==='undefined')return false;
 initWebMCPPolyfill();if(next)callbacks={...callbacks,...next};if(registered)return true;
 for(const schema of MCP_CONSOLE_SCHEMAS)register(browserTool(schema));registered=true;changed();return true;
}
export async function executeRegisteredWebMCPTool(name:string,args:Record<string,unknown>,signal?:AbortSignal){
 const tool=registry.get(name);return tool?await tool.execute(args,{signal}):problem('Tool not registered');
}
