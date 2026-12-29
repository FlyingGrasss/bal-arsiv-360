import type { Metadata, Viewport } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin-ext"],
  variable: "--font-lora",
  display: "swap",
});

const baseUrl = "https://bal-zaman-laboratuvari.vercel.app";
const title = "BAL Arşiv 360 | Tarihî Fotoğraflar ve 360° Kampüs Turu";
const description =
  "Bornova Anadolu Lisesi'nin tarihî fotoğraf arşivini ve güncel kampüsünü 360° sanal turla keşfedin. Arşiv karelerini konumlarına göre gezin.";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title,
  description,
  applicationName: "BAL Arşiv 360",
  category: "education",
  keywords: [
    "Bornova Anadolu Lisesi",
    "BAL",
    "BAL Arşiv 360",
    "tarihî fotoğraf arşivi",
    "okul arşivi",
    "360 sanal tur",
    "sanal kampüs",
    "İzmir",
    "Bornova",
    "mezun anıları",
    "BAL tarihi",
  ],
  authors: [{ name: "Bornova Anadolu Lisesi" }],
  creator: "Bornova Anadolu Lisesi",
  publisher: "Bornova Anadolu Lisesi",
  manifest: "/manifest.json",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title,
    description,
    url: baseUrl,
    siteName: "BAL Arşiv 360",
    images: [
      {
        url: "/og-bal-arsiv-360.jpg",
        width: 1200,
        height: 630,
        alt: "Bornova Anadolu Lisesi logosu ve BAL Arşiv 360 yazısı",
      },
    ],
    locale: "tr_TR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-bal-arsiv-360.jpg"],
    creator: "@izmirbornovaanadolulisesi",
  },
  robots: {
    index: true,
    follow: true,
    nocache: true,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BAL Arşiv 360",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0e0d0b",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className={`${inter.variable} ${lora.variable}`}>
      <body className="bg-ink text-paper font-sans antialiased">{children}</body>
    </html>
  );
}
