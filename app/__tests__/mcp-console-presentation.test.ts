import {describe,it,expect} from 'vitest';
import {MCP_CONSOLE_SCHEMAS} from '@/lib/mcp-console-schema';
import {mcpConfigPresets} from '@/lib/mcp-config-presets';
import {MCP_TOOL_CATEGORIES,MCP_ENGLISH_TITLES,MCP_ENGLISH_PARAMS,MCP_TURKISH_PARAMS,MCP_PARAMETER_HINTS,MCP_CONFIG_ENGLISH_HINTS} from '@/lib/mcp-console-directory';
describe('MCP browser tool catalogue',()=>{
 it('has an explicit Turkish title and category for every schema',()=>{
  const names=MCP_CONSOLE_SCHEMAS.map(s=>s.name);
  expect(new Set(MCP_TOOL_CATEGORIES.map(c=>c.id))).toEqual(new Set(names));
  expect(MCP_TOOL_CATEGORIES).toHaveLength(names.length);
  for(const c of MCP_TOOL_CATEGORIES){expect(c.desc.trim()).not.toBe(c.id);expect(c.name).toBe(c.id);}
 });
 it('has a human-readable English title for every unchanged identifier',()=>{
  for(const s of MCP_CONSOLE_SCHEMAS){expect(MCP_ENGLISH_TITLES[s.name]).toBeTruthy();expect(MCP_ENGLISH_TITLES[s.name]).not.toBe(s.name);}
 });
 it('provides bilingual field labels and hints for all preserved schema parameters',()=>{
  for(const tool of MCP_CONSOLE_SCHEMAS)for(const key of Object.keys(tool.inputSchema.properties||{})){
   expect(MCP_TURKISH_PARAMS[key]).toBeTruthy();
   expect(MCP_ENGLISH_PARAMS[key]).toBeTruthy();
   expect(MCP_PARAMETER_HINTS[tool.name]?.[key]?.[0]).toBeTruthy();
   expect(MCP_PARAMETER_HINTS[tool.name]?.[key]?.[1]).toBeTruthy();
  }
 });
 it('provides English configuration guidance without changing the preserved presets',()=>{
  expect(new Set(Object.keys(MCP_CONFIG_ENGLISH_HINTS))).toEqual(new Set(Object.keys(mcpConfigPresets)));
  for(const hint of Object.values(MCP_CONFIG_ENGLISH_HINTS))expect(hint.trim()).not.toBe('');
 });
});
