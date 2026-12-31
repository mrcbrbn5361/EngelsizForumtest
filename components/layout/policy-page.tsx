import Link from 'next/link';
import { ResourcePage, ResourceSection } from './resource-page';
import { Mail } from 'lucide-react';
export function PolicyPage({locale,title,description,eyebrow,sections,contact}:{
 locale:string;title:string;description:string;eyebrow:string;sections:{title:string;body:string}[];contact:string;
}){
 const en=locale==='en';
 return <ResourcePage locale={locale} title={title} description={description} eyebrow={eyebrow}>
  <div className="ef-policy-layout">
   <aside className="ef-resource-article ef-policy-contents"><h2>{en?'On this page':'Bu sayfada'}</h2><nav aria-label={en?'Contents':'İçindekiler'}>{sections.map((item,index)=><Link key={item.title} className="ef-sidebar-link" href={'#section-'+(index+1)}>{item.title}</Link>)}<Link className="ef-sidebar-link" href="#contact">{en?'Contact':'İletişim'}</Link></nav></aside>
   <div className="ef-policy-body">{sections.map((section,index)=><article key={section.title} id={'section-'+(index+1)} className="ef-resource-article"><h2>{section.title}</h2><p>{section.body}</p></article>)}
    <article className="ef-resource-article" id="contact"><h2>{en?'Contact':'İletişim'}</h2><p>{contact}</p><a className="ef-text-link" href="mailto:miracbirben@gmail.com"><Mail size={17}/>miracbirben@gmail.com</a></article>
   </div>
  </div>
 </ResourcePage>;
}
