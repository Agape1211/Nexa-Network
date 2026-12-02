-- Voucher codes remain secret: only a non-reversible SHA-256 digest is stored.
-- The lookup function is kept outside the exposed Data API schema and returns
-- a match only to an authorized tenant member recording a sale.
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter table public.vouchers
  add column sold_at timestamptz,
  add column sold_by uuid references auth.users(id) on delete set null;

alter table public.transactions
  add column voucher_id uuid,
  add constraint transactions_voucher_tenant_fkey
    foreign key (voucher_id, tenant_id)
    references public.vouchers (id, tenant_id) on delete restrict;

alter table public.vouchers
  add constraint vouchers_sale_fields_consistent_check
    check (
      (sold_at is null and sold_by is null)
      or (sold_at is not null and sold_by is not null)
    );

create unique index transactions_tenant_voucher_unique_idx
  on public.transactions (tenant_id, voucher_id) where voucher_id is not null;
create index vouchers_tenant_sales_idx
  on public.vouchers (tenant_id, sold_at desc) where sold_at is not null;
create index vouchers_tenant_available_idx
  on public.vouchers (tenant_id, created_at desc)
  where status = 'available' and sold_at is null;

-- A table-level SELECT grant would expose code_hash through the Data API.
-- Replace it with a safe column grant and keep the digest private.
revoke select on public.vouchers from authenticated;
grant select (
  id, tenant_id, batch_id, package_id, location_id, code_hint, status,
  customer_id, expires_at, redeemed_at, created_at, sold_at, sold_by
) on public.vouchers to authenticated;

-- Voucher agents can issue batches. Only the private, role-checked sale
-- procedure can mark a voucher sold or create its linked transaction.
create policy voucher_batch_issue on public.voucher_batches for insert to authenticated
  with check (public.has_tenant_role(tenant_id, array['owner','administrator','voucher_agent']::public.tenant_role[]));
create policy voucher_issue on public.vouchers for insert to authenticated
  with check (public.has_tenant_role(tenant_id, array['owner','administrator','voucher_agent']::public.tenant_role[]));
revoke update on public.vouchers from authenticated;

create or replace function public.create_voucher_batch(
  target_tenant uuid,
  target_package uuid,
  raw_codes text[],
  code_hashes text[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_batch_id uuid;
  current_user_id uuid := (select auth.uid());
  code_count integer := coalesce(cardinality(raw_codes), 0);
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.has_tenant_role(target_tenant, array['owner','administrator','voucher_agent']::public.tenant_role[]) then
    raise exception 'Not authorized to issue vouchers' using errcode = '42501';
  end if;
  if code_count < 1 or code_count > 250 or cardinality(code_hashes) <> code_count then
    raise exception 'Invalid voucher batch size' using errcode = '22023';
  end if;
  if array_position(raw_codes, null) is not null
    or array_position(code_hashes, null) is not null
    or exists (select 1 from unnest(raw_codes) as item(code) where code !~ '^[A-HJ-NP-Z2-9]{10}$')
    or exists (select 1 from unnest(code_hashes) as item(hash) where hash !~ '^[0-9a-f]{64}$')
    or (select count(distinct code) from unnest(raw_codes) as item(code)) <> code_count
    or (select count(distinct hash) from unnest(code_hashes) as item(hash)) <> code_count
    or exists (
      select 1 from unnest(raw_codes, code_hashes) as pair(raw, hash)
      where pair.hash <> encode(extensions.digest(pair.raw, 'sha256'), 'hex')
    ) then
    raise exception 'Invalid voucher batch contents' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.packages p
    where p.id = target_package and p.tenant_id = target_tenant and p.status = 'active'
  ) then
    raise exception 'Package is unavailable' using errcode = '22023';
  end if;

  insert into public.voucher_batches (tenant_id, package_id, created_by, quantity)
  values (target_tenant, target_package, current_user_id, code_count)
  returning id into new_batch_id;

  insert into public.vouchers (tenant_id, batch_id, package_id, code_hash, code_hint)
  select target_tenant, new_batch_id, target_package, code.hash, right(code.raw, 4)
  from unnest(raw_codes, code_hashes) as code(raw, hash);

  insert into public.activity_logs (tenant_id, actor_id, action, entity_type, entity_id, metadata)
  values (target_tenant, current_user_id, 'voucher_batch_created', 'voucher_batch', new_batch_id,
          jsonb_build_object('quantity', code_count, 'package_id', target_package));

  return new_batch_id;
end;
$$;
revoke all on function public.create_voucher_batch(uuid, uuid, text[], text[]) from public, anon;
grant execute on function public.create_voucher_batch(uuid, uuid, text[], text[]) to authenticated;

-- This narrow SECURITY DEFINER routine is private to the Data API and validates
-- the authenticated user and tenant role itself. It is needed to read code_hash
-- without granting that secret column to authenticated clients.
create or replace function private.commit_voucher_sale(
  target_tenant uuid,
  raw_code text,
  payment_method text,
  payment_reference text,
  payment_status public.transaction_status
)
returns table (transaction_id uuid, amount_minor bigint, currency char(3), status public.transaction_status)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  matched_voucher record;
  new_transaction_id uuid;
begin
  if current_user_id is null
    or not exists (select 1 from public.tenant_members tm where tm.tenant_id = target_tenant and tm.user_id = current_user_id
      and tm.role = any (array['owner','administrator','accountant','voucher_agent']::public.tenant_role[])) then
    raise exception 'Not authorized to record voucher sales' using errcode = '42501';
  end if;
  if raw_code is null or raw_code !~ '^[A-HJ-NP-Z2-9]{10}$'
    or payment_method is null or payment_method not in ('cash','bank_deposit','mobile_money_manual','other_manual')
    or payment_status is null or payment_status not in ('pending','confirmed')
    or char_length(coalesce(payment_reference, '')) > 120 then
    raise exception 'Invalid payment details' using errcode = '22023';
  end if;

  select v.id as voucher_id, v.package_id, p.price_minor, p.currency
  into matched_voucher
  from public.vouchers v
  join public.packages p on p.id = v.package_id and p.tenant_id = v.tenant_id
  where v.tenant_id = target_tenant
    and v.code_hash = encode(extensions.digest(upper(trim(raw_code)), 'sha256'), 'hex')
    and v.status = 'available' and v.sold_at is null and p.status = 'active' and p.price_minor > 0
  for update of v;
  if not found then
    raise exception 'Voucher is invalid, already sold, or unavailable' using errcode = '22023';
  end if;

  insert into public.transactions (
    tenant_id, voucher_id, recorded_by, amount_minor, currency, method, reference,
    status, confirmed_by, confirmed_at
  ) values (
    target_tenant, matched_voucher.voucher_id, current_user_id,
    matched_voucher.price_minor, matched_voucher.currency, payment_method,
    nullif(trim(payment_reference), ''), payment_status,
    case when payment_status = 'confirmed' then current_user_id else null end,
    case when payment_status = 'confirmed' then now() else null end
  ) returning id into new_transaction_id;

  update public.vouchers
  set sold_at = now(), sold_by = current_user_id
  where id = matched_voucher.voucher_id and tenant_id = target_tenant and sold_at is null;
  if not found then
    raise exception 'Voucher was sold by another operator' using errcode = '40001';
  end if;

  insert into public.activity_logs (tenant_id, actor_id, action, entity_type, entity_id, metadata)
  values (target_tenant, current_user_id, 'voucher_sold', 'voucher', matched_voucher.voucher_id,
          jsonb_build_object('amount_minor', matched_voucher.price_minor, 'currency', matched_voucher.currency,
                             'payment_status', payment_status));

  return query select new_transaction_id, matched_voucher.price_minor, matched_voucher.currency, payment_status;
end;
$$;
revoke all on function private.commit_voucher_sale(uuid, text, text, text, public.transaction_status) from public, anon;
grant execute on function private.commit_voucher_sale(uuid, text, text, text, public.transaction_status) to authenticated;

create or replace function public.record_voucher_sale(
  target_tenant uuid,
  raw_code text,
  payment_method text,
  payment_reference text,
  payment_status public.transaction_status
)
returns table (transaction_id uuid, amount_minor bigint, currency char(3), status public.transaction_status)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  matched_voucher record;
  new_transaction_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  return query
    select * from private.commit_voucher_sale(target_tenant, raw_code, payment_method, payment_reference, payment_status);
end;
$$;
revoke all on function public.record_voucher_sale(uuid, text, text, text, public.transaction_status) from public, anon;
grant execute on function public.record_voucher_sale(uuid, text, text, text, public.transaction_status) to authenticated;
