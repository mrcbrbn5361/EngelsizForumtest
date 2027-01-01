'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { useUiText } from '@/hooks/use-ui-text';
import { UserAvatar } from '@/components/ui/user-avatar';
import { Message, Profile } from '@/types/database';
import { Send, Loader2, User, Mic, Square, Trash2, Check, AlertCircle, RefreshCw, ArrowLeft, ArrowDown } from 'lucide-react';

import { format, isSameDay } from 'date-fns';
import { useTranslations } from 'next-intl';
import { useDateLocale } from '@/hooks/use-locale-format';
import { toast } from 'sonner';
import { generateUUID } from '@/lib/utils';
import { sendMessageAction, getConversationMessagesAction, sendVoiceMessageAction } from '@/app/actions';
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

  // Voice Recording States
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedAudioBlob, setRecordedAudioBlob] = useState<Blob | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const discardRecording = useRef(false);
  const recordingGeneration = useRef(0);
  const recordingUrlRef = useRef<string | null>(null);
  const [micPending, setMicPending] = useState(false);
  const sendingRef = useRef(false);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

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
      const normalized = res.messages.filter(m => m.conversation_id === conversationId).map(normalizeChatMessage);
      const history=historyRef.current;
      const nearBottom=!history||history.scrollHeight-history.scrollTop-history.clientHeight<64;
      const known=new Set(messagesRef.current.map(m=>m.id));
      const newlyArrived=normalized.filter(m=>!known.has(m.id)&&m.sender_id!==currentUserProfile.id).length;
      if(showLoading||nearBottom)pendingScroll.current=true;
      else if(newlyArrived)setNewSinceScroll(n=>n+newlyArrived);
      setMessages(prev => {
        const oldById = new Map(prev.map(m => [m.id, m]));
        const merged = normalized.map(m => mergeMessagePreservingVoice(oldById.get(m.id) || null, m));
        const serverIds = new Set(merged.map(m => m.id));
        const pending = prev.filter(m => pendingIds.current.has(m.id) && !serverIds.has(m.id));
        return [...merged, ...pending].sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      });
      if (!showLoading) onChangeRef.current?.();

    } catch {
      if (mounted.current && seq === requestSeq.current) setError(errorTextRef.current);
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
      discardRecording.current = true;
      recordingGeneration.current++;
      supabase.removeChannel(channel);
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
      streamRef.current?.getTracks().forEach(track => track.stop());
      if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    };
  }, [conversationId, fetchMessages]);

  // Start Voice Recording
  const startRecording = async () => {
    if (readOnly || sendingRef.current || micPending || isRecording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.error(t('toast.recordingUnsupported'));
      return;
    }
    const generation = ++recordingGeneration.current;
    setMicPending(true);
    discardRecording.current = false;
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current || generation !== recordingGeneration.current) {
        stream.getTracks().forEach(track => track.stop()); return;
      }
      streamRef.current = stream;
      // Preserve the actual MIME type for browsers using WebM, Ogg or Safari MP4.
      const mimeType = [
        'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg', 'audio/mp4',
      ].find(format => MediaRecorder.isTypeSupported(format)) || '';
      if (!mimeType) {
        stream.getTracks().forEach(track => track.stop());
        toast.error(t('toast.recordingUnsupported'));
        return;
      }
      const mediaRecorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48000 });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mediaRecorder.onstop = () => {
        stream?.getTracks().forEach(track => track.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        if (!mounted.current || discardRecording.current || generation !== recordingGeneration.current) return;
        setIsRecording(false);
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (!blob.size || blob.size > 600_000) {
          toast.error(ui('Ses kaydı çok uzun veya geçersiz. Daha kısa bir kayıt deneyin.', 'The recording is too long or invalid. Try a shorter recording.'));
          return;
        }
        if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
        const audioUrl = URL.createObjectURL(blob);
        recordingUrlRef.current = audioUrl;
        setRecordedAudioBlob(blob);
        setRecordedAudioUrl(audioUrl);
      };
      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingTime(0);
      const started = Date.now();
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - started) / 1000);
        setRecordingTime(Math.min(elapsed, 60));
        if (elapsed >= 60 && mediaRecorder.state === 'recording') mediaRecorder.stop();
      }, 1000);
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      if (mounted.current) toast.error(t('toast.micError'));
    } finally {
      if (mounted.current) setMicPending(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const cancelRecording = () => {
    discardRecording.current = true;
    recordingGeneration.current++;
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    streamRef.current?.getTracks().forEach(track => track.stop());
    if (timerRef.current) clearInterval(timerRef.current);
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    recordingUrlRef.current = null;
    setIsRecording(false);
    setRecordedAudioBlob(null); setRecordedAudioUrl(null); setRecordingTime(0);
  };

  const sendVoiceMessage = async () => {
    if (readOnly || !recordedAudioBlob || sendingRef.current) return;
    sendingRef.current = true;

    const messageId = generateUUID();
    pendingIds.current.add(messageId);
    setSending(true);
    try {
      const reader = new FileReader();
      const audioBase64 = await new Promise<string>((resolve, reject) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(recordedAudioBlob);
      });

      const optimisticMsg: Message = {
        id: messageId,
        conversation_id: conversationId,
        sender_id: currentUserProfile.id,
        content: '🎤 Sesli Mesaj',
        message_type: 'audio',
        audio_url: recordedAudioUrl || '',
        media_url: recordedAudioUrl || '',
        duration: recordingTime || 1,
        is_voice_message: true,
        voice: {
          id: messageId,
          user_id: currentUserProfile.id,
          conversation_id: conversationId,
          audio_url: recordedAudioUrl || '',
          duration: recordingTime || 1,
          mime_type: recordedAudioBlob.type.split(';')[0] || 'audio/webm',
          created_at: new Date().toISOString(),
        },
        created_at: new Date().toISOString(),
      };

      pendingScroll.current=true;
      setMessages(prev => {
        const exists = prev.some(m => m.id === messageId);
        const updated = exists ? prev : [...prev, optimisticMsg];
        return updated;
      });

      const res = await sendVoiceMessageAction({
        expectedUserId: currentUserProfile.id,
        conversationId,
        audioBase64,
        mimeType: recordedAudioBlob.type.split(';')[0],
        duration: recordingTime || 1,
        messageId,
      });

      if (!res.success) {
        throw new Error(res.error === 'Voice storage requires a private bucket.' ? 'VOICE_STORAGE_PRIVATE' : t('toast.voiceSendFailed'));
      }

      if (!mounted.current) return;
      if (res.message) {
        const normalizedServer = normalizeChatMessage(res.message);
        setMessages(prev => {
          const index = prev.findIndex(m => m.id === messageId || m.id === res.message.id);
          if (index !== -1) {
            const updated = [...prev];
            updated[index] = {
              ...optimisticMsg,
              ...normalizedServer,
              audio_url: normalizedServer.audio_url || null,
              media_url: normalizedServer.media_url || null,
              voice: normalizedServer.voice ? {
                ...normalizedServer.voice,
                audio_url: normalizedServer.audio_url || '',
              } : null,
              duration: normalizedServer.duration || optimisticMsg.duration,
            };
            return updated;
          }
          const updated = [...prev, normalizedServer];
          return updated;
        });
      }

      if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
      recordingUrlRef.current = null;
      setRecordedAudioBlob(null);
      setRecordedAudioUrl(null);
      setRecordingTime(0);
      toast.success(t('toast.voiceSent'));
      void fetchMessages();
    } catch (err: any) {
      if (!mounted.current) return;
      setMessages(prev => prev.filter(m => m.id !== messageId));
      toast.error(err?.message === 'VOICE_STORAGE_PRIVATE' ? ui('Sesli mesaj gönderimi şu anda güvenli depolama hazırlanana kadar kapalıdır.', 'Voice messaging is temporarily disabled until private storage is configured.') : t('toast.voiceSendFailed'));
    } finally {
      pendingIds.current.delete(messageId);
      sendingRef.current = false;
      if (mounted.current) setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSend = newMessage.trim();
    if (readOnly || !textToSend || sendingRef.current) return;
    sendingRef.current = true;

    const messageId = generateUUID();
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
      const updated = [...prev, optimisticMessage];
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

      if (!res.success) {
        throw new Error(t('toast.sendFailed'));
      }

      if (!mounted.current) return;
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
      toast.error(t('toast.sendFailed'));
      // Rollback optimistic message
      setMessages(prev => {
        const rolledBack = prev.filter(m => m.id !== tempId);
        return rolledBack;
      });
      setDraft(textToSend);
    } finally {
      pendingIds.current.delete(messageId);
      sendingRef.current = false;
      if (mounted.current){setSending(false);requestAnimationFrame(()=>composerRef.current?.focus());}
    }
  };

  const formatSecs = (s: number) => {
    const min = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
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
        {readOnly ? <p className="text-sm text-fg-4">{ui('Bu önizlemede mesaj gönderimi kapalıdır.', 'Sending is disabled in this preview.')}</p> : isRecording ? (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-rose-950/30 light:bg-rose-50/30 border border-rose-800/60 rounded-md px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" aria-hidden="true" />
              <span className="font-semibold text-rose-300 light:text-rose-700">{t('recording')}</span>
              <span className="font-mono text-fg-4">({formatSecs(recordingTime)})</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cancelRecording}
                className="min-h-11 min-w-11 p-1.5 rounded-md text-fg-4 hover:text-rose-400 light:hover:text-rose-700 hover:bg-rose-900/30 light:hover:bg-rose-100/30 transition-colors cursor-pointer"
                title={t('cancelRecordingTitle')}
                aria-label={t('cancelRecordingLabel')}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="min-h-11 flex items-center gap-1 px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs cursor-pointer shadow-sm"
                aria-label={t('finishRecordingLabel')}
              >
                <Square size={13} aria-hidden="true" />
                <span>{t('finish')}</span>
              </button>
            </div>
          </div>
        ) : recordedAudioUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-hover border border-indigo-500/50 rounded-md px-3.5 py-2">
            <div className="flex-1 min-w-0">
              <AudioMessagePlayer audioUrl={recordedAudioUrl} duration={recordingTime} />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={cancelRecording}
                className="min-h-11 min-w-11 p-2 rounded-md text-fg-4 hover:text-rose-400 light:hover:text-rose-700 hover:bg-rose-950/30 light:hover:bg-rose-50/30 transition-colors cursor-pointer"
                title={t('deleteRecordingTitle')}
                aria-label={t('deleteRecordingLabel')}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={sendVoiceMessage}
                disabled={sending}
                className="min-h-11 flex items-center gap-1.5 px-3 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer shadow-sm disabled:opacity-50"
                aria-label={t('sendVoiceLabel')}
              >
                {sending ? <Loader2 className="animate-spin" size={14} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
                <span>{t('send')}</span>
              </button>
            </div>
          </div>
        ) : (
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

            {/* Voice Record Button */}
            <button
              id="voice-record-button"
              type="button"
              onClick={startRecording}
              className="msp-icon-button" disabled={micPending || sending}
              title={t('recordVoice')}
              aria-label={t('recordVoice')}
            >
              <Mic size={16} aria-hidden="true" />
            </button>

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
        {!readOnly&&!isRecording&&!recordedAudioUrl&&<p id="msp-composer-hint" className="msp-composer-hint"><span>{ui('Ctrl/⌘ + Enter ile gönder','Ctrl/⌘ + Enter to send')}</span><span>{newMessage.length}/4000</span></p>}
      </div>
    </div>
  );
}
