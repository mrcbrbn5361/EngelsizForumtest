'use client';

import {accountProfileForView} from '@/lib/account-profile-view';
import { BionicText } from '@/components/ui/bionic-text';
import { TopicReaders } from '@/components/forum/topic-readers';
import { useTopicReaders } from '@/hooks/use-topic-readers';
import { useAccessibility } from '@/components/providers/accessibility-provider';
import React, { useState, useEffect, useRef } from 'react';
import { 
  ThumbsUp, Quote, Flag, MessageSquare, ExternalLink, ShieldCheck, 
  CheckCircle2, Pin, Trash2, Edit2, Plus, ChevronRight, Home, Award, 
  Sparkles, Clock, Send, Loader2, Star, CheckSquare, Heart,
  Volume2, VolumeX, Mic, MicOff, Radio, Square
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { UserAvatar } from '@/components/ui/user-avatar';
import { UserRoleBadge } from '@/components/ui/user-badge';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import {RelatedPublicTopics} from '@/components/forum/related-public-topics';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useDateLocale, useIntlLocale } from '@/hooks/use-locale-format';
import { VoiceInput } from '@/components/accessibility/voice-input';
import {useUiText} from '@/hooks/use-ui-text';
import {discussionAudioBlob,discussionPlainText,localDiscussionExcerpt} from '@/lib/discussion-preview';
import {parseForumQuoteTree,makeNestedQuoteDraft,readForumQuoteSpeech,type QuoteNode} from '@/lib/forum-quote-tree';
import {scrollBehaviorForPreference} from '@/lib/reduced-motion';
import './discussion-detail.css';
import { createNotificationAction } from '@/app/actions';

function DiscussionAudioPlayer({base64,onPlay}:{base64:string;onPlay:()=>void}){
 const t=useTranslations('discussions.detail.audio'),ui=useUiText(),[blobUrl,setBlobUrl]=useState(''),[error,setError]=useState(false);
 useEffect(()=>{
  setError(false);setBlobUrl('');let url:string|undefined;
  try{url=URL.createObjectURL(discussionAudioBlob(base64,'audio/webm'));setBlobUrl(url)}catch{setError(true)}
  return()=>{if(url)URL.revokeObjectURL(url)};
 },[base64]);
 if(error)return <p role="status" className="ef-discussion-audio-error">{ui('Ses kaydı oynatılamadı.','Could not play the recording.')}</p>;
 if(!blobUrl)return <p role="status">{t('loading')}</p>;
 return <audio controls preload="none" src={blobUrl} aria-label={t('voiceMessage')} className="ef-discussion-inline-audio" onPlay={event=>{onPlay();document.querySelectorAll<HTMLAudioElement>('.ef-discussion-inline-audio').forEach(a=>{if(a!==event.currentTarget)a.pause()})}} onError={()=>setError(true)}/>;
}

interface ProfileData {
  id: string;
  username: string;
  avatar_url: string | null;
  role: 'admin' | 'moderator' | 'user';
  level: number;
  xp: number;
  full_name: string | null;
  bio: string | null;
}

interface CommentData {
  id: string;
  topic_id: string;
  author_id: string;
  content: string;
  is_solution: boolean;
  created_at: string;
  likes_count?: number;
  author?: ProfileData;
}

interface TopicData {
  id: string;
  community_id?: string|null;
  category_id: string;
  author_id: string;
  title: string;
  content: string;
  likes_count: number;
  comments_count: number;
  views_count: number;
  is_pinned: boolean;
  is_locked: boolean;
  is_solved?: boolean;
  created_at: string;
  author?: ProfileData;
  category?: {
    id: string;
    name: string;
    slug: string;
    is_private?: boolean|null;
  };
}

interface DiscussionDetailClientProps {
  initialTopic: TopicData;
  initialComments: CommentData[];
}

export default function DiscussionDetailClient(props:DiscussionDetailClientProps){
 const {user}=useAuth();
 return <DiscussionWorkspace key={props.initialTopic.id+':'+(user?.id||'anonymous')} {...props}/>;
}
function DiscussionWorkspace({ initialTopic, initialComments }: DiscussionDetailClientProps) {
  const t = useTranslations('discussions.detail');
  const tCommon = useTranslations('discussions.common');
  const dateLocale = useDateLocale();
  const intlLocale = useIntlLocale();
  const { user, profile: sessionProfile, loading: authLoading, readOnly } = useAuth();
  const profile=accountProfileForView(user?.id,sessionProfile,authLoading);
  const en=intlLocale.startsWith("en"),tx=(tr:string,english:string)=>en?english:tr;
  const staff=profile?.role==='admin'||profile?.role==='moderator';
  const canReply=!authLoading&&(!initialTopic.is_locked||staff);
  const { showReadingPresence } = useAccessibility();
  const readers = useTopicReaders(
    readOnly?undefined:initialTopic?.id,
    user&&!authLoading ? { userId: user.id, username: profile?.username || t('memberFallback') } : null,
    !showReadingPresence
  );
  const [interactive,setInteractive]=useState(false);
  const [topic, setTopic] = useState<TopicData>(initialTopic);
  const [comments, setComments] = useState<CommentData[]>(initialComments);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [likedTopic, setLikedTopic] = useState(false);
  const [likeBusy,setLikeBusy]=useState(false),[solutionBusy,setSolutionBusy]=useState<string|null>(null);
  
  const [topicSummary, setTopicSummary] = useState<string | null>(null);
  const [summarySource,setSummarySource]=useState<string|null>(null),[summaryError,setSummaryError]=useState<string|null>(null),[playbackError,setPlaybackError]=useState<string|null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [currentlyPlayingId, setCurrentlyPlayingId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval>|null>(null);
  const streamRef=useRef<MediaStream|null>(null),recordingGeneration=useRef(0),[recordingBusy,setRecordingBusy]=useState(false);
  const audioRequest=useRef<AbortController|null>(null),audioUrl=useRef<string|null>(null),speechRef=useRef<SpeechSynthesisUtterance|null>(null),playbackGeneration=useRef(0);
  const summaryRequest=useRef<AbortController|null>(null),mounted=useRef(true),ownerRef=useRef(user?.id);
  ownerRef.current=user?.id;

  const releaseAudio=()=>{
    playbackGeneration.current++;audioRequest.current?.abort();audioRequest.current=null;
    if(audioElementRef.current){audioElementRef.current.pause();audioElementRef.current.src='';audioElementRef.current=null}
    if(audioUrl.current){URL.revokeObjectURL(audioUrl.current);audioUrl.current=null}
    if(speechRef.current&&'speechSynthesis' in window){speechRef.current=null;window.speechSynthesis.cancel()}
  };
  const stopAudio=()=>{releaseAudio();setCurrentlyPlayingId(null);};
  const clearRecording=()=>{
    recordingGeneration.current++;
    if(recordingTimerRef.current){clearInterval(recordingTimerRef.current);recordingTimerRef.current=null}
    const recorder=mediaRecorderRef.current;
    if(recorder){recorder.onstop=null;recorder.ondataavailable=null;if(recorder.state!=='inactive')try{recorder.stop()}catch{}}
    streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;mediaRecorderRef.current=null;
  };
  useEffect(()=>{
    mounted.current=true;setInteractive(true);
    return()=>{mounted.current=false;releaseAudio();summaryRequest.current?.abort();summaryRequest.current=null;clearRecording()}
  },[initialTopic.id]);
  useEffect(()=>{
    setReplyContent('');setLikedTopic(false);setLikeBusy(false);setSolutionBusy(null);setSubmitting(false);
    clearRecording();setRecordingBusy(false);setIsRecording(false);
  },[user?.id,initialTopic.id,readOnly]);

  const handleSummarizeTopic=async()=>{
    if(topicSummary){setTopicSummary(null);setSummarySource(null);if(currentlyPlayingId==='summary')stopAudio();return}
    setSummaryError(null);
    if(readOnly){
      const excerpt=localDiscussionExcerpt(topic.content);
      if(!excerpt){setSummaryError(tx('Özetlenecek metin bulunamadı.','No text available to summarize.'));return}
      setTopicSummary(excerpt);setSummarySource('preview-local');return;
    }
    if(loadingSummary)return;
    const controller=new AbortController();summaryRequest.current?.abort();summaryRequest.current=controller;setLoadingSummary(true);
    const active=()=>summaryRequest.current===controller&&!controller.signal.aborted&&mounted.current;
    try{
      const response=await fetch('/api/summarize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:topic.title,content:discussionPlainText(topic.content)}),signal:controller.signal});
      const data=await response.json();
      if(!active())return;
      if(!response.ok||typeof(data.summary||data.text)!=='string'||data.source==='error-fallback')throw Error('summary');
      setTopicSummary(data.summary||data.text);setSummarySource(data.source||null);
    }catch{if(active())setSummaryError(t('toasts.summaryFailed'))}
    finally{if(active()){summaryRequest.current=null;setLoadingSummary(false)}}
  };

  const handleTTS=async(id:string,text:string)=>{
    if(currentlyPlayingId===id){stopAudio();return}
    stopAudio();setPlaybackError(null);
    const content=readForumQuoteSpeech(text,{voice:t('audio.voiceMessage'),by:author=>t('quoteBy',{author:author||tCommon('anonymous')}),end:tx('Alıntı sonu','End quote')}).slice(0,20000);
    if(!content){setPlaybackError(tx('Seslendirilecek metin yok.','No text to read aloud.'));return}
    const generation=playbackGeneration.current;setCurrentlyPlayingId(id);
    document.querySelectorAll<HTMLAudioElement>('.ef-discussion-inline-audio').forEach(a=>a.pause());
    const active=()=>generation===playbackGeneration.current&&mounted.current;
    const complete=()=>{if(active())stopAudio()};
    const fallback=()=>{
      if(!active())return;
      if(!('speechSynthesis' in window)){setPlaybackError(tx('Tarayıcı sesli okumayı desteklemiyor.','This browser does not support read aloud.'));complete();return}
      const utterance=new SpeechSynthesisUtterance(content);utterance.lang=intlLocale;speechRef.current=utterance;
      utterance.onend=complete;utterance.onerror=()=>{if(active()){setPlaybackError(t('toasts.ttsFailed'));complete()}};
      window.speechSynthesis.speak(utterance);
    };
    if(readOnly){fallback();return}
    const controller=new AbortController();audioRequest.current=controller;
    try{
      const response=await fetch('/api/yeterly/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:content}),signal:controller.signal});
      const data=await response.json();if(!active())return;
      if(response.ok&&data.success&&typeof data.audio_base64==='string'){
        audioUrl.current=URL.createObjectURL(discussionAudioBlob(data.audio_base64));
        const audio=new Audio(audioUrl.current);audioElementRef.current=audio;audio.onended=complete;
        audio.onerror=()=>{if(active()){setPlaybackError(t('toasts.ttsFailed'));complete()}};
        await audio.play();
      }else fallback();
    }catch{if(active()){if(audioElementRef.current){audioElementRef.current.pause();audioElementRef.current=null}if(audioUrl.current){URL.revokeObjectURL(audioUrl.current);audioUrl.current=null}fallback()}}
  };

  // Voice Recording (Voice Message) functions
  const startRecording = async () => {
    if(readOnly||!canReply||recordingBusy||isRecording)return;
    setRecordingBusy(true);const generation=++recordingGeneration.current;
    try {
      if (typeof window === 'undefined' || !navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder==='undefined') {
        toast.error(t('toasts.recordingUnsupported'));
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if(generation!==recordingGeneration.current||!mounted.current){stream.getTracks().forEach(t=>t.stop());return}
      streamRef.current=stream;audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';
      
      const mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if(mounted.current)setIsRecording(false);
        if(recordingTimerRef.current){clearInterval(recordingTimerRef.current);recordingTimerRef.current=null}
        const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || mimeType || 'audio/webm' });
        stream.getTracks().forEach(track=>track.stop());streamRef.current=null;
        if(generation!==recordingGeneration.current||!mounted.current)return;
        if(!audioBlob.size||audioBlob.size>10_000_000){setRecordingBusy(false);toast.error(tx('Kayıt boş veya çok büyük. Daha kısa bir kayıt deneyin.','The recording is empty or too large. Try a shorter recording.'));return}
        setRecordingBusy(true);const reader = new FileReader();
        reader.onloadend = () => {
          if(generation!==recordingGeneration.current||!mounted.current)return;
          setRecordingBusy(false);if(typeof reader.result!=='string')return;
          const base64DataUrl = reader.result;
          const audioTag = `[AUDIO]${base64DataUrl}[/AUDIO]\n`;
          setReplyContent(prev => prev + audioTag);
          toast.success(t('toasts.recordingAdded'));
        };
        reader.readAsDataURL(audioBlob);
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      toast.info(t('toasts.recordingStarted'));

      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (e) {
      console.error(e);
      if(generation===recordingGeneration.current){clearRecording();setIsRecording(false);toast.error(t('toasts.micDenied'))}
    }finally{if(mounted.current)setRecordingBusy(false)}
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      setRecordingBusy(true);if(mediaRecorderRef.current.state!=='inactive')mediaRecorderRef.current.stop();
      streamRef.current?.getTracks().forEach(t=>t.stop());
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    }
  };
  
  const replyInputRef = useRef<HTMLTextAreaElement>(null);

  // Read persisted reaction status. Views are already counted by the server page.
  useEffect(()=>{
    setLikedTopic(false);if(!user)return;
    let active=true;
    supabase.from('reactions').select('*').eq('user_id',user.id).eq('topic_id',initialTopic.id).maybeSingle()
      .then(({data,error})=>{if(active&&!error)setLikedTopic(Boolean(data))});
    return()=>{active=false};
  },[user?.id,initialTopic.id]);

  // Handle Like Topic
  const handleLikeTopic = async () => {
    if(readOnly||authLoading||likeBusy)return;
    if (!user) {
      toast.info(t('alerts.loginToLike'));
      return;
    }

    const owner=user.id;setLikeBusy(true);
    try {
      if (likedTopic) {
        // Unlike
        const { error } = await supabase
          .from('reactions')
          .delete()
          .eq('user_id', user.id)
          .eq('topic_id', topic.id);

        if (error) throw error;

        // Decrement in database
        await supabase
          .from('topics')
          .update({ likes_count: Math.max(0, (topic.likes_count || 0) - 1) })
          .eq('id', topic.id);

        if(ownerRef.current!==owner)return;
        setTopic(prev => ({ ...prev, likes_count: Math.max(0, (prev.likes_count || 0) - 1) }));
        setLikedTopic(false);
      } else {
        // Like
        const { error } = await supabase
          .from('reactions')
          .insert([{
            user_id: user.id,
            topic_id: topic.id,
            reaction_type: 'like'
          }]);

        if (error) throw error;

        // Increment in database
        await supabase
          .from('topics')
          .update({ likes_count: (topic.likes_count || 0) + 1 })
          .eq('id', topic.id);

        if(ownerRef.current!==owner)return;
        setTopic(prev => ({ ...prev, likes_count: (prev.likes_count || 0) + 1 }));
        setLikedTopic(true);

        // Send push notification to topic author
        if (topic.author_id !== user.id) {
          createNotificationAction({ type: 'like', topicId: topic.id }).catch(notifErr => console.warn("Notification insert warning:", notifErr));
        }
      }
    } catch (err) {
      if(ownerRef.current===owner)toast.error(tx('Beğeni güncellenemedi.','Could not update the reaction.'));
    }finally{if(ownerRef.current===owner)setLikeBusy(false)}
  };

  // Handle Quick Reply submit
  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(readOnly||!canReply||submitting||isRecording||recordingBusy)return;
    if (!user) {
      toast.info(t('alerts.loginToReply'));
      return;
    }
    const currentReplyText = replyContent.trim();
    if (!currentReplyText) return;

    setSubmitting(true);
    try {
      const newCommentRow = {
        topic_id: topic.id,
        author_id: user.id,
        content: currentReplyText,
        is_solution: false,
        created_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('comments')
        .insert([newCommentRow])
        .select(`
          *,
          author:profiles(id, username, avatar_url, role, level, xp)
        `)
        .maybeSingle();

      if (error) throw error;

      if (data&&ownerRef.current===user.id) {
        setComments(prev => [...prev, data as CommentData]);
        setReplyContent('');

        // Increment comments count on topic
        await supabase
          .from('topics')
          .update({ comments_count: (topic.comments_count || 0) + 1 })
          .eq('id', topic.id);

        setTopic(prev => ({ ...prev, comments_count: (prev.comments_count || 0) + 1 }));

        // Award XP to replier securely
        if (profile) {
          const addedXp = 15;
          const currentXp = (profile.xp || 0) + addedXp;
          const currentLevel = profile.level || 1;
          const threshold = currentLevel * 100;
          let newXp = currentXp;
          let newLevel = currentLevel;

          if (currentXp >= threshold) {
            newLevel += 1;
            newXp = currentXp - threshold;
          }

          await supabase
            .from('profiles')
            .update({ xp: newXp, level: newLevel })
            .eq('id', user.id);
        }

        // Notify topic author
        if (topic.author_id !== user.id) {
          createNotificationAction({ type: 'comment', topicId: topic.id }).catch(notifErr => console.warn("Notification insert warning:", notifErr));
        }

        // Check if @EngelsizAI is mentioned
        if (/@engelsizai/i.test(currentReplyText)) {
          toast.success(t('toasts.aiTagged'));
          try {
            const aiRes = await fetch('/api/ai/mention', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                topicId: topic.id,
                userPrompt: currentReplyText
              })
            });
            const aiData = await aiRes.json();
            if (!aiRes.ok) {
              toast.error(aiData.error || t('toasts.aiFailed'));
            } else if (aiData.success && aiData.comment) {
              setComments(prev => [...prev, aiData.comment as CommentData]);
              setTopic(prev => ({ ...prev, comments_count: (prev.comments_count || 0) + 1 }));
              toast.success(t('toasts.aiReplied'));
            }
          } catch (aiCallErr) {
            console.error("Failed to fetch EngelsizAI mention response:", aiCallErr);
          }
        }
      }
    } catch (err) {
      console.error('Failed to submit reply:', err);
      toast.error(t('alerts.replyFailed'));
    } finally {
      if(ownerRef.current===user.id)setSubmitting(false);
    }
  };

  // Quote post content
  const handleQuote = (authorName: string, quoteText: string) => {
    if(!canReply)return;
    if(!user){toast.info(t('alerts.loginToReply'));document.getElementById('discussion-reply')?.scrollIntoView({block:'nearest'});return}
    const formattedQuote=makeNestedQuoteDraft(authorName,quoteText,{voice:t('audio.voiceMessage'),by:author=>t('quoteBy',{author:author||tCommon('anonymous')}),end:tx('Alıntı sonu','End quote')});
    setReplyContent(prev => prev + (prev&&!prev.endsWith('\n')?'\n':'') + formattedQuote);
    if (replyInputRef.current) {
      replyInputRef.current.focus();
      replyInputRef.current.scrollIntoView({ behavior: scrollBehaviorForPreference(), block: 'center' });
    }
  };

  // Mark Comment as Solution
  const handleToggleSolution = async (commentId: string, currentStatus: boolean) => {
    if(readOnly||authLoading||solutionBusy)return;
    // Only author or admin/moderator can mark solution
    const canManage = !authLoading&&(user?.id===topic.author_id||staff);
    if (!canManage) return;
    setSolutionBusy(commentId);
    try {
      // Toggle solution in comments table
      const { error: commentError } = await supabase
        .from('comments')
        .update({ is_solution: !currentStatus })
        .eq('id', commentId);

      if (commentError) throw commentError;

      // Update topic solved flag
      const anyOtherSolved = comments.some(c => c.id !== commentId && c.is_solution);
      const isTopicSolved = !currentStatus || anyOtherSolved;

      const { error: topicError } = await supabase
        .from('topics')
        .update({ is_solved: isTopicSolved })
        .eq('id', topic.id);

      if (topicError) throw topicError;

      // Update local state
      setComments(prev => prev.map(c => c.id === commentId ? { ...c, is_solution: !currentStatus } : c));
      setTopic(prev => ({ ...prev, is_solved: isTopicSolved }));
    } catch (err) {
      toast.error(tx('Çözüm durumu güncellenemedi.','Could not update the solution status.'));
    }finally{setSolutionBusy(null)}
  };

  // Render Role with color mapping
  const mapRole = (role: string): 'admin' | 'moderator' | 'uzman' | 'user' => {
    if (role === 'admin') return 'admin';
    if (role === 'moderator') return 'moderator';
    if (role === 'uzman') return 'uzman';
    return 'user';
  };

  const roleLabel = (role: string) => t(`roles.${mapRole(role)}`);

  const roleColors = {
    admin: 'bg-rose-950/40 light:bg-rose-50/40 text-rose-300 light:text-rose-700 border border-rose-800/60 font-semibold',
    moderator: 'bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-300 light:text-emerald-700 border border-emerald-800/60 font-semibold',
    uzman: 'bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-300 light:text-indigo-700 border border-indigo-800/60 font-semibold',
    user: 'bg-surface-hover text-fg-3 border border-line font-medium'
  };

  // Unified markdown, BBCode [QUOTE], and math equation parser
  const renderPostContent = (text: string): React.ReactNode => {
    if (!text) return null;

    // Preprocess legacy HTML audio tags with base64 data URIs to safe [AUDIO] tags
    const processedText = text.replace(/<audio[^>]+src=["'](data:audio\/[^"']+)["'][^>]*>(?:<\/audio>)?/g, '\n\n[AUDIO]$1[/AUDIO]\n\n');

    const formatTextChunk = (chunk: string) => {
      return chunk.split('\n').map((line, lineIdx) => {
        // Audio Message Player
        if (line.includes('[AUDIO]') && line.includes('[/AUDIO]')) {
          const audioMatch = /\[AUDIO\](data:[^\]]+)\[\/AUDIO\]/.exec(line);
          if (audioMatch) {
            const audioUrl = audioMatch[1];
            return (
              <div key={lineIdx} className="my-3 p-3 bg-surface-hover border border-line rounded-md flex items-center gap-3 max-w-sm">
                <div className="w-8 h-8 rounded-md bg-indigo-950/60 light:bg-indigo-50/60 border border-indigo-800/50 flex items-center justify-center shrink-0">
                  <Volume2 size={16} className="text-indigo-400 light:text-indigo-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-semibold text-fg-4 uppercase tracking-wider mb-1">{t('audio.voiceMessage')}</p>
                  <DiscussionAudioPlayer base64={audioUrl} onPlay={stopAudio}/>
                </div>
              </div>
            );
          }
        }

        // Markdown Headers
        if (line.startsWith('### ')) {
          return (
            <h4 key={lineIdx} className="text-sm font-bold text-indigo-400 light:text-indigo-700 mt-3 mb-1.5 uppercase tracking-wide font-heading">
              {line.substring(4)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={lineIdx} className="text-base font-bold text-indigo-400 light:text-indigo-700 mt-4 mb-2 uppercase tracking-wide border-b border-line pb-1 font-heading">
              {line.substring(3)}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h2 key={lineIdx} className="text-lg font-bold text-indigo-400 light:text-indigo-700 mt-5 mb-2 uppercase tracking-wide border-b border-line pb-1 font-heading">
              {line.substring(2)}
            </h2>
          );
        }

        // Beautiful Math Formulas rendering
        if (line.includes('\\text') || line.includes('\\frac') || line.includes('\\times') || line.includes('\\\\')) {
          const displayMath = line
            .replace(/\\\\/g, '\\')
            .replace(/\\text{([^}]+)}/g, '$1')
            .replace(/\\times/g, ' × ')
            .replace(/\\frac{([^}]+)}{([^}]+)}/g, '($1 / $2)');

          return (
            <div key={lineIdx} className="my-3 p-3.5 bg-surface-hover border border-line rounded-md font-mono text-center text-xs sm:text-sm text-indigo-300 light:text-indigo-700 font-medium select-all tracking-wide">
              {displayMath}
            </div>
          );
        }

        // Inline bold parsing **bold**
        let elements: React.ReactNode[] = [];
        let lastIdx = 0;
        const boldRegex = /\*\*([^*]+)\*\*/g;
        let match;

        while ((match = boldRegex.exec(line)) !== null) {
          if (match.index > lastIdx) {
            elements.push(<BionicText key={`t${lastIdx}`} text={line.substring(lastIdx, match.index)} />);
          }
          elements.push(<strong key={match.index} className="font-semibold text-fg">{match[1]}</strong>);
          lastIdx = boldRegex.lastIndex;
        }

        if (lastIdx < line.length) {
          elements.push(<BionicText key={`t${lastIdx}`} text={line.substring(lastIdx)} />);
        }

        return (
          <p key={lineIdx} className="min-h-[1.25rem] leading-relaxed text-fg-2">
            {elements}
          </p>
        );
      });
    };

    const label=(author:string)=>t('quoteBy',{author:author||tCommon('anonymous')});
    const renderNodes=(nodes:QuoteNode[],prefix='q'):React.ReactNode[]=>nodes.map((node,index)=>{
      const key=prefix+'-'+index;
      if(node.kind==='text')return <React.Fragment key={key}>{formatTextChunk(node.value)}</React.Fragment>;
      if(node.kind==='begin')return <p key={key} className="ef-discussion-quote-marker"><Quote size={14} aria-hidden="true"/>{label(node.author)}</p>;
      if(node.kind==='end')return <p key={key} className="ef-discussion-quote-end">{tx('Alıntı sonu','End quote')}</p>;
      return <blockquote key={key} className="ef-discussion-quote">
        <p className="ef-discussion-quote-marker"><Quote size={14} aria-hidden="true"/>{label(node.author)}</p>
        <div className="ef-discussion-quote-body">{renderNodes(node.children,key)}</div>
      </blockquote>;
    });

    const parts=renderNodes(parseForumQuoteTree(processedText));
    return <div className="space-y-1.5 select-text">{parts}</div>;
  };

  return (
    <div className="ef-discussion-detail flex flex-col gap-4 text-fg-1">
      {/* Breadcrumbs */}
      <nav className="ef-discussion-breadcrumb" aria-label={tx('Sayfa yolu','Breadcrumb')}>
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1 font-medium transition-colors">
          <Home size={12} />
                {t('breadcrumb.home')}
        </Link>
        <span className="opacity-40">/</span>
              <Link href="/discussions" className="ef-text-link">{t('breadcrumb.forums')}</Link>
        {topic.category && (
          <>
            <span className="opacity-40">/</span>
            <Link href={`/category/${encodeURIComponent(topic.category.slug)}`} className="hover:text-indigo-400 light:hover:text-indigo-700 font-medium transition-colors">{topic.category.name}</Link>
          </>
        )}
        <span className="opacity-40">/</span>
        <span aria-current="page" className="font-semibold text-fg-2">{topic.title}</span>
      </nav>

      {/* Thread Header */}
      <div className="mb-2 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-fg mb-1 leading-snug break-words flex items-center flex-wrap gap-2 font-heading">
            {topic.is_pinned && (
              <span className="bg-amber-950/40 light:bg-amber-50/40 text-amber-300 light:text-amber-800 border border-amber-700/50 text-[10px] px-2 py-0.5 rounded uppercase font-semibold tracking-wider flex items-center gap-1">
                <Pin size={10} className="fill-current" /> {t('pinned')}
              </span>
            )}
            {topic.is_solved && (
              <span className="bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-300 light:text-emerald-700 border border-emerald-700/50 text-[10px] px-2 py-0.5 rounded uppercase font-semibold tracking-wider flex items-center gap-1">
                <CheckCircle2 size={10} /> {t('solved')}
              </span>
            )}
            {topic.is_locked&&<span className="ef-discussion-locked">{tx('Kilitli','Locked')}</span>}
            <span>{topic.title}</span>
          </h1>
          <div className="flex items-center gap-2 text-[11px] sm:text-xs text-fg-4 flex-wrap">
            <span>{t('startedBy')} <span className="text-indigo-400 light:text-indigo-700 hover:underline font-semibold">@{topic.author?.username || tCommon('anonymous')}</span></span>
            <span>&middot;</span>
            <span suppressHydrationWarning>{formatDistanceToNow(new Date(topic.created_at), { addSuffix: true, locale: dateLocale })}</span>
            <span>&middot;</span>
            <span className="font-mono text-fg-4">{t('viewsCount', { count: topic.views_count ?? 0 })}</span>
          </div>
        </div>

        {/* AI Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSummarizeTopic}
            disabled={!interactive||loadingSummary} aria-expanded={Boolean(topicSummary)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-raised hover:bg-surface-hover border border-line text-indigo-400 light:text-indigo-700 text-xs font-semibold transition-colors cursor-pointer"
            title={readOnly?tx('Yerel metin özeti','Local extracted summary'):t('summary.buttonTitle')}
          >
            {loadingSummary ? (
              <Loader2 size={12} className="animate-spin text-indigo-400 light:text-indigo-700" />
            ) : (
              <Sparkles size={12} className="text-amber-400 light:text-amber-800" />
            )}
            {topicSummary ? t('summary.hide') : readOnly?tx('Yerel özeti göster','Show local excerpt'):t('summary.show')}
          </button>
        </div>
      </div>

      {readOnly&&<p className="ef-preview-note">{tx('Önizleme: beğeni, yanıt, çözüm, mikrofon ve canlı yapay zekâ çağrıları kapalıdır. Yerel özet ve tarayıcı sesli okuma denenebilir.','Preview: reactions, replies, solutions, microphone and live AI calls are disabled. Local excerpts and browser read-aloud are available.')}</p>}
      {summaryError&&<p role="alert" className="ef-discussion-error">{summaryError}</p>}
      {playbackError&&<p role="alert" className="ef-discussion-error">{playbackError}</p>}
      {/* Summary View */}
      {topicSummary && (
        <div className="bg-surface-raised border border-line rounded-md p-4 text-xs sm:text-sm text-fg-2 mb-2 relative">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-indigo-400 light:text-indigo-700 uppercase tracking-wider text-xs flex items-center gap-1.5 font-heading">
              <Sparkles size={13} className="text-amber-400 light:text-amber-800" />
              {summarySource==='preview-local'||summarySource==='local-extractor'?tx('Metinden seçilen özet','Extracted text summary'):t('summary.heading')}
            </span>
            <button
              disabled={!interactive} onClick={() => handleTTS('summary', topicSummary)}
              className={`p-1 rounded hover:bg-surface-hover transition-colors flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider ${
                currentlyPlayingId === 'summary' ? 'text-rose-400 light:text-rose-700' : 'text-indigo-400 light:text-indigo-700'
              }`}
              title={currentlyPlayingId === 'summary' ? t('summary.stopTitle') : t('summary.listenTitle')}
            >
              {currentlyPlayingId === 'summary' ? <VolumeX size={13} /> : <Volume2 size={13} />}
              {currentlyPlayingId === 'summary' ? t('summary.stop') : t('summary.listen')}
            </button>
          </div>
          <div className="leading-relaxed font-normal text-fg-3" role="status">{topicSummary}</div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Feed Column */}
        <div className="flex-1 min-w-0 space-y-4">
          
          {/* Main OP Post */}
          <article className="bg-surface-raised rounded-md overflow-hidden flex flex-col md:flex-row border border-line shadow-sm">
            {/* Mobile Author Info */}
            <div className="md:hidden bg-surface border-b border-line p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UserAvatar 
                  src={topic.author?.avatar_url}
                  username={topic.author?.username}
                  name={topic.author?.full_name}
                  size="sm"
                />
                <div className="flex flex-col">
                  <Link href={`/profile/${topic.author?.username || topic.author_id}`} className="font-semibold text-indigo-400 light:text-indigo-700 hover:underline text-xs">
                    {topic.author?.full_name || topic.author?.username || tCommon('anonymous')}
                  </Link>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-semibold w-fit ${roleColors[mapRole(topic.author?.role || 'user')]}`}>
                                      {roleLabel(topic.author?.role || 'user')}
                  </span>
                </div>
              </div>
              <div className="text-[11px] font-mono text-fg-4 font-medium">#1</div>
            </div>

            {/* Desktop Author Column */}
            <div className="hidden md:flex flex-col items-center bg-surface shrink-0 w-44 p-4 border-r border-line">
              <Link href={`/profile/${topic.author?.username || topic.author_id}`} className="font-semibold text-indigo-400 light:text-indigo-700 hover:underline text-xs mb-2 truncate max-w-full">
                @{topic.author?.username || tCommon('anonymous')}
              </Link>
              <UserAvatar 
                src={topic.author?.avatar_url}
                username={topic.author?.username}
                name={topic.author?.full_name}
                size="lg"
                className="mb-3"
              />
              <div className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase tracking-wider w-full text-center mb-3 ${roleColors[mapRole(topic.author?.role || 'user')]}`}>
                              {roleLabel(topic.author?.role || 'user')}
              </div>
              <div className="w-full flex flex-col gap-1.5 text-xs text-fg-4">
                <div className="flex justify-between border-b border-line pb-1">
                  <span>{t('author.level')}</span>
                  <span className="font-semibold text-indigo-400 light:text-indigo-700">{topic.author?.level || 1}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t('author.points')}</span>
                  <span className="font-mono font-medium text-fg-3">{t('author.xp', { xp: topic.author?.xp ?? 0 })}</span>
                </div>
              </div>
            </div>

            {/* Content Column */}
            <div className="flex-1 p-4 sm:p-5 flex flex-col bg-surface-raised">
              <div className="flex items-center justify-between pb-2 mb-4 border-b border-line text-[11px] text-fg-4 font-medium">
                <time suppressHydrationWarning>{formatDistanceToNow(new Date(topic.created_at), { addSuffix: true, locale: dateLocale })}</time>
                <span className="font-mono text-fg-4">#1</span>
              </div>

              <div className="leading-relaxed text-fg-2 text-xs sm:text-sm flex-1 min-h-[100px]">
                {renderPostContent(topic.content)}
              </div>

              <div className="mt-6 pt-4 flex items-center justify-between border-t border-line">
                <button 
                  onClick={handleLikeTopic} disabled={!interactive||readOnly||authLoading||likeBusy} aria-pressed={likedTopic}
                  className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded transition-all border ${
                    likedTopic 
                      ? 'bg-rose-950/40 light:bg-rose-50/40 text-rose-300 light:text-rose-700 border-rose-800/60' 
                      : 'text-fg-4 hover:text-fg border-transparent hover:bg-surface-hover'
                  }`}
                >
                  <Heart size={14} className={likedTopic ? 'fill-current scale-110' : ''} />
                  {t('actions.like')} {topic.likes_count > 0 && `(${topic.likes_count})`}
                </button>

                <div className="flex items-center gap-2">
                  <button 
                    disabled={!interactive} onClick={() => handleTTS(topic.id, topic.content)}
                    className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
                      currentlyPlayingId === topic.id 
                        ? 'text-rose-400 light:text-rose-700 font-semibold bg-rose-950/40 light:bg-rose-50/40 border border-rose-800/60 px-2.5 py-1.5 rounded' 
                        : 'text-fg-3 hover:text-fg hover:bg-surface-hover px-2.5 py-1.5 rounded'
                    }`}
                  >
                    {currentlyPlayingId === topic.id ? <VolumeX size={13} className="animate-pulse" /> : <Volume2 size={13} />}
                    {currentlyPlayingId === topic.id ? t('actions.stopAudio') : t('actions.listen')}
                  </button>

                  <button 
                    disabled={!interactive||!canReply} onClick={() => handleQuote(topic.author?.username || tCommon('anonymous'), topic.content)}
                    className="flex items-center gap-1.5 text-xs font-medium text-fg-3 hover:text-fg hover:bg-surface-hover px-2.5 py-1.5 rounded transition-colors"
                  >
                    <Quote size={13} />
                    {t('actions.quote')}
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* Solution & Comments Section */}
          <div className="space-y-4">
            {comments.map((comment, index) => {
              const isCommentAuthorOp = comment.author_id === topic.author_id;
              const isOpOrAdmin = !authLoading&&(user?.id===topic.author_id||staff);

              return (
                <article 
                  key={comment.id}
                  id={`comment-${comment.id}`}
                  className={`rounded-md overflow-hidden flex flex-col md:flex-row border transition-all ${
                    comment.is_solution 
                      ? 'border-emerald-500/80 bg-surface-raised border-2 shadow-xs' 
                      : 'border-line bg-surface-raised'
                  }`}
                >
                  {/* Mobile View Author Bar */}
                  <div className="md:hidden bg-surface border-b border-line p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <UserAvatar 
                        src={comment.author?.avatar_url}
                        username={comment.author?.username}
                        name={comment.author?.full_name}
                        size="sm"
                      />
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <Link href={`/profile/${comment.author?.username || comment.author_id}`} className="font-semibold text-indigo-400 light:text-indigo-700 hover:underline text-xs">
                            {comment.author?.full_name || comment.author?.username || tCommon('anonymous')}
                          </Link>
                          {isCommentAuthorOp && (
                            <span className="text-[8px] bg-indigo-950/60 light:bg-indigo-50/60 text-indigo-300 light:text-indigo-700 border border-indigo-800/60 px-1 rounded uppercase font-semibold">{t('author.op')}</span>
                          )}
                        </div>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-semibold w-fit ${roleColors[mapRole(comment.author?.role || 'user')]}`}>
                                                  {roleLabel(comment.author?.role || 'user')}
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px] font-mono text-fg-4 font-medium">#{index + 2}</div>
                  </div>

                  {/* Desktop view Author Column */}
                  <div className="hidden md:flex flex-col items-center bg-surface shrink-0 w-44 p-4 border-r border-line">
                    <div className="flex flex-col items-center max-w-full">
                      <Link href={`/profile/${comment.author?.username || comment.author_id}`} className="font-semibold text-indigo-400 light:text-indigo-700 hover:underline text-xs mb-1 truncate max-w-full">
                        @{comment.author?.username || tCommon('anonymous')}
                      </Link>
                      {isCommentAuthorOp && (
                        <span className="text-[9px] bg-indigo-950/60 light:bg-indigo-50/60 text-indigo-300 light:text-indigo-700 border border-indigo-800/60 px-1.5 rounded uppercase font-semibold mb-2">{t('author.topicOwner')}</span>
                      )}
                    </div>
                    
                    <UserAvatar 
                      src={comment.author?.avatar_url}
                      username={comment.author?.username}
                      name={comment.author?.full_name}
                      size="lg"
                      className="mb-3"
                    />
                    
                    <div className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase tracking-wider w-full text-center mb-3 ${roleColors[mapRole(comment.author?.role || 'user')]}`}>
                                          {roleLabel(comment.author?.role || 'user')}
                    </div>
                    
                    <div className="w-full flex flex-col gap-1.5 text-xs text-fg-4">
                      <div className="flex justify-between border-b border-line pb-1">
                        <span>{t('author.level')}</span>
                        <span className="font-semibold text-indigo-400 light:text-indigo-700">{comment.author?.level || 1}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{t('author.points')}</span>
                        <span className="font-mono font-medium text-fg-3">{t('author.xp', { xp: comment.author?.xp ?? 0 })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Comment Body */}
                  <div className="flex-1 p-4 sm:p-5 flex flex-col bg-surface-raised">
                    <div className="flex items-center justify-between pb-2 mb-4 border-b border-line text-[11px] text-fg-4 font-medium">
                      <div className="flex items-center gap-2">
                        <time suppressHydrationWarning>{formatDistanceToNow(new Date(comment.created_at), { addSuffix: true, locale: dateLocale })}</time>
                        {comment.is_solution && (
                          <span className="inline-flex items-center gap-1.5 text-emerald-300 light:text-emerald-700 font-semibold uppercase text-[10px] tracking-wider bg-emerald-950/40 light:bg-emerald-50/40 border border-emerald-800/60 px-2 py-0.5 rounded">
                            <CheckCircle2 size={11} /> {t('actions.solutionApproved')}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-fg-4">#{index + 2}</span>
                    </div>

                    <div className="ef-discussion-post-text leading-relaxed text-fg-2 flex-1 min-h-[80px]">
                      {renderPostContent(comment.content)}
                    </div>

                    <div className="mt-6 pt-4 flex items-center justify-between border-t border-line">
                      <div className="flex items-center gap-3">
                        {isOpOrAdmin && (
                          <button 
                            onClick={() => handleToggleSolution(comment.id, comment.is_solution)} disabled={!interactive||readOnly||Boolean(solutionBusy)} aria-pressed={comment.is_solution}
                            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded transition-all border cursor-pointer ${
                              comment.is_solution 
                                ? 'bg-emerald-950/40 light:bg-emerald-50/40 border-emerald-800/60 text-emerald-300 light:text-emerald-700' 
                                : 'bg-surface-hover border-line text-fg-3 hover:text-fg hover:border-slate-600'
                            }`}
                          >
                            <CheckSquare size={13} />
                            {comment.is_solution ? t('actions.unmarkSolution') : t('actions.markSolution')}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button 
                          disabled={!interactive} onClick={() => handleTTS(comment.id, comment.content)}
                          className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
                            currentlyPlayingId === comment.id 
                              ? 'text-rose-400 light:text-rose-700 font-semibold bg-rose-950/40 light:bg-rose-50/40 border border-rose-800/60 px-2.5 py-1.5 rounded' 
                              : 'text-fg-3 hover:text-fg hover:bg-surface-hover px-2.5 py-1.5 rounded'
                          }`}
                        >
                          {currentlyPlayingId === comment.id ? <VolumeX size={13} className="animate-pulse" /> : <Volume2 size={13} />}
                          {currentlyPlayingId === comment.id ? t('actions.stopAudio') : t('actions.listen')}
                        </button>

                        <button 
                          disabled={!interactive||!canReply} onClick={() => handleQuote(comment.author?.username || tCommon('anonymous'), comment.content)}
                          className="flex items-center gap-1.5 text-xs font-medium text-fg-3 hover:text-fg hover:bg-surface-hover px-2.5 py-1.5 rounded transition-colors"
                        >
                          <Quote size={13} />
                          {t('actions.reply')}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Quick Reply Form */}
          <section id="discussion-reply" tabIndex={-1} className="border border-line bg-surface-raised rounded-md mt-6 overflow-hidden">
            <h2 className="bg-surface-hover border-b border-line text-indigo-400 light:text-indigo-700 font-semibold uppercase text-xs tracking-wider py-2.5 px-4 m-0 font-heading">
              {t('reply.heading')}
            </h2>
            <div className="p-4 bg-surface-raised">
              {user ? (
                <form onSubmit={handleReplySubmit}>
                  {authLoading?<p role="status" className="ef-subtle">{tx('Oturum kontrol ediliyor…','Checking your session…')}</p>:!canReply&&<p className="ef-discussion-error">{tx('Kilitli konulara yanıt gönderilemez.','Replies are closed for this topic.')}</p>}
                  {/* Voice tools action bar */}
                  <div className="flex flex-wrap items-center gap-3 mb-3 pb-3 border-b border-line">
                    <div className="flex items-center gap-1">
                      <VoiceInput disabled={!interactive||readOnly||!canReply} onTranscript={(text) => setReplyContent(prev => (prev + ' ' + text).trim())} label={t('reply.voiceLabel')} />
                                            <span className="text-[10px] text-fg-4 font-semibold uppercase tracking-wide">{t('reply.speechToText')}</span>
                    </div>
                    <div className="h-4 w-[1px] bg-line" />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={isRecording ? stopRecording : startRecording} disabled={!interactive||readOnly||!canReply||recordingBusy} aria-pressed={isRecording}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                          isRecording 
                            ? 'bg-rose-950/40 light:bg-rose-50/40 border-rose-700/60 text-rose-300 light:text-rose-700 animate-pulse' 
                            : 'bg-surface-hover border-line text-fg-3 hover:border-indigo-400 light:hover:border-indigo-700 hover:text-fg'
                        }`}
                      >
                        <Radio size={13} className={isRecording ? 'animate-pulse text-rose-400 light:text-rose-700' : 'text-indigo-400 light:text-indigo-700'} />
                        {isRecording ? t('reply.stopAndAdd', { time: `${Math.floor(recordingTime / 60).toString().padStart(2, '0')}:${(recordingTime % 60).toString().padStart(2, '0')}` }) : t('reply.record')}
                      </button>
                    </div>
                  </div>

                  <label htmlFor="discussion-reply-text" className="ef-discussion-label">{t('reply.heading')}</label>
                  <textarea id="discussion-reply-text" ref={replyInputRef}
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    className="w-full bg-surface-hover border border-line rounded-md p-3 min-h-[140px] text-xs sm:text-sm focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 text-fg-1 placeholder:text-fg-4 mb-3 leading-relaxed"
                    placeholder={t('reply.placeholder')}
                    disabled={!interactive||submitting||!canReply}
                  />
                  <div className="flex justify-end">
                    <button 
                      type="submit"
                      disabled={!interactive||readOnly||!canReply||submitting||isRecording||recordingBusy||!replyContent.trim()}
                      className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-5 h-9 rounded-md text-xs font-semibold transition-all shadow-md flex items-center gap-2 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          {t('reply.sending')}
                        </>
                      ) : (
                        <>
                          <Send size={13} />
                          {t('reply.send')}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center py-6">
                  <p className="text-fg-4 text-xs sm:text-sm mb-3">{t('reply.loginRequired')}</p>
                  <Link href={'/login?returnTo='+encodeURIComponent('/discussions/'+topic.id)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-md text-xs font-semibold transition-colors inline-flex min-h-[44px] items-center">
                    {t('reply.loginLink')}
                  </Link>
                </div>
              )}
            </div>
          </section>

          <RelatedPublicTopics topic={initialTopic} viewer={user?.id??null} loading={authLoading}/>

          <div className="ef-discussion-bottom"><Link className="ef-text-link" href="/discussions">{tx('Tüm tartışmalara dön','Back to discussions')}</Link><a className="ef-text-link" href="#discussion-reply">{tx('Yanıt alanı','Reply area')}</a></div>
          {!readOnly&&<TopicReaders summary={readers}/>}

        </div>

        {/* Sidebar Component */}
        <div className="lg:w-80 shrink-0">
          <ClassicSidebar />
        </div>
      </div>
    </div>
  );
}
