# Referanslar

Bu belge, eski arşiv fotoğraflarını güncel 360° panoramaya hizalama, düzlem homografisiyle yerleştirme ve eski/yeni görünüm arasındaki görünür farkı yorumlama yöntemimizin dayandığı kaynakları toplar. Kaynaklar dört grupta ele alındı: klasik ve öğrenilmiş özellik eşleştirme (1–4), değerlendirme ve düzlem geometrisi (5–6), değişim ölçümü (7) ve arşiv malzemesinin sayısallaştırılması (8). Yedi hakemli makale ve bir resmî kurum kılavuzu kullanıldı; tüm bağlantılar 13 Aralık 2026'da HTTP 200 ile doğrulandı.

## 1. SIFT — ölçekten bağımsız özellikler

**Künye:** David G. Lowe, “Distinctive Image Features from Scale-Invariant Keypoints,” *International Journal of Computer Vision* 60(2), 2004, s. 91–110.  
**Bağlantı:** <https://www.cs.ubc.ca/~lowe/papers/ijcv04.pdf>  
**Neden ilgili:** SIFT dedektörü ve tanımlayıcısının ölçek, dönme ve kısmi ışık değişimine dayanıklılığını, oran testiyle eşleştirmeyi ve RANSAC ile geometri doğrulamayı tanımlayan temel çalışmadır.  
**Bu projede nasıl kullanıldı:** İlk otomatik hizalama denemesinde SIFT + Lowe oran testi + RANSAC homografi kullandık; 33 fotoğrafın tamamı sıkı geometri kontrolünde düşük/eşleşmesiz çıktı. Bu, SIFT'in kendi başına kötü olduğunu değil, arşiv baskılarında tekrarlanabilir anahtar nokta ve ortak doku bulunmadığını gösterdi; bu yüzden SIFT'i yalnızca karşılaştırma taban çizgisi olarak tutuyoruz.

## 2. ORB — hızlı ikili tanımlayıcı

**Künye:** Ethan Rublee, Vincent Rabaud, Kurt Konolige, Gary Bradski, “ORB: An Efficient Alternative to SIFT or SURF,” *ICCV 2011*, s. 2564–2571. DOI: 10.1109/ICCV.2011.6126544.  
**Bağlantı:** <https://sites.cc.gatech.edu/classes/AY2024/cs4475_summer/images/ORB_an_efficient_alternative_to_SIFT_or_SURF.pdf>  
**Neden ilgili:** FAST köşe dedektörünü yönelimli BRIEF tanımlayıcısıyla birleştirerek SIFT'e göre iki mertebe hızlı, ikili ve lisans kısıtı olmayan bir alternatif sunar; hız/doğruluk ödünleşimini anlamak için standart referanstır.  
**Bu projede nasıl kullanıldı:** ORB'yi aynı arşiv çiftlerinde denedik; aday çift üretilemedi (0 çift). Hız burada avantaj değil: baskıdaki bulanıklık, parlama ve perspektif bozulması ikili tanımlayıcının eşleşme sinyalini tüketiyor. ORB'yi SIFT'e karşı hız/kararlılık kontrolü olarak raporluyoruz, birincil yöntem olarak değil.

## 3. LoFTR — dedektörsüz yoğun eşleştirme

**Künye:** Jiaming Sun, Zehong Shen, Yuang Wang, Hujun Bao, Xiaowei Zhou, “LoFTR: Detector-Free Local Feature Matching with Transformers,” *CVPR 2021*.  
**Bağlantı:** <https://arxiv.org/abs/2104.00680>  
**Neden ilgili:** Anahtar nokta dedeksiyonunu atlayıp kaba seviyede yoğun, ince seviyede rafine eşleşmeler üretir; özellikle düşük dokulu ve tekrarlı sahnelerde dedektör tabanlı yöntemlerin tıkandığı yerde alternatif sunar.  
**Bu projede nasıl kullanıldı:** LoFTR'yi denedik; eski fotoğraf modern karenin içinde küçük, parlamalı bir baskı olduğu ve ortak sahne dokusu az olduğu için otomatik hizalama üretmedi. “Düşük doku” avantajı, tarihsel baskıdaki bulanıklık ve ölçek farkıyla birleşince beklenen kazancı vermedi; bu sonuç dört köşe homografisine geçişimizin gerekçelerinden biridir.

## 4. LightGlue — öğrenilmiş eşleştirici

**Künye:** Philipp Lindenberger, Paul-Edouard Sarlin, Marc Pollefeys, “LightGlue: Local Feature Matching at Light Speed,” *ICCV 2023*.  
**Bağlantı:** <https://arxiv.org/abs/2306.13643>  
**Neden ilgili:** SuperGlue'nun dikkat tabanlı eşleştirmesini hız ve doğruluk açısından iyileştirir; zor çiftlerde daha fazla, kolay çiftlerde daha az hesap yapar ve SIFT/DISK/SuperPoint özellikleriyle çalışabilir.  
**Bu projede nasıl kullanıldı:** DISK + LightGlue kombinasyonunu denedik; matcher hızlı ve kararlı olmasına rağmen arşiv çiftlerinde güvenilir homografi çıkmadı. Bu, sorunun eşleştirici kalitesi değil, iki görüntü arasında yeterli ortak ve tekrarlanabilir yapı bulunmaması olduğunu gösterdi; LightGlue'yu “daha iyi matcher denendi, sınır veri” argümanının kanıtı olarak kullanıyoruz.

## 5. HPatches — tanımlayıcı değerlendirme ve alan kayması

**Künye:** Vassileios Balntas, Karel Lenc, Andrea Vedaldi, Krystian Mikolajczyk, “HPatches: A Benchmark and Evaluation of Handcrafted and Learned Local Descriptors,” *CVPR 2017*.  
**Bağlantı:** <https://arxiv.org/abs/1704.05939>  
**Neden ilgili:** Yerel tanımlayıcıları homografi tabanlı görünüm ve ışık değişimi dizileriyle, tanımlanmış protokoller üzerinden karşılaştırır; benchmark başarısının uygulama alanına doğrudan taşınmadığını gösterir.  
**Bu projede nasıl kullanıldı:** HPatches'in düzlemsel homografi kurgusu, bizim dört köşe modelimizle aynı geometriyi kullanır; ancak bizim çiftlerimizde ground-truth homografi yok, elle işaretlenen dört köşe referans üretiyor. Bu kaynak, SIFT/ORB'nin benchmark sayılarına güvenip “arşivde de çalışır” demememiz gerektiğini ve kendi küçük, etiketli deney setimizi kurmamızın nedenini destekliyor.

## 6. Liebowitz & Zisserman — düzlem rektifikasyonu

**Künye:** David Liebowitz, Andrew Zisserman, “Metric Rectification for Perspective Images of Planes,” *CVPR 1998*, s. 482–488.  
**Bağlantı:** <https://www.robots.ox.ac.uk/~vgg/publications/1998/Liebowitz98/liebowitz98.pdf>  
**Neden ilgili:** Perspektifli bir düzlem görüntüsünden açı ve uzunluk oranı gibi metrik büyüklükleri geri kazanmanın geometrisini ve algoritmasını verir; dik açı ve bilinen uzunluk oranı gibi kısıtlarla rektifikasyonu tanımlar.  
**Bu projede nasıl kullanıldı:** Tek tıkla yüzeye oturtma prototipinde kullanıcının seçtiği duvar/pano düzlemine, fotoğrafın en-boy oranında bir dörtgen kurup dört köşeyi homografiyle eşliyoruz. Liebowitz–Zisserman, bunun “metrik rektifikasyon” değil, düzlem varsayımına dayalı projektif yerleştirme olduğunu sınırlamak için referans: gerçek ölçü iddiası için dik açı/uzunluk kısıtı gerekir. f090 gibi bina görünümlerinde düzlem modeli fotoğrafı afiş gibi gösterdiği için bu yöntemi kullanmıyoruz.

## 7. Khelifi & Mignotte — değişim ölçümünün sınırları

**Künye:** Lazhar Khelifi, Max Mignotte, “Deep Learning for Change Detection in Remote Sensing Images: Comprehensive Review and Meta-Analysis,” *IEEE Access* 8, 2020, s. 126385–126400.  
**Bağlantı:** <https://arxiv.org/abs/2006.05612>  
**Neden ilgili:** Uzaktan algılama görüntülerinde derin öğrenmeli değişim tespiti yöntemlerini, eğitim stratejilerini ve değerlendirme sorunlarını sistematik olarak tarar; hizalama, etiket ve veri seti önyargısının sonucu nasıl etkilediğini gösterir.  
**Bu projede nasıl kullanıldı:** Eski/yeni görünüm arasındaki farkı “değişim yüzdesi” olarak değil, hizalama sonrası görsel diff ve nitel yorum olarak sunuyoruz. Değişim tespiti literatürü önceden hizalanmış çiftler ve etiketli veri varsayar; bizde 360° merkezi ile eski kamera merkezi farklı olduğundan paralaks ve hizalama hatası gerçek değişimle karışır. Ham piksel farkından otomatik yüzde üretmiyoruz; yalnızca f090 için manuel bina maskesiyle tek vaka ölçtük. Bu kaynak, ölçümü ihtiyatlı çerçevelememizin dayanağı.

## 8. FADGI — kültürel miras sayısallaştırma kılavuzu

**Künye:** FADGI Still Image Working Group (ed. Thomas Rieger vd.), “Technical Guidelines for Digitizing Cultural Heritage Materials: Third Edition,” Federal Agencies Digital Guidelines Initiative, Mayıs 2023.  
**Bağlantı:** <https://digitizationguidelines.gov/guidelines/digitize-technical.html>  
**Neden ilgili:** Fotoğraf baskısı ve negatifleri de kapsayan; çözünürlük, ton, renk, aydınlatma ve dijitalleştirme kalitesi için resmî ABD kurumlar arası ortak en iyi uygulama rehberidir.  
**Bu projede nasıl kullanıldı:** Girdilerimiz arşiv taraması değil, çoğu zaman sergi panosundaki bir baskının yeniden fotoğraflanması; bu yüzden parlama, perspektif, düşük çözünürlük ve renk kayması var. FADGI'yi bu kalite farkını sınır olarak belgelemek ve gelecekte düzgün tarama önerisi vermek için kullanıyoruz; mevcut görüntüleri “arşiv standardında dijitalleştirilmiş” saymıyoruz.

---

**Kısa sonuç:** Klasik ve öğrenilmiş matcher'lar (1–4) arşiv baskılarında otomatik hizalama üretmedi; HPatches (5) bunun veri/alan kaymasıyla açıklanabileceğini, Liebowitz–Zisserman (6) düzlem varsayımının sınırlarını, Khelifi–Mignotte (7) değişim ölçümünün hizalama ve etiket gerektirdiğini, FADGI (8) ise girdi kalitesinin neden kritik olduğunu gösteriyor. Bu nedenle üretim yöntemimiz, dört köşe homografisi ve tek tıkla yüzeye oturtma prototipiyle sınırlı tutuluyor.
