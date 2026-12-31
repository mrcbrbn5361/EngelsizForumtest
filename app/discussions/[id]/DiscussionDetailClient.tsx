'use client';

import { parseForumQuotes, quoteSpeech, type QuotePart } from '@/lib/forum-quotes';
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
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useDateLocale, useIntlLocale } from '@/hooks/use-locale-format';
import { VoiceInput } from '@/components/accessibility/voice-input';
import { base64ToBlobUrl } from '@/lib/utils';
import { createNotificationAction } from '@/app/actions';

function DiscussionAudioPlayer({ base64 }: { base64: string }) {
  const t = useTranslations('discussions.detail.audio');
  const [blobUrl, setBlobUrl] = useState<string>('');

  useEffect(() => {
    if (!base64) return;
    try {
      const url = base64ToBlobUrl(base64, 'audio/webm');
      setBlobUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } catch (e) {
      console.error('Error creating Blob URL for discussion audio:', e);
    }
  }, [base64]);

  if (!blobUrl) {
    return <span className="text-xs text-fg-5 italic block my-2">{t('loading')}</span>;
  }

  return (
    <audio controls src={blobUrl} className="w-full h-8 outline-none" />
  );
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
  };
}

interface DiscussionDetailClientProps {
  initialTopic: TopicData;
  initialComments: CommentData[];
  children?: React.ReactNode;
}

export default function DiscussionDetailClient({ initialTopic, initialComments, children }: DiscussionDetailClientProps) {
  const t = useTranslations('discussions.detail');
  const tCommon = useTranslations('discussions.common');
  const dateLocale = useDateLocale();
  const intlLocale = useIntlLocale();
  const { user, profile } = useAuth();
  const { showReadingPresence } = useAccessibility();
  const readers = useTopicReaders(
    initialTopic?.id,
    user ? { userId: user.id, username: profile?.username || t('memberFallback') } : null,
    !showReadingPresence
  );
  const [topic, setTopic] = useState<TopicData>(initialTopic);
  const [comments, setComments] = useState<CommentData[]>(initialComments);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [likedTopic, setLikedTopic] = useState(false);
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [commentLikesCounts, setCommentLikesCounts] = useState<Record<string, number>>({});
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  
  const [topicSummary, setTopicSummary] = useState<string | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [currentlyPlayingId, setCurrentlyPlayingId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const recordingTimerRef = useRef<any>(null);

  // Stop any playing TTS audio
  const stopAudio = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }
    setCurrentlyPlayingId(null);
  };

  // Clean audio and timers on unmount
  useEffect(() => {
    return () => {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

  // Summarize Topic with Yeterly AI
  const handleSummarizeTopic = async () => {
    if (topicSummary) {
      setTopicSummary(null);
      return;
    }
    
    setLoadingSummary(true);
    toast.info(t('toasts.summarizing'));
    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: topic.title,
          content: topic.content
        })
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || t('toasts.summaryFailed'));
      } else if (data.summary || data.text) {
        setTopicSummary(data.summary || data.text);
        toast.success(t('toasts.summaryCreated'));
      } else {
        toast.error(t('toasts.summaryFailed'));
      }
    } catch (e) {
      console.error(e);
      toast.error(t('toasts.connectionError'));
    } finally {
      setLoadingSummary(false);
    }
  };

  // TTS Reader with Yeterly / browser Speech API fallback
  const handleTTS = async (id: string, text: string) => {
    if (currentlyPlayingId === id) {
      stopAudio();
      return;
    }

    stopAudio();
    setCurrentlyPlayingId(id);
    toast.info(t('toasts.loadingAudio'));

    try {
      const response = await fetch('/api/yeterly/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      const data = await response.json();

      if (data.success && data.audio_base64) {
        const audioSrc = base64ToBlobUrl(data.audio_base64);
        const audio = new Audio(audioSrc);
        audioElementRef.current = audio;
        audio.play();
        audio.onended = () => {
          setCurrentlyPlayingId(null);
        };
      } else {
        // Fallback to browser Speech Synthesis
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = intlLocale;
        utterance.onend = () => setCurrentlyPlayingId(null);
        utterance.onerror = () => {
          setCurrentlyPlayingId(null);
          toast.error(t('toasts.ttsFailed'));
        };
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      console.error(e);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = intlLocale;
      utterance.onend = () => setCurrentlyPlayingId(null);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }
  };

  // Voice Recording (Voice Message) functions
  const startRecording = async () => {
    try {
      if (typeof window === 'undefined' || !navigator?.mediaDevices?.getUserMedia) {
        toast.error(t('toasts.recordingUnsupported'));
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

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
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64DataUrl = reader.result as string;
          const audioTag = `[AUDIO]${base64DataUrl}[/AUDIO]\n`;
          setReplyContent(prev => prev + audioTag);
          toast.success(t('toasts.recordingAdded'));
        };
        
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
      toast.error(t('toasts.micDenied'));
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    }
  };
  
  const replyInputRef = useRef<HTMLTextAreaElement>(null);
  const loginLinkRef = useRef<HTMLAnchorElement>(null);

  // Load user likes status and additional comments likes meta
  useEffect(() => {
    if (!user) return;
    const userId = user.id;

    // Check if user liked the main topic
    async function checkTopicLike() {
      const { data, error } = await supabase
        .from('reactions')
        .select('*')
        .eq('user_id', userId)
        .eq('topic_id', topic.id)
        .maybeSingle();

      if (!error && data) {
        setLikedTopic(true);
      }
    }

    checkTopicLike();

    // Increment view count securely once on mount
    async function incrementViews() {
      try {
        await supabase
          .from('topics')
          .update({ views_count: (topic.views_count || 0) + 1 })
          .eq('id', topic.id);
      } catch (e) {
        console.error("Error incrementing views:", e);
      }
      
      setTopic(prev => ({ ...prev, views_count: (prev.views_count || 0) + 1 }));
    }

    incrementViews();
  }, [user, topic.id]);

  // Handle Like Topic
  const handleLikeTopic = async () => {
    if (!user) {
      alert(t('alerts.loginToLike'));
      return;
    }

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

        setTopic(prev => ({ ...prev, likes_count: (prev.likes_count || 0) + 1 }));
        setLikedTopic(true);

        // Send push notification to topic author
        if (topic.author_id !== user.id) {
          createNotificationAction({ type: 'like', topicId: topic.id }).catch(notifErr => console.warn("Notification insert warning:", notifErr));
        }
      }
    } catch (err) {
      console.error('Like error:', err);
    }
  };

  // Handle Quick Reply submit
  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert(t('alerts.loginToReply'));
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

      if (data) {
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
      alert(t('alerts.replyFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const quoteBy = (author: string) => t('quoteBy', { author: author || tCommon('anonymous') });

  const listenToPost = (id: string, content: string) =>
    handleTTS(id, quoteSpeech(content, quoteBy, t('audio.voiceMessage'), t('quoteEnd')));

  const handleQuote = (authorName: string, quoteText: string) => {
    if (!user) {
      loginLinkRef.current?.focus();
      return;
    }
    if (submitting) return;
    const formattedQuote = `[QUOTE="${authorName}"]${quoteText}[/QUOTE]\n`;
    setReplyContent(prev => prev + formattedQuote);
    requestAnimationFrame(() => {
      const input = replyInputRef.current;
      if (!input) return;
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
      input.scrollIntoView({ block: 'center' });
    });
  };

  // Mark Comment as Solution
  const handleToggleSolution = async (commentId: string, currentStatus: boolean) => {
    // Only author or admin/moderator can mark solution
    const canManage = user?.id === topic.author_id || profile?.role === 'admin' || profile?.role === 'moderator';
    if (!canManage) return;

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
      console.error('Toggle solution error:', err);
    }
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
      return chunk.split(/\n|(?=\[AUDIO\]data:)|(?<=\[\/AUDIO\])/).map((line, lineIdx) => {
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
                  <DiscussionAudioPlayer base64={audioUrl} />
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

    const renderParts = (parts: QuotePart[]): React.ReactNode =>
      parts.map((part, index) => {
        if (typeof part === 'string') {
          return <React.Fragment key={index}>{formatTextChunk(part)}</React.Fragment>;
        }

        if ('end' in part) return <p key={index} className="italic text-fg-2">{t('quoteEnd')}</p>;
        const label = quoteBy(part.author);
        if (!part.children) return <p key={index} className="font-semibold text-fg">{label}</p>;

        return (
          <figure key={index} className="my-3 rounded-md border border-line bg-surface-hover p-2 sm:p-3">
            <figcaption className="mb-1.5 flex items-start gap-1.5 font-semibold text-fg-1">
              <Quote size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>{label}</span>
            </figcaption>
            <blockquote className="m-0 space-y-1.5 border-s-2 border-line ps-2">
              {renderParts(part.children)}
            </blockquote>
          </figure>
        );
      });

    return (
      <div className="space-y-1.5 select-text [overflow-wrap:anywhere]">
        {renderParts(parseForumQuotes(processedText))}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 text-fg-1">
      {/* Breadcrumbs */}
      <div className="bg-surface-raised px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-fg-4 border border-line rounded-md mb-2">
        <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1 font-medium transition-colors">
          <Home size={12} />
                {t('breadcrumb.home')}
        </Link>
        <span className="opacity-40">/</span>
              <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 font-medium transition-colors">{t('breadcrumb.forums')}</Link>
        {topic.category && (
          <>
            <span className="opacity-40">/</span>
            <Link href={`/discussions?kategori=${topic.category.slug}`} className="hover:text-indigo-400 light:hover:text-indigo-700 font-medium transition-colors">{topic.category.name}</Link>
          </>
        )}
        <span className="opacity-40">/</span>
        <span className="font-semibold text-fg-2 truncate max-w-[200px] sm:max-w-xs">{topic.title}</span>
      </div>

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
            <span>{topic.title}</span>
          </h1>
          <div className="flex items-center gap-2 text-[11px] sm:text-xs text-fg-4 flex-wrap">
            <span>{t('startedBy')} <span className="text-indigo-400 light:text-indigo-700 hover:underline font-semibold">@{topic.author?.username || tCommon('anonymous')}</span></span>
            <span>&middot;</span>
            <span suppressHydrationWarning>{formatDistanceToNow(new Date(topic.created_at), { addSuffix: true, locale: dateLocale })}</span>
            <span>&middot;</span>
            <span className="font-mono text-fg-4">{t('viewsCount', { count: topic.views_count || 1 })}</span>
          </div>
        </div>

        {/* AI Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSummarizeTopic}
            disabled={loadingSummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-raised hover:bg-surface-hover border border-line text-indigo-400 light:text-indigo-700 text-xs font-semibold transition-colors cursor-pointer"
            title={t('summary.buttonTitle')}
          >
            {loadingSummary ? (
              <Loader2 size={12} className="animate-spin text-indigo-400 light:text-indigo-700" />
            ) : (
              <Sparkles size={12} className="text-amber-400 light:text-amber-800" />
            )}
            {topicSummary ? t('summary.hide') : t('summary.show')}
          </button>
        </div>
      </div>

      {/* Yeterly AI Summary View */}
      {topicSummary && (
        <div className="bg-surface-raised border border-line rounded-md p-4 text-xs sm:text-sm text-fg-2 mb-2 relative">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-indigo-400 light:text-indigo-700 uppercase tracking-wider text-xs flex items-center gap-1.5 font-heading">
              <Sparkles size={13} className="text-amber-400 light:text-amber-800" />
              {t('summary.heading')}
            </span>
            <button
              onClick={() => handleTTS('summary', topicSummary)}
              className={`p-1 rounded hover:bg-surface-hover transition-colors flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider ${
                currentlyPlayingId === 'summary' ? 'text-rose-400 light:text-rose-700' : 'text-indigo-400 light:text-indigo-700'
              }`}
              title={currentlyPlayingId === 'summary' ? t('summary.stopTitle') : t('summary.listenTitle')}
            >
              {currentlyPlayingId === 'summary' ? <VolumeX size={13} /> : <Volume2 size={13} />}
              {currentlyPlayingId === 'summary' ? t('summary.stop') : t('summary.listen')}
            </button>
          </div>
          <div className="leading-relaxed font-normal text-fg-3">{topicSummary}</div>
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
                  <span className="font-mono font-medium text-fg-3">{t('author.xp', { xp: topic.author?.xp || 10 })}</span>
                </div>
              </div>
            </div>

            {/* Content Column */}
            <div className="min-w-0 flex-1 p-4 sm:p-5 flex flex-col bg-surface-raised">
              <div className="flex items-center justify-between pb-2 mb-4 border-b border-line text-[11px] text-fg-4 font-medium">
                <time suppressHydrationWarning>{formatDistanceToNow(new Date(topic.created_at), { addSuffix: true, locale: dateLocale })}</time>
                <span className="font-mono text-fg-4">#1</span>
              </div>

              <div className="leading-relaxed text-fg-2 text-xs sm:text-sm flex-1 min-h-[100px]">
                {renderPostContent(topic.content)}
              </div>

              <div className="mt-6 pt-4 flex flex-wrap items-center justify-between gap-y-2 border-t border-line">
                <button 
                  onClick={handleLikeTopic}
                  className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded transition-all border ${
                    likedTopic 
                      ? 'bg-rose-950/40 light:bg-rose-50/40 text-rose-300 light:text-rose-700 border-rose-800/60' 
                      : 'text-fg-4 hover:text-fg border-transparent hover:bg-surface-hover'
                  }`}
                >
                  <Heart size={14} className={likedTopic ? 'fill-current scale-110' : ''} />
                  {t('actions.like')} {topic.likes_count > 0 && `(${topic.likes_count})`}
                </button>

                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <button 
                    onClick={() => listenToPost(topic.id, topic.content)}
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
                    onClick={() => handleQuote(topic.author?.username || tCommon('anonymous'), topic.content)}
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
              const isOpOrAdmin = user?.id === topic.author_id || profile?.role === 'admin' || profile?.role === 'moderator';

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
                        <span className="font-mono font-medium text-fg-3">{t('author.xp', { xp: comment.author?.xp || 10 })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Comment Body */}
                  <div className="min-w-0 flex-1 p-4 sm:p-5 flex flex-col bg-surface-raised">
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

                    <div className="leading-relaxed text-fg-2 text-xs sm:text-sm flex-1 min-h-[80px]">
                      {renderPostContent(comment.content)}
                    </div>

                    <div className="mt-6 pt-4 flex flex-wrap items-center justify-between gap-y-2 border-t border-line">
                      <div className="flex items-center gap-3">
                        {isOpOrAdmin && (
                          <button 
                            onClick={() => handleToggleSolution(comment.id, comment.is_solution)}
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

                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <button 
                          onClick={() => listenToPost(comment.id, comment.content)}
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
                          onClick={() => handleQuote(comment.author?.username || tCommon('anonymous'), comment.content)}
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
          <div className="border border-line bg-surface-raised rounded-md shadow-sm mt-6 overflow-hidden">
            <h2 id="quick-reply-heading" className="bg-surface-hover border-b border-line text-indigo-400 light:text-indigo-700 font-semibold uppercase text-xs tracking-wider py-2.5 px-4 m-0 font-heading">
              {t('reply.heading')}
            </h2>
            <div className="p-4 bg-surface-raised">
              {user ? (
                <form onSubmit={handleReplySubmit}>
                  {/* ACCESSIBLE VOICE TOOLS ACTION BAR (WCAG AAA Support) */}
                  <div className="flex flex-wrap items-center gap-3 mb-3 pb-3 border-b border-line">
                    <div className="flex items-center gap-1">
                      <VoiceInput onTranscript={(text) => setReplyContent(prev => (prev + ' ' + text).trim())} label={t('reply.voiceLabel')} />
                                            <span className="text-[10px] text-fg-4 font-semibold uppercase tracking-wide">{t('reply.speechToText')}</span>
                    </div>
                    <div className="h-4 w-[1px] bg-line" />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={isRecording ? stopRecording : startRecording}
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

                  <textarea
                    ref={replyInputRef}
                    aria-labelledby="quick-reply-heading"
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    className="w-full bg-surface-hover border border-line rounded-md p-3 min-h-[140px] text-xs sm:text-sm focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700 text-fg-1 placeholder:text-fg-4 mb-3 leading-relaxed"
                    placeholder={t('reply.placeholder')}
                    disabled={submitting}
                  />
                  <div className="flex justify-end">
                    <button 
                      type="submit"
                      disabled={submitting || !replyContent.trim()}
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
                  <Link ref={loginLinkRef} href="/login" className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-md text-xs font-semibold transition-colors inline-block">
                    {t('reply.loginLink')}
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Breadcrumbs */}
          <div className="bg-surface-raised px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-fg-4 border border-line rounded-md mt-4">
            <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 flex items-center gap-1 font-medium transition-colors">
              <Home size={12} />
                        {t('breadcrumb.home')}
            </Link>
            <span className="opacity-40">/</span>
                      <Link href="/" className="hover:text-indigo-400 light:hover:text-indigo-700 font-medium transition-colors">{t('breadcrumb.forums')}</Link>
            {topic.category && (
              <>
                <span className="opacity-40">/</span>
                <Link href={`/discussions?kategori=${topic.category.slug}`} className="hover:text-indigo-400 light:hover:text-indigo-700 font-medium transition-colors">{topic.category.name}</Link>
              </>
            )}
            <span className="opacity-40">/</span>
            <span className="font-semibold text-fg-2 truncate max-w-[200px] sm:max-w-xs">{topic.title}</span>
          </div>

          <TopicReaders summary={readers} />
          {children}

        </div>

        {/* Sidebar Component */}
        <div className="lg:w-80 shrink-0">
          <ClassicSidebar />
        </div>
      </div>
    </div>
  );
}
