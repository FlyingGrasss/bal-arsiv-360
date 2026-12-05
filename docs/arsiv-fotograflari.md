# Arşiv Fotoğrafları ve Noktalama ile Hizalama

`content/archive-photos.ts`, turda gösterilen arşiv fotoğraflarını tanımlar. Bir
fotoğrafın 3B panoramada görünmesi için `stitched` alanı gerekir; alan yoksa
fotoğraf yalnızca sağ alttaki arşiv şeridinde ve detay penceresinde görünür.

## 1. `location`: hangi panorama?

`location`, `lib/tour-data.ts` içindeki `locations` dizisinin **0 tabanlı**
sırasıdır. Dizide 44 konum vardır; ilk ve son kayıt:

| Index | Konum |
|---:|---|
| 0 | Giriş |
| 43 | Konferans Salonu |

Örnek: `location: 17` → Örnek Sınıf. Panorama dosya numarasıyla aynı olmak
zorunda değildir.

## 2. `stitched`: dört köşe işaretleme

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

Köşeler **birim dünya yönleridir**; fotoğrafın dört köşesinin panoramada
durması gereken yönü gösterir. Değerler `panoramaRotation` ve panorama
görseline bağlıdır: bu ikisi değişirse hizalama yeniden yapılmalıdır.

`position` alanı eski elle yerleştirmedir ve artık 3B katmanda kullanılmaz.
Hizalanmamış bir fotoğrafı 3B katmandan kaldırmak için `stitched` alanını silmek
yeterlidir; kayıt arşiv şeridinde kalmaya devam eder.

## 3. `/noktalama` aracıyla hizalama

1. `pnpm dev` ile geliştirme sunucusunu başlat.
2. `http://localhost:3000/noktalama` adresini aç.
3. Soldan arşiv fotoğrafını ve panorama konumunu seç.
4. Panoramayı sürükle; yakınlaşmak için tekerleği veya çift tıklamayı kullan.
5. **Aynı düz yüzeyin** (duvar, cephe, pano) dört köşesini **TL → TR → BR → BL**
   sırasıyla tıkla. Boşlukta veya farklı derinliklerde tıklarsan fotoğraf havada
   durur; araç yine katlanmayı engeller ama yüzeyi sen seçmelisin.
6. Sağdaki önizleme, oran ve **düzlem sapması** uyarısını kontrol et. Sapma
   büyükse köşeler aynı yüzeyde değildir; yeniden işaretle.
7. "Kopyala" ile çıkan `stitched` bloğunu `content/archive-photos.ts`
   içindeki ilgili kayda yapıştır.
8. Turu yenile; fotoğraf seçtiğin yüzeye oturmuş olmalı.

Araç dört ham tıklamayı en iyi düzleme izdüşürür ve köşe sırası bozuksa
düzeltir. Böylece düzlemsel olmayan tıklamalar fotoğrafı iki üçgen arasında
katlamaz. Geçerli bir düzlem oluşmazsa snippet üretilmez.

Köşe sırası yanlışsa fotoğraf ters veya iç içe görünür; araç bunu "convex"
uyarısıyla bildirir. Dört nokta, fotoğrafın **içeriğinin** köşeleri olmalı;
taramadaki beyaz kenar payını hedefleme.

## 4. Yeni fotoğraf ekleme

1. `public/archive/<id>/display.webp`, `preview.webp` ve `thumb.webp` ekle.
2. `archivePhotos` dizisine bir kayıt ekle.
3. `aspect` = görselin gerçek genişlik / yükseklik oranı.
4. `title`, `note`, `credit` alanlarını TR/EN doldur.
5. Hizalamak için `/noktalama` aracını kullan.

## 5. Taşıma, gizleme, silme

- **Taşı:** `/noktalama` ile köşeleri yeniden işaretle.
- **3B'den kaldır:** `stitched` alanını sil; şeritte kalır.
- **Tamamen gizle:** `hidden: true` ekle.
- **Sil:** kaydı diziden kaldır; kullanılmayan görselleri temizle.

## 6. Örnek kayıtlar

| id | location | Konum | stitched | aspect |
|---|---:|---|---|---:|
| `derslik` | 17 | Örnek Sınıf | evet | 1.707 |
| `tiyatro-1960lar` | 43 | Konferans Salonu | evet | 1.608 |
| `yemekhane-toren` | 42 | Tören Alanı | evet | 0.984 |
| `ana-bina-girisi` | 0 | Giriş | hayır | 1.528 |
| `voleybol-1983` | 40 | Spor Sahası | hayır | 1.778 |
| `ogretmenler-1970ler` | 15 | A Blok Öğretmen Girişi | hayır | 1.288 |

Kalan kayıtlar şeritte ve detay penceresinde erişilebilir.

## 7. Sınırlar ve dürüstlük

- Dört köşe, düzlemsel bir projeksiyon hizalamasıdır; 3B sahneyi yeniden
  kurmaz. Farklı kamera konumu, derinlik ve örtüşme düzeltilmez.
- Hizalama bir **görselleştirmedir**; fotoğrafın kendisi tarihsel kanıttır,
  panorama ise güncel kampüstür.
- İçerik derleme zamanında paketlenir; değişiklikten sonra yeniden build/deploy
  gerekir.
