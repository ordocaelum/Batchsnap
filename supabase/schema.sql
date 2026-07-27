-- ═══════════════════════════════════════════════════════════════════════════
-- BATCHSNAP — SUPABASE DATABASE ARCHITECTURE
-- Run this file once against your Supabase project (SQL Editor or CLI).
-- ═══════════════════════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────────────────────
-- 1. POUR LOGS — the immutable, dispatched municipal record
-- ───────────────────────────────────────────────────────────────────────────

create table public.pour_logs (
    id uuid default gen_random_uuid() primary key,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    contractor_id uuid references auth.users(id) on delete cascade not null,
    mix_code text not null,
    water_added integer default 0 not null,
    gps_coordinates point not null,
    weather_snapshot jsonb not null default '{}'::jsonb,
    ticket_photo_url text not null,
    inspector_email text not null,
    is_dispatched boolean default false not null
);

alter table public.pour_logs enable row level security;

create policy "Contractors can manage their own pour logs"
    on public.pour_logs for all using (auth.uid() = contractor_id);

create index pour_logs_contractor_id_idx on public.pour_logs (contractor_id);
create index pour_logs_created_at_idx on public.pour_logs (created_at desc);

-- ───────────────────────────────────────────────────────────────────────────
-- 2. POUR SESSIONS — the unique job-record URL created from the dashboard.
--    A session exists before any telemetry is captured; the pour_logs row is
--    only written at "Lock and Dispatch" time so the legal record is never
--    partially populated.
-- ───────────────────────────────────────────────────────────────────────────

create table public.pour_sessions (
    id uuid default gen_random_uuid() primary key,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    contractor_id uuid references auth.users(id) on delete cascade not null,
    inspector_email text not null,
    site_label text not null default 'Untitled Job Site',
    status text not null default 'awaiting_capture'
        check (status in ('awaiting_capture', 'dispatched')),
    pour_log_id uuid references public.pour_logs(id) on delete set null
);

alter table public.pour_sessions enable row level security;

create policy "Contractors can manage their own pour sessions"
    on public.pour_sessions for all using (auth.uid() = contractor_id);

create index pour_sessions_contractor_id_idx on public.pour_sessions (contractor_id);
create index pour_sessions_created_at_idx on public.pour_sessions (created_at desc);

-- ───────────────────────────────────────────────────────────────────────────
-- 3. CONTRACTOR PROFILES — project ledger credit balances (Stripe-funded)
-- ───────────────────────────────────────────────────────────────────────────

create table public.contractor_profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    credits integer not null default 0 check (credits >= 0)
);

alter table public.contractor_profiles enable row level security;

-- Read-only from the client; balances are mutated exclusively through the
-- security-definer functions below (invoked by the server with service role).
create policy "Contractors can view their own profile"
    on public.contractor_profiles for select using (auth.uid() = id);

-- Auto-provision a profile for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
    insert into public.contractor_profiles (id) values (new.id)
    on conflict (id) do nothing;
    return new;
end;
$$;

create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- Credit top-up (called by the Stripe webhook via service role only).
create or replace function public.add_credits(p_user uuid, p_amount integer)
returns void
language sql
security definer set search_path = public
as $$
    update public.contractor_profiles
    set credits = credits + p_amount
    where id = p_user;
$$;

revoke execute on function public.add_credits(uuid, integer) from public, anon, authenticated;

-- Atomic single-credit burn at dispatch time; returns false if balance is 0.
create or replace function public.consume_credit(p_user uuid)
returns boolean
language plpgsql
security definer set search_path = public
as $$
begin
    update public.contractor_profiles
    set credits = credits - 1
    where id = p_user and credits > 0;
    return found;
end;
$$;

revoke execute on function public.consume_credit(uuid) from public, anon, authenticated;

-- ───────────────────────────────────────────────────────────────────────────
-- 4. STORAGE — public bucket for raw plant ticket scans
-- ───────────────────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public)
values ('ticket-scans', 'ticket-scans', true)
on conflict (id) do nothing;

create policy "Contractors can upload ticket scans to their own folder"
    on storage.objects for insert to authenticated
    with check (
        bucket_id = 'ticket-scans'
        and (storage.foldername(name))[1] = auth.uid()::text
    );

create policy "Ticket scans are publicly readable"
    on storage.objects for select
    using (bucket_id = 'ticket-scans');
