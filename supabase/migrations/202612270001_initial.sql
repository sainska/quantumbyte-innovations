create extension if not exists pgcrypto;
create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null default '',
  role text not null default 'client' check (role in ('client', 'team', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('team', 'admin')
  );
$$;

create function private.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
    and not private.is_admin()
    and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
  then
    raise exception 'Profile role changes require an administrator.';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_guard_role
before update on public.profiles
for each row execute function private.guard_profile_role();

create function private.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create function private.sync_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = lower(new.email), updated_at = now()
  where id = new.id;
  return new;
end;
$$;

create trigger auth_user_profile
after insert on auth.users
for each row execute function private.create_profile_for_new_user();

create trigger auth_user_email_sync
after update of email on auth.users
for each row when (old.email is distinct from new.email)
execute function private.sync_profile_for_auth_user();

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  company text not null default '',
  business_size text not null check (business_size in ('micro', 'small', 'midsize', 'enterprise')),
  budget numeric(14, 2) not null check (budget >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  starts_within_30_days boolean not null,
  decision_maker boolean not null,
  target_niche boolean not null,
  score smallint not null check (score between 0 and 100),
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'won', 'lost')),
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'failed', 'not_configured')),
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  public_token uuid not null default gen_random_uuid() unique,
  project_type text not null check (project_type in ('website', 'web-app', 'mobile-app', 'automation')),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  base_amount_minor bigint not null check (base_amount_minor > 0),
  addons_amount_minor bigint not null default 0 check (addons_amount_minor >= 0),
  rush boolean not null default false,
  total_amount_minor bigint not null check (total_amount_minor > 0),
  estimate_low_minor bigint not null check (estimate_low_minor > 0),
  estimate_high_minor bigint not null check (estimate_high_minor >= estimate_low_minor),
  deposit_amount_minor bigint check (deposit_amount_minor > 0),
  status text not null default 'draft' check (status in ('draft', 'approved', 'deposit_paid', 'paid', 'declined', 'expired')),
  expires_at timestamptz,
  approved_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quote_addons (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  code text not null,
  label text not null,
  amount_minor bigint not null check (amount_minor >= 0),
  unique (quote_id, code)
);

create table public.lead_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  consent_at timestamptz not null default now(),
  notification_status text not null default 'pending'
    check (notification_status in ('pending', 'sent', 'failed', 'not_configured')),
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  quote_id uuid references public.quotes(id) on delete set null,
  name text not null,
  summary text not null default '',
  status text not null default 'planning' check (status in ('planning', 'active', 'paused', 'completed', 'cancelled')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null check (member_role in ('client', 'team')),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create function private.has_project_access(project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin() or exists (
    select 1 from public.project_members
    where project_members.project_id = $1
      and project_members.user_id = (select auth.uid())
  );
$$;

create function private.is_project_client(project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.project_members
    where project_members.project_id = $1
      and project_members.user_id = (select auth.uid())
      and project_members.member_role = 'client'
  );
$$;

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text not null default '',
  due_at date,
  status text not null default 'upcoming' check (status in ('upcoming', 'in_progress', 'ready_for_approval', 'approved', 'complete')),
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  content_type text not null,
  size_bytes bigint not null check (size_bytes between 1 and 4194304),
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  invoice_number text not null unique,
  description text not null,
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  amount_minor bigint not null check (amount_minor > 0),
  due_at date,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'void')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.change_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  requested_by uuid references public.profiles(id) on delete set null,
  title text not null,
  description text not null,
  status text not null default 'submitted' check (status in ('submitted', 'reviewing', 'approved', 'declined', 'complete')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid references public.quotes(id) on delete restrict,
  invoice_id uuid references public.invoices(id) on delete restrict,
  purpose text not null check (purpose in ('deposit', 'quote', 'invoice')),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  reference text not null unique,
  customer_email text not null,
  checkout_url text,
  provider_transaction_id text,
  status text not null default 'initialized' check (status in ('initialized', 'pending', 'paid', 'failed', 'refunded')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((quote_id is null) <> (invoice_id is null)),
  check ((purpose = 'invoice' and invoice_id is not null) or (purpose <> 'invoice' and quote_id is not null))
);

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_reference text not null references public.payments(reference) on delete cascade,
  event_name text not null,
  provider_transaction_id text,
  received_at timestamptz not null default now(),
  unique (payment_reference, event_name)
);

create table public.api_rate_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);

create index leads_created_at_idx on public.leads (created_at desc);
create index leads_status_score_idx on public.leads (status, score desc);
create index quotes_lead_id_idx on public.quotes (lead_id);
create unique index projects_lead_id_unique on public.projects (lead_id) where lead_id is not null;
create index project_members_user_id_idx on public.project_members (user_id);
create index milestones_project_id_idx on public.milestones (project_id, due_at);
create index invoices_project_status_idx on public.invoices (project_id, status);
create index payments_invoice_id_idx on public.payments (invoice_id);

create function public.handle_new_lead(
  p_lead jsonb,
  p_quote jsonb,
  p_addons jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_lead_id uuid;
  new_quote_id uuid;
begin
  insert into public.leads (
    name, email, phone, company, business_size, budget, currency,
    starts_within_30_days, decision_maker, target_niche, score
  ) values (
    p_lead ->> 'name',
    lower(p_lead ->> 'email'),
    p_lead ->> 'phone',
    coalesce(p_lead ->> 'company', ''),
    p_lead ->> 'business_size',
    (p_lead ->> 'budget')::numeric,
    p_lead ->> 'currency',
    (p_lead ->> 'starts_within_30_days')::boolean,
    (p_lead ->> 'decision_maker')::boolean,
    (p_lead ->> 'target_niche')::boolean,
    (p_lead ->> 'score')::smallint
  ) returning id into new_lead_id;

  insert into public.quotes (
    lead_id, project_type, currency, base_amount_minor, addons_amount_minor,
    rush, total_amount_minor, estimate_low_minor, estimate_high_minor
  ) values (
    new_lead_id,
    p_quote ->> 'project_type',
    p_quote ->> 'currency',
    (p_quote ->> 'base_amount_minor')::bigint,
    (p_quote ->> 'addons_amount_minor')::bigint,
    (p_quote ->> 'rush')::boolean,
    (p_quote ->> 'total_amount_minor')::bigint,
    (p_quote ->> 'estimate_low_minor')::bigint,
    (p_quote ->> 'estimate_high_minor')::bigint
  ) returning id into new_quote_id;

  insert into public.quote_addons (quote_id, code, label, amount_minor)
  select
    new_quote_id,
    item.code,
    item.label,
    item.amount_minor
  from jsonb_to_recordset(coalesce(p_addons, '[]'::jsonb))
    as item(code text, label text, amount_minor bigint);

  insert into public.lead_events (lead_id, event_type)
  values (new_lead_id, 'estimate_submitted');

  return new_lead_id;
end;
$$;

create function public.consume_api_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
begin
  if p_limit < 1 or p_limit > 1000 or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit parameters.';
  end if;

  insert into public.api_rate_limits (bucket_key, window_started_at, request_count)
  values (p_bucket_key, now(), 1)
  on conflict (bucket_key) do update
  set
    window_started_at = case
      when public.api_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now()
        then now()
      else public.api_rate_limits.window_started_at
    end,
    request_count = case
      when public.api_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now()
        then 1
      else public.api_rate_limits.request_count + 1
    end
  returning request_count into current_count;

  return current_count <= p_limit;
end;
$$;

create function public.settle_paystack_payment(
  p_reference text,
  p_transaction_id text,
  p_amount_minor bigint,
  p_currency text,
  p_event_name text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  payment_row public.payments%rowtype;
begin
  select * into payment_row
  from public.payments
  where reference = p_reference
  for update;

  if not found
    or payment_row.amount_minor <> p_amount_minor
    or payment_row.currency <> p_currency
  then
    return false;
  end if;

  if payment_row.status = 'paid' then
    return true;
  end if;

  if payment_row.invoice_id is not null and not exists (
    select 1 from public.invoices
    where id = payment_row.invoice_id
      and status = 'sent'
      and amount_minor = payment_row.amount_minor
      and currency = payment_row.currency
  ) then
    return false;
  end if;

  if payment_row.purpose = 'deposit' and not exists (
    select 1 from public.quotes
    where id = payment_row.quote_id
      and status = 'approved'
      and deposit_amount_minor = payment_row.amount_minor
      and currency = payment_row.currency
  ) then
    return false;
  end if;

  if payment_row.purpose = 'quote' and not exists (
    select 1 from public.quotes
    where id = payment_row.quote_id
      and status = 'approved'
      and total_amount_minor = payment_row.amount_minor
      and currency = payment_row.currency
  ) then
    return false;
  end if;

  insert into public.payment_events (payment_reference, event_name, provider_transaction_id)
  values (p_reference, p_event_name, p_transaction_id)
  on conflict (payment_reference, event_name) do nothing;

  update public.payments
  set status = 'paid',
      provider_transaction_id = p_transaction_id,
      paid_at = now(),
      updated_at = now()
  where id = payment_row.id;

  if payment_row.invoice_id is not null then
    update public.invoices
    set status = 'paid', paid_at = now(), updated_at = now()
    where id = payment_row.invoice_id
      and amount_minor = payment_row.amount_minor
      and currency = payment_row.currency;
  elsif payment_row.purpose = 'deposit' then
    update public.quotes
    set status = 'deposit_paid', paid_at = now(), updated_at = now()
    where id = payment_row.quote_id;
  else
    update public.quotes
    set status = 'paid', paid_at = now(), updated_at = now()
    where id = payment_row.quote_id;
  end if;

  return true;
end;
$$;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
revoke all on function private.is_admin() from public, anon;
revoke all on function private.is_staff() from public, anon;
revoke all on function private.has_project_access(uuid) from public, anon;
revoke all on function private.is_project_client(uuid) from public, anon;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_staff() to authenticated;
grant execute on function private.has_project_access(uuid) to authenticated;
grant execute on function private.is_project_client(uuid) to authenticated;

revoke all on function public.handle_new_lead(jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.consume_api_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.settle_paystack_payment(text, text, bigint, text, text) from public, anon, authenticated;
grant execute on function public.handle_new_lead(jsonb, jsonb, jsonb) to service_role;
grant execute on function public.consume_api_rate_limit(text, integer, integer) to service_role;
grant execute on function public.settle_paystack_payment(text, text, bigint, text, text) to service_role;

alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.contact_messages enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_addons enable row level security;
alter table public.lead_events enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.milestones enable row level security;
alter table public.project_files enable row level security;
alter table public.invoices enable row level security;
alter table public.change_requests enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.api_rate_limits enable row level security;

revoke all on public.profiles, public.leads, public.quotes, public.quote_addons,
  public.lead_events, public.projects, public.project_members, public.milestones,
  public.project_files, public.invoices, public.change_requests, public.payments,
  public.payment_events, public.api_rate_limits, public.contact_messages from anon, authenticated;
grant all on public.profiles, public.leads, public.quotes, public.quote_addons,
  public.lead_events, public.contact_messages, public.projects, public.project_members,
  public.milestones, public.project_files, public.invoices, public.change_requests,
  public.payments, public.payment_events, public.api_rate_limits to service_role;
grant usage, select on all sequences in schema public to service_role;

grant update on public.leads to authenticated;
grant select on public.profiles, public.projects, public.project_members,
  public.milestones, public.project_files, public.invoices, public.change_requests,
  public.contact_messages
  to authenticated;

create policy "Profiles are visible to their owner and admins"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or private.is_admin());

create policy "Staff can view leads"
on public.leads for select to authenticated
using (private.is_staff());

create policy "Staff can update lead pipeline"
on public.leads for update to authenticated
using (private.is_staff())
with check (private.is_staff());

create policy "Staff can view contact messages"
on public.contact_messages for select to authenticated
using (private.is_staff());

create policy "Staff can view quotes"
on public.quotes for select to authenticated
using (private.is_staff());

create policy "Staff can view quote add-ons"
on public.quote_addons for select to authenticated
using (private.is_staff());

create policy "Staff can view lead events"
on public.lead_events for select to authenticated
using (private.is_staff());

create policy "Users can view assigned projects"
on public.projects for select to authenticated
using (private.has_project_access(id));

create policy "Users can view project memberships"
on public.project_members for select to authenticated
using (user_id = (select auth.uid()) or private.is_staff());

create policy "Project members can view milestones"
on public.milestones for select to authenticated
using (private.has_project_access(project_id));

create policy "Project members can view project files"
on public.project_files for select to authenticated
using (private.has_project_access(project_id));

create policy "Project members can view invoices"
on public.invoices for select to authenticated
using (private.has_project_access(project_id));

create policy "Project members can view change requests"
on public.change_requests for select to authenticated
using (private.has_project_access(project_id));

create policy "Staff can view payments"
on public.payments for select to authenticated
using (private.is_staff());

create policy "Staff can view payment events"
on public.payment_events for select to authenticated
using (private.is_staff());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-files',
  'project-files',
  false,
  4194304,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain']
)
on conflict (id) do update
set public = false,
    file_size_limit = 4194304,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Project members can download authorized files"
on storage.objects for select to authenticated
using (
  bucket_id = 'project-files'
  and private.has_project_access((storage.foldername(name))[1]::uuid)
);
