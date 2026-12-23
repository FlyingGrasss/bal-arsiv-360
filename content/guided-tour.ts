// Rehberli tur: duraklar, kamera bakışları ve dört dilde anlatım metinleri.
//
// Metinler TASLAKTIR: yalnızca panoramalarda görünenlere ve arşiv fotoğraflarının
// başlıklarına dayanır. Ses kaydı alınmadan önce okul tarafından onaylanmalıdır.
//
// Ses kaydı eklemek için dosyayı public/audio/guide/<dil>/<durak id>.mp3 olarak
// koymak yeterlidir (ör. public/audio/guide/tr/giris.mp3). Kayıt yoksa aynı metni
// tarayıcının kendi sesi okur; o da yoksa yalnızca altyazı akar.
//
// `look.u` / `look.v`: panorama görselindeki yatay / dikey konum (0–1). Örneğin
// görselin tam ortası u: 0.5, v: 0.5'tir; v küçüldükçe yukarı bakılır.

export const GUIDE_LANGUAGES = ['tr', 'en', 'de', 'fr'] as const;
export type GuideLanguage = (typeof GUIDE_LANGUAGES)[number];
export type GuideText = Record<GuideLanguage, string>;

export interface GuideLook {
  u: number;
  v: number;
  /** Görüş açısı; küçüldükçe yakınlaşır. */
  fov: number;
}

export interface GuideSegment {
  look: GuideLook;
  /** Verilirse kamera anlatım boyunca `look`tan buraya süzülür. */
  panTo?: GuideLook;
  /** content/archive-catalog.json kimliği; anlatım sırasında ekranda belirir. */
  photo?: string;
  text: GuideText;
}

export interface GuideStop {
  /** Ses dosyasının adı. */
  id: string;
  /** lib/tour-data.ts içindeki `locations` indeksi. */
  location: number;
  title: GuideText;
  segments: GuideSegment[];
  /**
   * Kayıtta her cümlenin başladığı saniye. Boşsa metin uzunluğundan hesaplanır;
   * kamera kaydın gerisinde veya önünde kalırsa buradan düzeltin.
   */
  cues?: Partial<Record<GuideLanguage, number[]>>;
}

export const guideStops: GuideStop[] = [
  {
    id: 'giris',
    location: 0,
    title: { tr: 'Giriş', en: 'Entrance', de: 'Eingang', fr: 'Entrée' },
    segments: [
      {
        look: { u: 0.56, v: 0.47, fov: 80 },
        panTo: { u: 0.48, v: 0.48, fov: 72 },
        text: {
          tr: 'Bornova Anadolu Lisesi’ne hoş geldiniz! Birkaç dakikalığına bu kampüsün öğrencisi sizsiniz.',
          en: 'Welcome to Bornova Anadolu Lisesi! For the next few minutes, you are a student on this campus.',
          de: 'Willkommen am Bornova Anadolu Lisesi! Für die nächsten Minuten gehören Sie hier zur Schülerschaft.',
          fr: 'Bienvenue au Bornova Anadolu Lisesi ! Pendant quelques minutes, ce campus est aussi le vôtre.',
        },
      },
      {
        look: { u: 0.365, v: 0.46, fov: 48 },
        text: {
          tr: 'Yanımızdaki beyaz bina Kültür ve Sanat Merkezi. İlk durağımız da onun içinde.',
          en: 'The white building beside us is the Culture and Arts Centre. Our first stop is right inside.',
          de: 'Das weiße Gebäude neben uns ist das Kultur- und Kunstzentrum. Dort beginnt unser Rundgang.',
          fr: 'Le bâtiment blanc à côté de nous est le Centre culturel et artistique. Notre première étape est à l’intérieur.',
        },
      },
    ],
  },
  {
    id: 'konferans',
    location: 43,
    title: { tr: 'Konferans Salonu', en: 'Conference Hall', de: 'Konferenzsaal', fr: 'Salle de conférence' },
    segments: [
      {
        look: { u: 0.4, v: 0.5, fov: 78 },
        panTo: { u: 0.62, v: 0.5, fov: 74 },
        text: {
          tr: 'Sıra sıra mavi koltuklar, ışıklar ve bir anlık sessizlik… Burası konferans salonu.',
          en: 'Rows of blue seats, the lights, a moment of silence… This is the conference hall.',
          de: 'Reihen blauer Sitze, das Licht, ein Moment der Stille… Das ist der Konferenzsaal.',
          fr: 'Des rangées de sièges bleus, les lumières, un instant de silence… Voici la salle de conférence.',
        },
      },
      {
        look: { u: 0.96, v: 0.47, fov: 58 },
        photo: 'f020',
        text: {
          tr: 'Tiyatro bu okulda eski bir tutku. Bu kare Tiyatro Kulübü’nden, 1960’lardan.',
          en: 'Theatre is an old passion at this school. This picture shows the Theatre Club in the 1960s.',
          de: 'Theater ist hier eine alte Leidenschaft. Dieses Bild zeigt die Theater-AG in den 1960er-Jahren.',
          fr: 'Le théâtre est ici une vieille passion. Cette photo montre le club de théâtre dans les années 1960.',
        },
      },
      {
        look: { u: 0.985, v: 0.47, fov: 50 },
        photo: 'f017',
        text: {
          tr: 'Müzik de öyle: okulun grupları Milliyet Liselerarası Müzik Yarışması’ndan ödüllerle döndü.',
          en: 'So is music: the school’s bands came home with awards from the Milliyet inter-school music contest.',
          de: 'Musik ebenso: Die Schulbands kamen mit Preisen vom Milliyet-Musikwettbewerb der Gymnasien zurück.',
          fr: 'La musique aussi : les groupes du lycée ont été primés au concours musical interlycées de Milliyet.',
        },
      },
    ],
  },
  {
    id: 'toren',
    location: 42,
    title: { tr: 'Tören Alanı', en: 'Ceremony Area', de: 'Festplatz', fr: 'Place des cérémonies' },
    segments: [
      {
        look: { u: 0.36, v: 0.49, fov: 78 },
        panTo: { u: 0.56, v: 0.49, fov: 70 },
        text: {
          tr: 'Şimdi derin bir nefes alın. Tören alanı, kampüsün gökyüzüne en açık yeri.',
          en: 'Now take a deep breath. The ceremony area is where the campus opens up to the sky.',
          de: 'Jetzt tief durchatmen. Auf dem Festplatz öffnet sich der Campus zum Himmel.',
          fr: 'Respirez profondément. Sur la place des cérémonies, le campus s’ouvre vers le ciel.',
        },
      },
      {
        look: { u: 0.93, v: 0.48, fov: 52 },
        photo: 'f090',
        text: {
          tr: 'Arşivdeki bu renkli karede yemekhane, ana bina ve tören alanı bir arada. Farkları bulabilir misiniz?',
          en: 'This colour picture from the archive shows the dining hall, the main building and the square. Can you spot the differences?',
          de: 'Dieses Farbfoto aus dem Archiv zeigt Mensa, Hauptgebäude und Festplatz. Finden Sie die Unterschiede?',
          fr: 'Cette photo en couleur des archives réunit le réfectoire, le bâtiment principal et la place. Voyez-vous les différences ?',
        },
      },
      {
        look: { u: 0.2, v: 0.47, fov: 64 },
        photo: 'f013',
        text: {
          tr: 'Bu da bir Ayran Günü: Ballı zeybekler hep birlikte oynuyor.',
          en: 'And this is Ayran Day, with the students dancing the zeybek all together.',
          de: 'Und das ist der Ayran-Tag: Alle tanzen gemeinsam den Zeybek.',
          fr: 'Et voici la Journée de l’ayran : tout le monde danse le zeybek ensemble.',
        },
      },
    ],
  },
  {
    id: 'b-blok',
    location: 6,
    title: { tr: 'B Blok', en: 'B Block', de: 'Gebäude B', fr: 'Bâtiment B' },
    segments: [
      {
        look: { u: 0.27, v: 0.5, fov: 74 },
        text: {
          tr: 'B Blok’a girer girmez duvarlar konuşmaya başlıyor.',
          en: 'Step into B Block and the walls start talking.',
          de: 'Kaum betritt man Gebäude B, fangen die Wände an zu erzählen.',
          fr: 'Dès l’entrée du bâtiment B, les murs se mettent à parler.',
        },
      },
      {
        look: { u: 0.49, v: 0.48, fov: 46 },
        panTo: { u: 0.12, v: 0.48, fov: 46 },
        text: {
          tr: 'Panolar matematiğin hikâyesini anlatıyor: ilk sayılardan Antik Yunan’a. Yani koridorda yürümek bile küçük bir ders!',
          en: 'The panels tell the story of mathematics, from its beginnings to Ancient Greece. Even walking down the corridor is a little lesson!',
          de: 'Die Tafeln erzählen die Geschichte der Mathematik, von den Anfängen bis zum antiken Griechenland. Schon der Weg durch den Flur ist eine kleine Lektion!',
          fr: 'Les panneaux racontent l’histoire des mathématiques, des origines à la Grèce antique. Traverser le couloir, c’est déjà une petite leçon !',
        },
      },
    ],
  },
  {
    id: 'robotik',
    location: 9,
    title: { tr: 'Robotik Odası', en: 'Robotics Room', de: 'Robotikraum', fr: 'Salle de robotique' },
    segments: [
      {
        look: { u: 0.72, v: 0.52, fov: 76 },
        panTo: { u: 0.9, v: 0.52, fov: 70 },
        text: {
          tr: 'Burada masalar pek toplu kalmaz, çünkü hep bir şeyler yapılıyor: robotik odası.',
          en: 'The desks here rarely stay tidy, because something is always being built: the robotics room.',
          de: 'Hier bleiben die Tische selten aufgeräumt, denn es wird immer etwas gebaut: der Robotikraum.',
          fr: 'Ici, les tables restent rarement rangées, car on y construit toujours quelque chose : la salle de robotique.',
        },
      },
      {
        look: { u: 0.185, v: 0.54, fov: 44 },
        text: {
          tr: 'Köşedeki makineye ve duvardaki 9021 numarasına dikkat. Sizce o robot ne yapıyor olabilir?',
          en: 'Look at the machine in the corner and the number 9021 on the wall. What do you think that robot does?',
          de: 'Achten Sie auf die Maschine in der Ecke und die Nummer 9021 an der Wand. Was der Roboter wohl kann?',
          fr: 'Regardez la machine dans le coin et le numéro 9021 au mur. À votre avis, que fait ce robot ?',
        },
      },
    ],
  },
  {
    id: 'matematik',
    location: 8,
    title: {
      tr: 'Matematik ve Bilim Atölyesi',
      en: 'Mathematics and Science Workshop',
      de: 'Mathematik- und Wissenschaftswerkstatt',
      fr: 'Atelier de mathématiques et de sciences',
    },
    segments: [
      {
        look: { u: 0.6, v: 0.53, fov: 76 },
        panTo: { u: 0.43, v: 0.5, fov: 66 },
        text: {
          tr: 'Matematik ve Bilim Atölyesi’nde sıralar arka arkaya değil, yüz yüze.',
          en: 'In the Mathematics and Science Workshop, nobody sits in rows. Everyone sits face to face.',
          de: 'In der Mathematik- und Wissenschaftswerkstatt sitzt man nicht hintereinander, sondern einander gegenüber.',
          fr: 'À l’atelier de mathématiques et de sciences, on ne s’assoit pas en rangs, mais face à face.',
        },
      },
      {
        look: { u: 0.17, v: 0.46, fov: 48 },
        text: {
          tr: 'Duvardaki kırmızı kalbi gördünüz mü? Matematiği sevmek için güzel bir ipucu.',
          en: 'Did you notice the red heart on the wall? A nice hint to fall in love with maths.',
          de: 'Haben Sie das rote Herz an der Wand entdeckt? Ein schöner Wink, Mathe zu lieben.',
          fr: 'Avez-vous vu le cœur rouge sur le mur ? Une jolie invitation à aimer les maths.',
        },
      },
    ],
  },
  {
    id: 'dortyol',
    location: 10,
    title: { tr: 'Dörtyol', en: 'Crossroads', de: 'Wegkreuzung', fr: 'Carrefour' },
    segments: [
      {
        look: { u: 0.36, v: 0.44, fov: 80 },
        panTo: { u: 0.68, v: 0.45, fov: 74 },
        text: {
          tr: 'Kampüsün bütün yolları burada, palmiyelerin altında buluşuyor.',
          en: 'All the paths of the campus meet here, under the palm trees.',
          de: 'Hier, unter den Palmen, treffen sich alle Wege des Campus.',
          fr: 'Tous les chemins du campus se croisent ici, sous les palmiers.',
        },
      },
      {
        look: { u: 0.77, v: 0.47, fov: 60 },
        photo: 'f083',
        text: {
          tr: 'Eski kampüs yolunda da onlar vardı. Öğrenciler değişti, palmiyeler nöbette kaldı.',
          en: 'They lined the old campus path, too. Students came and went; the palms stayed on duty.',
          de: 'Schon den alten Campusweg säumten Palmen. Generationen kamen und gingen, die Palmen blieben.',
          fr: 'Ils bordaient déjà l’ancienne allée. Les élèves ont changé, les palmiers sont restés de garde.',
        },
      },
    ],
  },
  {
    id: 'bilgisayar',
    location: 13,
    title: { tr: 'Bilgisayar Odası', en: 'Computer Room', de: 'Computerraum', fr: 'Salle informatique' },
    segments: [
      {
        look: { u: 0.1, v: 0.5, fov: 76 },
        panTo: { u: 0.26, v: 0.5, fov: 68 },
        text: {
          tr: 'C Blok’tayız. Bilgisayar odasında ekranlar duvar boyunca dizilmiş, orta alan ise tamamen boş.',
          en: 'We are in C Block. In the computer room the screens line the walls and leave the middle wide open.',
          de: 'Wir sind in Gebäude C. Im Computerraum stehen die Bildschirme an den Wänden, die Mitte bleibt frei.',
          fr: 'Nous sommes au bâtiment C. Dans la salle informatique, les écrans longent les murs et le centre reste libre.',
        },
      },
      {
        look: { u: 0.52, v: 0.48, fov: 60 },
        text: {
          tr: 'Bu gezdiğiniz tur da Ballı öğrencilerin elinden çıktı. Belki ilk satırları böyle bir odada yazıldı.',
          en: 'The tour you are taking was made by students of this school. Perhaps its first lines were written in a room like this.',
          de: 'Auch dieser Rundgang stammt von Schülerinnen und Schülern dieser Schule. Vielleicht entstanden die ersten Zeilen in so einem Raum.',
          fr: 'La visite que vous suivez a été créée par des élèves du lycée. Peut-être ses premières lignes sont-elles nées dans une salle comme celle-ci.',
        },
      },
    ],
  },
  {
    id: 'tarihce',
    location: 15,
    title: { tr: 'Tarihçe Panosu', en: 'History Wall', de: 'Geschichtswand', fr: 'Mur de l’histoire' },
    segments: [
      {
        look: { u: 0.38, v: 0.48, fov: 74 },
        panTo: { u: 0.57, v: 0.46, fov: 50 },
        text: {
          tr: 'A Blok’un girişinde bir an duralım. Bu duvar, Bornova Anadolu Lisesi’nin tarihçesi.',
          en: 'Let us pause at the entrance of A Block. This wall tells the history of the school.',
          de: 'Halten wir am Eingang von Gebäude A kurz inne. Diese Wand erzählt die Geschichte der Schule.',
          fr: 'Arrêtons-nous un instant à l’entrée du bâtiment A. Ce mur raconte l’histoire du lycée.',
        },
      },
      {
        look: { u: 0.645, v: 0.46, fov: 36 },
        photo: 'f011',
        text: {
          tr: 'Ve o tarihi yazanlardan bazıları: 1970’li yıllardan öğretmenlerimiz, hep birlikte.',
          en: 'And here are some of the people who wrote it: our teachers in the 1970s, all together.',
          de: 'Und hier einige, die sie geschrieben haben: unsere Lehrkräfte in den 1970er-Jahren.',
          fr: 'Et voici quelques-uns de ceux qui l’ont écrite : nos professeurs des années 1970, réunis.',
        },
      },
    ],
  },
  {
    id: 'sinif',
    location: 17,
    title: { tr: 'Örnek Sınıf', en: 'Sample Classroom', de: 'Klassenzimmer', fr: 'Salle de classe' },
    segments: [
      {
        look: { u: 0.72, v: 0.48, fov: 72 },
        panTo: { u: 0.5, v: 0.5, fov: 72 },
        text: {
          tr: 'Ders zili çaldı! Bir sıra seçin. Cam kenarı mı, en arka mı?',
          en: 'The bell has rung! Pick a desk. By the window, or right at the back?',
          de: 'Es hat geklingelt! Suchen Sie sich einen Platz aus. Am Fenster oder ganz hinten?',
          fr: 'La cloche a sonné ! Choisissez une place. Près de la fenêtre, ou tout au fond ?',
        },
      },
      {
        look: { u: 0.27, v: 0.51, fov: 60 },
        photo: 'f028',
        text: {
          tr: 'Yıllar önce de aynı seçim yapılıyordu. Sıralar ahşaptı ama bakışlar tanıdık, değil mi?',
          en: 'Years ago, students made the same choice. The desks were wooden, but those looks are familiar, aren’t they?',
          de: 'Vor vielen Jahren stand man vor derselben Wahl. Die Bänke waren aus Holz, aber die Blicke kennt man, oder?',
          fr: 'Il y a des années, on faisait déjà ce choix. Les pupitres étaient en bois, mais ces regards sont familiers, non ?',
        },
      },
    ],
  },
  {
    id: 'hol',
    location: 18,
    title: { tr: 'A Blok Hol', en: 'A Block Hall', de: 'Halle in Gebäude A', fr: 'Hall du bâtiment A' },
    segments: [
      {
        look: { u: 0.3, v: 0.5, fov: 78 },
        panTo: { u: 0.305, v: 0.73, fov: 56 },
        text: {
          tr: 'A Blok’un holünde önce yere bakın: kocaman bir pusula! Burada yönünüzü kaybetmek zor.',
          en: 'In the hall of A Block, look down first: a giant compass! It is hard to lose your way here.',
          de: 'Schauen Sie in der Halle zuerst nach unten: ein riesiger Kompass! Hier verirrt man sich kaum.',
          fr: 'Dans le hall du bâtiment A, regardez d’abord par terre : une immense boussole ! Difficile de s’y perdre.',
        },
      },
      {
        look: { u: 0.83, v: 0.46, fov: 70 },
        text: {
          tr: 'Biz de yönümüzü bulduk: camlı kapıdan dışarı, çamların arasına.',
          en: 'We have found our direction, too: out through the glass doors and into the pines.',
          de: 'Auch wir kennen jetzt die Richtung: durch die Glastüren hinaus zu den Kiefern.',
          fr: 'Nous aussi, nous avons trouvé notre cap : par les portes vitrées, vers les pins.',
        },
      },
    ],
  },
  {
    id: 'atolyeler',
    location: 31,
    title: {
      tr: 'Müzik ve Resim Atölyeleri',
      en: 'Music and Art Workshops',
      de: 'Musik- und Kunstwerkstätten',
      fr: 'Ateliers de musique et d’art',
    },
    segments: [
      {
        look: { u: 0.56, v: 0.5, fov: 74 },
        panTo: { u: 0.91, v: 0.48, fov: 54 },
        text: {
          tr: 'Ağaçların altında müzik ve resim atölyeleri. Boyalar bazen tuvale sığmayıp duvarlara taşmış.',
          en: 'The music and art workshops sit beneath the trees. Sometimes the paint outgrew the canvas and spilled onto the walls.',
          de: 'Unter den Bäumen liegen die Musik- und Kunstwerkstätten. Manchmal reichte die Leinwand nicht, und die Farbe zog auf die Wände um.',
          fr: 'Sous les arbres, les ateliers de musique et d’art. Parfois, la peinture a débordé de la toile jusque sur les murs.',
        },
      },
      {
        look: { u: 0.8, v: 0.37, fov: 48 },
        photo: 'f064',
        text: {
          tr: 'Yukarı bakın: su kulesi. Bu eski fotoğraf tam da onun tepesinden çekilmiş; kampüs ayaklarınızın altında.',
          en: 'Look up: the water tower. This old photograph was taken from the top of it, with the campus at your feet.',
          de: 'Blicken Sie nach oben: der Wasserturm. Dieses alte Foto wurde von dort oben aufgenommen, der Campus liegt Ihnen zu Füßen.',
          fr: 'Levez les yeux : le château d’eau. Cette vieille photo a été prise de là-haut, avec le campus à vos pieds.',
        },
      },
    ],
  },
  {
    id: 'spor',
    location: 40,
    title: { tr: 'Spor Sahası', en: 'Sports Field', de: 'Sportplatz', fr: 'Terrain de sport' },
    segments: [
      {
        look: { u: 0.42, v: 0.5, fov: 74 },
        panTo: { u: 0.55, v: 0.5, fov: 62 },
        photo: 'f018',
        text: {
          tr: 'Tezahüratları duyuyor musunuz? Bu sahalar hep çekişmeli maçlara tanık oldu.',
          en: 'Can you hear the cheering? These courts have always seen hard-fought matches.',
          de: 'Hören Sie den Jubel? Diese Plätze haben schon viele spannende Spiele erlebt.',
          fr: 'Entendez-vous les encouragements ? Ces terrains ont toujours connu des matchs disputés.',
        },
      },
      {
        look: { u: 0.9, v: 0.5, fov: 62 },
        photo: 'f021',
        text: {
          tr: 'Voleybol takımı 1983–84 sezonunda Türkiye şampiyonu oldu, ardından Berlin’den ikincilikle döndü.',
          en: 'In the 1983–84 season the volleyball team became champions of Türkiye, then came second in Berlin.',
          de: 'In der Saison 1983/84 wurde das Volleyballteam türkischer Meister und holte danach in Berlin den zweiten Platz.',
          fr: 'Lors de la saison 1983-1984, l’équipe de volley fut championne de Turquie, puis deuxième à Berlin.',
        },
      },
    ],
  },
  {
    id: 'veda',
    location: 0,
    title: { tr: 'Veda', en: 'Farewell', de: 'Abschied', fr: 'Au revoir' },
    segments: [
      {
        look: { u: 0.7, v: 0.45, fov: 78 },
        panTo: { u: 0.52, v: 0.46, fov: 82 },
        text: {
          tr: 'Başladığımız yere döndük. Ama artık bu kapının ardında ne olduğunu biliyorsunuz.',
          en: 'We are back where we started. But now you know what lies beyond this gate.',
          de: 'Wir sind wieder am Anfang. Aber jetzt wissen Sie, was hinter diesem Tor liegt.',
          fr: 'Nous voilà revenus au point de départ. Mais vous savez désormais ce qui se cache derrière cette entrée.',
        },
      },
      {
        look: { u: 0.5, v: 0.44, fov: 82 },
        text: {
          tr: 'Kampüs sizin: şimdi istediğiniz yere kendiniz yürüyün. Yine bekleriz!',
          en: 'The campus is yours: wander wherever you like. Come back soon!',
          de: 'Der Campus gehört Ihnen: Gehen Sie jetzt, wohin Sie möchten. Bis bald!',
          fr: 'Le campus est à vous : promenez-vous où bon vous semble. À bientôt !',
        },
      },
    ],
  },
];
