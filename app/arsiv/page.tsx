import type { Metadata } from "next";

import { ArchiveHub } from "@/components/archive/ArchiveHub";

export const metadata: Metadata = {
  title: "Arşiv Galerisi | BAL Arşiv 360",
  description:
    "Bornova Anadolu Lisesi arşivindeki fotoğrafları tek galeride keşfedin. Noktalama haritası, her fotoğrafın okulun hangi konumuna ait olduğunu gösterir.",
  robots: {
    index: true,
    follow: true,
  },
};

export default function ArsivPage() {
  return <ArchiveHub />;
}
