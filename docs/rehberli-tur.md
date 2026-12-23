# Rehberli tur

Turdaki **Rehberli tur** düğmesi kampüsü kendiliğinden gezdirir: kamera okları
izleyerek yürür, her durakta anlatılan şeye döner ve anlatım bitene kadar orada
bekler. Diller: Türkçe, İngilizce, Almanca, Fransızca.

## Ses kaydı eklemek

1. Durağın metnini `content/guided-tour.ts` dosyasından okuyun (`segments[].text`).
   Bir durağın bütün cümleleri **tek dosyada**, sırayla kaydedilir.
2. Dosyayı `public/audio/guide/<dil>/<durak id>.mp3` olarak kaydedin:
   `public/audio/guide/tr/giris.mp3`, `public/audio/guide/de/giris.mp3` …
   (`mp3`, `m4a`, `ogg`, `wav` olur; iPhone için `mp3` veya `m4a` seçin.)
3. Siteyi yeniden derleyin. Koda dokunmak gerekmez.

Durak id'leri: `giris`, `konferans`, `toren`, `b-blok`, `robotik`, `matematik`,
`dortyol`, `bilgisayar`, `tarihce`, `sinif`, `hol`, `atolyeler`, `spor`, `veda`.

Kayıtlar parça parça eklenebilir. Kaydı olmayan durağı ziyaretçinin cihazındaki
bilgisayar sesi okur; cihazda o dil yoksa yalnızca altyazı akar.

Kamera cümle geçişlerini metin uzunluğundan tahmin eder. Kayma olursa durağa
cümlelerin başladığı saniyeleri yazın: `cues: { tr: [0, 6.5] }`.

## Metinler ve rota

- Metinler **taslaktır**; panoramalarda görünenlere ve arşiv fotoğraflarının
  başlıklarına dayanır. Kayıttan önce okul onayı ve dil kontrolü gerekir.
- Durak sırası `guideStops` dizisinin sırasıdır. Aradaki yürüyüş, `lib/tour-data.ts`
  içindeki oklardan en kısa yol olarak hesaplanır.
- `look.u` / `look.v`, panorama görselindeki konumdur (0–1); `photo` arşiv kimliğidir.

## VR

Tur VR modunda da çalışır. Aşağı bakınca dil seçimi görünür; düz ekrandaki tur
sürerken gözlük düğmesiyle VR'a geçilirse anlatım kaldığı yerden devam eder.
Kamera baş hareketine bırakılır: anlatılan yer görüş dışındaysa görüntü kısa bir
an kararır ve sahne o yöne çevrilmiş olarak açılır (mide bulantısını önlemek için).

## Kod

- `lib/guide-engine.ts`: akış, kamera, ses ve altyazı zamanlaması
- `components/guide/GuideScene.tsx`: kamera ve panoramalar arası yürüyüş geçişi
- `components/guide/GuideOverlay.tsx`: dil seçimi, altyazı, düğmeler
- `components/guide/GuideVr.tsx`: gözlük içi altyazı, fotoğraf, düğmeler ve sahne çevirme
- `lib/guide-recordings.ts`: var olan kayıtların listesi (derleme sırasında)
