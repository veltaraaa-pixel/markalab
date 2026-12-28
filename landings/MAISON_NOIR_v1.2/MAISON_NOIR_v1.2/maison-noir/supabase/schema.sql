-- =========================================================
-- Maison Noir · esquema de base de datos (Supabase / Postgres)
-- Ejecuta este archivo completo en Supabase > SQL Editor.
-- =========================================================
create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto   with schema extensions;  -- gen_random_bytes (token de la cita)

-- Servicios ------------------------------------------------
create table if not exists services (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  description text not null default '',
  duration_min int  not null check (duration_min between 10 and 480),
  price_mxn   numeric(10,2) not null default 0,
  image_id    text,                       -- id de foto de Unsplash o URL
  keywords    text[] not null default '{}',
  sort        int not null default 0,
  active      boolean not null default true
);

-- Profesionales --------------------------------------------
create table if not exists staff (
  id        uuid primary key default gen_random_uuid(),
  name      text not null,
  specialty text not null default '',
  image_id  text,
  email     text,                         -- si se llena, también se le invita al evento de Google
  sort      int not null default 0,
  active    boolean not null default true
);

-- Horario del negocio (0 = domingo … 6 = sábado) ------------
create table if not exists business_hours (
  weekday   int primary key check (weekday between 0 and 6),
  open_time time,                         -- null = cerrado
  close_time time
);

-- Días cerrados o vacaciones --------------------------------
create table if not exists closures (
  id    uuid primary key default gen_random_uuid(),
  day   date not null unique,
  note  text
);

-- Clientes ---------------------------------------------------
create table if not exists clients (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text not null unique,        -- 10 dígitos, normalizado
  email      text,
  notes      text not null default '',
  created_at timestamptz not null default now()
);

-- Citas ------------------------------------------------------
do $$ begin
  create type booking_status as enum ('pending','confirmed','completed','no_show','cancelled');
exception when duplicate_object then null; end $$;

create table if not exists bookings (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references clients(id) on delete restrict,
  service_id      uuid not null references services(id),
  staff_id        uuid not null references staff(id),
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  status          booking_status not null default 'confirmed',
  source          text not null default 'web',   -- web | chat | admin | whatsapp | walk_in
  price_mxn       numeric(10,2) not null default 0,
  notes           text not null default '',
  manage_token    text not null default encode(extensions.gen_random_bytes(18),'hex'),
  google_event_id text,
  reminder_sent_at timestamptz,
  created_at      timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Nunca dos citas activas del mismo profesional que se encimen
  constraint no_overlap exclude using gist (
    staff_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending','confirmed'))
);
create index if not exists bookings_starts_idx on bookings (starts_at);
create index if not exists bookings_client_idx on bookings (client_id);

-- Integraciones (token de Google del admin) ------------------
create table if not exists integrations (
  provider      text primary key,          -- 'google'
  account_email text,
  refresh_token text not null,
  calendar_id   text not null default 'primary',
  updated_at    timestamptz not null default now()
);

-- Administradores --------------------------------------------
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- Seguridad (RLS) --------------------------------------------
-- El público solo lee servicios, equipo y horario. Las reservas se crean
-- desde el servidor con la service role, que valida todo antes de insertar.
alter table services       enable row level security;
alter table staff          enable row level security;
alter table business_hours enable row level security;
alter table closures       enable row level security;
alter table clients        enable row level security;
alter table bookings       enable row level security;
alter table integrations   enable row level security;
alter table admins         enable row level security;

drop policy if exists "public read services" on services;
create policy "public read services" on services for select using (active or is_admin());
drop policy if exists "public read staff" on staff;
create policy "public read staff" on staff for select using (active or is_admin());
drop policy if exists "public read hours" on business_hours;
create policy "public read hours" on business_hours for select using (true);
drop policy if exists "public read closures" on closures;
create policy "public read closures" on closures for select using (true);

drop policy if exists "admin all services" on services;
create policy "admin all services" on services for all using (is_admin()) with check (is_admin());
drop policy if exists "admin all staff" on staff;
create policy "admin all staff" on staff for all using (is_admin()) with check (is_admin());
drop policy if exists "admin all hours" on business_hours;
create policy "admin all hours" on business_hours for all using (is_admin()) with check (is_admin());
drop policy if exists "admin all closures" on closures;
create policy "admin all closures" on closures for all using (is_admin()) with check (is_admin());
drop policy if exists "admin all clients" on clients;
create policy "admin all clients" on clients for all using (is_admin()) with check (is_admin());
drop policy if exists "admin all bookings" on bookings;
create policy "admin all bookings" on bookings for all using (is_admin()) with check (is_admin());
drop policy if exists "admin read self" on admins;
create policy "admin read self" on admins for select using (user_id = auth.uid());
-- integrations: sin políticas → solo la service role (servidor) puede leer el token.
