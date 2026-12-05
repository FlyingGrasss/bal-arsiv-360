// BAL Arşiv 360 — 3B tur içinde gösterilen arşiv fotoğrafları.
//
// 3B katmanda yalnızca `stitched` alanı olan fotoğraflar görünür. `stitched.corners`
// fotoğrafın TL, TR, BR, BL köşelerinin dünya yönleridir (birim vektör).
//
// En kolay hizalama yolu:
// 1. `pnpm dev` çalışırken /noktalama adresini aç.
// 2. Fotoğrafı ve panoramayı seç, dört köşeyi sırayla tıkla.
// 3. "Kopyala" ile çıkan `stitched` bloğunu bu dosyadaki kayda yapıştır.
//
// `position` eski/elle yerleştirme alanıdır; artık 3B katmanda kullanılmıyor.
// Hizalanmamış fotoğraflar turun sağ alt köşesindeki arşiv şeridinde görünür.
//
// Yeni kayıt eklemek için:
// 1. display.webp, preview.webp ve thumb.webp dosyalarını public/archive/<id>/ altına koy.
// 2. Aşağıdaki diziye bir ArchivePhoto nesnesi ekle.
// 3. `location` = lib/tour-data.ts içindeki `locations` dizisinin 0 tabanlı indeksi.
// 4. `aspect` = görselin genişlik / yükseklik oranı.
//
// title, note ve credit alanları TR/EN yazılır. Dosya UTF-8'dir.

export type LocalizedString = { tr: string; en: string };

export type ArchiveCorner = { x: number; y: number; z: number };

export type ArchivePhoto = {
  id: string;
  location: number; // lib/tour-data.ts içindeki locations dizisinin 0 tabanlı indeksi
  /** Eski elle yerleştirme; 3B katmanda kullanılmıyor. */
  position?: { x: number; y: number; z: number };
  image: string; // "/archive/<id>/display.webp"
  aspect: number; // genişlik / yükseklik
  width?: number; // isteğe bağlı dünya genişliği; varsayılan 0.6
  title: LocalizedString;
  year: string;
  note: LocalizedString;
  credit?: LocalizedString;
  hidden?: boolean;
  /** Dört köşe işaretlemesi; varsa fotoğraf panoramaya perspektifli oturtulur. */
  stitched?: {
    corners: [ArchiveCorner, ArchiveCorner, ArchiveCorner, ArchiveCorner];
    opacity?: number;
  };
};

export const archivePhotos: ArchivePhoto[] = [
  {
    id: "ana-bina-girisi",
    location: 0,
    position: { x: -2.8, y: 0.25, z: -0.2 },
    image: "/archive/ana-bina-girisi/display.webp",
    aspect: 1.5275,
    title: { tr: "Ana Bina Girişi", en: "Main Building Entrance" },
    year: "Tarih bilinmiyor",
    note: {
      tr: "Ana bina girişi, palmiye ağacı ve Atatürk büstü. Fotoğrafın çekim yılı arşiv kaydında belirtilmemiş.",
      en: "The main building entrance with a palm tree and the Atatürk bust. The exact year is not recorded in the archive.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
  },
  {
    id: "ana-bina-bahce",
    location: 39,
    position: { x: 1.6, y: 0.35, z: -2.5 },
    image: "/archive/ana-bina-bahce/display.webp",
    aspect: 1.561,
    title: { tr: "Ana Bina ve Bahçe", en: "Main Building and Garden" },
    year: "Tarih bilinmiyor",
    note: {
      tr: "Ana binanın bahçeye bakan cephesi ve palmiyeler. Arşivde yılı belirtilmeden yer alıyor.",
      en: "The garden-facing façade of the main building and its palm trees. The archive does not record a year.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
  },
  {
    id: "yemekhane-toren",
    location: 42,
    position: { x: -1.8, y: 0.3, z: -2.4 },
    image: "/archive/yemekhane-toren/display.webp",
    aspect: 0.9842,
    title: {
      tr: "Yemekhane, Ana Bina ve Tören Alanı",
      en: "Dining Hall, Main Building and Ceremony Area",
    },
    year: "Tarih bilinmiyor",
    note: {
      tr: "Yemekhane, ana bina ve tören alanı bir arada. Renkli baskı, arşivde yılı belirtilmeden yer alıyor.",
      en: "The dining hall, main building and ceremony area together. This colour print is held without a recorded year.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
    stitched: {
      corners: [
        { x: -0.5841, y: 0.2708, z: -0.7652 },
        { x: -0.2058, y: 0.3258, z: -0.9228 },
        { x: -0.2126, y: -0.2024, z: -0.9559 },
        { x: -0.5962, y: -0.1664, z: -0.7854 },
      ],
    },
  },
  {
    id: "kampus-yolu",
    location: 10,
    position: { x: 0.5, y: 0.2, z: -2.9 },
    image: "/archive/kampus-yolu/display.webp",
    aspect: 1.561,
    title: { tr: "Kampüs Yolu", en: "Campus Road" },
    year: "Tarih bilinmiyor",
    note: {
      tr: "Ağaçların gölgelediği kampüs yolu. Yürüyüş yönü ve yıl arşiv kaydında doğrulanmadı.",
      en: "The tree-lined campus road. The direction and year have not been verified in the archive record.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
  },
  {
    id: "koru-cardak",
    location: 20,
    position: { x: -2.0, y: 0.15, z: -2.2 },
    image: "/archive/koru-cardak/display.webp",
    aspect: 1.5826,
    title: { tr: "Koru ve Çardak", en: "Grove and Gazebo" },
    year: "Tarih bilinmiyor",
    note: {
      tr: "Korudaki çardak ve çevresi. Fotoğrafın yılı arşivde belirtilmemiş.",
      en: "The gazebo in the grove and its surroundings. The archive does not record a year.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
  },
  {
    id: "derslik",
    location: 17,
    position: { x: 1.4, y: 0.4, z: -2.6 },
    image: "/archive/derslik/display.webp",
    aspect: 1.707,
    title: {
      tr: "Derslikte Sıralar ve Öğrenciler",
      en: "Desks and Students in a Classroom",
    },
    year: "Tarih bilinmiyor",
    note: {
      tr: "Sıralar ve öğrencilerle bir derslik. Arşiv kaydında yıl ve derslik bilgisi yok.",
      en: "A classroom with desks and students. The archive record does not include a year or room number.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
    stitched: {
      corners: [
        { x: -0.4781, y: 0.4167, z: -0.7731 },
        { x: 0.3785, y: 0.4258, z: -0.8218 },
        { x: 0.416, y: -0.1036, z: -0.9034 },
        { x: -0.5242, y: -0.0797, z: -0.8479 },
      ],
    },
  },
  {
    id: "ogretmenler-1970ler",
    location: 15,
    position: { x: -1.5, y: 0.5, z: -2.4 },
    image: "/archive/ogretmenler-1970ler/display.webp",
    aspect: 1.2879,
    title: {
      tr: "70'li Yıllar ve Öğretmenlerimiz",
      en: "The 1970s and Our Teachers",
    },
    year: "1970'ler",
    note: {
      tr: "1970'li yıllarda öğretmenlerimiz. Yıl bilgisi arşiv dosya adına dayanıyor.",
      en: "Our teachers in the 1970s. The date comes from the archive file name.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
  },
  {
    id: "voleybol-1983",
    location: 40,
    position: { x: 0.8, y: 0.3, z: -2.7 },
    image: "/archive/voleybol-1983/display.webp",
    aspect: 1.7778,
    title: { tr: "Voleybol Takımı, 1983–84", en: "Volleyball Team, 1983–84" },
    year: "1983–84",
    note: {
      tr: "1983–84 Türkiye Şampiyonu voleybol takımı; 1984 Berlin Gençlik Olimpiyatları'nda ikincilik. Bilgi arşiv dosya adına dayanıyor.",
      en: "The volleyball team that won the 1983–84 Turkish championship and placed second at the 1984 Berlin Youth Olympics. The information comes from the archive file name.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
  },
  {
    id: "tiyatro-1960lar",
    location: 43,
    position: { x: -1.1, y: 0.25, z: -2.6 },
    image: "/archive/tiyatro-1960lar/display.webp",
    aspect: 1.6077,
    title: { tr: "Tiyatro Kulübü, 1960'lar", en: "Theatre Club, 1960s" },
    year: "1960'lar",
    note: {
      tr: "1960'lı yıllarda tiyatro kulübü. Yıl bilgisi arşiv dosya adına dayanıyor.",
      en: "The theatre club in the 1960s. The date comes from the archive file name.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
    stitched: {
      corners: [
        { x: -0.2485, y: 0.2786, z: -0.9277 },
        { x: 0.4861, y: 0.267, z: -0.8321 },
        { x: 0.4969, y: -0.1768, z: -0.8496 },
        { x: -0.2506, y: -0.2159, z: -0.9437 },
      ],
    },
  },
  {
    id: "su-kulesi",
    location: 28,
    position: { x: 1.2, y: 0.45, z: -2.5 },
    image: "/archive/su-kulesi/display.webp",
    aspect: 1.567,
    title: { tr: "Su Kulesinden Kampüs", en: "Campus from the Water Tower" },
    year: "Tarih bilinmiyor",
    note: {
      tr: "Su kulesinden kampüs binalarına bakış. Fotoğrafın çekim yılı arşivde belirtilmemiş.",
      en: "A view of the campus buildings from the water tower. The archive does not record the year.",
    },
    credit: { tr: "BAL Arşivi", en: "BAL Archive" },
  },
];
