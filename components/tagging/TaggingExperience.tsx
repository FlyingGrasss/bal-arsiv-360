"use client";

import dynamic from "next/dynamic";

const TaggingWorkbench = dynamic(
  () => import("@/components/tagging/TaggingWorkbench").then((module) => module.TaggingWorkbench),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-dvh items-center justify-center bg-ink">
        <span className="sr-only">Etiketleme yükleniyor…</span>
        <span
          aria-hidden
          className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent"
        />
      </div>
    ),
  },
);

export function TaggingExperience() {
  return <TaggingWorkbench />;
}
