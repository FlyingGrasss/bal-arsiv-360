# Arşiv Fotoğrafları: Katalog, Etiketleme ve 3B Hizalama

Arşiv iki katmanda yönetilir:

- **Tam katalog — 90 görsel.** `resimler/` altındaki tüm görseller `content/archive-catalog.json` içinde listelenir; `/arsiv` galerisi ve nokta yoğunluk grafiği buradan beslenir.
- **Tur seçkisi — 10 fotoğraf.** `content/archive-photos.ts`, 360° turda 3B panel ve sağ alttaki arşiv şeridinde gösterilecek fotoğrafları tanımlar. Bir fotoğrafın 3B katmanda görünmesi için `stitched` alanı gerekir.

Katalogdaki bir fotoğraf tur seçkisinde olmasa da `/arsiv`de görünür. Tur seçkisindeki bir fotoğrafın da katalogda karşılığı olmak zorunda değildir.

## 1. Tam katalog: `scripts/build-catalog.mjs`

```bash
node scripts/build-catalog.mjs
```

Katalog `pnpm catalog:build` ile üretilir (script: `node scripts/build-catalog.mjs`).

1. `resimler/` içindeki JPG, JPEG, PNG, TIFF ve WebP dosyalarını ada göre sıralar.
2. Her görsel için `public/archive-all/<id>/display.webp`, `preview.webp` ve `thumb.webp` üretir (en fazla 1600, 960 ve 480 piksel; WebP).
3. Sonucu `content/archive-catalog.json` dosyasına yazar.

Bugünkü katalog **90 kayıttır**; ID'ler `f001`–`f090` aralığındadır. Tür dağılımı: 57 fotoğraf, 23 panel, 8 logo, 2 tarama.

`content/archive-catalog.json` içindeki alanlar:

| Alan | Anlam |
|---|---|
| `id` | Katalog kimliği (`f001`–`f090`) |
| `sourceFile` | `resimler/` altındaki özgün dosya adı |
| `title` | Görünen başlık |
| `image`, `preview`, `thumb` | Türetilmiş WebP yolları |
| `width`, `height`, `aspect` | Görsel boyutları ve genişlik/yükseklik oranı |
| `kind` | `photo`, `logo`, `panel` veya `scan` |

Başlık, `content/scenes.json` içinde aynı `sourceFile` ile eşleşen küratörlü başlıktan alınır; eşleşme yoksa dosya adı temizlenerek kullanılır. `kind` dosya adından ve uzantıdan türetilir: `logo` içeren adlar logo, `IMG_2018` ile başlayanlar panel, TIFF'ler tarama, kalanlar fotoğraftır.

`resimler/` değiştiğinde katalog yeniden üretilmelidir. **ID'ler sıralı üretilir:** araya dosya eklemek `f001`–`f090` numaralarını kaydırabilir ve `content/photo-locations.json` atamalarını yanlış fotoğraflara bağlayabilir. Etiketlemeden sonra kaynak listeyi değiştirmeden önce atamaları dışa aktarın; değişiklikten sonra kontrol edin.

## 2. `/etiketle`: fotoğraf–konum atölyesi

```bash
pnpm dev
# http://localhost:3000/etiketle
```

`/etiketle` 90 fotoğrafın tamamını tek tek gezdirir. Bir tur konumu seçilir; her fotoğraf o konuma atanır veya atlanır. Atamalar geliştirme API'si `app/api/archive-assignments/route.ts` üzerinden `content/photo-locations.json` dosyasına yazılır.

| Tuş | İş |
|---|---|
| **Space** | Fotoğrafı seçili konuma ata ve sonraki açık fotoğrafa geç |
| **S** | Fotoğrafı atla (`skipped`) ve sonraki açık fotoğrafa geç |
| **← / →** | Önceki / sonraki fotoğraf |

Atama dosyası şu biçimdedir:

```json
{
  "f001": 17,
  "f002": "skipped",
  "f003": 43
}
```

Sayı, `lib/tour-data.ts` içindeki `locations` dizisinin **0 tabanlı** indeksidir: `17` Örnek Sınıf, `43` Konferans Salonu, `42` Tören Alanı. `"skipped"` bilinçli atlamadır; dosyada hiç kaydı olmayan fotoğraf ise henüz etiketlenmemiştir. İkisi de nokta grafiğinde sayılmaz.

Atölye, atamaları JSON olarak dışa ve içe aktarabilir. Dışa aktarım yedek ve başka makineye taşıma içindir. İçe aktarma mevcut atamaların üzerine yazabilir; önce dışa aktarıp yedekleyin.

## 3. `/arsiv`: public arşiv merkezi

`/arsiv` iki bölümden oluşur:

1. **Galeri.** 90 fotoğrafın tamamı normal küçük resim ızgarasında gösterilir; bir fotoğrafa tıklamak onu açar. Atanmamış veya `skipped` fotoğraflar da burada erişilebilir. Galeri; tümü, atanmamış ve konum filtreleriyle gezilebilir.
2. **Nokta yoğunluk grafiği.** Fotoğraflar atandıkları tur konumuna göre gruplanır; her fotoğraf tek bir noktadır. Satırlar fotoğraf sayısına göre azalan sıralanır; bir noktaya tıklamak o fotoğrafı açar. Bir satırda en fazla 40 nokta çizilir; fazlası `+N` olarak gösterilir.

Grafik yalnızca `content/photo-locations.json` içindeki sayısal atamaları sayar. **Bu görselleştirmede AI eşleştirme yoktur**; eski fotoğrafla panoramayı otomatik eşleştirme ayrı ve henüz uygulanmamış bir araştırma işidir. Atama dosyası boşken grafik boş görünür; galeri yine 90 fotoğrafı gösterir.

`/noktalama` dört köşe hizalama deneyidir; nokta yoğunluk haritasıyla ilgisi yoktur.

Turun sağ alt köşesindeki **Arşiv** düğmesi `/arsiv` sayfasına bağlanır.

## 4. Tur seçkisi: `content/archive-photos.ts`

Turda gösterilen 10 fotoğraf bu dosyada tanımlanır. Katalogdan bağımsızdır; başlık, yıl, not, kredi ve isteğe bağlı `stitched` hizalaması burada tutulur.

### 4.1 `location`: hangi panorama?

`location`, `lib/tour-data.ts` içindeki `locations` dizisinin **0 tabanlı** sırasıdır. Dizide 44 konum vardır; ilk ve son kayıt:

| Index | Konum |
|---:|---|
| 0 | Giriş |
| 43 | Konferans Salonu |

Örnek: `location: 17` → Örnek Sınıf. Panorama dosya numarasıyla aynı olmak zorunda değildir.

### 4.2 `stitched`: dört köşe işaretleme (opsiyonel 3B deneyi)

```ts
stitched: {
  corners: [
    { x, y, z }, // TL — sol üst
    { x, y, z }, // TR — sağ üst
    { x, y, z }, // BR — sağ alt
    { x, y, z }, // BL — sol alt
  ],
  opacity?: number, // isteğe bağlı, varsayılan 0.96
}
```

Köşeler **birim dünya yönleridir**; fotoğrafın dört köşesinin panoramada durması gereken yönü gösterir. Değerler `panoramaRotation` ve panorama görseline bağlıdır: bu ikisi değişirse hizalama yeniden yapılmalıdır.

`position` alanı eski elle yerleştirmedir ve artık 3B katmanda kullanılmaz. `stitched` alanı olmayan fotoğraf 3B katmanda görünmez; turun arşiv şeridinde, detay penceresinde ve `/arsiv` galerisinde erişilebilir. Hizalanmamış bir fotoğrafı 3B katmandan kaldırmak için `stitched` alanını silmek yeterlidir.

### 4.3 `/noktalama` aracıyla hizalama

1. `pnpm dev` ile geliştirme sunucusunu başlat.
2. `http://localhost:3000/noktalama` adresini aç.
3. Soldan arşiv fotoğrafını ve panorama konumunu seç.
4. Panoramayı sürükle; yakınlaşmak için tekerleği veya çift tıklamayı kullan.
5. **Aynı düz yüzeyin** (duvar, cephe, pano) dört köşesini **TL → TR → BR → BL** sırasıyla tıkla. Boşlukta veya farklı derinliklerde tıklarsan fotoğraf havada durur; araç yine katlanmayı engeller ama yüzeyi sen seçmelisin.
6. Sağdaki önizleme, oran ve **düzlem sapması** uyarısını kontrol et. Sapma büyükse köşeler aynı yüzeyde değildir; yeniden işaretle.
7. "Kopyala" ile çıkan `stitched` bloğunu `content/archive-photos.ts` içindeki ilgili kayda yapıştır.
8. Turu yenile; fotoğraf seçtiğin yüzeye oturmuş olmalı.

Araç dört ham tıklamayı en iyi düzleme izdüşürür ve köşe sırası bozuksa düzeltir. Böylece düzlemsel olmayan tıklamalar fotoğrafı iki üçgen arasında katlamaz. Geçerli bir düzlem oluşmazsa snippet üretilmez.

Köşe sırası yanlışsa fotoğraf ters veya iç içe görünür; araç bunu "convex" uyarısıyla bildirir. Dört nokta, fotoğrafın **içeriğinin** köşeleri olmalı; taramadaki beyaz kenar payını hedefleme.

## 5. Yeni fotoğraf ekleme

**Kataloğa eklemek için:**

1. Özgün dosyayı `resimler/` altına koy.
2. `node scripts/build-catalog.mjs` çalıştır; yeni ID ve WebP türevleri üretilir.
3. `/etiketle` ile fotoğrafı bir konuma ata veya `skipped` işaretle.
4. Fotoğraf `/arsiv` galerisinde görünür; bir konuma atandıysa nokta grafiğine de eklenir.

**Tur seçkisine eklemek için:**

1. `public/archive/<id>/display.webp`, `preview.webp` ve `thumb.webp` ekle.
2. `archivePhotos` dizisine bir kayıt ekle.
3. `aspect` = görselin gerçek genişlik / yükseklik oranı.
4. `title`, `note`, `credit` alanlarını TR/EN doldur.
5. İsteğe bağlı olarak `/noktalama` ile dört köşeyi işaretle.

## 6. Taşıma, gizleme, silme

- **Konumu değiştir:** `/etiketle` ile yeni konumu seç; `content/photo-locations.json` güncellenir.
- **3B'den kaldır:** `stitched` alanını sil; fotoğraf şeritte ve `/arsiv`de kalır.
- **Turda gizle:** `hidden: true` ekle; fotoğraf `/arsiv`de görünmeye devam eder.
- **Kaynaktan sil:** dosyayı `resimler/` içinden kaldır, katalogu yeniden üret ve `content/photo-locations.json` içindeki eski ID kaydını temizle.
- **Tur kaydını sil:** kaydı `archivePhotos` dizisinden kaldır; kullanılmayan tur görsellerini temizle. Katalog kaydı ayrıdır.

## 7. Örnek kayıtlar

| id | location | Konum | stitched | aspect |
|---|---:|---|---|---:|
| `derslik` | 17 | Örnek Sınıf | evet | 1.707 |
| `tiyatro-1960lar` | 43 | Konferans Salonu | evet | 1.608 |
| `yemekhane-toren` | 42 | Tören Alanı | evet | 0.984 |
| `ana-bina-girisi` | 0 | Giriş | hayır | 1.528 |
| `voleybol-1983` | 40 | Spor Sahası | hayır | 1.778 |
| `ogretmenler-1970ler` | 15 | A Blok Öğretmen Girişi | hayır | 1.288 |

Kalan tur kayıtları şeritte ve detay penceresinde, katalogdaki 90 fotoğrafın tamamı ise `/arsiv`de erişilebilir.

Örnek atamalar:

| Katalog ID | Atama | Anlam |
|---|---|---|
| `f001` | `17` | Örnek Sınıf |
| `f002` | `"skipped"` | Bilinçli olarak atlandı |
| `f003` | kayıt yok | Henüz etiketlenmedi |

## 8. Sınırlar ve dürüstlük

- Dört köşe, düzlemsel bir projeksiyon hizalamasıdır; 3B sahneyi yeniden kurmaz. Farklı kamera konumu, derinlik ve örtüşme düzeltilmez.
- Hizalama bir **görselleştirmedir**; fotoğrafın kendisi tarihsel kanıttır, panorama ise güncel kampüstür.
- Fotoğraf–konum ataması manueldir ve konum düzeyindedir; GPS doğruluğu yoktur. Nokta grafiği arşiv yoğunluğunu gösterir, tarihsel etkinlik yoğunluğunu değil.
- Atanmamış veya hizalanmamış fotoğraflar kaybolmaz; `/arsiv` galerisinde erişilebilir.
- AI eşleştirme bu depoda uygulanmamıştır; `/noktalama` yalnızca elle dört köşe homografisi üretir.
- İçerik derleme zamanında paketlenir; değişiklikten sonra yeniden build/deploy gerekir.
