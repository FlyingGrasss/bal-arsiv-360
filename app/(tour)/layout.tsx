import { FIRST_PANORAMA_ID, panoramaUrl } from "@/lib/panoramas";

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
