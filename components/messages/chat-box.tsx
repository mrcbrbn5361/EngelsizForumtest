'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { useUiText } from '@/hooks/use-ui-text';
import { UserAvatar } from '@/components/ui/user-avatar';
import { Message, Profile } from '@/types/database';
import { Send, Loader2, User, AlertCircle, RefreshCw, ArrowLeft, ArrowDown } from 'lucide-react';

import { format, isSameDay } from 'date-fns';
import { useTranslations } from 'next-intl';
import { useDateLocale } from '@/hooks/use-locale-format';
import { toast } from 'sonner';
import { generateUUID } from '@/lib/utils';
import {isDirectChatId} from '@/lib/direct-chat-target';
import { sendMessageAction, getConversationMessagesAction } from '@/app/actions';
import { AudioMessagePlayer } from './audio-message-player';
import type { ConversationMember } from './conversation-list';

interface ChatBoxProps {
  conversationId: string;
  currentUserProfile: Profile;
  otherUser: ConversationMember | null;
  onBack?: () => void;
  readOnly?: boolean;
  onMessagesChanged?: () => void;
  initialDraft?:string;
  onDraftChange?:(value:string)=>void;
}

import { normalizeChatMessage, mergeMessagePreservingVoice, resolveAudioUrl } from './chat-normalization';
export { normalizeChatMessage, mergeMessagePreservingVoice, resolveAudioUrl } from './chat-normalization';

export function ChatBox({ conversationId, currentUserProfile, otherUser, onBack, readOnly = false, onMessagesChanged,initialDraft='',onDraftChange }: ChatBoxProps) {
  const t = useTranslations('cookie.messages.chat');
  const dateLocale = useDateLocale();
  const ui = useUiText();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState(initialDraft);
  const composerRef=useRef<HTMLTextAreaElement>(null);
  const [newSinceScroll,setNewSinceScroll]=useState(0);
  const messagesRef=useRef<Message[]>([]);messagesRef.current=messages;
  const pendingScroll=useRef(false);
  const setDraft=(value:string)=>{setNewMessage(value);onDraftChange?.(value)};
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const requestSeq = useRef(0);
  const pendingIds = useRef(new Set<string>());
  const onChangeRef = useRef(onMessagesChanged);
  onChangeRef.current = onMessagesChanged;
  const errorTextRef = useRef('');
  errorTextRef.current = ui('Mesajlar yüklenemedi. Bağlantınızı kontrol edin ve tekrar deneyin.', 'Messages could not be loaded. Check your connection and try again.');

  const sendingRef = useRef(false);
  const retryMessage=useRef<{id:string;owner:string;conversation:string;text:string}|null>(null);

  const scrollToBottom = useCallback((smooth = true) => {
    const history = historyRef.current;
    if (!history) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('reduced-motion');
    setNewSinceScroll(0);
    history.scrollTo({ top: history.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }, []);

  const fetchMessages = useCallback(async (showLoading = false) => {
    if (!conversationId) return;
    const seq = ++requestSeq.current;

    if (showLoading) setLoading(true);
    setError(null);
    try {
      const res = await getConversationMessagesAction(conversationId, currentUserProfile.id);
      if (!mounted.current || seq !== requestSeq.current) return;
      if (!res.success || !Array.isArray(res.messages)) throw new Error('History unavailable');
      const seen=new Set<string>();
      for(const message of res.messages){
        if(!message||!isDirectChatId(message.id)||seen.has(message.id)||message.conversation_id!==conversationId||
          !isDirectChatId(message.sender_id)||typeof message.content!=='string')throw new Error('History unavailable');
        seen.add(message.id);
      }
      const normalized = res.messages.map(normalizeChatMessage);
      const history=historyRef.current;
      const nearBottom=!history||history.scrollHeight-history.scrollTop-history.clientHeight<64;
      const known=new Set(messagesRef.current.map(m=>m.id));
      const newlyArrived=normalized.filter(m=>!known.has(m.id)&&m.sender_id!==currentUserProfile.id).length;
      if(showLoading||nearBottom)pendingScroll.current=true;
      else if(newlyArrived)setNewSinceScroll(n=>n+newlyArrived);
      setMessages(prev => {
        const oldById = new Map(prev.map(m => [m.id, m]));
        const merged = normalized.map(m => mergeMessagePreservingVoice(oldById.get(m.id)?.sender_id===m.sender_id?oldById.get(m.id)||null:null, m));
        const serverIds = new Set(merged.map(m => m.id));
        const pending = prev.filter(m => pendingIds.current.has(m.id) && !serverIds.has(m.id));
        return [...merged, ...pending].sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      });
      if (!showLoading) onChangeRef.current?.();

    } catch {
      if (mounted.current && seq === requestSeq.current) {
        // The current authoritative read failed. Keep only local, pending
        // own text sends; never present stale server-derived history as current.
        setMessages(prev=>prev.filter(m=>pendingIds.current.has(m.id)&&m.conversation_id===conversationId&&m.sender_id===currentUserProfile.id));
        setNewSinceScroll(0);pendingScroll.current=false;
        setError(errorTextRef.current);
      }
    } finally {
      if (mounted.current && seq === requestSeq.current) setLoading(false);
    }
  }, [conversationId, currentUserProfile.id]);

  useEffect(()=>{if(!loading&&pendingScroll.current){pendingScroll.current=false;scrollToBottom(false)}},[messages,loading,scrollToBottom]);

  useEffect(() => {
    mounted.current = true;
    setMessages([]);setNewSinceScroll(0);
    void fetchMessages(true);
    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` }, () => { void fetchMessages(); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'voice_messages', filter: `conversation_id=eq.${conversationId}` }, () => { void fetchMessages(); })
      .subscribe();
    return () => {
      mounted.current = false;
      requestSeq.current++;
      supabase.removeChannel(channel);
    };
  }, [conversationId, fetchMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSend = newMessage.trim();
    if (readOnly || !textToSend || sendingRef.current) return;
    sendingRef.current = true;

    const owner=currentUserProfile.id;
    if(retryMessage.current?.owner!==owner||retryMessage.current.conversation!==conversationId||retryMessage.current.text!==textToSend){
      retryMessage.current={id:generateUUID(),owner,conversation:conversationId,text:textToSend};
    }
    const messageId=retryMessage.current.id;
    const tempId = messageId;
    pendingIds.current.add(messageId);
    const optimisticMessage: Message = {
      id: tempId,
      conversation_id: conversationId,
      sender_id: currentUserProfile.id,
      content: textToSend,
      message_type: 'text',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Optimistic UI update
    setMessages(prev => {
      const updated=prev.some(m=>m.id===messageId)?prev:[...prev,optimisticMessage];
      return updated;
    });
    setDraft('');
    pendingScroll.current=true;
    setSending(true);

    try {
      const res = await sendMessageAction({
        expectedUserId: currentUserProfile.id,
        conversationId,
        content: textToSend,
        messageType: 'text',
        messageId,
      });

      if(!res.success||!res.message||res.message.id!==messageId||res.message.conversation_id!==conversationId||res.message.sender_id!==owner||res.message.content!==textToSend){
        throw new Error('Message state could not be verified');
      }

      if (!mounted.current) return;
      retryMessage.current=null;
      // Replace optimistic message with server-confirmed same-id message
      if (res.message) {
        setMessages(prev => {
          const replaced = prev.map(m => (m.id === tempId ? res.message : m));
          return replaced;
        });
      }
      void fetchMessages();
    } catch (err: any) {
      if (!mounted.current) {onDraftChange?.(textToSend);return;}
      toast.error(ui('Mesaj kaydı doğrulanamadı. Aynı taslakla tekrar deneyin.','Message could not be verified. Retry the same draft.'));
      // Rollback optimistic message
      setMessages(prev => {
        const rolledBack = prev.filter(m => m.id !== tempId);
        return rolledBack;
      });
      setDraft(textToSend);
      void fetchMessages();
    } finally {
      pendingIds.current.delete(messageId);
      sendingRef.current = false;
      if (mounted.current){setSending(false);requestAnimationFrame(()=>composerRef.current?.focus());}
    }
  };

  return (
    <div id="chat-box-container" className="msp-chatbox bg-surface text-fg-1">
      {/* Accessible Chat Header */}
      <div className="msp-chat-header bg-surface-raised">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              className="msp-icon-button msp-back"
              aria-label={t('backToList')}
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <UserAvatar 
            src={otherUser?.avatar_url}
            username={otherUser?.username}
            name={otherUser?.full_name}
            size="sm"
            className="rounded-md border border-line shrink-0"
          />
          <div className="min-w-0">
            <h2 tabIndex={-1} className="font-bold text-sm text-fg truncate">
              {otherUser?.full_name || otherUser?.username || t('defaultUser')}
            </h2>
            <p className="text-[10px] text-indigo-400 light:text-indigo-700 font-mono font-medium truncate">@{otherUser?.username || t('noUsername')}</p>
          </div>
        </div>

        <div className="msp-chat-actions">
        <button type="button" className="msp-icon-button" disabled={loading} aria-label={ui('Mesajları yenile','Refresh messages')} onClick={()=>void fetchMessages()}><RefreshCw size={16} aria-hidden="true"/></button>
        {otherUser?.id && (
          <Link
            href={`/profile/${otherUser.id}`}
            className="msp-secondary"
          >
            {t('viewProfile')}
          </Link>
        )}
        </div>
      </div>

      {/* Messages Live Region */}
      <div 
        ref={historyRef} className="msp-history"
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        tabIndex={0}
        aria-label={t('historyLabel')}
        aria-busy={loading}
        onScroll={e=>{const h=e.currentTarget;if(h.scrollHeight-h.scrollTop-h.clientHeight<64)setNewSinceScroll(0)}}
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <Loader2 className="animate-spin text-indigo-400 light:text-indigo-700" size={24} aria-hidden="true" />
            <p className="text-xs text-fg-4 font-normal">{t('loading')}</p>
          </div>
        ) : error && messages.length===0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <AlertCircle size={32} className="text-rose-400 light:text-rose-700 mb-2" aria-hidden="true" />
            <p className="text-sm font-medium text-fg-3" role="alert">{error}</p>
            <button
              onClick={() => void fetchMessages(true)}
              className="msp-secondary mt-3"
            >
              <RefreshCw size={13} aria-hidden="true" />
              {t('retry')}
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-fg-4 text-center p-6">
            <div className="w-12 h-12 rounded-md bg-surface-hover flex items-center justify-center border border-line mb-3 text-indigo-400 light:text-indigo-700">
              <User size={24} aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold text-fg">{t('emptyTitle')}</p>
            <p className="text-[11px] text-fg-4 mt-1 max-w-[220px]">
              {readOnly ? ui('Bu konuşmada görüntülenecek mesaj yok.', 'There are no messages to view in this conversation.') : t('emptyDescription')}
            </p>
          </div>
        ) : (
          messages.map((msg,index) => {
            const isMe = msg.sender_id === currentUserProfile.id;
            const isVoice = Boolean(
              msg.voice ||
              msg.is_voice_message ||
              msg.message_type === 'audio' ||
              msg.message_type === 'voice' ||
              msg.audio_url ||
              msg.content === '🎤 Sesli Mesaj' ||
              msg.content === 'Sesli Mesaj'
            );

            const audioSourceUrl = msg.voice?.audio_url ||
              (msg.audio_url ? resolveAudioUrl(msg.audio_url) : '') ||
              (msg.media_url ? resolveAudioUrl(msg.media_url) : '');

            const date=new Date(msg.created_at),validDate=Number.isFinite(date.getTime());
            const previous=index?new Date(messages[index-1].created_at):null;
            const showDay=validDate&&(!previous||!isSameDay(date,previous));
            return (
              <React.Fragment key={msg.id}>
              {showDay&&<div className="msp-day-divider"><time dateTime={msg.created_at}>{format(date,'PPP',{locale:dateLocale})}</time></div>}
              <div className={'flex '+(isMe?'justify-end':'justify-start')}>
                <div className={`msp-bubble space-y-1 ${isVoice ? 'msp-bubble-audio' : ''}`}>
                  <span className="sr-only">{isMe ? ui('Siz','You') : (otherUser?.full_name || otherUser?.username || t('defaultUser'))}</span>
                  {isVoice ? (
                    audioSourceUrl ? (
                      <AudioMessagePlayer 
                        audioUrl={audioSourceUrl} 
                        duration={msg.voice?.duration || msg.duration || 0} 
                        isMe={isMe} onRetry={() => void fetchMessages()}
                      />
                    ) : (
                      <div className="msp-secondary text-left flex-wrap" role="status">
                        <AlertCircle size={16} aria-hidden="true"/>
                        <span>{t('voiceNotFound')}</span>
                        <button type="button" className="msp-text-button" onClick={() => void fetchMessages()}>
                          {t('retry')}
                        </button>
                      </div>
                    )
                  ) : (
                    <div
                      className={`p-3 rounded-xl leading-relaxed ${
                        isMe
                          ? 'bg-indigo-700 text-white font-normal'
                          : 'bg-surface-hover border border-line text-fg-1 shadow-sm'
                      }`}
                    >
                      {msg.content}
                    </div>
                  )}
                  <div className={'msp-message-meta '+(isMe?'text-right':'text-left')}>
                    <time dateTime={validDate?msg.created_at:undefined}>{validDate?format(date,'HH:mm',{locale:dateLocale}):t('now')}</time>
                    {pendingIds.current.has(msg.id)&&<span role="status">{ui('Gönderiliyor…','Sending…')}</span>}
                  </div>
                </div>
              </div>
              </React.Fragment>
            );
          })
        )}

      </div>

      {error&&messages.length>0&&<div className="msp-inline-error" role="alert"><AlertCircle size={17} aria-hidden="true"/><span>{error}</span><button type="button" className="msp-text-button" onClick={()=>void fetchMessages()}>{t('retry')}</button></div>}
      {newSinceScroll>0&&<div className="msp-new-messages"><button type="button" className="msp-secondary" onClick={()=>scrollToBottom()}><ArrowDown size={16} aria-hidden="true"/>{ui(newSinceScroll+' yeni mesaj',newSinceScroll+' new messages')}</button></div>}
      {/* Input Area */}
      <div className="msp-composer">
        {readOnly ? <p className="text-sm text-fg-4">{ui('Bu önizlemede mesaj gönderimi kapalıdır.', 'Sending is disabled in this preview.')}</p> : (
          <form onSubmit={handleSend} className="relative flex items-center gap-2">
            <textarea
              ref={composerRef}
              rows={2}
              value={newMessage}
              onChange={e=>setDraft(e.target.value)}
              onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}
              placeholder={t('inputPlaceholder')}
              disabled={sending}
              maxLength={4000}
              aria-label={t('inputLabel')}
              aria-describedby="msp-composer-hint"
              className="text-fg placeholder:text-fg-5"
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={!newMessage.trim() || sending}
              className="msp-primary shrink-0 !px-3"
              aria-label={t('sendLabel')}
            >
              {sending ? <Loader2 className="animate-spin text-fg" size={16} aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
            </button>
          </form>
        )}
        {!readOnly&&<p id="msp-composer-hint" className="msp-composer-hint"><span>{ui('Ctrl/⌘ + Enter ile gönder','Ctrl/⌘ + Enter to send')}</span><span>{newMessage.length}/4000</span></p>}
      </div>
    </div>
  );
}
