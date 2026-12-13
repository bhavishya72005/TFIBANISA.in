import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Friendly error mapper so network issues or paused Supabase projects
 * display a clear cinema-themed message instead of raw technical errors.
 */
export function getFriendlyErrorMessage(error) {
  if (!isSupabaseConfigured) {
    return 'Theatre projector is not connected yet (missing Supabase environment variables).';
  }
  const msg = (error?.message || String(error || '')).toLowerCase();
  if (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('connection')
  ) {
    return 'Waking up the theatre, please wait... Check your internet or try again in a few seconds.';
  }
  return error?.message || 'Something went wrong backstage. Please try again.';
}
