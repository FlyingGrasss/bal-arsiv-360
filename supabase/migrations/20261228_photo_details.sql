-- Yüklenen fotoğrafın yeri, tarihi ve diğer ayrıntıları. Tekrar çalıştırılabilir.
alter table public.album_memories
  add column if not exists photo_place text check (char_length(photo_place) <= 120),
  add column if not exists photo_date text check (char_length(photo_date) <= 60),
  add column if not exists photo_details text check (char_length(photo_details) <= 500);

notify pgrst, 'reload schema';
