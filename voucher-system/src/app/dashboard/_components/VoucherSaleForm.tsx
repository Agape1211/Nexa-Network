'use client';

import { useActionState } from 'react';
import { recordVoucherSale } from '@/actions/operations';

export function VoucherSaleForm({ tenantId }: { tenantId: string }) {
  const [state, action, pending] = useActionState(recordVoucherSale, {});

  return <>
    {state.success && <div className="success-banner" role="status">
      <strong>Voucher sale recorded · {state.success.currency} {Math.round(state.success.amountMinor / 100).toLocaleString()}</strong>
      <span>Payment {state.success.status}. Receipt reference: {state.success.transactionId.slice(0, 8).toUpperCase()}</span>
    </div>}
    <form action={action} className="operation-form" key={state.success?.transactionId ?? 'sale-form'}>
      <input type="hidden" name="tenantId" value={tenantId} />
      <label>Voucher code<input name="code" required minLength={10} maxLength={10} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Enter the code given to the customer" /></label>
      <div className="form-grid">
        <label>Payment method<select name="method" defaultValue="cash" required>
          <option value="cash">Cash</option><option value="mobile_money_manual">Mobile money (manual)</option><option value="bank_deposit">Bank deposit</option><option value="other_manual">Other manual payment</option>
        </select></label>
        <label>Payment status<select name="paymentStatus" defaultValue="confirmed" required><option value="confirmed">Received / confirmed</option><option value="pending">Pending confirmation</option></select></label>
      </div>
      <label>Payment reference <span className="optional-label">OPTIONAL</span><input name="reference" maxLength={120} placeholder="Mobile money or deposit reference" /></label>
      {state.error && <p className="form-message error" role="alert">{state.error}</p>}
      <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Recording sale…' : 'Record voucher sale'} <span aria-hidden="true">→</span></button>
    </form>
  </>;
}
