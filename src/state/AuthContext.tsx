import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { USE_SUPABASE } from '../config';
import { changePassword as savePassword } from '../data/supabase';
import { getSupabaseClient } from '../lib/supabase';

interface AuthState {
  session: Session | null;
  user: Session['user'] | null;
  displayName: string | null;
  loading: boolean;
  error: string | null;
  passwordRecovery: boolean;
  signUp: (email: string, password: string) => Promise<boolean>;
  resendSignupConfirmation: (email: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGitHub: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthCtx = createContext<AuthState | null>(null);

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [loading, setLoading] = useState(USE_SUPABASE);
  const [error, setError] = useState<string | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    if (!USE_SUPABASE) {
      setLoading(false);
      return;
    }

    let supabase: ReturnType<typeof getSupabaseClient>;
    try {
      supabase = getSupabaseClient();
    } catch (clientError) {
      setError(messageOf(clientError));
      setLoading(false);
      return;
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (event === 'SIGNED_OUT') setPasswordRecovery(false);
      setError(null);
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) throw sessionError;
      setSession(data.session);
    }).catch((sessionError: unknown) => {
      setError(messageOf(sessionError));
    }).finally(() => setLoading(false));

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!USE_SUPABASE || !session?.user.id) {
      setDisplayName(null);
      return;
    }

    let active = true;
    void (async () => {
      try {
        const { data, error: profileError } = await getSupabaseClient()
          .from('profiles')
          .select('display_name')
          .eq('id', session.user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (active) setDisplayName(data?.display_name ?? null);
      } catch (profileError) {
        if (active) setError(messageOf(profileError));
      }
    })();

    return () => { active = false; };
  }, [session?.user.id]);

  async function signUp(email: string, password: string): Promise<boolean> {
    if (!USE_SUPABASE) throw new Error('Supabase authentication is disabled.');
    const { data, error: signUpError } = await getSupabaseClient().auth.signUp({ email, password });
    if (signUpError) throw signUpError;
    return Boolean(data.session);
  }

  async function signIn(email: string, password: string): Promise<void> {
    if (!USE_SUPABASE) throw new Error('Supabase authentication is disabled.');
    const { error: signInError } = await getSupabaseClient().auth.signInWithPassword({ email, password });
    if (signInError) throw signInError;
  }

  async function resendSignupConfirmation(email: string): Promise<void> {
    if (!USE_SUPABASE) throw new Error('Supabase authentication is disabled.');
    const { error: resendError } = await getSupabaseClient().auth.resend({ type: 'signup', email });
    if (resendError) throw resendError;
  }

  async function requestPasswordReset(email: string): Promise<void> {
    if (!USE_SUPABASE) throw new Error('Supabase authentication is disabled.');
    const { error: resetError } = await getSupabaseClient().auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (resetError) throw resetError;
  }

  async function updatePassword(password: string): Promise<void> {
    if (!USE_SUPABASE) throw new Error('Supabase authentication is disabled.');
    await savePassword(password);
    setPasswordRecovery(false);
  }

  async function signInWithGitHub(): Promise<void> {
    if (!USE_SUPABASE) throw new Error('Supabase authentication is disabled.');
    const { error: signInError } = await getSupabaseClient().auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: window.location.origin },
    });
    if (signInError) throw signInError;
  }

  async function signOut(): Promise<void> {
    if (!USE_SUPABASE) return;
    const { error: signOutError } = await getSupabaseClient().auth.signOut();
    if (signOutError) throw signOutError;
  }

  const value = useMemo<AuthState>(() => ({
    session,
    user: session?.user ?? null,
    displayName,
    loading,
    error,
    passwordRecovery,
    signUp,
    resendSignupConfirmation,
    requestPasswordReset,
    updatePassword,
    signIn,
    signInWithGitHub,
    signOut,
  }), [session, displayName, loading, error, passwordRecovery]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const context = useContext(AuthCtx);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
