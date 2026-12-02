import type { NextConfig } from 'next';
import { assertNoBrowserSecretNames, assertPublicSupabaseKey, removeInsecureTlsOverride } from './src/lib/supabase/key-safety.js';

if (removeInsecureTlsOverride(process.env)) {
  console.warn('Removed NODE_TLS_REJECT_UNAUTHORIZED=0; TLS certificate verification stays enabled.');
}
assertNoBrowserSecretNames(process.env);
assertPublicSupabaseKey(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
};

export default nextConfig;
