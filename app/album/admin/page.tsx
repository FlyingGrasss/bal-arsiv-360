import type { Metadata } from "next";

import { AlbumAdmin } from "@/components/album/AlbumAdmin";

export const metadata: Metadata = {
  title: "Anı Moderasyonu | BAL Arşiv 360",
  robots: { index: false, follow: false },
};

export default function AlbumAdminPage() {
  return <AlbumAdmin />;
}
