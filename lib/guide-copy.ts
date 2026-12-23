import type { GuideLanguage } from '@/content/guided-tour';

export const GUIDE_LANGUAGE_NAMES: Record<GuideLanguage, string> = {
  tr: 'Türkçe',
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
};

interface GuideCopy {
  next: string;
  play: string;
  pause: string;
  previousStop: string;
  nextStop: string;
  mute: string;
  unmute: string;
  exit: string;
  end: string;
  enterVr: string;
  stops: string;
  archive: string;
  finishedTitle: string;
  explore: string;
  replay: string;
  syntheticVoice: string;
}

export const guideCopy: Record<GuideLanguage, GuideCopy> = {
  tr: {
    next: 'Sıradaki durak',
    play: 'Devam et',
    pause: 'Duraklat',
    previousStop: 'Önceki durak',
    nextStop: 'Sonraki durak',
    mute: 'Sesi kapat',
    unmute: 'Sesi aç',
    exit: 'Rehberli turdan çık',
    end: 'Turu bitir',
    enterVr: 'VR’da devam et',
    stops: 'Duraklar',
    archive: 'Arşivden',
    finishedTitle: 'Tur bitti',
    explore: 'Kendim gezeyim',
    replay: 'Baştan izle',
    syntheticVoice: 'Geçici bilgisayar sesi',
  },
  en: {
    next: 'Next stop',
    play: 'Continue',
    pause: 'Pause',
    previousStop: 'Previous stop',
    nextStop: 'Next stop',
    mute: 'Mute',
    unmute: 'Unmute',
    exit: 'Leave the guided tour',
    end: 'End tour',
    enterVr: 'Continue in VR',
    stops: 'Stops',
    archive: 'From the archive',
    finishedTitle: 'End of the tour',
    explore: 'Explore on my own',
    replay: 'Watch again',
    syntheticVoice: 'Temporary computer voice',
  },
  de: {
    next: 'Nächste Station',
    play: 'Weiter',
    pause: 'Pause',
    previousStop: 'Vorherige Station',
    nextStop: 'Nächste Station',
    mute: 'Ton aus',
    unmute: 'Ton an',
    exit: 'Führung verlassen',
    end: 'Beenden',
    enterVr: 'In VR fortsetzen',
    stops: 'Stationen',
    archive: 'Aus dem Archiv',
    finishedTitle: 'Ende der Führung',
    explore: 'Selbst erkunden',
    replay: 'Noch einmal ansehen',
    syntheticVoice: 'Vorläufige Computerstimme',
  },
  fr: {
    next: 'Prochaine étape',
    play: 'Continuer',
    pause: 'Pause',
    previousStop: 'Étape précédente',
    nextStop: 'Étape suivante',
    mute: 'Couper le son',
    unmute: 'Activer le son',
    exit: 'Quitter la visite guidée',
    end: 'Terminer',
    enterVr: 'Continuer en VR',
    stops: 'Étapes',
    archive: 'Archives',
    finishedTitle: 'Fin de la visite',
    explore: 'Explorer librement',
    replay: 'Revoir la visite',
    syntheticVoice: 'Voix de synthèse provisoire',
  },
};

/** The entry point follows the site language, which is TR/EN only. */
export const guideEntryCopy = {
  tr: { button: 'Rehberli tur', choose: 'Anlatım dilini seçin', close: 'Kapat', about: (stops: number) => `${stops} durak, yaklaşık 5 dakika` },
  en: { button: 'Guided tour', choose: 'Choose a narration language', close: 'Close', about: (stops: number) => `${stops} stops, about 5 minutes` },
} as const;
