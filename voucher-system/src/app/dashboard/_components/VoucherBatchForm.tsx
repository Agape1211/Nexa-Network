'use client';

import { useActionState, useState } from 'react';
import { createVoucherBatch } from '@/actions/operations';

type PackageOption = { id: string; name: string; price_minor: number; currency: string; duration_seconds: number | null };

export function VoucherBatchForm({ tenantId, packages }: { tenantId: string; packages: PackageOption[] }) {
  const [state, action, pending] = useActionState(createVoucherBatch, {});
  const [feedback, setFeedback] = useState('');
  const codes = state.codes ?? [];
  const codeText = codes.join('\n');

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(codeText);
      setFeedback(`${codes.length} voucher codes copied.`);
    } catch {
      setFeedback('Copy is unavailable in this browser. Select the codes and copy them.');
    }
  }

  async function shareCodes() {
    const text = `${state.packageName ?? 'WiFi vouchers'}\n${codeText}`;
    try {
      if (navigator.share) await navigator.share({ title: 'WiFi vouchers', text });
      else await navigator.clipboard.writeText(text);
      setFeedback('Voucher codes ready to share.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setFeedback('Sharing is unavailable. Copy the codes instead.');
    }
  }

  function downloadCsv() {
    const csv = ['voucher_code', ...codes].map((value) => `"${value.replaceAll('"', '""')}"`).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `voucher-batch-${state.batchId?.slice(0, 8) ?? 'codes'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback('Voucher CSV downloaded.');
  }

  return <>
    <form action={action} className="operation-form">
      <input type="hidden" name="tenantId" value={tenantId} />
      <div className="form-grid batch-fields">
        <label>Package<select name="packageId" required defaultValue="" disabled={!packages.length}>
          <option value="" disabled>{packages.length ? 'Choose a package' : 'Create a package first'}</option>
          {packages.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.currency} {Math.round(item.price_minor / 100).toLocaleString()}</option>)}
        </select></label>
        <label>Number of codes<input name="quantity" type="number" required min="1" max="250" defaultValue="10" /></label>
      </div>
      <p className="field-hint">Codes are shown once after generation. Print or download them before leaving this page.</p>
      {state.error && <p className="form-message error" role="alert">{state.error}</p>}
      <button className="button button-primary" type="submit" disabled={pending || !packages.length}>{pending ? 'Generating secure codes…' : 'Generate vouchers'} <span aria-hidden="true">→</span></button>
    </form>

    {codes.length > 0 && <section className="generated-section" aria-live="polite">
      <div className="success-banner"><strong>{codes.length} vouchers created for {state.packageName}.</strong><span>Save this list now. Voucher codes cannot be retrieved again.</span></div>
      <div className="batch-toolbar print-controls">
        <button className="button button-outline" type="button" onClick={copyCodes}>Copy all</button>
        <button className="button button-outline" type="button" onClick={downloadCsv}>Download CSV</button>
        <button className="button button-outline" type="button" onClick={() => window.print()}>Print codes</button>
        <button className="button button-outline" type="button" onClick={shareCodes}>Share</button>
      </div>
      {feedback && <p className="field-hint" role="status">{feedback}</p>}
      <div className="print-vouchers">
        <h2>{state.packageName} vouchers</h2>
        <p>Batch {state.batchId?.slice(0, 8)} · {codes.length} codes · Keep each code private until it is sold.</p>
        <ul className="voucher-code-grid">{codes.map((code) => <li key={code}><span>WIFI VOUCHER</span><strong>{code}</strong></li>)}</ul>
      </div>
    </section>}
  </>;
}
