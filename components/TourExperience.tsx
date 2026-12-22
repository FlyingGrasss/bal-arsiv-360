'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

import { FIRST_PANORAMA_ID } from '@/lib/panoramas';
import { preloadPanoramaImage } from '@/lib/panorama-preload';
import { tourCopy } from '@/lib/tour-copy';

function TourBootScreen() {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-gray-900"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">{tourCopy.tr.loadingText}</span>
      <span
        className="h-16 w-16 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"
        aria-hidden="true"
      />
    </div>
  );
}

const VirtualTour = dynamic(() => import('@/components/tour/VirtualTour'), {
  ssr: false,
  loading: TourBootScreen,
});

export function TourExperience({
  guideRecordings,
}: {
  guideRecordings: Record<string, string>;
}) {
  const [language, setLanguage] = useState<'tr' | 'en'>('tr');
  const hasPreloadedRef = useRef(false);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (hasPreloadedRef.current) {
      return;
    }

    hasPreloadedRef.current = true;

    // The tour renders immediately, so warm the first preview straight away.
    // Only warm the much larger mid tier after the Three.js chunk settles so
    // the image never competes with the critical JS download.
    preloadPanoramaImage(FIRST_PANORAMA_ID, 'preview');

    void import('@/components/tour/VirtualTour')
      .then(() => {
        const connection = (
          navigator as Navigator & { connection?: { saveData?: boolean } }
        ).connection;

        if (!connection?.saveData) {
          preloadPanoramaImage(FIRST_PANORAMA_ID, 'mid');
        }
      })
      .catch(() => {
        // The real dynamic import will surface a useful error when the tour starts.
      });
  }, []);

  return (
    <VirtualTour
      language={language}
      onLanguageChange={setLanguage}
      guideRecordings={guideRecordings}
    />
  );
}

export default TourExperience;
