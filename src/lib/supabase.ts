import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const INITIAL_URL_HASH = typeof window !== 'undefined' ? window.location.hash : '';
export const INITIAL_URL_SEARCH = typeof window !== 'undefined' ? window.location.search : '';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;
