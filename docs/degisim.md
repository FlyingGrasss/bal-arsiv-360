# Durum ve Görünür Değişim

Üretim: 2026-12-13

## Özet

- Fotoğrafı olan konum: **17**
- Durum: **17 faal**, 0 kullanım dışı, 0 yıkılmış
- Değişim sınıfı: **9 az**, 7 orta, 1 yüksek
- Ölçülen tek yüzde: **f090 / Tören Alanı** — manuel bina maskesi, görünür alan değişimi **%73,1**.

## Konumlar

| # | Konum | Foto | Durum | Değişim | Ölçüm |
|---:|---|---:|---|---|---:|
| 0 | Giriş | 4 | faal | az | — |
| 1 | 2 | 1 | faal | az | — |
| 5 | B Blok Önü | 1 | faal | az | — |
| 10 | Dörtyol | 1 | faal | az | — |
| 15 | A Blok Öğretmen Girişi | 2 | faal | orta | — |
| 17 | Örnek Sınıf | 1 | faal | orta | — |
| 20 | Koru (C Blok Yanı) | 1 | faal | orta | — |
| 22 | BALEV Merdiven Önü | 1 | faal | az | — |
| 24 | BALEV Yanı | 1 | faal | az | — |
| 27 | Koru (Arka Giriş) | 3 | faal | orta | — |
| 28 | Koru (A Blok Arkası) | 3 | faal | orta | — |
| 29 | Kantin Yanı | 1 | faal | az | — |
| 33 | G Blok Arkası | 2 | faal | az | — |
| 39 | A Blok Önü | 2 | faal | az | — |
| 40 | Spor Sahası | 2 | faal | orta | — |
| 42 | Tören Alanı | 3 | faal | yüksek | %73.1 |
| 43 | Konferans Salonu | 4 | faal | orta | — |

## Yöntem

- **Durum** panorama ve arşiv fotoğrafının görsel incelemesiyle etiketlendi.
- **Değişim sınıfı** az/orta/yüksek olarak nitelendirildi; yüzde yalnızca f090 için ölçüldü.
- f090 maskesi: eski fotoğrafta bina bölgesi ile bugünkü görünümde bina bölgesi ayrı ayrı
  işaretlendi; normalize edilmiş karede alan oranları ve IoU hesaplandı.

```text
Eski bina alanı:   %26,4
Bugünkü bina:      %8,2
Kesişim:           %7,3
Birleşim:          %27,2
Değişim (1-IoU):   %73,1
```

![f090 maske karşılaştırması](figures/f090-mask.jpg)

Not: f090 tek vaka; diğer konumlar için yüzde ölçülmedi. Bu tablo, ölçülen ve
ölçülmeyeni ayırır; uydurma yüzde içermez.
