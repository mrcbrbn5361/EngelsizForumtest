export const mcpConfigPresets = {
    opencode: {
      fileName: 'opencode.json',
      title: 'OpenCode (SST) & Vibe Coder JSON Konfigürasyonu',
      description: 'C:\\Users\\...\\.config\\opencode\\opencode.jsonc veya opencode.json dosyasına ekleyin.',
      json: JSON.stringify({
        "$schema": "https://opencode.ai/config.json",
        "mcp": {
          "engelsizforum": {
            "type": "remote",
            "url": "https://www.engelsizforum.com/mcp"
          }
        }
      }, null, 2)
    },
    cursor: {
      fileName: '.cursor/mcp.json',
      title: 'Cursor IDE JSON Konfigürasyonu',
      description: 'Projenizdeki .cursor/mcp.json dosyasına yapıştırın.',
      json: JSON.stringify({
        "mcpServers": {
          "engelsizforum": {
            "url": "https://www.engelsizforum.com/mcp",
            "type": "sse"
          }
        }
      }, null, 2)
    },
    windsurf: {
      fileName: 'mcp_config.json',
      title: 'Windsurf Cascade JSON Konfigürasyonu',
      description: '~/.codeium/windsurf/mcp_config.json dosyasına ekleyin.',
      json: JSON.stringify({
        "mcpServers": {
          "engelsizforum": {
            "command": "npx",
            "args": ["-y", "@modelcontextprotocol/server-fetch", "https://www.engelsizforum.com/mcp"]
          }
        }
      }, null, 2)
    },
    claude: {
      fileName: 'claude_desktop_config.json',
      title: 'Claude Code & Desktop JSON Konfigürasyonu',
      description: 'Claude Desktop veya CLI yapılandırmasına ekleyin.',
      json: JSON.stringify({
        "mcpServers": {
          "engelsizforum": {
            "url": "https://www.engelsizforum.com/mcp",
            "type": "sse"
          }
        }
      }, null, 2)
    },
    cline: {
      fileName: 'cline_mcp_settings.json',
      title: 'Cline & Roo Code JSON Konfigürasyonu',
      description: 'VS Code Cline veya Roo Code ayarlar dosyasına ekleyin.',
      json: JSON.stringify({
        "mcpServers": {
          "engelsizforum": {
            "command": "npx",
            "args": ["-y", "@modelcontextprotocol/server-fetch", "https://www.engelsizforum.com/mcp"]
          }
        }
      }, null, 2)
    },
    vscode: {
      fileName: '.vscode/mcp.json',
      title: 'VS Code Native MCP JSON Konfigürasyonu',
      description: '.vscode/mcp.json dosyasında kullanın.',
      json: JSON.stringify({
        "mcpServers": {
          "engelsizforum": {
            "url": "https://www.engelsizforum.com/mcp",
            "type": "sse"
          }
        }
      }, null, 2)
    },
    generic: {
      fileName: 'mcp-servers.json',
      title: 'Evrensel Remote MCP JSON Yapılandırması',
      description: 'Standart format.',
      json: JSON.stringify({
        "servers": [
          {
            "name": "engelsizforum",
            "endpoint": "https://www.engelsizforum.com/mcp",
            "transport": "sse",
            "description": "EngelsizForum MCP Hub"
          }
        ]
      }, null, 2)
    }
  };
