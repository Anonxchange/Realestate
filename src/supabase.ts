import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'outt14468@gmail.com';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawSupabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

export const isSupabaseConfigured = Boolean(
  rawSupabaseUrl &&
    /^https?:\/\/[^/\s]+/i.test(rawSupabaseUrl) &&
    rawSupabaseAnonKey
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getBootstrappedAdminEmails(): Set<string> {
  const allowed = new Set<string>([BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()]);
  const extra = (import.meta.env.VITE_ADMIN_EMAILS || '').trim();
  if (extra) {
    for (const part of extra.split(',')) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned) allowed.add(cleaned);
    }
  }
  return allowed;
}

export function assertSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.'
    );
  }
  return supabase;
}

export async function signInWithEmailPassword(
  email: string,
  password: string
) {
  const client = assertSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function signUpWithEmailPassword(params: {
  email: string;
  password: string;
  fullName?: string;
  isProfessional?: boolean;
}) {
  const client = assertSupabaseClient();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/dashboard` : undefined;
  const { data, error } = await client.auth.signUp({
    email: params.email.trim().toLowerCase(),
    password: params.password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        full_name: params.fullName?.trim() || params.email.split('@')[0] || 'Private Client',
        is_professional: Boolean(params.isProfessional),
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithGoogleOAuth(loginHint?: string) {
  const client = assertSupabaseClient();
  const redirectPath =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
      ? '/admin'
      : '/dashboard';
  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}${redirectPath}`
      : undefined;

  const queryParams: Record<string, string> = {
    prompt: 'select_account',
  };
  if (loginHint?.trim()) {
    queryParams.login_hint = loginHint.trim();
  }

  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams,
    },
  });
  if (error) throw error;
}

export async function signOutSupabase() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
