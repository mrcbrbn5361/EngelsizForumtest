'use client';

import { Lock, Pin, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { useTranslations } from 'next-intl';
import { useDateLocale } from '@/hooks/use-locale-format';

interface ClassicThreadRowProps {
  topic: {
    id: string;
    title: string;
    author: {
      id: string;
      username: string;
      avatar_url?: string;
    };
    created_at: string;
    is_pinned: boolean;
    is_locked: boolean;
    replyCount: number;
    viewCount: number;
    lastReply?: {
      author: string;
      date: string;
    };
  };
}

export default function ClassicThreadRow({ topic }: ClassicThreadRowProps) {
  const t = useTranslations('forum.threadRow');
  const dateLocale = useDateLocale();
  const authorName = topic.author?.username || t('anonymous');

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 py-3.5 border-b border-line hover:bg-surface-raised/60 px-3 -mx-3 rounded-md transition-colors group">
      {/* Title & Author Info */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          {topic.is_pinned && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase font-semibold text-amber-300 light:text-amber-800 bg-amber-950/40 light:bg-amber-50/40 border border-amber-700/50 px-1.5 py-0.5 rounded">
              <Pin size={11} className="fill-amber-300 light:fill-amber-800" /> {t('pinned')}
            </span>
          )}
          {topic.is_locked && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase font-semibold text-fg-3 bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded">
              <Lock size={11} /> {t('locked')}
            </span>
          )}
          <Link 
            href={`/discussions/${topic.id}`} 
            className="text-sm sm:text-base font-semibold text-fg group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors block"
          >
            {topic.title}
          </Link>
        </div>

        <div className="flex items-center gap-2 text-xs text-fg-4">
          <span className="font-semibold text-indigo-400 light:text-indigo-700">@{authorName}</span>
          <span className="text-fg-6">&middot;</span>
          <span className="font-mono text-fg-4">{formatDistanceToNow(new Date(topic.created_at), { addSuffix: true, locale: dateLocale })}</span>
        </div>
      </div>

      {/* Stats - Clear Numbers */}
      <div className="flex items-center gap-6 shrink-0 text-right self-end sm:self-center font-mono">
        <div>
          <div className="text-sm font-semibold text-fg-1 tabular-nums">
            {topic.replyCount}
          </div>
          <div className="text-[10px] uppercase font-bold text-fg-4">
            {t('replies')}          </div>
        </div>

        <div>
          <div className="text-sm font-semibold text-fg-1 tabular-nums">
            {topic.viewCount}
          </div>
          <div className="text-[10px] uppercase font-bold text-fg-4">
            {t('views')}          </div>
        </div>

        <Link 
          href={`/discussions/${topic.id}`}
          className="p-1 rounded text-fg-4 group-hover:text-fg transition-colors"
          aria-label={t('goToTopic', { title: topic.title })}
        >
          <ChevronRight size={18} />
        </Link>
      </div>
    </div>
  );
}
