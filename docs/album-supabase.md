# BAL Anı Albümü — Supabase Kurulumu

## 1. Veritabanı ve depo

- Tablo: `pnpm prisma migrate deploy` (`DIRECT_URL` kullanır).
- Fotoğraf deposu: `supabase/album.sql` dosyasını bir kez çalıştırın; `album` bucket'ını oluşturur.
- Şema değişikliği: `prisma/schema.prisma` dosyasını düzenleyip `prisma/migrations/` altına yeni migration ekleyin.

Site veritabanına Prisma ile bağlanır. Supabase istemcisi yalnızca fotoğraf dosyaları için kullanılır.

## 2. Ortam değişkenleri

`.env.local` ve Vercel ortamına ekleyin:

```bash
DATABASE_URL=<transaction pooler, port 6543>
DIRECT_URL=<session pooler, port 5432>
NEXT_PUBLIC_SUPABASE_URL=https://<proje>.supabase.co
SUPABASE_SECRET_KEY=sb_secret_<...>
ALBUM_ADMIN_KEY=<uzun-rastgele-bir-anahtar>
```

- `SUPABASE_SECRET_KEY` **yalnızca sunucuda** kullanılır; istemciye göndermeyin.
- `ALBUM_ADMIN_KEY`, `/album/admin` ekranındaki moderasyon anahtarıdır. En az 32 karakterlik
  rastgele bir değer üretin.

## 3. Sayfalar

| Yol | Amaç |
|---|---|
| `/album` | Sayfa çevrilen albüm; arşiv fotoğrafları + onaylı anılar |
| `/album/yeni` | Anı + fotoğraf gönderme formu |
| `/album/admin` | Moderasyon; anahtar ile açılır |

## 4. Akış

1. Kullanıcı `/album` üzerinde bir sayfa seçer ve “Bu fotoğrafa anı ekle” der; veya `/album/yeni` üzerinden kendi fotoğrafını yükler. Ad, mezuniyet yılı ve anıyı gönderir.
2. Kendi fotoğrafını yüklerse tarayıcıda en fazla 1600 px / JPEG olarak küçültülür; mevcut arşiv fotoğrafı seçildiyse `photo_id` kaydedilir. Kendi fotoğrafı için yer, tarih ve diğer ayrıntıları da yazabilir (isteğe bağlı: `photo_place`, `photo_date`, `photo_details`).
3. Sunucu yeni dosyayı `album/memories/<uuid>.jpg` yoluna yükler; kayıt `photo_id` veya `image_path` ile `pending` açılır.
4. Yönetici `/album/admin` ekranında kaydı onaylar, reddeder veya siler.
5. Yalnızca `approved` kayıtlar `/album` sayfasında görünür.

## 5. Güvenlik notları

- Public bucket'ta yalnızca görsel okuma vardır; yükleme service role ile sunucudan yapılır.
- Formda gizli honeypot alanı ve uzunluk sınırları vardır; yine de public form için
  Cloudflare Turnstile veya benzeri bir bot koruması eklenmesi önerilir.
- Yüklenen görseller moderasyon öncesi public URL ile erişilebilir. İstenirse bucket'ı
  private yapıp onaylı kayıtlar için imzalı URL üretilebilir.
- Kişisel veri içeren gönderiler için aydınlatma metni ve silme talebi süreci ayrıca
  hazırlanmalıdır.
