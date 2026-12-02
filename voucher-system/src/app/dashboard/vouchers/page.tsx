import { redirect } from 'next/navigation';
import { VoucherBatchForm } from '../_components/VoucherBatchForm';
import { WorkspaceFrame } from '../_components/WorkspaceFrame';
import { getWorkspaceContext, voucherIssueRoles } from '@/lib/supabase/workspace';

export default async function VouchersPage() {
  const context = await getWorkspaceContext();
  if (!context.supabase) return <main className="config-state"><section className="auth-card"><h1>Connect your workspace</h1><p>Add Supabase settings in <code>.env.local</code> and apply the project migration.</p></section></main>;
  if (!context.user) redirect('/login');
  if (!context.membership) redirect('/dashboard');

  const tenantId = context.membership.tenant_id;
  const [{ data: packages, error: packagesError }, { data: vouchers, error: vouchersError }] = await Promise.all([
    context.supabase.from('packages').select('id, name, price_minor, currency, duration_seconds, status').eq('tenant_id', tenantId).eq('status', 'active').order('name').limit(200),
    context.supabase.from('vouchers').select('id, package_id, status, code_hint, created_at, sold_at').eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(50),
  ]);
  const packageById = new Map((packages ?? []).map((item) => [item.id, item]));
  const canIssue = voucherIssueRoles.includes(context.membership.role as (typeof voucherIssueRoles)[number]);
  const inventoryError = Boolean(packagesError || vouchersError);

  return <WorkspaceFrame userEmail={context.user.email ?? 'Account'} role={context.membership.role} active="/dashboard/vouchers" title="Vouchers">
    <div className="welcome-row"><div><div className="eyebrow">HOTSPOT OPERATIONS</div><h1>Voucher batches</h1><p>Generate secure codes, then print, download, or share them with your sales team.</p></div><div className="today-badge">LATEST 50 CODES</div></div>
    {inventoryError && <div className="form-message error" role="alert">Some voucher data could not be loaded. Check whether the latest database migration has been applied.</div>}
    <section className="panel operation-panel batch-panel"><div className="panel-heading"><div><small>ISSUE VOUCHERS</small><h2>Create a new code batch</h2></div></div>
      {canIssue ? <VoucherBatchForm tenantId={tenantId} packages={(packages ?? []).map(({ id, name, price_minor, currency, duration_seconds }) => ({ id, name, price_minor, currency: currency.trim(), duration_seconds }))} />
        : <div className="panel-empty"><span>▤</span><strong>Voucher issuing is not enabled for this role</strong><p>Ask your workspace owner to assign an administrator or voucher agent role.</p></div>}
    </section>
    <section className="panel inventory-panel"><div className="panel-heading"><div><small>INVENTORY</small><h2>Recently generated vouchers</h2></div><span className="soft-pill">Up to 50 records</span></div>
      {vouchers?.length ? <div className="table-wrap"><table><thead><tr><th>CODE</th><th>PACKAGE</th><th>STATUS</th><th>CREATED</th></tr></thead><tbody>{vouchers.map((voucher) => {
        const packageRecord = packageById.get(voucher.package_id);
        const sold = Boolean(voucher.sold_at);
        return <tr key={voucher.id}><td><span className="masked-code">•••• {voucher.code_hint}</span></td><td>{packageRecord?.name ?? 'Package unavailable'}</td><td><span className={`status-pill ${sold ? 'status-sold' : `status-${voucher.status}`}`}>{sold ? 'Sold' : voucher.status.replaceAll('_', ' ')}</span></td><td>{new Intl.DateTimeFormat('en-TZ', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Dar_es_Salaam' }).format(new Date(voucher.created_at))}</td></tr>;
      })}</tbody></table></div> : <div className="panel-empty"><span>▤</span><strong>{inventoryError ? 'Voucher inventory unavailable' : 'No vouchers issued'}</strong><p>{inventoryError ? 'Voucher records could not be loaded.' : 'Create a package, then generate your first batch.'}</p></div>}
    </section>
  </WorkspaceFrame>;
}
