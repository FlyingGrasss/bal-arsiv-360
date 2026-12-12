# Arşiv Fotoğrafları, Katalog ve Galeri

Bu proje iki veri dosyası kullanır:

- `content/archive-catalog.json` — 90 arşiv görselinin kataloğu.
- `content/photo-locations.json` — her fotoğrafın tur konumu.

Turun sağ üstündeki **Arşiv** düğmesi, seçili konuma atanmış fotoğrafları
normal bir küçük resim galerisinde açar. 3B dikiş, panorama üstüne yerleştirme
ve ayrı arşiv sayfası yoktur.

## 1. Katalog

`resimler/` altındaki tüm JPG, JPEG, PNG, TIFF ve WebP dosyaları işlenir:

```bash
pnpm catalog:build
```

Komut şunları üretir:

```text
public/archive-all/f001–f090/display.webp
public/archive-all/f001–f090/preview.webp
public/archive-all/f001–f090/thumb.webp
content/archive-catalog.json
```

Her katalog kaydı şu alanlara sahiptir:

| Alan | Anlamı |
|---|---|
| `id` | `f001`–`f090` arası kimlik |
| `sourceFile` | `resimler/` içindeki özgün dosya adı |
| `title` | Görünen başlık (dosya adı veya seçki başlığı) |
| `image` / `preview` / `thumb` | WebP yolları |
| `width` / `height` / `aspect` | Görsel ölçüleri |
| `kind` | `photo`, `logo`, `panel`, `scan` |

**ID'ler sıralıdır.** `resimler/` içine dosya eklenirse `f001`–`f090` numaraları
kayabilir ve `photo-locations.json` atamaları yanlış fotoğraflara bağlanabilir.
Etiketlemeden sonra kaynak listeyi değiştirmeden önce atamaları dışa aktarın.

## 2. `/etiketle`: fotoğraf–konum atölyesi

`pnpm dev` çalışırken `http://localhost:3000/etiketle` adresini açın.

- Sol tarafta 90 fotoğrafın film şeridi ve seçili fotoğraf bulunur.
- Sağ tarafta 44 tur konumundan biri seçilir ve o konumun panoraması gösterilir.
- **Space** — fotoğrafı seçili konuma atar ve sonraki açık fotoğrafa geçer.
- **S** — fotoğrafı `skipped` olarak işaretler ve sonraki açık fotoğrafa geçer.
- **← / →** — katalogda gezinir.
- **JSON indir / JSON yükle** — atamaları dosya olarak alır veya geri yükler.

Geliştirme API'si `app/api/archive-assignments/route.ts` yalnızca
`pnpm dev` sırasında çalışır ve atamaları doğrudan
`content/photo-locations.json` dosyasına yazar. Yayındaki sürümde API kapalıdır;
atamalar tarayıcıda tutulur. İndirilen dosyayı
`content/photo-locations.json` olarak kaydedip commit edin.

## 3. Atama dosyası

```json
{
  "f001": 17,
  "f002": "skipped",
  "f003": 43
}
```

- Sayı — `lib/tour-data.ts` içindeki `locations` dizisinin 0 tabanlı indeksi.
  `17` Örnek Sınıf, `43` Konferans Salonu, `42` Tören Alanı.
- `"skipped"` — fotoğraf bilinçli olarak konumlandırılmadı.
- Kaydı olmayan fotoğraf — henüz etiketlenmedi.

Tur galerisi yalnızca sayısal atamaları gösterir; `skipped` ve atanmamış
fotoğraflar o konumun galerisinde görünmez. Galeride bir fotoğrafa tıklamak
büyük görüntüyü açar; `Esc` veya kapat düğmesi pencereyi kapatır.

## 4. Yeni fotoğraf ekleme

1. Dosyayı `resimler/` içine koy.
2. `pnpm catalog:build` çalıştır.
3. `/etiketle` ile fotoğrafı bir konuma ata.
4. `content/photo-locations.json` dosyasını commit et.

## 5. Sınırlar ve dürüstlük

- Eşleştirme manueldir; otomatik coğrafi konum veya görüntü eşleştirme yoktur.
- Atama, fotoğrafın kampüsteki gerçek bakış noktasını değil, turda seçilen
  konumu belirtir.
- Arşivde korunmuş fotoğraflar eşit dağılmaz; galeri bir “dönem yoğunluğu”
  iddiası taşımaz.
- Yayın için kurum izni, görsel hakları ve kişisel veri incelemesi gerekir.

## 6. Açı işaretleme ve kapsama

- `/etiketle` sayfasında panoramayı fotoğrafın yönüne çevirip **A** ile açıyı kaydedin.
- Kayıtlar `content/photo-angles.json` dosyasındadır.
- `pnpm coverage:report` konum/açısal kapsamayı `docs/kapsama.md` dosyasına yazar.
- `pnpm align:photos` deneysel SIFT otomatik hizalamayı dener; mevcut arşivde güvenilir değildir.
- Ayrıntılar: `docs/aci-ve-kapsama.md`.
