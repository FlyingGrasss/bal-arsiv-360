# Otomatik Hizalama SonuÃ§larÄ±

Ãœretim: 2026-12-12T17:37:45
YÃ¶ntem: SIFT + oran testi + RANSAC homografi; Ã¶nizlemede 20Â° yaw taramasÄ±, orta Ã§Ã¶zÃ¼nÃ¼rlÃ¼kte 5Â° hassaslaÅŸtÄ±rma.

## Ã–zet

- Ä°ÅŸlenen atanmÄ±ÅŸ fotoÄŸraf: **33**
- YÃ¼ksek gÃ¼ven: **0**
- Orta gÃ¼ven: **0**
- DÃ¼ÅŸÃ¼k gÃ¼ven / manuel kontrol: **33**
- En az bir orta/yÃ¼ksek hizalamaya sahip konum: **0 / 44**
- Konum baÅŸÄ±na ortalama aÃ§Ä±sal kapsama: **0.0%**

## SonuÃ§lar

| FotoÄŸraf | Konum | Yaw (Â°) | AÃ§Ä±klÄ±k (Â°) | Inlier | Oran | GÃ¼ven |
|---|---|---:|---:|---:|---:|---|
| `f067` | 0 Â· Giriş | â€” | â€” | â€” | â€” | low |
| `f068` | 0 Â· Giriş | â€” | â€” | â€” | â€” | low |
| `f074` | 0 Â· Giriş | â€” | â€” | â€” | â€” | low |
| `f078` | 0 Â· Giriş | â€” | â€” | â€” | â€” | low |
| `f010` | 1 Â· 2 | â€” | â€” | â€” | â€” | low |
| `f069` | 5 Â· B Blok Önü | â€” | â€” | â€” | â€” | low |
| `f083` | 10 Â· Dörtyol | â€” | â€” | â€” | â€” | low |
| `f011` | 15 Â· A Blok Öğretmen Girişi | â€” | â€” | â€” | â€” | low |
| `f019` | 15 Â· A Blok Öğretmen Girişi | â€” | â€” | â€” | â€” | low |
| `f028` | 17 Â· Örnek Sınıf | â€” | â€” | â€” | â€” | low |
| `f066` | 20 Â· Koru (C Blok Yanı) | â€” | â€” | â€” | â€” | low |
| `f084` | 22 Â· BALEV Merdiven Önü | â€” | â€” | â€” | â€” | low |
| `f082` | 24 Â· BALEV Yanı | â€” | â€” | â€” | â€” | low |
| `f071` | 27 Â· Koru (Arka Giriş) | â€” | â€” | â€” | â€” | low |
| `f072` | 27 Â· Koru (Arka Giriş) | â€” | â€” | â€” | â€” | low |
| `f077` | 27 Â· Koru (Arka Giriş) | â€” | â€” | â€” | â€” | low |
| `f064` | 28 Â· Koru (A Blok Arkası) | â€” | â€” | â€” | â€” | low |
| `f085` | 28 Â· Koru (A Blok Arkası) | â€” | â€” | â€” | â€” | low |
| `f089` | 28 Â· Koru (A Blok Arkası) | â€” | â€” | â€” | â€” | low |
| `f079` | 29 Â· Kantin Yanı | â€” | â€” | â€” | â€” | low |
| `f073` | 33 Â· G Blok Arkası | â€” | â€” | â€” | â€” | low |
| `f076` | 33 Â· G Blok Arkası | â€” | â€” | â€” | â€” | low |
| `f070` | 39 Â· A Blok Önü | â€” | â€” | â€” | â€” | low |
| `f086` | 39 Â· A Blok Önü | â€” | â€” | â€” | â€” | low |
| `f018` | 40 Â· Spor Sahası | â€” | â€” | â€” | â€” | low |
| `f021` | 40 Â· Spor Sahası | â€” | â€” | â€” | â€” | low |
| `f013` | 42 Â· Tören Alanı | â€” | â€” | â€” | â€” | low |
| `f063` | 42 Â· Tören Alanı | â€” | â€” | â€” | â€” | low |
| `f090` | 42 Â· Tören Alanı | â€” | â€” | â€” | â€” | low |
| `f012` | 43 Â· Konferans Salonu | â€” | â€” | â€” | â€” | low |
| `f017` | 43 Â· Konferans Salonu | â€” | â€” | â€” | â€” | low |
| `f020` | 43 Â· Konferans Salonu | â€” | â€” | â€” | â€” | low |
| `f036` | 43 Â· Konferans Salonu | â€” | â€” | â€” | â€” | low |

## Not

Bu Ã§Ä±ktÄ± otomatik bir **Ã¶neridir**. Ã–zellikle `low` ve `medium` sonuÃ§lar
panorama yaw'Ä±, Ã¶rtÃ¼ÅŸen dokular ve dÃ¶nem farkÄ± nedeniyle yanlÄ±ÅŸ olabilir.
YÃ¼ksek gÃ¼venli sonuÃ§lar bile bir insan tarafÄ±ndan `docs/alignment-previews/`
gÃ¶rÃ¼ntÃ¼leriyle doÄŸrulanmalÄ±dÄ±r. AÃ§Ä±, panorama gÃ¶rÃ¼ntÃ¼sÃ¼nÃ¼n kendi koordinatÄ±ndadÄ±r
(0â€“360, gÃ¶rÃ¼ntÃ¼ merkezi 0Â°); tur kamerasÄ±nÄ±n dÃ¼nya yaw'Ä± deÄŸildir.

GÃ¶rsel Ã¶nizlemeler: `docs/alignment-previews/` (33 JPEG).
