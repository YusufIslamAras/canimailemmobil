import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { supabase, type Profile } from '@/lib/supabase';

type ProfileState = {
  userId: string;
  profile: Profile | null;
  error: string | null;
};

type SessionContextValue = {
  session: Session | null;
  /** `null` ise kullanıcı giriş yapmış ama henüz aileye katılmamış demektir. */
  profile: Profile | null;
  profileError: string | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

async function fetchProfile(userId: string): Promise<ProfileState> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle<Profile>();

  return { userId, profile: data, error: error?.message ?? null };
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [profileState, setProfileState] = useState<ProfileState | null>(null);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setSessionLoaded(true);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    fetchProfile(userId).then((next) => {
      if (!cancelled) setProfileState(next);
    });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const currentProfileState = profileState?.userId === userId ? profileState : null;

  const value: SessionContextValue = {
    session,
    profile: currentProfileState?.profile ?? null,
    profileError: currentProfileState?.error ?? null,
    loading: !sessionLoaded || (userId !== null && currentProfileState === null),
    refreshProfile: async () => {
      if (userId) setProfileState(await fetchProfile(userId));
    },
  };

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession, SessionProvider içinde kullanılmalı.');
  return value;
}
