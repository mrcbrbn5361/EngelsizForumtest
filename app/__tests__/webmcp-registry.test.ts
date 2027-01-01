import {describe,it,expect} from 'vitest';
import {MCP_CONSOLE_SCHEMAS} from '@/lib/mcp-console-schema';
import {calculateWebMCPBalthazard,validateBrowserToolArgs,WEBMCP_A11Y_FEATURES} from '@/lib/webmcp';
const schema=MCP_CONSOLE_SCHEMAS.find(s=>s.name==='engelsizforum_balthazard_calc')!;
describe('browser MCP registry contracts',()=>{
 it('uses the single catalog of 31 unique tools',()=>{expect(MCP_CONSOLE_SCHEMAS).toHaveLength(31);expect(new Set(MCP_CONSOLE_SCHEMAS.map(t=>t.name)).size).toBe(31)});
 it('validates required, typed and unexpected fields',()=>{expect(validateBrowserToolArgs(schema,{rates:[40,20,10]})).toEqual({rates:[40,20,10]});for(const input of [{},{rates:['40']},{rates:[Infinity]},{rates:[40],extra:'x'},null])expect(()=>validateBrowserToolArgs(schema,input)).toThrow()});
 it('calculates only legitimate rate values and does not mutate input',()=>{const rates=[10,40,20];expect(calculateWebMCPBalthazard(rates)).toMatchObject({status:'calculated',balthazardScore:57});expect(rates).toEqual([10,40,20]);expect(calculateWebMCPBalthazard([101])).toMatchObject({status:'error'});expect(calculateWebMCPBalthazard([])).toMatchObject({status:'error'})});
 it('limits local settings to declared safe features',()=>{expect(WEBMCP_A11Y_FEATURES).toContain('highContrast');expect(WEBMCP_A11Y_FEATURES).not.toContain('showReadingPresence')});
});
