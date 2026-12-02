import { redirect } from 'next/navigation';
import { VoucherSaleForm } from '../_components/VoucherSaleForm';
import { ConfirmPaymentButton } from '../_components/ConfirmPaymentButton';
import { WorkspaceFrame } from '../_components/WorkspaceFrame';
import { getWorkspaceContext, voucherSaleRoles } from '@/lib/supabase/workspace';

export default async function SalesPage() {
  const context = await getWorkspaceContext();
  if (!context.supabase) return <main className="config-state"><section className="auth-card"><h1>Connect your workspace</h1><p>Add Supabase settings in <code>.env.local</code> and apply the project migration.</p></section></main>;
  if (!context.user) redirect('/login');
  if (!context.membership) redirect('/dashboard');

  const tenantId = context.membership.tenant_id;
  const { data: transactions, error } = await context.supabase.from('transactions')
    .select('id, voucher_id, amount_minor, currency, method, reference, status, created_at')
    .eq('tenant_id', tenantId).not('voucher_id', 'is', null)
    .order('created_at', { ascending: false }).limit(50);
  const voucherIds = (transactions ?? []).flatMap((item) => item.voucher_id ? [item.voucher_id] : []);
  const { data: vouchers, error: vouchersError } = voucherIds.length
    ? await context.supabase.from('vouchers').select('id, code_hint').eq('tenant_id', tenantId).in('id', voucherIds)
    : { data: [], error: null };
  const codeByVoucherId = new Map((vouchers ?? []).map((item) => [item.id, item.code_hint]));
  const canSell = voucherSaleRoles.includes(context.membership.role as (typeof voucherSaleRoles)[number]);
  const canConfirm = ['owner', 'administrator', 'accountant'].includes(context.membership.role);
  const records = transactions ?? [];
  const pendingCount = records.filter((item) => item.status === 'pending').length;
  const confirmedMinor = records.filter((item) => item.status === 'confirmed').reduce((sum, item) => sum + Number(item.amount_minor), 0);

  return <WorkspaceFrame userEmail={context.user.email ?? 'Account'} role={context.membership.role} active="/dashboard/sales" title="Sales">
    <div className="welcome-row"><div><div className="eyebrow">MANUAL PAYMENT TRACKING</div><h1>Voucher sales</h1><p>Record cash and mobile money payments without a payment gateway.</p></div></div>
    {error && <div className="form-message error" role="alert">Could not load sales. Check the latest database migration and access policies.</div>}
    {canSell ? <section className="panel operation-panel sale-panel"><div className="panel-heading"><div><small>NEW SALE</small><h2>Record a voucher sale</h2></div><span className="soft-pill">No online charge</span></div><p className="section-intro">Enter the voucher code. Price and package are looked up from the workspace catalog, so they cannot be changed here.</p><VoucherSaleForm tenantId={tenantId} /></section>
      : <section className="panel"><div className="panel-empty"><span>↗</span><strong>Sales are not enabled for this role</strong><p>Ask your workspace owner to assign an accountant or voucher agent role.</p></div></section>}
    <div className="stats-grid sales-stats"><article className="stat-card"><div className="stat-top"><span>RECENT SALES</span><i>↗</i></div><strong>{records.length}</strong><small>Latest {records.length === 50 ? '50' : 'sales'} shown below</small></article><article className="stat-card"><div className="stat-top"><span>PENDING</span><i>◷</i></div><strong>{pendingCount}</strong><small>Awaiting payment confirmation</small></article><article className="stat-card"><div className="stat-top"><span>CONFIRMED VALUE</span><i>✓</i></div><strong>TZS {Math.round(confirmedMinor / 100).toLocaleString()}</strong><small>Across the latest {records.length} sales</small></article></div>
    <section className="panel sales-list-panel"><div className="panel-heading"><div><small>TRANSACTION HISTORY</small><h2>Latest voucher payments</h2></div><span className="soft-pill">Up to 50 records</span></div>
      {records.length ? <div className="table-wrap"><table><thead><tr><th>VOUCHER</th><th>AMOUNT</th><th>METHOD</th><th>STATUS</th><th>DATE</th></tr></thead><tbody>{records.map((item) => <tr key={item.id}><td><span className="masked-code">•••• {item.voucher_id ? codeByVoucherId.get(item.voucher_id) ?? '----' : '----'}</span>{item.reference && <small className="table-detail">Ref: {item.reference}</small>}</td><td>{item.currency.trim()} {Math.round(Number(item.amount_minor) / 100).toLocaleString()}</td><td>{formatMethod(item.method)}</td><td><span className={`status-pill status-${item.status}`}>{item.status}</span>{canConfirm && item.status === 'pending' && <ConfirmPaymentButton tenantId={tenantId} transactionId={item.id} />}</td><td>{new Intl.DateTimeFormat('en-TZ', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Dar_es_Salaam' }).format(new Date(item.created_at))}</td></tr>)}</tbody></table></div>
        : <div className="panel-empty"><span>◷</span><strong>{error || vouchersError ? 'Sales history unavailable' : 'No voucher sales yet'}</strong><p>{error || vouchersError ? 'Sales records could not be loaded.' : 'Sales you record will appear here with their payment status.'}</p></div>}
    </section>
  </WorkspaceFrame>;
}

function formatMethod(method: string) {
  if (method === 'mobile_money_manual') return 'Mobile money';
  if (method === 'bank_deposit') return 'Bank deposit';
  if (method === 'other_manual') return 'Other';
  return 'Cash';
}
