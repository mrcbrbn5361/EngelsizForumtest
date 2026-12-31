'use client';

export const dynamic = 'force-dynamic';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Sparkles, 
  Code2, 
  Copy, 
  Check, 
  Accessibility, 
  ExternalLink, 
  ShieldCheck, 
  Layers, 
  Bot, 
  CheckCircle2, 
  Terminal,
  Zap,
  Globe,
  Monitor
} from 'lucide-react';
import { toast } from 'sonner';
import { useUiText } from '@/hooks/use-ui-text';

export default function WidgetsPortalPage() {
  const tx=useUiText();
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [widgetPosition, setWidgetPosition] = useState<'right' | 'left'>('right');
  const [testActive, setTestActive] = useState(false);

  const baseUrl = 'https://www.engelsizforum.com';

  const scriptTag = `<script src="${baseUrl}/api/embed/accessibility.js" defer></script>`;

  const mcpSnippet = `// 0 TL WebMCP Ajan Entegrasyonu (Herhangi Bir Node / Browser Uygulaması)
const response = await fetch('${baseUrl}/api/mcp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0',
    method: 'tools/call',
    params: {
      name: 'calculate_otv',
      arguments: { price: 2500000, engineDisplacement: 1600 }
    },
    id: 1
  })
});
const result = await response.json();
console.log('EngelsizForum MCP response:', result);`;

  const handleCopyScript = async () => {
    try { await navigator.clipboard.writeText(scriptTag); } catch { toast.error(tx('Kopyalanamadı.','Could not copy.')); return; }
    setCopiedScript(true);
    toast.success('Widget kodu panoya kopyalandı!');
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleCopyMcp = async () => {
    try { await navigator.clipboard.writeText(mcpSnippet); } catch { toast.error(tx('Kopyalanamadı.','Could not copy.')); return; }
    setCopiedMcp(true);
    toast.success('WebMCP JavaScript kodu kopyalandı!');
    setTimeout(() => setCopiedMcp(false), 2500);
  };

  const handleTestWidget = () => {
    setTestActive(true);
    const existing = document.getElementById('ef-a11y-trigger');
    if (existing) {
      existing.click();
    } else {
      const script = document.createElement('script');
      script.src = '/api/embed/accessibility.js';
      script.defer = true;
      document.body.appendChild(script);
      toast.success('Erişilebilirlik widget\'ı sayfaya yüklendi! Sağ alt köşedeki ikona tıklayın.');
    }
  };

  return (
    <div className="ef-workspace w-full max-w-6xl mx-auto px-0 sm:px-4 py-4 space-y-6 text-fg-0 font-sans">
      
      {/* 1. Header */}
      <div className="relative overflow-hidden rounded-xl border border-line bg-surface-raised p-4 sm:p-8">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-indigo-400 light:text-indigo-700 font-bold">
            <Sparkles size={14} />
            <span>{tx('Açık Kaynak Widget & SDK Sistemi','Open-source widget & SDK')}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-fg-0">
            {tx('Erişilebilirlik ve WebMCP widget’ı','Accessibility & WebMCP widget')}
          </h1>

          <p className="text-sm sm:text-base text-fg-3 max-w-3xl leading-relaxed">
            {tx('Web sitenize sesli okuma, disleksi modu, yüksek kontrast ve WebMCP yardımcı araçlarını ekleyin. Uyum için sitenizi ayrıca test edin.','Add read-aloud, dyslexia support, high contrast and WebMCP tools to your website. Test your site separately for conformance.')}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleTestWidget}
              className="px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 transition-colors shadow-lg shadow-indigo-900/20 cursor-pointer"
            >
              <Accessibility size={16} />
              <span>{tx("Canlı Widget'ı Test Et",'Test the live widget')}</span>
            </button>

            <button
              onClick={handleCopyScript}
              className="px-4 py-2.5 rounded-lg border border-line bg-surface-hover hover:bg-line text-fg-2 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              {copiedScript ? <Check size={16} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={16} />}
              <span>{tx('Entegrasyon Kodunu Kopyala','Copy integration code')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Key Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-6 rounded-xl border border-line bg-surface-raised space-y-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 light:text-indigo-700 flex items-center justify-center font-bold">
            <Accessibility size={20} />
          </div>
          <h2 className="text-base font-bold text-fg-0">{tx('WCAG 2.2 AA Standartları','Accessibility features')}</h2>
          <p className="text-xs text-fg-3 leading-relaxed">
            {tx('Sesli okuma, yazı ölçekleme, disleksi fontu ve yüksek kontrast seçenekleri sunar.','Includes read-aloud, text scaling, dyslexia-friendly fonts and high contrast options.')}
          </p>
        </div>

        <div className="p-6 rounded-xl border border-line bg-surface-raised space-y-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 light:text-emerald-700 flex items-center justify-center font-bold">
            <Zap size={20} />
          </div>
          <h2 className="text-base font-bold text-fg-0">{tx('Sıfır Maliyet & Yüksek Hız','Lightweight integration')}</h2>
          <p className="text-xs text-fg-3 leading-relaxed">
            {tx('Vanilla JavaScript ile hazırlanmıştır. Sitenizin performansını ve uyumluluğunu test edin.','Built with vanilla JavaScript. Test compatibility and performance on your own site.')}
          </p>
        </div>

        <div className="p-6 rounded-xl border border-line bg-surface-raised space-y-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 light:text-amber-800 flex items-center justify-center font-bold">
            <Bot size={20} />
          </div>
          <h2 className="text-base font-bold text-fg-0">{tx('WebMCP Yapay Zeka','WebMCP for AI agents')}</h2>
          <p className="text-xs text-fg-3 leading-relaxed">
            {tx('Uyumlu istemciler MCP uç noktası üzerinden araçları keşfedebilir ve çağırabilir.','Compatible clients can discover and call tools through the MCP endpoint.')}
          </p>
        </div>
      </div>

      {/* 3. Integration Code Generator */}
      <div className="p-6 rounded-xl border border-line bg-surface-raised space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="text-lg font-bold text-fg-0 flex items-center gap-2">
              <Code2 size={18} className="text-indigo-400 light:text-indigo-700" />
              <span>{tx('HTML Entegrasyon Kodu','HTML integration code')}</span>
            </h2>
            <p className="text-xs text-fg-3">
              {tx('Web sitenizin </body> kapanış etiketinden önce ekleyin.','Add before your website’s closing </body> tag.')}
            </p>
          </div>

          <button
            onClick={handleCopyScript}
            className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 transition-colors shrink-0 shadow-sm cursor-pointer"
          >
            {copiedScript ? <Check size={14} className="text-emerald-300 light:text-emerald-700" /> : <Copy size={14} />}
            <span>{tx('Kodu Kopyala','Copy code')}</span>
          </button>
        </div>

        <div className="relative">
          <pre className="p-5 rounded-lg bg-surface border border-line text-indigo-300 light:text-indigo-700 font-mono text-[11px] overflow-x-auto leading-relaxed shadow-inner">
            {`<!-- EngelsizForum Erişilebilirlik Widget'ı -->\n${scriptTag}`}
          </pre>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-fg-3">
          <div className="flex items-start gap-2">
            <CheckCircle2 size={16} className="text-emerald-400 light:text-emerald-700 shrink-0 mt-0.5" />
            <span>{tx('WordPress, React, Vue ve Next.js entegrasyonlarını kendi temanızda test edin.','Test WordPress, React, Vue and Next.js integrations with your own theme.')}</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 size={16} className="text-emerald-400 light:text-emerald-700 shrink-0 mt-0.5" />
            <span>{tx('Kullanıcıların tercihleri yerel hafızada (localStorage) güvenle saklanır.','User preferences are stored locally in the browser.')}</span>
          </div>
        </div>
      </div>

      {/* 4. WebMCP Agent Endpoint */}
      <div className="p-6 rounded-xl border border-line bg-surface-raised space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="text-lg font-bold text-fg-0 flex items-center gap-2">
              <Terminal size={18} className="text-emerald-400 light:text-emerald-700" />
              <span>{tx('WebMCP Ajanı Entegrasyonu (JSON-RPC)','MCP agent integration (JSON-RPC)')}</span>
            </h2>
            <p className="text-xs text-fg-3">
              Harici platformlar ve AI ajanları için 2026 mevzuat hesaplama aracı.
            </p>
          </div>

          <button
            onClick={handleCopyMcp}
            className="px-4 py-2 rounded-md bg-surface-hover hover:bg-line border border-line text-fg font-bold text-xs flex items-center gap-2 transition-colors shrink-0 shadow-sm cursor-pointer"
          >
            {copiedMcp ? <Check size={14} className="text-emerald-300 light:text-emerald-700" /> : <Copy size={14} />}
            <span>{tx('JS Örneğini Kopyala','Copy JavaScript example')}</span>
          </button>
        </div>

        <div className="relative">
          <pre className="p-5 rounded-lg bg-surface border border-line text-emerald-400 light:text-emerald-700 font-mono text-[11px] overflow-x-auto leading-relaxed shadow-inner">
            {mcpSnippet}
          </pre>
        </div>
      </div>

    </div>
  );
}

