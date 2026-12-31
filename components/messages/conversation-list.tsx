'use client';

import React, { useState } from 'react';
import { Profile } from '@/types/database';
import { UserAvatar } from '@/components/ui/user-avatar';
import { isUserOnline } from '@/lib/presence';
import { formatDistanceToNow } from 'date-fns';
import { useTranslations } from 'next-intl';
import { useDateLocale } from '@/hooks/use-locale-format';
import { useUiText } from '@/hooks/use-ui-text';
import { MessageSquare, Search, Plus } from 'lucide-react';

export type ConversationMember = Pick<Profile, 'id'|'username'|'full_name'|'avatar_url'> & Partial<Pick<Profile,'last_seen_at'>>;

export interface ConversationItem {
  id: string;
  updated_at: string;
  last_message?: {
    content: string;
    created_at: string;
    sender_id?: string;
    message_type?: string;
    is_voice_message?: boolean;
  } | null;
  other_user: ConversationMember | null;
  unread_count: number;
}

interface ConversationListProps {
  conversations: ConversationItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
  loading: boolean;
  onStartNewChat?: () => void;
  unavailable?: boolean;
  readOnly?: boolean;
}

export function ConversationList({ conversations, selectedId, onSelect, loading, onStartNewChat, unavailable, readOnly }: ConversationListProps) {
  const t = useTranslations('cookie.messages.list');
  const ui = useUiText();
  const dateLocale = useDateLocale();
  const [searchQuery, setSearchQuery] = useState('');
  const q = searchQuery.trim().toLocaleLowerCase();
  const filteredConversations = conversations.filter(conv => {
    if (!q) return true;
    return [conv.other_user?.full_name, conv.other_user?.username, conv.last_message?.content]
      .some(value => (value || '').toLocaleLowerCase().includes(q));
  });
  if (loading && conversations.length === 0) {
    return <div className="space-y-3 p-3" role="status" aria-label={t('loadingLabel')}>
      {[...Array(4)].map((_, i) => <div key={i} aria-hidden="true" className="flex items-center gap-3 motion-safe:animate-pulse p-3 rounded-lg bg-surface-hover border border-line">
        <div className="size-10 rounded-full bg-surface-raised shrink-0"/>
        <div className="flex-1 space-y-2"><div className="h-3 w-1/3 bg-surface-raised rounded"/><div className="h-3 w-2/3 bg-surface-raised rounded"/></div>
      </div>)}
    </div>;
  }
  return <div className="msp-list-content">
    <div className="flex items-center gap-2 p-3 border-b border-line shrink-0">
      <label className="msp-search">
        <Search size={16} aria-hidden="true"/>
        <input type="search" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)}
          placeholder={t('searchPlaceholder')} aria-label={t('searchLabel')}/>
      </label>
    </div>
    {unavailable ? <p className="msp-list-empty">{ui('Yenileyerek tekrar deneyebilirsiniz.', 'Refresh to try again.')}</p> : conversations.length === 0 ?
      <div className="msp-state"><MessageSquare size={27} aria-hidden="true"/><h2>{t('emptyTitle')}</h2>
        <p>{readOnly ? ui('Bu hesapta görüntülenecek mevcut bir sohbet yok.', 'This account has no existing conversations to view.') : t('emptyDescription')}</p>
        {onStartNewChat && <button type="button" className="msp-primary" onClick={onStartNewChat}><Plus size={16} aria-hidden="true"/>{t('startChat')}</button>}
      </div> : filteredConversations.length === 0 ? <p className="msp-list-empty" role="status">{t('noResults')}</p> :
      <ul className="msp-list-scroll" aria-label={t('listLabel')}>
        {filteredConversations.map(conv => {
          const displayName = conv.other_user?.full_name || conv.other_user?.username || t('deletedUser');
          const date = conv.updated_at ? new Date(conv.updated_at) : null;
          const time = date && !isNaN(date.getTime()) ? formatDistanceToNow(date,{addSuffix:true,locale:dateLocale}) : '';
          const last = conv.last_message;
          const voice = last?.is_voice_message || last?.message_type === 'audio' || last?.message_type === 'voice' || last?.content === '🎤 Sesli Mesaj' || last?.content === 'Sesli Mesaj';
          return <li key={conv.id}>
            <button type="button" className="msp-conversation" aria-pressed={selectedId===conv.id} onClick={()=>onSelect(conv.id)}>
              <UserAvatar src={conv.other_user?.avatar_url} username={conv.other_user?.username} name={displayName}
                size="md" isOnline={isUserOnline(conv.other_user?.last_seen_at)}/>
              <div className="msp-conversation-details">
                <strong>{displayName}</strong>
                <p>{voice ? ui('Sesli mesaj', 'Voice message') : last?.content || t('chatStarted')}</p>
                {time && <time dateTime={date?.toISOString()}>{time}</time>}
              </div>
              {conv.unread_count > 0 && <span className="min-w-5 px-1.5 py-0.5 bg-indigo-700 rounded-full text-white text-xs"
                aria-label={ui(`${conv.unread_count} okunmamış mesaj`,`${conv.unread_count} unread messages`)}>{conv.unread_count>99?'99+':conv.unread_count}</span>}
            </button>
          </li>;
        })}
      </ul>}
  </div>;
}
