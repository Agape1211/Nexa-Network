'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { validateCredentials, validateTenantInput } from '@/lib/validation.js';

export async function signIn(formData: FormData) {
  const credentials = validateCredentials(formData.get('email'), formData.get('password'));
  if ('error' in credentials) redirect(`/login?error=${encodeURIComponent(credentials.error)}`);
  const supabase = await createClient();
  if (!supabase) redirect('/login?error=Supabase%20is%20not%20configured');
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (error) redirect('/login?error=Unable%20to%20sign%20in.%20Check%20your%20credentials.');
  redirect('/dashboard');
}

export async function signUp(formData: FormData) {
  const credentials = validateCredentials(formData.get('email'), formData.get('password'));
  if ('error' in credentials) redirect(`/login?error=${encodeURIComponent(credentials.error)}`);
  const supabase = await createClient();
  if (!supabase) redirect('/login?error=Supabase%20is%20not%20configured');
  const { error } = await supabase.auth.signUp(credentials);
  if (error) redirect('/login?error=Unable%20to%20create%20account.');
  redirect('/login?message=Check%20your%20email%20to%20confirm%20your%20account.');
}

export async function signOut() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect('/login');
}

export async function createTenant(formData: FormData) {
  const tenant = validateTenantInput(formData.get('name'), formData.get('slug'));
  if ('error' in tenant) redirect(`/dashboard?setupError=${encodeURIComponent(tenant.error)}`);
  const supabase = await createClient();
  if (!supabase) redirect('/dashboard?setupError=Supabase%20is%20not%20configured.');
  const { error } = await supabase.rpc('create_tenant', { display_name: tenant.name, tenant_slug: tenant.slug });
  if (error) redirect('/dashboard?setupError=Could%20not%20create%20the%20organization.%20The%20URL%20slug%20may%20already%20be%20taken.');
  redirect('/dashboard');
}
