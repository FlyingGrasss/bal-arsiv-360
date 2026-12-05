"use client";

import dynamic from "next/dynamic";

const NoktalamaEditor = dynamic(
  () => import("@/components/noktalama/NoktalamaEditor").then((module) => module.NoktalamaEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-dvh items-center justify-center bg-ink">
        <span className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    ),
  },
);

export function NoktalamaExperience() {
  return <NoktalamaEditor />;
}
