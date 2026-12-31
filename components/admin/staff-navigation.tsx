'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {ShieldCheck,MessageSquare,Users,FolderTree,Code2} from 'lucide-react';
import {useUiText} from '@/hooks/use-ui-text';
export function StaffNavigation({role}:{role:'admin'|'moderator'}){
 const path=usePathname(),ui=useUiText();
 const items=[{href:'/admin',label:ui('Genel bakış','Overview'),Icon:ShieldCheck},{href:'/admin/content',label:ui('Moderasyon','Moderation'),Icon:MessageSquare},...(role==='admin'?[{href:'/admin/users',label:ui('Üyeler','Members'),Icon:Users},{href:'/admin/categories',label:ui('Kategoriler','Categories'),Icon:FolderTree}]:[]),{href:'/developers',label:ui('Geliştirici merkezi','Developer centre'),Icon:Code2}];
 return <nav className="ef-workspace-nav ef-staff-nav" aria-label={ui('Yönetim gezinmesi','Staff navigation')}>{items.map(({href,label,Icon})=><Link href={href} key={href} aria-current={path===href?'page':undefined}><Icon size={17} aria-hidden="true"/>{label}</Link>)}</nav>
}
