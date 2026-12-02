begin;

create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email) values
  ('f0000000-0000-4000-8000-000000000001', 'voucher-owner@test.invalid'),
  ('f0000000-0000-4000-8000-000000000002', 'voucher-agent@test.invalid'),
  ('f0000000-0000-4000-8000-000000000003', 'voucher-accountant@test.invalid')
on conflict (id) do nothing;

insert into public.tenants (id, created_by, name, slug) values
  ('f0000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-000000000001', 'Voucher Test ISP', 'voucher-test-isp')
on conflict (id) do nothing;
insert into public.tenant_members (tenant_id, user_id, role) values
  ('f0000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-000000000001', 'owner'),
  ('f0000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-000000000002', 'voucher_agent'),
  ('f0000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-000000000003', 'accountant')
on conflict (tenant_id, user_id) do nothing;
insert into public.packages (id, tenant_id, name, price_minor, currency, duration_seconds, package_type)
values ('f0000000-0000-4000-8000-000000000020', 'f0000000-0000-4000-8000-000000000010', 'One day', 150000, 'TZS', 86400, 'hotspot')
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'f0000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select extensions.lives_ok(
  $$select public.create_voucher_batch(
    'f0000000-0000-4000-8000-000000000010',
    'f0000000-0000-4000-8000-000000000020',
    array['ABCD234567']::text[],
    array[encode(extensions.digest('ABCD234567', 'sha256'), 'hex')]::text[]
  )$$,
  'voucher agents can issue a batch in their tenant'
);

select extensions.throws_ok(
  $$select code_hash from public.vouchers where tenant_id = 'f0000000-0000-4000-8000-000000000010'$$,
  42501,
  'permission denied for table vouchers',
  'authenticated users cannot read voucher hashes'
);

select extensions.lives_ok(
  $$select * from public.record_voucher_sale(
    'f0000000-0000-4000-8000-000000000010', 'ABCD234567', 'cash', '', 'confirmed'
  )$$,
  'voucher agents can record a tenant-scoped manual sale'
);

select extensions.is(
  (select sold_at is not null from public.vouchers where tenant_id = 'f0000000-0000-4000-8000-000000000010' limit 1),
  true,
  'sale marks the voucher as sold'
);

select extensions.is(
  (select count(*) from public.transactions where tenant_id = 'f0000000-0000-4000-8000-000000000010' and voucher_id is not null),
  1::bigint,
  'sale creates one linked payment transaction'
);

select extensions.throws_ok(
  $$select * from public.record_voucher_sale(
    'f0000000-0000-4000-8000-000000000010', 'ABCD234567', 'cash', '', 'confirmed'
  )$$,
  22023,
  'Voucher is invalid, already sold, or unavailable',
  'a voucher cannot be sold twice'
);

select extensions.throws_ok(
  $$update public.vouchers set sold_at = now() where tenant_id = 'f0000000-0000-4000-8000-000000000010'$$,
  42501,
  'permission denied for table vouchers',
  'clients cannot directly forge voucher sale state'
);

select extensions.lives_ok(
  $$select public.create_voucher_batch(
    'f0000000-0000-4000-8000-000000000010',
    'f0000000-0000-4000-8000-000000000020',
    array['WXYZ234567']::text[],
    array[encode(extensions.digest('WXYZ234567', 'sha256'), 'hex')]::text[]
  )$$,
  'voucher agent can issue another package batch'
);
select extensions.lives_ok(
  $$select * from public.record_voucher_sale(
    'f0000000-0000-4000-8000-000000000010', 'WXYZ234567', 'mobile_money_manual', 'MM-123', 'pending'
  )$$,
  'voucher agent can record a pending manual payment'
);

select set_config('request.jwt.claim.sub', 'f0000000-0000-4000-8000-000000000003', true);
select extensions.lives_ok(
  $$update public.transactions set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now()
    where tenant_id = 'f0000000-0000-4000-8000-000000000010' and status = 'pending'$$,
  'accountant can confirm a pending voucher payment'
);
select extensions.is(
  (select status::text || ':' || (confirmed_by = 'f0000000-0000-4000-8000-000000000003'::uuid)::text
   from public.transactions where tenant_id = 'f0000000-0000-4000-8000-000000000010' and reference = 'MM-123'),
  'confirmed:true',
  'confirmation is attributed to the signed-in accountant'
);

select set_config('request.jwt.claim.sub', 'f0000000-0000-4000-8000-000000000002', true);
select extensions.lives_ok(
  $$select public.create_voucher_batch(
    'f0000000-0000-4000-8000-000000000010',
    'f0000000-0000-4000-8000-000000000020',
    array['JKLM234567']::text[],
    array[encode(extensions.digest('JKLM234567', 'sha256'), 'hex')]::text[]
  )$$,
  'voucher agent can issue a batch for another manual sale'
);
select extensions.lives_ok(
  $$select * from public.record_voucher_sale(
    'f0000000-0000-4000-8000-000000000010', 'JKLM234567', 'cash', 'AGENT-PENDING', 'pending'
  )$$,
  'voucher agent can create another pending sale'
);
select extensions.lives_ok(
  $$update public.transactions set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now()
    where tenant_id = 'f0000000-0000-4000-8000-000000000010' and reference = 'AGENT-PENDING'$$,
  'voucher agent update request completes without changing unauthorized rows'
);
select extensions.is(
  (select status::text from public.transactions where tenant_id = 'f0000000-0000-4000-8000-000000000010' and reference = 'AGENT-PENDING'),
  'pending',
  'voucher agent cannot confirm a pending payment through direct table access'
);

select extensions.throws_ok(
  $$select public.create_voucher_batch(
    'f0000000-0000-4000-8000-000000000099',
    'f0000000-0000-4000-8000-000000000020',
    array['EFGH234567']::text[],
    array[encode(extensions.digest('EFGH234567', 'sha256'), 'hex')]::text[]
  )$$,
  42501,
  'Not authorized to issue vouchers',
  'a member cannot issue vouchers to another tenant'
);

select * from extensions.finish();
rollback;
