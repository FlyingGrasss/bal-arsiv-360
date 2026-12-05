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
  },
};
