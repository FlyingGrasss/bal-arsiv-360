# BAL Arşiv 360

Bornova Anadolu Lisesi için 360° kampüs turu ve 90 fotoğraflık arşiv kataloğu.

## Rotalar

- **`/` — 360° tur.** `balsanalgezi.com` turunun bu depoya taşınmış hâli: 44 konum,
  kademeli panorama yükleme, ok gezinmesi, TR/EN arayüz. Sağ üstteki **Arşiv**
  düğmesi, o konuma atanmış eski fotoğrafları normal bir galeri penceresinde açar.
- **VR modu.** Turda sağ üstteki mor **VR** düğmesi. WebXR destekli gözlüklerde
  (Quest, Pico vb.) `immersive-vr` oturumu açar; kumanda ışını + tetik ile oklar
  seçilir. Telefonda Cardboard tipi gözlük modu açar: çift göz (stereo) görüntü,
  jiroskopla bakış, tam ekran + yatay kilit. Bir oka ~1,4 sn bakınca halka dolar
  ve o konuma geçilir; ekrana dokunmak (gözlüğün düğmesi) hemen seçer.
  Masaüstünde denemek için `/?vr=1` (fareyle sürüklenebilir). Kod:
  `components/tour/VrMode.tsx`, `lib/vr.ts`. Not: WebXR ve iOS hareket izni
  HTTPS ister; telefonda yerel test için HTTPS tünel gerekir.
- **Rehberli tur.** Alttaki **Rehberli tur** düğmesi 14 durakta kampüsü kendiliğinden
  gezdirir ve TR/EN/DE/FR anlatır. Ses kaydı ekleme: `docs/rehberli-tur.md`.
- **`/etiketle` — etiketleme atölyesi.** 90 arşiv fotoğrafını tur konumlarına atar.
  `Space` atar ve ilerler, `S` atlar, `←/→` gezinir. Geliştirmede atamalar
  `content/photo-locations.json` dosyasına yazılır; JSON dışa/içe aktarılabilir.

Kullanıcı isteğiyle kaldırılan rotalar: `/arsiv`, `/lab`, `/noktalama`.

## Arşiv kataloğu

- `resimler/` — 90 kaynak görsel (ve bir PDF). Gitignore'da; yayınlanmaz.
- `public/archive-all/f001–f090/` — `display.webp`, `preview.webp`, `thumb.webp`.
- `content/archive-catalog.json` — 90 kayıt: başlık, kaynak dosya, boyut, yol.
- `content/photo-locations.json` — atamalar: `{ "f001": 17, "f002": "skipped" }`.
  Sayı, `lib/tour-data.ts` içindeki 44 konumun 0 tabanlı indeksidir.

Kataloğu yeniden üretmek için:

```bash
pnpm catalog:build
```

ID'ler sıralı üretilir. Kaynak listeye dosya eklemek ID'leri kaydırabilir ve
atamaları yanlış fotoğraflara bağlayabilir; etiketlemeden sonra listeyi
değiştirmeyin veya atamaları dışa aktarıp kontrol edin.

## Etiketleme ve galeri

`pnpm dev` çalışırken `/etiketle` sayfasını açın. Bir tur konumu seçin; her
fotoğraf için `Space` ile atayın. Geliştirme API'si
`content/photo-locations.json` dosyasını günceller. Yayındaki sürümde API
kapalıdır; atamalar tarayıcıda tutulur ve **JSON indir** ile alınır. Dosyayı
`content/photo-locations.json` olarak kaydedip commit edin.

Turda sağ üstteki **Arşiv** düğmesi yalnızca seçili konuma atanmış fotoğrafları
gösterir; atanmamış ve `skipped` fotoğraflar bu galeride görünmez.

## Çalıştırma

```bash
pnpm install
pnpm dev
```

Tur: `http://localhost:3000` · Etiketleme: `http://localhost:3000/etiketle`

## Kontroller

```bash
pnpm typecheck
pnpm lint
pnpm build
```

## Yapı

```text
app/(tour)/              tur rotası ve metadata
app/etiketle/            etiketleme atölyesi
app/api/archive-assignments/  yalnızca geliştirmede çalışan atama API'si
components/tour/         tur kabuğu ve konum galerisi
components/tagging/      etiketleme arayüzü
components/panorama/     kademeli panorama küresi ve yakınlaştırma
content/                 katalog, atamalar
lib/                     tur verisi, katalog yardımcıları
scripts/build-catalog.mjs    90 görsellik katalog üretimi
public/archive-all/      katalog görselleri
public/panoramas/v2/     44 konumun dört WebP katmanı
docs/                    arşiv notları
```

## Notlar

- Fotoğraf–konum eşleşmesi manueldir; `pnpm align:photos` deneysel bir otomatik aday üretir, mevcut arşivde güvenilir değildir.
- Dört köşe ve tek tıkla yüzeye oturtma turda; ayrıca normal galeri vardır.
- Yayın için kurum izni, görsel hakları ve kişisel veri incelemesi gerekir.

## Açı ve kapsama

- `/etiketle` içinde panoramayı fotoğrafın yönüne çevirip **A** ile yaw/pitch/span kaydedin.
- `content/photo-angles.json` — manuel açı kayıtları.
- `pnpm coverage:report` — konum ve açısal kapsama; çıktı `docs/kapsama.md`.
- `pnpm align:photos` — deneysel SIFT otomatik hizalama; çıktı `docs/hizalama-sonuclari.md`.
  Mevcut arşivde otomatik sonuçlar güvenilir değil; ground truth manuel kayıttır.
- Ayrıntılar: `docs/aci-ve-kapsama.md`.

## Anı Albümü

- `/album` — sayfa çevrilen, arşiv fotoğraflarından oluşan anı albümü.
- `/album/yeni` — albümden fotoğraf seçerek veya kendi fotoğrafını yükleyerek anı bırakma; gönderiler `pending` açılır.
- `/album/yeni?photo=f028` — belirli bir arşiv fotoğrafına anı ekleme.
- `/album/admin` — `ALBUM_ADMIN_KEY` ile moderasyon (onay / red / sil).
- Veritabanı: Prisma (`prisma/schema.prisma`, `pnpm prisma migrate deploy`); fotoğraf deposu: `supabase/album.sql`; kurulum: `docs/album-supabase.md`.
- Gerekli ortam değişkenleri: `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ALBUM_ADMIN_KEY`.

## Rapor

- pnpm surface:anchor — tek tohum noktasıyla yüzeye oturtma prototipi; çıktı docs/surface-anchor/.
- docs/yuzeye-oturtma.md — yöntem, üç örnek ve sınırlar.

- `docs/rapor.pdf` — 5 sayfalık ön bulgu raporu; kopyası `public/rapor.pdf` altında.
- `pnpm benchmark:matchers` — SIFT/CLAHE/MAGSAC/ORB karşılaştırması.
- `python scripts/build_report.py` — `docs/rapor.html` üretir; PDF Playwright ile basılır.
- `pnpm status:report` — konum durumu ve değişim tablosu; çıktı `docs/degisim.md`.
- `pnpm placements:export` — yüzeye oturtma dörtgenlerini 3B dünya yönlerine çevirir.
