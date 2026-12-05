# Arşiv Fotoğrafları Veri Seti

`content/archive-photos.ts`, 3B kampüs turunda seçili panorama konumlarının önüne yerleştirilen düz arşiv fotoğraflarını tanımlar. Fotoğraflar 360° değildir; turda tarihsel birer panel olarak görünürler.

## 1. `location`: hangi panorama?

`location`, `lib/tour-data.ts` içindeki `locations` dizisinin **0 tabanlı** sırasıdır. Panorama dosya numarasıyla aynı olmak zorunda değildir. Dizide toplam **44** konum vardır; ilk ve son kayıt:

| Index | `locations[index].name.tr` |
|---:|---|
| 0 | Giriş |
| 43 | Konferans Salonu |

Aradaki eşleşmeyi `lib/tour-data.ts` dosyasındaki diziyi sayarak veya `locations[index].name.tr` ile kontrol edin. Örnek: `location: 39` → `locations[39]` (A Blok Önü).

## 2. `position`: fotoğraf nerede durur?

Değerler yaklaşık **−5..5** aralığındadır ve render sırasında **50 ile çarpılır**. `x` sağ/sol, `y` yükseklik, `z` derinliktir. Çoğu konumda başlangıç kamerası **−z** yönüne bakar; Giriş konumu ise **−x** yönüne bakar. En doğrusu, `?edit=1` ile tıklayarak koordinatı doğrudan almaktır.

`width` isteğe bağlıdır; verilmezse **0.6** dünya birimi kullanılır. `aspect` (genişlik / yükseklik) panelin yüksekliğini belirler.

## 3. Yeni fotoğraf ekleme

1. `public/archive/<id>/display.webp` ve `public/archive/<id>/preview.webp` dosyalarını ekleyin. `<id>`, kaydın `id` alanıyla aynı olmalı.
2. `content/archive-photos.ts` içindeki `archivePhotos` dizisine bir kayıt ekleyin.
3. `aspect` değerini görselin gerçek genişlik / yükseklik oranıyla güncelleyin; yanlış oran fotoğrafı ezer.
4. `title`, `note` ve `credit` alanlarını TR/EN doldurun. Dosya UTF-8'dir; Türkçe karakterleri doğrudan yazın.
5. `year` tek dizedir; `content/scenes.json` içindeki `dateLabel.tr` değerini kullanın.

## 4. Taşıma, gizleme, silme

- **Taşı:** `position` değerlerini değiştirin.
- **Gizle:** `hidden: true` ekleyin; kayıt silinmez.
- **Sil:** kaydı diziden kaldırın; kullanılmayan görselleri `public/archive/<id>/` altından temizleyin.

## 5. `?edit=1` ile koordinat alma (geliştirme)

Tur sayfasını geliştirme sunucusunda `?edit=1` ile açın (ör. `http://localhost:3000/?edit=1`). Panoramada fotoğrafın durmasını istediğiniz noktaya tıklayın; koordinatlar panoya hazır bir `{ location, position }` snippet'i olarak kopyalanır (değerler ±5 uzayında, yarıçapı 3 olan bir noktadan gelir). Snippet'i `content/archive-photos.ts` içindeki ilgili kayda yapıştırın; `location` alanını mevcut kaydınkiyle değiştirin. Bu mod yalnızca geliştirme içindir.

## 6. Örnek kayıtlar

| id | location | Konum | position (x, y, z) | aspect |
|---|---:|---|---|---:|
| `ana-bina-girisi` | 0 | Giriş | −2.8, 0.25, −0.2 | 1.5275 |
| `ana-bina-bahce` | 39 | A Blok Önü | 1.6, 0.35, −2.5 | 1.561 |
| `yemekhane-toren` | 42 | Tören Alanı | −1.8, 0.3, −2.4 | 0.9842 |
| `kampus-yolu` | 10 | Dörtyol | 0.5, 0.2, −2.9 | 1.561 |
| `koru-cardak` | 20 | Koru (C Blok Yanı) | −2.0, 0.15, −2.2 | 1.5826 |
| `derslik` | 17 | Örnek Sınıf | 1.4, 0.4, −2.6 | 1.707 |
| `ogretmenler-1970ler` | 15 | A Blok Öğretmen Girişi | −1.5, 0.5, −2.4 | 1.2879 |
| `voleybol-1983` | 40 | Spor Sahası | 0.8, 0.3, −2.7 | 1.7778 |
| `tiyatro-1960lar` | 43 | Konferans Salonu | −1.1, 0.25, −2.6 | 1.6077 |
| `su-kulesi` | 28 | Koru (A Blok Arkası) | 1.2, 0.45, −2.5 | 1.567 |

## 7. Yayın ve dürüstlük

- İçerik derleme zamanında paketlenir; değişiklikten sonra yeniden build/deploy gerekir. Dosyayı kaydetmek canlı siteyi güncellemez.
- Turdaki arşiv fotoğrafı **tarihsel kanıttır**. İçinde durduğu 360° çevre ise güncel kampüs panoramasıdır; aynı döneme ait değildir ve tarihsel kanıt sayılmaz.
