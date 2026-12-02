'use server';

import { createHash, randomInt } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { getAuthorizedTenant, voucherIssueRoles, voucherSaleRoles } from '@/lib/supabase/workspace';
import { validatePackageInput, validateTransactionId, validateVoucherBatchInput, validateVoucherSaleInput } from '@/lib/validation.js';

const VOUCHER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export type BatchActionState = { error?: string; codes?: string[]; packageName?: string; batchId?: string };
export type SaleActionState = { error?: string; success?: { transactionId: string; amountMinor: number; currency: string; status: string } };
export type PackageActionState = { error?: string; success?: string };
export type ConfirmPaymentActionState = { error?: string };

export async function createPackage(_previous: PackageActionState, formData: FormData): Promise<PackageActionState> {
  const values = validatePackageInput(formData);
  if ('error' in values) return { error: values.error };
  const context = await getAuthorizedTenant(formData.get('tenantId'), ['owner', 'administrator']);
  if ('error' in context) return { error: context.error };

  const { error } = await context.supabase.from('packages').insert({
    tenant_id: context.tenantId,
    name: values.name,
    description: values.description,
    price_minor: values.priceMinor,
    currency: 'TZS',
    duration_seconds: values.durationSeconds,
    max_devices: values.maxDevices,
    package_type: 'hotspot',
  });
  if (error) return { error: 'Could not create the package. Check that its name is unique.' };

  await context.supabase.from('activity_logs').insert({
    tenant_id: context.tenantId,
    actor_id: context.user.id,
    action: 'package_created',
    entity_type: 'package',
    metadata: { name: values.name, price_minor: values.priceMinor },
  });
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/packages');
  revalidatePath('/dashboard/vouchers');
  return { success: 'Package created. You can now generate vouchers for it.' };
}

export async function createVoucherBatch(_previous: BatchActionState, formData: FormData): Promise<BatchActionState> {
  const values = validateVoucherBatchInput(formData);
  if ('error' in values) return { error: values.error };
  const context = await getAuthorizedTenant(formData.get('tenantId'), voucherIssueRoles);
  if ('error' in context) return { error: context.error };

  const { data: packageRecord, error: packageError } = await context.supabase
    .from('packages')
    .select('id, name, status')
    .eq('id', values.packageId)
    .eq('tenant_id', context.tenantId)
    .maybeSingle();
  if (packageError || !packageRecord || packageRecord.status !== 'active') return { error: 'Choose an active package in this workspace.' };

  const codes = createVoucherCodes(values.quantity);
  const codeHashes = codes.map((code) => createHash('sha256').update(code, 'utf8').digest('hex'));
  const { data: batchId, error: batchError } = await context.supabase.rpc('create_voucher_batch', {
    target_tenant: context.tenantId,
    target_package: packageRecord.id,
    raw_codes: codes,
    code_hashes: codeHashes,
  });
  if (batchError || !batchId) return { error: 'The voucher batch could not be created. Please try again.' };

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/vouchers');
  revalidatePath('/dashboard/sales');
  return { codes, packageName: packageRecord.name, batchId };
}

export async function recordVoucherSale(_previous: SaleActionState, formData: FormData): Promise<SaleActionState> {
  const values = validateVoucherSaleInput(formData);
  if ('error' in values) return { error: values.error };
  const context = await getAuthorizedTenant(formData.get('tenantId'), voucherSaleRoles);
  if ('error' in context) return { error: context.error };

  const { data: saleRows, error: saleError } = await context.supabase.rpc('record_voucher_sale', {
    target_tenant: context.tenantId,
    raw_code: values.code,
    payment_method: values.method,
    payment_reference: values.reference,
    payment_status: values.paymentStatus,
  });
  const sale = saleRows?.[0];
  if (saleError || !sale) {
    return { error: saleError?.code === '22023'
      ? 'That voucher is invalid, already sold, or no longer available.'
      : 'The sale could not be recorded. Check the payment details and try again.' };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/vouchers');
  revalidatePath('/dashboard/sales');
  return { success: {
    transactionId: sale.transaction_id,
    amountMinor: Number(sale.amount_minor),
    currency: sale.currency.trim(),
    status: sale.status,
  } };
}

export async function confirmVoucherPayment(_previous: ConfirmPaymentActionState, formData: FormData): Promise<ConfirmPaymentActionState> {
  const id = validateTransactionId(formData.get('transactionId'));
  if ('error' in id) return { error: id.error };
  const context = await getAuthorizedTenant(formData.get('tenantId'), ['owner', 'administrator', 'accountant']);
  if ('error' in context) return { error: context.error };

  const { data, error } = await context.supabase.from('transactions').update({
    status: 'confirmed',
    confirmed_by: context.user.id,
    confirmed_at: new Date().toISOString(),
  }).eq('tenant_id', context.tenantId)
    .eq('id', id.transactionId)
    .eq('status', 'pending')
    .not('voucher_id', 'is', null)
    .select('id')
    .maybeSingle();

  if (error) return { error: 'Could not confirm this payment. Please refresh and try again.' };
  if (!data) return { error: 'This payment is no longer pending or is not a voucher sale.' };

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/sales');
  return {};
}

function createVoucherCodes(quantity: number) {
  const uniqueCodes = new Set<string>();
  while (uniqueCodes.size < quantity) {
    let code = '';
    for (let index = 0; index < 10; index += 1) code += VOUCHER_ALPHABET[randomInt(VOUCHER_ALPHABET.length)];
    uniqueCodes.add(code);
  }
  return [...uniqueCodes];
}
