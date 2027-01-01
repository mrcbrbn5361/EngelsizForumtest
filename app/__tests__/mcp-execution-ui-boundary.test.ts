import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {isExternalMcpTool,MCP_EXTERNAL_TOOL_NAMES} from '@/lib/mcp-execution-availability';
const ui=readFileSync('app/webmcp/page.tsx','utf8');
describe('MCP public discovery vs unavailable execution',()=>{
 it('both route/UI classify only three provider-backed builtins',()=>{
  expect(MCP_EXTERNAL_TOOL_NAMES).toEqual(['engelsizforum_live_disability_news','engelsizforum_web_search','engelsizforum_fact_checker_ai']);
  expect(isExternalMcpTool('engelsizforum_accessibility_toggle')).toBe(false);
  expect(ui).toContain('externalUnavailable=isExternalMcpTool(current.name)');expect(ui).toContain('canRun=!externalUnavailable&&');
 });
 it('supports request preview, directory and browser tools without claiming live execution',()=>{
  expect(ui).toContain('This tool is listed for schema inspection only.');expect(ui).toContain('No verified live result or simulated news report is produced.');
  expect(ui).toContain('function previewRequest()');expect(ui).toContain('executeRegisteredWebMCPTool');expect(ui).toContain('/api/mcp-directory');
 });
});
