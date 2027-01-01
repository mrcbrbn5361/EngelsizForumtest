'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {useRouter,usePathname} from 'next/navigation';
import {useUiText} from '@/hooks/use-ui-text';
import {getWebMCPContextStatus,registerEngelsizForumWebMCPTools,executeRegisteredWebMCPTool,type AccessibilityFeature} from '@/lib/webmcp';
import {useAccessibility} from '@/components/providers/accessibility-provider';
import {useAuth} from '@/components/providers/auth-provider';
import {useConfirmAction} from '@/components/layout/confirm-action';
import {ModalSurface} from '@/components/layout/modal-surface';
import {Cpu,Play,ExternalLink,RefreshCw} from 'lucide-react';
import Link from 'next/link';
import './webmcp-provider.css';

const WebMCPConnectionContext=createContext<(()=>void)|null>(null);
/** The route owns the visual trigger; the provider still owns the connection
 * state and existing local-only modal. This keeps the action inside main. */
export function WebMCPConnectionStatusButton(){
 const show=useContext(WebMCPConnectionContext),t=useUiText();
 if(!show)return null;
 return <button type="button" className="ef-secondary ef-mcp-provider-status" onClick={show}><Cpu size={17} aria-hidden="true"/>{t('WebMCP bağlantı bilgisi','WebMCP connection information')}</button>;
}

export function WebMCPProvider({children}:{children:ReactNode}){
 const router=useRouter(),path=usePathname(),t=useUiText(),settings=useAccessibility(),{readOnly,user}=useAuth();
 const {confirmAction,confirmationDialog}=useConfirmAction();
 const current=useRef({router,settings,readOnly,user,confirmAction,t});current.current={router,settings,readOnly,user,confirmAction,t};
 const [status,setStatus]=useState(getWebMCPContextStatus),[open,setOpen]=useState(false),[result,setResult]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{
  const refresh=()=>setStatus(getWebMCPContextStatus());
  window.addEventListener('webmcp:tools-updated',refresh);
  registerEngelsizForumWebMCPTools({
   allowRemote:()=>Boolean(current.current.user&&!current.current.readOnly),
   authorizeRemote:async(name,args)=>{
    const ctx=current.current,account=ctx.user?.id;
    if(!account||ctx.readOnly)return false;
    const details=JSON.stringify(args,null,2);
    if(details.length>1800)return false;
    const accepted=await ctx.confirmAction({
     title:ctx.t('Canlı MCP isteğini onayla','Confirm live MCP request'),
     description:ctx.t('Bu tarayıcı aracı aşağıdaki girdileri EngelsizForum sunucusuna göndermek istiyor. Sunucu dış sağlayıcılar kullanabilir. Beklemediğiniz kişisel bilgileri paylaşmayın.','This browser tool requests sending the following inputs to the EngelsizForum server. The server may use external providers. Do not send unexpected personal information.')+'\n\n'+name+'\n'+details,
     actionLabel:ctx.t('İsteği gönder','Send request')
    });
    return accepted&&current.current.user?.id===account&&!current.current.readOnly;
   },
   onSearch:query=>current.current.router.push('/search?q='+encodeURIComponent(query)),
   onCategories:()=>current.current.router.push('/communities'),
   onToggleAccessibility:async(feature:AccessibilityFeature,enabled:boolean,signal?:AbortSignal)=>{
    const ctx=current.current,account=ctx.user?.id;
    // A live account preference must not change solely because a browser agent invoked a tool.
    if(!ctx.readOnly){
     const name={highContrast:ctx.t('Yüksek kontrast','High contrast'),dyslexicFont:ctx.t('Disleksi yazı tipi','Dyslexia font'),bionicReading:ctx.t('Biyonik okuma','Bionic reading'),reducedMotion:ctx.t('Azaltılmış hareket','Reduced motion'),largeCursor:ctx.t('Büyük imleç','Large cursor'),readingRuler:ctx.t('Okuma cetveli','Reading ruler')}[feature];
     if(!await ctx.confirmAction({title:ctx.t('Erişilebilirlik tercihini değiştir?','Change accessibility preference?'),description:name+': '+(enabled?ctx.t('Açık','On'):ctx.t('Kapalı','Off')),actionLabel:ctx.t('Uygula','Apply')}))return false;
    }
    if(signal?.aborted||current.current.user?.id!==account||current.current.readOnly!==ctx.readOnly)return false;
    current.current.settings.updateSettings({[feature]:enabled});return true;
   }
  });
  refresh();return()=>window.removeEventListener('webmcp:tools-updated',refresh);
 },[]);
 useEffect(()=>{if(path!=='/webmcp')setOpen(false)},[path]);
 const test=async()=>{if(busy)return;setBusy(true);try{setResult(JSON.stringify(await executeRegisteredWebMCPTool('engelsizforum_balthazard_calc',{rates:[40,20,10]}),null,2))}finally{setBusy(false)}};
 const showConnection=useCallback(()=>{setStatus(getWebMCPContextStatus());setOpen(true)},[]);
 return <WebMCPConnectionContext.Provider value={showConnection}>{children}
  <ModalSurface open={open} onClose={()=>setOpen(false)} label={t('Tarayıcı araçları','Browser tools')} className="ef-mcp-native-modal">
   <div className="ef-mcp-native-content"><h2>{t('Tarayıcı araçları','Browser tools')}</h2><p>{t('Yerel kayıtlar, tarayıcı tarafından kabul edilen kayıtlar ve sunucu MCP araçları ayrı kavramlardır.','Local registrations, native browser registrations and server MCP tools are separate concepts.')}</p>
    <dl className="ef-mcp-status-grid"><div><dt>{t('Yerel araçlar','Local tools')}</dt><dd>{status.toolCount}</dd></div><div><dt>{t('Yerleşik API','Native API')}</dt><dd>{status.nativeDocument||status.nativeNavigator?t('Algılandı','Detected'):t('Algılanmadı','Not detected')}</dd></div><div><dt>{t('Yerleşik kabul','Native accepted')}</dt><dd>{status.nativeRegistered}</dd></div></dl>
    <p className="ef-subtle">{status.nativePending?t('Kayıt bekleniyor.','Registration pending.'):status.nativeFailures?t('Bazı yerleşik kayıtlar kabul edilmedi; yerel araçlar kullanılabilir.','Some native registrations were rejected; local tools remain available.'):t('Yerel kayıtlar canlı ağ veya model çalıştırıldığını göstermez.','Local registration does not imply network or model execution.')}</p>
    <div className="ef-resource-actions"><button type="button" className="ef-primary" disabled={busy} onClick={()=>void test()}><Play size={16} aria-hidden="true"/>{t('Yerel Balthazard testi','Local combined-rate test')}</button><button type="button" className="ef-secondary" onClick={()=>setStatus(getWebMCPContextStatus())}><RefreshCw size={16} aria-hidden="true"/>{t('Yenile','Refresh')}</button></div>
    {result&&<pre className="ef-mcp-code" tabIndex={0} role="region" aria-label={t('Gerçek yerel test sonucu','Actual local test result')}>{result}</pre>}
    <div className="ef-resource-actions"><Link className="ef-text-link" href="/accessibility-settings" onClick={()=>setOpen(false)}>{t('Erişilebilirlik ayarları','Accessibility settings')}<ExternalLink size={16} aria-hidden="true"/></Link><button type="button" className="ef-secondary" onClick={()=>setOpen(false)}>{t('Kapat','Close')}</button></div>
   </div>
  </ModalSurface>{confirmationDialog}
 </WebMCPConnectionContext.Provider>;
}
