// Static tour content: locations, panorama ids, hotspots, and sidebar order.

export interface InfoContent {
  title: string;
  description: string;
}

export interface Hotspot {
  position: { x: number; y: number; z: number };
  label: string;
  target?: number;
  info?: InfoContent;
  type?: 'info' | 'animated-arrow-down' | 'animated-arrow-left' | 'animated-arrow-right' | 'animated-arrow-up';
}

export interface LocalizedName {
  tr: string;
  en: string;
}

export interface Location {
  name: LocalizedName;
  panoramaId: number;
  hotspots: Hotspot[];
  panoramaRotation?: [number, number, number];
  initialCameraTarget?: [number, number, number];
}

export const locations: Location[] = [
  {
    name: { tr: "Giriş", en: "Entrance" },
    panoramaId: 1,
    panoramaRotation: [0, 0, 0],
    hotspots: [
      { position: { x: -3.5, y: -0.1, z: -0.25 }, label: "", target: 1, type: 'animated-arrow-down' },
      { position: { x: 1.5, y: -0.05, z: 4 }, label: "", target: 41, type: 'animated-arrow-down' },
      { position: { x: -1.5, y: -0.05, z: 4 }, label: "", target: 43, type: 'animated-arrow-right' },
      // { position: { x: -1, y: 0, z: 1.5 }, label: "Konferans Salonu", info: { title: "Konferans Salonu", description: "Okulumuzun Konferans Salonu. Geniş ve ferah!" }, type: 'info' },
    ],
    initialCameraTarget: [-0.01, 0, 0.1], // Default camera target
  },
  {
    name: { tr: "2", en: "2" },
    panoramaId: 2,
    panoramaRotation: [0, 0, 0],
    hotspots: [
      { position: { x: 3.5, y: -0.1, z: 0.2 }, label: "", target: 0, type: 'animated-arrow-down' },
      { position: { x: -0.5, y: -0.1, z: -4 }, label: "", target: 42, type: 'animated-arrow-down' },
      { position: { x: -4.5, y: -0.1, z: -0.4 }, label: "", target: 2, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "3", en: "3" },
    panoramaId: 3,
    panoramaRotation: [0, Math.PI * 1.1, 0],
    hotspots: [
      { position: { x: 4, y: -0.05, z: 0.3 }, label: "", target: 1, type: 'animated-arrow-down' },
      { position: { x: 0, y: -0.1, z: -4 }, label: "", target: 3, type: 'animated-arrow-down' },
      { position: { x: -2.5, y: -0.1, z: -2.5 }, label: "", target: 5, type: 'animated-arrow-down' },
      { position: { x: -3, y: -0.1, z: -0.2 }, label: "", target: 10, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Anaokulu Arkası", en: "Behind Kindergarten" },
    panoramaId: 4,
    panoramaRotation: [0, Math.PI * 0.8, 0],
    hotspots: [
      { position: { x: 0, y: -0, z: 4 }, label: "", target: 2, type: 'animated-arrow-down' },
      { position: { x: -2.5, y: -0, z: 3.6 }, label: "", target: 5, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "B Blok ile C Blok Arası", en: "Between B Block and C Block" },
    panoramaId: 5,
    panoramaRotation: [0, Math.PI * 0.7, 0],
    hotspots: [
      { position: { x: 0.4, y: -0, z: 3 }, label: "", target: 10, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "B Blok Önü", en: "In front of B Block" },
    panoramaId: 6,
    panoramaRotation: [0, Math.PI * 0.3, 0],
    hotspots: [
      { position: { x: 2.5, y: -0.1, z: 2.6 }, label: "", target: 2, type: 'animated-arrow-down' },
      { position: { x: 2, y: -0.1, z: -3 }, label: "", target: 3, type: 'animated-arrow-down' },
      { position: { x: 0.5, y: -0.1, z: -2.4 }, label: "", target: 6, type: 'animated-arrow-down' },
      { position: { x: -2, y: -0, z: 2.4 }, label: "", target: 10, type: 'animated-arrow-down' },
      { position: { x: -2.2, y: 0, z: -3 }, label: "", target: 4, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "B Blok Giriş", en: "B Block Entrance" },
    panoramaId: 7,
    panoramaRotation: [0, Math.PI * 1, 0],
    hotspots: [
      { position: { x: -0.5, y: -0.1, z: 3.2 }, label: "", target: 5, type: 'animated-arrow-down' },
      { position: { x: 0.65, y: -0.1, z: -4 }, label: "", target: 7, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "B Blok Koridor", en: "B Block Corridor" },
    panoramaId: 8,
    panoramaRotation: [0, Math.PI * 0.8, 0],
    hotspots: [
      { position: { x: -0.6, y: -0.1, z: 3.8 }, label: "", target: 6, type: 'animated-arrow-down' },
      { position: { x: -2.3, y: -0.1, z: 1 }, label: "", target: 8, type: 'animated-arrow-down' },
      { position: { x: -0.2, y: -0.1, z: -2.9 }, label: "", target: 9, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Matematik ve Bilim Atölyesi", en: "Mathematics and Science Workshop" },
    panoramaId: 9,
    panoramaRotation: [0, Math.PI * 0.3, 0],
    hotspots: [
      { position: { x: 2.5, y: -0.1, z: -2.5 }, label: "", target: 7, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Robotik Odası", en: "Robotics Room" },
    panoramaId: 10,
    panoramaRotation: [0, Math.PI * 0.3, 0],
    hotspots: [
      { position: { x: -2, y: -0.1, z: -2.8 }, label: "", target: 7, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Dörtyol", en: "Crossroads" },
    panoramaId: 11,
    panoramaRotation: [0, Math.PI * 1.55, 0],
    hotspots: [
      { position: { x: 3.8, y: -0.1, z: 0.3 }, label: "", target: 2, type: 'animated-arrow-down' },
      { position: { x: -3.8, y: -0.1, z: -0.3 }, label: "", target: 11, type: 'animated-arrow-down' },
      { position: { x: -0.5, y: -0, z: -3 }, label: "", target: 4, type: 'animated-arrow-down' },
      { position: { x: -0.4, y: -0, z: 4 }, label: "", target: 39, type: 'animated-arrow-down' },
      { position: { x: 1.5, y: -0, z: -3 }, label: "", target: 5, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "C Blok Önü", en: "In front of C Block" },
    panoramaId: 12,
    panoramaRotation: [0, Math.PI * 1.26, 0],
    hotspots: [
      { position: { x: 3.8, y: -0.1, z: 0.3 }, label: "", target: 10, type: 'animated-arrow-down' },
      { position: { x: -2.2, y: -0.1, z: -1.5 }, label: "", target: 12, type: 'animated-arrow-right' },
      { position: { x: -1.5, y: 0, z: 2.1 }, label: "", target: 15, type: 'animated-arrow-up' },
      { position: { x: -3.2, y: -0.1, z: -0.5 }, label: "", target: 19, type: 'animated-arrow-down' },

    ],
  },
  {
    name: { tr: "C Blok", en: "C Block" },
    panoramaId: 14,
    panoramaRotation: [0, Math.PI * 0.32, 0],
    hotspots: [
      { position: { x: -0.6, y: -0.1, z: 2 }, label: "", target: 11, type: 'animated-arrow-left' },
      { position: { x: -0, y: -0.1, z: -2 }, label: "", target: 13, type: 'animated-arrow-down' },
      { position: { x: 0.6, y: -0.1, z: -4 }, label: "", target: 14, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Bilgisayar Odası", en: "Computer Room" },
    panoramaId: 15,
    panoramaRotation: [0, Math.PI * 1.48, 0],
    hotspots: [
      { position: { x: 2.2, y: -0.1, z: -0.5 }, label: "", target: 12, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Fizik Odası", en: "Physics Room" },
    panoramaId: 16,
    panoramaRotation: [0, Math.PI * 1.05, 0],
    hotspots: [
      { position: { x: 2, y: -0.1, z: 0.4 }, label: "", target: 12, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "A Blok Öğretmen Girişi", en: "A Block Teacher's Entrance" },
    panoramaId: 17,
    panoramaRotation: [0, Math.PI * 1.22, 0],
    hotspots: [
      { position: { x: 0.2, y: -0.15, z: -2.3 }, label: "", target: 11, type: 'animated-arrow-down' },

      { position: { x: 2, y: -0.15, z: 2.1 }, label: "", target: 16, type: 'animated-arrow-down' },
      { position: { x: 0.2, y: -0.05, z: 3.1 }, label: "", target: 17, type: 'animated-arrow-down' },
      { position: { x: 2, y: -0.15, z: 2.1 }, label: "", target: 18, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Brifing Salonu", en: "Briefing Hall" },
    panoramaId: 18,
    panoramaRotation: [0, Math.PI * 1, 0],
    hotspots: [
      { position: { x: -2, y: -0.25, z: 0.4 }, label: "", target: 15, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Örnek Sınıf", en: "Sample Classroom" },
    panoramaId: 19,
    panoramaRotation: [0, Math.PI * 1, 0],
    hotspots: [
      { position: { x: -2, y: -0.25, z: 0.7 }, label: "", target: 15, type: 'animated-arrow-right' },
      { position: { x: -2, y: -0.25, z: 1.1 }, label: "", target: 18, type: 'animated-arrow-left' },
    ],
  },
  {
    name: { tr: "A Blok Hol", en: "A Block Hall" },
    panoramaId: 20,
    panoramaRotation: [0, Math.PI * 1.63, 0],
    hotspots: [
      { position: { x: -0.1, y: -0.05, z: -3.2 }, label: "", target: 17, type: 'animated-arrow-down' },
      { position: { x: 3, y: -0.05, z: 0.1 }, label: "", target: 39, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "20", en: "20" },
    panoramaId: 21,
    panoramaRotation: [0, Math.PI * 0.95, 0],
    hotspots: [
      { position: { x: 3.5, y: -0.1, z: 0.5 }, label: "", target: 11, type: 'animated-arrow-down' },
      { position: { x: 1.5, y: -0.1, z: -3 }, label: "", target: 21, type: 'animated-arrow-down' },
      { position: { x: -0.5, y: 0.05, z: 3 }, label: "", target: 22, type: 'animated-arrow-up' },

    ],
  },
  {
    name: { tr: "Koru (C Blok Yanı)", en: "Grove (Next to C Block)" },
    panoramaId: 22,
    panoramaRotation: [0, Math.PI * 0.4, 0],
    hotspots: [
      { position: { x: 3, y: -0, z: 0.4 }, label: "", target: 21, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "C Blok Yanı", en: "Next to C Block" },
    panoramaId: 23,
    panoramaRotation: [0, Math.PI * 0.75, 0],
    hotspots: [
      { position: { x: -0.2, y: -0.05, z: 3.4 }, label: "", target: 19, type: 'animated-arrow-down' },
      { position: { x: -3.5, y: -0.05, z: -0.8 }, label: "", target: 20, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "BALEV Merdiven Önü", en: "BALEV Staircase Front" },
    panoramaId: 24,
    panoramaRotation: [0, Math.PI * 0.26, 0],
    hotspots: [
      { position: { x: -0, y: -0.1, z: -3.2 }, label: "", target: 19, type: 'animated-arrow-down' },
      { position: { x: -2.5, y: 0.2, z: 0 }, label: "", target: 23, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "BALEV Merdivenleri", en: "BALEV Stairs" },
    panoramaId: 25,
    panoramaRotation: [0, Math.PI * 0.02, 0],
    hotspots: [
      { position: { x: 3, y: -0.3, z: 0.1 }, label: "", target: 19, type: 'animated-arrow-down' },
      { position: { x: -3, y: 0.14, z: -0.3 }, label: "", target: 24, type: 'animated-arrow-right' },
    ],
  },
  {
    name: { tr: "BALEV Yanı", en: "Next to BALEV" },
    panoramaId: 26,
    panoramaRotation: [0, Math.PI * 0.15, 0],
    hotspots: [
      { position: { x: -3, y: -0.1, z: 1.5 }, label: "", target: 25, type: 'animated-arrow-down' },
      { position: { x: 2.5, y: -0.1, z: 2.5 }, label: "", target: 23, type: 'animated-arrow-right' },
    ],
  },
  {
    name: { tr: "BALEV Arkası", en: "Behind BALEV" },
    panoramaId: 27,
    panoramaRotation: [0, Math.PI * 0.4, 0],
    hotspots: [
      { position: { x: -3.5, y: -0.25, z: 0 }, label: "", target: 26, type: 'animated-arrow-down' },
      { position: { x: 3, y: 0.1, z: 0 }, label: "", target: 24, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Koru (BALEV Arkası)", en: "Grove (Behind BALEV)" },
    panoramaId: 28,
    panoramaRotation: [0, Math.PI * 0.65, 0],
    hotspots: [
      { position: { x: 0.5, y: -0.05, z: 3.2 }, label: "", target: 27, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Koru (Arka Giriş)", en: "Grove (Back Entrance)" },
    panoramaId: 29,
    panoramaRotation: [0, Math.PI * -0.2, 0],
    hotspots: [
      { position: { x: 3, y: -0.05, z: -0.5 }, label: "", target: 28, type: 'animated-arrow-down' },
      { position: { x: -1, y: -0.05, z: -3.5 }, label: "", target: 26, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Koru (A Blok Arkası)", en: "Grove (Behind A Block)" },
    panoramaId: 30,
    panoramaRotation: [0, Math.PI * -0.25, 0],
    hotspots: [
      { position: { x: -3, y: -0.05, z: 0.7 }, label: "", target: 27, type: 'animated-arrow-down' },
      { position: { x: 2.2, y: -0.1, z: 2.2 }, label: "", target: 29, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Kantin Yanı", en: "Next to Canteen" },
    panoramaId: 31,
    panoramaRotation: [0, Math.PI * 0.25, 0],
    hotspots: [
      { position: { x: -2, y: -0.05, z: -3 }, label: "", target: 28, type: 'animated-arrow-down' },
      { position: { x: 3, y: -0.1, z: 0.7 }, label: "", target: 30, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "31", en: "31" },
    panoramaId: 32,
    panoramaRotation: [0, Math.PI * -0, 0],
    hotspots: [
      { position: { x: -3, y: -0.05, z: -1.75 }, label: "", target: 29, type: 'animated-arrow-down' },
      { position: { x: -0.5, y: -0.05, z: 3.5 }, label: "", target: 31, type: 'animated-arrow-down' },
      { position: { x: 2, y: -0.05, z: 2.75 }, label: "", target: 32, type: 'animated-arrow-down' },
      { position: { x: 3, y: -0.05, z: -2.75 }, label: "", target: 38, type: 'animated-arrow-right' },
      { position: { x: 3, y: -0.05, z: -3.5 }, label: "", target: 39, type: 'animated-arrow-left' },
    ],
  },
  {
    name: { tr: "Müzik / Resim Atölyeleri", en: "Music / Art Workshops" },
    panoramaId: 33,
    panoramaRotation: [0, Math.PI * 1.25, 0],
    hotspots: [
      { position: { x: 0.75, y: -0.05, z: -3.5 }, label: "", target: 30, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Müzik Atölyesi Arkası", en: "Behind Music Workshop" },
    panoramaId: 34,
    panoramaRotation: [0, Math.PI * 0, 0],
    hotspots: [
      { position: { x: -1.2, y: -0.05, z: -3 }, label: "", target: 30, type: 'animated-arrow-down' },
      { position: { x: 0.5, y: -0.05, z: 3 }, label: "", target: 33, type: 'animated-arrow-left' },
    ],
  },
  {
    name: { tr: "G Blok Arkası", en: "Behind G Block" },
    panoramaId: 35,
    panoramaRotation: [0, Math.PI * -0.4, 0],
    hotspots: [
      { position: { x: -3, y: -0.05, z: -2 }, label: "", target: 32, type: 'animated-arrow-right' },
      { position: { x: 2, y: -0.05, z: -3.2 }, label: "", target: 34, type: 'animated-arrow-down' },
      { position: { x: 3.5, y: -0.05, z: -0.85 }, label: "", target: 35, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "G Blok Önü", en: "In front of G Block" },
    panoramaId: 36,
    panoramaRotation: [0, Math.PI * 1.6, 0],
    hotspots: [
      { position: { x: -3, y: -0.05, z: 2.5 }, label: "", target: 33, type: 'animated-arrow-down' },
      { position: { x: 1.45, y: -0, z: 3 }, label: "", target: 37, type: 'animated-arrow-up' },
      { position: { x: -2, y: -0, z: -3 }, label: "", target: 38, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "36", en: "36" },
    panoramaId: 37,
    panoramaRotation: [0, Math.PI * -0.15, 0],
    hotspots: [
      { position: { x: -3, y: -0.05, z: .6 }, label: "", target: 33, type: 'animated-arrow-down' },
      { position: { x: -0.7, y: -0.05, z: -4 }, label: "", target: 36, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Halı Saha", en: "Astroturf Pitch" },
    panoramaId: 38,
    panoramaRotation: [0, Math.PI * -0.2, 0],
    hotspots: [
      { position: { x: 1, y: -0.05, z: 3.2 }, label: "", target: 35, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "G Blok", en: "G Block" },
    panoramaId: 39,
    panoramaRotation: [0, Math.PI * 0.83, 0],
    hotspots: [
      { position: { x: -0.5, y: -0.05, z: -3 }, label: "", target: 34, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Eski Kantin", en: "Old Canteen" },
    panoramaId: 40,
    panoramaRotation: [0, Math.PI * 0.05, 0],
    hotspots: [
      { position: { x: -3.5, y: -0.05, z: 1 }, label: "", target: 30, type: 'animated-arrow-down' },
      { position: { x: -2.8, y: -0, z: -3 }, label: "", target: 39, type: 'animated-arrow-down' },
      { position: { x: 1.8, y: -0.05, z: 3.5 }, label: "", target: 34, type: 'animated-arrow-down' },
      { position: { x: -1, y: -0., z: -4 }, label: "", target: 40, type: 'animated-arrow-up' },

    ],
  },
  {
    name: { tr: "A Blok Önü", en: "In front of A Block" },
    panoramaId: 41,
    panoramaRotation: [0, Math.PI * 0.7, 0],
    hotspots: [
      { position: { x: -3, y: -0.05, z: 1.7 }, label: "", target: 30, type: 'animated-arrow-left' },
      { position: { x: -3.5, y: -0.05, z: -1.2 }, label: "", target: 18, type: 'animated-arrow-up' },
      { position: { x: -3, y: -0.1, z: -3 }, label: "", target: 10, type: 'animated-arrow-right' },
      { position: { x: 2.9, y: 0.1, z: 3 }, label: "", target: 38, type: 'animated-arrow-down' },
      { position: { x: 3, y: -0.05, z: -2.5 }, label: "", target: 40, type: 'animated-arrow-down' },

    ],
  },
  {
    name: { tr: "Spor Sahası", en: "Sports Field" },
    panoramaId: 42,
    panoramaRotation: [0, Math.PI * 0.5, 0],
    hotspots: [
      { position: { x: -3.5, y: -0., z: 2 }, label: "", target: 39, type: 'animated-arrow-down' },
      { position: { x: -0, y: -0., z: 3.5 }, label: "", target: 38, type: 'animated-arrow-up' },
      { position: { x: 4, y: -0.05, z: -1 }, label: "", target: 41, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Spor Salonu Önü", en: "In front of Sports Hall" },
    panoramaId: 43,
    panoramaRotation: [0, Math.PI * 1.35, 0],
    hotspots: [
      { position: { x: -3.5, y: -0.0, z: .7 }, label: "", target: 40, type: 'animated-arrow-up' },
      { position: { x: -1.5, y: -0.1, z: -3.7 }, label: "", target: 0, type: 'animated-arrow-down' },
    ],
  },
  {
    name: { tr: "Tören Alanı", en: "Ceremony Area" },
    panoramaId: 44,
    panoramaRotation: [0, Math.PI * 0.59, 0],
    hotspots: [
      { position: { x: -0, y: -0.05, z: 3.7 }, label: "", target: 1, type: 'animated-arrow-up' },
    ],
  },
  {
    name: { tr: "Konferans Salonu", en: "Conference Hall" },
    panoramaId: 45,
    panoramaRotation: [0, Math.PI * 1.4, 0],
    hotspots: [
      { position: { x: -1, y: -0.1, z: -3.5 }, label: "", target: 0, type: 'animated-arrow-right' },
    ],
  },
];

export const GLOBAL_SIDEBAR_LOCATION_INDICES = [
  0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
  14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25,
  26, 27, 28, 29, 31, 32, 33, 34, 36, 37,
  38, 39, 40, 41, 42, 43 // removed 1, 2, 19, 30, 35
]; // Array.from({ length: locations.length }, (_, i) => i); // Default: show all locations
