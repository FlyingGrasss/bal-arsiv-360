import type { Metadata } from "next";

import { MemoryForm } from "@/components/album/MemoryForm";

export const metadata: Metadata = {
  title: "Anı Bırak | BAL Arşiv 360",
  description:
    "Bornova Anadolu Lisesi anı albümüne fotoğraf ve hikâye bırak. Gönderiler moderasyon sonrası yayınlanır.",
  robots: { index: false, follow: true },
};

export default function NewMemoryPage() {
  return <MemoryForm />;
}
