'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Glasses, Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';

import { GUIDE_LANGUAGES, guideStops, type GuideLanguage } from '@/content/guided-tour';
import { getArchiveEntry } from '@/lib/archive-catalog';
import { GUIDE_LANGUAGE_NAMES, guideCopy, guideEntryCopy } from '@/lib/guide-copy';
import type { GuideEngine } from '@/lib/guide-engine';
import type { Language } from '@/lib/tour-copy';

const roundButton =
  'inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 disabled:cursor-default disabled:opacity-35';

/** "Guided tour" button that opens into the language choice. */
export function GuideEntry({
  language,
  onStart,
}: {
  language: Language;
  onStart: (language: GuideLanguage) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const firstChoiceRef = useRef<HTMLButtonElement>(null);
  const t = guideEntryCopy[language];

  useEffect(() => {
    if (!isOpen) return;
    firstChoiceRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-30 inline-flex h-12 -translate-x-1/2 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-white/95 pl-4 pr-5 text-sm font-semibold text-gray-900 shadow-lg transition-colors hover:bg-white"
      >
        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
        {t.button}
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-labelledby="guide-choose"
      className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-30 w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl bg-white p-4 text-gray-900 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="guide-choose" className="text-base font-semibold">{t.choose}</h2>
          <p className="text-sm text-gray-600">{t.about(guideStops.length)}</p>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label={t.close}
          className="-mr-2 -mt-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {GUIDE_LANGUAGES.map((code, index) => (
          <button
            key={code}
            ref={index === 0 ? firstChoiceRef : undefined}
            type="button"
            lang={code}
            onClick={() => {
              setIsOpen(false);
              onStart(code);
            }}
            className="h-12 cursor-pointer rounded-xl bg-gray-100 text-sm font-semibold transition-colors hover:bg-gray-200"
          >
            {GUIDE_LANGUAGE_NAMES[code]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Captions, archive photo and controls while the guide is running. */
export function GuideOverlay({
  engine,
  onExit,
  onReplay,
  onEnterVr,
}: {
  engine: GuideEngine;
  onExit: () => void;
  onReplay: (language: GuideLanguage) => void;
  /** Absent on devices without a VR mode. */
  onEnterVr?: () => void;
}) {
  const guide = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  const { status, phase, stopIndex, segmentIndex, language, voice, muted } = guide;
  const t = guideCopy[language];
  const stop = guideStops[stopIndex];
  const segment = stop.segments[segmentIndex];
  const photo = phase === 'telling' ? getArchiveEntry(segment.photo) : null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const { stopIndex: index, status: now } = engine.getSnapshot();
      const onButton = event.target instanceof HTMLButtonElement;

      if (event.key === 'Escape') onExit();
      else if (now === 'finished') return;
      else if (event.key === 'ArrowRight') engine.jumpTo(index + 1);
      else if (event.key === 'ArrowLeft') engine.jumpTo(index - 1);
      else if (event.key === ' ' && !onButton) {
        event.preventDefault();
        engine.toggle();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, onExit]);

  if (status === 'finished') {
    return (
      <div
        lang={language}
        className="absolute inset-0 z-40 flex items-end justify-center bg-gradient-to-t from-black/80 to-transparent p-6 pb-[max(3rem,env(safe-area-inset-bottom))]"
      >
        <div className="text-center text-white">
          <h2 className="font-serif text-3xl">{t.finishedTitle}</h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              autoFocus
              onClick={onExit}
              className="h-12 cursor-pointer rounded-full bg-white px-6 text-sm font-semibold text-gray-900 hover:bg-gray-100"
            >
              {t.explore}
            </button>
            <button
              type="button"
              onClick={() => onReplay(language)}
              className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-white/20 px-5 text-sm font-semibold hover:bg-white/30"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t.replay}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isPlaying = status === 'playing';

  return (
    <div lang={language} className="pointer-events-none absolute inset-0 z-40 select-none text-white">
      {photo && (
        <figure
          key={photo.id}
          className="guide-photo absolute left-4 top-4 w-[min(24rem,62vw)] overflow-hidden rounded-sm bg-[#f2ece1] p-1.5 pb-0 shadow-2xl sm:left-6 sm:top-6 sm:p-2 sm:pb-0"
        >
          <div className="max-h-[42vh] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP, same as the gallery */}
            <img
              src={photo.image}
              alt=""
              width={photo.width}
              height={photo.height}
              className="guide-photo-image block h-auto max-h-[42vh] w-full object-cover"
            />
          </div>
          <figcaption className="py-1.5 text-center font-serif text-xs text-[#17140f] sm:text-sm">
            {t.archive}
          </figcaption>
        </figure>
      )}

      <button
        type="button"
        onClick={onExit}
        aria-label={t.exit}
        title={t.exit}
        className="pointer-events-auto absolute right-4 top-4 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/55 transition-colors hover:bg-black/75"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-20 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="flex min-h-[8.5rem] flex-col justify-end text-center sm:min-h-[7rem]" aria-live="polite">
            {phase === 'walking' ? (
              <div key={`walk-${stopIndex}`} className="guide-rise">
                <p className="text-sm text-white/80">{t.next}</p>
                <p className="font-serif text-2xl sm:text-3xl">{stop.title[language]}</p>
              </div>
            ) : (
              <div key={`${stopIndex}-${segmentIndex}`} className="guide-rise">
                <p className="text-sm text-white/80">{stop.title[language]}</p>
                <p className="mt-1 text-balance text-base leading-snug sm:text-xl sm:leading-snug">
                  {segment.text[language]}
                </p>
              </div>
            )}
          </div>

          <div className="pointer-events-auto mt-3 flex" role="group" aria-label={t.stops}>
            {guideStops.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => engine.jumpTo(index)}
                aria-label={item.title[language]}
                aria-current={index === stopIndex ? 'step' : undefined}
                title={item.title[language]}
                className="group flex h-8 flex-1 cursor-pointer items-center px-0.5"
              >
                <span
                  className={`h-1 w-full rounded-full transition-colors ${
                    index < stopIndex
                      ? 'bg-white/80'
                      : index === stopIndex
                        ? 'bg-[#e0ad72]'
                        : 'bg-white/30 group-hover:bg-white/60'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="pointer-events-auto grid grid-cols-[1fr_auto_1fr] items-center">
            <p className="pr-2 text-xs text-white/70">
              {voice === 'synthetic' && !muted ? t.syntheticVoice : ''}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className={roundButton}
                disabled={stopIndex === 0}
                onClick={() => engine.jumpTo(stopIndex - 1)}
                aria-label={t.previousStop}
              >
                <SkipBack className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => engine.toggle()}
                aria-label={isPlaying ? t.pause : t.play}
                className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-gray-900 transition-colors hover:bg-gray-200"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className={roundButton}
                onClick={() => engine.jumpTo(stopIndex + 1)}
                aria-label={t.nextStop}
              >
                <SkipForward className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex justify-self-end">
              {onEnterVr && (
                <button
                  type="button"
                  className={roundButton}
                  onClick={onEnterVr}
                  aria-label={t.enterVr}
                  title={t.enterVr}
                >
                  <Glasses className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className={roundButton}
                onClick={() => engine.setMuted(!muted)}
                aria-label={muted ? t.unmute : t.mute}
              >
                {muted ? (
                  <VolumeX className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
