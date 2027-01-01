'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { User } from '@supabase/supabase-js';
import { Profile } from '@/types/database';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  readOnly: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({ 
  user: null, 
  profile: null, 
  loading: true,
  readOnly: false,
  refreshProfile: async () => {},
  signOut: async () => {}
});

export function AuthProvider({ children, readOnly = false }: { children: React.ReactNode; readOnly?: boolean }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  // Separate session ordering from profile request ordering. Old account
  // responses must not become the current account's client-visible profile.
  const accountIdRef=useRef<string|null>(null);
  const sessionRequest=useRef(0),profileRequest=useRef(0);
  const applyUser=useCallback((next:User|null)=>{
    const nextId=next?.id??null,changed=accountIdRef.current!==nextId;
    if(changed||!nextId){
      accountIdRef.current=nextId;profileRequest.current++;setProfile(null);
    }
    if(changed&&nextId)setLoading(true);
    setUser(next);
  },[]);

  const fetchProfile = useCallback(async (authUser: User) => {
    if(accountIdRef.current!==authUser.id)return;
    const ticket=++profileRequest.current;
    const active=()=>accountIdRef.current===authUser.id&&profileRequest.current===ticket;
    if (!isSupabaseConfigured) {
      console.warn('Supabase URL is not configured.');
      return;
    }

    const maxAttempts = 3;

    for (let i = 0; i < maxAttempts; i++) {
      if(!active())return;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle();
        if(!active())return;

        if (error) {
          const errMsg = error.message || String(error);
          if (errMsg.includes('Failed to fetch') || errMsg.includes('NetworkError') || errMsg.includes('TypeError')) {
            console.warn('Network issue fetching profile from Supabase');
            setProfile(null);
            return;
          }
        } else if (data) {
          // Only an exact verified current-account row is a profile.
          if(data.id!==authUser.id){setProfile(null);return;}
          let finalProfile = data;
          const userMetaAvatar = (authUser.user_metadata?.avatar_url as string) || (authUser.user_metadata?.picture as string) || null;
          
          // Auto-sync avatar if missing in profile row but present in auth metadata
          if (!data.avatar_url && userMetaAvatar) {
            finalProfile = { ...finalProfile, avatar_url: userMetaAvatar };
            if (!readOnly&&active()) supabase.from('profiles').update({ avatar_url: userMetaAvatar }).eq('id', authUser.id).then();
          }

          if(active())setProfile(finalProfile);
          return;
        } else {
          if (readOnly) { setProfile(null); return; }
          // Profile does not exist - Let's auto-create it!
          const defaultUsername = authUser.email ? authUser.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') : `user_${authUser.id.substring(0, 5)}`;
          const defaultRole = 'user';
          const metaAvatar = (authUser.user_metadata?.avatar_url as string) || (authUser.user_metadata?.picture as string) || '';
          const newProfile = {
            id: authUser.id,
            username: defaultUsername,
            full_name: authUser.user_metadata?.full_name || defaultUsername,
            avatar_url: metaAvatar,
            role: defaultRole,
            xp: 10,
            level: 1,
            created_at: new Date().toISOString()
          };
          if(!active())return;
          const { data: insertedData, error: insertError } = await supabase
            .from('profiles')
            .insert([newProfile])
            .select()
            .maybeSingle();
          if(!active())return;
          
          if (!insertError && insertedData?.id===authUser.id) {
            setProfile(insertedData);
            return;
          } else {
            // The attempted insert is not a confirmed persisted profile.
            setProfile(null);
            return;
          }
        }
      } catch (err: any) {
        if(!active())return;
        const errMsg = err?.message || String(err);
        if (errMsg.includes('Failed to fetch') || errMsg.includes('TypeError')) {
          console.warn('Network exception while fetching profile');
          setProfile(null);
          return;
        }
      }

      if (i < maxAttempts - 1) {
        await new Promise(resolve => setTimeout(resolve, (i + 1) * 250));
      }
    }

    // If profile row doesn't exist or couldn't be fetched, keep profile null instead of generating synthetic fake role/XP/username
    if(active())setProfile(null);
  }, [readOnly]);

  useEffect(() => {
    let disposed=false;
    const currentSession=(ticket:number)=>!disposed&&sessionRequest.current===ticket;
    const checkSession = async () => {
      const ticket=++sessionRequest.current;
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }

      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if(!currentSession(ticket))return;
        if (error) throw error;
        
        let isRecoveryActive = false;
        try {
          isRecoveryActive = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('password_recovery_active') === 'true';
        } catch (e) {
          console.warn('sessionStorage access failed', e);
        }

        // If we are on the reset-password page or URL has recovery token, do NOT set the user context
        if (typeof window !== 'undefined') {
          const path = window.location.pathname;
          const hash = window.location.hash;

          if (path === '/auth/reset-password' || hash.includes('type=recovery')) {
            if (hash.includes('type=recovery')) {
              try {
                sessionStorage.setItem('password_recovery_active', 'true');
              } catch (e) {}
            }
            applyUser(null);
            setLoading(false);
            if (path !== '/auth/reset-password') {
              window.location.href = '/auth/reset-password' + hash;
            }
            return;
          }

          if (isRecoveryActive && path !== '/auth/reset-password') {
            try {
              sessionStorage.removeItem('password_recovery_active');
            } catch (e) {}
            await supabase.auth.signOut();
            if(!currentSession(ticket))return;
            applyUser(null);
            setLoading(false);
            return;
          }
        }

        applyUser(session?.user ?? null);
        if (session?.user) {
          await fetchProfile(session.user);
        }
      } catch (err) {
        if(currentSession(ticket))console.error('Session check error:', err);
      } finally {
        if(currentSession(ticket))setLoading(false);
      }
    };

    checkSession();

    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (typeof window === 'undefined'||disposed) return;
        const ticket=++sessionRequest.current;

        let isRecoveryActive = false;
        try {
          isRecoveryActive = sessionStorage.getItem('password_recovery_active') === 'true';
        } catch (e) {}

        const path = window.location.pathname;
        const hash = window.location.hash;

        if (event === 'PASSWORD_RECOVERY') {
          try {
            sessionStorage.setItem('password_recovery_active', 'true');
          } catch (e) {}
          // We wait a bit to ensure session is stored in localStorage by Supabase
          setTimeout(() => {
             // Only redirect if we are not already on the reset-password page
             if (currentSession(ticket)&&window.location.pathname !== '/auth/reset-password') {
               window.location.href = '/auth/reset-password';
             }
          }, 100);
          
          // DO NOT set the user context during recovery, so they appear logged out
          applyUser(null);
          setLoading(false);
          return;
        }
        
        if(event==='SIGNED_OUT'&&!session){
          try { sessionStorage.removeItem('password_recovery_active'); } catch (e) {}
          applyUser(null);
          setLoading(false);
          return;
        }

        // If they are on the reset-password page but the event is not PASSWORD_RECOVERY,
        // and they just landed there with a recovery token, we shouldn't show them as logged in.
        if (path === '/auth/reset-password' || hash.includes('type=recovery')) {
          if (hash.includes('type=recovery')) {
            try {
              sessionStorage.setItem('password_recovery_active', 'true');
            } catch (e) {}
          }
          applyUser(null);
          setLoading(false);
          if (path !== '/auth/reset-password') {
            window.location.href = '/auth/reset-password' + hash;
          }
          return;
        }

        // Leave the SDK notification before another auth or PostgREST call.
        // The SDK awaits subscribers; a nested token refresh can wait on itself.
        if (isRecoveryActive && path !== '/auth/reset-password') {
          applyUser(null);
          setLoading(false);
          if(session){
            setTimeout(() => {
              if(!currentSession(ticket))return;
              void supabase.auth.signOut().then(({error})=>{
                if(!error&&currentSession(ticket)){
                  try { sessionStorage.removeItem('password_recovery_active'); } catch (e) {}
                }
              }).catch(()=>{ /* Keep recovery isolated if sign-out fails. */ });
            },0);
          } else {
            try { sessionStorage.removeItem('password_recovery_active'); } catch (e) {}
          }
          return;
        }

        applyUser(session?.user ?? null);
        if (session?.user) {
          const authUser=session.user;
          // Reserve this profile generation before deferral so a newer event,
          // manual refresh or Realtime update cannot be overwritten.
          const queuedProfileRequest=++profileRequest.current;
          setTimeout(() => {
            if(!currentSession(ticket))return;
            if(profileRequest.current!==queuedProfileRequest){
              setLoading(false);
              return;
            }
            void fetchProfile(authUser).finally(()=>{
              if(currentSession(ticket))setLoading(false);
            });
          },0);
        } else {
          setLoading(false);
        }
      });

      return () => {disposed=true;sessionRequest.current++;profileRequest.current++;subscription.unsubscribe();};
    }
    return ()=>{disposed=true;sessionRequest.current++;profileRequest.current++;};
  }, [fetchProfile,applyUser]);

  

  useEffect(() => {
    if (readOnly || !user || !isSupabaseConfigured) return;

    let disposed=false;
    const active=()=>!disposed&&accountIdRef.current===user.id;
    const updateLastSeen = async () => {
      if(!active())return;
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ last_seen_at: new Date().toISOString() })
          .eq('id', user.id);
        
        if (error&&active()) {
          // Fallback if column last_seen_at doesn't exist yet
          await supabase
            .from('profiles')
            .update({ updated_at: new Date().toISOString() })
            .eq('id', user.id);
        }
      } catch (err) {
        console.error('Error updating last seen status:', err);
      }
    };

    updateLastSeen();
    const interval = setInterval(updateLastSeen, 3 * 60 * 1000); // every 3 minutes
    return () => {disposed=true;clearInterval(interval);};
  }, [user, readOnly]);

  // Realtime subscription for current user's profile updates
  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;

    let disposed=false;
    const channel = supabase
      .channel(`profile_update_${user.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
        (payload) => {
          if (!disposed&&accountIdRef.current===user.id&&payload.new?.id===user.id) {
            profileRequest.current++;
            setProfile(payload.new as Profile);
          }
        }
      )
      .subscribe();

    return () => {
      disposed=true;supabase.removeChannel(channel);
    };
  }, [user]);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfile(user);
    }
  }, [user, fetchProfile]);

  const signOut = useCallback(async () => {
    const owner=accountIdRef.current;
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    if(accountIdRef.current!==owner)return;
    sessionRequest.current++;applyUser(null);setLoading(false);
  }, [applyUser]);

  return (
    <AuthContext.Provider value={{ user, profile: user&&profile?.id===user.id?profile:null, loading, readOnly, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
