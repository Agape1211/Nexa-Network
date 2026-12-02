type Table<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      tenant_members: Table<{
        id: string; tenant_id: string; user_id: string; role: string; created_at: string;
      }>;
      tenants: Table<{
        id: string; created_by: string; name: string; slug: string; status: string; created_at: string; updated_at: string;
      }>;
      customers: Table<{ id: string; tenant_id: string; full_name: string; status: string; created_at: string }>;
      routers: Table<{ id: string; tenant_id: string; name: string; status: string; created_at: string }>;
      packages: Table<{
        id: string; tenant_id: string; name: string; description: string; price_minor: number;
        currency: string; duration_seconds: number | null; data_limit_bytes: number | null;
        download_kbps: number | null; upload_kbps: number | null; max_devices: number;
        package_type: string; router_profile: string | null; status: string; created_at: string;
      }>;
      voucher_batches: Table<{
        id: string; tenant_id: string; package_id: string; location_id: string | null;
        created_by: string | null; quantity: number; created_at: string;
      }>;
      vouchers: Table<{
        id: string; tenant_id: string; batch_id: string | null; package_id: string; location_id: string | null;
        code_hash: string; code_hint: string; status: string; customer_id: string | null; expires_at: string | null;
        redeemed_at: string | null; created_at: string; sold_at: string | null; sold_by: string | null;
      }>;
      transactions: Table<{
        id: string; tenant_id: string; customer_id: string | null; voucher_id: string | null;
        recorded_by: string; amount_minor: number; currency: string;
        method: 'cash' | 'bank_deposit' | 'mobile_money_manual' | 'other_manual'; reference: string | null;
        status: 'pending' | 'confirmed' | 'reversed' | 'rejected'; notes: string;
        confirmed_by: string | null; confirmed_at: string | null; created_at: string;
      }>;
      activity_logs: Table<{
        id: number; tenant_id: string; actor_id: string | null; action: string;
        entity_type: string; entity_id: string | null; metadata: Record<string, unknown>; created_at: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: {
      create_tenant: { Args: { display_name: string; tenant_slug: string }; Returns: string };
      create_voucher_batch: { Args: { target_tenant: string; target_package: string; raw_codes: string[]; code_hashes: string[] }; Returns: string };
      record_voucher_sale: {
        Args: { target_tenant: string; raw_code: string; payment_method: string; payment_reference: string; payment_status: 'pending' | 'confirmed' };
        Returns: { transaction_id: string; amount_minor: number; currency: string; status: 'pending' | 'confirmed' }[];
      };
      is_tenant_member: { Args: { target_tenant: string }; Returns: boolean };
      has_tenant_role: { Args: { target_tenant: string; allowed_roles: string[] }; Returns: boolean };
    };
    Enums: {
      tenant_role: 'owner' | 'administrator' | 'accountant' | 'technician' | 'support' | 'voucher_agent' | 'read_only';
      record_status: 'active' | 'inactive' | 'suspended' | 'archived';
      voucher_status: 'available' | 'redeemed' | 'expired' | 'cancelled';
      transaction_status: 'pending' | 'confirmed' | 'reversed' | 'rejected';
    };
    CompositeTypes: Record<string, never>;
  };
};
