'use client';

import { Lock, Pin, CheckCircle2, MessageSquare, Eye } from 'lucide-react';
import Link from 'next/link';
import { useTranslations,useLocale } from 'next-intl';
import { UserAvatar } from '@/components/ui/user-avatar';
import { categoryLabel } from '@/lib/category-labels';
export interface ForumThread {
  id:string;title:string;created_at:string;is_pinned?:boolean;is_locked?:boolean;is_solved?:boolean;
  author?:{id?:string;username?:string;avatar_url?:string|null}|null;
  category?:{id?:string;name?:string;slug?:string}|null;
  replyCount:number;viewCount:number;
}
export default function ClassicThreadRow({topic}:{topic:ForumThread}){
  const t=useTranslations('forum.threadRow'),locale=useLocale();
  const authorName=topic.author?.username||t('anonymous');
  const date=Number.isNaN(Date.parse(topic.created_at))?null:new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(topic.created_at));
  const number=new Intl.NumberFormat(locale);
  return <article className="ef-thread-record" aria-labelledby={`thread-title-${topic.id}`}>
    <UserAvatar src={topic.author?.avatar_url} username={topic.author?.username} size="sm" decorative/>
    <div className="ef-thread-main">
      <div className="ef-thread-flags">
        {topic.is_pinned&&<span><Pin size={13} aria-hidden="true"/>{t('pinned')}</span>}
        {topic.is_solved&&<span><CheckCircle2 size={13} aria-hidden="true"/>{t('solved')}</span>}
        {topic.is_locked&&<span><Lock size={13} aria-hidden="true"/>{t('locked')}</span>}
      </div>
      <h3 id={`thread-title-${topic.id}`}><Link className="ef-topic-link" href={`/discussions/${topic.id}`}>{topic.title}</Link></h3>
      <div className="ef-topic-meta">
        {topic.category?.slug&&<Link href={`/category/${topic.category.slug}`}>{categoryLabel(topic.category,locale).name}</Link>}
        {topic.author?.id?<Link href={`/profile/${topic.author.id}`}>@{authorName}</Link>:<span>{authorName}</span>}
        {date&&<time dateTime={topic.created_at}>{date}</time>}
      </div>
    </div>
    <dl className="ef-thread-stats"><div><dt><MessageSquare size={14} aria-hidden="true"/>{t('replies')}</dt><dd>{number.format(topic.replyCount||0)}</dd></div><div><dt><Eye size={14} aria-hidden="true"/>{t('views')}</dt><dd>{number.format(topic.viewCount||0)}</dd></div></dl>
  </article>;
}
