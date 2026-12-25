import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;

// Dev-only local navigation aid. Never enabled in production builds; real
// sessions come from Supabase Auth (BE-001/BE-003) once env is configured.
export const previewSessionEnabled =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_PREVIEW_SESSION === 'true';
