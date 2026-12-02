'use client';

import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseEnv } from './env';
import type { Database } from './database.types';

export function createClient() {
  const env = getSupabaseEnv();
  if (!env) throw new Error('Supabase is not configured. Add the required environment variables.');
  return createBrowserClient<Database>(env.url, env.key);
}
