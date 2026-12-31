'use client';

import {useState} from 'react';
import {WidgetDemo,WidgetPosition,WidgetConfig,defaultWidgetColor,htmlWidgetCode,useWidgetOrigin,validWidgetColor} from '@/components/developer/widget-demo';
import Link from 'next/link';
import {useLocale} from 'next-intl';
import {Accessibility, Code2, Copy, Check, Download, Terminal, X} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
import {ResourcePage,ResourceSection} from '@/components/layout/resource-page';

const baseUrl='https://engelsizforum.com';

const mcpSnippet=`const response = await fetch('${baseUrl}/api/mcp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0',
    method: 'tools/call',
    params: {
      name: 'engelsizforum_balthazard_calc',
      arguments: { rates: [40, 20, 10] }
    },
    id: 1
  })
});
if (!response.ok) throw new Error(` + '`HTTP ${response.status}`' + `);
const result = await response.json();
if (result.error) throw new Error(result.error.message);
console.log(result.result);`;

export default function WidgetsPortalPage(){
 const t=useUiText(),locale=useLocale(),en=locale==='en';
 const currentOrigin=useWidgetOrigin();
 const [target,setTarget]=useState<'preview'|'production'>('preview'),[position,setPosition]=useState<WidgetPosition>('bottom-right'),[color,setColor]=useState(defaultWidgetColor),[lang,setLang]=useState<'tr'|'en'>(en?'en':'tr');
 const config:WidgetConfig={position,color:validWidgetColor(color)?color:defaultWidgetColor,lang};
 const scriptTag=htmlWidgetCode(target==='preview'?(currentOrigin||baseUrl):baseUrl,config);
 const [demo,setDemo]=useState(false),[feedback,setFeedback]=useState<{kind:'html'|'mcp';success:boolean}|null>(null);
 const copy=async(kind:'html'|'mcp',value:string)=>{try{await navigator.clipboard.writeText(value);setFeedback({kind,success:true})}catch{setFeedback({kind,success:false})}};
 const download=(name:string,value:string)=>{const url=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const codeSection=(kind:'html'|'mcp',value:string,title:string,description:string,name:string)=><ResourceSection title={title}><article className="ef-resource-article"><p>{description}</p><pre className="ef-monitor-code" role="region" tabIndex={0} aria-label={title}><code>{value}</code></pre><div className="ef-resource-actions"><button type="button" className="ef-profile-secondary" onClick={()=>void copy(kind,value)}>{feedback?.kind===kind&&feedback.success?<Check size={16} aria-hidden="true"/>:<Copy size={16} aria-hidden="true"/>}{t('Kodu kopyala','Copy code')}</button><button type="button" className="ef-profile-secondary" onClick={()=>download(name,value)}><Download size={16} aria-hidden="true"/>{t('Dosyayı indir','Download file')}</button></div><p role="status">{feedback?.kind===kind?(feedback.success?t('Kod panoya kopyalandı.','Code copied to clipboard.'):t('Kopyalanamadı. Kodu seçerek kopyalayabilirsiniz.','Could not copy. Select the code to copy it manually.')):''}</p></article></ResourceSection>;
 return <ResourcePage locale={locale} eyebrow={t('Geliştirici araçları','Developer tools')} title={t('Erişilebilirlik ve WebMCP widget’ı','Accessibility & WebMCP widget')} description={t('Web sitenize erişilebilirlik seçenekleri ekleyin; MCP araçlarını uyumlu bir istemciyle kullanın.','Add accessibility options to your website and use MCP tools in a compatible client.')}>
 <div className="ef-resource-actions"><button type="button" className="ef-profile-secondary" aria-expanded={demo} aria-controls="widget-demo" onClick={()=>setDemo(!demo)}>{demo?<X size={18} aria-hidden="true"/>:<Accessibility size={18} aria-hidden="true"/>}{demo?t('Denemeyi kapat','Close demo'):t('Canlı widget’ı dene','Test the live widget')}</button><Link className="ef-profile-secondary" href="/developers"><Code2 size={18} aria-hidden="true"/>{t('Geliştirici merkezi','Developer center')}</Link><Link className="ef-profile-secondary" href="/webmcp"><Terminal size={18} aria-hidden="true"/>{t('MCP araçlarını keşfet','Explore MCP tools')}</Link></div>

 <ResourceSection title={t('Neler sunar?','What is included?')}><dl className="ef-resource-article ef-widget-features"><div><dt>{t('Erişilebilirlik seçenekleri','Accessibility options')}</dt><dd>{t('Sesli okuma, metin ölçeği, yüksek kontrast, okuma cetveli ve bağlantı vurgulama.','Read aloud, text scaling, high contrast, a reading ruler and link highlighting.')}</dd></div><div><dt>{t('Hafif entegrasyon','Lightweight integration')}</dt><dd>{t('Bağımsız JavaScript. WordPress, React ve diğer sitelerde kendi temanızla test edin.','Standalone JavaScript. Test with your own theme on WordPress, React and other sites.')}</dd></div><div><dt>{t('MCP bağlantısı','MCP connection')}</dt><dd>{t('Uyumlu istemciler JSON-RPC araçlarını keşfedebilir. Yetki gerektiren çağrılar kendi izinlerine tabidir.','Compatible clients can discover JSON-RPC tools. Calls requiring authorization remain subject to their permissions.')}</dd></div></dl></ResourceSection>
 <ResourceSection title={t('Widget oluştur','Build your widget')}><div className="ef-resource-article space-y-3"><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <label className="grid gap-1 text-sm">{t('Düğme konumu','Button position')}<select className="min-h-11 rounded border border-line bg-surface px-3 text-fg" value={position} onChange={e=>setPosition(e.target.value as WidgetPosition)}><option value="bottom-right">{t('Sağ alt','Bottom right')}</option><option value="bottom-left">{t('Sol alt','Bottom left')}</option><option value="top-right">{t('Sağ üst','Top right')}</option><option value="top-left">{t('Sol üst','Top left')}</option></select></label>
 <label className="grid gap-1 text-sm">{t('Widget dili','Widget language')}<select className="min-h-11 rounded border border-line bg-surface px-3 text-fg" value={lang} onChange={e=>setLang(e.target.value as 'tr'|'en')}><option value="tr">Türkçe</option><option value="en">English</option></select></label>
 <label className="grid gap-1 text-sm">{t('Widget rengi','Widget color')}<input className="min-h-11 w-full rounded border border-line bg-surface text-fg" type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
 <label className="grid gap-1 text-sm">{t('Kurulum bağlantısı','Install source')}<select className="min-h-11 rounded border border-line bg-surface px-3 text-fg" value={target} onChange={e=>setTarget(e.target.value as 'preview'|'production')}><option value="preview">{t('Bu sürüm / önizleme','This version / preview')}</option><option value="production">{t('Canlı site (kararlı)','Production site (stable)')}</option></select></label>
 </div><p>{target==='preview'?t('Kod bu sürümü kullanır. Korumalı önizlemeler dış sitelerde oturum gerektirebilir.','Code uses this version. Protected previews may require authentication on external sites.'):t('Kod canlı sürümü kullanır; burada denenmekte olan değişiklikler canlıya henüz geçmemiş olabilir.','Code uses production; changes tested here may not yet be live.')}</p><button type="button" className="ef-profile-secondary" onClick={()=>setDemo(true)}>{t('Yapılandırmayı önizle','Preview configuration')}</button></div></ResourceSection>
 <section id="widget-demo" hidden={!demo} className="ef-resource-article"><h2>{t('Bağımsız deneme alanı','Isolated demo')}</h2><p>{t('Örnek sitede gerçek widget’ı deneyin. Bu alan forum ayarlarınızı değiştirmez.','Try the real widget on a sample site. This area does not change your forum preferences.')}</p>{demo&&<WidgetDemo config={config}/>}</section>
 {codeSection('html',scriptTag,t('HTML entegrasyonu','HTML integration'),t('Web sitenizin kapanış body etiketinden önce ekleyin. Entegrasyonun erişilebilirlik uyumunu otomatik olarak garanti etmediğini unutmayın.','Add before your website’s closing body tag. Integration does not automatically guarantee accessibility conformance.'),'engelsizforum-widget.html')}
 {codeSection('mcp',mcpSnippet,t('MCP JavaScript örneği','MCP JavaScript example'),t('Mevcut Balthazard aracını çağıran örnek. Sonucu hukuki hak kazanma kararı olarak kullanmayın.','An example calling the existing combined-rate tool. The result is not an official eligibility decision.'),'engelsizforum-mcp.js')}
 </ResourcePage>
}
