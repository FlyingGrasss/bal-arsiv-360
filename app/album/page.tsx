import type { Metadata } from "next";

import { AlbumExperience } from "@/components/album/AlbumExperience";

export const metadata: Metadata = {
  title: "BAL Anı Albümü | Bornova Anadolu Lisesi",
  description:
    "Bornova Anadolu Lisesi mezunlarının fotoğrafları, anıları ve hikâyeleri. Sen de bir anı bırak.",
  alternates: { canonical: "/album" },
};

export default function AlbumPage() {
  return <AlbumExperience />;
}
