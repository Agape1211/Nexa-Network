create type public.tenant_role as enum (
  'owner', 'administrator', 'accountant', 'technician', 'support', 'voucher_agent', 'read_only'
);
create type public.record_status as enum ('active', 'inactive', 'suspended', 'archived');
create type public.voucher_status as enum ('available', 'redeemed', 'expired', 'cancelled');
create type public.transaction_status as enum ('pending', 'confirmed', 'reversed', 'rejected');
create type public.ticket_status as enum ('open', 'pending', 'in_progress', 'resolved', 'closed');

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(name) between 2 and 120),
  slug text not null unique check (char_length(slug) <= 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenant_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.tenant_role not null default 'read_only',
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id),
  unique (id, tenant_id)
);
create index tenant_members_user_tenant_idx on public.tenant_members(user_id, tenant_id);

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  customer_limit integer check (customer_limit is null or customer_limit >= 0),
  router_limit integer check (router_limit is null or router_limit >= 0),
  location_limit integer check (location_limit is null or location_limit >= 0),
  staff_limit integer check (staff_limit is null or staff_limit >= 0),
  features jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null unique references public.tenants(id) on delete cascade,
  plan_id uuid references public.subscription_plans(id) on delete set null,
  status public.record_status not null default 'active',
  trial_ends_at timestamptz,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);

create table public.tenant_settings (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  business_name text not null,
  welcome_message text not null default '',
  support_email text,
  support_phone text,
  brand_primary text not null default '#3269f5' check (brand_primary ~ '^#[0-9A-Fa-f]{6}$'),
  brand_logo_path text,
  terms text not null default '',
  updated_at timestamptz not null default now()
);
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  address text,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  unique (id, tenant_id),
  unique (tenant_id, name)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  location_id uuid,
  full_name text not null check (char_length(full_name) between 1 and 160),
  phone text,
  email text,
  username text not null,
  status public.record_status not null default 'active',
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, tenant_id),
  unique (tenant_id, username),
  foreign key (location_id, tenant_id) references public.locations(id, tenant_id) on delete restrict
);
create index customers_tenant_status_idx on public.customers(tenant_id, status);
create index customers_tenant_created_idx on public.customers(tenant_id, created_at desc);

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  price_minor bigint not null check (price_minor >= 0),
  currency char(3) not null default 'TZS',
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  data_limit_bytes bigint check (data_limit_bytes is null or data_limit_bytes > 0),
  download_kbps integer check (download_kbps is null or download_kbps > 0),
  upload_kbps integer check (upload_kbps is null or upload_kbps > 0),
  max_devices smallint not null default 1 check (max_devices between 1 and 64),
  package_type text not null check (package_type in ('hotspot', 'pppoe')),
  router_profile text,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  unique (id, tenant_id),
  unique (tenant_id, name)
);

create table public.routers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  location_id uuid,
  name text not null check (char_length(name) between 1 and 120),
  host inet not null,
  api_port integer not null default 8729 check (api_port between 1 and 65535),
  use_tls boolean not null default true,
  credential_ref text not null,
  status text not null default 'unknown' check (status in ('unknown', 'online', 'offline', 'maintenance')),
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, tenant_id),
  foreign key (location_id, tenant_id) references public.locations(id, tenant_id) on delete restrict
);
create index routers_tenant_status_idx on public.routers(tenant_id, status);

create table public.voucher_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  package_id uuid not null,
  location_id uuid,
  created_by uuid references auth.users(id) on delete set null,
  quantity integer not null check (quantity between 1 and 10000),
  created_at timestamptz not null default now(),
  unique (id, tenant_id),
  foreign key (package_id, tenant_id) references public.packages(id, tenant_id) on delete restrict,
  foreign key (location_id, tenant_id) references public.locations(id, tenant_id) on delete restrict
);
create table public.vouchers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  batch_id uuid,
  package_id uuid not null,
  location_id uuid,
  code_hash text not null,
  code_hint text not null check (char_length(code_hint) <= 8),
  status public.voucher_status not null default 'available',
  customer_id uuid,
  expires_at timestamptz,
  redeemed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, tenant_id),
  unique (tenant_id, code_hash),
  foreign key (batch_id, tenant_id) references public.voucher_batches(id, tenant_id) on delete restrict,
  foreign key (package_id, tenant_id) references public.packages(id, tenant_id) on delete restrict,
  foreign key (location_id, tenant_id) references public.locations(id, tenant_id) on delete restrict,
  foreign key (customer_id, tenant_id) references public.customers(id, tenant_id) on delete restrict,
  check (status <> 'redeemed' or redeemed_at is not null)
);
create index vouchers_tenant_status_idx on public.vouchers(tenant_id, status);

create table public.customer_devices (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  customer_id uuid not null, mac_address macaddr not null, label text,
  blocked_at timestamptz, created_at timestamptz not null default now(),
  unique (tenant_id, mac_address),
  foreign key (customer_id, tenant_id) references public.customers(id, tenant_id) on delete cascade
);
create table public.pppoe_accounts (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  customer_id uuid not null, package_id uuid not null, username text not null, credential_ref text not null,
  ip_address inet, status public.record_status not null default 'active', expires_at timestamptz,
  created_at timestamptz not null default now(), unique (tenant_id, username),
  foreign key (customer_id, tenant_id) references public.customers(id, tenant_id) on delete cascade,
  foreign key (package_id, tenant_id) references public.packages(id, tenant_id) on delete restrict
);
create table public.active_sessions (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  customer_id uuid, router_id uuid not null, username text not null, ip_address inet, mac_address macaddr,
  started_at timestamptz not null default now(), last_seen_at timestamptz not null default now(),
  download_bytes bigint not null default 0 check (download_bytes >= 0), upload_bytes bigint not null default 0 check (upload_bytes >= 0),
  status text not null default 'connected' check (status in ('connected', 'disconnecting')),
  foreign key (customer_id, tenant_id) references public.customers(id, tenant_id) on delete restrict,
  foreign key (router_id, tenant_id) references public.routers(id, tenant_id) on delete cascade
);
create index active_sessions_tenant_seen_idx on public.active_sessions(tenant_id, last_seen_at desc);
create table public.session_history (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  customer_id uuid, router_id uuid, username text not null, ip_address inet, mac_address macaddr,
  started_at timestamptz not null, ended_at timestamptz not null, download_bytes bigint not null default 0,
  upload_bytes bigint not null default 0, end_reason text,
  foreign key (customer_id, tenant_id) references public.customers(id, tenant_id) on delete restrict
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  customer_id uuid, recorded_by uuid not null references auth.users(id) on delete restrict,
  amount_minor bigint not null check (amount_minor > 0), currency char(3) not null default 'TZS',
  method text not null check (method in ('cash', 'bank_deposit', 'mobile_money_manual', 'other_manual')),
  reference text, status public.transaction_status not null default 'pending', notes text not null default '',
  confirmed_by uuid references auth.users(id) on delete set null, confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, tenant_id),
  foreign key (customer_id, tenant_id) references public.customers(id, tenant_id) on delete restrict,
  check (status <> 'confirmed' or (confirmed_at is not null and confirmed_by is not null))
);
create index transactions_tenant_created_idx on public.transactions(tenant_id, created_at desc);
create table public.receipts (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  transaction_id uuid not null, receipt_number text not null, issued_at timestamptz not null default now(),
  unique (tenant_id, receipt_number), unique (transaction_id),
  foreign key (transaction_id, tenant_id) references public.transactions(id, tenant_id) on delete cascade
);
create table public.activity_logs (
  id bigint generated always as identity primary key, tenant_id uuid not null references public.tenants(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null, action text not null,
  entity_type text not null, entity_id uuid, metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_logs_tenant_created_idx on public.activity_logs(tenant_id, created_at desc);
create table public.notifications (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade, kind text not null, title text not null,
  body text not null default '', read_at timestamptz, created_at timestamptz not null default now()
);
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  customer_id uuid, assigned_to uuid references auth.users(id) on delete set null,
  subject text not null check (char_length(subject) between 1 and 180), priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status public.ticket_status not null default 'open', created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, tenant_id),
  foreign key (customer_id, tenant_id) references public.customers(id, tenant_id) on delete restrict
);
create table public.support_replies (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid not null, author_id uuid references auth.users(id) on delete set null,
  body text not null check (char_length(body) between 1 and 10000), created_at timestamptz not null default now(),
  foreign key (ticket_id, tenant_id) references public.support_tickets(id, tenant_id) on delete cascade
);
create table public.router_logs (
  id bigint generated always as identity primary key, tenant_id uuid not null references public.tenants(id) on delete cascade,
  router_id uuid not null, level text not null, message text not null, occurred_at timestamptz not null default now(),
  foreign key (router_id, tenant_id) references public.routers(id, tenant_id) on delete cascade
);

-- Router and PPPoE secrets live in an external encrypted credential vault. The database only stores references.
-- RouterOS calls must run through an authenticated network agent; Vercel functions cannot safely reach arbitrary private routers.

create or replace function public.is_tenant_member(target_tenant uuid)
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = target_tenant and tm.user_id = (select auth.uid())
  );
$$;
create or replace function public.has_tenant_role(target_tenant uuid, allowed_roles public.tenant_role[])
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = target_tenant and tm.user_id = (select auth.uid()) and tm.role = any(allowed_roles)
  );
$$;

alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;
alter table public.subscription_plans enable row level security;

create policy tenant_member_read on public.tenants for select to authenticated
  using (public.is_tenant_member(id));
create policy tenant_creator_read on public.tenants for select to authenticated
  using (created_by = (select auth.uid()));
create policy tenant_creator_insert on public.tenants for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy tenant_owner_update on public.tenants for update to authenticated
  using (exists (select 1 from public.tenant_members m where m.tenant_id = tenants.id and m.user_id = (select auth.uid()) and m.role = 'owner'))
  with check (exists (select 1 from public.tenant_members m where m.tenant_id = tenants.id and m.user_id = (select auth.uid()) and m.role = 'owner'));
create policy tenant_owner_delete on public.tenants for delete to authenticated
  using (exists (select 1 from public.tenant_members m where m.tenant_id = tenants.id and m.user_id = (select auth.uid()) and m.role = 'owner'));

create policy member_read_self on public.tenant_members for select to authenticated
  using (user_id = (select auth.uid()));
create policy creator_add_self_as_owner on public.tenant_members for insert to authenticated
  with check (user_id = (select auth.uid()) and role = 'owner' and exists (
    select 1 from public.tenants t where t.id = tenant_id and t.created_by = (select auth.uid())
  ));

create or replace function public.create_tenant(display_name text, tenant_slug text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare new_tenant_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  insert into public.tenants (created_by, name, slug)
  values ((select auth.uid()), trim(display_name), lower(trim(tenant_slug)))
  returning id into new_tenant_id;
  insert into public.tenant_members (tenant_id, user_id, role)
  values (new_tenant_id, (select auth.uid()), 'owner');
  return new_tenant_id;
end;
$$;
revoke all on function public.create_tenant(text, text) from public, anon;
grant execute on function public.create_tenant(text, text) to authenticated;

create policy plans_visible_to_authenticated on public.subscription_plans for select to authenticated using (enabled);

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'subscriptions', 'tenant_settings', 'locations', 'customers', 'packages', 'routers',
    'voucher_batches', 'vouchers', 'customer_devices', 'pppoe_accounts', 'active_sessions',
    'session_history', 'transactions', 'receipts', 'notifications',
    'support_tickets', 'support_replies', 'router_logs'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('create policy tenant_select on public.%I for select to authenticated using (public.is_tenant_member(tenant_id))', table_name);
    execute format('create policy tenant_insert on public.%I for insert to authenticated with check (public.has_tenant_role(tenant_id, array[''owner'',''administrator'']::public.tenant_role[]))', table_name);
    execute format('create policy tenant_update on public.%I for update to authenticated using (public.has_tenant_role(tenant_id, array[''owner'',''administrator'']::public.tenant_role[])) with check (public.has_tenant_role(tenant_id, array[''owner'',''administrator'']::public.tenant_role[]))', table_name);
    execute format('create policy tenant_delete on public.%I for delete to authenticated using (public.has_tenant_role(tenant_id, array[''owner'']::public.tenant_role[]))', table_name);
  end loop;
end;
$$;

-- Audit rows are append-only and the actor identity is derived from the current session.
alter table public.activity_logs enable row level security;
create policy activity_logs_read_member on public.activity_logs for select to authenticated
  using (public.is_tenant_member(tenant_id));
create policy activity_logs_append_member on public.activity_logs for insert to authenticated
  with check (public.is_tenant_member(tenant_id) and actor_id = (select auth.uid()));

-- Staff can record and verify manual payments; payment records can never trigger an online charge.
create policy transaction_manual_staff_insert on public.transactions for insert to authenticated
  with check (public.has_tenant_role(tenant_id, array['owner','administrator','accountant']::public.tenant_role[]));
create policy transaction_manual_staff_update on public.transactions for update to authenticated
  using (public.has_tenant_role(tenant_id, array['owner','administrator','accountant']::public.tenant_role[]))
  with check (public.has_tenant_role(tenant_id, array['owner','administrator','accountant']::public.tenant_role[]));

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

