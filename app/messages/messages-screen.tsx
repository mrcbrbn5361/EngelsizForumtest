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
import {isDirectChatId,parseDirectChatTarget,matchesDirectChatTarget} from '@/lib/direct-chat-target';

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
  const conversationsRef=useRef(conversations);conversationsRef.current=conversations;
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
  const [startError,setStartError]=useState(false);
  const targetRef=useRef(targetUserId);targetRef.current=targetUserId;
  const requestId = useRef(0);
  const pendingListRequest = useRef<number|null>(null);
  const initializedTarget = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const clickedChatRef = useRef<HTMLElement | null>(null);
  const currentUserRef = useRef(userId);
  const startingRef = useRef(false);
  const selectionIntent = useRef(0);
  const drafts = useRef(new Map<string,string>());
  currentUserRef.current = userId;

  const chooseConversation = useCallback((id: string) => {
    setSelectedConvId(id);
    setShowListOnMobile(false);
  }, []);

  const refreshList = useCallback(async (showLoading = true) => {
    if (!userId||currentUserRef.current!==userId) return;
    const request = ++requestId.current;
    pendingListRequest.current = request;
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
      if (request === requestId.current && currentUserRef.current === userId) {
        // A failed current membership verification cannot authorize stale
        // private summaries or an already selected conversation.
        setConversations([]);setSelectedConvId(null);setShowListOnMobile(true);
        setListError(true);
      }
    } finally {
      if(pendingListRequest.current===request)pendingListRequest.current=null;
      if (request === requestId.current && currentUserRef.current === userId) setLoading(false);
    }
  }, [userId]);

  const initiateDirectConversation = useCallback(async (targetId: string, fromDeepLink=false) => {
    if (!userId || readOnly || startingRef.current) return;
    const target=parseDirectChatTarget(targetId);
    if(!target||(target.kind==='id'&&target.value===userId.toLowerCase())){setStartError(true);return;}
    startingRef.current = true;
    const intent=selectionIntent.current;
    const stillWanted=()=>selectionIntent.current===intent;
    setStarting(true);setStartError(false);
    const active=()=>currentUserRef.current===userId&&(!fromDeepLink||targetRef.current===targetId);
    try {
      const res = await createOrGetConversationAction(targetId, userId);
      if (!active()) return;
      if (!res.success || !isDirectChatId(res.conversationId)||!matchesDirectChatTarget(target,res.otherUser)||
          !res.otherUser||res.otherUser.id===userId||typeof res.isNew!=='boolean') {
        if(stillWanted())setStartError(true);
        return;
      }
      const conversationId = res.conversationId,verifiedOther=res.otherUser;
      const existing=conversationsRef.current.find(c=>c.id===conversationId);
      if(existing?.other_user&&existing.other_user.id!==verifiedOther.id){if(stillWanted())setStartError(true);return;}
      // The verified response is authoritative; retain existing last-message
      // summary when updating a matching conversation.
      setConversations(prev => prev.some(c => c.id === conversationId) ? prev.map(c=>c.id===conversationId?{...c,other_user:verifiedOther}:c) : [{
        id: conversationId,
        updated_at: new Date().toISOString(),
        other_user: verifiedOther,
        last_message: null,
        unread_count: 0,
      }, ...prev]);
      // A verified receipt establishes this conversation in the list, but
      // does not override a later deliberate recipient or dialog choice.
      if(stillWanted()){
        chooseConversation(conversationId);
        setNewChatOpen(false);
      }
      // A list request begun before this verified receipt may contain an
      // older membership snapshot. Supersede it with a fresh authoritative
      // read (only when necessary), rather than merging stale list data.
      if(pendingListRequest.current!==null)void refreshList(false);
      if (res.isNew&&stillWanted()) toast.success(t('toast.chatOpened', { name: verifiedOther.full_name || verifiedOther.username || '' }));
    } catch {
      if(active()&&stillWanted())setStartError(true);
    } finally {
      startingRef.current = false;
      if(currentUserRef.current===userId)setStarting(false);
    }
  }, [userId, readOnly, chooseConversation, refreshList, t]);

  useEffect(() => {
    currentUserRef.current=userId;
    initializedTarget.current = null;
    setConversationOwner(userId);
    setConversations([]);
    drafts.current.clear();
    setSelectedConvId(null);
    setShowListOnMobile(true);
    setNewChatOpen(false);
    setStartError(false);
    setListError(false);
    setLoading(Boolean(userId));
    if (userId) void refreshList();
    const onFocus = () => void refreshList(false);
    window.addEventListener('focus', onFocus);
    return () => {
      currentUserRef.current=undefined;
      requestId.current += 1;
      pendingListRequest.current=null;
      window.removeEventListener('focus', onFocus);
    };
  }, [userId, refreshList]);

  useEffect(() => {
    if(!targetUserId){initializedTarget.current=null;return;}
    if (!userId || loading || listError || starting||startingRef.current||initializedTarget.current === targetUserId) return;
    const target=parseDirectChatTarget(targetUserId);
    if(readOnly){
      const existing = target?conversations.find(c=>isDirectChatId(c.id)&&matchesDirectChatTarget(target,c.other_user)):null;
      if(existing){initializedTarget.current=targetUserId;chooseConversation(existing.id);}
    }else{
      // Even a locally listed match must be verified as the requested direct
      // pair before opening a deep link in write-enabled mode.
      initializedTarget.current=targetUserId;
      void initiateDirectConversation(targetUserId,true);
    }
  }, [userId, targetUserId, loading, listError, starting, conversations, chooseConversation, initiateDirectConversation, readOnly]);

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
    selectionIntent.current++;
    setSearchMemberQuery('');
    setSearchedProfiles([]);
    setSearchError(false);
    setStartError(false);
    setNewChatOpen(true);
  };

  const dismissNewChat=()=>{
    selectionIntent.current++;
    setNewChatOpen(false);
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
    {readOnly && <div className="msp-notice" role="note"><ShieldCheck size={19} aria-hidden="true"/><div><strong>{ui('Salt okunur önizleme', 'Read-only preview')}</strong><p>{ui('Mevcut konuşmaları görüntüleyebilirsiniz. Gerçek kullanıcı verilerini korumak için yeni sohbet ve mesaj gönderimi kapalıdır.', 'You can view existing conversations. New chats and messages are disabled to protect live user data.')}</p></div></div>}

    {readOnly&&targetUserId&&!loading&&!listError&&!conversations.some(c=>{const target=parseDirectChatTarget(targetUserId);return target&&isDirectChatId(c.id)&&matchesDirectChatTarget(target,c.other_user)})&&<div className="msp-notice" role="status"><MessageSquare size={19} aria-hidden="true"/><p>{ui('Bu kişiye ait mevcut bir konuşma bulunamadı. Yeni sohbet önizlemede oluşturulamaz.','No existing conversation with this member was found. A new chat cannot be created in preview.')}</p></div>}

    {startError&&!newChatOpen&&<div className="msp-inline-error" role="alert"><AlertCircle size={18} aria-hidden="true"/><span>{ui('Bire bir sohbet doğrulanamadı. Doğru üyeyi kontrol edip tekrar deneyin.','The direct conversation could not be verified. Check the member and try again.')}</span>{targetUserId&&!readOnly&&<button type="button" className="msp-text-button" disabled={starting} onClick={()=>void initiateDirectConversation(targetUserId,true)}>{ui('Tekrar dene','Retry')}</button>}</div>}
    <div className={`msp-card msp-workspace ${showListOnMobile ? 'msp-show-list' : 'msp-show-chat'}`}>
      <aside className="msp-listpane" aria-label={t('conversations')}>
        <div className="msp-pane-title"><h2 tabIndex={-1}>{t('conversations')}</h2><span>{conversations.length}</span></div>
        {listError && <div className="msp-inline-error" role="alert"><AlertCircle size={18} aria-hidden="true"/><div>{ui('Konuşmalar yüklenemedi.', 'Could not load conversations.')} <button type="button" className="msp-text-button" onClick={() => void refreshList()}>{ui('Tekrar dene', 'Retry')}</button></div></div>}
        <ConversationList conversations={conversations} selectedId={selectedConvId || undefined}
          onSelect={id => { selectionIntent.current++; clickedChatRef.current = document.activeElement as HTMLElement; chooseConversation(id); }}
          onStartNewChat={readOnly ? undefined : openNewChat} loading={loading}
          unavailable={listError && conversations.length === 0} readOnly={readOnly}/>
      </aside>
      <div className="msp-chatpane">
        {selectedConversation ? <ChatBox key={selectedConversation.id} conversationId={selectedConversation.id}
          currentUserProfile={activeProfile} otherUser={selectedConversation.other_user} readOnly={readOnly}
          initialDraft={drafts.current.get(selectedConversation.id)||''}
          onDraftChange={text=>{if(currentUserRef.current!==userId)return;if(text)drafts.current.set(selectedConversation.id,text);else drafts.current.delete(selectedConversation.id)}}
          onMessagesChanged={() => void refreshList(false)}
          onBack={() => { selectionIntent.current++; setShowListOnMobile(true); requestAnimationFrame(() => clickedChatRef.current?.isConnected?clickedChatRef.current.focus():document.querySelector<HTMLElement>('.msp-listpane h2')?.focus()); }}/>
          : <div className="msp-state"><div className="msp-icon"><MessageSquare size={28} aria-hidden="true"/></div><h2>{t('selectChat')}</h2>
          <p>{readOnly ? ui('Görüntülemek için mevcut bir konuşmayı seçin.', 'Select an existing conversation to view it.') : t('selectChatDescription')}</p>
          {!readOnly && <button className="msp-primary" type="button" onClick={openNewChat}>{t('startChat')}</button>}</div>}
      </div>
    </div>

    <dialog ref={dialogRef} className="msp-dialog" aria-labelledby="new-chat-heading"
      onCancel={event => {event.preventDefault();dismissNewChat();}} onClose={() => {if(!dialogRef.current?.open)setNewChatOpen(false);}}>
      <div className="msp-dialog-head"><h2 id="new-chat-heading">{t('newChatTitle')}</h2>
        <button type="button" className="msp-icon-button" aria-label={t('close')} onClick={dismissNewChat}><X size={20}/></button>
      </div>
      <label className="msp-search"><Search size={18} aria-hidden="true"/><input ref={searchRef} type="search" value={searchMemberQuery}
        onChange={e => setSearchMemberQuery(e.target.value)} aria-label={t('memberSearchPlaceholder')} placeholder={t('memberSearchPlaceholder')} maxLength={80}/></label>
      {startError&&<p role="alert" className="msp-inline-error">{ui('Bire bir sohbet doğrulanamadı. Bu üyeyi kontrol edip tekrar deneyin.','The direct conversation could not be verified. Check this member and try again.')}</p>}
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
