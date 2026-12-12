# Açı İşaretleme, Otomatik Hizalama ve Kapsama

Bu not, arşiv fotoğraflarının 360° turdaki yönünü belirleme ve bunu ölçülebilir
bir proje çıktısına dönüştürme işini anlatır.

## 1. Manuel açı işaretleme (`/etiketle`)

`pnpm dev` çalışırken `/etiketle` sayfasını açın.

1. Soldan fotoğrafı, sağdan tur konumunu seçin.
2. Panoramayı fotoğrafın çekildiği yöne çevirin.
3. **A** ile o anki yatay yönü (`yaw`), dikey yönü (`pitch`) ve açıklığı
   (`span`) kaydedin. `[` / `]` açıklığı 5° değiştirir.
4. Kayıtlar `content/photo-angles.json` dosyasına yazılır; yayındaki sürümde
   tarayıcıda tutulur ve **Açıları indir** ile JSON olarak alınır.

Biçim:

```json
{
  "f090": {
    "location": 42,
    "yaw": 182.4,
    "pitch": 2.1,
    "span": 60,
    "source": "manual"
  }
}
```

- `yaw`: dünya koordinatında yatay yön, 0–360°.
- `pitch`: dikey yön, −90–90°.
- `span`: fotoğrafın varsayılan yatay görüş açısı; gerçek FOV değil, kullanıcı
  tahminidir. Varsayılan 60°.
- `source`: `manual` veya deneysel `auto`.

Yayındaki sürümde API kapalıdır. İndirilen dosyayı
`content/photo-angles.json` olarak kaydedip commit edin.

## 2. Kapsama raporu

```bash
pnpm coverage:report
```

`docs/kapsama.md` dosyasına şunları yazar:

- Konuma atanmış fotoğraf sayısı ve 44 konumdan kaçının kapsandığı.
- Açısı kaydedilmiş fotoğraf ve konum sayısı.
- Her konum için açı aralıklarının birleşimi / 360° = **açısal kapsama**.
- 44 konum üzerinden ortalama kapsama.

Açısal kapsama, aynı yönü gösteren fotoğrafların üst üste binmesini hesaba
katar; bu yüzden fotoğraf sayısından daha dürüst bir ölçüdür. `span` gerçek FOV
olmadığı için sonuç yaklaşıktır.

## 3. Otomatik hizalama denemesi

```bash
pnpm align:photos
```

`scripts/align_photos.py` her atanmış fotoğraf için:

1. Panorama önizlemesinde 20° adımlarla yaw taraması yapar.
2. SIFT + oran testi + RANSAC homografi ile aday eşleşmeleri çıkarır.
3. Orta çözünürlüklü panoramada ±15° / 5° adımlarla hassaslaştırır.
4. Homografinin alanı, kenar uzunluğu ve eski fotoğraf üzerindeki inlier
   dağılımını kontrol eder; küçük/tekrarlı yamalara oturan sahte eşleşmeleri
   reddeder.

Çıktılar:

- `content/photo-alignments.json` — yaw, açıklık, inlier sayısı, güven.
- `docs/hizalama-sonuclari.md` — özet ve tablo.
- `docs/alignment-previews/` — eşleşme görselleri.

**Mevcut sonuç:** 33 atanmış fotoğrafın tamamı denendi; sıkı geometri kontrolünden sonra **0 yüksek, 0 orta, 33 düşük/eşleşmesiz** sonuç çıktı. SIFT tabanlı otomatik yöntem bu arşivde tek başına kullanılamaz; manuel açı kaydı ground truth'tur.

Daha güçlü bir karşılaştırma için SuperPoint+LightGlue veya LoFTR (Colab/GPU)
denenebilir; yine de her sonuç insan tarafından doğrulanmalıdır.

## 4. Veri yeterliliği

- 90 katalog görseli: 57 fotoğraf, 23 panel, 8 logo, 2 tarama.
- 33 fotoğraf 17 konuma atanmış (%38,6 konum kapsaması); 25 atlanmış,
  32 henüz etiketlenmemiş.
- Grup portreleri, panel fotoğrafları, logolar ve tekrarlar ayıklandığında
  yaklaşık **15–25 kullanılabilir sahne çifti** kalır.

Bu, bir TÜBİTAK 2204 projesi için **yöntem karşılaştırması + vaka çalışması**
olarak yeterlidir:

- 15 fotoğraf için manuel açı ground truth'u,
- aynı 15 fotoğrafta otomatik yaw/inlier başarısı,
- 44 konum üzerinden kapsama,
- seçili 10–15 çiftte manuel/semantik maskeyle değişim yüzdesi.

Kampüsün tamamı için istatistiksel genelleme veya “AI her fotoğrafın açısını
bulur” iddiası için yeterli değildir. Değişim yüzdesi ham piksel farkıyla
ölçülmemelidir; bina/bitki/gökyüzü maskeleri veya manuel işaretleme gerekir.
Bina durumu (yıkılmış / kullanım dışı / faal) ayrı bir manuel etiket alanıdır;
bu raporda henüz yoktur.
