'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ConversationList, type ConversationItem } from '@/components/messages/conversation-list';
import { ChatBox } from '@/components/messages/chat-box';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { AlertCircle, MessageSquare, Loader2, Plus, RefreshCw, Search, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createOrGetConversationAction, getUserConversationsAction } from '@/app/actions';
import { UserAvatar } from '@/components/ui/user-avatar';
import { useUiText } from '@/hooks/use-ui-text';

type Member = { id: string; username: string; full_name: string | null; avatar_url: string | null };
const searchableFields = 'id,username,full_name,avatar_url';

function LoadingState({ text }: { text: string }) {
  return <div className="msp-state" role="status"><Loader2 className="motion-safe:animate-spin" size={26} aria-hidden="true"/><p>{text}</p></div>;
}

export function MessagesScreen({ readOnly }: { readOnly: boolean }) {
  const t = useTranslations('cookie.messages.page');
  const {user,readOnly:accountReadOnly}=useAuth();
  return (
    <Suspense fallback={<LoadingState text={t('loadingMessages')} />}>
      <MessagesContent key={user?.id||'anonymous'} readOnly={readOnly||accountReadOnly} />
    </Suspense>
  );
}

function MessagesContent({ readOnly }: { readOnly: boolean }) {
  const t = useTranslations('cookie.messages.page');
  const ui = useUiText();
  const rawTarget=useSearchParams()?.get('userId')?.trim();
  const targetUserId=rawTarget&&rawTarget.length<=120?rawTarget:null;
  const returnTo='/messages'+(targetUserId?'?'+new URLSearchParams({userId:targetUserId}).toString():'');
  const { user, profile, loading: authLoading } = useAuth();
  const userId = user?.id;
  const [conversationOwner, setConversationOwner] = useState<string | undefined>(undefined);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [showListOnMobile, setShowListOnMobile] = useState(true);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [searchMemberQuery, setSearchMemberQuery] = useState('');
  const [searchedProfiles, setSearchedProfiles] = useState<Member[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [starting, setStarting] = useState(false);
  const requestId = useRef(0);
  const initializedTarget = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const clickedChatRef = useRef<HTMLElement | null>(null);
  const currentUserRef = useRef(userId);
  const startingRef = useRef(false);
  const drafts = useRef(new Map<string,string>());
  currentUserRef.current = userId;

  const chooseConversation = useCallback((id: string) => {
    setSelectedConvId(id);
    setShowListOnMobile(false);
  }, []);

  const initiateDirectConversation = useCallback(async (targetId: string) => {
    if (!userId || !targetId || targetId === userId || readOnly || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    try {
      const res = await createOrGetConversationAction(targetId, userId);
      if (currentUserRef.current !== userId) return;
      if (!res.success || !res.conversationId) {
        toast.error(t('toast.startFailed'));
        return;
      }
      const conversationId = res.conversationId;
      setConversations(prev => prev.some(c => c.id === conversationId) ? prev : [{
        id: conversationId,
        updated_at: new Date().toISOString(),
        other_user: res.otherUser ?? null,
        last_message: null,
        unread_count: 0,
      }, ...prev]);
      chooseConversation(conversationId);
      setNewChatOpen(false);
      if (res.isNew) toast.success(t('toast.chatOpened', { name: res.otherUser?.full_name || res.otherUser?.username || '' }));
    } catch {
      if (currentUserRef.current === userId) toast.error(t('toast.startError'));
    } finally {
      startingRef.current = false;
      if(currentUserRef.current===userId)setStarting(false);
    }
  }, [userId, readOnly, chooseConversation, t]);

  const refreshList = useCallback(async (showLoading = true) => {
    if (!userId||currentUserRef.current!==userId) return;
    const request = ++requestId.current;
    if (showLoading) setLoading(true);
    setListError(false);
    try {
      const res = await getUserConversationsAction(userId);
      if (request !== requestId.current || currentUserRef.current !== userId) return;
      // Do not fall back to reading entire message/profile tables in the browser.
      // The server verifies conversation membership and owns list retrieval.
      if (!res.success || !Array.isArray(res.conversations)) throw new Error('Conversation retrieval failed');
      setConversations(res.conversations);
    } catch {
      if (request === requestId.current && currentUserRef.current === userId) setListError(true);
    } finally {
      if (request === requestId.current && currentUserRef.current === userId) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    currentUserRef.current=userId;
    initializedTarget.current = null;
    setConversationOwner(userId);
    setConversations([]);
    drafts.current.clear();
    setSelectedConvId(null);
    setShowListOnMobile(true);
    setNewChatOpen(false);
    setListError(false);
    setLoading(Boolean(userId));
    if (userId) void refreshList();
    const onFocus = () => void refreshList(false);
    window.addEventListener('focus', onFocus);
    return () => {
      currentUserRef.current=undefined;
      requestId.current += 1;
      window.removeEventListener('focus', onFocus);
    };
  }, [userId, refreshList]);

  useEffect(() => {
    if(!targetUserId){initializedTarget.current=null;return;}
    if (!userId || loading || listError || initializedTarget.current === targetUserId) return;
    const existing = conversations.find(c =>
      c.other_user?.id === targetUserId || c.other_user?.username?.toLowerCase() === targetUserId.toLowerCase());
    if (existing){initializedTarget.current=targetUserId;chooseConversation(existing.id);}
    else if (!readOnly){initializedTarget.current=targetUserId;void initiateDirectConversation(targetUserId);}
  }, [userId, targetUserId, loading, listError, conversations, chooseConversation, initiateDirectConversation, readOnly]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (newChatOpen && !dialog.open) {
      dialog.showModal();
      searchRef.current?.focus();
    } else if (!newChatOpen && dialog.open) {
      dialog.close();
    }
  }, [newChatOpen]);

  useEffect(() => {
    if (!newChatOpen || !userId || readOnly) return;
    let cancelled = false;
    const q = searchMemberQuery.trim().slice(0, 80);
    setSearchedProfiles([]);
    setSearchError(false);
    if (!q) {
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        // Use typed filters instead of constructing raw PostgREST OR syntax from
        // member-entered text. Retrieve display fields only.
        const literal = q.replace(/[\\%_]/g, '\\$&');
        const [byUsername, byName] = await Promise.all([
          supabase.from('profiles').select(searchableFields).neq('id', userId).ilike('username', `%${literal}%`).limit(8),
          supabase.from('profiles').select(searchableFields).neq('id', userId).ilike('full_name', `%${literal}%`).limit(8),
        ]);
        if (cancelled) return;
        if (byUsername.error || byName.error) throw new Error('Member search failed');
        const matches = new Map<string, Member>();
        for (const member of [...(byUsername.data || []), ...(byName.data || [])]) matches.set(member.id, member);
        setSearchedProfiles([...matches.values()].slice(0, 8));
      } catch {
        if (!cancelled) setSearchError(true);
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchMemberQuery, userId, newChatOpen, readOnly]);

  const openNewChat = () => {
    if (readOnly) return;
    setSearchMemberQuery('');
    setSearchedProfiles([]);
    setSearchError(false);
    setNewChatOpen(true);
  };

  const selectedConversation = conversations.find(c => c.id === selectedConvId);
  useEffect(()=>{
    if(!loading&&!listError&&selectedConvId&&!selectedConversation){
      setSelectedConvId(null);setShowListOnMobile(true);
    }
  },[loading,listError,selectedConvId,selectedConversation]);
  useEffect(()=>{
    if(!showListOnMobile&&selectedConvId&&window.matchMedia('(max-width: 899px)').matches){
      requestAnimationFrame(()=>document.querySelector<HTMLElement>('.msp-chat-header h2')?.focus());
    }
  },[showListOnMobile,selectedConvId]);
  const activeProfile = profile&&profile.id===userId ? profile : (user ? {
    id: user.id,
    username: user.user_metadata?.username || user.email?.split('@')[0] || ui('Üye','Member'),
    full_name: user.user_metadata?.full_name || null,
    avatar_url: user.user_metadata?.avatar_url || null,
    role: 'user' as const,
    level: 1, xp: 0, reputation_points: 0, bio: null,
    is_verified: false, accessibility_prefs: null, updated_at: new Date().toISOString(),
  } : null);

  if (authLoading || (userId && userId !== conversationOwner)) return <LoadingState text={t('checkingSession')} />;
  if (!user || !activeProfile) {
    return <section className="msp-page msp-login">
      <div className="msp-card msp-state">
        <div className="msp-icon"><MessageSquare size={28} aria-hidden="true"/></div>
        <h1>{t('title')}</h1>
        <p>{t('loginPrompt')}</p>
        <Link href={'/login?returnTo='+encodeURIComponent(returnTo)} className="msp-primary">{t('login')}</Link>
      </div>
    </section>;
  }

  return <section className="msp-page">
    <header className="msp-header">
      <div>
        <div className="msp-eyebrow"><MessageSquare size={16} aria-hidden="true"/>{ui('Topluluk iletişimi', 'Community communication')}</div>
        <h1>{t('title')}</h1>
        <p>{ui('Üyelerle olan bire bir konuşmalarınızı tek ekrandan yönetin.', 'Manage your direct conversations with members in one place.')}</p>
      </div>
      <div className="msp-actions">
        <button className="msp-secondary" type="button" onClick={() => void refreshList()} disabled={loading}><RefreshCw size={17} aria-hidden="true"/>{ui('Yenile', 'Refresh')}</button>
        {!readOnly && <button type="button" className="msp-primary" onClick={openNewChat}><Plus size={17} aria-hidden="true"/>{t('newMessage')}</button>}
      </div>
    </header>
    {readOnly && <div className="msp-notice" role="note"><ShieldCheck size={19} aria-hidden="true"/><div><strong>{ui('Salt okunur önizleme', 'Read-only preview')}</strong><p>{ui('Mevcut konuşmaları görüntüleyebilirsiniz. Gerçek kullanıcı verilerini korumak için yeni sohbet, mesaj ve ses kaydı gönderimi kapalıdır.', 'You can view existing conversations. New chats, messages and voice recordings are disabled to protect live user data.')}</p></div></div>}

    {readOnly&&targetUserId&&!loading&&!listError&&!conversations.some(c=>c.other_user?.id===targetUserId||c.other_user?.username?.toLowerCase()===targetUserId.toLowerCase())&&<div className="msp-notice" role="status"><MessageSquare size={19} aria-hidden="true"/><p>{ui('Bu kişiye ait mevcut bir konuşma bulunamadı. Yeni sohbet önizlemede oluşturulamaz.','No existing conversation with this member was found. A new chat cannot be created in preview.')}</p></div>}

    <div className={`msp-card msp-workspace ${showListOnMobile ? 'msp-show-list' : 'msp-show-chat'}`}>
      <aside className="msp-listpane" aria-label={t('conversations')}>
        <div className="msp-pane-title"><h2 tabIndex={-1}>{t('conversations')}</h2><span>{conversations.length}</span></div>
        {listError && <div className="msp-inline-error" role="alert"><AlertCircle size={18} aria-hidden="true"/><div>{ui('Konuşmalar yüklenemedi.', 'Could not load conversations.')} <button type="button" className="msp-text-button" onClick={() => void refreshList()}>{ui('Tekrar dene', 'Retry')}</button></div></div>}
        <ConversationList conversations={conversations} selectedId={selectedConvId || undefined}
          onSelect={id => { clickedChatRef.current = document.activeElement as HTMLElement; chooseConversation(id); }}
          onStartNewChat={readOnly ? undefined : openNewChat} loading={loading}
          unavailable={listError && conversations.length === 0} readOnly={readOnly}/>
      </aside>
      <div className="msp-chatpane">
        {selectedConversation ? <ChatBox key={selectedConversation.id} conversationId={selectedConversation.id}
          currentUserProfile={activeProfile} otherUser={selectedConversation.other_user} readOnly={readOnly}
          initialDraft={drafts.current.get(selectedConversation.id)||''}
          onDraftChange={text=>{if(currentUserRef.current!==userId)return;if(text)drafts.current.set(selectedConversation.id,text);else drafts.current.delete(selectedConversation.id)}}
          onMessagesChanged={() => void refreshList(false)}
          onBack={() => { setShowListOnMobile(true); requestAnimationFrame(() => clickedChatRef.current?.isConnected?clickedChatRef.current.focus():document.querySelector<HTMLElement>('.msp-listpane h2')?.focus()); }}/>
          : <div className="msp-state"><div className="msp-icon"><MessageSquare size={28} aria-hidden="true"/></div><h2>{t('selectChat')}</h2>
          <p>{readOnly ? ui('Görüntülemek için mevcut bir konuşmayı seçin.', 'Select an existing conversation to view it.') : t('selectChatDescription')}</p>
          {!readOnly && <button className="msp-primary" type="button" onClick={openNewChat}>{t('startChat')}</button>}</div>}
      </div>
    </div>

    <dialog ref={dialogRef} className="msp-dialog" aria-labelledby="new-chat-heading"
      onCancel={() => setNewChatOpen(false)} onClose={() => setNewChatOpen(false)}>
      <div className="msp-dialog-head"><h2 id="new-chat-heading">{t('newChatTitle')}</h2>
        <button type="button" className="msp-icon-button" aria-label={t('close')} onClick={() => setNewChatOpen(false)}><X size={20}/></button>
      </div>
      <label className="msp-search"><Search size={18} aria-hidden="true"/><input ref={searchRef} type="search" value={searchMemberQuery}
        onChange={e => setSearchMemberQuery(e.target.value)} aria-label={t('memberSearchPlaceholder')} placeholder={t('memberSearchPlaceholder')} maxLength={80}/></label>
      <div className="msp-search-results" aria-busy={searchLoading}>
        {searchLoading ? <p role="status">{t('searching')}</p> : searchError ? <p role="alert">{ui('Üye araması tamamlanamadı. Tekrar arayın.', 'Member search failed. Try searching again.')}</p> : searchedProfiles.length ? searchedProfiles.map(member =>
          <button key={member.id} type="button" className="msp-member" disabled={starting} onClick={() => void initiateDirectConversation(member.id)}>
            <UserAvatar src={member.avatar_url} name={member.full_name || member.username} username={member.username} size="md"/>
            <span><strong>{member.full_name || member.username}</strong><small>@{member.username || t('noUsername')}</small></span>
          </button>) : <p>{searchMemberQuery.trim() ? t('noMembers') : t('searchPrompt')}</p>}
      </div>
    </dialog>
  </section>;
}
