-- BAL Anı Albümü fotoğraf deposu. Tablolar Prisma ile kurulur (prisma/migrations).
-- Public okunabilir bucket; yükleme yalnızca sunucudan yapılır.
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
