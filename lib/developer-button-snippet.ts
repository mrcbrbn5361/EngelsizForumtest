import type { CSSProperties } from 'react';

export type ButtonTheme='green'|'blue'|'dark'|'white';
export type ButtonSize='sm'|'md'|'lg';
export type ButtonLayout='split'|'solid'|'badge';
export type ButtonCodeType='html'|'react'|'svg'|'logo';
export type ButtonOptions={theme:ButtonTheme;size:ButtonSize;layout:ButtonLayout;locale:string;clientId:string;redirectUri:string};

const host='https://engelsizforum.com';
const colors={
 green:{background:'#007a52',color:'#ffffff',border:'#006644'},
 blue:{background:'#185886',color:'#ffffff',border:'#12466b'},
 dark:{background:'#0f172a',color:'#ffffff',border:'#1e293b'},
 white:{background:'#ffffff',color:'#0f172a',border:'#cbd5e1'},
};
const sizes={sm:{font:'12px',padding:'8px 12px',mark:24,wordmark:98},md:{font:'14px',padding:'10px 16px',mark:28,wordmark:112},lg:{font:'16px',padding:'12px 20px',mark:32,wordmark:128}};

export function developerButtonDesign({theme,size,layout,locale}:Pick<ButtonOptions,'theme'|'size'|'layout'|'locale'>){
 const {background,color,border}=colors[theme],s=sizes[size],en=locale==='en';
 const split=layout==='split',asset=split?'/favicon.png':'/brand/engelsizforum-logo.svg';
 const width=split?s.mark:s.wordmark,height=split?s.mark:Math.round(s.wordmark*36/196);
 const label=en?'Sign in':'ile giriş yap',accessibleLabel=en?'Sign in with EngelsizForum':'EngelsizForum ile giriş yap';
 const button:CSSProperties={display:'inline-flex',alignItems:'center',justifyContent:'center',flexWrap:'wrap',gap:'8px',minHeight:size==='lg'?'52px':'44px',maxWidth:'100%',padding:s.padding,borderRadius:'4px',border:'1px solid '+border,backgroundColor:background,color,fontFamily:'Arial, sans-serif',fontSize:s.font,fontWeight:600,textDecoration:'none',textAlign:'center',overflowWrap:'anywhere'};
 const image:CSSProperties={width:width+'px',height:height+'px',maxWidth:'100%',objectFit:'contain',flexShrink:0,...(layout==='badge'?{borderRight:'1px solid '+border,paddingRight:'6px',boxSizing:'content-box'}:{})};
 return {asset,width,height,label,accessibleLabel,showBrandText:split,button,image};
}

export function validDeveloperRedirect(value:string){
 try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.hash&&!u.username&&!u.password;}catch{return false;}
}

function authQuery(clientId:string,redirectUri:string,state:string){
 return new URLSearchParams({client_id:clientId,redirect_uri:redirectUri,response_type:'code',scope:'read',state});
}

export function authorizationTemplate(clientId:string,redirectUri:string){
 return host+'/api/oauth/authorize?'+authQuery(clientId.trim()||'YOUR_CLIENT_ID',validDeveloperRedirect(redirectUri)?redirectUri:'YOUR_REDIRECT_URI','PER_REQUEST_STATE').toString();
}

/** For the explicit consent screen test only; real application state is generated and verified by that application. */
export function consentPreviewHref(clientId:string,redirectUri:string,state:string){
 if(!clientId.trim()||!validDeveloperRedirect(redirectUri)||!state)return null;
 return '/oauth/authorize?'+authQuery(clientId,redirectUri,state).toString();
}

const htmlEscape=(value:string)=>value.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const css=(style:CSSProperties)=>Object.entries(style).map(([k,v])=>k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())+':'+v).join(';');

export function developerButtonSnippet(type:ButtonCodeType,options:ButtonOptions){
 const d=developerButtonDesign(options),en=options.locale==='en';
 const template=authorizationTemplate(options.clientId,options.redirectUri);
 const instructions=en?'Build the authorization URL on your server with fresh, session-bound state. Verify that state in your callback. Replace AUTHORIZATION_URL with the resulting URL.':'Yetkilendirme URL’sini sunucunuzda oturuma bağlı yeni state ile oluşturun. Callback’te state doğrulayın. AUTHORIZATION_URL yerine oluşturulan URL’yi koyun.';
 const fullLabel=htmlEscape(d.accessibleLabel),brandLabel=d.showBrandText?'EngelsizForum ':'';
 if(type==='html')return `<!-- ${instructions}
Template: ${template} -->
<a href="{{AUTHORIZATION_URL}}" aria-label="${fullLabel}" style="${css(d.button)}">
  <img src="${host+d.asset}" alt="" width="${d.width}" height="${d.height}" style="${css(d.image)}"/>
  <span>${brandLabel}${htmlEscape(d.label)}</span>
</a>`;
 if(type==='react')return `// ${instructions}
// Template: ${template}
export function LoginWithEngelsizForum({ authorizationUrl }) {
  return (
    <a href={authorizationUrl} aria-label=${JSON.stringify(d.accessibleLabel)} style={${JSON.stringify(d.button,null,2)}}>
      <img src="${host+d.asset}" alt="" width={${d.width}} height={${d.height}} style={${JSON.stringify(d.image)}} />
      <span>${brandLabel}${htmlEscape(d.label)}</span>
    </a>
  );
}`;
 if(type==='svg')return `<!-- ${instructions}
Template: ${template}
${en?'Hosted image: Turkish text and fixed 250×44 layout.':'Barındırılan görsel: Türkçe metin, sabit 250×44 düzen.'} -->
<a href="{{AUTHORIZATION_URL}}" aria-label="${fullLabel}">
  <img src="${host}/api/brand/button?theme=${options.theme}&amp;text=full" alt="" width="250" height="44" />
</a>`;
 return BRAND_WORDMARK_SVG;
}

const BRAND_WORDMARK_SVG="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 196 36\" width=\"196\" height=\"36\">\n  <rect width=\"196\" height=\"36\" rx=\"3\" fill=\"#185886\"/>\n  <g font-family=\"-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif\">\n    <!-- ENGELS (Beyaz, Kalın) -->\n    <text x=\"12\" y=\"25.5\" fill=\"#FFFFFF\" font-size=\"21\" font-weight=\"900\" letter-spacing=\"-0.3px\">ENGELS</text>\n    <!-- I (Beyaz, Kalın) -->\n    <text x=\"100.5\" y=\"25.5\" fill=\"#FFFFFF\" font-size=\"21\" font-weight=\"900\">I</text>\n    <!-- Cyan Nokta -->\n    <circle cx=\"104.5\" cy=\"10.5\" r=\"2.5\" fill=\"#38BDF8\"/>\n    <!-- Z (Beyaz, Kalın) -->\n    <text x=\"110.5\" y=\"25.5\" fill=\"#FFFFFF\" font-size=\"21\" font-weight=\"900\" letter-spacing=\"-0.3px\">Z</text>\n    <!-- FORUM (Açık Camgöbeği, İnce/Hafif) -->\n    <text x=\"126\" y=\"25.5\" fill=\"#7DD3FC\" font-size=\"21\" font-weight=\"300\" letter-spacing=\"0.4px\">FORUM</text>\n  </g>\n</svg>";
