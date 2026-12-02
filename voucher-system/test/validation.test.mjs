import test from 'node:test';
import assert from 'node:assert/strict';
import { assertNoBrowserSecretNames, assertPublicSupabaseKey, removeInsecureTlsOverride } from '../src/lib/supabase/key-safety.js';
import { validateCredentials, validatePackageInput, validateTenantInput, validateTransactionId, validateVoucherBatchInput, validateVoucherSaleInput } from '../src/lib/validation.js';

test('tenant input is normalized and bounded', () => {
  assert.deepEqual(validateTenantInput('  Kijiji Internet ', ' Kijiji-ISP '), {
    name: 'Kijiji Internet', slug: 'kijiji-isp',
  });
  assert.ok('error' in validateTenantInput('A', 'valid-slug'));
  assert.ok('error' in validateTenantInput('Valid Name', '-bad-slug'));
  assert.ok('error' in validateTenantInput('Valid Name', 'two--hyphens'));
  assert.ok('error' in validateTenantInput('Valid Name', 'slug with spaces'));
  assert.ok('error' in validateTenantInput('Valid Name', 'a'.repeat(81)));
  assert.ok('error' in validateTenantInput({}, 'valid-slug'));
});

test('credentials are normalized and length checked', () => {
  assert.deepEqual(validateCredentials(' Owner@Example.COM ', '1234567890'), {
    email: 'owner@example.com', password: '1234567890',
  });
  assert.ok('error' in validateCredentials('not-an-email', '1234567890'));
  assert.ok('error' in validateCredentials('a@b.com', 'short'));
  assert.ok('error' in validateCredentials('a@b.com', 'x'.repeat(129)));
  assert.ok('error' in validateCredentials(null, '1234567890'));
});

test('package fields are bounded, normalized, and converted to database units', () => {
  const form = new FormData();
  form.set('name', ' Day Pass ');
  form.set('description', 'Unlimited access');
  form.set('price', '1500');
  form.set('durationHours', '24');
  form.set('maxDevices', '2');
  assert.deepEqual(validatePackageInput(form), {
    name: 'Day Pass', description: 'Unlimited access', priceMinor: 150000,
    durationSeconds: 86400, maxDevices: 2,
  });
  form.set('price', '1.50');
  assert.ok('error' in validatePackageInput(form));
  form.set('price', '0');
  assert.ok('error' in validatePackageInput(form));
  form.set('price', '1500');
  form.set('durationHours', '8761');
  assert.ok('error' in validatePackageInput(form));
  form.set('durationHours', '24');
  form.set('maxDevices', '65');
  assert.ok('error' in validatePackageInput(form));
});

test('payment confirmation accepts only UUID transaction identifiers', () => {
  assert.deepEqual(validateTransactionId('6f0c8ac7-6180-4eae-ae39-dc6d2c35c9a1'), {
    transactionId: '6f0c8ac7-6180-4eae-ae39-dc6d2c35c9a1',
  });
  assert.ok('error' in validateTransactionId('../another-tenant'));
  assert.ok('error' in validateTransactionId(null));
});

test('public Supabase configuration rejects secret API keys', () => {
  assert.doesNotThrow(() => assertPublicSupabaseKey('sb_publishable_example'));
  assert.throws(() => assertPublicSupabaseKey('sb_secret_example'), /contains a Supabase secret key/);

  const serviceRolePayload = Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url');
  const anonPayload = Buffer.from(JSON.stringify({ role: 'anon' })).toString('base64url');
  assert.throws(() => assertPublicSupabaseKey(`eyJhbGciOiJIUzI1NiJ9.${serviceRolePayload}.signature`), /legacy service_role key/);
  assert.doesNotThrow(() => assertPublicSupabaseKey(`eyJhbGciOiJIUzI1NiJ9.${anonPayload}.signature`));
});

test('environment names reject secrets marked for browser exposure', () => {
  assert.doesNotThrow(() => assertNoBrowserSecretNames({ NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
  assert.throws(() => assertNoBrowserSecretNames({ NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: 'redacted' }), /marked for browser exposure/);
  assert.throws(() => assertNoBrowserSecretNames({ NEXT_PUBLIC_PRIVATE_KEY: 'redacted' }), /marked for browser exposure/);
});

test('the app removes the insecure Node TLS override before starting', () => {
  const environment = { NODE_TLS_REJECT_UNAUTHORIZED: '0', NODE_ENV: 'development' };
  assert.equal(removeInsecureTlsOverride(environment), true);
  assert.equal('NODE_TLS_REJECT_UNAUTHORIZED' in environment, false);
  assert.equal(removeInsecureTlsOverride(environment), false);
});

test('voucher batch requires a valid package identifier and a bounded quantity', () => {
  const form = new FormData();
  form.set('packageId', '6f0c8ac7-6180-4eae-ae39-dc6d2c35c9a1');
  form.set('quantity', '250');
  assert.deepEqual(validateVoucherBatchInput(form), { packageId: form.get('packageId'), quantity: 250 });
  form.set('quantity', '251');
  assert.ok('error' in validateVoucherBatchInput(form));
  form.set('quantity', '1.5');
  assert.ok('error' in validateVoucherBatchInput(form));
  form.set('packageId', 'another-tenant-package');
  form.set('quantity', '5');
  assert.ok('error' in validateVoucherBatchInput(form));
});

test('voucher sale validates codes, manual payment methods, status, and reference size', () => {
  const form = new FormData();
  form.set('code', ' abcd234567 ');
  form.set('method', 'mobile_money_manual');
  form.set('paymentStatus', 'pending');
  form.set('reference', 'TX-12345');
  assert.deepEqual(validateVoucherSaleInput(form), {
    code: 'ABCD234567', method: 'mobile_money_manual', paymentStatus: 'pending', reference: 'TX-12345',
  });
  form.set('code', 'INVALID-123');
  assert.ok('error' in validateVoucherSaleInput(form));
  form.set('code', 'ABCD234567');
  form.set('method', 'stripe');
  assert.ok('error' in validateVoucherSaleInput(form));
  form.set('method', 'cash');
  form.set('paymentStatus', 'reversed');
  assert.ok('error' in validateVoucherSaleInput(form));
  form.set('paymentStatus', 'confirmed');
  form.set('reference', 'x'.repeat(121));
  assert.ok('error' in validateVoucherSaleInput(form));
});
