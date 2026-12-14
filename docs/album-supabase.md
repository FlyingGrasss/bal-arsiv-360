# BAL Anı Albümü — Supabase Kurulumu

## 1. Şemayı oluştur

Supabase panelinde **SQL Editor** açıp `supabase/album.sql` dosyasını çalıştırın.
Bu işlem:

- `public.album_memories` tablosunu oluşturur,
- RLS'i açar (yalnızca service role erişir),
- `album` adında public okunabilir bir Storage bucket'ı oluşturur.

## 2. Ortam değişkenleri

`.env.local` ve Vercel ortamına ekleyin:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<proje>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
ALBUM_ADMIN_KEY=<uzun-rastgele-bir-anahtar>
```

- `SUPABASE_SERVICE_ROLE_KEY` **yalnızca sunucuda** kullanılır; istemciye göndermeyin.
- `ALBUM_ADMIN_KEY`, `/album/admin` ekranındaki moderasyon anahtarıdır. En az 32 karakterlik
  rastgele bir değer üretin.

## 3. Sayfalar

| Yol | Amaç |
|---|---|
| `/album` | Onaylanmış anılar |
| `/album/yeni` | Anı + fotoğraf gönderme formu |
| `/album/admin` | Moderasyon; anahtar ile açılır |

## 4. Akış

1. Kullanıcı `/album/yeni` üzerinden ad, mezuniyet yılı, anı ve isteğe bağlı fotoğraf gönderir.
2. Fotoğraf tarayıcıda en fazla 1600 px / JPEG olarak küçültülür.
3. Sunucu dosyayı `album/memories/<uuid>.jpg` yoluna yükler ve kaydı `pending` olarak açar.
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
