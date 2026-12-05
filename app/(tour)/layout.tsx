import type { Metadata } from "next";
import { FIRST_PANORAMA_ID, panoramaUrl } from "@/lib/panoramas";

const title = "BAL Arşiv 360 | Sanal Gezi";
const description =
  "Bornova Anadolu Lisesi'nin tarihî fotoğraf arşivini ve günümüz kampüsünü 360° sanal geziyle keşfedin. Arşiv karelerini modern kampüs panoramalarıyla aynı deneyimde karşılaştırın.";

export const metadata: Metadata = {
  metadataBase: new URL("https://bal-arsiv-360.vercel.app"),
  title,
  description,
  keywords: [
    "Bornova Anadolu Lisesi",
    "BAL Arşiv 360",
    "tarihî fotoğraf arşivi",
    "360° sanal gezi",
    "sanal kampüs turu",
    "İzmir",
    "okul arşivi",
  ],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title,
    description,
    locale: "tr_TR",
    type: "website",
    siteName: "BAL Arşiv 360",
    images: [
      {
        url: "/og-arsiv.jpg",
        width: 1200,
        height: 630,
        alt: "Bornova Anadolu Lisesi arşivinden ana bina girişi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-arsiv.jpg"],
  },
};

export default function TourLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href={panoramaUrl(FIRST_PANORAMA_ID, "preview")}
        fetchPriority="high"
      />
      {children}
    </>
  );
}
