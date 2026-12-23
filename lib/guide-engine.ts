import { MathUtils, Vector3 } from 'three';

import { guideStops, type GuideLanguage, type GuideStop } from '@/content/guided-tour';
import { findWalk, lookToPose, yawTowards, type CameraPose } from '@/lib/guide-geometry';
import { shortestAngleDelta } from '@/lib/orientation';
import { preloadPanoramaImage } from '@/lib/panorama-preload';
import { locations } from '@/lib/tour-data';

export type GuideStatus = 'idle' | 'playing' | 'paused' | 'finished';
export type GuideVoice = 'recording' | 'synthetic' | 'captions';

export interface GuideSnapshot {
  status: GuideStatus;
  phase: 'walking' | 'telling';
  stopIndex: number;
  segmentIndex: number;
  language: GuideLanguage;
  voice: GuideVoice;
  muted: boolean;
}

export interface GuideStartOptions {
  language: GuideLanguage;
  recordings: Record<string, string>;
  from: CameraPose;
  reducedMotion: boolean;
  goToLocation: (location: number) => void;
}

const SPEECH_LOCALE: Record<GuideLanguage, string> = {
  tr: 'tr-TR',
  en: 'en-GB',
  de: 'de-DE',
  fr: 'fr-FR',
};

const CHARS_PER_SECOND = 14;
const SENTENCE_GAP_MS = 450;
const PUSH_MS = 750;
const PUSH_DISTANCE = 130;
const CROSSFADE_MS = 1000;
const ARRIVAL_DISTANCE = 130;
const FREE_LOOK_HOLD_MS = 2200;
/** Long enough for the blink that turns the visitor towards the path. */
const VR_STEP_MS = 900;
const LOAD_TIMEOUT_MS = 12000;
const SILENCE =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeIn = (t: number) => t * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

function readingTime(text: string): number {
  return Math.max(2200, (text.length / CHARS_PER_SECOND) * 1000);
}

class Cancelled extends Error {}

/**
 * Drives the guided tour: walks along the tour's arrows, aims the camera at
 * what each sentence talks about and waits there until the voice is done.
 *
 * Everything visual runs on `clock`, which only advances while playing, so
 * pausing freezes the camera, the walk and the captions together.
 */
export class GuideEngine {
  private snapshot: GuideSnapshot = {
    status: 'idle',
    phase: 'walking',
    stopIndex: 0,
    segmentIndex: 0,
    language: 'tr',
    voice: 'captions',
    muted: false,
  };
  private readonly listeners = new Set<() => void>();
  private options: GuideStartOptions | null = null;

  private clock = 0;
  private run = 0;
  private waiters: Array<{ done: () => boolean; settle: (cancelled: boolean) => void }> = [];

  private readonly pose: CameraPose = { yaw: 0, pitch: 0, fov: 75 };
  private move: { from: CameraPose; to: CameraPose; start: number; ms: number } | null = null;

  /** In VR the head owns the camera, so shots are cuts instead of moves. */
  private vr = false;

  private location = -1;
  private displayed: number | null = null;

  private readonly heading = new Vector3();
  private push: { start: number; released: number | null } | null = null;
  private crossfadeStart: number | null = null;

  private lookYaw = 0;
  private lookPitch = 0;
  private lookIdleMs = 0;
  private dragging = false;

  private audio: HTMLAudioElement | null = null;
  private restartSentence: (() => void) | null = null;

  // --- React store ---
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly getSnapshot = () => this.snapshot;

  private set(patch: Partial<GuideSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach(listener => listener());
  }

  // --- Controls ---
  /** Call from a click: browsers only unlock sound inside a user gesture. */
  start(options: GuideStartOptions) {
    this.options = options;
    Object.assign(this.pose, options.from);
    this.lookYaw = 0;
    this.lookPitch = 0;
    // Sound is already unlocked in VR, where this is not a real click.
    if (!this.vr) this.unlockSound();
    this.set({ language: options.language, muted: false });
    this.playFrom(0, false);
  }

  stop() {
    this.cancelRun();
    this.options = null;
    // The visitor may wander off before starting again.
    this.location = -1;
    this.displayed = null;
    this.crossfadeStart = null;
    this.set({ status: 'idle' });
  }

  pause() {
    if (this.snapshot.status !== 'playing') return;
    this.set({ status: 'paused' });
    this.audio?.pause();
    this.cancelSpeech();
  }

  resume() {
    if (this.snapshot.status !== 'paused') return;
    this.lookIdleMs = FREE_LOOK_HOLD_MS;
    this.set({ status: 'playing' });
    if (this.audio?.dataset.active) void this.audio.play().catch(() => {});
    // speechSynthesis.resume() is unreliable on phones: say the line again.
    this.restartSentence?.();
  }

  toggle() {
    if (this.snapshot.status === 'playing') this.pause();
    else this.resume();
  }

  jumpTo(index: number) {
    if (!this.options || index < 0) return;
    if (index >= guideStops.length) {
      this.finish();
      return;
    }
    this.playFrom(index, false);
  }

  /** Call from the click that enters VR; gaze selection cannot unlock sound. */
  prepareSound() {
    if (this.snapshot.status === 'idle') this.unlockSound();
  }

  /** Can change mid-tour: the narration simply carries on. */
  setVr(vr: boolean) {
    if (this.vr === vr) return;
    this.vr = vr;
    if (this.move) Object.assign(this.pose, this.move.to);
    this.move = null;
    this.push = null;
    this.lookYaw = 0;
    this.lookPitch = 0;
  }

  setMuted(muted: boolean) {
    this.set({ muted });
    if (this.audio) this.audio.muted = muted;
    if (this.restartSentence && this.snapshot.status === 'playing') {
      this.cancelSpeech();
      this.restartSentence();
    }
  }

  // --- Free look: dragging never stops the tour, the camera drifts back ---
  setDragging(dragging: boolean) {
    this.dragging = dragging;
    this.lookIdleMs = 0;
  }

  dragLook(yaw: number, pitch: number) {
    this.lookYaw += yaw;
    this.lookPitch = MathUtils.clamp(this.lookPitch + pitch, -1.2, 1.2);
    this.lookIdleMs = 0;
  }

  // --- Scene side ---
  /** The panorama of this location is now on the sphere. */
  notifyDisplayed(location: number, isNew: boolean) {
    this.displayed = location;
    if (isNew) {
      this.crossfadeStart = this.options?.reducedMotion ? null : this.clock;
      if (this.push) this.push.released = this.clock;
    }
  }

  tick(deltaMs: number) {
    if (this.snapshot.status === 'playing' || this.snapshot.status === 'finished') {
      this.clock += deltaMs;
    }

    if (this.move) {
      const t = MathUtils.clamp((this.clock - this.move.start) / this.move.ms, 0, 1);
      const eased = easeInOut(t);
      const { from, to } = this.move;
      this.pose.yaw = from.yaw + shortestAngleDelta(from.yaw, to.yaw) * eased;
      this.pose.pitch = MathUtils.lerp(from.pitch, to.pitch, eased);
      this.pose.fov = MathUtils.lerp(from.fov, to.fov, eased);
      if (t >= 1) this.move = null;
    }

    if (!this.dragging && this.snapshot.status === 'playing') {
      this.lookIdleMs += deltaMs;
      if (this.lookIdleMs > FREE_LOOK_HOLD_MS) {
        const keep = Math.exp(-deltaMs / 450);
        this.lookYaw = shortestAngleDelta(0, this.lookYaw) * keep;
        this.lookPitch *= keep;
      }
    }

    this.waiters = this.waiters.filter(waiter => {
      if (!waiter.done()) return true;
      waiter.settle(false);
      return false;
    });
  }

  getCamera(): CameraPose {
    return {
      yaw: this.pose.yaw + this.lookYaw,
      pitch: MathUtils.clamp(this.pose.pitch + this.lookPitch, -1.35, 1.35),
      fov: this.pose.fov,
    };
  }

  /**
   * Sphere offsets that read as walking: the old panorama slides past while
   * the new one settles from ahead. `fade` is the old panorama's opacity.
   */
  getWalk(current: Vector3, previous: Vector3): { fade: number } {
    current.set(0, 0, 0);
    previous.set(0, 0, 0);

    const fadeT =
      this.crossfadeStart === null
        ? 1
        : MathUtils.clamp((this.clock - this.crossfadeStart) / CROSSFADE_MS, 0, 1);

    if (this.push) {
      if (this.push.released === null) {
        const t = MathUtils.clamp((this.clock - this.push.start) / PUSH_MS, 0, 1);
        current.copy(this.heading).multiplyScalar(-PUSH_DISTANCE * easeIn(t));
      } else {
        current.copy(this.heading).multiplyScalar(ARRIVAL_DISTANCE * (1 - easeOut(fadeT)));
        previous.copy(this.heading).multiplyScalar(-PUSH_DISTANCE * (1 + easeOut(fadeT)));
        if (fadeT >= 1) this.push = null;
      }
    }

    return { fade: 1 - fadeT };
  }

  // --- Script ---
  private playFrom(index: number, walkIn: boolean) {
    this.cancelRun();
    const run = this.run;
    this.set({ status: 'playing', phase: 'walking', stopIndex: index, segmentIndex: 0 });

    void this.script(run, index, walkIn).catch(error => {
      if (!(error instanceof Cancelled)) {
        console.error('[guide]', error);
        this.stop();
      }
    });
  }

  private async script(run: number, first: number, walkIn: boolean) {
    for (let index = first; index < guideStops.length; index += 1) {
      const stop = guideStops[index];
      this.set({ phase: 'walking', stopIndex: index, segmentIndex: 0 });
      await this.travel(run, stop, walkIn || index > first);
      this.preloadAfter(index);
      this.set({ phase: 'telling' });
      await this.tell(run, stop);
    }
    this.finish();
  }

  private finish() {
    this.cancelRun();
    this.set({ status: 'finished', phase: 'telling' });
  }

  private async travel(run: number, stop: GuideStop, walkIn: boolean) {
    const walk = walkIn ? findWalk(this.location, stop.location) : null;

    if (!walk || this.options?.reducedMotion) {
      if (this.location !== stop.location || this.displayed !== stop.location) {
        await this.enter(run, stop.location);
      }
      return;
    }

    for (const next of walk) {
      const yaw = yawTowards(this.location, next) ?? this.pose.yaw;
      if (this.vr) {
        this.aim({ yaw, pitch: 0, fov: 74 }, 1);
        await this.wait(run, VR_STEP_MS);
        await this.enter(run, next);
        await this.wait(run, CROSSFADE_MS);
        continue;
      }

      const turn = Math.abs(shortestAngleDelta(this.pose.yaw, yaw));
      const ms = 350 + turn * 420;
      this.aim({ yaw, pitch: -0.03, fov: 74 }, ms);
      // Set off before the turn has fully settled, as people do.
      await this.wait(run, ms * 0.85);

      this.heading.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      this.push = { start: this.clock, released: null };
      await this.wait(run, PUSH_MS);
      await this.enter(run, next);
      await this.wait(run, CROSSFADE_MS * 0.55);
    }
  }

  private async enter(run: number, location: number) {
    this.location = location;
    this.options?.goToLocation(location);
    const deadline = this.clock + LOAD_TIMEOUT_MS;
    await this.until(run, () => this.displayed === location || this.clock > deadline);
  }

  private preloadAfter(index: number) {
    const next = guideStops[index + 1];
    if (!next) return;
    for (const location of findWalk(guideStops[index].location, next.location) ?? []) {
      preloadPanoramaImage(locations[location].panoramaId, 'preview');
    }
    preloadPanoramaImage(locations[next.location].panoramaId, 'mid');
  }

  // --- Narration ---
  private async tell(run: number, stop: GuideStop) {
    const { language } = this.snapshot;
    const recording = this.options?.recordings[`${language}/${stop.id}`];

    if (recording && (await this.tellRecording(run, stop, recording))) return;

    for (let index = 0; index < stop.segments.length; index += 1) {
      const text = stop.segments[index].text[language];
      this.show(stop, index, readingTime(text));
      await this.say(run, text);
      await this.wait(run, SENTENCE_GAP_MS);
    }
  }

  /** Aims at the sentence's subject, then keeps drifting while it is told. */
  private show(stop: GuideStop, index: number, ms: number) {
    const { look, panTo } = stop.segments[index];
    const target = lookToPose(stop.location, look);
    this.set({ segmentIndex: index });

    if (this.vr || this.options?.reducedMotion) {
      Object.assign(this.pose, target);
      this.move = null;
      return;
    }

    const turn = Math.abs(shortestAngleDelta(this.pose.yaw, target.yaw));
    const arrive = Math.min(ms * 0.5, 900 + turn * 550);
    this.aim(target, arrive);

    const run = this.run;
    const rest = Math.max(1500, ms - arrive);
    const drift = panTo
      ? lookToPose(stop.location, panTo)
      : { yaw: target.yaw + 0.05, pitch: target.pitch, fov: target.fov - 5 };
    void this.wait(run, arrive)
      .then(() => {
        if (this.snapshot.segmentIndex === index && !this.vr) this.aim(drift, rest);
      })
      .catch(() => {});
  }

  /** Returns false when the file cannot be played, so the text is read instead. */
  private async tellRecording(run: number, stop: GuideStop, url: string): Promise<boolean> {
    const audio = this.audio;
    if (!audio) return false;

    let failed = false;
    const onError = () => {
      failed = true;
    };
    audio.addEventListener('error', onError);
    audio.src = url;
    audio.muted = this.snapshot.muted;
    audio.dataset.active = '1';
    this.set({ voice: 'recording' });

    try {
      if (this.snapshot.status === 'playing') {
        await audio.play().catch(error => {
          // AbortError only means the visitor paused before playback began.
          if ((error as DOMException).name !== 'AbortError') failed = true;
        });
      }
      await this.until(run, () => failed || Number.isFinite(audio.duration));
      if (failed) return false;

      const cues = this.cuesFor(stop, audio.duration);
      for (let index = 0; index < stop.segments.length; index += 1) {
        const end = cues[index + 1] ?? audio.duration;
        this.show(stop, index, (end - cues[index]) * 1000);
        await this.until(run, () => failed || audio.ended || audio.currentTime >= end);
      }
      await this.until(run, () => failed || audio.ended);
      await this.wait(run, SENTENCE_GAP_MS);
      return true;
    } finally {
      audio.removeEventListener('error', onError);
      if (run === this.run) delete audio.dataset.active;
    }
  }

  private cuesFor(stop: GuideStop, duration: number): number[] {
    const { language } = this.snapshot;
    const manual = stop.cues?.[language];
    if (manual?.length === stop.segments.length) return manual;

    const lengths = stop.segments.map(segment => segment.text[language].length);
    const total = lengths.reduce((sum, length) => sum + length, 0);
    let before = 0;
    return lengths.map(length => {
      const cue = (before / total) * duration;
      before += length;
      return cue;
    });
  }

  private async say(run: number, text: string) {
    let finished = false;
    let attempt = 0;

    const begin = () => {
      const current = ++attempt;
      const voice = this.findVoice();
      this.set({ voice: voice ? 'synthetic' : 'captions' });

      const startedAt = this.clock;
      const reading = readingTime(text);
      const readSilently = () => {
        void this.until(run, () => attempt !== current || this.clock - startedAt >= reading)
          .then(() => {
            if (attempt === current) finished = true;
          })
          .catch(() => {});
      };

      if (!voice || this.snapshot.muted) {
        readSilently();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      let spoke = false;
      utterance.onstart = () => {
        spoke = true;
      };
      utterance.onend = () => {
        if (attempt !== current || this.snapshot.status !== 'playing') return;
        // A broken voice "ends" at once; leave the caption up long enough to read.
        if (this.clock - startedAt < reading * 0.35) readSilently();
        else finished = true;
      };
      utterance.onerror = () => {
        if (attempt === current && this.snapshot.status === 'playing') readSilently();
      };
      window.speechSynthesis.speak(utterance);

      // Some browsers never start, or never report the end. Do not hang.
      void this.until(
        run,
        () => attempt !== current || this.clock - startedAt > (spoke ? reading * 2.5 : reading),
      )
        .then(() => {
          if (attempt === current) finished = true;
        })
        .catch(() => {});
    };

    this.restartSentence = begin;
    try {
      if (this.snapshot.status === 'playing') begin();
      await this.until(run, () => finished);
    } finally {
      attempt = -1;
      if (run === this.run) {
        this.restartSentence = null;
        this.cancelSpeech();
      }
    }
  }

  private findVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const locale = SPEECH_LOCALE[this.snapshot.language];
    const voices = window.speechSynthesis
      .getVoices()
      .filter(voice => voice.lang.replace('_', '-').toLowerCase().startsWith(locale.slice(0, 2)));
    const exact = voices.filter(voice => voice.lang.replace('_', '-') === locale);
    return (
      exact.find(voice => /natural|premium|enhanced|google/i.test(voice.name)) ??
      exact[0] ??
      voices[0] ??
      null
    );
  }

  private unlockSound() {
    this.audio ??= new Audio();
    this.audio.preload = 'auto';
    this.audio.src = SILENCE;
    void this.audio.play().catch(() => {});
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(''));
    }
  }

  private cancelSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  // --- Time ---
  private aim(to: CameraPose, ms: number) {
    if (this.vr) {
      Object.assign(this.pose, to);
      return;
    }
    this.move = { from: { ...this.pose }, to, start: this.clock, ms: Math.max(1, ms) };
  }

  private wait(run: number, ms: number) {
    const end = this.clock + ms;
    return this.until(run, () => this.clock >= end);
  }

  private until(run: number, done: () => boolean): Promise<void> {
    return new Promise((resolve, reject) => {
      if (run !== this.run) {
        reject(new Cancelled());
        return;
      }
      this.waiters.push({
        done,
        settle: cancelled => (cancelled ? reject(new Cancelled()) : resolve()),
      });
    });
  }

  private cancelRun() {
    this.run += 1;
    const waiters = this.waiters;
    this.waiters = [];
    waiters.forEach(waiter => waiter.settle(true));
    this.move = null;
    this.push = null;
    this.restartSentence = null;
    this.cancelSpeech();
    if (this.audio) {
      this.audio.pause();
      delete this.audio.dataset.active;
    }
  }
}
