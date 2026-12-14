import type { Metadata } from "next";
import { Suspense } from "react";

import { NewMemoryPageClient } from "@/components/album/NewMemoryPageClient";

export const metadata: Metadata = {
  title: "Anı Bırak | BAL Arşiv 360",
  description:
    "Bornova Anadolu Lisesi anı albümüne fotoğraf ve hikâye bırak. Gönderiler moderasyon sonrası yayınlanır.",
  robots: { index: false, follow: true },
};

export default function NewMemoryPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-ink px-5 py-10 text-center text-sm text-paper-dim">
          Sayfa yükleniyor…
        </main>
      }
    >
      <NewMemoryPageClient />
    </Suspense>
  );
}
