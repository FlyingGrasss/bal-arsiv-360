# Matcher Benchmark

| Yöntem | Denenen çift | Geometri kontrolünü geçen | Medyan ham inlier |
|---|---:|---:|---:|
| sift | 5 | 0 | 16 |
| sift-clahe | 3 | 0 | 21 |
| sift-magsac | 5 | 0 | 16 |
| orb | 0 | 0 | 0 |

Ham inlier, geometri kontrolü uygulanmadan önceki en iyi adaydır.
Geçen sayısı; alan, eski görüntü yayılımı, köşe/açıklık kontrollerini geçen aday sayısıdır.
Ayrıntılar: `content/matcher-benchmark.json`.
