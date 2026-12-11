import { useEffect, useState } from 'react';
import type { AuthError, Session } from '@supabase/supabase-js';
import { useMutation } from '@tanstack/react-query';
import { signInSchema, signUpSchema } from '@lumen/core';
import { supabase } from '@/lib/supabase';

/** Current legal document versions recorded with consent (see ops.app_configuration). */
export const LEGAL_VERSIONS = { terms: 'draft-0', privacy_policy: 'draft-0' } as const;

export type AuthErrorKey =
  | 'invalidEmail'
  | 'passwordTooShort'
  | 'passwordRequired'
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'userExists'
  | 'network'
  | 'generic';

export class AuthFailure extends Error {
  constructor(readonly key: AuthErrorKey) {
    super(key);
  }
}

function mapAuthError(error: AuthError | Error): AuthFailure {
  const code = 'code' in error ? (error as AuthError).code : undefined;
  if (code === 'invalid_credentials') return new AuthFailure('invalidCredentials');
  if (code === 'email_not_confirmed') return new AuthFailure('emailNotConfirmed');
  if (code === 'user_already_exists' || code === 'email_exists')
    return new AuthFailure('userExists');
  if (code === 'weak_password') return new AuthFailure('passwordTooShort');
  if (/network|fetch/i.test(error.message)) return new AuthFailure('network');
  return new AuthFailure('generic');
}

export function useSession(): { session: Session | null; loading: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return { session, loading };
}

function requireClient() {
  if (!supabase) throw new AuthFailure('generic');
  return supabase;
}

export function useSignIn() {
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const parsed = signInSchema.safeParse(input);
      if (!parsed.success)
        throw new AuthFailure(
          parsed.error.issues[0]?.path[0] === 'email' ? 'invalidEmail' : 'passwordRequired',
        );
      const { error } = await requireClient().auth.signInWithPassword(parsed.data);
      if (error) throw mapAuthError(error);
    },
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const parsed = signUpSchema.safeParse(input);
      if (!parsed.success)
        throw new AuthFailure(
          parsed.error.issues[0]?.path[0] === 'email' ? 'invalidEmail' : 'passwordTooShort',
        );
      const { data, error } = await requireClient().auth.signUp({
        ...parsed.data,
        options: { data: { consents: LEGAL_VERSIONS }, emailRedirectTo: 'lumen://auth-callback' },
      });
      if (error) throw mapAuthError(error);
      return { needsConfirmation: !data.session };
    },
  });
}

export async function signOut(): Promise<void> {
  await supabase?.auth.signOut();
}
