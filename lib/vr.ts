// VR mode capability detection shared by the tour shell and the in-canvas rig.

/**
 * `xr`        — a WebXR headset/browser (Quest, Pico, Vision Pro, PC VR).
 * `cardboard` — phone in a Cardboard-style viewer: split-screen stereo plus
 *               the gyroscope. Used wherever WebXR immersive-vr is missing.
 */
export type VrKind = 'xr' | 'cardboard';

type NavigatorWithXr = Navigator & {
  xr?: {
    isSessionSupported: (mode: 'immersive-vr') => Promise<boolean>;
  };
};

export async function isImmersiveVrSupported(): Promise<boolean> {
  if (typeof navigator === 'undefined') {
    return false;
  }

  const xr = (navigator as NavigatorWithXr).xr;
  if (!xr || typeof window === 'undefined' || !window.isSecureContext) {
    return false;
  }

  try {
    return await xr.isSessionSupported('immersive-vr');
  } catch {
    return false;
  }
}

/** Phones and tablets: coarse pointer plus an orientation sensor API. */
export function isCardboardCapable(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return coarse && 'DeviceOrientationEvent' in window;
}

/** `?vr=1` shows the button on any device, which helps desktop testing. */
export function isVrForced(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  return new URLSearchParams(window.location.search).get('vr') === '1';
}

export async function detectVrKind(): Promise<VrKind | null> {
  if (await isImmersiveVrSupported()) {
    return 'xr';
  }

  if (isCardboardCapable() || isVrForced()) {
    return 'cardboard';
  }

  return null;
}

/** Best-effort fullscreen + landscape lock + wake lock for Cardboard. */
export async function enterCardboardPresentation(): Promise<() => void> {
  const cleanups: Array<() => void> = [];
  const root = document.documentElement;

  try {
    if (!document.fullscreenElement && root.requestFullscreen) {
      await root.requestFullscreen({ navigationUI: 'hide' });
      cleanups.push(() => {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
      });
    }
  } catch {
    // iPhone Safari has no element fullscreen; the tour still works.
  }

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape') => Promise<void>;
    };
    if (orientation?.lock) {
      await orientation.lock('landscape');
      cleanups.push(() => orientation.unlock?.());
    }
  } catch {
    // Orientation lock needs fullscreen and is Android-only.
  }

  try {
    const wakeLock = await navigator.wakeLock?.request('screen');
    if (wakeLock) {
      cleanups.push(() => void wakeLock.release().catch(() => {}));
    }
  } catch {
    // Wake lock is optional.
  }

  return () => {
    cleanups.reverse().forEach(cleanup => cleanup());
  };
}
