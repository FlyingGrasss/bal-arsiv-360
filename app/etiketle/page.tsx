import type { Metadata } from "next";
import { TaggingExperience } from "@/components/tagging/TaggingExperience";

export const metadata: Metadata = {
  title: "Etiketleme — Arşiv Konumları | BAL Arşiv 360",
  description:
    "Arşiv fotoğraflarını 360° tur konumlarına atayan iç çalışma aracı.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function EtiketlePage() {
  return <TaggingExperience />;
}
