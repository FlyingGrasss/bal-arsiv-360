import type { Metadata } from "next";
import { NoktalamaExperience } from "@/components/noktalama/NoktalamaExperience";

export const metadata: Metadata = {
  title: "Noktalama — Arşiv Hizalaması | BAL Arşiv 360",
  description:
    "Eski fotoğrafları dört noktayla panoramaya hizalayan iç araç.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NoktalamaPage() {
  return <NoktalamaExperience />;
}
