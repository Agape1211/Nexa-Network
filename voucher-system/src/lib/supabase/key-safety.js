export function assertPublicSupabaseKey(value) {
  if (typeof value !== 'string' || value.length === 0) return;
  const key = value.trim();
  if (key.startsWith('sb_secret_')) {
    throw new Error('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY contains a Supabase secret key. Use only a publishable key in this variable.');
  }

  const segments = key.split('.');
  if (!key.startsWith('eyJ') || segments.length !== 3) return;

  try {
    const payload = JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8'));
    if (payload.role === 'service_role') {
      throw new Error('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY contains a legacy service_role key. Use only an anon or publishable key in this variable.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')) throw error;
    // Ignore unrelated JWT-shaped values; Supabase will report an invalid key at connection time.
  }
}

export function assertNoBrowserSecretNames(environment) {
  const unsafeName = Object.keys(environment).find((name) =>
    name.startsWith('NEXT_PUBLIC_') && /(?:SECRET|SERVICE_ROLE|ACCESS_TOKEN|PRIVATE_KEY)/i.test(name));
  if (unsafeName) {
    throw new Error(`${unsafeName} is marked for browser exposure but looks secret. Rename it to a server-only variable and never prefix it with NEXT_PUBLIC_.`);
  }
}

export function removeInsecureTlsOverride(environment) {
  if (environment.NODE_TLS_REJECT_UNAUTHORIZED !== '0') return false;
  delete environment.NODE_TLS_REJECT_UNAUTHORIZED;
  return true;
}
