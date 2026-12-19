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
  vrButtonText: string;
  vrEnterLabel: string;
  vrExit: string;
  vrHint: string;
  vrRotate: string;
  vrInHeadset: string;
  vrUnavailable: string;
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
    vrButtonText: 'VR',
    vrEnterLabel: 'VR modunu başlat',
    vrExit: 'VR modundan çık',
    vrHint: 'Bir oka bakın, halka dolunca ilerlersiniz',
    vrRotate: 'Telefonu yatay çevirip VR gözlüğüne yerleştirin',
    vrInHeadset: 'Tur VR gözlüğünde devam ediyor',
    vrUnavailable: 'VR modu başlatılamadı.',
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
    vrButtonText: 'VR',
    vrEnterLabel: 'Start VR mode',
    vrExit: 'Exit VR',
    vrHint: 'Look at an arrow; when the ring fills you move on',
    vrRotate: 'Turn your phone sideways and place it in the VR viewer',
    vrInHeadset: 'The tour continues in your VR headset',
    vrUnavailable: 'VR mode could not start.',
  },
};
