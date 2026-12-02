'use client';

import { useActionState } from 'react';
import { createPackage } from '@/actions/operations';

export function PackageForm({ tenantId }: { tenantId: string }) {
  const [state, action, pending] = useActionState(createPackage, {});
  return <form action={action} className="operation-form">
    <input type="hidden" name="tenantId" value={tenantId} />
    <div className="form-grid">
      <label>Package name<input name="name" required minLength={1} maxLength={120} placeholder="Evening 2-hour pass" /></label>
      <label>Price (TZS)<input name="price" type="number" required min="1" max="1000000000" step="1" placeholder="1000" /></label>
      <label>Duration (hours)<input name="durationHours" type="number" required min="1" max="8760" step="1" defaultValue="24" /></label>
      <label>Devices per voucher<input name="maxDevices" type="number" required min="1" max="64" step="1" defaultValue="1" /></label>
    </div>
    <label>Description <span className="optional-label">OPTIONAL</span><textarea name="description" maxLength={500} rows={3} placeholder="What customers get with this pass" /></label>
    {state.error && <p className="form-message error" role="alert">{state.error}</p>}
    {state.success && <p className="form-message success" role="status">{state.success}</p>}
    <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Saving package…' : 'Create package'} <span aria-hidden="true">→</span></button>
  </form>;
}
