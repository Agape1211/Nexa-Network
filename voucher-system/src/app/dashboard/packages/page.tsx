import { redirect } from 'next/navigation';
import { PackageForm } from '../_components/PackageForm';
import { WorkspaceFrame } from '../_components/WorkspaceFrame';
import { getWorkspaceContext } from '@/lib/supabase/workspace';

export default async function PackagesPage() {
  const context = await getWorkspaceContext();
  if (!context.supabase) return <main className="config-state"><section className="auth-card"><h1>Connect your workspace</h1><p>Add Supabase settings in <code>.env.local</code> and apply the project migration.</p></section></main>;
  if (!context.user) redirect('/login');
  if (!context.membership) redirect('/dashboard');

  const tenantId = context.membership.tenant_id;
  const { data: packages, error } = await context.supabase.from('packages')
    .select('id, name, description, price_minor, currency, duration_seconds, max_devices, status, created_at')
    .eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(100);
  const canCreate = context.membership.role === 'owner' || context.membership.role === 'administrator';

  return <WorkspaceFrame userEmail={context.user.email ?? 'Account'} role={context.membership.role} active="/dashboard/packages" title="Packages">
    <div className="welcome-row"><div><div className="eyebrow">PRODUCT CATALOG</div><h1>Packages</h1><p>Set up the WiFi passes you sell to customers.</p></div></div>
    {error && <div className="form-message error" role="alert">Could not load packages. Check the database migration and access policies.</div>}
    <div className="panel-grid package-layout">
      {canCreate ? <section className="panel operation-panel"><div className="panel-heading"><div><small>NEW PRODUCT</small><h2>Create a hotspot package</h2></div></div><p className="section-intro">Start with the name, price, and time included. Each voucher will inherit this price.</p><PackageForm tenantId={tenantId} /></section>
        : <section className="panel"><div className="panel-heading"><div><small>ACCESS</small><h2>Package setup</h2></div></div><p className="section-intro">Only workspace owners and administrators can create or change packages. Ask an administrator to set up a pass.</p></section>}
      <section className="panel package-list-panel"><div className="panel-heading"><div><small>YOUR CATALOG</small><h2>{packages?.length ?? 0} package{packages?.length === 1 ? '' : 's'}</h2></div></div>
        {packages?.length ? <ul className="record-list package-list">{packages.map((item) => <li key={item.id}><div className="record-main"><strong>{item.name}</strong><small>{item.duration_seconds ? formatDuration(item.duration_seconds) : 'No time limit'} · {item.max_devices} device{item.max_devices === 1 ? '' : 's'} · {item.status}</small>{item.description && <small>{item.description}</small>}</div><span className="record-amount">{item.currency.trim()} {Math.round(item.price_minor / 100).toLocaleString()}</span></li>)}</ul>
          : <div className="panel-empty"><span>◫</span><strong>{error ? 'Packages unavailable' : 'No packages yet'}</strong><p>{error ? 'Package data could not be loaded.' : 'Create your first package to start printing vouchers.'}</p></div>}
      </section>
    </div>
  </WorkspaceFrame>;
}

function formatDuration(seconds: number) {
  if (seconds % 86400 === 0) return `${seconds / 86400} day${seconds === 86400 ? '' : 's'}`;
  if (seconds % 3600 === 0) return `${seconds / 3600} hour${seconds === 3600 ? '' : 's'}`;
  return `${Math.round(seconds / 60)} minutes`;
}
