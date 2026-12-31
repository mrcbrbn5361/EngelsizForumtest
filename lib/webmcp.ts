/**
 * Chrome WebMCP (Web Model Context Protocol) 1.1 Integration for EngelsizForum
 * 
 * WebMCP is the W3C Web Machine Learning Community Group browser standard
 * co-developed by Google & Microsoft for Chrome 146+.
 * 
 * Supports:
 * 1. Declarative HTML API:
 *    - <form toolname="..." tooldescription="...">
 *    - <meta name="mcp-tool" content="...">
 * 2. Imperative JS API:
 *    - document.modelContext.registerTool({ name, description, inputSchema, execute })
 *    - navigator.modelContext.provideTool({ name, description, inputSchema, execute })
 * 3. Chrome DevTools Inspection & Polyfill Custom Events:
 *    - webmcp:tool-registered
 *    - modelcontext:toolregistered
 *    - webmcp:tools-updated
 */

export interface WebMCPToolDefinition {
  name: string;
  description: string;
  inputSchema?: {
    type: string;
    properties?: Record<string, { type: string; description?: string }>;
    required?: string[];
  };
  parameters?: Record<string, { type: string; description: string; required?: boolean }>;
  execute: (args: Record<string, unknown>) => Promise<unknown> | unknown;
}

declare global {
  interface Document {
    modelContext?: {
      registerTool?: (tool: WebMCPToolDefinition) => Promise<boolean> | void;
      unregisterTool?: (name: string) => Promise<boolean> | void;
      getRegisteredTools?: () => WebMCPToolDefinition[];
    };
  }
  interface Navigator {
    modelContext?: {
      provideTool?: (tool: WebMCPToolDefinition) => Promise<boolean> | void;
      getTools?: () => WebMCPToolDefinition[];
    };
  }
  interface Window {
    WebMCP?: {
      version: string;
      getRegisteredTools: () => WebMCPToolDefinition[];
      registerTool: (tool: WebMCPToolDefinition) => void;
    };
  }
}

// In-memory store for registered tools
const registeredToolsStore = new Map<string, WebMCPToolDefinition>();
let isPolyfillInitialized = false;
let isToolsRegistered = false;
let nativeDocument=false,nativeNavigator=false,polyfillUsed=false;
export function getWebMCPContextStatus(){
 return {nativeDocument,nativeNavigator,polyfill:polyfillUsed,toolCount:registeredToolsStore.size};
}
async function invokeRemoteWebMCPTool(name:string,args:Record<string,unknown>){
 if(typeof document!=='undefined'&&document.documentElement.dataset.preview==='true')return {status:'unavailable',error:'Live tool calls are disabled in the design preview.'};
 try{
  const response=await fetch('/api/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'tools/call',params:{name,arguments:args}})});
  const json=await response.json();
  if(!response.ok||json.error||json.result?.isError||!json.result)return {status:'error',error:json.error?.message||'MCP tool request failed'};
  const text=json.result.content?.map((value:{text?:string})=>value.text).filter(Boolean).join('\n\n');
  return text?{status:'response_received',output:text}:{status:'response_received',output:json.result};
 }catch{return {status:'error',error:'Could not reach MCP endpoint'};}
}

/**
 * Ensures declarative DOM forms and meta tags exist for registered tools
 * so Chrome DevTools WebMCP Inspector and browser AI extensions detect them.
 */
function syncDeclarativeDOMForm(tool: WebMCPToolDefinition) {
  if (typeof document === 'undefined') return;

  let container = document.getElementById('webmcp-dom-declarative-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'webmcp-dom-declarative-container';
    container.setAttribute('aria-hidden', 'true');
    container.setAttribute('data-webmcp-version', '1.1');
    container.setAttribute('data-webmcp-active', 'true');
    // Using visually offscreen styles so DevTools DOM scanners detect them without distorting layout
    container.style.position = 'absolute';
    container.style.width = '1px';
    container.style.height = '1px';
    container.style.padding = '0';
    container.style.margin = '-1px';
    container.style.overflow = 'hidden';
    container.style.clip = 'rect(0, 0, 0, 0)';
    container.style.whiteSpace = 'nowrap';
    container.style.border = '0';
    document.body.appendChild(container);
  }

  // Meta tag registration for W3C Chrome WebMCP 1.1 spec
  const metaId = `webmcp-meta-${tool.name}`;
  if (!document.getElementById(metaId)) {
    const meta = document.createElement('meta');
    meta.id = metaId;
    meta.name = 'mcp-tool';
    meta.content = JSON.stringify({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema || tool.parameters || {},
    });
    document.head.appendChild(meta);
  }

  // Declarative HTML Form
  const existingForm = document.querySelector(`form[toolname="${tool.name}"]`);
  if (!existingForm) {
    const form = document.createElement('form');
    form.setAttribute('toolname', tool.name);
    form.setAttribute('tooldescription', tool.description);
    form.setAttribute('data-toolname', tool.name);
    form.setAttribute('data-tooldescription', tool.description);
    form.setAttribute('name', tool.name);
    form.action = '#';
    form.method = 'GET';

    const props = tool.inputSchema?.properties || tool.parameters || {};
    Object.entries(props).forEach(([paramName, paramConfig]) => {
      const inputId = `webmcp-input-${tool.name}-${paramName}`;
      const paramDesc = paramConfig.description || paramName;

      const label = document.createElement('label');
      label.htmlFor = inputId;
      label.className = 'sr-only';
      label.textContent = paramDesc;
      form.appendChild(label);

      const input = document.createElement('input');
      input.id = inputId;
      input.type = 'text';
      input.tabIndex = -1;
      input.name = paramName;
      input.setAttribute('aria-label', paramDesc);
      input.setAttribute('toolparamdescription', paramDesc);
      input.setAttribute('data-toolparamdescription', paramDesc);
      form.appendChild(input);
    });

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.tabIndex = -1;
    submitBtn.textContent = 'Execute Tool';
    form.appendChild(submitBtn);

    container.appendChild(form);
  }
}

/**
 * Initializes polyfill/store for document.modelContext and navigator.modelContext for WebMCP 1.1
 */
export function initWebMCPPolyfill() {
  if (typeof window === 'undefined' || isPolyfillInitialized) return;
  nativeDocument=Boolean(document.modelContext?.registerTool);
  nativeNavigator=Boolean(navigator.modelContext?.provideTool);
  polyfillUsed=!nativeDocument||!nativeNavigator;

  const modelContextObj = {
    registerTool: (tool: WebMCPToolDefinition) => {
      registeredToolsStore.set(tool.name, tool);
      syncDeclarativeDOMForm(tool);

      // Custom events for extensions and DevTools
      window.dispatchEvent(new CustomEvent('webmcp:tool-registered', { detail: tool }));
      window.dispatchEvent(new CustomEvent('webmcp:tools-updated', { detail: Array.from(registeredToolsStore.values()) }));
      window.dispatchEvent(new CustomEvent('modelcontext:toolregistered', { detail: tool }));

      return Promise.resolve(true);
    },
    provideTool: (tool: WebMCPToolDefinition) => {
      return modelContextObj.registerTool(tool);
    },
    unregisterTool: (name: string) => {
      registeredToolsStore.delete(name);
      const form = document.querySelector(`form[toolname="${name}"]`);
      if (form) form.remove();
      const meta = document.getElementById(`webmcp-meta-${name}`);
      if (meta) meta.remove();
      return Promise.resolve(true);
    },
    getRegisteredTools: () => {
      return Array.from(registeredToolsStore.values());
    },
    getTools: () => {
      return Array.from(registeredToolsStore.values());
    },
  };

  // Bind to document.modelContext
  if (!('modelContext' in document) || !document.modelContext) {
    try {
      Object.defineProperty(document, 'modelContext', {
        value: modelContextObj,
        writable: true,
        configurable: true,
      });
    } catch {
      (document as unknown as { modelContext: unknown }).modelContext = modelContextObj;
    }
  }

  // Bind to navigator.modelContext (Chrome WebMCP 1.1 standard candidate location)
  if (typeof navigator !== 'undefined' && (!('modelContext' in navigator) || !(navigator as unknown as { modelContext: unknown }).modelContext)) {
    try {
      Object.defineProperty(navigator, 'modelContext', {
        value: {
          provideTool: modelContextObj.provideTool,
          getTools: modelContextObj.getTools,
        },
        writable: true,
        configurable: true,
      });
    } catch {
      (navigator as unknown as { modelContext: unknown }).modelContext = modelContextObj;
    }
  }

  window.WebMCP = {
    version: '1.1.0-compatibility',
    getRegisteredTools: () => Array.from(registeredToolsStore.values()),
    registerTool: (tool: WebMCPToolDefinition) => {
      try {
        if (document.modelContext?.registerTool) {
          document.modelContext.registerTool(tool);
        } else {
          modelContextObj.registerTool(tool);
        }
      } catch (err) {
        const errStr = String(err);
        if (!errStr.includes('permissions policy') && !errStr.includes('disallowed')) {
          console.warn('WebMCP registerTool catch:', err);
        }
      }
    },
  };

  isPolyfillInitialized = true;
}

export function isWebMCPSupported(): boolean {
  if (typeof window === 'undefined') return false;
  initWebMCPPolyfill();
  return nativeDocument||nativeNavigator;
}

export function registerEngelsizForumWebMCPTools(callbacks?: {
  onSearch?: (query: string) => void;
  onCalculateBalthazard?: (rates: number[]) => number;
  onToggleAccessibility?: (feature: string, enabled: boolean) => void;
}) {
  if (typeof window === 'undefined' || isToolsRegistered) return true;

  initWebMCPPolyfill();

  const tools: WebMCPToolDefinition[] = [
    {
      name: 'engelsiz_harita_location_finder',
      description: 'Engelsiz Harita Projesi: Türkiye genelinde tekerlekli sandalye rampası, engelli tuvaleti, şarj istasyonu ve erişilebilir mekanları arar.',
      inputSchema: {
        type: 'object',
        properties: {
          city: { type: 'string', description: 'İl/ilçe adı' },
          facilityType: { type: 'string', description: 'Tesis türü: rampa_asansor | sarj_istasyonu | engelli_wc' },
        },
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsiz_harita_location_finder',args),
    },
    {
      name: 'engelsiz_kariyer_job_search',
      description: 'Engelsiz Kariyer & İŞKUR Projesi: Engelli bireylere özel iş ilanları, EKPSS kamu kontenjanları ve uzaktan çalışma imkanlarını sunar.',
      inputSchema: {
        type: 'object',
        properties: {
          category: { type: 'string', description: 'Sektör veya pozisyon' },
          city: { type: 'string', description: 'Şehir' },
        },
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsiz_kariyer_job_search',args),
    },
    {
      name: 'engelsiz_egitim_burs_rehberi',
      description: 'Engelsiz Eğitim Projesi: Engelli bursları, Braille/sesli kitap kütüphaneleri ve üniversite desteklerini sunar.',
      inputSchema: {
        type: 'object',
        properties: {
          educationLevel: { type: 'string', description: 'Eğitim seviyesi' },
        },
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsiz_egitim_burs_rehberi',args),
    },
    {
      name: 'engelsiz_sanat_etkinlik_rehberi',
      description: 'Engelsiz Sanat & Kültür Projesi: Sesli betimlemeli tiyatro/sinema, işaret dili müze turları ve engelsiz spor etkinliklerini listeler.',
      inputSchema: {
        type: 'object',
        properties: {
          eventCategory: { type: 'string', description: 'Etkinlik türü' },
        },
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsiz_sanat_etkinlik_rehberi',args),
    },
    {
      name: 'engelsiz_teknoloji_hardware_finder',
      description: 'Engelsiz Yardımcı Teknoloji Projesi: Görme, işitme, ortopedik donanımları ve SGK SUT geri ödemelerini sorgular.',
      inputSchema: {
        type: 'object',
        properties: {
          category: { type: 'string', description: 'Teknoloji kategorisi' },
        },
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsiz_teknoloji_hardware_finder',args),
    },
    {
      name: 'engelsizforum_live_disability_news',
      description: 'Türkiye ve dünyadaki en güncel engelli haberlerini, Resmi Gazete Kararlarını, ÖTV 2026 düzenlemelerini, Aile Bakanlığı ve SGK duyurularını canlı arar ve özetler.',
      inputSchema: {
        type: 'object',
        properties: {
          topic: { type: 'string', description: 'Haber konusu veya arama terimi (ör. ÖTV 2026 kararları, Resmi Gazete, EKPSS)' },
          scope: { type: 'string', description: 'Arama kapsamı: turkiye | global | resmi_gazete | teknoloji' },
        },
        required: ['topic'],
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsizforum_live_disability_news',args),
    },
    {
      name: 'engelsizforum_web_search',
      description: 'İnternet üzerindeki tüm engelli hakları, erişilebilirlik, tıbbi tedavi, yasal mevzuat ve haber kaynaklarında canlı web araması yapar.',
      inputSchema: {
        type: 'object',
        properties: { query: { type: 'string', description: 'İnternette canlı aranacak sorgu metni' } },
        required: ['query'],
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsizforum_web_search',args),
    },
    {
      name: 'engelsizforum_balthazard_calc',
      description: 'Birden fazla engel oranını Balthazard formülü ile birleştirerek net toplam engel oranını hesaplar.',
      inputSchema: {
        type: 'object',
        properties: { rates: { type: 'array', description: 'Engel oranları dizisi (ör. [40, 20, 10])' } },
        required: ['rates'],
      },
      execute: (args) => {
        const rates = Array.isArray(args.rates) ? (args.rates as number[]) : [];
        if (!rates.length||!rates.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100)) return { status:'error',error:'Engel oranları 0–100 arası sayılar olmalıdır.' };
        const sorted = [...rates].map(Number).sort((a, b) => b - a);
        let totalRemaining = 100;
        let score = 0;
        for (const r of sorted) {
          const added = (totalRemaining * r) / 100;
          score += added;
          totalRemaining -= added;
        }
        const finalScore = Math.round(score);
        return { status: 'calculated', inputRates: sorted, balthazardScore: finalScore, meets90PercentThreshold: finalScore >= 90, notice:'This is a calculation, not a determination of legal eligibility.' };
      },
    },
    {
      name: 'engelsizforum_general_legislation_lookup',
      description: '4857 İş Kanunu, Kıdem Tazminatı, 6502 Tüketici Hakları ve Borçlar Kanunu rehberi.',
      inputSchema: {
        type: 'object',
        properties: { category: { type: 'string', description: 'is_kanunu | tuketici | borclar' } },
        required: ['category'],
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsizforum_general_legislation_lookup',args),
    },
    {
      name: 'engelsizforum_fact_checker_ai',
      description: 'Sosyal medya ve haber sitelerindeki iddiaları Gemini Google Search ile Resmi Gazete ve bakanlıklardan doğrular.',
      inputSchema: {
        type: 'object',
        properties: { claim: { type: 'string', description: 'Doğrulanacak haber veya iddia metni' } },
        required: ['claim'],
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsizforum_fact_checker_ai',args),
    },
    {
      name: 'engelsizforum_general_tax_salary_calc',
      description: 'Aylık brüt maaş üzerinden tahmini net maaş, kıdem ve ihbar tazminatı hesaplar.',
      inputSchema: {
        type: 'object',
        properties: {
          grossSalary: { type: 'number', description: 'Aylık brüt maaş (TL)' },
          workingYears: { type: 'number', description: 'Toplam çalışma yılı' },
        },
        required: ['grossSalary'],
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsizforum_general_tax_salary_calc',args),
    },
    {
      name: 'engelsizforum_code_accessibility_inspector',
      description: 'HTML/React kod parçacıklarını WCAG 2.1 AA/AAA standartlarına göre denetler ve öneriler sunar.',
      inputSchema: {
        type: 'object',
        properties: {
          codeSnippet: { type: 'string', description: 'İncelenecek kod parçacığı' },
          framework: { type: 'string', description: 'React | HTML | Vue | Angular' },
        },
        required: ['codeSnippet'],
      },
      execute: (args) => invokeRemoteWebMCPTool('engelsizforum_code_accessibility_inspector',args),
    },
  ];

  tools.forEach((tool) => {
    registeredToolsStore.set(tool.name,tool);
    if (typeof document !== 'undefined' && document.modelContext?.registerTool) {
      try {
        const res = document.modelContext.registerTool(tool);
        if (res && typeof (res as Promise<boolean>).catch === 'function') {
          (res as Promise<boolean>).catch((err) => {
            const errStr = String(err);
            if (!errStr.includes('Duplicate tool name') && !errStr.includes('permissions policy') && !errStr.includes('disallowed')) {
              console.warn('WebMCP registerTool notice:', err);
            }
          });
        }
      } catch (e) {
        const errStr = String(e);
        if (!errStr.includes('permissions policy') && !errStr.includes('disallowed')) {
          console.warn('WebMCP tool register notice:', e);
        }
      }
    } else {
      syncDeclarativeDOMForm(tool);
      registeredToolsStore.set(tool.name, tool);
    }
  });

  isToolsRegistered = true;
  return true;
}
