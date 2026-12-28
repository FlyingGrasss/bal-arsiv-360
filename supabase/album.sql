-- BAL Anı Albümü — Supabase şeması
-- Supabase SQL Editor'da çalıştırın.

create extension if not exists pgcrypto;

create table if not exists public.album_memories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  graduation_year integer check (
    graduation_year is null or graduation_year between 1950 and 2100
  ),
  message text not null check (char_length(message) between 10 and 1800),
  image_path text,
  photo_id text,
  photo_place text check (char_length(photo_place) <= 120),
  photo_date text check (char_length(photo_date) <= 60),
  photo_details text check (char_length(photo_details) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  constraint album_memories_image_required check (photo_id is not null or image_path is not null)
);

create index if not exists album_memories_status_created_idx
  on public.album_memories (status, created_at desc);

-- Yalnızca service role erişir. Public API approved kayıtları kendi route'unda döndürür.
alter table public.album_memories enable row level security;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.album_memories to service_role;

-- Public okunabilir bucket; yükleme yalnızca sunucudaki service role ile yapılır.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'album',
  'album',
  true,
  4194304,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
