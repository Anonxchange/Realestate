-- ============================================================================
-- Velora's Real Estate — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- ============================================================================
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- It is safe to re-run (idempotent).
--
-- After creating your admin account on the site, grant yourself admin access
-- (if your email differs from outt14468@gmail.com) by running:
--
--   insert into public.admins (user_id, email)
--   select id, lower(email) from auth.users
--   where lower(email) = 'YOUR_ADMIN_EMAIL@example.com'
--   on conflict (user_id) do nothing;
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Profiles ----------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Private Client' check (char_length(display_name) <= 120),
  email text not null check (char_length(email) <= 160),
  phone text not null default '' check (char_length(phone) <= 40),
  preferred_regions text not null default '' check (char_length(preferred_regions) <= 200),
  budget_range text not null default '' check (char_length(budget_range) <= 60),
  avatar_url text not null default '' check (char_length(avatar_url) <= 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Admins ------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null check (char_length(email) <= 160),
  created_at timestamptz not null default now()
);

-- Helper: check if the current authenticated JWT belongs to an authorized admin
create or replace function public.is_veloras_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() is not null
    and (
      exists (
        select 1 from public.admins a where a.user_id = auth.uid()
      )
      or lower(coalesce(auth.jwt() ->> 'email', '')) = 'outt14468@gmail.com'
    );
$$;

revoke all on function public.is_veloras_admin() from public;
grant execute on function public.is_veloras_admin() to authenticated, anon;

-- Auto-create profile row (and bootstrap admin if matching) on auth.users signup
create or replace function public.handle_new_veloras_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(coalesce(new.email, ''));
  v_name text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(v_email, '@', 1),
    'Private Client'
  );
begin
  insert into public.profiles (id, display_name, email)
  values (new.id, left(v_name, 120), left(v_email, 160))
  on conflict (id) do nothing;

  if v_email = 'outt14468@gmail.com' then
    insert into public.admins (user_id, email)
    values (new.id, v_email)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_veloras on auth.users;
create trigger on_auth_user_created_veloras
  after insert on auth.users
  for each row execute function public.handle_new_veloras_user();

-- 3. Listings (Admin-created listings + overrides for built-in catalog) ------
create table if not exists public.listings (
  id text primary key check (char_length(id) between 1 and 120),
  slug text not null check (char_length(slug) between 1 and 180),
  title text not null check (char_length(title) between 2 and 180),
  price text not null check (char_length(price) between 2 and 40),
  numeric_price bigint not null default 0 check (numeric_price >= 0 and numeric_price <= 1000000000),
  category text not null default 'For Sale' check (
    category in (
      'For Sale',
      'For Rent',
      'Active',
      'New Arrival',
      'Coming Soon',
      'Under Offer',
      'Pending',
      'Under Contract',
      'Sold Out',
      'Sold',
      'Leased',
      'Off Market'
    )
  ),
  visibility text not null default 'public' check (visibility in ('public', 'off_market', 'draft')),
  featured boolean not null default false,
  beds text not null default '4 Beds' check (char_length(beds) <= 40),
  baths text not null default '4 Full Baths' check (char_length(baths) <= 40),
  sqft text not null default '4,500 sq.ft' check (char_length(sqft) <= 40),
  image text not null check (char_length(image) <= 600),
  gallery jsonb not null default '[]'::jsonb,
  videos jsonb not null default '[]'::jsonb,
  floor_plans jsonb not null default '[]'::jsonb,
  location text not null check (char_length(location) between 2 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  mls_number text check (mls_number is null or char_length(mls_number) <= 40),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe idempotent upgrades if public.listings already exists
alter table public.listings add column if not exists videos jsonb not null default '[]'::jsonb;
alter table public.listings add column if not exists floor_plans jsonb not null default '[]'::jsonb;
alter table public.listings drop constraint if exists listings_category_check;
alter table public.listings add constraint listings_category_check check (
  category in (
    'For Sale',
    'For Rent',
    'Active',
    'New Arrival',
    'Coming Soon',
    'Under Offer',
    'Pending',
    'Under Contract',
    'Sold Out',
    'Sold',
    'Leased',
    'Off Market'
  )
);

create index if not exists idx_listings_visibility on public.listings (visibility);
create index if not exists idx_listings_updated_at on public.listings (updated_at desc);

-- 4. Hidden Built-In Catalog Tombstones --------------------------------------
create table if not exists public.hidden_catalog (
  listing_id text primary key check (char_length(listing_id) between 1 and 120),
  hidden boolean not null default true,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 5. Saved Properties (Private per user) -------------------------------------
create table if not exists public.saved_properties (
  user_id uuid not null references auth.users (id) on delete cascade,
  property_id text not null check (char_length(property_id) between 1 and 120),
  slug text not null check (char_length(slug) <= 180),
  title text not null check (char_length(title) <= 180),
  price text not null check (char_length(price) <= 40),
  numeric_price bigint not null default 0 check (numeric_price >= 0 and numeric_price <= 1000000000),
  category text not null default 'For Sale',
  image text not null check (char_length(image) <= 600),
  location text not null check (char_length(location) <= 160),
  beds text not null default '4 Beds' check (char_length(beds) <= 40),
  baths text not null default '4 Full Baths' check (char_length(baths) <= 40),
  sqft text not null default '4,200 sq.ft' check (char_length(sqft) <= 40),
  saved_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create index if not exists idx_saved_properties_user on public.saved_properties (user_id, saved_at desc);

-- 6. Client Inquiries --------------------------------------------------------
create table if not exists public.inquiries (
  id text primary key check (char_length(id) between 1 and 120),
  user_id uuid not null references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 160),
  service text not null default 'Private Inquiry' check (char_length(service) <= 80),
  budget text not null default '' check (char_length(budget) <= 80),
  location text not null default '' check (char_length(location) <= 120),
  property_title text not null default '' check (char_length(property_title) <= 180),
  message text not null check (char_length(message) <= 2000),
  status text not null default 'new' check (status in ('new', 'in_review', 'scheduled', 'closed')),
  advisor_note text not null default '' check (char_length(advisor_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_inquiries_user on public.inquiries (user_id, created_at desc);
create index if not exists idx_inquiries_created_at on public.inquiries (created_at desc);

-- Prevent non-admin users from altering inquiry status, advisor_note, or owner
create or replace function public.enforce_inquiry_client_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_veloras_admin() then
    if new.user_id is distinct from old.user_id
       or new.status is distinct from old.status
       or new.advisor_note is distinct from old.advisor_note then
      raise exception 'Only administrators can update inquiry status or advisor notes.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_inquiry_client_update on public.inquiries;
create trigger trg_enforce_inquiry_client_update
  before update on public.inquiries
  for each row execute function public.enforce_inquiry_client_update();

-- 7. Official Brokerage Receipts & Documents ---------------------------------
create table if not exists public.receipts (
  id text primary key check (char_length(id) between 1 and 120),
  receipt_number text not null unique check (char_length(receipt_number) between 3 and 60),
  document_type text not null check (
    document_type in (
      'Holding Deposit Receipt',
      'Earnest Money Receipt',
      'Reservation & Offer Acknowledgment',
      'Lease & Rent Receipt',
      'Final Closing & Settlement Receipt',
      'Brokerage Advisory Invoice'
    )
  ),
  status text not null default 'Issued' check (
    status in ('Paid', 'Held in Escrow', 'Pending Wire', 'Issued', 'Refunded', 'Void')
  ),
  client_uid uuid references auth.users (id) on delete set null,
  client_name text not null check (char_length(client_name) between 1 and 120),
  client_email text not null check (char_length(client_email) between 3 and 160),
  client_phone text not null default '' check (char_length(client_phone) <= 40),
  property_id text check (property_id is null or char_length(property_id) <= 120),
  property_title text not null check (char_length(property_title) between 2 and 180),
  property_address text not null check (char_length(property_address) between 2 and 200),
  property_price text not null default '' check (char_length(property_price) <= 40),
  currency text not null default 'USD' check (currency in ('USD', 'GBP')),
  amount numeric(14, 2) not null default 0 check (amount >= 0 and amount <= 1000000000),
  payment_method text not null default 'Wire Transfer' check (
    payment_method in (
      'Wire Transfer',
      'Escrow Trust Account',
      'Bank Transfer (BACS/CHAPS)',
      'Cashier Check',
      'ACH Transfer',
      'Private Credit Card',
      'Pending Settlement'
    )
  ),
  payment_reference text not null default '' check (char_length(payment_reference) <= 120),
  escrow_agent text not null default '' check (char_length(escrow_agent) <= 160),
  transaction_date text not null check (char_length(transaction_date) between 4 and 40),
  terms_and_notes text not null default '' check (char_length(terms_and_notes) <= 2000),
  issued_by uuid references auth.users (id) on delete set null,
  issued_by_email text not null check (char_length(issued_by_email) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_receipts_client_email on public.receipts (lower(client_email));
create index if not exists idx_receipts_client_uid on public.receipts (client_uid);
create index if not exists idx_receipts_created_at on public.receipts (created_at desc);

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.listings enable row level security;
alter table public.hidden_catalog enable row level security;
alter table public.saved_properties enable row level security;
alter table public.inquiries enable row level security;
alter table public.receipts enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_veloras_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Admins policies
drop policy if exists "admins_select_own_or_admin" on public.admins;
create policy "admins_select_own_or_admin" on public.admins
  for select using (user_id = auth.uid() or public.is_veloras_admin());

drop policy if exists "admins_manage_admin_only" on public.admins;
create policy "admins_manage_admin_only" on public.admins
  for all using (public.is_veloras_admin()) with check (public.is_veloras_admin());

-- Listings policies
drop policy if exists "listings_select_visibility" on public.listings;
create policy "listings_select_visibility" on public.listings
  for select using (
    visibility = 'public'
    or (visibility = 'off_market' and auth.uid() is not null)
    or public.is_veloras_admin()
  );

drop policy if exists "listings_admin_write" on public.listings;
create policy "listings_admin_write" on public.listings
  for all using (public.is_veloras_admin()) with check (public.is_veloras_admin());

-- Hidden catalog policies
drop policy if exists "hidden_catalog_public_read" on public.hidden_catalog;
create policy "hidden_catalog_public_read" on public.hidden_catalog
  for select using (true);

drop policy if exists "hidden_catalog_admin_write" on public.hidden_catalog;
create policy "hidden_catalog_admin_write" on public.hidden_catalog
  for all using (public.is_veloras_admin()) with check (public.is_veloras_admin());

-- Saved properties policies
drop policy if exists "saved_properties_owner_all" on public.saved_properties;
create policy "saved_properties_owner_all" on public.saved_properties
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Inquiries policies
drop policy if exists "inquiries_select_owner_or_admin" on public.inquiries;
create policy "inquiries_select_owner_or_admin" on public.inquiries
  for select using (user_id = auth.uid() or public.is_veloras_admin());

drop policy if exists "inquiries_insert_owner" on public.inquiries;
create policy "inquiries_insert_owner" on public.inquiries
  for insert with check (
    user_id = auth.uid()
    and status = 'new'
    and advisor_note = ''
  );

drop policy if exists "inquiries_update_owner_or_admin" on public.inquiries;
create policy "inquiries_update_owner_or_admin" on public.inquiries
  for update using (user_id = auth.uid() or public.is_veloras_admin())
  with check (user_id = auth.uid() or public.is_veloras_admin());

drop policy if exists "inquiries_delete_admin" on public.inquiries;
create policy "inquiries_delete_admin" on public.inquiries
  for delete using (public.is_veloras_admin());

-- Receipts policies
drop policy if exists "receipts_select_client_or_admin" on public.receipts;
create policy "receipts_select_client_or_admin" on public.receipts
  for select using (
    public.is_veloras_admin()
    or (
      auth.uid() is not null
      and (
        client_uid = auth.uid()
        or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

drop policy if exists "receipts_admin_write" on public.receipts;
create policy "receipts_admin_write" on public.receipts
  for all using (public.is_veloras_admin()) with check (public.is_veloras_admin());

-- ============================================================================
-- Enable Realtime Publication (safe to re-run)
-- ============================================================================
do $$
declare
  tbl text;
begin
  foreach tbl in array array['listings', 'hidden_catalog', 'saved_properties', 'inquiries', 'receipts']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end
$$;

-- ============================================================================
-- Supabase Storage: Listing Media Bucket (Admin-Only Uploads, Public Read)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-media',
  'listing-media',
  true,
  52428800,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "listing_media_public_read" on storage.objects;
create policy "listing_media_public_read" on storage.objects
  for select using (bucket_id = 'listing-media');

drop policy if exists "listing_media_admin_insert" on storage.objects;
create policy "listing_media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'listing-media' and public.is_veloras_admin());

drop policy if exists "listing_media_admin_update" on storage.objects;
create policy "listing_media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'listing-media' and public.is_veloras_admin())
  with check (bucket_id = 'listing-media' and public.is_veloras_admin());

drop policy if exists "listing_media_admin_delete" on storage.objects;
create policy "listing_media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'listing-media' and public.is_veloras_admin());

-- ============================================================================
-- Private Luxury Brokerage Upgrade Tables
-- (NDA/POF Gate, Private Showings, Deal Room Documents, Sent Emails, Seller Valuations)
-- ============================================================================

-- 8. Off-Market NDA & Proof-of-Funds Verification ----------------------------
create table if not exists public.off_market_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'Private Client' check (char_length(full_name) <= 120),
  email text not null check (char_length(email) <= 160),
  nda_accepted boolean not null default false,
  nda_signed_at timestamptz,
  pof_url text not null default '' check (char_length(pof_url) <= 600),
  pof_file_name text not null default '' check (char_length(pof_file_name) <= 180),
  pof_status text not null default 'none' check (pof_status in ('none', 'submitted', 'verified')),
  advisor_note text not null default '' check (char_length(advisor_note) <= 500),
  updated_at timestamptz not null default now()
);

create or replace function public.enforce_off_market_access_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_veloras_admin() then
    if new.pof_status = 'verified' then
      new.pof_status := case when new.pof_url <> '' then 'submitted' else 'none' end;
    end if;
    if tg_op = 'UPDATE' then
      new.advisor_note := old.advisor_note;
    else
      new.advisor_note := '';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_off_market_access_write on public.off_market_access;
create trigger trg_enforce_off_market_access_write
  before insert or update on public.off_market_access
  for each row execute function public.enforce_off_market_access_write();

-- 9. Private Showings & Live Video Tour Appointments -------------------------
create table if not exists public.showings (
  id text primary key check (char_length(id) between 1 and 120),
  user_id uuid references auth.users (id) on delete set null,
  client_name text not null check (char_length(client_name) between 1 and 120),
  client_email text not null check (char_length(client_email) between 3 and 160),
  client_phone text not null default '' check (char_length(client_phone) <= 40),
  property_id text not null check (char_length(property_id) between 1 and 120),
  property_title text not null check (char_length(property_title) between 2 and 180),
  property_location text not null default '' check (char_length(property_location) <= 180),
  preferred_date text not null check (char_length(preferred_date) between 4 and 40),
  preferred_time text not null check (char_length(preferred_time) between 2 and 60),
  tour_type text not null default 'in_person' check (tour_type in ('in_person', 'video')),
  notes text not null default '' check (char_length(notes) <= 1500),
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'rescheduled', 'completed', 'cancelled')),
  assigned_advisor text not null default 'Sofia Delgado' check (char_length(assigned_advisor) <= 120),
  advisor_note text not null default '' check (char_length(advisor_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_showings_user on public.showings (user_id, created_at desc);
create index if not exists idx_showings_created_at on public.showings (created_at desc);

-- 10. Client Deal Room & Document Vault --------------------------------------
create table if not exists public.client_documents (
  id text primary key check (char_length(id) between 1 and 120),
  client_uid uuid references auth.users (id) on delete set null,
  client_email text not null check (char_length(client_email) between 3 and 160),
  client_name text not null default 'Private Client' check (char_length(client_name) <= 120),
  uploaded_by uuid references auth.users (id) on delete set null,
  uploaded_by_role text not null default 'admin' check (uploaded_by_role in ('admin', 'client')),
  category text not null default 'Contract & Agreement' check (char_length(category) <= 80),
  title text not null check (char_length(title) between 2 and 180),
  file_url text not null check (char_length(file_url) between 5 and 600),
  file_name text not null default '' check (char_length(file_name) <= 200),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_client_documents_client on public.client_documents (client_uid, created_at desc);
create index if not exists idx_client_documents_email on public.client_documents (lower(client_email));

-- 11. Persistent Admin Sent Email Log ----------------------------------------
create table if not exists public.sent_emails (
  id text primary key check (char_length(id) between 1 and 120),
  recipient_email text not null check (char_length(recipient_email) between 3 and 160),
  recipient_name text not null default '' check (char_length(recipient_name) <= 120),
  property_title text not null default '' check (char_length(property_title) <= 180),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) <= 6000),
  template text not null default 'private_advisory' check (char_length(template) <= 40),
  include_cta boolean not null default true,
  cta_label text not null default '' check (char_length(cta_label) <= 120),
  sender_email text not null default '' check (char_length(sender_email) <= 160),
  sent_at timestamptz not null default now()
);

create index if not exists idx_sent_emails_sent_at on public.sent_emails (sent_at desc);

-- 12. Confidential Seller Valuation Requests ---------------------------------
create table if not exists public.seller_valuations (
  id text primary key check (char_length(id) between 1 and 120),
  user_id uuid references auth.users (id) on delete set null,
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 160),
  phone text not null default '' check (char_length(phone) <= 40),
  property_address text not null check (char_length(property_address) between 3 and 220),
  market_currency text not null default 'USD' check (market_currency in ('USD', 'GBP', 'CAD')),
  estimated_value text not null default '' check (char_length(estimated_value) <= 80),
  beds text not null default '' check (char_length(beds) <= 40),
  baths text not null default '' check (char_length(baths) <= 40),
  sqft text not null default '' check (char_length(sqft) <= 40),
  timeline text not null default '3-6 Months' check (char_length(timeline) <= 60),
  discreet_off_market boolean not null default true,
  notes text not null default '' check (char_length(notes) <= 2000),
  status text not null default 'new' check (status in ('new', 'reviewing', 'valuation_sent', 'listed')),
  advisor_note text not null default '' check (char_length(advisor_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_seller_valuations_created_at on public.seller_valuations (created_at desc);

-- Enable RLS on all upgrade tables
alter table public.off_market_access enable row level security;
alter table public.showings enable row level security;
alter table public.client_documents enable row level security;
alter table public.sent_emails enable row level security;
alter table public.seller_valuations enable row level security;

-- Off-Market Access policies
drop policy if exists "off_market_access_select_own_or_admin" on public.off_market_access;
create policy "off_market_access_select_own_or_admin" on public.off_market_access
  for select using (user_id = auth.uid() or public.is_veloras_admin());

drop policy if exists "off_market_access_insert_own_or_admin" on public.off_market_access;
create policy "off_market_access_insert_own_or_admin" on public.off_market_access
  for insert with check (user_id = auth.uid() or public.is_veloras_admin());

drop policy if exists "off_market_access_update_own_or_admin" on public.off_market_access;
create policy "off_market_access_update_own_or_admin" on public.off_market_access
  for update using (user_id = auth.uid() or public.is_veloras_admin())
  with check (user_id = auth.uid() or public.is_veloras_admin());

-- Showings policies
drop policy if exists "showings_select_owner_or_admin" on public.showings;
create policy "showings_select_owner_or_admin" on public.showings
  for select using (
    public.is_veloras_admin()
    or (
      auth.uid() is not null
      and (
        user_id = auth.uid()
        or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

drop policy if exists "showings_insert_public_or_auth" on public.showings;
create policy "showings_insert_public_or_auth" on public.showings
  for insert with check (
    status = 'requested'
    and advisor_note = ''
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists "showings_admin_update" on public.showings;
create policy "showings_admin_update" on public.showings
  for update using (public.is_veloras_admin()) with check (public.is_veloras_admin());

drop policy if exists "showings_admin_delete" on public.showings;
create policy "showings_admin_delete" on public.showings
  for delete using (public.is_veloras_admin());

-- Client Documents (Deal Room) policies
drop policy if exists "client_documents_select_owner_or_admin" on public.client_documents;
create policy "client_documents_select_owner_or_admin" on public.client_documents
  for select using (
    public.is_veloras_admin()
    or (
      auth.uid() is not null
      and (
        client_uid = auth.uid()
        or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

drop policy if exists "client_documents_insert_owner_or_admin" on public.client_documents;
create policy "client_documents_insert_owner_or_admin" on public.client_documents
  for insert with check (
    public.is_veloras_admin()
    or (
      auth.uid() is not null
      and client_uid = auth.uid()
      and uploaded_by = auth.uid()
      and uploaded_by_role = 'client'
    )
  );

drop policy if exists "client_documents_delete_owner_or_admin" on public.client_documents;
create policy "client_documents_delete_owner_or_admin" on public.client_documents
  for delete using (
    public.is_veloras_admin()
    or (auth.uid() is not null and uploaded_by = auth.uid())
  );

-- Sent Emails policies (Admin only)
drop policy if exists "sent_emails_admin_all" on public.sent_emails;
create policy "sent_emails_admin_all" on public.sent_emails
  for all using (public.is_veloras_admin()) with check (public.is_veloras_admin());

-- Seller Valuations policies
drop policy if exists "seller_valuations_insert_public" on public.seller_valuations;
create policy "seller_valuations_insert_public" on public.seller_valuations
  for insert with check (
    status = 'new'
    and advisor_note = ''
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists "seller_valuations_select_owner_or_admin" on public.seller_valuations;
create policy "seller_valuations_select_owner_or_admin" on public.seller_valuations
  for select using (
    public.is_veloras_admin()
    or (auth.uid() is not null and user_id = auth.uid())
  );

drop policy if exists "seller_valuations_admin_update" on public.seller_valuations;
create policy "seller_valuations_admin_update" on public.seller_valuations
  for update using (public.is_veloras_admin()) with check (public.is_veloras_admin());

drop policy if exists "seller_valuations_admin_delete" on public.seller_valuations;
create policy "seller_valuations_admin_delete" on public.seller_valuations
  for delete using (public.is_veloras_admin());

-- Add new tables to Realtime publication (safe to re-run)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'off_market_access',
    'showings',
    'client_documents',
    'sent_emails',
    'seller_valuations'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end
$$;

-- Private Storage Bucket: client-documents (Signed URLs only, Owner + Admin RLS)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'client-documents',
  'client-documents',
  false,
  15728640,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "client_docs_select_owner_or_admin" on storage.objects;
create policy "client_docs_select_owner_or_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'client-documents'
    and (
      public.is_veloras_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "client_docs_insert_owner_or_admin" on storage.objects;
create policy "client_docs_insert_owner_or_admin" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'client-documents'
    and (
      public.is_veloras_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "client_docs_delete_owner_or_admin" on storage.objects;
create policy "client_docs_delete_owner_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'client-documents'
    and (
      public.is_veloras_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- ============================================================================
-- 13. Confidential Offers & Executed Letters of Intent (LOI)
-- ============================================================================
create table if not exists public.offers (
  id text primary key check (char_length(id) between 1 and 120),
  reference_number text not null unique check (char_length(reference_number) between 3 and 60),
  user_id uuid references auth.users (id) on delete set null,
  buyer_name text not null check (char_length(buyer_name) between 1 and 140),
  buyer_email text not null check (char_length(buyer_email) between 3 and 160),
  buyer_phone text not null default '' check (char_length(buyer_phone) <= 40),
  buyer_entity text not null default '' check (char_length(buyer_entity) <= 160),
  property_id text not null check (char_length(property_id) between 1 and 120),
  property_title text not null check (char_length(property_title) between 2 and 180),
  property_location text not null default '' check (char_length(property_location) <= 180),
  asking_price text not null default '' check (char_length(asking_price) <= 40),
  currency text not null default 'USD' check (currency in ('USD', 'GBP', 'CAD')),
  offer_amount numeric(14, 2) not null check (offer_amount > 0 and offer_amount <= 1000000000),
  earnest_deposit numeric(14, 2) not null default 0 check (earnest_deposit >= 0 and earnest_deposit <= 1000000000),
  financing_type text not null default 'All-Cash Acquisition' check (char_length(financing_type) <= 80),
  closing_timeline text not null default '30 Days' check (char_length(closing_timeline) <= 60),
  contingencies text not null default '' check (char_length(contingencies) <= 500),
  pof_url text not null default '' check (char_length(pof_url) <= 600),
  pof_file_name text not null default '' check (char_length(pof_file_name) <= 200),
  signature_mode text not null default 'drawn' check (signature_mode in ('drawn', 'typed')),
  signature_data text not null default '' check (char_length(signature_data) <= 250000),
  signed_at timestamptz not null default now(),
  notes text not null default '' check (char_length(notes) <= 2000),
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'countered', 'accepted', 'declined', 'withdrawn')),
  closing_stage text not null default 'loi_executed' check (closing_stage in ('loi_executed', 'pof_verified', 'inspection_title', 'psa_signed', 'escrow_funded', 'closed')),
  advisor_note text not null default '' check (char_length(advisor_note) <= 1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idempotent upgrade for existing public.offers tables
alter table public.offers
  add column if not exists closing_stage text not null default 'loi_executed'
  check (closing_stage in ('loi_executed', 'pof_verified', 'inspection_title', 'psa_signed', 'escrow_funded', 'closed'));

create index if not exists idx_offers_user on public.offers (user_id, created_at desc);
create index if not exists idx_offers_email on public.offers (lower(buyer_email));
create index if not exists idx_offers_created_at on public.offers (created_at desc);

alter table public.offers enable row level security;

drop policy if exists "offers_select_owner_or_admin" on public.offers;
create policy "offers_select_owner_or_admin" on public.offers
  for select using (
    public.is_veloras_admin()
    or (
      auth.uid() is not null
      and (
        user_id = auth.uid()
        or lower(buyer_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

drop policy if exists "offers_insert_public_or_auth" on public.offers;
create policy "offers_insert_public_or_auth" on public.offers
  for insert with check (
    status = 'submitted'
    and advisor_note = ''
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists "offers_admin_update" on public.offers;
create policy "offers_admin_update" on public.offers
  for update using (public.is_veloras_admin()) with check (public.is_veloras_admin());

drop policy if exists "offers_admin_delete" on public.offers;
create policy "offers_admin_delete" on public.offers
  for delete using (public.is_veloras_admin());

-- ============================================================================
-- 14. Site Settings (Live Mandates Only / Portfolio Mode Toggle)
-- ============================================================================
create table if not exists public.site_settings (
  key text primary key check (char_length(key) between 1 and 80),
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read" on public.site_settings
  for select using (true);

drop policy if exists "site_settings_admin_write" on public.site_settings;
create policy "site_settings_admin_write" on public.site_settings
  for all using (public.is_veloras_admin()) with check (public.is_veloras_admin());

-- ============================================================================
-- 15. Saved Search Alerts & Buyer Acquisition Briefs
-- ============================================================================
create table if not exists public.saved_searches (
  id text primary key check (char_length(id) between 1 and 120),
  user_id uuid not null references auth.users (id) on delete cascade,
  client_name text not null default 'Private Client' check (char_length(client_name) <= 140),
  client_email text not null check (char_length(client_email) between 3 and 160),
  label text not null check (char_length(label) between 2 and 160),
  regions text not null default '' check (char_length(regions) <= 240),
  min_budget text not null default '' check (char_length(min_budget) <= 60),
  max_budget text not null default '' check (char_length(max_budget) <= 60),
  currency text not null default 'USD' check (currency in ('USD', 'GBP', 'EUR', 'CAD')),
  min_beds integer not null default 0 check (min_beds >= 0 and min_beds <= 30),
  property_status text not null default 'For Sale' check (property_status in ('For Sale', 'For Rent', 'Both')),
  off_market_priority boolean not null default true,
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_searches_user on public.saved_searches (user_id, created_at desc);
create index if not exists idx_saved_searches_created on public.saved_searches (created_at desc);

alter table public.saved_searches enable row level security;

drop policy if exists "saved_searches_select_owner_or_admin" on public.saved_searches;
create policy "saved_searches_select_owner_or_admin" on public.saved_searches
  for select using (
    public.is_veloras_admin()
    or user_id = auth.uid()
  );

drop policy if exists "saved_searches_insert_owner" on public.saved_searches;
create policy "saved_searches_insert_owner" on public.saved_searches
  for insert with check (
    auth.uid() is not null
    and user_id = auth.uid()
  );

drop policy if exists "saved_searches_delete_owner_or_admin" on public.saved_searches;
create policy "saved_searches_delete_owner_or_admin" on public.saved_searches
  for delete using (
    public.is_veloras_admin()
    or user_id = auth.uid()
  );

-- ============================================================================
-- 16. Client Portal Inbox & Direct Advisory Messages
-- ============================================================================
create table if not exists public.portal_messages (
  id text primary key check (char_length(id) between 1 and 120),
  client_uid uuid references auth.users (id) on delete set null,
  client_email text not null check (char_length(client_email) between 3 and 160),
  client_name text not null default 'Private Client' check (char_length(client_name) <= 140),
  sender_role text not null check (sender_role in ('admin', 'client')),
  sender_name text not null default 'Aurelian Advisory' check (char_length(sender_name) <= 140),
  sender_email text not null default '' check (char_length(sender_email) <= 160),
  subject text not null default '' check (char_length(subject) <= 200),
  body text not null check (char_length(body) between 1 and 6000),
  property_title text not null default '' check (char_length(property_title) <= 180),
  linked_doc_id text not null default '' check (char_length(linked_doc_id) <= 120),
  read_by_client boolean not null default false,
  read_by_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_portal_messages_client_email on public.portal_messages (lower(client_email), created_at desc);
create index if not exists idx_portal_messages_client_uid on public.portal_messages (client_uid, created_at desc);
create index if not exists idx_portal_messages_created on public.portal_messages (created_at desc);

alter table public.portal_messages enable row level security;

drop policy if exists "portal_messages_select_owner_or_admin" on public.portal_messages;
create policy "portal_messages_select_owner_or_admin" on public.portal_messages
  for select using (
    public.is_veloras_admin()
    or (auth.uid() is not null and (
      client_uid = auth.uid()
      or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    ))
  );

drop policy if exists "portal_messages_insert_admin" on public.portal_messages;
create policy "portal_messages_insert_admin" on public.portal_messages
  for insert with check (public.is_veloras_admin());

drop policy if exists "portal_messages_insert_client" on public.portal_messages;
create policy "portal_messages_insert_client" on public.portal_messages
  for insert with check (
    auth.uid() is not null
    and sender_role = 'client'
    and (
      client_uid = auth.uid()
      or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

drop policy if exists "portal_messages_update_admin" on public.portal_messages;
create policy "portal_messages_update_admin" on public.portal_messages
  for update using (public.is_veloras_admin()) with check (public.is_veloras_admin());

drop policy if exists "portal_messages_update_client_read" on public.portal_messages;
create policy "portal_messages_update_client_read" on public.portal_messages
  for update using (
    auth.uid() is not null
    and (
      client_uid = auth.uid()
      or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  ) with check (
    auth.uid() is not null
    and read_by_client = true
  );

drop policy if exists "portal_messages_delete_admin" on public.portal_messages;
create policy "portal_messages_delete_admin" on public.portal_messages
  for delete using (public.is_veloras_admin());

-- ============================================================================
-- 17. Dispatched POA & Legal Documents (E-Signature Execution Ledger)
-- ============================================================================
create table if not exists public.legal_documents (
  id text primary key check (char_length(id) between 1 and 120),
  doc_number text not null check (char_length(doc_number) between 2 and 80),
  type_id text not null check (char_length(type_id) between 2 and 60),
  title text not null check (char_length(title) between 2 and 200),
  subtitle text not null default '' check (char_length(subtitle) <= 240),
  client_uid uuid references auth.users (id) on delete set null,
  client_email text not null check (char_length(client_email) between 3 and 160),
  principal_name text not null check (char_length(principal_name) between 2 and 160),
  agent_or_counterparty text not null default '' check (char_length(agent_or_counterparty) <= 180),
  property_reference text not null default '' check (char_length(property_reference) <= 220),
  jurisdiction text not null default '' check (char_length(jurisdiction) <= 180),
  effective_date text not null default '' check (char_length(effective_date) <= 40),
  expiration_date text not null default '' check (char_length(expiration_date) <= 40),
  monetary_terms text not null default '' check (char_length(monetary_terms) <= 200),
  body text not null check (char_length(body) between 10 and 24000),
  include_witness_block boolean not null default true,
  include_notary_block boolean not null default true,
  status text not null default 'sent' check (status in ('sent', 'signed', 'void')),
  signature_mode text not null default '' check (signature_mode in ('', 'drawn', 'typed')),
  signature_data text not null default '' check (char_length(signature_data) <= 200000),
  signer_name text not null default '' check (char_length(signer_name) <= 160),
  signed_at timestamptz,
  sent_by_email text not null default '' check (char_length(sent_by_email) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_legal_documents_client_email on public.legal_documents (lower(client_email), created_at desc);
create index if not exists idx_legal_documents_client_uid on public.legal_documents (client_uid, created_at desc);
create index if not exists idx_legal_documents_status on public.legal_documents (status, created_at desc);

alter table public.legal_documents enable row level security;

drop policy if exists "legal_documents_select_owner_or_admin" on public.legal_documents;
create policy "legal_documents_select_owner_or_admin" on public.legal_documents
  for select using (
    public.is_veloras_admin()
    or (auth.uid() is not null and (
      client_uid = auth.uid()
      or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    ))
  );

drop policy if exists "legal_documents_insert_admin" on public.legal_documents;
create policy "legal_documents_insert_admin" on public.legal_documents
  for insert with check (public.is_veloras_admin());

drop policy if exists "legal_documents_update_admin" on public.legal_documents;
create policy "legal_documents_update_admin" on public.legal_documents
  for update using (public.is_veloras_admin()) with check (public.is_veloras_admin());

drop policy if exists "legal_documents_client_sign" on public.legal_documents;
create policy "legal_documents_client_sign" on public.legal_documents
  for update using (
    auth.uid() is not null
    and status = 'sent'
    and (
      client_uid = auth.uid()
      or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  ) with check (
    auth.uid() is not null
    and status = 'signed'
    and signature_mode in ('drawn', 'typed')
    and char_length(signature_data) > 0
    and char_length(signer_name) >= 2
  );

drop policy if exists "legal_documents_delete_admin" on public.legal_documents;
create policy "legal_documents_delete_admin" on public.legal_documents
  for delete using (public.is_veloras_admin());

-- Enable Realtime on offers, site_settings, saved_searches, portal_messages, and legal_documents
do $$
declare
  tbl text;
begin
  foreach tbl in array array['offers', 'site_settings', 'saved_searches', 'portal_messages', 'legal_documents']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end
$$;

-- ============================================================================
-- 18. User Profile Avatars (Column Upgrade + Owner-Scoped Storage Bucket)
-- ============================================================================
alter table public.profiles
  add column if not exists avatar_url text not null default ''
  check (char_length(avatar_url) <= 200000);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatars_owner_insert" on storage.objects;
create policy "avatars_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_owner_update" on storage.objects;
create policy "avatars_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_owner_delete" on storage.objects;
create policy "avatars_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- 19. Third-Party / Law Firm / Mortgage Lender Letterhead Metadata on Legal Docs
-- ============================================================================
alter table public.legal_documents
  add column if not exists letterhead_mode text not null default 'neutral'
  check (letterhead_mode in ('brokerage', 'legal_counsel', 'third_party', 'neutral'));

alter table public.legal_documents
  add column if not exists issuer_name text not null default ''
  check (char_length(issuer_name) <= 180);

alter table public.legal_documents
  add column if not exists issuer_subtitle text not null default ''
  check (char_length(issuer_subtitle) <= 220);

alter table public.legal_documents
  add column if not exists issuer_license text not null default ''
  check (char_length(issuer_license) <= 160);

alter table public.legal_documents
  add column if not exists issuer_logo_url text not null default ''
  check (char_length(issuer_logo_url) <= 120000);

