# Yüzeye Oturtma Prototipi

Amaç: dört köşeyi tek tek tıklamak yerine, hedef yüzeye bir kez tıklayıp fotoğrafı
perspektifli biçimde oturtmak.

## Yöntem

1. Kullanıcı, baskının geleceği yüzeye bir tohum noktası koyar.
2. Prototip LSD ile çizgi parçalarını bulur.
3. Tohum çevresindeki yatay ve düşey çizgilerin ağırlıklı açı ortalaması alınır.
4. Fotoğrafın en-boy oranında bir dörtgen kurulur; 0,24–0,58 arası ölçekler denenir.
5. Aday, kenar desteği + alan + en-boy oranı ile puanlanır.
6. Kenarlar yakındaki paralel çizgilere oturtulmaya çalışılır; güvenli eşleşme yoksa
   tohum dörtgeni kullanılır.
7. Dörtgen, fotoğrafın dört köşesine homografi ile eşlenir ve sahneye bindirilir.

Kod: `scripts/surface_anchor.py` (algoritma), `scripts/run_surface_anchor.py` (üç örnek).

## Sonuçlar

| Foto | Yüzey | Tohum | Eksen | Ölçek | Skor | Sonuç |
|---|---|---|---:|---:|---:|---|
| f028 | Sınıf duvarı | 450, 330 | 3° / 83° | 0,58 | 0,196 | Oturuyor |
| f020 | Sahne arkası | 310, 370 | 179° / 90° | 0,58 | 0,264 | Oturuyor |
| f090 | Bina görünümü | 230, 300 | 179° / 91° | 0,58 | 0,381 | Düzlem modeli sınırlı |
| f011 | Koridor panosu | 340, 310 | 1° / 91° | 0,21 | 0,368 | Oturuyor |
| f019 | Koridor panosu | 780, 310 | 1° / 91° | 0,21 | 0,239 | Oturuyor |
| f012 | Sahne sol | 170, 370 | 179° / 90° | 0,21 | 0,030 | Oturuyor |
| f017 | Sahne sağ | 830, 370 | 179° / 90° | 0,21 | 0,102 | Oturuyor |

f028, f020, f011, f019, f012 ve f017 baskı/sahne yüzeyi olduğu için tek tıkla öneri
kullanılabilir. f090 bir bina görünümüdür; düzlem modeli fotoğrafı afiş gibi gösterir.
Bu fotoğraf için kamera pozu veya then/now karşılaştırması gerekir.

## Tur entegrasyonu

Yedi yerleştirme `content/photo-placements.json` içinde dünya yönlerine çevrildi.
`lib/photo-placements.ts` bunları `ArchivePhoto` kayıtlarına dönüştürür;
`components/tour/VirtualTour.tsx` her konumda `StitchedPhoto` ile 3B sahneye basar.
Fotoğrafa tıklamak arşiv galerisini açar. Konferans Salonu'nda f020 sahne arkasında,
f012/f017 yan yüzeylerde görünür.

Dönüşüm: `scripts/export_placements.py`; 2B dörtgen → kamera ışını → birim dünya yönü.

## Sınırlar

- Düz yüzey yoksa veya fotoğraf bir görünümse yöntem uygun değil.
- Kenar oturtma bu üç örnekte devreye girmedi (`snappedEdges = 0`); eksen ve ölçek
  araması sonucu üretti.
- Köşe sürükleme arayüzü henüz yok; çıktı JSON olarak alınıyor.
- 15–25 baskıda ölçüm yapılmadı.

## Çalıştırma

```bash
pnpm surface:anchor
```

Çıktılar: `docs/surface-anchor/<foto>/overlay.jpg`, `candidates.jpg`, `result.json`;
özet: `content/surface-anchor.json`.
