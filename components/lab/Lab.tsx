"use client";

import { useEffect, useState } from "react";
import { getDictionary } from "@/lib/i18n";
import {
  DEFAULT_LOCALE,
  DEFAULT_MODE,
  getScene,
  getSceneIndex,
  scenes,
  type Locale,
  type Mode,
} from "@/lib/scenes";
import { Header } from "./Header";
import { IntroDialog } from "./IntroDialog";
import { ModeTabs } from "./ModeTabs";
import { SceneStrip } from "./SceneStrip";
import { Stage } from "./Stage";

export function Lab() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const [mode, setMode] = useState<Mode>(DEFAULT_MODE);
  const [sceneId, setSceneId] = useState(scenes[0].id);
  const [introOpen, setIntroOpen] = useState(true);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const dict = getDictionary(locale);
  const scene = getScene(sceneId);
  const sceneIndex = getSceneIndex(scene.id);

  const goPrevious = () => {
    if (sceneIndex > 0) setSceneId(scenes[sceneIndex - 1].id);
  };

  const goNext = () => {
    if (sceneIndex < scenes.length - 1) {
      setSceneId(scenes[sceneIndex + 1].id);
    }
  };

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-ink">
      <Header
        dict={dict}
        locale={locale}
        onLocaleChange={setLocale}
        onOpenMethod={() => setIntroOpen(true)}
      />
      <ModeTabs dict={dict} mode={mode} onChange={setMode} />

      <main className="relative min-h-0 flex-1">
        <div
          id="viewer-panel"
          role="tabpanel"
          aria-labelledby={`tab-${mode}`}
          className="h-full"
        >
          <Stage
            scene={scene}
            mode={mode}
            locale={locale}
            dict={dict}
            onFallback={() => setMode("exhibit")}
            onPrevious={goPrevious}
            onNext={goNext}
            hasPrevious={sceneIndex > 0}
            hasNext={sceneIndex < scenes.length - 1}
          />
        </div>
      </main>

      <SceneStrip
        scenes={scenes}
        currentId={scene.id}
        locale={locale}
        dict={dict}
        onSelect={setSceneId}
      />

      <IntroDialog
        open={introOpen}
        onClose={() => setIntroOpen(false)}
        dict={dict}
      />
    </div>
  );
}
