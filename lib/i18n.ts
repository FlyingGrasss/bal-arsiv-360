import type { Locale, Mode } from "@/lib/scenes";

const tr = {
  brand: "BAL",
  brandSuffix: "Zaman Laboratuvarı",
  kicker: "1950'ler–1980'ler arşiv deneyi",
  title: "Aynı fotoğraf, üç farklı bakış.",
  subtitle:
    "Arşivdeki bir fotoğrafı düz bir sergi, tematik bir 360 sahne ve AI ile genişletilmiş bir 360 panorama ile karşılaştırın.",
  language: "Dil",
  turkish: "Türkçe",
  english: "English",
  method: "Yöntem",
  close: "Kapat",
  start: "İncelemeye Başla",
  intro: {
    eyebrow: "Karşılaştırma prototipi",
    title: "Aynı fotoğraf, üç farklı bakış.",
    lead: "Bu laboratuvar, aynı arşiv fotoğrafını üç ayrı sunumla gösterir. Amaç hangisinin okulun hafızasını en iyi taşıdığını görmek.",
    modes: [
      {
        title: "Sergi",
        text: "Düz fotoğraf. En okunaklı, en hafif görünüm. Arşiv görüntüsü olduğu gibi kalır.",
      },
      {
        title: "Portal 360",
        text: "Fotoğraf, tasarlanmış bir 360 arka planın içinde durur. Çevresi arşiv görüntüsü değil; bir sahnelemedir.",
      },
      {
        title: "AI 360",
        text: "Arşiv fotoğrafı doğru açıyla 2:1 tuvale yerleştirilir; çevresi ücretsiz bir AI inpainting modeliyle üretilir. Merkez arşivden, çevre yapay zekâdan.",
      },
    ],
    note: "Arşiv notu: Tarih ve yer bilgileri dosya adlarına ve arşiv kayıtlarına dayanır. Doğrulanmamış kayıtlar “tarih bilinmiyor” olarak işaretlenir.",
    rights:
      "Yayın öncesi kurum izni, fotoğraf hakları ve kişi mahremiyeti kontrolü gerekir. Bu bir karşılaştırma prototipidir; nihai sergi değildir.",
  },
  view: {
    label: "Görünüm",
    modes: {
      exhibit: {
        label: "Sergi",
        badge: "Düz arşiv",
        note: "Fotoğraf, arşivdeki hâliyle. En okunaklı ve en hafif görünüm.",
        info: "Düz görünümde fotoğrafın tamamı görünür; sürükleyerek ve yakınlaştırarak inceleyebilirsiniz.",
      },
      portal: {
        label: "Portal 360",
        badge: "Tematik 360",
        note: "Fotoğrafın çevresi, arşivde olmayan alanları taklit etmemek için tasarlanmış bir arka plan. Arşiv görüntüsü yalnızca merkezdeki fotoğraf.",
        info: "Portal 360, fotoğrafı bir sahne içine yerleştirir. Döndüğünüzde gördüğünüz çevre arşiv görüntüsü değil, tematik bir arka plandır.",
      },
      ai360: {
        label: "AI 360",
        badge: "AI ile genişletildi",
        pendingBadge: "AI 360 · bekliyor",
        note: "Merkezdeki fotoğraf arşivden; çevresi ücretsiz bir AI inpainting modeliyle üretildi. Bu görüntü tarihsel bir kayıt değil, bir yorumdur.",
        info: "AI 360, fotoğrafı 2:1 ekvirectangular tuvale yerleştirir ve görünmeyen çevreyi üretir. Döndüğünüzde gördüğünüz alanların çoğu yapay zekâ tarafından oluşturulmuştur.",
      },
    },
  },
  controls: {
    zoomIn: "Yakınlaştır",
    zoomOut: "Uzaklaştır",
    reset: "Sıfırla",
    fit: "Tamamını gör",
    fill: "Ekranı doldur",
    rotateLeft: "Sola bak",
    rotateRight: "Sağa bak",
    rotateUp: "Yukarı bak",
    rotateDown: "Aşağı bak",
    motionOn: "Telefonu çevir",
    motionOff: "Hareketi kapat",
    motionDenied:
      "Hareket izni verilmedi. Fotoğrafı sürükleyerek bakabilirsiniz.",
    motionUnsupported:
      "Bu cihaz hareket sensörü bildirmiyor. Fotoğrafı sürükleyerek bakabilirsiniz.",
    motionHint: "Telefonu çevirdikçe görünüm hareket eder.",
    dragHint: "Sürükle: etrafına bak · Tekerlek veya pinch: yakınlaş",
    flatHint: "Sürükle: fotoğrafta gezin · Tekerlek veya pinch: yakınlaş",
    keyboardHint: "Klavye: oklar ile bak, + / − ile yakınlaş, 0 ile sıfırla.",
    openCaption: "Fotoğraf bilgisini aç",
    closeCaption: "Fotoğraf bilgisini kapat",
  },
  caption: {
    chapter: "Bölüm",
    date: "Tarih",
    credit: "Kaynak",
    scene: "Sahne",
    scenes: "Sahneler",
    previous: "Önceki sahne",
    next: "Sonraki sahne",
    archiveNote: "Arşiv kaydı",
  },
  errors: {
    image: "Görüntü yüklenemedi.",
    imageHelp: "Bağlantıyı kontrol edip yeniden deneyin.",
    webgl: "3B görünüm bu cihazda açılamadı. Düz fotoğraf gösteriliyor.",
    ai360Missing: "Bu sahne için AI 360 henüz üretilmedi. Portal 360 gösteriliyor.",
    ai360Error: "AI 360 görüntüsü yüklenemedi.",
    retry: "Yeniden dene",
  },
  loading: "Görüntü yükleniyor…",
  prototype: "Karşılaştırma prototipi",
};

export type Dictionary = typeof tr;

const en: Dictionary = {
  brand: "BAL",
  brandSuffix: "Time Laboratory",
  kicker: "An archive experiment, 1950s–1980s",
  title: "One photograph, three ways of looking.",
  subtitle:
    "Compare one archive photograph as a flat exhibit, a thematic 360 scene, and an AI-extended 360 panorama.",
  language: "Language",
  turkish: "Türkçe",
  english: "English",
  method: "Method",
  close: "Close",
  start: "Start exploring",
  intro: {
    eyebrow: "Comparison prototype",
    title: "One photograph, three ways of looking.",
    lead: "This laboratory shows the same archive photograph in three different presentations. The goal is to see which one carries the school's memory best.",
    modes: [
      {
        title: "Exhibit",
        text: "The flat photograph. The clearest, lightest view. The archive image stays as it is.",
      },
      {
        title: "Portal 360",
        text: "The photograph sits inside a designed 360 background. The surroundings are not archive imagery; they are a staging.",
      },
      {
        title: "AI 360",
        text: "The archive photograph is placed at its correct angle on a 2:1 canvas; the surroundings are generated with a free AI inpainting model. Centre archival, surroundings AI.",
      },
    ],
    note: "Archive note: dates and places are based on file names and archive records. Unverified records are marked “date unknown”.",
    rights:
      "Institutional permission, image rights, and personal privacy must be checked before publication. This is a comparison prototype, not the final exhibition.",
  },
  view: {
    label: "View",
    modes: {
      exhibit: {
        label: "Exhibit",
        badge: "Flat archive",
        note: "The photograph as it is held in the archive. The clearest and lightest view.",
        info: "The flat view shows the whole photograph; drag and zoom to inspect it.",
      },
      portal: {
        label: "Portal 360",
        badge: "Thematic 360",
        note: "The area around the photograph is a designed background, not a claim about missing archive content. Only the central photograph is archival.",
        info: "Portal 360 places the photograph inside a scene. When you turn, the surroundings you see are a thematic background, not archive imagery.",
      },
      ai360: {
        label: "AI 360",
        badge: "AI-extended",
        pendingBadge: "AI 360 · pending",
        note: "The central photograph is archival; the surroundings were generated with a free AI inpainting model. This is an interpretation, not a historical record.",
        info: "AI 360 places the photograph on a 2:1 equirectangular canvas and generates the unseen surroundings. Most of what you see when you turn is AI-generated.",
      },
    },
  },
  controls: {
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    reset: "Reset",
    fit: "Fit whole photo",
    fill: "Fill screen",
    rotateLeft: "Look left",
    rotateRight: "Look right",
    rotateUp: "Look up",
    rotateDown: "Look down",
    motionOn: "Use phone motion",
    motionOff: "Stop motion",
    motionDenied: "Motion permission was not granted. Drag the photograph to look around.",
    motionUnsupported: "This device does not report motion sensors. Drag the photograph to look around.",
    motionHint: "Turning the phone moves the view.",
    dragHint: "Drag: look around · Wheel or pinch: zoom",
    flatHint: "Drag: move around the photo · Wheel or pinch: zoom",
    keyboardHint: "Keyboard: arrows to look, + / − to zoom, 0 to reset.",
    openCaption: "Open photo information",
    closeCaption: "Close photo information",
  },
  caption: {
    chapter: "Chapter",
    date: "Date",
    credit: "Credit",
    scene: "Scene",
    scenes: "Scenes",
    previous: "Previous scene",
    next: "Next scene",
    archiveNote: "Archive record",
  },
  errors: {
    image: "The image could not be loaded.",
    imageHelp: "Check the connection and try again.",
    webgl: "The 3D view could not start on this device. Showing the flat photograph.",
    ai360Missing: "AI 360 has not been generated for this scene. Showing Portal 360.",
    ai360Error: "The AI 360 image could not be loaded.",
    retry: "Try again",
  },
  loading: "Loading image…",
  prototype: "Comparison prototype",
};

export const dictionaries: Record<Locale, Dictionary> = { tr, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function modeLabel(locale: Locale, mode: Mode): string {
  return getDictionary(locale).view.modes[mode].label;
}
