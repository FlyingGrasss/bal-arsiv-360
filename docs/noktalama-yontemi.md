# Noktalama Yöntemi ve Yapay Zekâ Eşleşme Ölçümü

**BAL Arşiv 360 · TÜBİTAK 2204 teknik notu**  
Hazırlayan: proje ekibi · Tarih: 4 Aralık 2026 · Durum: öneri taslağı

> **Amaç:** “Noktalama yöntemi” ve “yapay zekâ eşleşme oranı” konusunu ölçülebilir bir deneye dönüştürmek.  
> **Temel öneri:** Elle işaretlenen noktalar “altın standart” (ground truth) olsun; AI eşleştiriciler bu standartla ölçülsün.

## 1. Kısa özet

Bu belgede “noktalama yöntemi”, dil bilgisindeki noktalama (punctuation) değil, fotoğraf üzerinde **elle nokta işaretleme** (manual point marking) olarak yorumlanmıştır. Yöntem, eski bir fotoğraftaki belirgin bir detayın —örneğin pencere köşesi, kapı kenarı veya çatı ucu— bugünkü 360° panoramada ya da 3B modelde aynı fiziksel noktasını işaretlemeye dayanır.

Bu nokta çiftleri iki işe yarar:

1. **Eski fotoğrafın kamera pozunu tahmin etmek:** Fotoğrafın nereden ve hangi yöne çekildiğini hesaplamak.
2. **Yapay zekâ eşleştiricilerinin başarısını ölçmek:** AI’ın bu noktaları ne kadar doğru bulduğunu, insan işaretlemeleriyle karşılaştırmak.

Bu yöntemle eşleşme precision/recall değerleri, RANSAC inlier oranı, yeniden projeksiyon hatası (reprojection RMS) ve referans poz varsa kamera pozu hatası (pose error) ölçülür. Tarihsel doğruluk ve kullanıcı beğenisi bu yöntemin konusu değildir; bunlar ayrı bir kullanıcı anketiyle ölçülür.

Öneri: **10 fotoğraf, her birinde 10–20 nokta, 2–3 çekirdek açık kaynak eşleştirici, 4 hafta.**

## 2. Terminoloji

Terimler Türkçede karışık kullanılıyor. Tablo, bu projede hangi terimin ne anlama geldiğini netleştiriyor.

| Terim | English | Kısa tanım | Projede rolü |
|---|---|---|---|
| Nokta işaretleme | point marking / annotation | Bir detayın piksel koordinatını elle verme | Ground truth üretimi |
| Bağlantı noktası | tie point | Aynı detayın birden çok görüntüdeki karşılığı; dünya koordinatı bilinmez | Eski–yeni görüntü eşleştirme |
| Kontrol noktası | control point / GCP | Koordinatı bilinen referans noktası | Pose doğrulama; bizde “referans nokta” demek daha doğru |
| Nokta bulutu | point cloud | 3B nokta kümesi (SfM/MVS çıktısı) | PnP’de 3B karşılık |
| Kamera pozu | camera pose | Dönme (R) + öteleme (t), 6 serbestlik derecesi | Eski kameranın yeri ve yönü |
| Noktalama | punctuation | Yazıdaki nokta, virgül vb. işaretler | Bu projede kastedilen değil |

**“Noktalama” karışıklığı.** TDK sözlüğünde “noktalama” dil bilgisidir. Fotogrametride ise “nokta atmak”, “nokta işaretlemek”, “bağlama noktası” ve “yer kontrol noktası” kullanılır; bir DergiPark makalesinde “14 adet kontrol noktası nokta atmak suretiyle işaretlenmiştir” ifadesi geçer. Bu nedenle kastedilen büyük olasılıkla **“nokta işaretleme yöntemi”**dir. Bu belge bu yorumu kullanır; yine de terim öğretmenle teyit edilmelidir.

**“Geospatial Photo Mapping” ne demek?** Standart bir akademik yöntem adı değil; daha çok fotoğrafları konuma bağlama (geotagging) için kullanılan gevşek bir ifadedir. Bu projede “eski fotoğrafı kampüsteki konumuna ve bakış yönüne bağlama” anlamındadır; teknik karşılığı **image-based localization** veya **georeferencing**dir.

## 3. Yöntemin mantığı

Temel fikir basittir: Aynı fiziksel noktanın eski fotoğrafta `p_eski`, bugünkü görüntüde `p_yeni` koordinatı bilinirse, iki görüntü arasındaki geometrik ilişki kestirilebilir. Yöntem, elimizdeki veriye bağlıdır.

| Durum | Girdi | Yöntem | Ne verir? | Sınırı |
|---|---|---|---|---|
| Düzlemsel cephe | 4+ nokta çifti | Homografi (`findHomography` + RANSAC) | Eski görüntüyü cepheye oturtur | Pose vermez; düzlem |
| İki perspektif görüntü | 5+ çift + iç parametreler (K) | Essential matrix (`findEssentialMat`, `recoverPose`) | Göreli dönme ve öteleme yönü | Ölçek belirsiz |
| 3B model / nokta bulutu | 4+ (güvenli sonuç için 6+) 2D–3D çift | PnP (`solvePnPRansac`) | Mutlak R, t (metrik) | 3B model doğruluğuna bağlı |
| 360° panorama | Panorama pikseli + bilinen merkez | Işın çözme (ray unprojection) veya perspektif kırpma + PnP | Eski kameranın panoramaya göre pozu | Merkezler farklıysa paralaks |

**Eski kameranın iç parametreleri (K).** Taramalarda güvenilir EXIF genellikle yoktur. EXIF varsa odak uzaklığı piksele çevrilir; yoksa yatay görüş açısı (örneğin 50–60°) tahmin edilir, prensip noktası görüntü merkezi varsayılır. Bu varsayımlar pose’u yaklaşık yapar; sonuç “survey-grade” değildir.

**2D–3D eşleşmede pose.** Eski fotoğraftaki noktalar ile 3B modeldeki karşılıkları verilirse `solvePnPRansac` dönme ve ötelemeyi bulur; `solvePnPRefineLM` sonucu rafine eder. Kalan hata, yeniden projeksiyon hatasıdır: 3B noktanın tahmini pozla eski fotoğrafa izdüşümü ile elle işaretlenen piksel arasındaki fark.

**Eski fotoğrafı 3B sahneye oturtma.** Pose ve K bulunduktan sonra eski fotoğraf model yüzeyine doku (texture) olarak kaplanır; derinlik testiyle (depth test) öndeki nesneler gizlenir. 360° panoramada fotoğraf, tahmini yatay açı ve bakış yönüyle ekvirektangular tuvale yerleştirilir. **Bu bir görselleştirmedir, tarihsel kanıt değildir;** pose’u yalnızca işaretlenen noktalar ve hata ölçümleri destekler.

Ekvirektangular panoramada piksel, `λ = (u/W − 0.5)·2π` boylam ve `φ = (0.5 − v/H)·π` enlem açısına çevrilir; bu açıdan üretilen ışın, panoramanın bilinen merkezine bağlanır. Perspektif kırpma (panoramadan normal fotoğraf gibi bir pencere alma) lise düzeyinde daha kolay bir alternatiftir.

## 4. Yapay zekâ ile eşleştirme

Buradaki “yapay zekâ”, üretken bir dil modeli değil; görüntüden özellik çıkarıp eşleştiren bir **computer vision** modelidir:

| Aile | Temsilciler | Nasıl çalışır? | Güçlü yönü | Zayıf yönü |
|---|---|---|---|---|
| Klasik yerel özellikler | SIFT, ORB, AKAZE | Dedektör + tanımlayıcı + eşleştirme | Anlaşılır, hızlı, GPU gerekmez | Büyük görünüm ve ışık değişiminde kırılgan |
| Öğrenilmiş seyrek | SuperPoint + SuperGlue / LightGlue; DISK (+ LightGlue) | Öğrenilmiş nokta/tanımlayıcı + öğrenilmiş matcher | Zor çiftlerde daha çok doğru eşleşme | GPU, model indirme, ayar ihtiyacı |
| Öğrenilmiş yoğun | LoFTR, RoMa | Dedektörsüz yoğun eşleşme | Düşük dokulu alanlarda iyi | Daha ağır; yoğun yanlış eşleşme üretebilir |

**Neden eski–yeni eşleştirme zor?**

- **Fotometrik fark:** Siyah-beyaz tarama, soluk baskı, grain, moiré, parlama ve farklı kontrast.
- **Geometrik fark:** Bilinmeyen lens, kırpma, perspektif, çözünürlük ve tarama açısı.
- **Semantik fark:** Binalar değişmiş, ağaçlar büyümüş, tabelalar ve araçlar farklı; aynı nokta artık görünmüyor olabilir.
- **Projeksiyon farkı:** 360° ekvirektangular görüntü ile düz fotoğraf aynı geometri değildir; perspektif kırpma veya ışın çözme gerekir.
- **Domain gap:** Modeller ağırlıklı olarak modern görüntülerle eğitilmiştir; 1950–80 taraması dağılım dışıdır.

Bu yüzden “AI eşleşme oranı” tek bir genel yüzde değildir; fotoğraf türüne, çözünürlüğe ve eşiğe göre değişir.

## 5. “Yapay zekâ eşleşme oranı” nasıl ölçülür?

### 5.1 Önce altın standardı kur

Her fotoğraf çifti için `N_gt` nokta çifti, algoritma sonucu görülmeden ve mümkünse iki öğrenci tarafından işaretlenir; iki işaretleme arasındaki piksel farkı insan hatasını gösterir. CSV: `photo_id, point_id, x_old, y_old, x_new, y_new, description, confidence`. Çözünürlük, `τ` ve ön işleme deneyden önce dondurulur; böylece sonradan “iyi fotoğrafı seçme” itirazı önlenir.

### 5.2 Metrikler

RANSAC, outlier’lara dayanıklı model uydurur; inlier oranı tek başına yeterli değildir.

| Metrik | Tanım |
|---|---|
| Doğru eşleşme (`TP@τ`) | Hem eski hem yeni uçta, aynı ground truth çiftine `τ` piksel içinde uyan tahmin |
| Precision@τ | `TP / M` — üretilen eşleşmelerin kaçı doğru? |
| Recall@τ | `TP / N_gt` — bilinen noktaların kaçı bulundu? |
| F1@τ | `2·P·R / (P + R)` |
| Inlier oranı | RANSAC inlier sayısı / `M` (mutlaka `M` ile) |
| Reprojection RMS | `sqrt(mean(d_i²))` piksel |
| Dönme hatası | `acos((trace(R_gtᵀ·R_est) − 1) / 2)` derece |
| Öteleme hatası | `‖t_gt − t_est‖` metre; referans yoksa ölçek belirsiz |

**“Eşleşme oranı” tek başına söylenmemeli.** “AI %80 eşleşti” cümlesi, bunun precision mı, recall mı, inlier oranı mı olduğunu söylemez. Öneri: **Recall@5px ana metrik**, yanında **Precision@5px** ve **inlier oranı**; her zaman `N_gt` ve `M` de yazılmalı.

**Eşik seçimi.** Aynı çözünürlükte 3, 5, 10 piksel; farklı çözünürlüklerde köşegenin %0,5–%2’si kullanılabilir; eşik tabloda yazılmalıdır. Benchmark’lardaki `(0,25 m, 2°)` gibi eşikler farklı veri setleri içindir, doğrudan kıyaslanmamalıdır.

**Pose hatası için dürüstlük.** Survey ile ölçülmüş referans poz yoksa mutlak pose hatası raporlanamaz; “check point” reprojeksiyon RMS’i ve manuel nokta hatası raporlanır. Uydurma bir pose hatası verilmez.

### 5.3 Tablo şablonları

Aşağıdaki tablo **doldurulacak bir şablondur; sayılar uydurulmamıştır.**

**Tablo 1 — Fotoğraf bazında eşleşme ve geometri**

| Fotoğraf | Yöntem | N_gt | M | TP@5px | P | R | Inlier/M | RMS (px) | Dönme (°) | Öteleme | Süre (s) |
|---|---|---:|---:|---:|---:|---:|---|---:|---:|---|---:|
| `[foto 01]` | SIFT |  |  |  |  |  |  |  |  |  |  |
| `[foto 01]` | SuperPoint + LightGlue |  |  |  |  |  |  |  |  |  |  |
| `[foto 02]` | SIFT |  |  |  |  |  |  |  |  |  |  |

Yöntemleri karşılaştırırken medyan ve min–maks aralığı kullanılmalı; yalnızca ortalama yetmez ve başarısız fotoğraflar tablodan çıkarılmamalıdır.

## 6. Dört haftalık deney planı

| Hafta | İş | Çıktı | Not |
|---|---|---|---|
| 1 | 10 fotoğrafı seç, nokta protokolünü yaz, 1 fotoğrafta pilot yap | Fotoğraf listesi, ground truth CSV, `τ` kararı | Noktalar algoritma sonucu görülmeden işaretlenir |
| 2 | SIFT (zorunlu); ORB ve AKAZE (opsiyonel) | Klasik sonuç tablosu | Aynı ön işleme, sabit parametre |
| 3 | SuperPoint + LightGlue ve LoFTR (zorunlu); RoMa (opsiyonel) | Öğrenilmiş sonuç tablosu | GPU/Colab; model sürümü sabit |
| 4 | Analiz, hata sınıfları, sunum | Tablolar, figürler, 1 sayfa özet | Tüm fotoğraflar raporlanır |

**Fotoğraf seçimi.** 6 cephe/kolay, 2 avlu/orta, 2 zor (ağaç, insan, büyük değişim) fotoğraf seçilmelidir. Her fotoğrafta en az 10–20 aday nokta bulunmalı ve noktalar modern 360° panoramada görünür olmalıdır.

**İş bölümü.** Bir öğrenci veri/nokta, bir öğrenci kod/deney, bir öğrenci doğrulama/sunum alabilir; noktaları işaretleyen, sonuçları görene kadar eşleştiriciyi çalıştırmamalıdır.

**Başarı ölçütü.** 10 fotoğrafın tamamının işlenmesi, en az 2 (tercihen 3) eşleştiricinin karşılaştırılması ve eksiksiz tablo. “AI klasikten iyi çıktı” bir başarı koşulu değildir; ölçümün kendisi başarıdır. Negatif sonuç da raporlanır.

**Opsiyonel:** 3 fotoğrafta COLMAP nokta bulutu ile PnP, metrik kamera pozu üretir.

## 7. Araçlar ve linkler

| Araç | Ne için? | Kurulum zorluğu | Link |
|---|---|---|---|
| OpenCV | SIFT/ORB/AKAZE, homografi, essential matrix, PnP, RANSAC | Kolay (`pip install opencv-python`) | [docs.opencv.org](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html) |
| COLMAP | SfM/MVS, nokta bulutu ve kamera pozu | Orta; Windows için hazır binary var | [colmap.github.io](https://colmap.github.io/tutorial.html) |
| PyCOLMAP | COLMAP’ı Python’dan kullanma | Kolay–orta (`pip install pycolmap`) | [pycolmap docs](https://colmap.github.io/pycolmap/index.html) |
| hloc | SuperPoint/SuperGlue/LightGlue/LoFTR pipeline | Orta–zor; PyTorch, GPU önerilir | [github.com/cvg/Hierarchical-Localization](https://github.com/cvg/Hierarchical-Localization) |
| Kornia | LoFTR, DISK, LightGlue, geometri | Kolay–orta (`pip install kornia`) | [kornia docs](https://kornia.readthedocs.io/en/latest/applications/image_matching.html) |
| Google Colab | Ücretsiz GPU ile öğrenilmiş modeller | Kolay | [colab.research.google.com](https://colab.research.google.com/) |

**Minimum stack:** OpenCV + Kornia + Colab. 3B model gerekirse COLMAP/PyCOLMAP eklenir; hloc v1.3+ COLMAP’sız çalışır.

**Kurulum dürüstlüğü.** Windows’ta CUDA/PyTorch/Python uyumu en çok zaman kaybettiren yerdir. 10 çift için CPU yeterli olabilir ama öğrenilmiş modeller yavaştır; GPU yoksa Colab’a geçin. Kuruluma iki günden fazla harcamayın.

## 8. Sınırlılıklar ve dürüstlük

- **EXIF yok:** Taramalarda EXIF varsa da tarayıcıya aittir; kamera EXIF’i değildir. Lens, odak uzaklığı ve kırpma bilinmez.
- **Dönem değişimi:** Bina yıkılmış, ağaç büyümüş veya tabela değişmiş olabilir. Eşleşmeme, AI’ın başarısızlığı değil, gerçek değişim olabilir.
- **360° ile düz fotoğraf farkı:** Panorama merkezi eski kameranın durduğu yer değildir; paralaks ve projeksiyon farkı vardır.
- **Tarama kalitesi:** Düşük çözünürlük, moiré, bulanıklık ve “fotoğrafın fotoğrafı” durumu eşleşmeyi zorlaştırır.
- **Manuel noktalar survey-grade değildir:** İnsan hatası vardır; 10 fotoğraf küçük bir örneklemdir. Sonuçlar “bu okulun arşivi için” geçerlidir, genel bir iddia değildir.
- **AI 360’ın arşiv dışı alanı sentetiktir:** Üretilen alan tarihsel kanıt değildir. Değerlendirmede yalnızca gerçek arşiv bölgesi veya gerçek modern 360° kullanılmalı; sentetik alan açıkça etiketlenmelidir.
- **Anket ayrıdır:** Kullanıcı anketi algılanan değer, anlaşılırlık ve beğeni gibi öznel ölçütleri ölçer; nokta eşleştirme teknik doğruluğu ölçer. İkisini tek bir “başarı” sayısına sıkıştırmayın.
- **Etik:** Fotoğraf sahiplerinden izin, kişisel verilerin korunması ve atıf bilgisi unutulmamalıdır.

## 9. Kaynakça

Bu kaynaklar 4 Aralık 2026’da kontrol edilmiştir.

**Fotogrametri ve terminoloji**

1. TKGM, *Fotogrametrik Nirengi ve Dengeleme İşlemleri* — [cbs.tkgm.gov.tr](https://cbs.tkgm.gov.tr/3d/html/2aFotogrametrikNirengiveDengelem.html)
2. Geodelta, *Triangulation and bundle block adjustment* — [geodelta.com](https://www.geodelta.com/en/articles/photogrammetry-triangulation-and-bundle-block-adjustment)
3. PIX4D, *Ground control points* — [pix4d.com](https://www.pix4d.com/blog/why-ground-control-points-important)
4. DergiPark, *3D Modeling of Archeological Artefacts* — [dergipark.org.tr](https://dergipark.org.tr/tr/download/article-file/326173)
5. TDK, *Noktalama İşaretleri* — [tdk.gov.tr](https://tdk.gov.tr/icerik/yazim-kurallari/noktalama-isaretleri-aciklamalar/)
6. OpenStreetMap Wiki, *Photo mapping* — [wiki.openstreetmap.org](https://wiki.openstreetmap.org/wiki/Photo_mapping)

**Yazılım ve dokümantasyon**

7. COLMAP: [Tutorial](https://colmap.github.io/tutorial.html), [Installation](https://colmap.github.io/install.html), [PyCOLMAP](https://colmap.github.io/pycolmap/index.html)
8. OpenCV: [PnP](https://docs.opencv.org/4.x/d5/d1f/calib3d_solvePnP.html), [calib3d](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html), [homography](https://docs.opencv.org/4.x/d1/de0/tutorial_py_feature_homography.html), [SIFT](https://docs.opencv.org/4.x/da/df5/tutorial_py_sift_intro.html), [AKAZE](https://docs.opencv.org/4.x/d8/d30/classcv_1_1AKAZE.html)
9. Kornia, *Image Matching* — [kornia.readthedocs.io](https://kornia.readthedocs.io/en/latest/applications/image_matching.html)
10. hloc, *Hierarchical Localization* — [github.com/cvg/Hierarchical-Localization](https://github.com/cvg/Hierarchical-Localization)

**Makaleler**

11. DeTone vd., *SuperPoint*, CVPR Workshops 2018 — [arXiv:1712.07629](https://arxiv.org/abs/1712.07629)
12. Sarlin vd., *SuperGlue*, CVPR 2020 — [CVF](https://openaccess.thecvf.com/content_CVPR_2020/html/Sarlin_SuperGlue_Learning_Feature_Matching_With_Graph_Neural_Networks_CVPR_2020_paper.html)
13. Sun vd., *LoFTR*, CVPR 2021 — [CVF](https://openaccess.thecvf.com/content/CVPR2021/papers/Sun_LoFTR_Detector-Free_Local_Feature_Matching_With_Transformers_CVPR_2021_paper.pdf)
14. Lindenberger vd., *LightGlue*, ICCV 2023 — [CVF](https://openaccess.thecvf.com/content/ICCV2023/papers/Lindenberger_LightGlue_Local_Feature_Matching_at_Light_Speed_ICCV_2023_paper.pdf)
15. Tyszkiewicz vd., *DISK*, NeurIPS 2020 — [NeurIPS](https://proceedings.neurips.cc/paper_files/paper/2020/hash/a42a596fc71e17828440030074d15e74-Abstract.html)
16. Edstedt vd., *RoMa*, CVPR 2024 — [CVF](https://openaccess.thecvf.com/content/CVPR2024/html/Edstedt_RoMa_Robust_Dense_Feature_Matching_CVPR_2024_paper.html)

**Değerlendirme**

17. *Long-Term Visual Localization Benchmark* — [visuallocalization.net/benchmark](https://www.visuallocalization.net/benchmark)

## 10. Bu projede çalışan prototip

Belgedeki yöntemin elle işaretleme adımı `/noktalama` aracında uygulandı:
arşiv fotoğrafı ile panorama yan yana açılır, fotoğrafın dört köşesi panoramada
TL → TR → BR → BL sırasıyla işaretlenir, fotoğraf canlı olarak perspektifli
şekilde önizlenir. Araç yatay/dikey açıyı, yerel oranı ve köşe sırasının
bozulup bozulmadığını gösterir; sonuç `stitched` verisi olarak kopyalanır.

İlk üç hizalama:

| Fotoğraf | Konum | Ölçülen oran | Fotoğraf oranı |
|---|---|---:|---:|
| Derslikte Sıralar | Örnek Sınıf | 1.77 | 1.71 |
| Tiyatro Kulübü | Konferans Salonu | 1.62 | 1.61 |
| Yemekhane / Tören Alanı | Tören Alanı | 0.86 | 0.98 |

Bu, otomatik eşleştirme değildir; **ground truth üretimidir**. AI eşleştirici
karşılaştırması için 6. bölümdeki deney planı ayrıca uygulanmalıdır. Dört köşe
hizalaması düzlemsel bir görselleştirmedir, 3B rekonstrüksiyon değildir.

Kaynak taramasında “noktalama” standart bir fotogrametri terimi olarak
çıkmadı; literatürde karşılığı **nokta işaretleme**, **nokta atmak** ve
**bağlama/kontrol noktası** olarak geçiyor. Prototip bu adımı dört köşe
homografisiyle uygular. İlk sürümde dört tıklama aynı düzlemde değilse görüntü
köşegen boyunca katlanıyordu; araç artık noktaları en iyi düzleme izdüşürüp
köşe sırasını onarıyor, böylece katlanma oluşmuyor.
