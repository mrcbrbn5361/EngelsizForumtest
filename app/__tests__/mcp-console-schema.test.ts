import {describe,it,expect} from 'vitest';
import {MCP_CONSOLE_SCHEMAS,parseMcpArguments,makeMcpRequest,mcpResultText} from '../../lib/mcp-console-schema';
const tool=(name:string)=>MCP_CONSOLE_SCHEMAS.find(x=>x.name===name)!;
describe('MCP console request builder',()=>{
 it('preserves all first-party tool schemas',()=>expect(MCP_CONSOLE_SCHEMAS).toHaveLength(31));
 it('uses exact key for required news topic, omits optional',()=>expect(parseMcpArguments(tool('engelsizforum_live_disability_news'),{topic:' rights ',scope:''})).toEqual({topic:'rights'}));
 it('validates required values',()=>expect(()=>parseMcpArguments(tool('engelsizforum_live_disability_news'),{})).toThrow('required:topic'));
 it('parses numeric arrays and rejects string items',()=>{const s=tool('engelsizforum_balthazard_calc');expect(parseMcpArguments(s,{rates:'[40,20,10]'})).toEqual({rates:[40,20,10]});expect(()=>parseMcpArguments(s,{rates:'["40"]'})).toThrow('type:rates')});
 it('supports false and zero without fallback',()=>{expect(parseMcpArguments(tool('engelsizforum_accessibility_toggle'),{feature:'highContrast',enabled:'false'})).toEqual({feature:'highContrast',enabled:false});expect(parseMcpArguments(tool('engelsizforum_disability_rights_guide'),{reportPercentage:'0'})).toEqual({reportPercentage:0})});
 it('validates custom object types and required values',()=>{const s=tool('engelsizforum_balthazard_calc');expect(()=>parseMcpArguments(s,{},'[]')).toThrow('object');expect(()=>parseMcpArguments(s,{},'{}')).toThrow('required:rates');expect(()=>parseMcpArguments(s,{},'{"rates":"40"}')).toThrow('type:rates')});
 it('makes exact JSON-RPC request',()=>expect(makeMcpRequest('tool',{x:0})).toEqual({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'tool',arguments:{x:0}}}));
 it('does not mark errors or missing results as success',()=>{expect(()=>mcpResultText({error:{message:'Denied'}})).toThrow('Denied');expect(()=>mcpResultText({result:{isError:true}})).toThrow('tool-error');expect(()=>mcpResultText({})).toThrow('invalid-response');expect(mcpResultText({result:{content:[{text:'A'},{text:'B'}]}})).toBe('A\n\nB')});
});
