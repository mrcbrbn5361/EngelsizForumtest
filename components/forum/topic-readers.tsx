'use client';

import Link from 'next/link';
import { Eye } from 'lucide-react';
import { countReaders, type ReaderSummary } from '@/lib/topic-presence';
import { useUiText } from '@/hooks/use-ui-text';
import { useIntlLocale } from '@/hooks/use-locale-format';

/** Presence is intentionally not a live region: routine changes must not interrupt reading. */
export function TopicReaders({ summary }: { summary: ReaderSummary | null }) {
  const ui=useUiText(),locale=useIntlLocale(),number=new Intl.NumberFormat(locale);
  if (!summary) return null;
  const { members, hiddenMembers, guests } = summary,total=countReaders(summary);
  const others=[
    ...(hiddenMembers?[ui(`${number.format(hiddenMembers)} gizli üye`,`${number.format(hiddenMembers)} hidden ${hiddenMembers===1?'member':'members'}`)]:[]),
    ...(guests?[ui(`${number.format(guests)} misafir`,`${number.format(guests)} ${guests===1?'guest':'guests'}`)]:[])
  ];
  const otherText=new Intl.ListFormat(locale,{style:'long',type:'conjunction'}).format(others);
  return <section aria-labelledby="topic-readers-title" className="ef-topic-readers ef-panel p-4 space-y-2 min-w-0">
    <h2 id="topic-readers-title" className="flex items-center gap-2 font-semibold text-fg">
      <Eye size={19} aria-hidden="true" className="shrink-0 text-fg-3"/>
      <span>{ui('Bu konuyu şu an okuyanlar','Reading this discussion now')} ({number.format(total)})</span>
    </h2>
    {members.length>0&&<ul className="ef-reader-list flex flex-wrap gap-1" aria-label={ui('Adını gösteren üyeler','Members who show their names')}>
      {members.map(m=><li className="min-w-0 max-w-full" key={m.userId}><Link href={`/profile/${m.userId}`} className="ef-text-link inline-flex min-h-11 min-w-11 max-w-full items-center rounded-md px-2 py-1 [overflow-wrap:anywhere]">{m.username}</Link></li>)}
    </ul>}
    {otherText&&<p className="leading-relaxed text-fg-3">{otherText}</p>}
    {total===0&&<p className="text-fg-3">{ui('Şu anda okuyan görünmüyor.','No readers are shown right now.')}</p>}
  </section>;
}
