export function validateTenantInput(nameValue, slugValue) {
  const name = typeof nameValue === 'string' ? nameValue.trim() : '';
  const slug = typeof slugValue === 'string' ? slugValue.trim().toLowerCase() : '';
  if (name.length < 2 || name.length > 120) return { error: 'Enter an organization name between 2 and 120 characters.' };
  if (slug.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { error: 'Use a valid URL slug with lowercase letters, numbers, and single hyphens.' };
  return { name, slug };
}

export function validateCredentials(emailValue, passwordValue) {
  const email = typeof emailValue === 'string' ? emailValue.trim().toLowerCase() : '';
  const password = typeof passwordValue === 'string' ? passwordValue : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' };
  if (password.length < 10 || password.length > 128) return { error: 'Password must be between 10 and 128 characters.' };
  return { email, password };
}

const MAX_VOUCHER_BATCH_SIZE = 250;
const MAX_PACKAGE_PRICE_TZS = 1_000_000_000;

export function validatePackageInput(formData) {
  const name = readText(formData, 'name').trim();
  const price = readInteger(formData, 'price');
  const durationHours = readInteger(formData, 'durationHours');
  const maxDevices = readInteger(formData, 'maxDevices');

  if (name.length < 1 || name.length > 120) return { error: 'Package name must be between 1 and 120 characters.' };
  if (price === null || price < 1 || price > MAX_PACKAGE_PRICE_TZS) return { error: 'Enter a whole-number price greater than zero in TZS.' };
  if (durationHours === null || durationHours < 1 || durationHours > 8760) return { error: 'Duration must be between 1 hour and 1 year.' };
  if (maxDevices === null || maxDevices < 1 || maxDevices > 64) return { error: 'Maximum devices must be between 1 and 64.' };

  return { name, description: readText(formData, 'description').trim().slice(0, 500), priceMinor: price * 100, durationSeconds: durationHours * 3600, maxDevices };
}

export function validateVoucherBatchInput(formData) {
  const packageId = readText(formData, 'packageId').trim();
  const quantity = readInteger(formData, 'quantity');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(packageId)) return { error: 'Choose a valid package.' };
  if (quantity === null || quantity < 1 || quantity > MAX_VOUCHER_BATCH_SIZE) return { error: `Choose a quantity between 1 and ${MAX_VOUCHER_BATCH_SIZE}.` };
  return { packageId, quantity };
}

export function validateVoucherSaleInput(formData) {
  const code = readText(formData, 'code').trim().toUpperCase();
  const method = readText(formData, 'method');
  const paymentStatus = readText(formData, 'paymentStatus');
  const reference = readText(formData, 'reference').trim();
  if (!/^[A-HJ-NP-Z2-9]{10}$/.test(code)) return { error: 'Enter a valid 10-character voucher code.' };
  if (!['cash', 'mobile_money_manual', 'bank_deposit', 'other_manual'].includes(method)) return { error: 'Choose a supported manual payment method.' };
  if (!['pending', 'confirmed'].includes(paymentStatus)) return { error: 'Choose whether the payment is pending or confirmed.' };
  if (reference.length > 120) return { error: 'Payment reference must be 120 characters or fewer.' };
  return { code, method, paymentStatus, reference };
}

export function validateTransactionId(value) {
  const transactionId = typeof value === 'string' ? value.trim() : '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(transactionId)) {
    return { error: 'Payment record is invalid.' };
  }
  return { transactionId };
}

function readText(formData, name) {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

function readInteger(formData, name) {
  const value = readText(formData, name).trim();
  if (!/^(0|[1-9]\d*)$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}
