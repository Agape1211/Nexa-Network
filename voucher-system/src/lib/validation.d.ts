export declare function validateTenantInput(nameValue: unknown, slugValue: unknown): { readonly error: string } | { readonly name: string; readonly slug: string };
export declare function validateCredentials(emailValue: unknown, passwordValue: unknown): { readonly error: string } | { readonly email: string; readonly password: string };
export declare function validatePackageInput(formData: FormData): { readonly error: string } | { readonly name: string; readonly description: string; readonly priceMinor: number; readonly durationSeconds: number; readonly maxDevices: number };
export declare function validateVoucherBatchInput(formData: FormData): { readonly error: string } | { readonly packageId: string; readonly quantity: number };
export declare function validateVoucherSaleInput(formData: FormData): { readonly error: string } | { readonly code: string; readonly method: 'cash' | 'bank_deposit' | 'mobile_money_manual' | 'other_manual'; readonly paymentStatus: 'pending' | 'confirmed'; readonly reference: string };
export declare function validateTransactionId(value: unknown): { readonly error: string } | { readonly transactionId: string };
