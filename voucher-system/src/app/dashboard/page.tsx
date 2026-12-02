import { redirect } from 'next/navigation';
import { createTenant } from '@/actions/auth';
import { WorkspaceFrame } from './_components/WorkspaceFrame';
import { getWorkspaceContext } from '@/lib/supabase/workspace';

const statCards = [
  { label: 'CUSTOMERS', table: 'customers', icon: '◉', status: null },
  { label: 'ONLINE ROUTERS', table: 'routers', icon: '⌁', status: 'online' },
  { label: 'UNSOLD VOUCHERS', table: 'vouchers', icon: '▤', status: 'available' },
] as const;

type DashboardProps = { searchParams: Promise<{ setupError?: string }> };

export default async function Dashboard({ searchParams }: DashboardProps) {
  const params = await searchParams;
  const context = await getWorkspaceContext();
  if (!context.supabase) return <main className="config-state"><div className="brand"><span className="brand-mark">N</span>Nexa<span className="brand-muted">Network</span></div><section className="auth-card"><h1>Connect your workspace</h1><p>Add your Supabase project URL and publishable key to <code>.env.local</code>, then apply the migration in <code>supabase/migrations</code>.</p></section></main>;
  if (!context.user) redirect('/login');
  const membership = context.membership;

  if (context.error) return <WorkspaceFrame userEmail={context.user.email ?? 'Account'} role="account" active="/dashboard" title="Overview"><div className="form-message error" role="alert">{context.error}</div></WorkspaceFrame>;

  if (!membership) return <WorkspaceFrame userEmail={context.user.email ?? 'Account'} role="account" active="/dashboard" title="Overview">
    <div className="welcome-row"><div><div className="eyebrow">GET STARTED</div><h1>Create your ISP workspace.</h1><p>Set up your organization before managing packages and WiFi vouchers.</p></div></div>
    {params.setupError && <div className="form-message error" role="alert">{params.setupError}</div>}
    <section className="empty-state"><div className="empty-icon">⌂</div><h2>Your organization</h2><p>Choose a name and a short URL slug. Your workspace data stays isolated from other operators.</p>
      <form action={createTenant} className="tenant-form"><label htmlFor="tenant-name">Organization name</label><input id="tenant-name" name="name" maxLength={120} minLength={2} required placeholder="For example, Kijiji Internet" /><label htmlFor="tenant-slug">Workspace URL slug</label><input id="tenant-slug" name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} required placeholder="kijiji-internet" /><button type="submit" className="button button-primary">Create workspace <span aria-hidden="true">→</span></button></form>
    </section>
  </WorkspaceFrame>;

  const tenantId = membership.tenant_id;
  const [{ data: tenant }, countsResult, activityResult] = await Promise.all([
    context.supabase.from('tenants').select('name').eq('id', tenantId).maybeSingle(),
    Promise.all(statCards.map(({ table, status }) => {
      let query = context.supabase!.from(table).select('id', { count: 'exact', head: true }).eq('tenant_id', tenantId);
      if (status) query = query.eq('status', status);
      if (table === 'vouchers') query = query.is('sold_at', null);
      return query;
    })),
    context.supabase.from('activity_logs').select('id, action, entity_type, created_at').eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(5),
  ]);
  const { data: recentActivity, error: activityError } = activityResult;
  const statsError = countsResult.some((result) => result.error) || Boolean(activityError);

  return <WorkspaceFrame userEmail={context.user.email ?? 'Account'} role={membership.role} active="/dashboard" title="Overview">
    <div className="welcome-row"><div><div className="eyebrow">NETWORK OVERVIEW</div><h1>{tenant?.name ? `Welcome to ${tenant.name}.` : 'Welcome to your workspace.'}</h1><p>Your network operations, at a glance.</p></div><div className="today-badge">LIVE WORKSPACE</div></div>
    {statsError && <div className="form-message error" role="alert">Some workspace data could not be loaded. Check database access and try again.</div>}
    <div className="stats-grid">{statCards.map(({ label, table, icon }, index) => <article className="stat-card" key={table}><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{countsResult[index]?.error ? '—' : (countsResult[index]?.count ?? 0)}</strong><small>{countsResult[index]?.error ? 'Unable to load records' : 'Live records in your organization'}</small></article>)}</div>
    <div className="panel-grid"><article className="panel"><div className="panel-heading"><div><small>NETWORK HEALTH</small><h2>Router connections</h2></div><span className="soft-pill">Live data</span></div><div className="panel-empty">{(countsResult[1]?.count ?? 0) > 0 ? <><span>⌁</span><strong>{countsResult[1]?.count} router{countsResult[1]?.count === 1 ? '' : 's'} online</strong><p>Online state comes from the latest network agent status.</p></> : <><span>⌁</span><strong>{countsResult[1]?.error ? 'Router status unavailable' : 'No routers online'}</strong><p>{countsResult[1]?.error ? 'Router records could not be loaded.' : 'Online routers will appear here when your network agent reports in.'}</p></>}</div></article>
      <article className="panel"><div className="panel-heading"><div><small>RECENT OPERATIONS</small><h2>Activity</h2></div><span className="soft-pill">Audit log</span></div>{recentActivity?.length ? <ul className="activity-list">{recentActivity.map((activity) => <li key={activity.id}><span className="activity-dot" /><div><strong>{activity.action.replaceAll('_', ' ')}</strong><small>{activity.entity_type.replaceAll('_', ' ')} · {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(activity.created_at))}</small></div></li>)}</ul> : <div className="panel-empty"><span>◷</span><strong>{activityError ? 'Activity unavailable' : 'No activity yet'}</strong><p>{activityError ? 'The audit log could not be loaded.' : 'Package, voucher, and sales activity will appear here.'}</p></div>}</article></div>
  </WorkspaceFrame>;
}
