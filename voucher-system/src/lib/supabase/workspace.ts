import { createClient } from './server';

export const voucherIssueRoles = ['owner', 'administrator', 'voucher_agent'] as const;
export const voucherSaleRoles = ['owner', 'administrator', 'accountant', 'voucher_agent'] as const;

export async function getWorkspaceContext() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, user: null, membership: null, error: 'Supabase is not configured.' } as const;

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return { supabase, user: null, membership: null, error: 'Sign in to access this workspace.' } as const;

  const { data: membership, error: membershipError } = await supabase
    .from('tenant_members')
    .select('tenant_id, role')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (membershipError) return { supabase, user, membership: null, error: 'Could not load workspace access.' } as const;
  if (!membership) return { supabase, user, membership: null, error: null } as const;

  return { supabase, user, membership, error: null } as const;
}

export async function getAuthorizedTenant(tenantIdValue: unknown, roles: readonly string[]) {
  if (typeof tenantIdValue !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(tenantIdValue)) {
    return { error: 'Workspace information is invalid.' } as const;
  }

  const supabase = await createClient();
  if (!supabase) return { error: 'Supabase is not configured.' } as const;
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: 'Sign in to continue.' } as const;

  const { data: membership, error: membershipError } = await supabase
    .from('tenant_members')
    .select('tenant_id, role')
    .eq('user_id', user.id)
    .eq('tenant_id', tenantIdValue)
    .maybeSingle();
  if (membershipError || !membership || !roles.includes(membership.role)) {
    return { error: 'You do not have permission to perform this action.' } as const;
  }

  return { supabase, user, tenantId: membership.tenant_id, role: membership.role } as const;
}
