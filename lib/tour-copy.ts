export type Language = 'tr' | 'en';

export interface TourCopy {
  loadingText: string;
  sidebarTitle: string;
  sidebarCloseLabel: string;
  openSidebarLabel: string;
  closeButtonText: string;
  errorTitle: string;
  retry: string;
  languageToggleText: string;
  languageToggleLabel: string;
  credit: {
    prefix: string;
    source: string;
    separator: string;
    archiveLabel: string;
    archiveValue: string;
    emre: string;
    basar: string;
  };
}

export const tourCopy: Record<Language, TourCopy> = {
  tr: {
    loadingText: 'Yükleniyor...',
    sidebarTitle: 'Yerler',
    sidebarCloseLabel: 'Sidebarı kapat',
    openSidebarLabel: 'Sidebarı Aç',
    closeButtonText: 'Kapat',
    errorTitle: 'Görüntü yüklenemedi.',
    retry: 'Tekrar dene',
    languageToggleText: 'EN',
    languageToggleLabel: 'İngilizceye geç',
    credit: {
      prefix: '360° panoramalar:',
      source: 'balsanalgezi.com',
      separator: '—',
      archiveLabel: 'Arşiv:',
      archiveValue: 'BAL Arşivi',
      emre: 'Emre Bozkurt',
      basar: 'Ali Başar Muslu',
    },
  },
  en: {
    loadingText: 'Loading...',
    sidebarTitle: 'Locations',
    sidebarCloseLabel: 'Close Sidebar',
    openSidebarLabel: 'Open Sidebar',
    closeButtonText: 'Close',
    errorTitle: 'The image could not be loaded.',
    retry: 'Retry',
    languageToggleText: 'TR',
    languageToggleLabel: 'Switch to Turkish',
    credit: {
      prefix: '360° panoramas:',
      source: 'balsanalgezi.com',
      separator: '—',
      archiveLabel: 'Archive:',
      archiveValue: 'BAL Archive',
      emre: 'Emre Bozkurt',
      basar: 'Ali Başar Muslu',
    },
  },
};
