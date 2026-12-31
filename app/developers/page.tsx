'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { 
  Key, 
  Shield, 
  Copy, 
  Check, 
  Plus, 
  RefreshCw, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  Code2, 
  AlertTriangle, 
  Terminal, 
  Lock, 
  CheckCircle2, 
  Globe, 
  LogIn,
  Layers,
  Home,
  Info,
  Server,
  Cpu,
  ArrowRight,
  Play,
  Send,
  Clock,
  Sparkles,
  Accessibility,
  Sliders,
  Download,
  Eye,
  Type,
  Volume2,
  Palette,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { ModalSurface } from '@/components/layout/modal-surface';
import { useConfirmAction } from '@/components/layout/confirm-action';
import { useUiText } from '@/hooks/use-ui-text';
import { getConsoleRequestPath } from '@/lib/developer-console';
import { useAuth } from '@/components/providers/auth-provider';
import { SiteLayout } from '@/components/layout/site-layout';
import { EngelsizForumLogo, EngelsizForumLoginButton } from '@/components/ui/engelsizforum-brand';
import { cn } from '@/lib/utils';
import './developer-workspace.css';

type DeveloperTab='apps'|'docs'|'button'|'widget'|'rest'|'console'|'webmcp';
const developerTabs:DeveloperTab[]=['apps','docs','button','widget','rest','console','webmcp'];
interface OAuthApp {
  client_id: string;
  client_name: string;
  redirect_uris: string[];
  description: string | null;
  logo_url: string | null;
  created_at: string;
  updated_at?: string;
}

export default function DeveloperPortalPage() {
  const tx = useUiText();
  const { user, loading: authLoading, readOnly } = useAuth();
  const { confirmAction, confirmationDialog } = useConfirmAction();
  const [actionBusy, setActionBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState<OAuthApp[]>([]);
  const [activeTab, setActiveTab] = useState<DeveloperTab>('apps');
  const userId=user?.id;
  const userRef=useRef(userId);userRef.current=userId;
  const txRef=useRef(tx);txRef.current=tx;
  const loadSequence=useRef(0);const consoleSequence=useRef(0);
  const [signatureBusy,setSignatureBusy]=useState(false);
  const [signatureError,setSignatureError]=useState(false);
  const widgetLoadPromise=useRef<Promise<any>|null>(null);
  const [selectedDocLang, setSelectedDocLang] = useState<'nextauth' | 'nodejs' | 'python' | 'php'>('nextauth');

  // Erişilebilirlik Widget'ı Generator & Wappalyzer Test State
  const [widgetPosition, setWidgetPosition] = useState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'>('bottom-right');
  const [widgetColor, setWidgetColor] = useState<string>('#185886');
  const [widgetLang, setWidgetLang] = useState<'tr' | 'en'>('tr');
  const [widgetCodeTab, setWidgetCodeTab] = useState<'html' | 'react' | 'wappalyzer' | 'api'>('html');
  const [widgetSignatureCheck, setWidgetSignatureCheck] = useState<{
    checked: boolean;
    hasWindowGlobal: boolean;
    hasMetaTag: boolean;
    hasDomElement: boolean;
    hasScriptEndpoint: boolean;
    version: string;
  }>({
    checked: false,
    hasWindowGlobal: false,
    hasMetaTag: false,
    hasDomElement: false,
    hasScriptEndpoint: false,
    version: '1.0.0',
  });

  const runSignatureCheck=async()=>{
    if(typeof window==='undefined')return;
    setSignatureBusy(true);setSignatureError(false);
    try{
      const response=await fetch('/widget/engelsiz-accessibility.js',{cache:'no-store'});
      const script= response.ok?await response.text():'';
      const runtime=(window as any).EngelsizAccessibility;
      const endpoint=response.ok&&script.includes('EngelsizAccessibility');
      setSignatureError(!endpoint);
      setWidgetSignatureCheck({checked:true,hasWindowGlobal:!!runtime,hasMetaTag:!!document.querySelector('meta[name="engelsiz-accessibility"]'),hasDomElement:!!document.getElementById('engelsiz-accessibility-widget'),hasScriptEndpoint:endpoint,version:runtime?.version||'—'});
    }catch{setSignatureError(true);setWidgetSignatureCheck(prev=>({...prev,checked:true,hasScriptEndpoint:false}));}
    finally{setSignatureBusy(false)}
  };
  const ensureWidget=async()=>{
    if((window as any).EngelsizAccessibility)return (window as any).EngelsizAccessibility;
    if(!widgetLoadPromise.current)widgetLoadPromise.current=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.id='engelsiz-widget-script';script.src='/widget/engelsiz-accessibility.js';script.async=true;
      const timer=setTimeout(()=>{script.remove();reject(new Error('timeout'))},10000);
      script.onload=()=>{clearTimeout(timer);const runtime=(window as any).EngelsizAccessibility;if(runtime)resolve(runtime);else reject(new Error('missing widget'))};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error('widget unavailable'))};document.body.appendChild(script);
    });
    try{return await widgetLoadPromise.current}catch(e){widgetLoadPromise.current=null;throw e;}
  };
  const runWidgetAction=async(action:'open'|'toggleDyslexicFont'|'toggleReadingRuler')=>{
    try{const widget=await ensureWidget();if(typeof widget[action]!=='function')throw new Error();widget[action]();void runSignatureCheck();}
    catch{toast.error(tx('Widget yüklenemedi. Tekrar deneyin.','Could not load the widget. Try again.'))}
  };

  // Logolu Giriş Butonu Generator State
  const [btnTheme, setBtnTheme] = useState<'green' | 'blue' | 'dark' | 'white'>('green');
  const [btnSize, setBtnSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [btnLayout, setBtnLayout] = useState<'split' | 'solid' | 'badge'>('split');
  const [btnAppClientId, setBtnAppClientId] = useState<string>('');
  const [btnCodeType, setBtnCodeType] = useState<'html' | 'react' | 'svg' | 'logo'>('html');

  // Canlı API Test Konsolu State
  const [consoleEndpoint, setConsoleEndpoint] = useState<'balthazard' | 'discussions' | 'userinfo' | 'openid' | 'webmcp'>('balthazard');
  const [consoleMethod, setConsoleMethod] = useState<'GET' | 'POST'>('POST');
  const [consoleUrl, setConsoleUrl] = useState('/api/v1/calculate/balthazard');
  const [consoleBody, setConsoleBody] = useState(JSON.stringify({ rates: [40, 20, 10] }, null, 2));
  const [consoleToken, setConsoleToken] = useState('');
  const [consoleLoading, setConsoleLoading] = useState(false);
  const [consoleResponse, setConsoleResponse] = useState<any>(null);
  const [consoleStatus, setConsoleStatus] = useState<number | null>(null);
  const [consoleLatency, setConsoleLatency] = useState<number | null>(null);
  const [consoleError,setConsoleError]=useState('');

  const handleSelectEndpoint = (ep: 'balthazard' | 'discussions' | 'userinfo' | 'openid' | 'webmcp') => {
    consoleSequence.current++;setConsoleLoading(false);setConsoleError('');
    setConsoleEndpoint(ep);
    setConsoleResponse(null);
    setConsoleStatus(null);
    setConsoleLatency(null);

    if (ep === 'balthazard') {
      setConsoleMethod('POST');
      setConsoleUrl('/api/v1/calculate/balthazard');
      setConsoleBody(JSON.stringify({ rates: [40, 20, 10] }, null, 2));
    } else if (ep === 'discussions') {
      setConsoleMethod('GET');
      setConsoleUrl('/api/discussions?limit=5&page=1');
      setConsoleBody('');
    } else if (ep === 'userinfo') {
      setConsoleMethod('GET');
      setConsoleUrl('/api/oauth/userinfo');
      setConsoleBody('');
    } else if (ep === 'openid') {
      setConsoleMethod('GET');
      setConsoleUrl('/api/well-known/openid-configuration');
      setConsoleBody('');
    } else if (ep === 'webmcp') {
      setConsoleMethod('GET');
      setConsoleUrl('/api/well-known/mcp.json');
      setConsoleBody('');
    }
  };

  const handleExecuteConsoleRequest = async () => {
    if(consoleLoading)return;
    const sequence=++consoleSequence.current;setConsoleError('');setConsoleResponse(null);setConsoleStatus(null);setConsoleLatency(null);
    if(consoleMethod==='POST'){try{const body=JSON.parse(consoleBody);if(!body||typeof body!=='object'||Array.isArray(body))throw Error();}catch{setConsoleError(tx('Geçerli bir JSON nesnesi girin.','Enter a valid JSON object.'));return;}}
    try {
      setConsoleLoading(true);
      setConsoleResponse(null);
      setConsoleStatus(null);
      const startTime = performance.now();

      const headers: Record<string, string> = {};
      if (consoleMethod === 'POST') {
        headers['Content-Type'] = 'application/json';
      }
      if (consoleToken.trim()) {
        headers['Authorization'] = `Bearer ${consoleToken.trim()}`;
      }

      const requestPath = getConsoleRequestPath(consoleUrl, consoleMethod, window.location.origin);
      if (!requestPath) {
        setConsoleStatus(400);
        setConsoleResponse({ error: tx('Yalnızca desteklenen aynı kaynaklı API uç noktaları kullanılabilir.','Only supported same-origin API endpoints are allowed.') });
        return;
      }
      const res = await fetch(requestPath, {
        redirect: 'error',
        method: consoleMethod,
        headers,
        body: consoleMethod === 'POST' && consoleBody.trim() ? consoleBody.trim() : undefined,
      });

      if(sequence!==consoleSequence.current)return;
      const endTime = performance.now();
      setConsoleLatency(Math.round(endTime - startTime));
      setConsoleStatus(res.status);

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if(sequence===consoleSequence.current)setConsoleResponse(data);
      } else {
        const text = await res.text();
        if(sequence===consoleSequence.current)setConsoleResponse(text);
      }
    } catch (err: any) {
      if(sequence===consoleSequence.current){setConsoleStatus(null);setConsoleError(tx('İstek tamamlanamadı. Bağlantıyı kontrol edin.','Request did not complete. Check your connection.'));}
    } finally {
      if(sequence===consoleSequence.current)setConsoleLoading(false);
    }
  };

  // Modal durumları
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<OAuthApp | null>(null);
  const [secretModalData, setSecretModalData] = useState<{ clientId: string; clientSecret: string; appName: string } | null>(null);

  // Form durumları
  const [formName, setFormName] = useState('');
  const [formRedirectUris, setFormRedirectUris] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formLogoUrl, setFormLogoUrl] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<{ message: string; details?: string; hint?: string } | null>(null);

  // Kopyalama geri bildirimi
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = async (text: string, keyId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(keyId);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);toast.error(tx('Panoya erişilemedi. Metni elle kopyalayabilirsiniz.','Clipboard access failed. You can copy the text manually.'));
    }
  };

  // Uygulama verilerini yükle
  const loadData = useCallback(async () => {
    if (!userId) return;
    const generation=++loadSequence.current;
    try {
      setLoading(true);
      setLoadError(null);
      
      const res = await fetch('/api/developer/apps');
      const data = await res.json().catch(() => ({}));
      if(generation!==loadSequence.current||userRef.current!==userId)return;
      if (res.ok&&Array.isArray(data.apps)) {
        const loadedApps = data.apps;
        setApps(loadedApps);
        if (loadedApps.length > 0) {
          setBtnAppClientId(prev=>loadedApps.some((app:OAuthApp)=>app.client_id===prev)?prev:loadedApps[0].client_id);
        }
        setLoadError(null);
      } else {
        setLoadError({
          message: txRef.current('Uygulamalar yüklenemedi.','Could not load applications.'),
          details: data.details,
          hint: data.hint,
        });
      }
    } catch (err: any) {
      if(generation===loadSequence.current&&userRef.current===userId)setLoadError({message:txRef.current('Sunucuya bağlanılamadı.','Could not connect to the server.')});
    } finally {
      if(generation===loadSequence.current&&userRef.current===userId)setLoading(false);
    }
  }, [userId]);

  useEffect(()=>{
    loadSequence.current++;consoleSequence.current++;setApps([]);setBtnAppClientId('');setSecretModalData(null);setIsCreateModalOpen(false);setIsEditModalOpen(false);setEditingApp(null);setConsoleToken('');setConsoleResponse(null);setConsoleLoading(false);
    if(authLoading)setLoading(true);else if(userId)void loadData();else setLoading(false);
    return()=>{loadSequence.current++};
  },[userId,authLoading,loadData]);

  // Yeni Uygulama Oluşturma
  const handleCreateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || readOnly || formSubmitting) return;
    setFormError(null);
    setFormSubmitting(true);

    try {
      const res = await fetch('/api/developer/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_name: formName,
          redirect_uris: formRedirectUris,
          description: formDescription,
          logo_url: formLogoUrl,
        }),
      });

      const data = await res.json();
      if(userRef.current!==userId)return;
      if (!res.ok) {
        setFormError(tx('Uygulama oluşturulamadı.','Could not create application.'));
        return;
      }

      // Başarılı: Secret Modalini Aç (Sadece bir kez gösterilir!)
      setSecretModalData({
        clientId: data.app.client_id,
        clientSecret: data.plain_client_secret,
        appName: data.app.client_name,
      });

      setIsCreateModalOpen(false);
      setFormName('');
      setFormRedirectUris('');
      setFormDescription('');
      setFormLogoUrl('');
      await loadData();
    } catch (err: any) {
      setFormError(tx('Bağlantı hatası oluştu.','Connection failed.'));
    } finally {
      setFormSubmitting(false);
    }
  };

  // Uygulama Güncelleme
  const handleUpdateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !editingApp || readOnly || formSubmitting) return;
    setFormError(null);
    setFormSubmitting(true);

    try {
      const res = await fetch(`/api/developer/apps/${editingApp.client_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_name: formName,
          redirect_uris: formRedirectUris,
          description: formDescription,
          logo_url: formLogoUrl,
        }),
      });

      const data = await res.json();
      if(userRef.current!==userId)return;
      if (!res.ok) {
        setFormError(tx('Uygulama güncellenemedi.','Could not update application.'));
        return;
      }

      setIsEditModalOpen(false);
      setEditingApp(null);
      await loadData();
    } catch (err: any) {
      setFormError(tx('Bağlantı hatası oluştu.','Connection failed.'));
    } finally {
      setFormSubmitting(false);
    }
  };

  // Rotate and delete are deliberate, localized actions. Preview views never write.
  const handleRotateSecret = async (app: OAuthApp) => {
    if (!userId || readOnly || actionBusy) return;
    if (!await confirmAction({
      title: tx("Gizli anahtarı yenile", "Rotate client secret"),
      description: tx(`“${app.client_name}” için eski anahtar anında geçersiz olacak. Yeni anahtar yalnızca bir kez gösterilir.`, `The current secret for “${app.client_name}” will stop working immediately. The new secret is shown only once.`),
      actionLabel: tx("Anahtarı yenile", "Rotate secret"), destructive: true,
    })) return;
    if(userRef.current!==userId)return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/developer/apps/${app.client_id}/rotate-secret`, { method: 'POST' });
      const data = await res.json();
      if(userRef.current!==userId)return;
      if (!res.ok) { toast.error(tx('Anahtar yenilenemedi.', 'Could not rotate the secret.')); return; }
      setSecretModalData({ clientId: app.client_id, clientSecret: data.plain_client_secret, appName: app.client_name });
    } catch { toast.error(tx('Bağlantı hatası. Yeniden deneyin.', 'Connection failed. Try again.')); }
    finally { setActionBusy(false); }
  };

  const handleDeleteApp = async (app: OAuthApp) => {
    if (!userId || readOnly || actionBusy) return;
    if (!await confirmAction({
      title: tx("Uygulamayı sil", "Delete application"),
      description: tx(`“${app.client_name}” silinecek ve uygulamanın OAuth oturumları iptal edilecek. Bu işlem geri alınamaz.`, `“${app.client_name}” will be deleted and its OAuth sessions revoked. This cannot be undone.`),
      actionLabel: tx("Uygulamayı sil", "Delete application"), destructive: true,
    })) return;
    if(userRef.current!==userId)return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/developer/apps/${app.client_id}`, { method: 'DELETE' });
      if(userRef.current!==userId)return;
      if (res.ok) { toast.success(tx('Uygulama silindi.', 'Application deleted.')); await loadData(); }
      else toast.error(tx('Uygulama silinemedi.', 'Could not delete the application.'));
    } catch { toast.error(tx('Bağlantı hatası. Yeniden deneyin.', 'Connection failed. Try again.')); }
    finally { setActionBusy(false); }
  };

  const openEditModal = (app: OAuthApp) => {
    setEditingApp(app);
    setFormName(app.client_name);
    setFormRedirectUris(app.redirect_uris.join('\n'));
    setFormDescription(app.description || '');
    setFormLogoUrl(app.logo_url || '');
    setFormError(null);
    setIsEditModalOpen(true);
  };

  const getSampleAuthUrl = (app: OAuthApp) => {
    const firstRedirect = app.redirect_uris[0] || 'http://localhost:3000/api/auth/callback/engelsizforum';
    return `/api/oauth/authorize?client_id=${encodeURIComponent(app.client_id)}&redirect_uri=${encodeURIComponent(firstRedirect)}&response_type=code&scope=read&state=ef_test_${Math.floor(Math.random() * 10000)}`;
  };

  return (
    <SiteLayout showQuickLinks={false}>
      <div className="ef-workspace ef-developer-portal w-full max-w-7xl mx-auto py-3 space-y-5 min-w-0">
        {/* Breadcrumb Navigation */}
        <nav className="bg-surface-raised/50 border border-line px-5 py-3 flex flex-wrap items-center gap-3 text-xs text-fg-4 rounded-lg backdrop-blur-sm" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 font-bold transition-colors flex items-center gap-1.5">
            <Home size={14} />
            <span>{tx("Ana Sayfa","Home")}</span>
          </Link>
          <span className="text-slate-700">/</span>
          <span aria-current="page" className="font-semibold text-fg">{tx("Geliştirici Portalı","Developer centre")}</span>
        </nav>

        <header className="ef-dev-heading">
          <div><p className="ef-eyebrow"><Code2 size={18} aria-hidden="true"/>{tx('Geliştirici merkezi','Developer centre')}</p>
            <h1>{tx('Uygulamalar ve entegrasyonlar','Applications and integrations')}</h1>
            <p>{tx('OAuth, REST API, giriş butonu, erişilebilirlik widget’ı ve WebMCP araçları.','OAuth, REST API, sign-in button, accessibility widget and WebMCP tools.')}</p>
            {readOnly&&<p className="ef-dev-notice">{tx('Önizleme: uygulama ve anahtar değişiklikleri kaydedilmez.','Preview: application and secret changes are disabled.')}</p>}
          </div>
            {user ? (
              <button
                onClick={() => {
                  setFormName('');
                  setFormRedirectUris('http://localhost:3000/api/auth/callback/engelsizforum');
                  setFormDescription('');
                  setFormLogoUrl('');
                  setFormError(null);
                  setIsCreateModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 shadow-sm min-h-[44px]"
              >
                <Plus size={16} />
                <span>{tx("Yeni Uygulama Kaydet","Register app")}</span>
              </button>
            ) : (
              <Link
                href="/login?redirect=/developers"
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 shadow-sm min-h-[44px]"
              >
                <LogIn size={16} />
                <span>{tx("Giriş Yaparak Başla","Sign in to get started")}</span>
              </Link>
            )}
        </header>

        {/* Tabs Navigation */}
        <nav className="ef-dev-tabs" role="tablist" aria-label={tx("Geliştirici bölümleri","Developer sections")}>
          {[
            { id: 'apps', label: tx("Uygulamalarım","My applications"), icon: Layers },
            { id: 'docs', label: tx("OAuth 2.0 Rehberi","OAuth 2.0 guide"), icon: Terminal },
            { id: 'button', label: tx("Giriş Butonu","Sign-in button"), icon: LogIn },
            { id: 'widget', label: tx("Widget","Widget"), icon: Accessibility },
            { id: 'rest', label: tx("REST API","REST API"), icon: Server },
            { id: 'console', label: tx("API Konsolu","API console"), icon: Play },
            { id: 'webmcp', label: tx("WebMCP","WebMCP"), icon: Cpu },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={'dev-tab-'+tab.id}
                aria-controls={'dev-panel-'+tab.id}
                tabIndex={activeTab===tab.id?0:-1}
                aria-selected={activeTab === tab.id}
                onClick={()=>setActiveTab(tab.id as DeveloperTab)}
                onKeyDown={e=>{
                  const idx=developerTabs.indexOf(tab.id as DeveloperTab);const next=e.key==='ArrowRight'?(idx+1)%developerTabs.length:e.key==='ArrowLeft'?(idx+developerTabs.length-1)%developerTabs.length:e.key==='Home'?0:e.key==='End'?developerTabs.length-1:-1;
                  if(next>=0){e.preventDefault();const id=developerTabs[next];setActiveTab(id);requestAnimationFrame(()=>document.getElementById('dev-tab-'+id)?.focus())}
                }}
                className={cn(
                  "px-4 py-2 text-xs font-bold rounded-md transition-all cursor-pointer flex items-center gap-2 min-h-[40px] whitespace-nowrap border",
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                    : 'text-fg-4 hover:text-fg bg-surface-hover border-line hover:border-slate-600'
                )}
              >
                <Icon size={14} />
                <span>{tab.label} {tab.id === 'apps' && apps.length > 0 ? `(${apps.length})` : ''}</span>
              </button>
            );
          })}
        </nav>

        {developerTabs.filter(tab=>tab!==activeTab).map(tab=><div key={tab} hidden role="tabpanel" id={'dev-panel-'+tab} aria-labelledby={'dev-tab-'+tab}/>)}
        {/* TAB 1: APPS LIST */}
        {activeTab === 'apps' && (
          <div role="tabpanel" id="dev-panel-apps" aria-labelledby="dev-tab-apps" tabIndex={0} className="space-y-4">
            {!user ? (
              <div className="border border-line rounded-md overflow-hidden bg-surface-raised">
                <div className="bg-surface-hover border-b border-line text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center gap-2">
                  <Lock size={13} className="text-amber-400 light:text-amber-800" />
                  <span>{tx("Geliştirici Girişi Gerekiyor","Developer sign-in required")}</span>
                </div>
                <div className="p-8 text-center space-y-3">
                  <p className="text-xs sm:text-sm text-fg-3 max-w-md mx-auto leading-relaxed">
                    {tx("Kendi OAuth 2.0 istemci uygulamanızı (Client ID & Secret) oluşturmak ve API anahtarlarınızı yönetmek için foruma giriş yapın.","Sign in to create OAuth 2.0 client credentials and manage your API applications.")}
                  </p>
                  <Link
                    href="/login?redirect=/developers"
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-xs font-bold transition-colors shadow-xs"
                  >
                    <LogIn size={13} />
                    <span>{tx("Giriş Yap / Üye Ol","Sign in / Register")}</span>
                  </Link>
                </div>
              </div>
            ) : loading ? (
              <div className="border border-line rounded-md p-8 text-center text-xs text-fg-4 bg-surface-raised">
                {tx("Uygulama listesi yükleniyor...","Loading applications…")}
              </div>
            ) : loadError ? (
              <div className="border border-amber-500/30 rounded-md overflow-hidden bg-surface-raised shadow-xs">
                <div className="bg-amber-950/40 light:bg-amber-50/40 border-b border-amber-800/40 text-amber-200 light:text-amber-800 font-bold text-xs uppercase py-2.5 px-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={14} className="text-amber-400 light:text-amber-800" />
                    <span>{tx("Veritabanı / Şema Uyarısı","Database / schema warning")}</span>
                  </div>
                  <button
                    onClick={() => loadData()}
                    className="text-[11px] font-bold text-indigo-400 light:text-indigo-700 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <RefreshCw size={12} />
                    <span>Tekrar Dene</span>
                  </button>
                </div>
                <div className="p-5 space-y-3 text-xs text-fg-3">
                  <div className="font-semibold text-amber-200 light:text-amber-800 flex items-center gap-2">
                    <span>{loadError.message}</span>
                  </div>
                  {loadError.details && (
                    <div className="p-2.5 bg-surface text-amber-300 light:text-amber-800 rounded-md font-mono text-[11px] break-all border border-line">
                      {tx("Hata Detayı:","Error details:")} {loadError.details}
                    </div>
                  )}
                  <p className="text-fg-4 leading-relaxed">
                    {loadError.hint || 'Supabase projenizde `oauth_clients` tablosu eksik veya gerekli izinler tanımlanmamış. Lütfen aşağıdaki güncel SQL şemasını Supabase SQL Editöründe çalıştırarak veritabanınızı güncelleyin.'}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => loadData()}
                      className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 text-xs font-bold shadow-xs cursor-pointer min-h-[36px]"
                    >
                      <RefreshCw size={12} />
                      <span>{tx("Bağlantıyı Yeniden Kontrol Et","Check connection again")}</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('docs');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md bg-surface-hover border border-line hover:bg-line text-fg-2 px-3.5 py-2 text-xs font-semibold cursor-pointer min-h-[36px]"
                    >
                      <Code2 size={12} />
                      <span>{tx("Dokümantasyon & Kurulum","Documentation & setup")}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : apps.length === 0 ? (
              <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-xs">
                <div className="bg-surface-hover border-b border-line text-fg-2 font-bold text-xs uppercase py-2.5 px-4">
                  {tx("Kayıtlı Uygulama Bulunamadı","No registered applications")}
                </div>
                <div className="p-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-md bg-surface-hover text-indigo-400 light:text-indigo-700 border border-line flex items-center justify-center mx-auto">
                    <Key size={24} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-fg">{tx("Henüz Kayıtlı Bir Uygulamanız Yok","You do not have any registered applications yet")}</h3>
                    <p className="text-xs text-fg-4 max-w-md mx-auto">
                      {tx("Kendi web siteniz veya mobil uygulamanız için ilk OAuth 2.0 istemcinizi oluşturun. Client ID ve Secret anında üretilecektir.","Create your first OAuth 2.0 client for your website or mobile app. A client ID and secret will be generated.")}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setFormName('');
                      setFormRedirectUris('http://localhost:3000/api/auth/callback/engelsizforum');
                      setFormDescription('');
                      setFormLogoUrl('');
                      setFormError(null);
                      setIsCreateModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 text-xs font-bold uppercase tracking-wide shadow-xs transition-colors cursor-pointer min-h-[40px]"
                  >
                    <Plus size={14} />
                    <span>{tx("İlk Uygulamanızı Oluşturun","Create your first application")}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-xs">
                <div className="bg-surface-hover border-b border-line text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center justify-between">
                  <span>{tx("Kayıtlı OAuth 2.0 İstemcileri (","Registered OAuth 2.0 clients (")}{apps.length})</span>
                  <span className="text-fg-4 text-[10px] font-normal">{tx("İstemci Kimlikleri ve Yönlendirme Adresleri","Client IDs and callback addresses")}</span>
                </div>

                <div tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-surface-hover/80 border-b border-line text-fg-4 font-bold uppercase text-[10px] tracking-wider">
                        <th className="p-3">{tx("Uygulama Adı","Application name")}</th>
                        <th className="p-3">{tx("Client ID","Client ID")}</th>
                        <th className="p-3">{tx("Yönlendirme URI (Callback)","Redirect URI (callback)")}</th>
                        <th className="p-3">{tx("Kayıt Tarihi","Created")}</th>
                        <th className="p-3 text-right">{tx("İşlemler","Actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {apps.map((app) => (
                        <tr key={app.client_id} className="hover:bg-surface-hover/40 transition-colors">
                          <td className="p-3 align-top font-bold text-fg">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 light:bg-emerald-700 shrink-0" />
                              <span>{app.client_name}</span>
                            </div>
                            {app.description && (
                              <p className="text-[11px] text-fg-4 font-normal mt-0.5 pl-4">
                                {app.description}
                              </p>
                            )}
                          </td>
                          <td className="p-3 align-top font-mono text-[11px] text-fg-3">
                            <div className="flex items-center gap-1.5 bg-surface-hover border border-line px-2 py-1 rounded-md w-fit">
                              <span className="truncate max-w-[160px] text-indigo-300 light:text-indigo-700">{app.client_id}</span>
                              <button
                                onClick={() => copyToClipboard(app.client_id, `cid-${app.client_id}`)}
                                title={tx("Client ID'yi kopyala","Copy client ID")}
                                className="text-fg-4 hover:text-fg cursor-pointer"
                              >
                                {copiedKey === `cid-${app.client_id}` ? (
                                  <Check size={12} className="text-emerald-400 light:text-emerald-700" />
                                ) : (
                                  <Copy size={12} />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="p-3 align-top">
                            <div className="space-y-1">
                              {app.redirect_uris.map((uri, idx) => (
                                <div key={idx} className="font-mono text-[11px] text-fg-4 truncate max-w-xs">
                                  {uri}
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="p-3 align-top text-fg-4 whitespace-nowrap">
                            {new Date(app.created_at).toLocaleDateString('tr-TR')}
                          </td>
                          <td className="p-3 align-top text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <a
                                href={getSampleAuthUrl(app)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={tx("OAuth Giriş Ekranını Test Et","Test OAuth sign-in")}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-hover hover:bg-line text-indigo-300 light:text-indigo-700 border border-line text-[11px] font-bold transition-colors"
                              >
                                <ExternalLink size={11} />
                                <span>{tx("Test et","Test")}</span>
                              </a>
                              <button
                                onClick={() => openEditModal(app)}
                                title={tx("Uygulamayı Düzenle","Edit application")}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-hover hover:bg-line text-fg-2 border border-line text-[11px] font-bold cursor-pointer transition-colors"
                              >
                                <Edit3 size={11} />
                                <span>{tx("Düzenle","Edit")}</span>
                              </button>
                              <button
                                onClick={() => handleRotateSecret(app)} disabled={readOnly || actionBusy}
                                title={tx("Gizli anahtarı yenile","Rotate client secret")}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-hover hover:bg-amber-950/40 light:hover:bg-amber-50/40 text-amber-300 light:text-amber-800 border border-amber-800/40 text-[11px] font-bold cursor-pointer transition-colors"
                              >
                                <RefreshCw size={11} />
                                <span>{tx("Anahtarı yenile","Rotate secret")}</span>
                              </button>
                              <button
                                onClick={() => handleDeleteApp(app)} disabled={readOnly || actionBusy}
                                title={tx("Uygulamayı Sil","Delete application")}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-hover hover:bg-rose-950/40 light:hover:bg-rose-50/40 text-rose-300 light:text-rose-700 border border-rose-800/40 text-[11px] font-bold cursor-pointer transition-colors"
                              >
                                <Trash2 size={11} />
                                <span>{tx("Sil","Delete")}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: OAUTH 2.0 INTEGRATION GUIDE */}
        {activeTab === 'docs' && (
          <div role="tabpanel" id="dev-panel-docs" aria-labelledby="dev-tab-docs" tabIndex={0} className="space-y-4">
            {/* Quick Action: Logolu Giriş Butonu Banner */}
            <div className="p-4 bg-indigo-950/40 light:bg-indigo-50/40 border border-indigo-800/40 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-indigo-600 flex items-center justify-center text-white shrink-0 font-bold shadow-2xs">
                  <LogIn size={15} />
                </div>
                <div>
                  <div className="font-bold text-fg">{tx("Resmi “EngelsizForum ile Giriş Yap” Butonunu Kullanın","Use the official Sign in with EngelsizForum button")}</div>
                  <div className="text-fg-3 text-[11px]">{tx("Standart resmi kurumsal logomuz ile hazır buton kodunu hemen kopyalayabilirsiniz.","Copy a ready-made button with our official logo.")}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('button')}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-md text-xs whitespace-nowrap cursor-pointer transition-colors shadow-2xs self-start sm:self-auto min-h-[36px]"
              >
                {tx("Logolu Buton Kılavuzu →","Branded button guide →")}
              </button>
            </div>

            {/* Endpoints Table */}
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-sm">
              <div className="bg-surface-hover border-b border-line text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center justify-between">
                <span>{tx("OAuth 2.0 Standart Uç Noktaları (Endpoints)","OAuth 2.0 endpoints")}</span>
                <span className="text-[10px] text-fg-4 font-mono">{tx("RFC 6749 Standardı","RFC 6749 standard")}</span>
              </div>
              <div tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-surface-hover/80 border-b border-line text-fg-4 font-bold uppercase text-[10px]">
                      <th className="p-3">{tx("Protokol Adımı","Protocol step")}</th>
                      <th className="p-3">Metot</th>
                      <th className="p-3">{tx("Uç Nokta (URL)","Endpoint (URL)")}</th>
                      <th className="p-3">{tx("Açıklama","Description")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    <tr className="hover:bg-surface-hover/30 transition-colors">
                      <td className="p-3 font-bold text-fg">{tx("Yetkilendirme (Authorize)","Authorization")}</td>
                      <td className="p-3 font-mono text-emerald-400 light:text-emerald-700 font-bold">GET</td>
                      <td className="p-3 font-mono text-indigo-300 light:text-indigo-700 select-all">https://engelsizforum.com/api/oauth/authorize</td>
                      <td className="p-3 text-fg-3">{tx("Kullanıcının izin onayını verdiği web consent sayfası.","The web consent page where the user grants permission.")}</td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30 transition-colors">
                      <td className="p-3 font-bold text-fg">{tx("Erişim Jetonu (Token)","Access token")}</td>
                      <td className="p-3 font-mono text-indigo-400 light:text-indigo-700 font-bold">POST</td>
                      <td className="p-3 font-mono text-indigo-300 light:text-indigo-700 select-all">https://engelsizforum.com/api/oauth/token</td>
                      <td className="p-3 text-fg-3">{tx("Yetkilendirme kodu (code) ile Bearer Access Token takası.","Exchange an authorization code for a bearer access token.")}</td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30 transition-colors">
                      <td className="p-3 font-bold text-fg">{tx("Kullanıcı Bilgileri (Userinfo)","User information")}</td>
                      <td className="p-3 font-mono text-emerald-400 light:text-emerald-700 font-bold">GET</td>
                      <td className="p-3 font-mono text-indigo-300 light:text-indigo-700 select-all">https://engelsizforum.com/api/oauth/userinfo</td>
                      <td className="p-3 text-fg-3">{tx("Bearer token ile kullanıcının ID, isim, e-posta ve rollerini alma.","Retrieve authorized user information using a bearer token.")}</td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30 transition-colors">
                      <td className="p-3 font-bold text-fg">{tx("Jeton İptali (Revoke)","Token revocation")}</td>
                      <td className="p-3 font-mono text-indigo-400 light:text-indigo-700 font-bold">POST</td>
                      <td className="p-3 font-mono text-indigo-300 light:text-indigo-700 select-all">—</td>
                      <td className="p-3 text-fg-3">{tx("Bu sürümde ayrı bir token iptal uç noktası yayınlanmamaktadır.","A separate revocation endpoint is not currently published.")}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Code Examples */}
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-sm">
              <div className="bg-surface-hover text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center justify-between border-b border-line">
                <span>{tx("Entegrasyon Kod Örnekleri","Integration code examples")}</span>
                <div className="flex items-center gap-1 text-[11px]">
                  {(['nextauth', 'nodejs', 'python', 'php'] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setSelectedDocLang(lang)}
                      className={`px-2.5 py-1 rounded-md font-bold uppercase cursor-pointer transition-colors ${
                        selectedDocLang === lang
                          ? 'bg-indigo-600 text-white'
                          : 'text-fg-3 hover:bg-surface-hover'
                      }`}
                    >
                      {lang === 'nextauth' ? 'NextAuth.js' : lang}
                    </button>
                  ))}
                </div>
              </div>

              <div tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="p-4 bg-surface text-fg-1 font-mono text-xs overflow-x-auto relative border border-line">
                <button
                  onClick={() => {
                    const codeSnippets: Record<string, string> = {
                      nextauth: `// NextAuth.js (Auth.js v5) Özel Sağlayıcı Yapılandırması
export const authOptions = {
  providers: [
    {
      id: "engelsizforum",
      name: "EngelsizForum",
      type: "oauth",
      authorization: {
        url: "https://engelsizforum.com/api/oauth/authorize",
        params: { scope: "read" },
      },
      token: "https://engelsizforum.com/api/oauth/token",
      userinfo: "https://engelsizforum.com/api/oauth/userinfo",
      clientId: process.env.ENGELSIZFORUM_CLIENT_ID,
      clientSecret: process.env.ENGELSIZFORUM_CLIENT_SECRET,
      profile(profile) {
        return {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          image: profile.avatar_url,
        };
      },
    },
  ],
};`,
                      nodejs: `// Node.js / Express ile Token Takası
const response = await fetch("https://engelsizforum.com/api/oauth/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "authorization_code",
    client_id: YOUR_CLIENT_ID,
    client_secret: YOUR_CLIENT_SECRET,
    code: authCodeFromQuery,
    redirect_uri: "http://localhost:3000/api/auth/callback/engelsizforum",
  }),
});
const { access_token } = await response.json();`,
                      python: `# Python / FastAPI / Requests ile Kullanıcı Bilgisi Alma
import requests

headers = {"Authorization": f"Bearer {access_token}"}
userinfo = requests.get("https://engelsizforum.com/api/oauth/userinfo", headers=headers).json()
print(f"Hoş geldin, {userinfo['name']}!")`,
                      php: `// PHP cURL ile Jeton Alma
$ch = curl_init("https://engelsizforum.com/api/oauth/token");
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
    'grant_type'    => 'authorization_code',
    'client_id'     => $clientId,
    'client_secret' => $clientSecret,
    'code'          => $_GET['code'],
    'redirect_uri'  => $redirectUri,
]));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$result = json_decode(curl_exec($ch), true);`,
                    };
                    copyToClipboard(codeSnippets[selectedDocLang] || '', 'code-snippet');
                  }}
                  className="absolute top-3 right-3 px-2 py-1 bg-slate-700 hover:bg-slate-600 text-fg rounded-sm text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'code-snippet' ? <Check size={12} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={12} />}
                  <span>{tx("Kopyala","Copy")}</span>
                </button>

                {selectedDocLang === 'nextauth' && (
                  <pre className="leading-relaxed">
{`// NextAuth.js (Auth.js) Özel Sağlayıcı Yapılandırması
export const authOptions = {
  providers: [
    {
      id: "engelsizforum",
      name: "EngelsizForum",
      type: "oauth",
      authorization: {
        url: "https://engelsizforum.com/api/oauth/authorize",
        params: { scope: "read" },
      },
      token: "https://engelsizforum.com/api/oauth/token",
      userinfo: "https://engelsizforum.com/api/oauth/userinfo",
      clientId: process.env.ENGELSIZFORUM_CLIENT_ID,
      clientSecret: process.env.ENGELSIZFORUM_CLIENT_SECRET,
      profile(profile) {
        return {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          image: profile.avatar_url,
        };
      },
    },
  ],
};`}
                  </pre>
                )}

                {selectedDocLang === 'nodejs' && (
                  <pre className="leading-relaxed">
{`// Node.js / Express ile Token Takası
const response = await fetch("https://engelsizforum.com/api/oauth/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "authorization_code",
    client_id: YOUR_CLIENT_ID,
    client_secret: YOUR_CLIENT_SECRET,
    code: authCodeFromQuery,
    redirect_uri: "http://localhost:3000/api/auth/callback/engelsizforum",
  }),
});
const { access_token } = await response.json();`}
                  </pre>
                )}

                {selectedDocLang === 'python' && (
                  <pre className="leading-relaxed">
{`# Python / FastAPI / Requests ile Kullanıcı Bilgisi Alma
import requests

headers = {"Authorization": f"Bearer {access_token}"}
userinfo = requests.get("https://engelsizforum.com/api/oauth/userinfo", headers=headers).json()
print(f"Hoş geldin, {userinfo['name']}!")`}
                  </pre>
                )}

                {selectedDocLang === 'php' && (
                  <pre className="leading-relaxed">
{`// PHP cURL ile Jeton Alma
$ch = curl_init("https://engelsizforum.com/api/oauth/token");
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
    'grant_type'    => 'authorization_code',
    'client_id'     => $clientId,
    'client_secret' => $clientSecret,
    'code'          => $_GET['code'],
    'redirect_uri'  => $redirectUri,
]));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$result = json_decode(curl_exec($ch), true);`}
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: LOGOLU GİRİŞ BUTONU & MARKA KILAVUZU */}
        {activeTab === 'button' && (
          <div role="tabpanel" id="dev-panel-button" aria-labelledby="dev-tab-button" tabIndex={0} className="space-y-5">
            {/* Header Block */}
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-sm">
              <div className="bg-surface-hover text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center justify-between border-b border-line">
                <div className="flex items-center gap-2">
                  <LogIn size={14} className="text-indigo-400 light:text-indigo-700" />
                  <span>{tx("Resmi “EngelsizForum ile Giriş Yap” Logolu Buton Kılavuzu","Official branded sign-in button guide")}</span>
                </div>
                <span className="text-[11px] font-normal text-indigo-300 light:text-indigo-700 bg-indigo-950/40 light:bg-indigo-50/40 px-2.5 py-0.5 rounded-md border border-indigo-800/40">
                  {tx("Marka & UI Standartları","Brand & UI standards")}
                </span>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-surface-hover/50 border border-line rounded-md">
                  <div className="space-y-1 max-w-2xl text-xs sm:text-sm text-fg-3">
                    <div className="font-bold text-fg flex items-center gap-2">
                      <Sparkles size={16} className="text-amber-400 light:text-amber-800 shrink-0" />
                      <span>{tx("Logosuz Düz Butondan → Resmi Kurumsal Logolu Giriş Butonuna Geçiş","From a generic button to the official branded sign-in button")}</span>
                    </div>
                    <p className="text-fg-4 text-xs leading-relaxed">
                      {tx("Kullanıcıların giriş sağlayıcısını tanıması için EngelsizForum markalı butonu kullanın.","Use the EngelsizForum branded button so that users can identify the sign-in provider.")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 p-2.5 bg-surface rounded-md border border-line shadow-2xs">
                    <div className="text-center">
                      <span className="text-[10px] font-bold text-fg-5 uppercase block mb-1">{tx("Önceki (Jenerik)","Previous (generic)")}</span>
                      <div className="bg-slate-800 text-fg-3 px-2.5 py-1 text-[11px] font-semibold rounded-md flex items-center gap-1 opacity-70">
                        <Globe size={11} />
                        <span>{tx("Giriş Yap","Sign in")}</span>
                      </div>
                    </div>
                    <span className="text-fg-6 font-bold">&rarr;</span>
                    <div className="text-center">
                      <span className="text-[10px] font-bold text-indigo-400 light:text-indigo-700 uppercase block mb-1">Yeni (Resmi Logolu)</span>
                      <div className="bg-indigo-600 text-white px-2.5 py-1 text-[11px] font-bold rounded-md flex items-center gap-1.5 shadow-xs">
                        <div className="w-3.5 h-3.5 rounded-sm bg-indigo-900 light:bg-indigo-100 flex items-center justify-center text-[9px] font-black leading-none">
                          E
                        </div>
                        <span>EngelsizForum</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* İnteraktif Buton Yapılandırıcı */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
                  {/* Sol Sütun: Ayarlar */}
                  <div className="lg:col-span-5 space-y-4 bg-surface-hover/40 p-4 border border-line rounded-md">
                    <h3 className="text-xs font-black text-indigo-400 light:text-indigo-700 uppercase tracking-wide border-b border-line pb-2">
                      {tx("1. Buton Tasarımını Özelleştirin","1. Customize your button")}
                    </h3>

                    {/* Tema Seçimi */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-fg-3 block">Tema &amp; Renk Paleti:</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setBtnTheme('green')}
                          className={`p-2 rounded-md border text-left flex items-center gap-2 cursor-pointer transition-all ${
                            btnTheme === 'green'
                              ? 'border-emerald-500 bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-300 light:text-emerald-700 font-bold ring-1 ring-emerald-500'
                              : 'border-line bg-surface-hover text-fg-3 hover:text-fg'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shrink-0"></span>
                          <span className="text-xs">{tx("Yeşil (Canlı)","Green")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBtnTheme('blue')}
                          className={`p-2 rounded-md border text-left flex items-center gap-2 cursor-pointer transition-all ${
                            btnTheme === 'blue'
                              ? 'border-indigo-500 bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-300 light:text-indigo-700 font-bold ring-1 ring-indigo-500'
                              : 'border-line bg-surface-hover text-fg-3 hover:text-fg'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-indigo-500 shrink-0"></span>
                          <span className="text-xs">{tx("İndigo (Resmi)","Indigo (official)")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBtnTheme('dark')}
                          className={`p-2 rounded-md border text-left flex items-center gap-2 cursor-pointer transition-all ${
                            btnTheme === 'dark'
                              ? 'border-slate-500 bg-slate-800 text-fg font-bold ring-1 ring-slate-500'
                              : 'border-line bg-surface-hover text-fg-3 hover:text-fg'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-surface border border-slate-700 shrink-0"></span>
                          <span className="text-xs">Koyu Gece</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBtnTheme('white')}
                          className={`p-2 rounded-md border text-left flex items-center gap-2 cursor-pointer transition-all ${
                            btnTheme === 'white'
                              ? 'border-white bg-white text-slate-950 font-bold ring-1 ring-white'
                              : 'border-line bg-surface-hover text-fg-3 hover:text-fg'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-white shrink-0"></span>
                          <span className="text-xs">{tx("Beyaz Çerçeveli","White outline")}</span>
                        </button>
                      </div>
                    </div>

                    {/* Boyut Seçimi */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-fg-3 block">Buton Boyutu:</label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['sm', 'md', 'lg'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setBtnSize(sz)}
                            className={`py-2 px-2 rounded-md border text-center text-xs cursor-pointer transition-all ${
                              btnSize === sz
                                ? 'border-indigo-500 bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-300 light:text-indigo-700 font-bold ring-1 ring-indigo-500'
                                : 'border-line bg-surface-hover text-fg-3 hover:text-fg'
                            }`}
                          >
                            {sz === 'sm' ? 'Küçük (36px)' : sz === 'md' ? 'Standart (44px)' : 'Büyük (52px)'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Logo Düzeni */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-fg-3 block">{tx("Logo Düzeni:","Logo layout:")}</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setBtnLayout('split')}
                          className={`p-2 rounded-md border text-left text-xs cursor-pointer transition-all ${
                            btnLayout === 'split'
                              ? 'border-indigo-500 bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-300 light:text-indigo-700 font-bold ring-1 ring-indigo-500'
                              : 'border-line bg-surface-hover text-fg-3 hover:text-fg'
                          }`}
                        >
                          <span className="block font-bold">Logo Rozeti + Metin</span>
                          <span className="text-[10px] text-fg-4 font-normal">Kompakt kurumsal rozet</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBtnLayout('badge')}
                          className={`p-2 rounded-md border text-left text-xs cursor-pointer transition-all ${
                            btnLayout === 'badge'
                              ? 'border-indigo-500 bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-300 light:text-indigo-700 font-bold ring-1 ring-indigo-500'
                              : 'border-line bg-surface-hover text-fg-3 hover:text-fg'
                          }`}
                        >
                          <span className="block font-bold">Tam Wordmark Logo</span>
                          <span className="text-[10px] text-fg-4 font-normal">Tam kurumsal logo</span>
                        </button>
                      </div>
                    </div>

                    {/* Kayıtlı Uygulama Seçimi */}
                    <div className="space-y-1.5">
                      <label htmlFor="dev-button-client" className="text-xs font-bold text-fg-3 block">{tx("Yetkilendirilecek Uygulamanız:","Your application:")}</label>
                      {apps.length > 0 ? (
                        <select
                          id="dev-button-client" value={btnAppClientId}
                          onChange={(e) => setBtnAppClientId(e.target.value)}
                          className="w-full text-xs p-2 bg-surface-hover border border-line rounded-md text-fg focus:outline-none focus:border-indigo-500"
                        >
                          {apps.map((app) => (
                            <option key={app.client_id} value={app.client_id}>
                              {app.client_name} ({app.client_id.substring(0, 16)}...)
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          id="dev-button-client" value={btnAppClientId || 'YOUR_CLIENT_ID'}
                          onChange={(e) => setBtnAppClientId(e.target.value)}
                          placeholder="client_id giriniz"
                          className="w-full text-xs p-2 bg-surface-hover border border-line rounded-md font-mono text-fg placeholder:text-fg-5 focus:outline-none focus:border-indigo-500"
                        />
                      )}
                    </div>
                  </div>

                  {/* Sağ Sütun: Canlı Önizleme & Kod Kopyalama */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Canlı Önizleme Kartı */}
                    <div className="p-6 bg-surface border border-line rounded-md flex flex-col items-center justify-center gap-4 text-center">
                      <span className="text-[11px] font-bold text-fg-4 uppercase tracking-wider">
                        {tx("Canlı Buton Önizlemesi","Live button preview")}
                      </span>

                      <div className="p-4 flex items-center justify-center">
                        <EngelsizForumLoginButton
                          theme={btnTheme}
                          size={btnSize}
                          layout={btnLayout}
                          clientId={btnAppClientId || 'YOUR_CLIENT_ID'}
                          label={tx("ile Giriş Yap","Sign in")}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <a
                          href={`/oauth/authorize?client_id=${encodeURIComponent(btnAppClientId || 'YOUR_CLIENT_ID')}&redirect_uri=http://localhost:3000/api/auth/callback/engelsizforum&response_type=code&scope=read&state=preview_test`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 hover:underline font-bold"
                        >
                          <ExternalLink size={13} />
                          <span>{tx("Onay Ekranını Test Et (Canlı Logo Önizleme)","Test the consent screen")}</span>
                        </a>
                      </div>
                    </div>

                    {/* Kod Kopyalama Sekmeleri */}
                    <div className="border border-line rounded-md overflow-hidden bg-surface-raised">
                      <div className="bg-surface-hover text-fg p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs border-b border-line">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setBtnCodeType('html')}
                            className={`px-2.5 py-1.5 rounded-md font-bold uppercase text-[11px] cursor-pointer transition-colors ${
                              btnCodeType === 'html' ? 'bg-indigo-600 text-white' : 'text-fg-3 hover:bg-surface-raised'
                            }`}
                          >
                            HTML &amp; CSS
                          </button>
                          <button
                            onClick={() => setBtnCodeType('react')}
                            className={`px-2.5 py-1.5 rounded-md font-bold uppercase text-[11px] cursor-pointer transition-colors ${
                              btnCodeType === 'react' ? 'bg-indigo-600 text-white' : 'text-fg-3 hover:bg-surface-raised'
                            }`}
                          >
                            React / Next.js
                          </button>
                          <button
                            onClick={() => setBtnCodeType('svg')}
                            className={`px-2.5 py-1.5 rounded-md font-bold uppercase text-[11px] cursor-pointer transition-colors ${
                              btnCodeType === 'svg' ? 'bg-indigo-600 text-white' : 'text-fg-3 hover:bg-surface-raised'
                            }`}
                          >
                            {tx("Doğrudan İmaj (SVG Link)","Direct image (SVG link)")}
                          </button>
                          <button
                            onClick={() => setBtnCodeType('logo')}
                            className={`px-2.5 py-1.5 rounded-md font-bold uppercase text-[11px] cursor-pointer transition-colors ${
                              btnCodeType === 'logo' ? 'bg-indigo-600 text-white' : 'text-fg-3 hover:bg-surface-raised'
                            }`}
                          >
                            Resmi Logo (Image 2 SVG)
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            let snippet = '';
                            const curClientId = btnAppClientId || 'YOUR_CLIENT_ID';
                            const bgColor = btnTheme === 'green' ? '#007a52' : btnTheme === 'blue' ? '#185886' : btnTheme === 'dark' ? '#0f172a' : '#ffffff';
                            const textColor = btnTheme === 'white' ? '#0f172a' : '#ffffff';
                            const borderColor = btnTheme === 'green' ? '#006644' : btnTheme === 'blue' ? '#12466b' : btnTheme === 'dark' ? '#1e293b' : '#cbd5e1';

                            if (btnCodeType === 'html') {
                              snippet = `<!-- EngelsizForum ile Giriş Yap - Logolu Resmi Buton -->
<a href="https://engelsizforum.com/api/oauth/authorize?client_id=${curClientId}&redirect_uri=YOUR_REDIRECT_URI&response_type=code&scope=read&state=xyz"
   style="display:inline-flex;align-items:center;gap:10px;background:${bgColor};color:${textColor};padding:10px 16px;border-radius:4px;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;font-weight:700;border:1px solid ${borderColor};box-shadow:0 1px 2px rgba(0,0,0,0.06);transition:opacity 0.15s ease;"
   onmouseover="this.style.opacity='0.92'"
   onmouseout="this.style.opacity='1'">
  <!-- EngelsizForum Resmi Logo Rozeti -->
  <span style="display:inline-flex;align-items:center;justify-content:center;background:#185886;width:28px;height:28px;border-radius:3px;border:1px solid rgba(255,255,255,0.25);">
    <svg viewBox="0 0 32 32" width="20" height="20" fill="none">
      <path d="M6 8h14v3.5H10v3.5h7v3.5h-7V23h10V26H6V8z" fill="#FFFFFF"/>
      <circle cx="24" cy="9.5" r="2.5" fill="#38BDF8"/>
      <path d="M21 14h6v3h-3.5v9H21V14z" fill="#7DD3FC"/>
    </svg>
  </span>
  <span>EngelsizForum <span style="font-weight:400;opacity:0.9;">ile Giriş Yap</span></span>
</a>`;
                            } else if (btnCodeType === 'react') {
                              snippet = `// React / Next.js Bileşeni
import React from 'react';

export function LoginWithEngelsizForum() {
  const authUrl = "https://engelsizforum.com/api/oauth/authorize?client_id=${curClientId}&redirect_uri=" + 
    encodeURIComponent(window.location.origin + "/api/auth/callback/engelsizforum") + 
    "&response_type=code&scope=read&state=ef_state";

  return (
    <a
      href={authUrl}
      className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded bg-[${bgColor}] hover:opacity-90 text-[${textColor}] font-bold text-sm border border-[${borderColor}] shadow-xs transition-all select-none"
    >
      <div className="w-7 h-7 rounded bg-[#185886] flex items-center justify-center border border-white/20">
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
          <path d="M6 8h14v3.5H10v3.5h7v3.5h-7V23h10V26H6V8z" fill="#FFFFFF" />
          <circle cx="24" cy="9.5" r="2.5" fill="#38BDF8" />
          <path d="M21 14h6v3h-3.5v9H21V14z" fill="#7DD3FC" />
        </svg>
      </div>
      <span>EngelsizForum <span className="font-normal opacity-90">ile Giriş Yap</span></span>
    </a>
  );
}`;
                            } else if (btnCodeType === 'svg') {
                              snippet = `<!-- Hosted Dinamik SVG Buton (Tek Satır) -->
<a href="https://engelsizforum.com/api/oauth/authorize?client_id=${curClientId}&redirect_uri=YOUR_REDIRECT_URI&response_type=code">
  <img src="https://engelsizforum.com/api/brand/button?theme=${btnTheme}&text=full" alt="EngelsizForum ile Giriş Yap" width="250" height="44" />
</a>`;
                            } else {
                              snippet = `<!-- EngelsizForum Resmi Logosu (Image 2 Vektör) -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 196 36" width="196" height="36">
  <rect width="196" height="36" rx="3" fill="#185886"/>
  <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">
    <text x="12" y="25.5" fill="#FFFFFF" font-size="21" font-weight="900" letter-spacing="-0.3px">ENGELS</text>
    <text x="100.5" y="25.5" fill="#FFFFFF" font-size="21" font-weight="900">I</text>
    <circle cx="104.5" cy="10.5" r="2.5" fill="#38BDF8"/>
    <text x="110.5" y="25.5" fill="#FFFFFF" font-size="21" font-weight="900" letter-spacing="-0.3px">Z</text>
    <text x="126" y="25.5" fill="#7DD3FC" font-size="21" font-weight="300" letter-spacing="0.4px">FORUM</text>
  </g>
</svg>`;
                            }

                            copyToClipboard(snippet, 'btn-snippet');
                          }}
                          className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-fg rounded-xs font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === 'btn-snippet' ? <Check size={12} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={12} />}
                          <span>Kodu Kopyala</span>
                        </button>
                      </div>

                      <div tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="p-3 bg-surface text-fg-2 font-mono text-[11px] overflow-x-auto max-h-[220px]">
                        {btnCodeType === 'html' && (
                          <pre className="leading-relaxed">
{`<!-- EngelsizForum ile Giriş Yap - Logolu Resmi Buton -->
<a href="https://engelsizforum.com/api/oauth/authorize?client_id=${btnAppClientId || 'YOUR_CLIENT_ID'}&redirect_uri=YOUR_REDIRECT_URI&response_type=code&scope=read&state=xyz"
   style="display:inline-flex;align-items:center;gap:10px;background:${btnTheme === 'green' ? '#007a52' : btnTheme === 'blue' ? '#185886' : btnTheme === 'dark' ? '#0f172a' : '#ffffff'};color:${btnTheme === 'white' ? '#0f172a' : '#ffffff'};padding:10px 16px;border-radius:4px;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;font-weight:700;border:1px solid ${btnTheme === 'green' ? '#006644' : btnTheme === 'blue' ? '#12466b' : btnTheme === 'dark' ? '#1e293b' : '#cbd5e1'};box-shadow:0 1px 2px rgba(0,0,0,0.06);"
   onmouseover="this.style.opacity='0.92'"
   onmouseout="this.style.opacity='1'">
  <span style="display:inline-flex;align-items:center;justify-content:center;background:#185886;width:28px;height:28px;border-radius:3px;border:1px solid rgba(255,255,255,0.25);">
    <svg viewBox="0 0 32 32" width="20" height="20" fill="none">
      <path d="M6 8h14v3.5H10v3.5h7v3.5h-7V23h10V26H6V8z" fill="#FFFFFF"/>
      <circle cx="24" cy="9.5" r="2.5" fill="#38BDF8"/>
      <path d="M21 14h6v3h-3.5v9H21V14z" fill="#7DD3FC"/>
    </svg>
  </span>
  <span>EngelsizForum <span style="font-weight:400;opacity:0.9;">ile Giriş Yap</span></span>
</a>`}
                          </pre>
                        )}

                        {btnCodeType === 'react' && (
                          <pre className="leading-relaxed">
{`// React / Next.js Bileşeni
import React from 'react';

export function LoginWithEngelsizForum() {
  const authUrl = "https://engelsizforum.com/api/oauth/authorize?client_id=${btnAppClientId || 'YOUR_CLIENT_ID'}&redirect_uri=" + 
    encodeURIComponent(window.location.origin + "/api/auth/callback/engelsizforum") + 
    "&response_type=code&scope=read&state=ef_state";

  return (
    <a
      href={authUrl}
      className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded bg-[${btnTheme === 'green' ? '#007a52' : btnTheme === 'blue' ? '#185886' : btnTheme === 'dark' ? '#0f172a' : '#ffffff'}] text-[${btnTheme === 'white' ? '#0f172a' : '#ffffff'}] font-bold text-sm shadow-xs transition-all"
    >
      <div className="w-7 h-7 rounded bg-[#185886] flex items-center justify-center border border-white/20">
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
          <path d="M6 8h14v3.5H10v3.5h7v3.5h-7V23h10V26H6V8z" fill="#FFFFFF" />
          <circle cx="24" cy="9.5" r="2.5" fill="#38BDF8" />
          <path d="M21 14h6v3h-3.5v9H21V14z" fill="#7DD3FC" />
        </svg>
      </div>
      <span>EngelsizForum <span className="font-normal opacity-90">ile Giriş Yap</span></span>
    </a>
  );
}`}
                          </pre>
                        )}

                        {btnCodeType === 'svg' && (
                          <pre className="leading-relaxed">
{`<!-- Hosted Dinamik SVG Buton (Tek Satır, Her Yerde Çalışır) -->
<a href="https://engelsizforum.com/api/oauth/authorize?client_id=${btnAppClientId || 'YOUR_CLIENT_ID'}&redirect_uri=YOUR_REDIRECT_URI&response_type=code">
  <img src="https://engelsizforum.com/api/brand/button?theme=${btnTheme}&text=full" alt="EngelsizForum ile Giriş Yap" width="250" height="44" />
</a>`}
                          </pre>
                        )}

                        {btnCodeType === 'logo' && (
                          <pre className="leading-relaxed">
{`<!-- EngelsizForum Resmi Logo Wordmark (2. Görseldeki Orijinal Vektör) -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 196 36" width="196" height="36">
  <rect width="196" height="36" rx="3" fill="#185886"/>
  <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">
    <text x="12" y="25.5" fill="#FFFFFF" font-size="21" font-weight="900" letter-spacing="-0.3px">ENGELS</text>
    <text x="100.5" y="25.5" fill="#FFFFFF" font-size="21" font-weight="900">I</text>
    <circle cx="104.5" cy="10.5" r="2.5" fill="#38BDF8"/>
    <text x="110.5" y="25.5" fill="#FFFFFF" font-size="21" font-weight="900" letter-spacing="-0.3px">Z</text>
    <text x="126" y="25.5" fill="#7DD3FC" font-size="21" font-weight="300" letter-spacing="0.4px">FORUM</text>
  </g>
</svg>`}
                          </pre>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Marka Varlıkları İndirme / CDN Bölümü */}
                <div className="pt-3 border-t border-slate-200">
                  <span className="text-[11px] font-bold text-fg-5 uppercase tracking-wider block mb-2">
                    {tx("Doğrudan İndirilebilir Varlıklar & CDN Linkleri","Downloadable assets & CDN links")}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 bg-surface-raised border border-line rounded-md flex flex-wrap gap-2 items-center justify-between">
                      <div className="flex items-center gap-2">
                        <EngelsizForumLogo size="sm" showBackground={true} />
                        <div>
                          <div className="text-xs font-bold text-fg">{tx("Resmî logo","Official logo")}</div>
                          <div className="text-[10px] text-fg-5">{tx("196x36 SVG Vektör","196×36 SVG vector")}</div>
                        </div>
                      </div>
                      <a
                        href="/brand/engelsizforum-logo.svg"
                        download="engelsizforum-logo.svg"
                        className="ef-secondary"
                      >
                        {tx("İndir","Download")}
                      </a>
                    </div>

                    <div className="p-3 bg-surface-raised border border-line rounded-md flex flex-wrap gap-2 items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-[#007a52] rounded-xs flex items-center justify-center text-white text-[10px] font-bold">
                          SVG
                        </div>
                        <div>
                          <div className="text-xs font-bold text-fg">{tx("Yeşil Logolu Buton","Green branded button")}</div>
                          <div className="text-[10px] text-fg-5">{tx("250x44 SVG Vektör","250×44 SVG vector")}</div>
                        </div>
                      </div>
                      <a
                        href="/brand/btn-login-green.svg"
                        download="btn-login-green.svg"
                        className="ef-secondary"
                      >
                        {tx("İndir","Download")}
                      </a>
                    </div>

                    <div className="p-3 bg-surface-raised border border-line rounded-md flex flex-wrap gap-2 items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-[#185886] rounded-xs flex items-center justify-center text-white text-[10px] font-bold">
                          SVG
                        </div>
                        <div>
                          <div className="text-xs font-bold text-fg">{tx("Lacivert logolu buton","Blue branded button")}</div>
                          <div className="text-[10px] text-fg-5">{tx("260x44 SVG Vektör","260×44 SVG vector")}</div>
                        </div>
                      </div>
                      <a
                        href="/brand/btn-login-blue.svg"
                        download="btn-login-blue.svg"
                        className="ef-secondary"
                      >
                        {tx("İndir","Download")}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: ACCESSIBILITY WIDGET & WAPPALYZER INTEGRATION */}
        {activeTab === 'widget' && (
          <div role="tabpanel" id="dev-panel-widget" aria-labelledby="dev-tab-widget" tabIndex={0} className="space-y-4">
            {/* Header Banner */}
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-sm">
              <div className="bg-surface-hover text-fg font-bold uppercase text-[12px] tracking-wider py-2.5 px-4 flex items-center justify-between border-b border-line">
                <div className="flex items-center gap-2">
                  <Accessibility size={16} className="text-indigo-400 light:text-indigo-700" />
                  <span>{tx("ENGELSİZ ERİŞİLEBİLİRLİK WIDGET'I (EMBED SDK) & WAPPALYZER TESPİTİ","Accessibility widget (embed SDK) & technology detection")}</span>
                </div>
                <span className="text-[11px] font-normal text-indigo-300 light:text-indigo-700 bg-indigo-950/40 light:bg-indigo-50/40 px-2.5 py-0.5 rounded-md border border-indigo-800/40">
                  Accessibility Widget SDK
                </span>
              </div>

              <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm text-fg-3 bg-surface-raised">
                <p className="leading-relaxed">
                  {tx("Her web sitesine tek bir satır kod ile tam donanımlı, yerli ve açık kaynaklı","Integrate the open-source widget into your site with one line of code.")} <strong>{tx("erişilebilirlik araçları","accessibility tools")}</strong> {tx("erişilebilirlik paneli entegre edin. Bu widget harici sitelerde çalışırken","The widget provides an accessibility panel for external websites and")} <strong>Wappalyzer</strong>, <strong>BuiltWith</strong> {tx("ve web tarayıcıları tarafından otomatik olarak tespit edilebilen küresel imzalara sahiptir.","exposes signatures that browser tools can detect.")}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div className="p-2.5 bg-surface-hover border border-line rounded-md">
                    <div className="text-[10px] font-black uppercase text-indigo-400 light:text-indigo-700">{tx("Görme Desteği","Vision support")}</div>
                    <div className="text-xs font-bold text-fg mt-0.5">{tx("Yüksek Kontrast & Büyüteç","High contrast & magnification")}</div>
                  </div>
                  <div className="p-2.5 bg-surface-hover border border-line rounded-md">
                    <div className="text-[10px] font-black uppercase text-emerald-400 light:text-emerald-700">{tx("Nöroçeşitlilik","Neurodiversity")}</div>
                    <div className="text-xs font-bold text-fg mt-0.5">OpenDyslexic &amp; Bionic Okuma</div>
                  </div>
                  <div className="p-2.5 bg-surface-hover border border-line rounded-md">
                    <div className="text-[10px] font-black uppercase text-amber-400 light:text-amber-800">Sesli Rehber</div>
                    <div className="text-xs font-bold text-fg mt-0.5">Ekran Okuyucu (TTS Speech)</div>
                  </div>
                  <div className="p-2.5 bg-surface-hover border border-line rounded-md">
                    <div className="text-[10px] font-black uppercase text-purple-400 light:text-purple-700">Wappalyzer</div>
                    <div className="text-xs font-bold text-fg mt-0.5">{tx("Global İmza & DOM Tespiti","Global signatures & DOM detection")}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Widget Yapılandırıcı & Kod Üreteci */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Sol Sütun: Yapılandırma */}
              <div className="lg:col-span-5 space-y-4">
                <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-sm">
                  <div className="bg-surface-hover border-b border-line text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Sliders size={13} className="text-indigo-400 light:text-indigo-700" />
                      <span>{tx("Widget Ayarlarını Kişiselleştir","Customize the widget")}</span>
                    </div>
                  </div>

                  <div className="p-4 space-y-3.5 text-xs">
                    {/* Pozisyon */}
                    <div className="space-y-1">
                      <label className="block font-bold text-fg-3 uppercase text-[10px]">
                        Buton Ekran Konumu:
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'bottom-right', label: 'Sağ Alt (Varsayılan)' },
                          { id: 'bottom-left', label: 'Sol Alt' },
                          { id: 'top-right', label: 'Sağ Üst' },
                          { id: 'top-left', label: 'Sol Üst' }
                        ].map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => setWidgetPosition(pos.id as any)}
                            className={`p-2.5 rounded-md border text-left font-bold text-xs transition-colors cursor-pointer ${
                              widgetPosition === pos.id
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-surface-hover border-line hover:bg-line text-fg-3'
                            }`}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Ana Tema Rengi */}
                    <div className="space-y-1.5">
                      <label className="block font-bold text-fg-3 uppercase text-[10px]">
                        Tema Rengi:
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { color: '#4F46E5', name: 'İndigo' },
                          { color: '#185886', name: 'Engelsiz Mavisi' },
                          { color: '#00875a', name: 'Zümrüt Yeşili' },
                          { color: '#f2930d', name: 'Turuncu' },
                          { color: '#7c3aed', name: 'Mor' }
                        ].map((t) => (
                          <button
                            key={t.color}
                            type="button"
                            onClick={() => setWidgetColor(t.color)}
                            className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                              widgetColor === t.color ? 'scale-110 border-white shadow-sm' : 'border-transparent hover:scale-105'
                            }`}
                            style={{ backgroundColor: t.color }}
                            title={t.name}
                          >
                            {widgetColor === t.color && <Check size={13} className="text-fg drop-shadow-sm" />}
                          </button>
                        ))}
                        <input
                          type="text"
                          value={widgetColor}
                          onChange={(e) => setWidgetColor(e.target.value)}
                          placeholder="#4F46E5"
                          className="w-24 px-2.5 py-1 text-xs border border-line rounded-md font-mono bg-surface-hover text-fg"
                        />
                      </div>
                    </div>

                    {/* Dil */}
                    <div className="space-y-1">
                      <label className="block font-bold text-fg-4 uppercase text-[10px]">
                        {tx("Arayüz Dili:","Interface language:")}
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setWidgetLang('tr')}
                          className={`p-2 rounded-md border font-bold text-xs text-center cursor-pointer transition-colors ${
                            widgetLang === 'tr'
                              ? 'bg-indigo-600 border-indigo-500 text-white'
                              : 'bg-surface-hover border-line text-fg-3 hover:text-fg'
                          }`}
                        >
                          {tx("Türkçe (tr)","Turkish (tr)")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setWidgetLang('en')}
                          className={`p-2 rounded-md border font-bold text-xs text-center cursor-pointer transition-colors ${
                            widgetLang === 'en'
                              ? 'bg-indigo-600 border-indigo-500 text-white'
                              : 'bg-surface-hover border-line text-fg-3 hover:text-fg'
                          }`}
                        >
                          English (en)
                        </button>
                      </div>
                    </div>

                    {/* Canlı Test Butonları */}
                    <div className="pt-2 border-t border-line space-y-2">
                      <div className="text-[10px] font-bold text-fg-5 uppercase">
                        {tx("Sayfada Canlı Test Et:","Test on this page:")}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={()=>void runWidgetAction('open')}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md font-bold text-xs flex items-center gap-1 cursor-pointer shadow-sm transition-colors"
                        >
                          <Accessibility size={13} />
                          <span>{tx("Widget'ı Aç","Open widget")}</span>
                        </button>

                        <button
                          type="button"
                          onClick={()=>void runWidgetAction('toggleDyslexicFont')}
                          className="px-2.5 py-1.5 bg-surface-hover hover:bg-line text-fg-2 rounded-md font-bold text-xs cursor-pointer border border-line transition-colors"
                        >
                          {tx("Disleksi fontu","Dyslexia font")}
                        </button>

                        <button
                          type="button"
                          onClick={()=>void runWidgetAction('toggleReadingRuler')}
                          className="px-2.5 py-1.5 bg-surface-hover hover:bg-line text-fg-2 rounded-md font-bold text-xs cursor-pointer border border-line transition-colors"
                        >
                          {tx("Okuma cetveli","Reading ruler")}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sağ Sütun: Kod Üretici & Entegrasyon */}
              <div className="lg:col-span-7 space-y-4">
                <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-sm">
                  <div className="bg-surface-hover border-b border-line text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Code2 size={13} className="text-indigo-400 light:text-indigo-700" />
                      <span>{tx("Hazır Entegrasyon Kodları (Kopyala & Yapıştır)","Integration examples (copy & paste)")}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      {(['html', 'react', 'api', 'wappalyzer'] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setWidgetCodeTab(tab)}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                            widgetCodeTab === tab
                              ? 'bg-indigo-600 text-white'
                              : 'bg-surface-hover border border-line text-fg-3 hover:text-fg'
                          }`}
                        >
                          {tab === 'html' && 'HTML / Web'}
                          {tab === 'react' && 'React / Next.js'}
                          {tab === 'api' && 'JS API'}
                          {tab === 'wappalyzer' && 'Wappalyzer JSON'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 space-y-3 text-xs">
                    {/* HTML TAB */}
                    {widgetCodeTab === 'html' && (
                      <div className="space-y-2">
                        <p className="text-fg-3">
                          Sitenizin <code className="bg-surface-hover px-1.5 py-0.5 rounded text-indigo-300 light:text-indigo-700 font-mono">&lt;body&gt;</code> {tx("kapanış etiketinden hemen önce aşağıdaki tek satır scripti eklemeniz yeterlidir:","add this script immediately before the closing tag:")}
                        </p>
                        <div className="relative">
                          <pre tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="bg-surface text-indigo-200 light:text-indigo-800 p-3.5 rounded-md font-mono text-[11px] leading-relaxed overflow-x-auto select-all border border-line">
{`<!-- EngelsizForum Erişilebilirlik Widget'ı -->
<script
  src="https://engelsizforum.com/widget/engelsiz-accessibility.js"
  data-position="${widgetPosition}"
  data-color="${widgetColor}"
  data-lang="${widgetLang}"
  async
  defer>
</script>`}
                          </pre>
                          <button
                            onClick={() => copyToClipboard(`<!-- EngelsizForum Erişilebilirlik Widget'ı -->\n<script\n  src="https://engelsizforum.com/widget/engelsiz-accessibility.js"\n  data-position="${widgetPosition}"\n  data-color="${widgetColor}"\n  data-lang="${widgetLang}"\n  async\n  defer>\n</script>`, 'html-widget')}
                            className="absolute top-2 right-2 px-2.5 py-1 bg-surface-hover hover:bg-line text-fg rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors border border-line"
                          >
                            {copiedKey === 'html-widget' ? <Check size={11} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={11} />}
                            <span>{tx("Kopyala","Copy")}</span>
                          </button>
                        </div>
                        <div className="p-3 bg-indigo-950/40 light:bg-indigo-50/40 border border-indigo-800/40 text-fg-3 rounded-md text-[11px] flex items-center gap-2">
                          <Info size={14} className="shrink-0 text-indigo-400 light:text-indigo-700" />
                          <span>{tx("Uyumluluk tema ve gömülü içeriğe göre değişebilir. Widget’ı sitenizde test edin. Kod örneği dış kütüphane gerektirmez.","Compatibility varies by theme and embedded content. Test the widget on your site. No external libraries are required by the snippet.")}</span>
                        </div>
                      </div>
                    )}

                    {/* REACT / NEXT.JS TAB */}
                    {widgetCodeTab === 'react' && (
                      <div className="space-y-2">
                        <p className="text-fg-3">
                          {tx("Next.js App Router veya React uygulamalarında","In Next.js App Router or React applications,")} <code className="bg-surface-hover px-1.5 py-0.5 rounded text-indigo-300 light:text-indigo-700 font-mono">app/layout.tsx</code> {tx("dosyanıza ekleyin:","add it to your file:")}
                        </p>
                        <div className="relative">
                          <pre tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="bg-surface text-indigo-200 light:text-indigo-800 p-3.5 rounded-md font-mono text-[11px] leading-relaxed overflow-x-auto select-all border border-line">
{`import Script from 'next/script';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="${widgetLang}">
      <body>
        {children}
        <Script
          src="https://engelsizforum.com/widget/engelsiz-accessibility.js"
          data-position="${widgetPosition}"
          data-color="${widgetColor}"
          data-lang="${widgetLang}"
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}`}
                          </pre>
                          <button
                            onClick={() => copyToClipboard(`import Script from 'next/script';\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="${widgetLang}">\n      <body>\n        {children}\n        <Script\n          src="https://engelsizforum.com/widget/engelsiz-accessibility.js"\n          data-position="${widgetPosition}"\n          data-color="${widgetColor}"\n          data-lang="${widgetLang}"\n          strategy="lazyOnload"\n        />\n      </body>\n    </html>\n  );\n}`, 'react-widget')}
                            className="absolute top-2 right-2 px-2.5 py-1 bg-surface-hover hover:bg-line text-fg rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors border border-line"
                          >
                            {copiedKey === 'react-widget' ? <Check size={11} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={11} />}
                            <span>{tx("Kopyala","Copy")}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* JAVASCRIPT API TAB */}
                    {widgetCodeTab === 'api' && (
                      <div className="space-y-2">
                        <p className="text-fg-3">
                          {tx("Widget yüklendikten sonra","After the widget loads,")} <code className="bg-surface-hover px-1.5 py-0.5 rounded font-mono font-bold text-indigo-400 light:text-indigo-700">window.EngelsizAccessibility</code> {tx("küresel nesnesi üzerinden kodla yönetebilirsiniz:","control it using the global object:")}
                        </p>
                        <div className="relative">
                          <pre tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="bg-surface text-indigo-200 light:text-indigo-800 p-3.5 rounded-md font-mono text-[11px] leading-relaxed overflow-x-auto select-all border border-line">
{`// Menüyü programatik aç / kapat
window.EngelsizAccessibility.open();
window.EngelsizAccessibility.close();
window.EngelsizAccessibility.toggle();

// Yazı boyutunu değiştir (-1: 90%, 0: 100%, 1: 110%, 2: 125%, 3: 140%)
window.EngelsizAccessibility.setFontSize(2);

// Kontrast modunu değiştir ('normal', 'high-contrast', 'yellow-black', 'dark')
window.EngelsizAccessibility.setContrast('high-contrast');

// Disleksi fontu veya Okuma Cetvelini tetikle
window.EngelsizAccessibility.toggleDyslexicFont();
window.EngelsizAccessibility.toggleReadingRuler();

// Sesli Ekran Okuyucu ile metin seslendir (Web Speech API)
window.EngelsizAccessibility.speak('Önemli duyuru metni...');
window.EngelsizAccessibility.stopSpeech();

// Kullanıcının aktif tercihlerini oku
const state = window.EngelsizAccessibility.getState();`}
                          </pre>
                          <button
                            onClick={() => copyToClipboard(`window.EngelsizAccessibility.open();\nwindow.EngelsizAccessibility.setFontSize(2);\nwindow.EngelsizAccessibility.setContrast('high-contrast');\nwindow.EngelsizAccessibility.toggleDyslexicFont();\nwindow.EngelsizAccessibility.speak('EngelsizForum Erişilebilirlik');`, 'api-widget')}
                            className="absolute top-2 right-2 px-2.5 py-1 bg-surface-hover hover:bg-line text-fg rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors border border-line"
                          >
                            {copiedKey === 'api-widget' ? <Check size={11} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={11} />}
                            <span>{tx("Kopyala","Copy")}</span>
                          </button>
                        </div>
                      </div>
                    )}

                     {/* WAPPALYZER JSON TAB */}
                    {widgetCodeTab === 'wappalyzer' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-fg-3">
                            {tx("Wappalyzer resmi tanım parçası (","Wappalyzer technology definition snippet (")}<code className="bg-surface-hover px-1.5 py-0.5 rounded font-mono text-[10px] text-indigo-300 light:text-indigo-700">src/technologies/e.json</code> {tx("içine eklenir):","add it inside):")}
                          </p>
                          <a
                            href="/widget/wappalyzer-engelsiz-accessibility.json"
                            download="engelsiz-accessibility.json"
                            className="text-xs text-indigo-400 light:text-indigo-700 font-bold hover:underline flex items-center gap-1"
                          >
                            <Download size={12} />
                            <span>{tx("JSON İndir","Download JSON")}</span>
                          </a>
                        </div>
                        <div className="relative">
                          <pre tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="bg-surface text-indigo-200 light:text-indigo-800 p-3.5 rounded-md font-mono text-[11px] leading-relaxed overflow-x-auto select-all border border-line">
{`"Engelsiz Erişilebilirlik": {
  "cats": [68],
  "description": "EngelsizForum open-source web accessibility widget for visually impaired, neurodivergent, and motor-disabled users.",
  "icon": "default.svg",
  "pricing": ["open-source"],
  "website": "https://engelsizforum.com",
  "js": {
    "EngelsizAccessibility": "",
    "EngelsizAccessibility.version": "(.*)\\\\;version:\\\\1",
    "__ENGELSIZ_WIDGET_VERSION__": "(.*)\\\\;version:\\\\1"
  },
  "dom": {
    "#engelsiz-accessibility-widget": {
      "attributes": { "data-engelsiz-version": "(.*)\\\\;version:\\\\1" }
    },
    "meta[name='engelsiz-accessibility']": {
      "attributes": { "content": "active" }
    }
  },
  "scripts": "(?:/widget/|/api/widget/)engelsiz-accessibility(?:\\\\.min)?\\\\.js"
}`}
                          </pre>
                          <button
                            onClick={() => copyToClipboard(`"Engelsiz Erişilebilirlik": {\n  "cats": [68],\n  "description": "EngelsizForum open-source web accessibility widget for visually impaired, neurodivergent, and motor-disabled users.",\n  "icon": "default.svg",\n  "pricing": ["open-source"],\n  "website": "https://engelsizforum.com",\n  "js": {\n    "EngelsizAccessibility": "",\n    "EngelsizAccessibility.version": "(.*)\\\\;version:\\\\1",\n    "__ENGELSIZ_WIDGET_VERSION__": "(.*)\\\\;version:\\\\1"\n  },\n  "dom": {\n    "#engelsiz-accessibility-widget": {\n      "attributes": { "data-engelsiz-version": "(.*)\\\\;version:\\\\1" }\n    },\n    "meta[name='engelsiz-accessibility']": {\n      "attributes": { "content": "active" }\n    }\n  },\n  "scripts": "(?:/widget/|/api/widget/)engelsiz-accessibility(?:\\\\.min)?\\\\.js"\n}`, 'wapp-json')}
                            className="absolute top-2 right-2 px-2.5 py-1 bg-surface-hover hover:bg-line text-fg rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors border border-line"
                          >
                            {copiedKey === 'wapp-json' ? <Check size={11} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={11} />}
                            <span>{tx("Kopyala","Copy")}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* WAPPALYZER VE TEKNOLOJİ TESPİTİ DERİNLEMESİNE İNCELEME */}
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-sm">
              <div className="bg-surface-hover text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center justify-between border-b border-line">
                <div className="flex items-center gap-2">
                  <Shield size={14} className="text-indigo-400 light:text-indigo-700" />
                  <span>{tx("Wappalyzer & Web Tarayıcı Teknoloji Tespiti Nasıl Çalışır?","How does browser technology detection work?")}</span>
                </div>
                <button
                  onClick={()=>void runSignatureCheck()} disabled={signatureBusy}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <RefreshCw size={12} className={signatureBusy?'animate-spin':''} />
                  <span>{tx("Tarayıcımda İmzaları Denetle","Check signatures in my browser")}</span>
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-4 text-xs sm:text-sm text-fg-3 bg-surface-raised">
                <p className="leading-relaxed">
                  <strong>Wappalyzer</strong>, <strong>BuiltWith</strong>, <strong>WhatRuns</strong> {tx("gibi tarayıcı eklentileri sitenizdeki yazılımları 4 farklı katmanda tespit eder. EngelsizForum Widget'ı bu 4 katmanın tamamında doğrulanabilir iz bırakır:","Browser extensions can detect site technologies through several layers. The widget exposes the following signatures:")}
                </p>

                {/* 4 Katman Kartları */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {signatureError&&<p role="alert" className="ef-dev-notice">{tx('Script uç noktası doğrulanamadı.','Could not verify the script endpoint.')}</p>}
                  {/* Katman 1 */}
                  <div className="p-3 border border-line rounded-md bg-surface-hover/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-fg-4">1. JS Global Nesnesi</span>
                      {widgetSignatureCheck.hasWindowGlobal ? (
                        <span className="text-[10px] font-bold text-emerald-400 light:text-emerald-700 bg-emerald-950/40 light:bg-emerald-50/40 px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-emerald-800/40">
                          <Check size={10} /> {tx("Aktif","Active")}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-fg-4 bg-surface-hover px-1.5 py-0.5 rounded border border-line">{widgetSignatureCheck.checked?tx("Algılanmadı","Not detected"):tx("Kontrol edilmedi","Not checked")}</span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] font-bold text-indigo-300 light:text-indigo-700 bg-surface p-1.5 rounded-md border border-line select-all">
                      window.EngelsizAccessibility
                    </div>
                    <p className="text-[11px] text-fg-4">
                      {tx("Wappalyzer'ın","Wappalyzer's")} <code className="font-mono text-[10px] text-indigo-300 light:text-indigo-700">js</code> {tx("anahtarı bunu tarar ve sürümü okur (","field scans this and reads the version (")}<code className="font-mono text-[10px]">v{widgetSignatureCheck.version}</code>).
                    </p>
                  </div>

                  {/* Katman 2 */}
                  <div className="p-3 border border-line rounded-md bg-surface-hover/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-fg-4">{tx("2. DOM Kök Elemanı","2. DOM root element")}</span>
                      {widgetSignatureCheck.hasDomElement ? (
                        <span className="text-[10px] font-bold text-emerald-400 light:text-emerald-700 bg-emerald-950/40 light:bg-emerald-50/40 px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-emerald-800/40">
                          <Check size={10} /> {tx("Aktif","Active")}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-fg-4 bg-surface-hover px-1.5 py-0.5 rounded border border-line">{widgetSignatureCheck.checked?tx("Algılanmadı","Not detected"):tx("Kontrol edilmedi","Not checked")}</span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] font-bold text-indigo-300 light:text-indigo-700 bg-surface p-1.5 rounded-md border border-line select-all">
                      #engelsiz-accessibility-widget
                    </div>
                    <p className="text-[11px] text-fg-4">
                      {tx("DOM ağacında","In the DOM tree,")} <code className="font-mono text-[10px] text-indigo-300 light:text-indigo-700">data-engelsiz-version</code> {tx("özniteliği ile tespit edilir.","the attribute identifies it.")}
                    </p>
                  </div>

                  {/* Katman 3 */}
                  <div className="p-3 border border-line rounded-md bg-surface-hover/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-fg-4">3. HTML Meta Etiketi</span>
                      {widgetSignatureCheck.hasMetaTag ? (
                        <span className="text-[10px] font-bold text-emerald-400 light:text-emerald-700 bg-emerald-950/40 light:bg-emerald-50/40 px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-emerald-800/40">
                          <Check size={10} /> {tx("Aktif","Active")}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-fg-4 bg-surface-hover px-1.5 py-0.5 rounded border border-line">{widgetSignatureCheck.checked?tx("Algılanmadı","Not detected"):tx("Kontrol edilmedi","Not checked")}</span>
                      )}
                    </div>
                    <div className="font-mono text-[10px] font-bold text-indigo-300 light:text-indigo-700 bg-surface p-1.5 rounded-md border border-line select-all truncate">
                      &lt;meta name=&quot;engelsiz-accessibility&quot;&gt;
                    </div>
                    <p className="text-[11px] text-fg-4">
                      {tx("Sayfa başlığında otomatik enjekte edilir. Arama motorları ve botlar tarafından indekslenir.","It is added to the page head. Search engines and bots may index it.")}
                    </p>
                  </div>

                  {/* Katman 4 */}
                  <div className="p-3 border border-line rounded-md bg-surface-hover/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-fg-4">4. Script URL Regex</span>
                      <span className="text-[10px] font-bold text-emerald-400 light:text-emerald-700 bg-emerald-950/40 light:bg-emerald-50/40 px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-emerald-800/40">
                        {widgetSignatureCheck.checked?(widgetSignatureCheck.hasScriptEndpoint?tx("Yanıt alındı","Response received"):tx("Erişilemiyor","Unavailable")):tx("Kontrol edilmedi","Not checked")}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] font-bold text-indigo-300 light:text-indigo-700 bg-surface p-1.5 rounded-md border border-line select-all truncate">
                      /widget/engelsiz-accessibility.js
                    </div>
                    <p className="text-[11px] text-fg-4">
                      Wappalyzer <code className="font-mono text-[10px] text-indigo-300 light:text-indigo-700">scripts</code> {tx("regex kuralı ile dosya yolunu anında eşleştirir.","a regular expression matches the file path.")}
                    </p>
                  </div>
                </div>

                {/* Wappalyzer Pull Request Rehberi */}
                <div className="p-4 bg-surface-hover/50 border border-line rounded-md space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="font-bold text-fg text-xs uppercase flex items-center gap-1.5">
                      <Terminal size={14} className="text-indigo-400 light:text-indigo-700" />
                      <span>{tx("Wappalyzer Resmi Deposu için 1-Tıkla PR (Pull Request) Adımları:","Steps to propose a pull request to Wappalyzer:")}</span>
                    </div>
                    <a
                      href="https://github.com/enthec/webappanalyzer/edit/main/src/technologies/e.json"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-md font-bold hover:bg-indigo-500 flex items-center gap-1 transition-colors"
                    >
                      <span>{tx("Doğrudan GitHub'da e.json Düzenle","Edit e.json on GitHub")}</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                  <p className="text-xs text-fg-4 leading-relaxed">
                    {tx("Wappalyzer teknolojileri harf dosyaları halinde saklar. E harfiyle başlayan teknolojiler doğrudan","Wappalyzer stores technologies in alphabetical files. Technologies starting with E appear in")} <code className="bg-surface px-1.5 py-0.5 rounded border border-line text-[11px] font-mono font-bold text-indigo-300 light:text-indigo-700">src/technologies/e.json</code> {tx("dosyasında yer alır (Kategori:","the file (category:")} <strong>68 - Accessibility</strong>).
                  </p>
                </div>
              </div>
            </div>

            {/* WCAG 2.1 AAA ve TEKNOFEST 2027 UYUM TABLOSU */}
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised shadow-sm">
              <div className="bg-surface-hover border-b border-line text-fg font-bold text-xs uppercase py-2.5 px-4 flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-400 light:text-emerald-700" />
                <span>{tx("Erişilebilirlik özellikleri ve testleri","Accessibility features and testing")}</span>
              </div>

              <div tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-surface-hover/80 border-b border-line text-fg-4 font-bold uppercase text-[10px]">
                      <th className="p-3">WCAG Kriteri</th>
                      <th className="p-3">{tx("Özellik Adı","Feature")}</th>
                      <th className="p-3">Hedef Kitle</th>
                      <th className="p-3">{tx("Teknik İşleyiş","Technical behavior")}</th>
                      <th className="p-3">Uyumluluk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-fg-3">
                    <tr className="hover:bg-surface-hover/30">
                      <td className="p-3 font-mono font-bold text-indigo-300 light:text-indigo-700">1.4.3 / 1.4.6</td>
                      <td className="p-3 font-bold text-fg">{tx("Yüksek Kontrast Modları","High-contrast modes")}</td>
                      <td className="p-3">{tx("Az Görenler / Yaşlılar","Low vision / older adults")}</td>
                      <td className="p-3 text-fg-4">{tx("Derin siyah/beyaz ve sarı/siyah yüksek kontrast filtreleri","High-contrast black, white and yellow filters")}</td>
                      <td className="p-3"><span className="bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 px-2 py-0.5 rounded-md text-[10px] font-bold">AAA Uyumlu</span></td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30">
                      <td className="p-3 font-mono font-bold text-indigo-300 light:text-indigo-700">1.4.4</td>
                      <td className="p-3 font-bold text-fg">{tx("Yazı Boyutu Ölçekleme","Text size scaling")}</td>
                      <td className="p-3">Miyop / Hipermetrop</td>
                      <td className="p-3 text-fg-4">{tx("Düzeni bozmadan %90 - %140 font ölçekleme","90–140% text scaling; test your site at enlarged sizes")}</td>
                      <td className="p-3"><span className="bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 px-2 py-0.5 rounded-md text-[10px] font-bold">AAA Uyumlu</span></td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30">
                      <td className="p-3 font-mono font-bold text-indigo-300 light:text-indigo-700">Cognitive AAA</td>
                      <td className="p-3 font-bold text-fg">OpenDyslexic &amp; Bionic Okuma</td>
                      <td className="p-3">{tx("Disleksi / DEHB / Nöroçeşitlilik","Dyslexia / ADHD / neurodiversity")}</td>
                      <td className="p-3 text-fg-4">{tx("Özel harf taban ağırlıkları ve kelime başlangıç hece vurguları","Distinct letter shapes and highlighted word beginnings")}</td>
                      <td className="p-3"><span className="bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 px-2 py-0.5 rounded-md text-[10px] font-bold">AAA Uyumlu</span></td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30">
                      <td className="p-3 font-mono font-bold text-indigo-300 light:text-indigo-700">1.4.8</td>
                      <td className="p-3 font-bold text-fg">Okuma Cetveli (Focus Guide)</td>
                      <td className="p-3">Konsantrasyon / DEHB</td>
                      <td className="p-3 text-fg-4">{tx("Fare hareketini takip eden yatay görsel odaklama barı","A horizontal visual focus bar following pointer movement")}</td>
                      <td className="p-3"><span className="bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 px-2 py-0.5 rounded-md text-[10px] font-bold">AAA Uyumlu</span></td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30">
                      <td className="p-3 font-mono font-bold text-indigo-300 light:text-indigo-700">1.4.1</td>
                      <td className="p-3 font-bold text-fg">{tx("Renk Körlüğü Filtreleri","Color vision filters")}</td>
                      <td className="p-3">{tx("Protanopi, Döteranopi, Tritanopi","Protanopia, deuteranopia, tritanopia")}</td>
                      <td className="p-3 text-fg-4">{tx("feColorMatrix tabanlı gerçek zamanlı SVG renk matris dönüşümü","Real-time SVG color matrix filter")}</td>
                      <td className="p-3"><span className="bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 px-2 py-0.5 rounded-md text-[10px] font-bold">AAA Uyumlu</span></td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30">
                      <td className="p-3 font-mono font-bold text-indigo-300 light:text-indigo-700">3.1.2</td>
                      <td className="p-3 font-bold text-fg">Sesli Ekran Okuyucu (TTS)</td>
                      <td className="p-3">{tx("Görme Engelliler","Blind and low-vision users")}</td>
                      <td className="p-3 text-fg-4">{tx("Web Speech Synthesis API ile paragrafları ve seçilen metni Türkçe seslendirme","Read paragraphs and selected text with the Web Speech Synthesis API")}</td>
                      <td className="p-3"><span className="bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 px-2 py-0.5 rounded-md text-[10px] font-bold">AAA Uyumlu</span></td>
                    </tr>
                    <tr className="hover:bg-surface-hover/30">
                      <td className="p-3 font-mono font-bold text-indigo-300 light:text-indigo-700">2.1.1</td>
                      <td className="p-3 font-bold text-fg">{tx("Klavye Erişilebilirliği","Keyboard accessibility")}</td>
                      <td className="p-3">Ortopedik / Motor Engeli</td>
                      <td className="p-3 text-fg-4">{tx("Alt+A / Alt+E kısayolları, Escape ile kapatma ve odak kapanı (focus trap)","Alt+A / Alt+E shortcuts, Escape to close and focus management")}</td>
                      <td className="p-3"><span className="bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 px-2 py-0.5 rounded-md text-[10px] font-bold">AAA Uyumlu</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: REST API DOCUMENTATION */}
        {activeTab === 'rest' && (
          <div role="tabpanel" id="dev-panel-rest" aria-labelledby="dev-tab-rest" tabIndex={0} className="space-y-4">
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised">
              <div className="bg-surface-hover text-fg border-b border-line font-semibold text-xs uppercase tracking-wider py-3 px-4 flex items-center justify-between">
                <span>{tx("EngelsizForum REST API Başvuru Kılavuzu","EngelsizForum REST API reference")}</span>
                <span className="text-[11px] font-mono text-fg-4">JSON / UTF-8</span>
              </div>

              <div className="divide-y divide-line">
                {/* Endpoint 1 */}
                <div className="p-4 sm:p-5 space-y-2.5 hover:bg-surface-hover/20 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 font-mono font-semibold rounded-md text-[11px]">GET</span>
                    <span className="font-mono text-xs font-bold text-fg">/api/oauth/userinfo</span>
                  </div>
                  <p className="text-xs text-fg-3">
                    {tx("Bearer token ile doğrulanan kullanıcının takma ad, e-posta, erişilebilirlik profil tercihleri ve rollerini döner.","Return the authorized user's available account details and preferences.")}
                  </p>
                  <div className="bg-surface border border-line p-3 rounded-md font-mono text-[11px] text-indigo-300 light:text-indigo-700">
                    Authorization: Bearer &lt;ACCESS_TOKEN&gt;
                  </div>
                </div>

                {/* Endpoint 2 */}
                <div className="p-4 sm:p-5 space-y-2.5 hover:bg-surface-hover/20 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-400 light:text-indigo-700 border border-indigo-800/40 font-mono font-semibold rounded-md text-[11px]">POST</span>
                    <span className="font-mono text-xs font-bold text-fg">/api/oauth/token</span>
                  </div>
                  <p className="text-xs text-fg-3">
                    {tx("Yetkilendirme kodu (Authorization Code) ile kalıcı Bearer Access Token üretir.","Exchange an authorization code for a bearer access token.")}
                  </p>
                  <div className="bg-surface border border-line p-3 rounded-md font-mono text-[11px] text-indigo-300 light:text-indigo-700 leading-relaxed break-all">
                    Content-Type: application/x-www-form-urlencoded<br />
                    grant_type=authorization_code&amp;client_id=...&amp;client_secret=...&amp;code=...&amp;redirect_uri=...
                  </div>
                </div>

                {/* Endpoint 3 */}
                <div className="p-4 sm:p-5 space-y-2.5 hover:bg-surface-hover/20 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 font-mono font-semibold rounded-md text-[11px]">GET</span>
                    <span className="font-mono text-xs font-bold text-fg">/api/discussions</span>
                  </div>
                  <p className="text-xs text-fg-3">
                    {tx("Forumdaki herkese açık güncel konuları, kategorileri ve yanıt sayılarını sayfalanmış JSON formatında listeler.","List public forum topics, categories and reply counts as paginated JSON.")}
                  </p>
                </div>

                {/* Endpoint 4 */}
                <div className="p-4 sm:p-5 space-y-2.5 hover:bg-surface-hover/20 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border border-emerald-800/40 font-mono font-semibold rounded-md text-[11px]">GET</span>
                    <span className="font-mono text-xs font-bold text-fg">/api/well-known/mcp.json</span>
                  </div>
                  <p className="text-xs text-fg-3">
                    {tx("Yapay zeka asistanları (Cursor, Claude, Gemini) için canlı Model Context Protocol (MCP) manifest dosyasını döner.","Retrieve the Model Context Protocol (MCP) manifest for AI assistants.")}
                  </p>
                </div>

                {/* Endpoint 5: Balthazard */}
                <div className="p-4 sm:p-5 space-y-2.5 hover:bg-surface-hover/20 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-400 light:text-indigo-700 border border-indigo-800/40 font-mono font-semibold rounded-md text-[11px]">POST</span>
                    <span className="font-mono text-xs font-bold text-fg">/api/v1/calculate/balthazard</span>
                  </div>
                  <p className="text-xs text-fg-3">
                    {tx("Birden çok engel oranını Balthazard formülüyle birleştirir. Haklara ilişkin bilgiler ön değerlendirmedir; kesin uygunluk kararı değildir.","Combine multiple disability rates using the Balthazard formula. Treat any rights guidance as preliminary, not a determination of eligibility.")}
                  </p>
                  <div className="bg-surface border border-line p-3 rounded-md font-mono text-[11px] text-indigo-300 light:text-indigo-700">
                    {tx("Örnek Gövde:","Example body:")} {`{ "rates": [40, 20, 10] }`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: INTERACTIVE API TEST CONSOLE */}
        {activeTab === 'console' && (
          <div role="tabpanel" id="dev-panel-console" aria-labelledby="dev-tab-console" tabIndex={0} className="space-y-4">
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised">
              <div className="bg-surface-hover text-fg border-b border-line font-semibold text-xs uppercase tracking-wider py-3 px-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Play size={13} className="text-emerald-400 light:text-emerald-700" />
                  <span>{tx("Canlı API Test Konsolu & Geliştirici Sandbox","Live API console & developer sandbox")}</span>
                </div>
                <span className="text-[11px] font-mono text-fg-4">{tx("Canlı İstek & Yanıt","Live request & response")}</span>
              </div>

              <div className="p-4 sm:p-5 space-y-5 text-xs text-fg-3">
                <p className="leading-relaxed text-fg-3">
                  {tx("EngelsizForum açık API ve OAuth endpoint'lerini tarayıcı içerisinden canlı test edebilir, parametreleri anlık değiştirebilir ve yanıt sürelerini analiz edebilirsiniz.","Test supported API and OAuth endpoints in your browser, edit request parameters and inspect response times.")}
                </p>

                {/* Preset Endpoint Chips */}
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-fg-4 uppercase tracking-wider">{tx("Hızlı Endpoint Seçimi:","Quick endpoint selection:")}</span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectEndpoint('balthazard')}
                      className={`px-3 py-2 rounded-md font-mono text-xs border transition-colors cursor-pointer flex items-center gap-1.5 min-h-[40px] ${
                        consoleEndpoint === 'balthazard'
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                          : 'bg-surface-hover hover:bg-line text-fg-3 border-line'
                      }`}
                    >
                      <span className="font-bold text-[10px] px-1.5 py-0.5 rounded-sm bg-indigo-950 light:bg-indigo-50 text-indigo-300 light:text-indigo-700 border border-indigo-700/50">POST</span>
                      <span>Balthazard Hesapla</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectEndpoint('discussions')}
                      className={`px-3 py-2 rounded-md font-mono text-xs border transition-colors cursor-pointer flex items-center gap-1.5 min-h-[40px] ${
                        consoleEndpoint === 'discussions'
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                          : 'bg-surface-hover hover:bg-line text-fg-3 border-line'
                      }`}
                    >
                      <span className="font-bold text-[10px] px-1.5 py-0.5 rounded-sm bg-emerald-950 light:bg-emerald-50 text-emerald-300 light:text-emerald-700 border border-emerald-700/50">GET</span>
                      <span>{tx("Tartışmalar Beslemesi","Discussions feed")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectEndpoint('userinfo')}
                      className={`px-3 py-2 rounded-md font-mono text-xs border transition-colors cursor-pointer flex items-center gap-1.5 min-h-[40px] ${
                        consoleEndpoint === 'userinfo'
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                          : 'bg-surface-hover hover:bg-line text-fg-3 border-line'
                      }`}
                    >
                      <span className="font-bold text-[10px] px-1.5 py-0.5 rounded-sm bg-emerald-950 light:bg-emerald-50 text-emerald-300 light:text-emerald-700 border border-emerald-700/50">GET</span>
                      <span>OAuth UserInfo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectEndpoint('openid')}
                      className={`px-3 py-2 rounded-md font-mono text-xs border transition-colors cursor-pointer flex items-center gap-1.5 min-h-[40px] ${
                        consoleEndpoint === 'openid'
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                          : 'bg-surface-hover hover:bg-line text-fg-3 border-line'
                      }`}
                    >
                      <span className="font-bold text-[10px] px-1.5 py-0.5 rounded-sm bg-emerald-950 light:bg-emerald-50 text-emerald-300 light:text-emerald-700 border border-emerald-700/50">GET</span>
                      <span>OIDC Discovery</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectEndpoint('webmcp')}
                      className={`px-3 py-2 rounded-md font-mono text-xs border transition-colors cursor-pointer flex items-center gap-1.5 min-h-[40px] ${
                        consoleEndpoint === 'webmcp'
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                          : 'bg-surface-hover hover:bg-line text-fg-3 border-line'
                      }`}
                    >
                      <span className="font-bold text-[10px] px-1.5 py-0.5 rounded-sm bg-emerald-950 light:bg-emerald-50 text-emerald-300 light:text-emerald-700 border border-emerald-700/50">GET</span>
                      <span>WebMCP JSON</span>
                    </button>
                  </div>
                </div>

                {/* Request Config Box */}
                <div className="p-4 bg-surface-hover/40 border border-line rounded-md space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {/* Method */}
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-semibold text-fg-3 mb-1.5" htmlFor="dev-console-method">{tx("Metot","Method")}</label>
                      <select
                        id="dev-console-method" disabled={consoleLoading} value={consoleMethod}
                        onChange={(e) => setConsoleMethod(e.target.value as any)}
                        className="w-full border border-line rounded-md px-3 py-2.5 bg-surface text-xs font-bold text-fg focus:outline-none focus:border-indigo-500"
                      >
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                      </select>
                    </div>

                    {/* URL */}
                    <div className="md:col-span-9">
                      <label className="block text-[11px] font-semibold text-fg-3 mb-1.5" htmlFor="dev-console-url">{tx("Uç nokta","Endpoint URL")}</label>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          id="dev-console-url" disabled={consoleLoading} value={consoleUrl}
                          onChange={(e) => setConsoleUrl(e.target.value)}
                          className="flex-1 border border-line rounded-md px-3 py-2.5 font-mono text-xs bg-surface text-indigo-200 light:text-indigo-800 focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={handleExecuteConsoleRequest}
                          disabled={consoleLoading}
                          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shrink-0 min-h-[44px]"
                        >
                          {consoleLoading ? (
                            <RefreshCw size={14} className="animate-spin" />
                          ) : (
                            <Send size={14} />
                          )}
                          <span>{tx("İsteği Gönder","Send request")}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Auth Header (Optional) */}
                  <div>
                    <label htmlFor="dev-console-token" className="block text-[11px] font-semibold text-fg-3 mb-1.5">
                      {tx("Authorization Header (İsteğe Bağlı Bearer Token):","Authorization header (optional bearer token):")}
                    </label>
                    <input
                      id="dev-console-token" disabled={consoleLoading} type="password" autoComplete="off" spellCheck={false}
                      placeholder={tx("ef_at_... (Örn: OAuth erişim belirteci)","ef_at_... (e.g. OAuth access token)")}
                      value={consoleToken}
                      onChange={(e) => setConsoleToken(e.target.value)}
                      className="w-full border border-line rounded-md px-3 py-2 font-mono text-xs bg-surface text-fg placeholder:text-fg-5 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* Request Body (For POST) */}
                  {consoleMethod === 'POST' && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="dev-console-body" className="text-[11px] font-semibold text-fg-3">
                          {tx("JSON İstek Gövdesi (Body):","JSON request body:")}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              setConsoleBody(JSON.stringify(JSON.parse(consoleBody), null, 2));
                              setConsoleError('');
                            } catch {setConsoleError(tx('JSON biçimi geçersiz.','Invalid JSON format.'))}
                          }}
                          className="text-[11px] text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 hover:underline cursor-pointer font-semibold"
                        >
                          {tx("JSON Biçimlendir","Format JSON")}
                        </button>
                      </div>
                      <textarea
                        rows={5}
                        id="dev-console-body" disabled={consoleLoading} value={consoleBody}
                        onChange={(e) => setConsoleBody(e.target.value)}
                        className="w-full border border-line rounded-md p-3 font-mono text-xs bg-surface text-emerald-400 light:text-emerald-700 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  )}
                </div>

                {consoleError&&<p role="alert" className="ef-dev-notice">{consoleError}</p>}
                {/* Response Section */}
                {consoleResponse !== null && (
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-xs text-fg">{tx("Sunucu Yanıtı:","Server response:")}</span>
                        {consoleStatus && (
                          <span
                            className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold ${
                              consoleStatus >= 200 && consoleStatus < 300
                                ? 'bg-emerald-950/60 light:bg-emerald-50/60 text-emerald-300 light:text-emerald-700 border border-emerald-800/50'
                                : consoleStatus >= 400 && consoleStatus < 500
                                ? 'bg-amber-950/60 light:bg-amber-50/60 text-amber-300 light:text-amber-800 border border-amber-800/50'
                                : 'bg-rose-950/60 light:bg-rose-50/60 text-rose-300 light:text-rose-700 border border-rose-800/50'
                            }`}
                          >
                            HTTP {consoleStatus}
                          </span>
                        )}
                        {consoleLatency !== null && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-fg-4 font-mono tabular-nums">
                            <Clock size={11} />
                            {consoleLatency} ms
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(JSON.stringify(consoleResponse, null, 2), 'resp-json')}
                          className="text-xs text-fg-4 hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1 font-semibold cursor-pointer transition-colors"
                        >
                          {copiedKey === 'resp-json' ? <Check size={12} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={12} />}
                          <span>JSON Kopyala</span>
                        </button>
                        <span className="text-fg-6">·</span>
                        <button
                          type="button"
                          onClick={() => {
                            const curlCmd = `curl -X ${consoleMethod} "${window.location.origin}${consoleUrl}" ${
                              consoleToken ? `-H "Authorization: Bearer YOUR_ACCESS_TOKEN" ` : ''
                            }${consoleMethod === 'POST' ? `-H "Content-Type: application/json" -d '${consoleBody.replace(/\n/g, '')}'` : ''}`;
                            copyToClipboard(curlCmd, 'curl-cmd');
                          }}
                          className="text-xs text-fg-4 hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1 font-semibold cursor-pointer transition-colors"
                        >
                          {copiedKey === 'curl-cmd' ? <Check size={12} className="text-emerald-400 light:text-emerald-700" /> : <Terminal size={12} />}
                          <span>cURL Kopyala</span>
                        </button>
                      </div>
                    </div>

                    <div className="max-h-[380px] overflow-y-auto bg-surface text-indigo-200 light:text-indigo-800 p-4 rounded-md font-mono text-xs border border-line">
                      <pre className="leading-relaxed select-all whitespace-pre-wrap">
                        {typeof consoleResponse === 'string'
                          ? consoleResponse
                          : JSON.stringify(consoleResponse, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: WEBMCP INTEGRATION */}
        {activeTab === 'webmcp' && (
          <div role="tabpanel" id="dev-panel-webmcp" aria-labelledby="dev-tab-webmcp" tabIndex={0} className="space-y-4">
            <div className="border border-line rounded-md overflow-hidden bg-surface-raised">
              <div className="bg-surface-hover text-fg border-b border-line font-semibold text-xs uppercase tracking-wider py-3 px-4 flex items-center justify-between">
                <span>{tx("WebMCP (Model Context Protocol) ile Canlı Bilgi Akışı","WebMCP integration")}</span>
                <span className="text-[11px] font-mono text-fg-4">{tx("Yapay Zeka Ajanları","AI agents")}</span>
              </div>

              <div className="p-4 sm:p-5 space-y-4 text-xs sm:text-sm text-fg-3">
                <p className="leading-relaxed">
                  {tx("EngelsizForum erişilebilirlik, topluluk verileri ve Türkiye engelli hakları için MCP araçları sunar. Uyumlu istemciler araçları keşfedebilir.","EngelsizForum exposes tools for accessibility, community data and Turkish disability-rights information through MCP. Compatible clients can discover available tools.")}
                </p>

                <div className="p-4 bg-surface-hover/40 border border-line rounded-md space-y-2.5">
                  <div className="font-semibold text-indigo-400 light:text-indigo-700 uppercase text-xs tracking-wider">{tx("Canlı MCP Manifest URL:","Live MCP manifest URL:")}</div>
                  <div className="flex items-center justify-between gap-2 bg-surface border border-line p-3 rounded-md font-mono text-xs text-indigo-200 light:text-indigo-800">
                    <span className="select-all break-all">https://www.engelsizforum.com/webmcp/mcp.json</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard('https://www.engelsizforum.com/webmcp/mcp.json', 'mcp-url')}
                      className="text-fg-4 hover:text-indigo-400 light:hover:text-indigo-700 font-semibold text-xs flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    >
                      {copiedKey === 'mcp-url' ? <Check size={12} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={12} />}
                      <span>{tx("Kopyala","Copy")}</span>
                    </button>
                  </div>
                  <div className="font-semibold text-indigo-400 light:text-indigo-700 uppercase text-xs tracking-wider pt-2">{tx("MCP Sunucu URL (Codex / Uzak İstemciler):","MCP server URL (Codex / remote clients):")}</div>
                  <div className="flex items-center justify-between gap-2 bg-surface border border-line p-3 rounded-md font-mono text-xs text-indigo-200 light:text-indigo-800">
                    <span className="select-all break-all">https://www.engelsizforum.com/api/mcp</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard('https://www.engelsizforum.com/api/mcp', 'mcp-server-url')}
                      className="text-fg-4 hover:text-indigo-400 light:hover:text-indigo-700 font-semibold text-xs flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    >
                      {copiedKey === 'mcp-server-url' ? <Check size={12} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={12} />}
                      <span>{tx("Kopyala","Copy")}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold text-fg text-xs uppercase tracking-wider">{tx("Claude Desktop / Cursor Entegrasyon Yapılandırması:","Claude Desktop / Cursor connection configuration:")}</h3>
                  <div tabIndex={0} role="region" aria-label={tx("Kaydırılabilir içerik","Scrollable content")} className="p-4 bg-surface text-indigo-200 light:text-indigo-800 font-mono text-xs rounded-md border border-line overflow-x-auto">
{`{
  "mcpServers": {
    "engelsizforum": {
      "url": "https://www.engelsizforum.com/api/mcp",
      "type": "sse"
    }
  }
}`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {confirmationDialog}
        {/* CREATE APP MODAL */}
        <ModalSurface open={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} dismissible={!formSubmitting} label={tx("Yeni OAuth istemcisi", "Register an OAuth client")} className="ef-developer-modal">
            <div>
              <div className="ef-developer-modal-heading bg-surface-hover text-fg border-b border-line font-semibold text-xs uppercase tracking-wider py-3 px-4 flex items-center justify-between">
                <span>{tx("Yeni OAuth 2.0 İstemcisi Kaydet","Register an OAuth 2.0 client")}</span>
                <button
                  type="button" aria-label={tx("Kapat","Close")} disabled={formSubmitting}
                  onClick={() => setIsCreateModalOpen(false)}
                  className="text-fg-4 hover:text-fg font-bold cursor-pointer transition-colors p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateApp} className="p-4 sm:p-5 space-y-4 text-xs">
                {formError && (
                  <div role="alert" className="p-3 bg-rose-950/40 light:bg-rose-50/40 border border-rose-800/40 text-rose-300 light:text-rose-700 rounded-md font-medium">
                    {formError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="oauth-create-name" className="block font-semibold text-fg-3 text-xs">
                    {tx("Uygulama Adı *","Application name *")}
                  </label>
                  <input id="oauth-create-name"
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder={tx("Örn: Engelsiz Mobil Asistan","e.g. Engelsiz mobile assistant")}
                    className="w-full px-3 py-2 bg-surface-hover border border-line rounded-md focus:outline-none focus:border-indigo-500 text-fg placeholder:text-fg-5 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="oauth-create-redirects" className="block font-semibold text-fg-3 text-xs">
                    {tx("Yönlendirme URI'leri (Redirect URIs) *","Redirect URIs *")}
                  </label>
                  <textarea id="oauth-create-redirects"
                    required
                    rows={3}
                    value={formRedirectUris}
                    onChange={(e) => setFormRedirectUris(e.target.value)}
                    placeholder={tx("https://uygulamaniz.com/auth/callback (Her satıra bir URI)","https://your-app.example/auth/callback (one URI per line)")}
                    className="w-full px-3 py-2 bg-surface-hover border border-line rounded-md focus:outline-none focus:border-indigo-500 text-fg placeholder:text-fg-5 font-mono text-xs"
                  />
                  <p className="text-[11px] text-fg-4">
                    {tx("Kullanıcı izin verdikten sonra yönlendirileceği adres. Birden fazla adres için her satıra bir adet yazın.","The address the user returns to after consent. Enter each URI on a separate line.")}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="oauth-create-description" className="block font-semibold text-fg-3 text-xs">
                    {tx("Açıklama (İsteğe bağlı)","Description (optional)")}
                  </label>
                  <input id="oauth-create-description"
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder={tx("Uygulamanızın ne yaptığını kısaca özetleyin","Briefly describe your application")}
                    className="w-full px-3 py-2 bg-surface-hover border border-line rounded-md focus:outline-none focus:border-indigo-500 text-fg placeholder:text-fg-5 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="oauth-create-logo" className="block font-semibold text-fg-3 text-xs">
                    {tx("Logo URL (İsteğe bağlı)","Logo URL (optional)")}
                  </label>
                  <input id="oauth-create-logo"
                    type="url"
                    value={formLogoUrl}
                    onChange={(e) => setFormLogoUrl(e.target.value)}
                    placeholder="https://uygulamaniz.com/logo.png"
                    className="w-full px-3 py-2 bg-surface-hover border border-line rounded-md focus:outline-none focus:border-indigo-500 text-fg placeholder:text-fg-5 text-xs"
                  />
                </div>

                {readOnly && <p className="ef-preview-note">{tx("Önizleme salt okunur. Formu inceleyebilirsiniz, ancak kaydedemezsiniz.","Read-only preview. You can inspect this form, but cannot save changes.")}</p>}
                <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-line">
                  <button
                    type="button"
                    disabled={formSubmitting} onClick={() => setIsCreateModalOpen(false)}
                    className="px-4 py-2 bg-surface-hover border border-line text-fg-3 rounded-md font-semibold hover:bg-line hover:text-fg cursor-pointer transition-colors min-h-[40px]"
                  >
                    {tx("İptal","Cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={readOnly || formSubmitting}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-50 min-h-[40px] shadow-xs"
                  >
                    {formSubmitting ? tx('Kaydediliyor…','Saving…') : tx('Uygulamayı kaydet','Save application')}
                  </button>
                </div>
              </form>
            </div>
        </ModalSurface>

        {/* EDIT APP MODAL */}
        <ModalSurface open={isEditModalOpen && Boolean(editingApp)} onClose={() => setIsEditModalOpen(false)} dismissible={!formSubmitting} label={tx("OAuth uygulamasını düzenle","Edit OAuth application")} className="ef-developer-modal">
            {editingApp && <div>
              <div className="ef-developer-modal-heading bg-surface-hover text-fg border-b border-line font-semibold text-xs uppercase tracking-wider py-3 px-4 flex items-center justify-between">
                <span>{tx("Uygulamayı Düzenle:","Edit application:")} {editingApp.client_name}</span>
                <button
                  type="button" aria-label={tx("Kapat","Close")} disabled={formSubmitting}
                  onClick={() => setIsEditModalOpen(false)}
                  className="text-fg-4 hover:text-fg font-bold cursor-pointer transition-colors p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleUpdateApp} className="p-4 sm:p-5 space-y-4 text-xs">
                {formError && (
                  <div role="alert" className="p-3 bg-rose-950/40 light:bg-rose-50/40 border border-rose-800/40 text-rose-300 light:text-rose-700 rounded-md font-medium">
                    {formError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="oauth-edit-name" className="block font-semibold text-fg-3 text-xs">
                    {tx("Uygulama Adı *","Application name *")}
                  </label>
                  <input id="oauth-edit-name"
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-hover border border-line rounded-md focus:outline-none focus:border-indigo-500 text-fg text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="oauth-edit-redirects" className="block font-semibold text-fg-3 text-xs">
                    {tx("Yönlendirme URI'leri *","Redirect URIs *")}
                  </label>
                  <textarea id="oauth-edit-redirects"
                    required
                    rows={3}
                    value={formRedirectUris}
                    onChange={(e) => setFormRedirectUris(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-hover border border-line rounded-md focus:outline-none focus:border-indigo-500 text-fg font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="oauth-edit-description" className="block font-semibold text-fg-3 text-xs">
                    {tx("Açıklama","Description")}
                  </label>
                  <input id="oauth-edit-description"
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-hover border border-line rounded-md focus:outline-none focus:border-indigo-500 text-fg text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="oauth-edit-logo" className="block">{tx("Logo URL (İsteğe bağlı)","Logo URL (optional)")}</label>
                  <input id="oauth-edit-logo" type="url" value={formLogoUrl} onChange={e=>setFormLogoUrl(e.target.value)} className="ef-field w-full"/>
                </div>
                {readOnly && <p className="ef-preview-note">{tx("Önizleme salt okunur. Formu inceleyebilirsiniz, ancak kaydedemezsiniz.","Read-only preview. You can inspect this form, but cannot save changes.")}</p>}
                <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-line">
                  <button
                    type="button"
                    disabled={formSubmitting} onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 bg-surface-hover border border-line text-fg-3 rounded-md font-semibold hover:bg-line hover:text-fg cursor-pointer transition-colors min-h-[40px]"
                  >
                    {tx("İptal","Cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={readOnly || formSubmitting}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-50 min-h-[40px] shadow-xs"
                  >
                    {formSubmitting ? tx('Güncelleniyor…','Saving…') : tx('Değişiklikleri kaydet','Save changes')}
                  </button>
                </div>
              </form>
            </div>}
        </ModalSurface>

        {/* SECRET REVEAL MODAL (SADECE BİR KEZ GÖSTERİLİR) */}
        <ModalSurface open={Boolean(secretModalData)} onClose={() => setSecretModalData(null)} dismissible={false} label={tx("Yeni istemci gizli anahtarı","New client secret")} className="ef-developer-modal">
            {secretModalData && <div>
              <div className="bg-amber-600 text-white font-bold uppercase text-xs py-3 px-4 flex items-center gap-2">
                <AlertTriangle size={16} />
                <span>{tx("GİZLİ ANAHTARINIZI (CLIENT SECRET) ŞİMDİ KOPYALAYIN","SAVE YOUR CLIENT SECRET NOW")}</span>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div className="p-3.5 bg-amber-950/40 light:bg-amber-50/40 border border-amber-800/40 text-amber-300 light:text-amber-800 rounded-md leading-relaxed">
                  {tx("Güvenliğiniz gereği bu gizli anahtar veri tabanımızda tek yönlü şifrelenmiştir (hash).","For security, the secret is stored as a one-way hash.")} <strong>{tx("Bu pencereyi kapattıktan sonra anahtarı bir daha ASLA görüntüleyemezsiniz!","You will not be able to view this secret again after closing this window.")}</strong> {tx("Lütfen hemen güvenli bir yere kaydedin.","Save it in a secure location now.")}
                </div>

                <div className="space-y-1.5">
                  <label className="block font-semibold text-fg-3 text-xs">Client ID:</label>
                  <div className="flex items-center gap-2 bg-surface border border-line p-2.5 rounded-md font-mono text-xs text-fg">
                    <span className="flex-1 select-all break-all">{secretModalData.clientId}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(secretModalData.clientId, 'modal-cid')}
                      className="px-2.5 py-1.5 bg-surface-hover border border-line hover:bg-line text-fg-3 hover:text-fg rounded-md font-semibold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                    >
                      {copiedKey === 'modal-cid' ? <Check size={12} className="text-emerald-400 light:text-emerald-700" /> : <Copy size={12} />}
                      <span>{tx("Kopyala","Copy")}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-semibold text-rose-400 light:text-rose-700 text-xs">Client Secret (Gizli Anahtar):</label>
                  <div className="flex items-center gap-2 bg-surface border border-rose-900/50 light:border-rose-200/50 p-2.5 rounded-md font-mono text-xs text-rose-300 light:text-rose-700">
                    <span className="flex-1 select-all font-bold break-all">{secretModalData.clientSecret}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(secretModalData.clientSecret, 'modal-sec')}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md font-semibold flex items-center gap-1 cursor-pointer shadow-xs transition-colors shrink-0"
                    >
                      {copiedKey === 'modal-sec' ? <Check size={12} /> : <Copy size={12} />}
                      <span>{tx("Kopyala","Copy")}</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSecretModalData(null)}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md font-semibold tracking-wide text-xs shadow-xs transition-colors cursor-pointer min-h-[44px]"
                  >
                    {tx("Anahtarı Güvenle Kaydettim, Pencereyi Kapat","I saved my secret, close")}
                  </button>
                </div>
              </div>
            </div>}
        </ModalSurface>

      </div>
    </SiteLayout>
  );
}
