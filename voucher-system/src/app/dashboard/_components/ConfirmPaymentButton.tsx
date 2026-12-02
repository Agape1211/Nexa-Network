'use client';

import { useActionState } from 'react';
import { confirmVoucherPayment } from '@/actions/operations';

export function ConfirmPaymentButton({ tenantId, transactionId }: { tenantId: string; transactionId: string }) {
  const [state, action, pending] = useActionState(confirmVoucherPayment, {});
  return <div className="confirm-payment">
    <form action={action}>
      <input type="hidden" name="tenantId" value={tenantId} />
      <input type="hidden" name="transactionId" value={transactionId} />
      <button className="button button-outline" type="submit" disabled={pending}>{pending ? 'Confirming…' : 'Confirm payment'}</button>
    </form>
    {state.error && <small className="confirm-error" role="alert">{state.error}</small>}
  </div>;
}
