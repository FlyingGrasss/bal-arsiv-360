'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { GUIDE_LANGUAGES, guideStops, type GuideLanguage } from '@/content/guided-tour';
import { getArchiveEntry } from '@/lib/archive-catalog';
import { useArchiveTexture } from '@/lib/archive-photo-texture';
import { GUIDE_LANGUAGE_NAMES, guideCopy, guideEntryCopy } from '@/lib/guide-copy';
import type { GuideEngine } from '@/lib/guide-engine';
import { shortestAngleDelta } from '@/lib/orientation';
import type { Language } from '@/lib/tour-copy';

const PANEL_DISTANCE = 3;
/** Subjects this close to the gaze are easy to find without help. */
const COMFORT_ANGLE = THREE.MathUtils.degToRad(35);
const FOLLOW_START = THREE.MathUtils.degToRad(40);
const FOLLOW_STOP = THREE.MathUtils.degToRad(6);
const BLINK_CLOSE_MS = 180;
const BLINK_OPEN_MS = 280;

interface StageParts {
  world: THREE.Object3D;
  panel: THREE.Object3D;
  blink: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
}

/**
 * Turns the world instead of the head. The visitor's own movement is never
 * overridden; when a sentence is about something out of view, the world is
 * re-aimed while the view is dark, like a blink, because visible forced
 * rotation causes motion sickness.
 */
class VrStage {
  private readonly forward = new THREE.Vector3();
  private headYaw = 0;
  private panelYaw: number | null = null;
  private following = false;
  private aimedYaw: number | null = null;
  private blink: { elapsed: number; turned: boolean } | null = null;

  update(camera: THREE.Camera, engine: GuideEngine, deltaMs: number, parts: StageParts) {
    camera.getWorldDirection(this.forward);
    // Yaw is meaningless while looking straight up or down.
    if (Math.abs(this.forward.y) < 0.92) {
      this.headYaw = Math.atan2(-this.forward.x, -this.forward.z);
    }

    if (engine.getSnapshot().status === 'idle') {
      this.aimedYaw = null;
    } else {
      const subject = engine.getCamera().yaw;
      if (subject !== this.aimedYaw) {
        this.aimedYaw = subject;
        const away = shortestAngleDelta(this.headYaw, subject + parts.world.rotation.y);
        if (Math.abs(away) > COMFORT_ANGLE) this.blink ??= { elapsed: 0, turned: false };
      }
    }

    let darkness = 0;
    if (this.blink) {
      this.blink.elapsed += deltaMs;
      const { elapsed } = this.blink;
      if (elapsed < BLINK_CLOSE_MS) {
        darkness = elapsed / BLINK_CLOSE_MS;
      } else {
        if (!this.blink.turned) {
          this.blink.turned = true;
          // Draw one fully dark frame before anything moves into place.
          this.blink.elapsed = BLINK_CLOSE_MS;
          if (this.aimedYaw !== null) parts.world.rotation.y = this.headYaw - this.aimedYaw;
          this.panelYaw = this.headYaw;
          darkness = 1;
        } else {
          darkness = 1 - (elapsed - BLINK_CLOSE_MS) / BLINK_OPEN_MS;
          if (darkness <= 0) this.blink = null;
        }
      }
    }
    parts.blink.visible = darkness > 0;
    parts.blink.material.opacity = THREE.MathUtils.clamp(darkness, 0, 1);
    camera.getWorldPosition(parts.blink.position);

    // The panel waits for the head to turn away, then catches up.
    this.panelYaw ??= this.headYaw;
    const behind = shortestAngleDelta(this.panelYaw, this.headYaw);
    if (Math.abs(behind) > FOLLOW_START) this.following = true;
    if (Math.abs(behind) < FOLLOW_STOP) this.following = false;
    if (this.following) this.panelYaw += behind * (1 - Math.exp(-deltaMs / 260));
    camera.getWorldPosition(parts.panel.position);
    parts.panel.rotation.y = this.panelYaw;
  }
}

type Draw = (context: CanvasRenderingContext2D, width: number, height: number, font: string) => void;

interface PanelProps {
  /** Degrees; positive yaw is left, positive pitch is up. */
  yaw?: number;
  pitch: number;
  width: number;
  height: number;
  draw: Draw;
  onSelect?: () => void;
}

/** Canvas-drawn card facing the viewer. */
function Panel({ yaw = 0, pitch, width, height, draw, onSelect }: PanelProps) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * 480);
    canvas.height = Math.round(height * 480);
    const context = canvas.getContext('2d');
    if (context) {
      draw(context, canvas.width, canvas.height, getComputedStyle(document.body).fontFamily);
    }
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.minFilter = THREE.LinearFilter;
    result.generateMipmaps = false;
    return result;
  }, [draw, height, width]);

  useEffect(() => () => texture.dispose(), [texture]);

  // Read by the VR gaze/controller pointer (components/tour/VrMode.tsx).
  const userData = useMemo(() => (onSelect ? { vrSelect: onSelect, vrDeliberate: true } : {}), [onSelect]);

  return (
    <group rotation={[THREE.MathUtils.degToRad(pitch), THREE.MathUtils.degToRad(yaw), 0, 'YXZ']}>
      <mesh position={[0, 0, -PANEL_DISTANCE]} renderOrder={990} userData={userData}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  // Split on plain spaces only, so French "\u00a0?" stays on its word.
  for (const word of text.split(' ')) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawCaption(title: string, text: string): Draw {
  return (context, width, height, font) => {
    context.fillStyle = 'rgba(14, 13, 11, 0.82)';
    context.beginPath();
    context.roundRect(0, 0, width, height, 36);
    context.fill();
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    if (!text) {
      context.fillStyle = '#ffffff';
      context.font = `600 72px ${font}`;
      const lines = wrapText(context, title, width - 100);
      lines.forEach((line, index) => {
        context.fillText(line, width / 2, height / 2 + (index - (lines.length - 1) / 2) * 84);
      });
      return;
    }

    context.fillStyle = '#e0ad72';
    context.font = `600 40px ${font}`;
    context.fillText(title, width / 2, 52);

    // Longest languages shrink instead of overflowing the card.
    let size = 56;
    let lines: string[] = [];
    for (; size >= 34; size -= 4) {
      context.font = `500 ${size}px ${font}`;
      lines = wrapText(context, text, width - 90);
      if (lines.length * size * 1.25 <= height - 110) break;
    }
    context.fillStyle = '#ffffff';
    const lineHeight = size * 1.25;
    const middle = 88 + (height - 108) / 2;
    lines.forEach((line, index) => {
      context.fillText(line, width / 2, middle + (index - (lines.length - 1) / 2) * lineHeight);
    });
  };
}

function drawButton(label: string, strong = false): Draw {
  return (context, width, height, font) => {
    context.fillStyle = strong ? '#f2ece1' : 'rgba(14, 13, 11, 0.82)';
    context.beginPath();
    context.roundRect(0, 0, width, height, height / 2);
    context.fill();
    context.fillStyle = strong ? '#17140f' : '#ffffff';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    let size = 44;
    do {
      context.font = `600 ${size}px ${font}`;
      size -= 3;
    } while (size > 22 && context.measureText(label).width > width - 48);
    context.fillText(label, width / 2, height / 2 + 2);
  };
}

function ButtonPanel({
  label,
  strong,
  ...placement
}: { label: string; strong?: boolean; onSelect: () => void } & Pick<PanelProps, 'yaw' | 'pitch' | 'width'>) {
  const draw = useMemo(() => drawButton(label, strong), [label, strong]);
  return <Panel {...placement} height={0.24} draw={draw} />;
}

function PhotoPanel({ url, aspect }: { url: string; aspect: number }) {
  const texture = useArchiveTexture(url);
  if (!texture) return null;

  const width = Math.min(1.25, 1 * aspect);
  const height = width / aspect;
  return (
    <group rotation={[THREE.MathUtils.degToRad(9), THREE.MathUtils.degToRad(25), 0, 'YXZ']}>
      <group position={[0, 0, -PANEL_DISTANCE]} rotation={[0, 0, 0.026]}>
        <mesh renderOrder={988}>
          <planeGeometry args={[width + 0.08, height + 0.08]} />
          <meshBasicMaterial color="#f2ece1" transparent depthTest={false} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh renderOrder={989}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** Language choice near the feet, so a tour can begin without leaving VR. */
function StartMenu({
  language,
  onStart,
}: {
  language: Language;
  onStart: (language: GuideLanguage) => void;
}) {
  const t = guideEntryCopy[language];
  const drawTitle = useMemo(() => drawButton(t.button), [t.button]);
  const choices = useMemo(
    () => GUIDE_LANGUAGES.map(code => ({ code, select: () => onStart(code) })),
    [onStart],
  );

  return (
    <>
      <Panel pitch={-31} width={0.9} height={0.24} draw={drawTitle} />
      {choices.map(({ code, select }, index) => (
        <ButtonPanel
          key={code}
          label={GUIDE_LANGUAGE_NAMES[code]}
          strong
          yaw={index % 2 === 0 ? 10.5 : -10.5}
          pitch={index < 2 ? -37 : -43}
          width={0.74}
          onSelect={select}
        />
      ))}
    </>
  );
}

function GuidePanels({
  engine,
  onExit,
  onReplay,
}: {
  engine: GuideEngine;
  onExit: () => void;
  onReplay: (language: GuideLanguage) => void;
}) {
  const { status, phase, stopIndex, segmentIndex, language } = useSyncExternalStore(
    engine.subscribe,
    engine.getSnapshot,
    engine.getSnapshot,
  );
  const t = guideCopy[language];
  const stop = guideStops[stopIndex];
  const segment = stop.segments[segmentIndex];
  const isFinished = status === 'finished';
  const isTelling = phase === 'telling' && !isFinished;
  const photo = isTelling ? getArchiveEntry(segment.photo) : null;

  const title = isFinished
    ? t.finishedTitle
    : isTelling
      ? stop.title[language]
      : `${t.next}: ${stop.title[language]}`;
  const text = isTelling ? segment.text[language] : '';
  const draw = useMemo(() => drawCaption(title, text), [text, title]);

  const actions = useMemo(
    () => ({
      toggle: () => engine.toggle(),
      next: () => engine.jumpTo(engine.getSnapshot().stopIndex + 1),
      replay: () => onReplay(language),
    }),
    [engine, language, onReplay],
  );

  return (
    <>
      <Panel pitch={-22} width={2.2} height={text ? 0.8 : 0.46} draw={draw} />
      {photo && <PhotoPanel key={photo.id} url={photo.preview} aspect={photo.aspect} />}
      {isFinished ? (
        <>
          <ButtonPanel label={t.explore} strong yaw={12.5} pitch={-32} width={1} onSelect={onExit} />
          <ButtonPanel label={t.replay} yaw={-12.5} pitch={-32} width={1} onSelect={actions.replay} />
        </>
      ) : (
        <>
          <ButtonPanel
            label={status === 'playing' ? t.pause : t.play}
            strong
            yaw={0}
            pitch={-34}
            width={0.7}
            onSelect={actions.toggle}
          />
          <ButtonPanel label={t.nextStop} yaw={-17.5} pitch={-34} width={0.7} onSelect={actions.next} />
          <ButtonPanel label={t.end} yaw={17.5} pitch={-34} width={0.7} onSelect={onExit} />
        </>
      )}
    </>
  );
}

/** Everything the guided tour needs inside a headset or Cardboard viewer. */
export function GuideVr({
  engine,
  isActive,
  language,
  worldRef,
  onStart,
  onExit,
}: {
  engine: GuideEngine;
  isActive: boolean;
  language: Language;
  worldRef: RefObject<THREE.Group | null>;
  onStart: (language: GuideLanguage) => void;
  onExit: () => void;
}) {
  const [stage] = useState(() => new VrStage());
  const invalidate = useThree(state => state.invalidate);
  const panelRef = useRef<THREE.Group>(null);
  const blinkRef = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(null);

  // The flat view expects the world where it was.
  useEffect(() => {
    const world = worldRef.current;
    return () => {
      world?.rotation.set(0, 0, 0);
      invalidate();
    };
  }, [invalidate, worldRef]);

  useFrame((state, delta) => {
    if (worldRef.current && panelRef.current && blinkRef.current) {
      stage.update(state.camera, engine, Math.min(delta, 0.1) * 1000, {
        world: worldRef.current,
        panel: panelRef.current,
        blink: blinkRef.current,
      });
    }
  });

  return (
    <>
      <group ref={panelRef}>
        {isActive ? (
          <GuidePanels engine={engine} onExit={onExit} onReplay={onStart} />
        ) : (
          <StartMenu language={language} onStart={onStart} />
        )}
      </group>
      <mesh ref={blinkRef} visible={false} renderOrder={1100} frustumCulled={false}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#000000" side={THREE.BackSide} transparent depthTest={false} depthWrite={false} />
      </mesh>
    </>
  );
}
