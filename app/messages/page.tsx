'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ConversationList } from '@/components/messages/conversation-list';
import { ChatBox } from '@/components/messages/chat-box';
import { useAuth } from '@/components/providers/auth-provider';
import { supabase } from '@/lib/supabase';
import { MessageSquare, Loader2, Menu, Sparkles, Plus, Search, User } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { generateUUID } from '@/lib/utils';
import { createOrGetConversationAction, getUserConversationsAction } from '@/app/actions';
import { UserAvatar } from '@/components/ui/user-avatar';

export default function MessagesPage() {
  const t = useTranslations('cookie.messages.page');
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <Loader2 className="animate-spin text-indigo-400 light:text-indigo-700 mb-2 size-7" />
        <p className="text-xs text-fg-4 font-mono">{t('loadingMessages')}</p>
      </div>
    }>
      <MessagesContent />
    </Suspense>
  );
}

function MessagesContent() {
  const t = useTranslations('cookie.messages.page');
  const searchParams = useSearchParams();
  const targetUserId = searchParams?.get('userId');

  const { user, profile, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [initializedTarget, setInitializedTarget] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showListOnMobile, setShowListOnMobile] = useState(true);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [searchMemberQuery, setSearchMemberQuery] = useState('');
  const [searchedProfiles, setSearchedProfiles] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const initiateDirectConversation = async (targetId: string, currentConvs: any[]) => {
    if (!user || !targetId) return;

    try {
      const res = await createOrGetConversationAction(targetId);
      if (!res.success) {
        toast.error(res.error || t('toast.startFailed'));
        return;
      }

      const conversationId = res.conversationId!;
      const otherProfile = res.otherUser;

      const newConvItem = {
        id: conversationId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        other_user: otherProfile,
        last_message: null,
        unread_count: 0
      };

      setConversations(prev => {
        const exists = prev.some(c => c.id === conversationId);
        const updated = exists ? prev : [newConvItem, ...prev];
        return updated;
      });
      setSelectedConvId(conversationId);
      setShowListOnMobile(false);
      if (res.isNew) {
        toast.success(t('toast.chatOpened', { name: otherProfile?.full_name || otherProfile?.username || '' }));
      }
    } catch (err) {
      console.error('Error initiating direct conversation:', err);
      toast.error(t('toast.startError'));
    }
  };

  useEffect(() => {
    if (!user) return;

    const fetchConversations = async () => {
      try {
        if (conversations.length === 0) {
          setLoading(true);
        }

        let processed: any[] = [];

        // 1. Try server action first
        const res = await getUserConversationsAction();
        if (res.success && Array.isArray(res.conversations)) {
          processed = res.conversations;
        } else {
          // 2. Fallback to client query
          const { data: membersData } = await supabase
            .from('conversation_members')
            .select('conversation_id')
            .eq('user_id', user.id);

          const convIds = membersData?.map(m => m.conversation_id) || [];
          
          if (convIds.length > 0) {
            const { data: convData } = await supabase
              .from('conversations')
              .select(`
                *,
                members:conversation_members(
                  user:profiles(*)
                ),
                last_message:messages(*)
              `)
              .in('id', convIds)
              .order('updated_at', { ascending: false });

            processed = convData?.filter(conv => (conv.last_message || []).length > 0).map(conv => {
              const otherMember = conv.members?.find((m: any) => m?.user?.id !== user.id);
              const lastMsg = conv.last_message && conv.last_message.length > 0 
                ? conv.last_message.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]
                : null;
              
              return {
                ...conv,
                other_user: otherMember?.user,
                last_message: lastMsg,
                unread_count: 0
              };
            }) || [];
          }
        }

        if (processed.length > 0 || conversations.length === 0) {
          setConversations(processed);
        }

        // If targetUserId is present in URL params and not yet initialized for this target
        if (targetUserId && initializedTarget !== targetUserId) {
          const existing = (processed.length > 0 ? processed : conversations).find(c => 
            c.other_user?.id === targetUserId || 
            c.other_user?.username?.toLowerCase() === targetUserId.toLowerCase()
          );
          if (existing) {
            setSelectedConvId(existing.id);
            setShowListOnMobile(false);
            setInitializedTarget(targetUserId);
          } else {
            await initiateDirectConversation(targetUserId, processed);
            setInitializedTarget(targetUserId);
          }
        }
      } catch (err) {
        console.error('Error fetching conversations:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, [user, targetUserId]);

  const handleSearchMembers = async (q: string) => {
    setSearchMemberQuery(q);
    if (!q.trim()) {
      setSearchedProfiles([]);
      return;
    }
    setSearchLoading(true);
    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user?.id)
        .or(`username.ilike.%${q}%,full_name.ilike.%${q}%`)
        .limit(8);

      setSearchedProfiles(data || []);
    } catch (err) {
      console.error('Error searching members:', err);
    } finally {
      setSearchLoading(false);
    }
  };

  const selectedConversation = conversations.find(c => c.id === selectedConvId);

  const activeProfile = profile || (user ? {
    id: user.id,
    username: user.user_metadata?.username || user.email?.split('@')[0] || 'kullanici',
    full_name: user.user_metadata?.full_name || null,
    avatar_url: user.user_metadata?.avatar_url || null,
    role: 'user' as const,
    level: 1,
    xp: 0,
    reputation_points: 0,
    bio: null,
    is_verified: false,
    accessibility_prefs: null,
    updated_at: new Date().toISOString()
  } : null);

  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <Loader2 className="animate-spin text-indigo-400 light:text-indigo-700 mb-2 size-7" />
        <p className="text-xs text-fg-4 font-mono">{t('checkingSession')}</p>
      </div>
    );
  }

  if (!user || !activeProfile) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center max-w-md mx-auto min-h-[400px]">
        <div className="w-16 h-16 rounded-md bg-surface-hover border border-line text-indigo-400 light:text-indigo-700 flex items-center justify-center mb-4 mx-auto shadow-sm">
          <MessageSquare size={32} />
        </div>
        <h1 className="text-xl font-bold text-fg mb-2         font-heading">{t('title')}</h1>
        <p className="text-xs text-fg-4 mb-6 leading-relaxed font-normal">
                  {t('loginPrompt')}
        </p>
        <Link
          href="/login?redirect=/messages"
          className="px-6 py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-sm"
        >
                  {t('login')}
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col h-[calc(100dvh-130px)] md:h-[calc(100vh-160px)] min-h-[460px] max-w-7xl mx-auto px-2 sm:px-4">
      {/* New Chat Modal */}
      {isNewChatModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            onClick={() => setIsNewChatModalOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-xs"
          />
          <div className="w-full max-w-md bg-surface-raised border border-line rounded-lg shadow-2xl overflow-hidden relative z-10 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="text-sm font-bold text-fg font-heading">{t('newChatTitle')}</h2>
              <button 
                onClick={() => setIsNewChatModalOpen(false)}
                className="text-fg-4 hover:text-fg text-xs px-2.5 py-1 rounded-md bg-surface-hover border border-line cursor-pointer font-medium"
              >
                {t('close')}
              </button>
            </div>

            <input
              type="text"
              value={searchMemberQuery}
              onChange={(e) => handleSearchMembers(e.target.value)}
              aria-label={t('memberSearchLabel')}
              placeholder={t('memberSearchPlaceholder')}
              className="w-full bg-surface-hover border border-line rounded-md px-3.5 py-2 text-xs font-medium text-fg placeholder:text-fg-5 outline-none focus:border-indigo-400 light:focus:border-indigo-700"
              autoFocus
            />

            <div className="max-h-60 overflow-y-auto divide-y divide-line space-y-1">
              {searchLoading ? (
                <div className="py-6 text-center text-xs text-fg-4 font-medium">
                  <Loader2 className="size-4 animate-spin mx-auto mb-1 text-indigo-400 light:text-indigo-700" />
                  {t('searching')}
                </div>
              ) : searchedProfiles.length > 0 ? (
                searchedProfiles.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setIsNewChatModalOpen(false);
                      initiateDirectConversation(p.id, conversations);
                    }}
                    className="w-full p-2.5 rounded-md hover:bg-surface-hover flex items-center gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="size-8 rounded-md bg-indigo-950/60 light:bg-indigo-50/60 border border-indigo-800/60 text-indigo-400 light:text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                      {(p.full_name || p.username || 'U')[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-fg truncate">{p.full_name || p.username}</div>
                      <div className="text-[10px] text-indigo-400 light:text-indigo-700 font-mono truncate">@{p.username || t('noUsername')}</div>
                    </div>
                  </button>
                ))
              ) : searchMemberQuery ? (
                <div className="py-4 text-center text-xs text-fg-4                 font-normal">{t('noMembers')}</div>
              ) : (
                                <div className="py-4 text-center text-xs text-fg-4 font-normal">{t('searchPrompt')}</div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-h-0 py-2">
        <div className="flex items-center justify-between gap-2.5 mb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-md bg-surface-hover border border-line text-indigo-400 light:text-indigo-700 shadow-sm">
              <MessageSquare size={18} />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-fg tracking-tight               font-heading">{t('title')}</h1>
                            <p className="text-xs text-fg-4 font-normal">{t('subtitle')}</p>
            </div>
          </div>

          <button
            onClick={() => setIsNewChatModalOpen(true)}
            className="px-3.5 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition-colors cursor-pointer hidden sm:flex items-center gap-1.5 shadow-sm"
          >
            <Plus size={15} />
            <span>{t('newMessage')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 bg-surface-raised border border-line rounded-lg overflow-hidden shadow-lg">
          {/* List Sidebar */}
          <div className={`${showListOnMobile ? 'flex' : 'hidden'} md:flex flex-col md:col-span-4 lg:col-span-3 border-r border-line h-full overflow-hidden`}>
            <div className="p-3 border-b border-line bg-surface-hover flex items-center justify-between">
              <span className="text-xs font-semibold text-fg-2 uppercase tracking-wider font-heading">{t('conversations')}</span>
              <button
                onClick={() => setIsNewChatModalOpen(true)}
                className="text-[11px] text-indigo-400 light:text-indigo-700 hover:text-indigo-300 light:hover:text-indigo-700 font-semibold cursor-pointer"
              >
                {t('newShort')}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <ConversationList 
                conversations={conversations} 
                selectedId={selectedConvId || undefined} 
                onSelect={(id) => {
                  setSelectedConvId(id);
                  setShowListOnMobile(false);
                }} 
                onStartNewChat={() => setIsNewChatModalOpen(true)}
                loading={loading}
              />
            </div>
          </div>

          {/* Chat Content */}
          <div className={`${!showListOnMobile ? 'flex' : 'hidden'} md:flex flex-col md:col-span-8 lg:col-span-9 h-full relative bg-surface`}>
            {selectedConversation ? (
              <ChatBox 
                conversationId={selectedConversation.id} 
                currentUserProfile={activeProfile} 
                otherUser={selectedConversation.other_user} 
                onBack={() => setShowListOnMobile(true)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 text-fg-4">
                <MessageSquare size={48} className="mb-3 opacity-30 text-indigo-400 light:text-indigo-700" />
                <h2 className="text-sm font-semibold text-fg                 font-heading">{t('selectChat')}</h2>
                <p className="text-xs text-fg-4 mt-1 max-w-xs leading-relaxed mb-4 font-normal">
                                  {t('selectChatDescription')}
                </p>
                <button
                  onClick={() => setIsNewChatModalOpen(true)}
                  className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition-colors cursor-pointer shadow-sm"
                >
                                  {t('startChat')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
