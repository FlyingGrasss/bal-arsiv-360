-- Baseline of the table that already existed in production.
create table "album_memories" (
  "id" uuid not null default gen_random_uuid(),
  "name" text not null check (char_length("name") between 2 and 80),
  "graduation_year" integer check ("graduation_year" is null or "graduation_year" between 1950 and 2100),
  "message" text not null check (char_length("message") between 10 and 1800),
  "image_path" text,
  "photo_id" text,
  "photo_place" text check (char_length("photo_place") <= 120),
  "photo_date" text check (char_length("photo_date") <= 60),
  "photo_details" text check (char_length("photo_details") <= 500),
  "status" text not null default 'pending' check ("status" in ('pending', 'approved', 'rejected')),
  "created_at" timestamptz(6) not null default now(),
  "approved_at" timestamptz(6),
  constraint "album_memories_pkey" primary key ("id"),
  constraint "album_memories_image_required" check ("photo_id" is not null or "image_path" is not null)
);

create index "album_memories_status_created_idx" on "album_memories" ("status", "created_at" desc);

-- No policies on purpose: only the server reads or writes this table.
alter table "album_memories" enable row level security;
